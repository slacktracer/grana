import type {
  Category,
  CreateOperationData,
  Operation,
  Transfer,
} from "./api.ts";

export const formatCategoryLabel = (category: Category): string =>
  `${category.name} (${category.group.name})`;

export const formatCents = (amount: number): string =>
  (amount / 100).toFixed(2);

export const formatCreateOperationRow = (
  {
    accountNames,
    categoryNames,
    operation,
  }: {
    accountNames: Map<string, string>;
    categoryNames: Map<string, string>;
    operation: CreateOperationData;
  },
): string => {
  const account = accountNames.get(operation.accountID) ?? operation.accountID;
  const amount = formatCents(operation.amount).padStart(10);
  const category = categoryNames.get(operation.categoryID) ??
    operation.categoryID;
  const comments = operation.comments || "(no comments)";
  const date = operation.at.slice(0, 16);
  const type = operation.type.padEnd(7);

  return `${date} | ${type} | ${amount} | ${account} | ${category} | ${comments}`;
};

export const formatOperationRow = (operation: Operation): string => {
  const amount = (operation.amount / 100).toFixed(2).padStart(10);
  const comments = operation.comments || "(no comments)";
  const date = operation.at.slice(0, 16);
  const type = operation.type.padEnd(7);

  return `${date} | ${type} | ${amount} | ${operation.account.name} | ${comments} | ${operation.operationID}`;
};

export const formatTransferLabel = (transfer: Transfer): string => {
  const amount = formatCents(transfer.amount);
  const date = transfer.at.slice(0, 10);
  const from = transfer.fromAccount.name;
  const status = transfer.confirmed ? "" : " (unconfirmed)";
  const to = transfer.toAccount.name;

  return `${from} → ${to} | $${amount} | ${date}${status}`;
};
