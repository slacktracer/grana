import { formatCents } from "./format.ts";
import type { Notification } from "./notifications.ts";
import { stripDiacritics } from "./notifications.ts";

export type ReferenceOperation = {
  amount: number;
  at: string;
  atTimezone?: string;
  category?: { name: string; group?: { name: string } };
  comments?: string | null;
};

export type MerchantRule = {
  account?: string;
  category: string;
  comments?: string;
  pattern: string;
  review?: string;
};

export type FixedOperation = {
  category?: string;
  comments?: string;
  day?: number;
  pattern: string;
};

export type RuleBook = {
  accounts: { cards?: Record<string, string>; cash: string; credit: string };
  defaultCategory?: string;
  fixed?: FixedOperation[];
  rules: MerchantRule[];
  // Notification kinds that never become operations, e.g. money received back
  // from a person: the outgoing op is commented and deleted instead.
  skipKinds?: string[];
};

export type Proposal = {
  account: string;
  amount: number;
  at: string;
  category: string;
  comments: string;
  flags: string[];
  recipient: string;
  type: "Expense" | "Income";
};

export type Installment = {
  category: string;
  comment: string;
  current: number;
  total: number;
};

export const DEFAULT_CATEGORY = "Limbo/Não identificado";

const INSTALLMENT = /^\s*(\d+)\s*\/\s*(\d+)\s*\./;

const MS_PER_DAY = 86_400_000;

export const normalizeText = ({ value }: { value: string }): string =>
  stripDiacritics({ value })
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();

