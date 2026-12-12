import { Command } from "@cliffy/command";
import * as p from "@clack/prompts";

import { getMonthOperations } from "../../lib/api.ts";
import { parseMonth } from "../../lib/months.ts";
import { runWithSpinner } from "../../lib/prompts.ts";

export const fetchOperationsCommand = new Command()
  .description("Fetch one month of operations as JSON.")
  .arguments("<month:string>")
  .option("-o, --out <file:string>", "Write to a file instead of stdout.")
  .action(async ({ out }, month: string) => {
    p.intro("operations fetch");

    try {
      parseMonth({ month });
    } catch (error) {
      p.outro((error as Error).message);

      Deno.exit(1);
    }

    const { operations } = await runWithSpinner({
      action: () => getMonthOperations({ month }),
      failure: "Failed to fetch operations.",
      start: `Fetching ${month}...`,
      success: (result) =>
        `${result.operations.length} operation(s) in ${result.month}.`,
    });

    const json = JSON.stringify(operations, null, 2);

    if (out) {
      await Deno.writeTextFile(out, json + "\n");

      p.outro(`Wrote ${operations.length} operation(s) to ${out}.`);

      return;
    }

    console.log(json);

    p.outro("Done.");
  });
