import { Command } from "@cliffy/command";
import * as p from "@clack/prompts";

import {
  getAccounts,
  getBalances,
  getOperations,
  getTransfers,
} from "../../lib/api.ts";
import { normalizeText } from "../../lib/classify.ts";
import { formatCents } from "../../lib/format.ts";
import { resolveAccountID } from "../../lib/operationsFile.ts";
import { runWithSpinner } from "../../lib/prompts.ts";
import type { Entry } from "../../lib/reconcile.ts";
import {
  buildEntries,
  getBankDate,
  reconcileEntries,
  sumAfter,
} from "../../lib/reconcile.ts";
import type { Statement, StatementLine } from "../../lib/statement.ts";
import {
  parseFatura,
  parseMoney,
  parseStatement,
} from "../../lib/statement.ts";

const farFuture = "2100-01-01T00:00:00.000Z";

// A card shows an instalment on the purchase day, Denarii on its own month.
const looseDaysByKind = { fatura: 31, statement: 7 };

const formatLine = ({ line }: { line: StatementLine }): string =>
  `${line.date ?? "(no date) "}  ${
    formatCents(line.amount).padStart(10)
  }  ${line.description}`;

const formatEntry = ({ entry }: { entry: Entry }): string =>
  `${entry.date}  ${formatCents(entry.amount).padStart(10)}  ${entry.label}`;

const logSection = (
  { rows, title }: { rows: string[]; title: string },
): void => {
  if (rows.length > 0) {
    p.log.warn([`${title}: ${rows.length}`, ...rows].join("\n"));
  }
};

const readSource = async (
  { fatura, statement, today }: {
    fatura?: string;
    statement?: string;
    today: string;
  },
): Promise<Statement> => {
  if (statement) {
    return parseStatement({ text: await Deno.readTextFile(statement) });
  }

  return parseFatura({ text: await Deno.readTextFile(fatura!), today });
};

export const reconcileOperationsCommand = new Command()
  .description(
    "Compare an account with its bank statement CSV or copied fatura text.",
  )
  .option("-a, --account <name:string>", "Denarii account.", {
    required: true,
  })
  .option("--statement <file:string>", "Inter or CrediFiesc statement CSV.", {
    conflicts: ["fatura"],
  })
  .option("--fatura <file:string>", "Fatura text copied from the Inter app.")
  .option(
    "--total <reais:string>",
    "Balance the bank shows, e.g. 9200,44 (a fatura total is what you owe).",
  )
  .option(
    "--skip <text:string>",
    "Ignore bank lines containing this text, repeatable.",
    { collect: true },
  )
  .action(async ({ account, fatura, skip, statement, total }) => {
    p.intro("operations reconcile");

    const today = getBankDate({ at: new Date().toISOString() });

    let source: Statement;

    let declared: number | undefined;

    try {
      if (!statement && !fatura) {
        throw new Error("Pass --statement <csv> or --fatura <text>.");
      }

      source = await readSource({ fatura, statement, today });

      if (total !== undefined) {
        declared = parseMoney({ value: total });

        if (declared === undefined) {
          throw new Error(`Unreadable --total "${total}".`);
        }
      }
    } catch (error) {
      p.outro((error as Error).message);

      Deno.exit(1);
    }

    for (const warning of source.warnings) {
      p.log.warn(warning);
    }

    const patterns = (skip ?? []).map((value) => normalizeText({ value }));

    const lines = source.lines.filter((line) =>
      !patterns.some((pattern) =>
        normalizeText({ value: line.description }).includes(pattern)
      )
    );

    const looseDays = looseDaysByKind[fatura ? "fatura" : "statement"];

    const start = source.start ?? today;

    const end = source.end ?? today;

    const from = new Date(Date.parse(start) - (looseDays + 2) * 86_400_000)
      .toISOString();

    const [accounts, balances, operations, transfers] = await runWithSpinner({
      action: () =>
        Promise.all([
          getAccounts(),
          getBalances(),
          getOperations({ from, to: farFuture }),
          getTransfers(),
        ]),
      failure: "Failed to fetch from Denarii.",
      start: "Fetching from Denarii...",
      success: ([, , list]) => `${list.length} operation(s) since ${start}.`,
    });

    let accountID: string;

    try {
      accountID = resolveAccountID({ accounts, input: { account } });
    } catch (error) {
      p.outro((error as Error).message);

      Deno.exit(1);
    }

    const entries = buildEntries({ accountID, operations, transfers });

    const result = reconcileEntries({ end, entries, lines, looseDays, start });

    p.log.step(
      `${start} to ${end}: ${result.matched.length} of ${lines.length} ` +
        "bank line(s) matched" +
        `${
          lines.length < source.lines.length
            ? `, ${source.lines.length - lines.length} skipped`
            : ""
        }.`,
    );

    logSection({
      rows: result.missing.map((line) => formatLine({ line })),
      title: "In the bank, not in Denarii",
    });

    logSection({
      rows: result.unexpected.map((entry) => formatEntry({ entry })),
      title: fatura
        ? "In Denarii, not in the copied text"
        : "In Denarii, not in the bank",
    });

    logSection({
      rows: result.misdated.map(({ entry, line }) =>
        `${formatLine({ line })}  =  ${entry.date} ${entry.label}`
      ),
      title: "Same amount, another day (check)",
    });

    logSection({
      rows: result.cancelled.map((line) => formatLine({ line })),
      title: "Cancel each other out, nothing to record",
    });

    const recorded = balances.find((balance) => balance.accountID === accountID)
      ?.total ?? 0;

    // The fatura total is today's, whatever part of the list was copied.
    const asOf = fatura ? today : end;

    const inDenarii = recorded - sumAfter({ date: asOf, entries });

    const inBank = declared === undefined
      ? source.closing
      : fatura
      ? -Math.abs(declared)
      : declared;

    if (inBank === undefined) {
      p.outro(`Denarii at ${asOf}: ${formatCents(inDenarii)}.`);
    } else {
      const difference = inBank - inDenarii;

      p.outro(
        `At ${asOf}: bank ${formatCents(inBank)}, Denarii ${
          formatCents(inDenarii)
        }: ${
          difference === 0
            ? "they match."
            : `difference ${formatCents(difference)}.`
        }`,
      );
    }
  });
