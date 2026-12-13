import { Command } from "@cliffy/command";
import * as p from "@clack/prompts";

import { patchOperation } from "../../lib/api.ts";
import { applyToEach } from "../../lib/applyToEach.ts";
import { selectOperations } from "../../lib/selection.ts";
import {
  assertSelection,
  loadOperationsTargets,
  resolveTargetCategory,
  selectionFrom,
  showSelection,
  UNSAFE_HINT,
} from "./shared.ts";

export const updateOperationsCommand = new Command()
  .description(
    "Re-categorise or re-comment operations. Disabled by default, needs --unsafe.",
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
  .option("--to <category:string>", "New category, Group/Name or name.")
  .option(
    "--comments <text:string>",
    "New comments, replaces the current ones.",
  )
  .option("--unsafe", "Actually write; without it the command only previews.")
  .action(async ({ comments, file, from, ids, match, month, to, unsafe }) => {
    p.intro("operations update");

    const selection = selectionFrom({ from, ids, match });

    assertSelection({ selection });

    if (!to && comments === undefined) {
      p.outro(
        "Nothing to change: pass --to <category> and/or --comments <text>.",
      );

      Deno.exit(1);
    }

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

    let categoryID: string | undefined;

    if (to) {
      categoryID = await resolveTargetCategory({ to }).catch((error: Error) => {
        p.outro(error.message);

        Deno.exit(1);
      });
    }

    showSelection({ operations: selected });

    const change = [
      to ? `category -> ${to}` : "",
      comments === undefined ? "" : `comments -> "${comments}"`,
    ].filter(Boolean).join(", ");

    if (!unsafe) {
      p.log.warn(
        `${UNSAFE_HINT}\nWould set ${change} on ${selected.length} op(s).`,
      );

      p.outro("Nothing was written.");

      return;
    }

    const { failures, successes } = await applyToEach({
      apply: (operation) =>
        patchOperation({
          data: {
            ...(categoryID ? { categoryID } : {}),
            ...(comments === undefined ? {} : { comments }),
          },
          operationID: operation.operationID,
        }).then(() => undefined),
      itemLabel: (operation) => operation.operationID,
      items: selected,
    });

    p.outro(`Done. ${successes} updated, ${failures} failed.`);
  });
