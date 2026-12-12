import { Command } from "@cliffy/command";
import * as p from "@clack/prompts";

import { getOperations } from "../../lib/api.ts";
import {
  FLAT_FIELDS,
  flattenOperation,
  parseFields,
  projectFields,
} from "../../lib/fields.ts";
import { parseMonth } from "../../lib/months.ts";
import { runWithSpinner } from "../../lib/prompts.ts";

export const OPERATION_FIELDS = [
  "account",
  "accountID",
  "amount",
  "amountPerUnit",
  "at",
  "atTimezone",
  "category",
  "categoryID",
  "comments",
  "confirmed",
  "operationID",
  "type",
  "unitCount",
];

export const fetchOperationsCommand = new Command()
  .description("Fetch operations as JSON: one month, or a range of months.")
  .arguments("<month:string>")
  .option("--to <month:string>", "Last month of a range, inclusive.")
  .option(
    "-f, --fields <fields:string>",
    "Comma-separated fields to keep (default: all).",
  )
  .option(
    "--flat",
    "Flatten account and category to names (category as Group/Name).",
  )
  .option("-o, --out <file:string>", "Write to a file instead of stdout.")
  .action(async ({ fields, flat, out, to }, month: string) => {
    p.intro("operations fetch");

    let from: string;

    let toISO: string;

    let selected: string[] = [];

    try {
      const start = parseMonth({ month });

      const end = to ? parseMonth({ month: to }) : start;

      from = start.from;

      toISO = end.to;

      if (fields) {
        selected = parseFields({
          available: flat ? FLAT_FIELDS : OPERATION_FIELDS,
          value: fields,
        });
      }
    } catch (error) {
      p.outro((error as Error).message);

      Deno.exit(1);
    }

    const label = to && to !== month ? `${month}..${to}` : month;

    const operations = await runWithSpinner({
      action: () => getOperations({ from, to: toISO }),
      failure: "Failed to fetch operations.",
      start: `Fetching ${label}...`,
      success: (list) => `${list.length} operation(s) in ${label}.`,
    });

    const items = flat
      ? (operations as unknown as Record<string, unknown>[]).map((operation) =>
        flattenOperation({ operation })
      )
      : operations as unknown as Record<string, unknown>[];

    const payload = selected.length > 0
      ? projectFields({ fields: selected, items })
      : items;

    const json = JSON.stringify(payload, null, 2);

    if (out) {
      await Deno.writeTextFile(out, json + "\n");

      p.outro(`Wrote ${operations.length} operation(s) to ${out}.`);

      return;
    }

    console.log(json);

    p.outro("Done.");
  });
