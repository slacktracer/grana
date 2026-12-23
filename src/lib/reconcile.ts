import type { Operation, Transfer } from "./api.ts";
import { toWallClock } from "./classify.ts";
import type { StatementLine } from "./statement.ts";

export type Entry = {
  amount: number;
  date: string;
  id: string;
  label: string;
};

export type Match = { entry: Entry; line: StatementLine };

export type Reconciliation = {
  cancelled: StatementLine[];
  matched: Match[];
  misdated: Match[];
  missing: StatementLine[];
  unexpected: Entry[];
};

// Banks print Brasília days; Denarii stores UTC, in ops and transfers alike.
const bankTimezone = "America/Sao_Paulo";

export const getBankDate = ({ at }: { at: string }): string =>
  toWallClock({ at, timezone: bankTimezone }).slice(0, 10);

export const countDaysBetween = (
  { from, to }: { from: string; to: string },
): number => Math.abs(Date.parse(to) - Date.parse(from)) / 86_400_000;

/** One account's ops and transfers as signed amounts on bank days. */
export const buildEntries = (
  { accountID, operations, transfers }: {
    accountID: string;
    operations: Operation[];
    transfers: Transfer[];
  },
): Entry[] => [
  ...operations.filter((operation) => operation.accountID === accountID)
    .map((operation) => ({
      amount: operation.amount,
      date: getBankDate({ at: operation.at }),
      id: operation.operationID,
      label: [
        `${operation.category?.group.name}/${operation.category?.name}`,
        operation.comments?.trim().split("\n")[0],
      ].filter(Boolean).join(" | "),
    })),
  ...transfers.filter((transfer) =>
    transfer.fromAccountID === accountID || transfer.toAccountID === accountID
  )
    .map((transfer) => ({
      amount: transfer.fromAccountID === accountID
        ? -transfer.amount
        : transfer.amount,
      date: getBankDate({ at: transfer.at }),
      id: transfer.transferID,
      label: `${transfer.fromAccount.name} → ${transfer.toAccount.name}`,
    })),
];

const findClosest = (
  { days, entries, line }: {
    days: number;
    entries: Entry[];
    line: StatementLine;
  },
): Entry | undefined => {
  let best: { distance: number; entry: Entry } | undefined;

  for (const entry of entries) {
    if (entry.amount !== line.amount) {
      continue;
    }

    const distance = line.date
      ? countDaysBetween({ from: line.date, to: entry.date })
      : 0;

    if (distance <= days && (!best || distance < best.distance)) {
      best = { distance, entry };
    }
  }

  return best?.entry;
};

/** Takes out same-day pairs that undo each other, such as a returned Pix. */
export const splitCancelled = (
  { lines }: { lines: StatementLine[] },
): { cancelled: StatementLine[]; rest: StatementLine[] } => {
  const cancelled = new Set<StatementLine>();

  for (const line of lines) {
    if (cancelled.has(line) || !line.date) {
      continue;
    }

    const opposite = lines.find((other) =>
      !cancelled.has(other) && other.date === line.date &&
      other.amount === -line.amount && other.amount !== 0 && other !== line
    );

    if (opposite) {
      cancelled.add(line).add(opposite);
    }
  }

  return {
    cancelled: lines.filter((line) => cancelled.has(line)),
    rest: lines.filter((line) => !cancelled.has(line)),
  };
};

/**
 * Pairs statement lines with entries, one to one, by exact amount: same day
 * first, then one day off, then up to `looseDays` (reported as misdated).
 * Entries are only expected in the statement between `start` and `end`.
 */
export const reconcileEntries = (
  { end, entries, lines, looseDays, start }: {
    end: string;
    entries: Entry[];
    lines: StatementLine[];
    looseDays: number;
    start: string;
  },
): Reconciliation => {
  const matched: Match[] = [];

  const misdated: Match[] = [];

  const free = new Set(entries);

  let open = lines;

  for (const days of [0, 1, looseDays]) {
    const left: StatementLine[] = [];

    // Dated lines choose first: an undated one would take any equal amount.
    const ordered = [
      ...open.filter((line) => line.date),
      ...open.filter((line) => !line.date),
    ];

    for (const line of ordered) {
      const candidates = [...free].filter((entry) =>
        line.date || (entry.date >= start && entry.date <= end)
      );

      const entry = findClosest({ days, entries: candidates, line });

      if (!entry) {
        left.push(line);

        continue;
      }

      free.delete(entry);

      (days > 1 ? misdated : matched).push({ entry, line });
    }

    open = left;
  }

  const { cancelled, rest } = splitCancelled({ lines: open });

  return {
    cancelled,
    matched,
    misdated,
    missing: rest,
    unexpected: [...free].filter((entry) =>
      entry.date >= start && entry.date <= end
    ),
  };
};

export const sumAfter = (
  { date, entries }: { date: string; entries: Entry[] },
): number =>
  entries.filter((entry) => entry.date > date)
    .reduce((total, entry) => total + entry.amount, 0);
