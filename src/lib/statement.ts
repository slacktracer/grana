export type StatementLine = {
  amount: number;
  date?: string;
  description: string;
};

export type Statement = {
  closing?: number;
  end?: string;
  lines: StatementLine[];
  start?: string;
  warnings: string[];
};

const months = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

const monthPattern = "janeiro|jan|fevereiro|fev|março|mar|abril|abr|maio|mai|" +
  "junho|jun|julho|jul|agosto|ago|setembro|set|outubro|out|novembro|nov|" +
  "dezembro|dez";

/** "-5.000,00", "14770,6", "R$ 1.234,56" and "100" to signed cents. */
export const parseMoney = (
  { value }: { value: string },
): number | undefined => {
  const compact = value.replace(/R\$|\s/g, "").replace("−", "-");

  const match = compact.match(
    /^([+-]?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/,
  );

  if (!match) {
    return undefined;
  }

  const units = Number(match[2].replaceAll(".", ""));

  const cents = units * 100 + Number((match[3] ?? "").padEnd(2, "0"));

  return match[1] === "-" ? -cents : cents;
};

/** "22/12/2026 00:00:00" to "2026-12-22". */
export const parseSlashDate = (
  { value }: { value: string },
): string | undefined => {
  const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})/);

  return match ? `${match[3]}-${match[2]}-${match[1]}` : undefined;
};

const readRequiredMoney = (
  { line, value }: { line: string; value: string },
): number => {
  const amount = parseMoney({ value });

  if (amount === undefined) {
    throw new Error(`Unreadable amount "${value}" in: ${line}`);
  }

  return amount;
};

const readRequiredDate = (
  { line, value }: { line: string; value: string },
): string => {
  const date = parseSlashDate({ value });

  if (!date) {
    throw new Error(`Unreadable date "${value}" in: ${line}`);
  }

  return date;
};

// Inter: one table, newest first, each row with the balance after it.
const parseInterStatement = ({ rows }: { rows: string[] }): Statement => {
  const header = rows.findIndex((row) => row.startsWith("Data Lançamento;"));

  const warnings: string[] = [];

  const entries = rows.slice(header + 1).map((row) => {
    const fields = row.split(";");

    // A description may itself hold a ";": the ends are fixed, not the middle.
    const [date, kind] = fields;

    return {
      amount: readRequiredMoney({ line: row, value: fields.at(-2) ?? "" }),
      balance: readRequiredMoney({ line: row, value: fields.at(-1) ?? "" }),
      date: readRequiredDate({ line: row, value: date }),
      description: `${kind} ${fields.slice(2, -2).join(";")}`
        .replace(/\s+/g, " ").trim(),
    };
  });

  for (let index = 0; index + 1 < entries.length; index++) {
    const entry = entries[index];

    if (entry.balance !== entries[index + 1].balance + entry.amount) {
      warnings.push(
        `balance does not add up at ${entry.date} ${entry.description}`,
      );
    }
  }

  const period = rows.find((row) => row.startsWith("Período"));

  const dates = period?.match(/\d{2}\/\d{2}\/\d{4}/g) ?? [];

  return {
    closing: entries[0]?.balance,
    end: parseSlashDate({ value: dates[1] ?? "" }) ?? entries[0]?.date,
    lines: entries.map(({ amount, date, description }) => ({
      amount,
      date,
      description,
    })),
    start: parseSlashDate({ value: dates[0] ?? "" }) ?? entries.at(-1)?.date,
    warnings,
  };
};

