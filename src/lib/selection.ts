import { normalizeText } from "./classify.ts";

export type Selection = {
  from?: string;
  ids?: string[];
  match?: string;
};

export type SelectableOperation = {
  category?: { name?: string; group?: { name?: string } };
  comments?: string | null;
  operationID: string;
};

export const operationCategoryLabel = (
  { operation }: { operation: SelectableOperation },
): string => {
  const name = operation.category?.name;

  if (!name) return "";

  const group = operation.category?.group?.name;

  return group ? `${group}/${name}` : name;
};

export const hasSelection = (
  { selection }: { selection: Selection },
): boolean =>
  Boolean(selection.from || selection.match || selection.ids?.length);

export const matchesSelection = (
  {
    operation,
    selection,
  }: { operation: SelectableOperation; selection: Selection },
): boolean => {
  if (selection.ids && selection.ids.length > 0) {
    return selection.ids.includes(operation.operationID);
  }

  const label = operationCategoryLabel({ operation });

  const byCategory = selection.from
    ? [
      normalizeText({ value: label }),
      normalizeText({ value: operation.category?.name ?? "" }),
    ].includes(normalizeText({ value: selection.from }))
    : true;

  if (!byCategory) return false;

  if (!selection.match) return true;

  const wanted = normalizeText({ value: selection.match });

  return normalizeText({ value: operation.comments ?? "" }).includes(wanted);
};

export const selectOperations = <T extends SelectableOperation>(
  { operations, selection }: { operations: T[]; selection: Selection },
): T[] =>
  operations.filter((operation) => matchesSelection({ operation, selection }));
