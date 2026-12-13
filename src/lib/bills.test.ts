import { assertEquals } from "@std/assert";

import type { Bill, PayableOperation } from "./bills.ts";
import {
  billState,
  billTotals,
  findBillOperation,
  matchesBill,
  sortBillLines,
  summarizeBills,
} from "./bills.ts";

const operation = (
  operationID: string,
  at: string,
  amount: number,
  comments: string,
  group = "Serviços",
  name = "Netflix",
): PayableOperation => ({
  amount,
  at,
  category: { group: { name: group }, name },
  comments,
  operationID,
});

const claro: Bill = {
  day: 20,
  match: ["CLARO"],
  name: "Internet Claro",
  value: 20000,
};

const aws: Bill = { day: 2, match: ["AWS"], name: "AWS" };

const render: Bill = {
  day: 2,
  match: ["RENDER"],
  name: "Render",
  value: 19000,
};

Deno.test("matchesBill needs the name, the amount and the day", () => {
  assertEquals(
    matchesBill({
      bill: claro,
      operation: operation("1", "2026-11-20T12:00:00Z", -19990, "Claro."),
    }),
    true,
  );

  assertEquals(
    matchesBill({
      bill: claro,
      operation: operation("1", "2026-11-20T12:00:00Z", -25000, "Claro."),
    }),
    false,
  );

  assertEquals(
    matchesBill({
      bill: claro,
      operation: operation("1", "2026-11-28T12:00:00Z", -19990, "Claro."),
    }),
    false,
  );

  assertEquals(
    matchesBill({
      bill: claro,
      operation: operation("1", "2026-11-20T12:00:00Z", -19990, "Netflix."),
    }),
    false,
  );
});

Deno.test("matchesBill can also match on the category", () => {
  assertEquals(
    matchesBill({
      bill: { category: "Moradia/Internet", day: 20, match: [], name: "Claro" },
      operation: operation(
        "1",
        "2026-11-20T12:00:00Z",
        -20000,
        "",
        "Moradia",
        "Internet",
      ),
    }),
    true,
  );
});

Deno.test("a bill without a value matches any amount on the right day", () => {
  assertEquals(
    matchesBill({
      bill: aws,
      operation: operation("1", "2026-11-02T12:00:00Z", -344, "AWS."),
    }),
    true,
  );
});

Deno.test("the default tolerance absorbs USD drift", () => {
  assertEquals(
    matchesBill({
      bill: render,
      operation: operation("1", "2026-11-02T12:00:00Z", -17478, "Render."),
    }),
    true,
  );

  assertEquals(
    matchesBill({
      bill: render,
      operation: operation("1", "2026-11-02T12:00:00Z", -24000, "Render."),
    }),
    false,
  );
});

Deno.test("findBillOperation only looks inside the month", () => {
  const operations = [
    operation("oct", "2026-10-20T12:00:00Z", -19990, "Claro."),
    operation("nov", "2026-11-20T12:00:00Z", -19990, "Claro."),
  ];

  assertEquals(
    findBillOperation({ bill: claro, month: "2026-11", operations })
      ?.operationID,
    "nov",
  );
  assertEquals(
    findBillOperation({ bill: claro, month: "2026-12", operations }),
    undefined,
  );
});

Deno.test("billState covers the month's calendar", () => {
  const base = { bill: claro, month: "2026-11", today: "2026-11-22" };

  assertEquals(billState(base), "overdue");
  assertEquals(
    billState({
      ...base,
      operation: operation("1", "2026-11-20T12:00:00Z", -19990, "Claro."),
    }),
    "paid",
  );
  assertEquals(
    billState({
      ...base,
      bill: { ...claro, accounted: { "2026-11": "credit card" } },
    }),
    "accounted",
  );
  assertEquals(billState({ ...base, bill: { ...claro, day: 25 } }), "due");
  assertEquals(billState({ ...base, bill: { ...claro, day: 28 } }), "upcoming");
  assertEquals(billState({ ...base, month: "2026-10" }), "missing");
  assertEquals(billState({ ...base, month: "2026-12" }), "future");
  assertEquals(
    billState({ ...base, bill: { ...claro, cancelled: true } }),
    "cancelled",
  );
  assertEquals(
    billState({ bill: claro, month: "2026-10", today: "2026-11-22" }),
    "missing",
  );
});

Deno.test("summarizeBills sorts by urgency and totals the month", () => {
  const netflix: Bill = {
    day: 24,
    match: ["NETFLIX"],
    name: "Netflix",
    value: 5780,
  };

  const lines = sortBillLines({
    lines: summarizeBills({
      book: { bills: [netflix, claro] },
      month: "2026-11",
      operations: [operation("1", "2026-11-24T12:00:00Z", -5190, "Netflix.")],
      today: "2026-11-22",
    }),
  });

  assertEquals(lines.map((line) => [line.bill.name, line.state]), [
    ["Internet Claro", "overdue"],
    ["Netflix", "paid"],
  ]);

  assertEquals(billTotals({ lines }), {
    paid: 5190,
    pending: 20000,
    usual: 25780,
  });
});
