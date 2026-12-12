import { assertEquals, assertThrows } from "@std/assert";

import { flattenOperation, parseFields, projectFields } from "./fields.ts";

const available = ["account", "amount", "at", "category", "comments"];

Deno.test("parseFields keeps the requested order and drops duplicates", () => {
  assertEquals(
    parseFields({ available, value: "at, amount ,at" }),
    ["at", "amount"],
  );
});

Deno.test("parseFields rejects unknown fields and lists the valid ones", () => {
  assertThrows(
    () => parseFields({ available, value: "at,merchant" }),
    Error,
    "Unknown field(s): merchant. Available: account, amount, at, category, comments",
  );
});

Deno.test("projectFields keeps only the requested keys", () => {
  const operation = {
    account: { name: "Inter" },
    amount: -4000,
    at: "2026-12-10T19:48:00.000Z",
    comments: "Doda.",
    operationID: "abc",
  };

  assertEquals(
    projectFields({ fields: ["at", "amount"], items: [operation] }),
    [
      { at: "2026-12-10T19:48:00.000Z", amount: -4000 },
    ],
  );
});

Deno.test("flattenOperation turns names into plain strings", () => {
  const operation = {
    account: { name: "MasterCard Inter" },
    amount: -4000,
    at: "2026-12-10T19:48:00.000Z",
    category: { categoryID: "x", group: { name: "Tabaco" }, name: "Cigarros" },
    comments: "Doda.",
    operationID: "abc",
    type: "Expense",
  };

  assertEquals(flattenOperation({ operation }), {
    account: "MasterCard Inter",
    amount: -4000,
    at: "2026-12-10T19:48:00.000Z",
    category: "Tabaco/Cigarros",
    comments: "Doda.",
    operationID: "abc",
    type: "Expense",
  });
});
