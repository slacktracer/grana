import { Command } from "@cliffy/command";
import * as p from "@clack/prompts";

import { deleteOperation } from "../../lib/api.ts";
import { applyToEach } from "../../lib/applyToEach.ts";
import { selectOperations } from "../../lib/selection.ts";
import {
  assertSelection,
  loadOperationsTargets,
  selectionFrom,
  showSelection,
  UNSAFE_HINT,
} from "./shared.ts";

export const deleteOperationsCommand = new Command()
  .description(
    "Soft-delete operations. Disabled by default, needs --unsafe.",
  )
  .option("--month <month:string>", "Month to work on (YYYY-MM).")
  .option("--file <file:string>", "Operations JSON instead of a month.")
  .option("--from <category:string>", "Current category, Group/Name or name.")
  .option(
    "--match <text:string>",
    "Only operations whose comments contain this.",
  )
  .option(
    "--ids <ids:string>",
    "Comma-separated operationIDs, overrides the rest.",
  )
  .option("--unsafe", "Actually delete; without it the command only previews.")
  .action(async ({ file, from, ids, match, month, unsafe }) => {
    p.intro("operations delete");

    const selection = selectionFrom({ from, ids, match });

    assertSelection({ selection });

    let operations;

    try {
      operations = await loadOperationsTargets({ file, month });
    } catch (error) {
      p.outro((error as Error).message);

      Deno.exit(1);
    }

    const selected = selectOperations({ operations, selection });

    if (selected.length === 0) {
      p.outro("Nothing matched. Nothing to do.");

      return;
    }

    showSelection({ operations: selected });

    if (!unsafe) {
      p.log.warn(
        `${UNSAFE_HINT}\nWould soft-delete ${selected.length} op(s); ` +
          "the rows stay with deleted=true.",
      );

      p.outro("Nothing was written.");

      return;
    }

    const { failures, successes } = await applyToEach({
      apply: (operation) =>
        deleteOperation({ operationID: operation.operationID }).then(() =>
          undefined
        ),
      itemLabel: (operation) => operation.operationID,
      items: selected,
    });

    p.outro(`Done. ${successes} deleted, ${failures} failed.`);
  });