export const toWallClock = (
  { at, timezone }: { at: string; timezone?: string },
): string => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    month: "2-digit",
    timeZone: timezone || "UTC",
    year: "numeric",
  }).formatToParts(new Date(at));

  const value = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${value("year")}-${value("month")}-${value("day")}T${value("hour")}:${
    value("minute")
  }`;
};

export const wallClockDays = (
  { a, b }: { a: string; b: string },
): number =>
  Math.abs(Date.parse(`${a}:00.000Z`) - Date.parse(`${b}:00.000Z`)) /
  MS_PER_DAY;

export const referenceCategory = (
  { operation }: { operation: ReferenceOperation },
): string => {
  const group = operation.category?.group?.name;

  const name = operation.category?.name;

  if (!name) return "";

  return group ? `${group}/${name}` : name;
};

export const findDuplicate = (
  {
    notification,
    reference,
  }: { notification: Notification; reference: ReferenceOperation[] },
): ReferenceOperation | undefined =>
  reference.find((operation) => {
    if (operation.amount !== notification.amount) return false;

    const wall = toWallClock({
      at: operation.at,
      timezone: operation.atTimezone,
    });

    return wallClockDays({ a: wall, b: notification.at }) <= 1;
  });

// A notification can carry an estimate (a foreign charge billed later at
// another rate: DeepSeek 122,62 billed 127,78), so an op of a near amount within
// a day is flagged for review rather than dropped as a duplicate.
const nearAmountShare = 0.1;

export const findNearDuplicate = (
  {
    notification,
    reference,
  }: { notification: Notification; reference: ReferenceOperation[] },
): ReferenceOperation | undefined =>
  reference.find((operation) => {
    if (
      operation.amount === notification.amount ||
      Math.sign(operation.amount) !== Math.sign(notification.amount)
    ) {
      return false;
    }

    const gap = Math.abs(operation.amount - notification.amount);

    if (gap > Math.abs(notification.amount) * nearAmountShare) {
      return false;
    }

    const wall = toWallClock({
      at: operation.at,
      timezone: operation.atTimezone,
    });

    return wallClockDays({ a: wall, b: notification.at }) <= 1;
  });

export const describeNearDuplicate = (
  { operation }: { operation: ReferenceOperation },
): string => {
  const wall = toWallClock({
    at: operation.at,
    timezone: operation.atTimezone,
  });

  const category = referenceCategory({ operation });

  return `maybe recorded: ${formatCents(operation.amount)} on ${
    wall.slice(0, 10)
  }${category ? ` in ${category}` : ""}`;
};

export const findInstallment = (
  {
    notification,
    reference,
  }: { notification: Notification; reference: ReferenceOperation[] },
): Installment | undefined => {
  for (const operation of reference) {
    if (operation.amount !== notification.amount) continue;

    const match = (operation.comments ?? "").match(INSTALLMENT);

    if (!match) continue;

    const wall = toWallClock({
      at: operation.at,
      timezone: operation.atTimezone,
    });

    const days = wallClockDays({ a: wall, b: notification.at });

    if (days < 27 || days > 32) continue;

    const current = Number(match[1]);

    const total = Number(match[2]);

    if (current >= total) continue;

    return {
      category: referenceCategory({ operation }),
      comment: `${current + 1}/${total}.`,
      current,
      total,
    };
  }

  return undefined;
};

export const findPattern = <T extends { pattern: string }>(
  { items, text }: { items: T[]; text: string },
): T | undefined => {
  const wanted = normalizeText({ value: text });

  return items.find((item) =>
    wanted.includes(normalizeText({ value: item.pattern }))
  );
};

export const findRule = (
  { recipient, rules }: { recipient: string; rules: MerchantRule[] },
): MerchantRule | undefined => findPattern({ items: rules, text: recipient });

export const findFixed = (
  { fixed, recipient }: { fixed: FixedOperation[]; recipient: string },
): FixedOperation | undefined => findPattern({ items: fixed, text: recipient });

export const installmentComment = (
  { comment, prefix }: { comment: string; prefix?: string },
): string => {
  if (!prefix) return comment;

  return comment ? `${prefix} ${comment}` : prefix;
};

export const defaultComments = ({ recipient }: { recipient: string }): string =>
  `${recipient.replace(/[\s.]+$/, "")}.`;

export const pickAccount = (
  {
    notification,
    ruleBook,
  }: { notification: Notification; ruleBook: RuleBook },
): { account: string; unmappedCard: boolean } => {
  if (notification.kind !== "credit") {
    return { account: ruleBook.accounts.cash, unmappedCard: false };
  }

  const cards = ruleBook.accounts.cards ?? {};

  const mapped = cards[notification.cardFinal];

  return {
    account: mapped ?? ruleBook.accounts.credit,
    unmappedCard: !mapped,
  };
};

export const classifyNotification = (
  {
    notification,
    reference,
    ruleBook,
  }: {
    notification: Notification;
    reference: ReferenceOperation[];
    ruleBook: RuleBook;
  },
): { duplicate?: ReferenceOperation; proposal?: Proposal } => {
  const duplicate = findDuplicate({ notification, reference });

  if (duplicate) return { duplicate };

  const installment = findInstallment({ notification, reference });

  const rule = findRule({
    recipient: notification.recipient,
    rules: ruleBook.rules,
  });

  const fixedMatch = findFixed({
    fixed: ruleBook.fixed ?? [],
    recipient: notification.recipient,
  });

  const category = rule?.category ?? fixedMatch?.category ??
    installment?.category ?? ruleBook.defaultCategory ?? DEFAULT_CATEGORY;

  const base = rule?.comments ?? fixedMatch?.comments ?? "";

  const withInstallment = installment
    ? installmentComment({ comment: base, prefix: installment.comment })
    : base;

  const { account, unmappedCard } = pickAccount({ notification, ruleBook });

  const flags: string[] = [];

  if (!rule && !fixedMatch && !installment) flags.push("unmapped merchant");

  if (rule?.review) flags.push(rule.review);

  const nearDuplicate = findNearDuplicate({ notification, reference });

  if (nearDuplicate) {
    flags.push(describeNearDuplicate({ operation: nearDuplicate }));
  }

  if (installment) {
    flags.push(`installment ${installment.current + 1}/${installment.total}`);
  }

  if (unmappedCard) {
    flags.push(`card ${notification.cardFinal} not mapped`);
  }

  return {
    proposal: {
      account: rule?.account ?? account,
      amount: notification.amount,
      at: new Date(notification.at).toISOString(),
      category,
      comments: withInstallment ||
        (rule || fixedMatch ? "" : defaultComments({
          recipient: notification.recipient,
        })),
      flags,
      recipient: notification.recipient,
      type: notification.amount > 0 ? "Income" : "Expense",
    },
  };
};

export type ClassifyResult = {
  duplicates: { notification: Notification; operation: ReferenceOperation }[];
  missingFixed: string[];
  proposals: Proposal[];
  skipped: { notification: Notification; reason: string }[];
};

const dayNumber = ({ at }: { at: string }): number =>
  Date.parse(`${at.slice(0, 10)}T00:00:00.000Z`) / MS_PER_DAY;

export const findMissingFixed = (
  {
    fixed,
    notifications,
  }: { fixed: FixedOperation[]; notifications: Notification[] },
): string[] => {
  const months = [...new Set(notifications.map((n) => n.at.slice(0, 7)))]
    .sort();

  const first = notifications.map((n) => n.at).sort()[0] ?? "";

  const last = notifications.map((n) => n.at).sort().at(-1) ?? "";

  const missing: string[] = [];

  for (const item of fixed) {
    if (!item.day) continue;

    for (const month of months) {
      const expected = dayNumber({
        at: `${month}-${String(item.day).padStart(2, "0")}T00:00`,
      });

      if (!first || !last) break;

      if (
        expected < dayNumber({ at: first }) ||
        expected > dayNumber({ at: last })
      ) {
        continue;
      }

      const seen = notifications.some((notification) =>
        notification.at.startsWith(month) &&
        normalizeText({ value: notification.recipient }).includes(
          normalizeText({ value: item.pattern }),
        ) &&
        Math.abs(dayNumber({ at: notification.at }) - expected) <= 3
      );

      if (!seen) {
        missing.push(
          `${month}: ${item.pattern} (day ${item.day}) not in the notifications`,
        );
      }
    }
  }

  return missing;
};

export const classifyNotifications = (
  {
    notifications,
    reference,
    ruleBook,
  }: {
    notifications: Notification[];
    reference: ReferenceOperation[];
    ruleBook: RuleBook;
  },
): ClassifyResult => {
  const proposals: Proposal[] = [];

  const duplicates: ClassifyResult["duplicates"] = [];

  const skipped: ClassifyResult["skipped"] = [];

  const skipKinds = ruleBook.skipKinds ?? [];

  for (const notification of notifications) {
    if (skipKinds.includes(notification.kind)) {
      skipped.push({
        notification,
        reason: "never an op; comment and delete the op that sent the money",
      });

      continue;
    }

    const { duplicate, proposal } = classifyNotification({
      notification,
      reference,
      ruleBook,
    });

    if (duplicate) {
      duplicates.push({ notification, operation: duplicate });

      continue;
    }

    if (proposal) proposals.push(proposal);
  }

  return {
    duplicates,
    missingFixed: findMissingFixed({
      fixed: ruleBook.fixed ?? [],
      notifications,
    }),
    proposals,
    skipped,
  };
};
