import * as p from "@clack/prompts";

import type { Operation } from "../../lib/api.ts";
import { getCategories, getOperations } from "../../lib/api.ts";
import { parseMonth } from "../../lib/months.ts";
import { resolveCategoryID } from "../../lib/operationsFile.ts";
import { runWithSpinner } from "../../lib/prompts.ts";
import type { Selection } from "../../lib/selection.ts";
import { hasSelection, operationCategoryLabel } from "../../lib/selection.ts";

export const UNSAFE_HINT =
  "Preview only. These commands are disabled by default: pass --unsafe to write.";

export const loadOperationsTargets = async (
  { file, month }: { file?: string; month?: string },
): Promise<Operation[]> => {
  if (file) {
    const parsed = JSON.parse(await Deno.readTextFile(file));

    if (!Array.isArray(parsed)) throw new Error(`${file}: expected an array`);

    return parsed as Operation[];
  }

  if (!month) throw new Error("Pass --month <YYYY-MM> or --file <ops.json>");

  const range = parseMonth({ month });

  return await runWithSpinner({
    action: () => getOperations({ from: range.from, to: range.to }),
    failure: "Failed to fetch operations.",
    start: `Fetching ${range.month}...`,
    success: (list) => `${list.length} operation(s) in ${range.month}.`,
  });
};

export const selectionFrom = (
  { from, ids, match }: { from?: string; ids?: string; match?: string },
): Selection => ({
  from,
  ids: ids ? ids.split(",").map((id) => id.trim()).filter(Boolean) : undefined,
  match,
});

export const assertSelection = (
  { selection }: { selection: Selection },
): void => {
  if (hasSelection({ selection })) return;

  p.outro(
    "Refusing to run without a selection. Pass --from <Group/Name>, " +
      "--match <text> or --ids <id,id>.",
  );

  Deno.exit(1);
};

export const showSelection = (
  { operations }: { operations: Operation[] },
): void => {
  p.log.message(`\n${operations.length} operation(s) selected:\n`);

  for (const operation of operations) {
    p.log.message(
      `  ${operation.at.slice(0, 16)} | ${
        (operation.amount / 100).toFixed(2).padStart(10)
      } | ${operationCategoryLabel({ operation }).padEnd(34)} | ${
        (operation.comments ?? "").slice(0, 36).padEnd(36)
      } | ${operation.operationID}`,
    );
  }
};

export const resolveTargetCategory = async (
  { to }: { to: string },
): Promise<string> => {
  const categories = await runWithSpinner({
    action: getCategories,
    failure: "Failed to fetch categories.",
    start: "Fetching categories...",
    success: (list) => `${list.length} category(ies) loaded.`,
  });

  return resolveCategoryID({ categories, input: { category: to } });
};