// CrediFiesc (Ailos): one block per day, oldest first, each with its balance.
// Values are unsigned, the Tipo column says the direction.
const parseAilosStatement = ({ rows }: { rows: string[] }): Statement => {
  const lines: StatementLine[] = [];

  const warnings: string[] = [];

  let balance: number | undefined;

  let expected: number | undefined;

  let day: string | undefined;

  let start: string | undefined;

  for (const row of rows) {
    const fields = row.split(";");

    if (fields[0] === "Data do Extrato") {
      if (balance !== expected) {
        warnings.push(`balance does not add up on ${day}`);
      }

      day = readRequiredDate({ line: row, value: fields[1] });

      expected = readRequiredMoney({ line: row, value: fields[3] });

      start ??= day;

      continue;
    }

    if (!day || fields[0] === "ID") {
      continue;
    }

    const [, title, value, kind, date, , , , , , transactedAt] = fields;

    const amount = readRequiredMoney({ line: row, value });

    if (title === "SALDO ANTERIOR") {
      balance = amount;

      continue;
    }

    if (kind !== "Credito" && kind !== "Debito") {
      throw new Error(`Unknown type "${kind}" in: ${row}`);
    }

    const signed = kind === "Debito" ? -amount : amount;

    balance = (balance ?? 0) + signed;

    lines.push({
      amount: signed,
      // The booking day skips weekends; the transaction day is the real one.
      date: transactedAt?.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ??
        readRequiredDate({ line: row, value: date }),
      description: title.replace(/\s+/g, " ").trim(),
    });
  }

  if (balance !== expected) {
    warnings.push(`balance does not add up on ${day}`);
  }

  return { closing: expected, end: day, lines, start, warnings };
};

/** Reads an account statement CSV: Inter or CrediFiesc, told by its header. */
export const parseStatement = ({ text }: { text: string }): Statement => {
  const rows = text.replace(/^\uFEFF/, "").split(/\r?\n/)
    .map((row) => row.trim()).filter(Boolean);

  if (rows.some((row) => row.startsWith("Data Lançamento;"))) {
    return parseInterStatement({ rows });
  }

  if (rows.some((row) => row.startsWith("Data do Extrato;"))) {
    return parseAilosStatement({ rows });
  }

  throw new Error("Not an Inter or CrediFiesc statement CSV.");
};

/** "Domingo, 20 de dez" to a date, in the latest year not after `today`. */
export const parseFaturaDate = (
  { line, today }: { line: string; today: string },
): string | undefined => {
  if (/^hoje$/i.test(line)) {
    return today;
  }

  const match = line.match(
    new RegExp(
      `^(?:[\\p{L}-]+,\\s*)?(\\d{1,2}) de (${monthPattern})\\.?` +
        "(?: de (\\d{4}))?$",
      "iu",
    ),
  );

  if (!match) {
    return undefined;
  }

  const month = months.indexOf(match[2].toLowerCase().slice(0, 3)) + 1;

  const monthDay = `${String(month).padStart(2, "0")}-${
    match[1].padStart(2, "0")
  }`;

  if (match[3]) {
    return `${match[3]}-${monthDay}`;
  }

  const year = Number(today.slice(0, 4));

  return `${year}-${monthDay}` > today
    ? `${year - 1}-${monthDay}`
    : `${year}-${monthDay}`;
};

/**
 * Reads the fatura copied from the Inter app: a day, then category, "-R$" and
 * merchant per purchase. A copy that starts mid-day has lines with no date.
 */
export const parseFatura = (
  { text, today }: { text: string; today: string },
): Statement => {
  const rows = text.split(/\r?\n/).map((row) => row.trim()).filter(Boolean);

  const lines: StatementLine[] = [];

  let date: string | undefined;

  for (const [index, row] of rows.entries()) {
    const day = parseFaturaDate({ line: row, today });

    if (day) {
      date = day;

      continue;
    }

    if (!/^[+\-−]?\s*R\$/.test(row)) {
      continue;
    }

    const amount = parseMoney({ value: row });

    // Totals and limits in the header have no sign; purchases always do.
    if (amount === undefined || !/^[+\-−]/.test(row)) {
      continue;
    }

    lines.push({
      amount,
      date,
      description: (rows[index + 1] ?? "").replace(/\s+/g, " "),
    });
  }

  if (lines.length === 0) {
    throw new Error('No purchases ("-R$ …" lines) in the fatura text.');
  }

  const dates = lines.flatMap((line) => line.date ? [line.date] : []).sort();

  const undated = lines.filter((line) => !line.date).length;

  return {
    end: undated ? today : dates.at(-1),
    lines,
    start: dates[0],
    warnings: undated
      ? [`${undated} purchase(s) above the first day: matched by amount only`]
      : [],
  };
};
