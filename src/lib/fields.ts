export type Field = string;

export const parseFields = (
  { available, value }: { available: string[]; value: string },
): Field[] => {
  const wanted = value
    .split(",")
    .map((field) => field.trim())
    .filter(Boolean);

  const unknown = wanted.filter((field) => !available.includes(field));

  if (unknown.length > 0) {
    throw new Error(
      `Unknown field(s): ${unknown.join(", ")}. Available: ${
        available.join(", ")
      }`,
    );
  }

  return [...new Set(wanted)];
};

export const projectFields = <T extends Record<string, unknown>>(
  { fields, items }: { fields: Field[]; items: T[] },
): Record<string, unknown>[] =>
  items.map((item) =>
    Object.fromEntries(fields.map((field) => [field, item[field]]))
  );

export type FlatOperation = {
  account: string;
  amount: number;
  at: string;
  category: string;
  comments: string;
  operationID: string;
  type: string;
};

export const FLAT_FIELDS = [
  "account",
  "amount",
  "at",
  "category",
  "comments",
  "operationID",
  "type",
];

export const flattenOperation = (
  { operation }: { operation: Record<string, unknown> },
): FlatOperation => {
  const account = operation.account as { name?: string } | undefined;

  const category = operation.category as
    | { group?: { name?: string }; name?: string }
    | undefined;

  const group = category?.group?.name;

  return {
    account: account?.name ?? "",
    amount: operation.amount as number,
    at: operation.at as string,
    category: category?.name
      ? (group ? `${group}/${category.name}` : category.name)
      : "",
    comments: (operation.comments as string) ?? "",
    operationID: operation.operationID as string,
    type: operation.type as string,
  };
};
