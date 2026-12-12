export type NotificationKind = "credit" | "debit" | "pixIn" | "pixOut";

export type Notification = {
  amount: number;
  at: string;
  cardFinal: string;
  kind: NotificationKind;
  recipient: string;
};

export type ParseNotificationsResult = {
  notifications: Notification[];
  warnings: string[];
};

export type Block = { at: string; body: string };

const HEADER = /(\d{2})\/(\d{2})\/(\d{4})\s+(\d{1,2}):(\d{2})/;

const NOISE = [
  "call",
  "explore",
  "history",
  "no rules triggered",
  "rules",
  "settings",
];

export const NOTIFICATIONS_HEADER = "# at\tkind\tamount\tcardFinal\trecipient";

export const stripDiacritics = ({ value }: { value: string }): string =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const collapse = ({ value }: { value: string }): string =>
  value.replace(/\s+/g, " ").trim();

export const parseAmount = ({ value }: { value: string }): number => {
  const cleaned = value.replace(/[^\d.,]/g, "");

  if (!cleaned) throw new Error(`Invalid amount: "${value}"`);

  const hasComma = cleaned.includes(",");
  const hasDot = cleaned.includes(".");

  let normalized = cleaned;

  if (hasComma) {
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (hasDot) {
    const decimals = cleaned.split(".").at(-1) ?? "";

    normalized = decimals.length === 3 ? cleaned.replace(/\./g, "") : cleaned;
  }

  const parsed = Number(normalized);

  if (!Number.isFinite(parsed)) throw new Error(`Invalid amount: "${value}"`);

  return Math.round(parsed * 100);
};

export const parseCardFinal = ({ body }: { body: string }): string => {
  // OCR often mangles "cartão" (cartao/cartdo/cardto), but the digits are reliable.
  const match = body.match(/final\s+(\d{4})(?!\d)/);

  return match ? match[1] : "";
};

export const parseBlockHeader = (
  { line }: { line: string },
): { at: string } | undefined => {
  const match = line.match(HEADER);

  if (!match) return undefined;

  const [, day, month, year, hour, minute] = match;

  return { at: `${year}-${month}-${day}T${hour.padStart(2, "0")}:${minute}` };
};

export const makeBlock = (
  { at, lines }: { at: string; lines: string[] },
): Block => ({ at, body: collapse({ value: lines.join(" ") }) });

export const splitBlocks = ({ lines }: { lines: string[] }): Block[] => {
  const blocks: Block[] = [];

  let current: { at: string; lines: string[] } | undefined;

  for (const line of lines) {
    const header = parseBlockHeader({ line });

    if (header) {
      if (current) blocks.push(makeBlock(current));

      current = { at: header.at, lines: [] };

      continue;
    }

    if (!current) continue;

    const trimmed = line.trim();

    if (!trimmed || NOISE.includes(trimmed.toLowerCase())) continue;

    current.lines.push(trimmed);
  }

  if (current) blocks.push(makeBlock(current));

  return blocks;
};

export const cleanRecipient = ({ value }: { value: string }): string =>
  collapse({ value }).replace(/[\s.]+$/, "").trim();

export const snippet = (
  { value, size }: { value: string; size?: number },
): string => value.slice(0, size ?? 48).trim();

export const parseBlock = (
  { at, body }: { at: string; body: string },
): { notification?: Notification; warning?: string } => {
  if (!body) return { warning: `${at}: cut off, no text` };

  if (/boleto/i.test(body)) return { warning: `${at}: boleto, not an op` };

  const cardFinal = parseCardFinal({ body });

  if (/compra no cr[eé]dito/i.test(body)) {
    const match = body.match(
      /R\$\s*([\d.,]+)\s+em\s+(.+?)\.\s*A compra/i,
    ) ?? body.match(/R\$\s*([\d.,]+)\s+em\s+(.+?)\./i);

    if (!match) return { warning: `${at}: credit purchase not understood` };

    return {
      notification: {
        amount: -parseAmount({ value: match[1] }),
        at,
        cardFinal,
        kind: "credit",
        recipient: cleanRecipient({ value: match[2] }),
      },
    };
  }

  if (/d[eé]bito/i.test(body)) {
    const match = body.match(
      /no d[eé]bito no (.+?)\s+o valor de R\$\s*([\d.,]+)/i,
    );

    if (!match) return { warning: `${at}: debit purchase not understood` };

    return {
      notification: {
        amount: -parseAmount({ value: match[2] }),
        at,
        cardFinal: "",
        kind: "debit",
        recipient: cleanRecipient({ value: match[1] }),
      },
    };
  }

  if (/pix\s+enviado/i.test(body)) {
    const match = body.match(
      /pix no valor de R\$\s*([\d.,]+)\s+para\s+(.+?)\./i,
    );

    if (!match) return { warning: `${at}: sent Pix not understood` };

    return {
      notification: {
        amount: -parseAmount({ value: match[1] }),
        at,
        cardFinal: "",
        kind: "pixOut",
        recipient: cleanRecipient({ value: match[2] }),
      },
    };
  }

  if (/pix\s+recebido/i.test(body)) {
    const amount = body.match(/pix de R\$\s*([\d.,]+)/i);
    const sender = body.match(/pix\s+recebido\s+(.+?)\s+te enviou um pix/i);

    if (!amount || !sender) {
      return { warning: `${at}: received Pix not understood` };
    }

    return {
      notification: {
        amount: parseAmount({ value: amount[1] }),
        at,
        cardFinal: "",
        kind: "pixIn",
        recipient: cleanRecipient({ value: sender[1] }),
      },
    };
  }

  return {
    warning: `${at}: unknown notification: "${snippet({ value: body })}"`,
  };
};

export const dedupeNotifications = (
  { notifications }: { notifications: Notification[] },
): Notification[] => {
  const seen = new Set<string>();

  return notifications.filter((notification) => {
    const key = [
      notification.at,
      notification.amount,
      stripDiacritics({ value: notification.recipient }).toUpperCase(),
    ].join("|");

    if (seen.has(key)) return false;

    seen.add(key);

    return true;
  });
};

export const keepUnresolvedWarnings = (
  {
    notifications,
    warnings,
  }: { notifications: Notification[]; warnings: string[] },
): string[] => {
  const resolved = new Set(
    notifications.map((notification) => notification.at),
  );

  return warnings.filter((warning) => !resolved.has(warning.split(": ")[0]));
};

export const parseNotifications = (
  { text }: { text: string },
): ParseNotificationsResult => {
  const lines = text.split("\n").map((line) => line.trimEnd());

  const notifications: Notification[] = [];

  const warnings: string[] = [];

  for (const block of splitBlocks({ lines })) {
    const { notification, warning } = parseBlock(block);

    if (notification) notifications.push(notification);

    if (warning) warnings.push(warning);
  }

  const resolved = new Set(
    notifications.map((notification) => notification.at),
  );

  return {
    notifications: [...dedupeNotifications({ notifications })].sort((a, b) =>
      b.at.localeCompare(a.at)
    ),
    // A screenshot that cuts a notification in half still lists it lower down in
    // the next one; only keep warnings that no screenshot resolved.
    warnings: keepUnresolvedWarnings({ notifications, warnings }),
  };
};

export const formatNotifications = (
  { notifications }: { notifications: Notification[] },
): string =>
  [
    NOTIFICATIONS_HEADER,
    ...notifications.map((notification) =>
      [
        notification.at,
        notification.kind,
        notification.amount,
        notification.cardFinal,
        notification.recipient,
      ].join("\t")
    ),
  ].join("\n") + "\n";

export const readNotifications = (
  { text }: { text: string },
): Notification[] =>
  text.split("\n").flatMap((line) => {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) return [];

    const [at, kind, amount, cardFinal, ...rest] = trimmed.split("\t");

    if (!at || !kind || !amount) {
      throw new Error(`Invalid notifications line: "${trimmed}"`);
    }

    return [{
      amount: Number(amount),
      at,
      cardFinal: cardFinal ?? "",
      kind: kind as NotificationKind,
      recipient: rest.join("\t").trim(),
    }];
  });
