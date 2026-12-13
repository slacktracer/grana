import { Command } from "@cliffy/command";
import * as p from "@clack/prompts";

import type { BillBook, BillLine } from "../../lib/bills.ts";
import {
  billTotals,
  localDate,
  sortBillLines,
  summarizeBills,
} from "../../lib/bills.ts";
import { getOperations } from "../../lib/api.ts";
import { formatCents } from "../../lib/format.ts";
import { parseMonth } from "../../lib/months.ts";
import { runWithSpinner } from "../../lib/prompts.ts";

// Lives in the mindscape vault, beside its note: one place, synced and backed up.
export const DEFAULT_BILLS_PATH = (): string =>
  `${Deno.env.get("HOME") ?? "."}/source/mindscape/ongoing/grana/bills.json`;

const ICONS: Record<string, string> = {
  accounted: "=",
  cancelled: "-",
  due: "!",
  future: " ",
  missing: "x",
  overdue: "X",
  paid: "v",
  upcoming: ".",
};

const localToday = (): string => {
  const now = new Date();

  const month = String(now.getMonth() + 1).padStart(2, "0");

  const day = String(now.getDate()).padStart(2, "0");

  return `${now.getFullYear()}-${month}-${day}`;
};

const readBook = async ({ path }: { path: string }): Promise<BillBook> => {
  const parsed = JSON.parse(await Deno.readTextFile(path));

  if (!Array.isArray(parsed?.bills)) {
    throw new Error(`${path}: expected an object with a "bills" array`);
  }

  return parsed as BillBook;
};

const formatLine = ({ line }: { line: BillLine }): string => {
  const bill = line.bill;

  const value = bill.value ? formatCents(bill.value).padStart(9) : "        -";

  return `${ICONS[line.state] ?? "?"} ${
    String(bill.day).padStart(2, "0")
  }  ${value}  ${line.state.padEnd(9)} ${bill.name.padEnd(24)} ${line.detail}`;
};

export const billsStatusCommand = new Command()
  .description("Which monthly bills are paid, due or overdue.")
  .option(
    "--file <file:string>",
    "Bills file.",
    { default: DEFAULT_BILLS_PATH() },
  )
  .option("--month <month:string>", "Month to check, defaults to this one.")
  .option(
    "--ops <file:string>",
    "Read operations from JSON instead of the API.",
  )
  .option("--today <date:string>", "Pretend today is this day (YYYY-MM-DD).")
  .option("--record", "Append this month's payments to each bill's history.")
  .action(async ({ file, month, ops, record, today }) => {
    p.intro("bills status");

    let book: BillBook;

    try {
      book = await readBook({ path: file });
    } catch (error) {
      p.outro((error as Error).message);

      Deno.exit(1);
    }

    const current = month ? parseMonth({ month }) : undefined;

    const referenceMonth = current?.month ?? localToday().slice(0, 7);

    let operations;

    try {
      if (ops) {
        const parsed = JSON.parse(await Deno.readTextFile(ops));

        if (!Array.isArray(parsed)) {
          throw new Error(`${ops}: expected an array`);
        }

        operations = parsed;
      } else {
        const range = parseMonth({ month: referenceMonth });

        operations = await runWithSpinner({
          action: () => getOperations({ from: range.from, to: range.to }),
          failure: "Failed to fetch operations.",
          start: `Fetching ${referenceMonth}...`,
          success: (list) =>
            `${list.length} operation(s) in ${referenceMonth}.`,
        });
      }
    } catch (error) {
      p.outro((error as Error).message);

      Deno.exit(1);
    }

    const lines = sortBillLines({
      lines: summarizeBills({
        book,
        month: referenceMonth,
        operations,
        today: today ?? localToday(),
      }),
    });

    p.log.message(`\n${referenceMonth}  (${book.bills.length} bill(s))\n`);

    for (const line of lines) p.log.message(formatLine({ line }));

    const { paid, pending, usual } = billTotals({ lines });

    if (record) {
      let recorded = 0;

      for (const line of lines) {
        if (!line.operation) continue;

        const entry = {
          at: localDate({ operation: line.operation }),
          value: Math.abs(line.operation.amount),
        };

        line.bill.history = [
          ...(line.bill.history ?? []).filter((item) => item.at !== entry.at),
          entry,
        ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 3);

        recorded++;
      }

      if (recorded > 0) {
        await Deno.writeTextFile(file, JSON.stringify(book, null, 2) + "\n");

        p.log.step(`recorded ${recorded} payment(s) in ${file}`);
      }
    }

    p.log.message(
      `\npaid ${formatCents(paid)} of ${formatCents(usual)} usual | ` +
        `overdue+missing ${formatCents(pending)}\n`,
    );

    p.outro(
      "Legend: v paid  ! due  X overdue  x missing  = accounted  . upcoming",
    );
  });
