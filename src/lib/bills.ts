import { toWallClock } from "./classify.ts";
import { normalizeText } from "./classify.ts";

export type Bill = {
  accounted?: Record<string, string>;
  account?: string;
  cancelled?: boolean;
  category?: string;
  day: number;
  history?: { at: string; value: number }[];
  match: string[];
  name: string;
  tolerance?: number;
  value?: number;
  window?: number;
};

export type BillBook = { bills: Bill[] };

export type PayableOperation = {
  amount: number;
  at: string;
  atTimezone?: string;
  category?: { name?: string; group?: { name?: string } };
  comments?: string | null;
  operationID: string;
};

export type BillState =
  | "paid"
  | "accounted"
  | "overdue"
  | "due"
  | "upcoming"
  | "missing"
  | "future"
  | "cancelled";

export type BillLine = {
  bill: Bill;
  detail: string;
  operation?: PayableOperation;
  state: BillState;
};

export const DEFAULT_TOLERANCE = 500;

export const DEFAULT_WINDOW = 6;

export const monthOf = ({ date }: { date: string }): string => date.slice(0, 7);

export const localDate = (
  { operation }: { operation: PayableOperation },
): string =>
  toWallClock({ at: operation.at, timezone: operation.atTimezone }).slice(
    0,
    10,
  );

export const categoryLabel = (
  { operation }: { operation: PayableOperation },
): string => {
  const name = operation.category?.name;

  if (!name) return "";

  const group = operation.category?.group?.name;

  return group ? `${group}/${name}` : name;
};

export const billAmount = ({ bill }: { bill: Bill }): number | undefined =>
  bill.value;

export const billTolerance = ({ bill }: { bill: Bill }): number =>
  bill.tolerance ??
    (bill.value
      ? Math.max(DEFAULT_TOLERANCE, Math.round(bill.value * 0.15))
      : DEFAULT_TOLERANCE);

export const matchesBill = (
  { bill, operation }: { bill: Bill; operation: PayableOperation },
): boolean => {
  const comments = normalizeText({ value: operation.comments ?? "" });

  const category = normalizeText({ value: categoryLabel({ operation }) });

  const named =
    bill.match.some((pattern) =>
      comments.includes(normalizeText({ value: pattern }))
    ) || (bill.category
      ? category === normalizeText({ value: bill.category })
      : false);

  if (!named) return false;

  if (bill.value !== undefined) {
    const delta = Math.abs(Math.abs(operation.amount) - bill.value);

    if (delta > billTolerance({ bill })) return false;
  }

  const day = Number(localDate({ operation }).slice(8, 10));

  return Math.abs(day - bill.day) <= (bill.window ?? DEFAULT_WINDOW);
};

export const findBillOperation = (
  {
    bill,
    month,
    operations,
  }: { bill: Bill; month: string; operations: PayableOperation[] },
): PayableOperation | undefined =>
  operations.find((operation) =>
    localDate({ operation }).startsWith(month) &&
    matchesBill({ bill, operation })
  );

export const billState = (
  {
    bill,
    month,
    operation,
    today,
  }: {
    bill: Bill;
    month: string;
    operation?: PayableOperation;
    today: string;
  },
): BillState => {
  if (bill.cancelled) return "cancelled";

  if (operation) return "paid";

  if (bill.accounted?.[month]) return "accounted";

  const currentMonth = monthOf({ date: today });

  if (month < currentMonth) return "missing";

  if (month > currentMonth) return "future";

  const todayDay = Number(today.slice(8, 10));

  if (bill.day < todayDay) return "overdue";

  if (bill.day - todayDay <= 5) return "due";

  return "upcoming";
};

export const summarizeBills = (
  {
    book,
    month,
    operations,
    today,
  }: {
    book: BillBook;
    month: string;
    operations: PayableOperation[];
    today: string;
  },
): BillLine[] =>
  book.bills.map((bill) => {
    const operation = findBillOperation({ bill, month, operations });

    const state = billState({ bill, month, operation, today });

    return {
      bill,
      detail: operation
        ? `paid ${localDate({ operation })} ${
          (operation.amount / 100).toFixed(2)
        }`
        : [
          bill.accounted?.[month] ? `accounted: ${bill.accounted[month]}` : "",
          bill.value ? `usual ${(bill.value / 100).toFixed(2)}` : "",
          bill.history?.[0]
            ? `last ${(bill.history[0].value / 100).toFixed(2)} on ${
              bill.history[0].at
            }`
            : "",
        ].filter(Boolean).join(" | "),
      operation,
      state,
    };
  });

export const STATE_ORDER: BillState[] = [
  "overdue",
  "due",
  "missing",
  "accounted",
  "upcoming",
  "paid",
  "future",
  "cancelled",
];

export const sortBillLines = ({ lines }: { lines: BillLine[] }): BillLine[] =>
  [...lines].sort((a, b) => {
    const order = STATE_ORDER.indexOf(a.state) - STATE_ORDER.indexOf(b.state);

    return order !== 0 ? order : a.bill.day - b.bill.day;
  });

export const billTotals = ({ lines }: { lines: BillLine[] }): {
  paid: number;
  pending: number;
  usual: number;
} => {
  let paid = 0;

  let pending = 0;

  let usual = 0;

  for (const line of lines) {
    if (line.state === "cancelled") continue;

    usual += line.bill.value ?? 0;

    if (line.operation) paid += Math.abs(line.operation.amount);

    if (line.state === "overdue" || line.state === "missing") {
      pending += line.bill.value ?? 0;
    }
  }

  return { paid, pending, usual };
};
