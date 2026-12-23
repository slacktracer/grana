import { Command } from "@cliffy/command";
import * as p from "@clack/prompts";

import { getBalances, getOperations, getTransfers } from "../lib/api.ts";
import { formatCents } from "../lib/format.ts";
import { runWithSpinner } from "../lib/prompts.ts";
import { buildEntries, getBankDate, sumAfter } from "../lib/reconcile.ts";

const farFuture = "2100-01-01T00:00:00.000Z";

export const balancesCommand = new Command()
  .description(
    "Account balances: up to today, dated later (instalments), and total.",
  )
  .option("--all", "Also show accounts with nothing in them.")
  .action(async ({ all }) => {
    p.intro("balances");

    const now = new Date().toISOString();

    const [balances, operations, transfers] = await runWithSpinner({
      action: () =>
        Promise.all([
          getBalances(),
          getOperations({ from: now, to: farFuture }),
          getTransfers(),
        ]),
      failure: "Failed to fetch balances.",
      start: "Fetching balances...",
      success: ([list]) => `${list.length} account(s) loaded.`,
    });

    const today = getBankDate({ at: now });

    const rows = balances.map(({ accountID, name, total }) => {
      const later = sumAfter({
        date: today,
        entries: buildEntries({ accountID, operations, transfers }),
      });

      return { later, name, today: total - later, total };
    }).filter((row) => all || row.total !== 0 || row.later !== 0);

    const width = Math.max(7, ...rows.map((row) => row.name.length));

    p.log.message(
      [
        `${"account".padEnd(width)}  ${"up to today".padStart(12)}  ${
          "later".padStart(12)
        }  ${"total".padStart(12)}`,
        ...rows.map((row) =>
          `${row.name.padEnd(width)}  ${formatCents(row.today).padStart(12)}  ${
            formatCents(row.later).padStart(12)
          }  ${formatCents(row.total).padStart(12)}`
        ),
      ].join("\n"),
    );

    p.outro(`As of ${today}.`);
  });
