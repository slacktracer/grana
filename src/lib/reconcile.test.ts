import { assertEquals } from "@std/assert";

import type { Operation, Transfer } from "./api.ts";
import type { Entry } from "./reconcile.ts";
import {
  buildEntries,
  reconcileEntries,
  splitCancelled,
  sumAfter,
} from "./reconcile.ts";

const entry = (
  { amount, date, id }: { amount: number; date: string; id: string },
): Entry => ({ amount, date, id, label: id });

const range = { end: "2026-12-22", looseDays: 7, start: "2026-12-01" };

Deno.test("buildEntries signs transfers and uses the bank's day", () => {
  const operations = [
    {
      accountID: "a",
      amount: -7259,
      at: "2026-12-22T00:04:00.000Z",
      category: { group: { name: "Group" }, name: "Category" },
      comments: "First.\nSecond.",
      operationID: "op",
    },
    { accountID: "b", amount: -1, at: "2026-12-22T00:04:00.000Z" },
  ] as unknown as Operation[];

  const transfers = [
    {
      amount: 100,
      at: "2026-12-22T13:52:00.000Z",
      fromAccount: { name: "A" },
      fromAccountID: "a",
      toAccount: { name: "B" },
      toAccountID: "b",
      transferID: "tr",
    },
  ] as unknown as Transfer[];

  assertEquals(buildEntries({ accountID: "a", operations, transfers }), [
    {
      amount: -7259,
      date: "2026-12-21",
      id: "op",
      label: "Group/Category | First.",
    },
    { amount: -100, date: "2026-12-22", id: "tr", label: "A → B" },
  ]);

  assertEquals(
    buildEntries({ accountID: "b", operations: [], transfers })[0].amount,
    100,
  );
});

Deno.test("reconcileEntries pairs one to one, the same day first", () => {
  const result = reconcileEntries({
    ...range,
    entries: [
      entry({ amount: -500, date: "2026-12-10", id: "tenth" }),
      entry({ amount: -500, date: "2026-12-11", id: "eleventh" }),
    ],
    lines: [
      { amount: -500, date: "2026-12-11", description: "x" },
      { amount: -500, date: "2026-12-10", description: "y" },
      { amount: -500, date: "2026-12-10", description: "z" },
    ],
  });

  assertEquals(
    result.matched.map((match) => [match.line.description, match.entry.id]),
    [["x", "eleventh"], ["y", "tenth"]],
  );
  assertEquals(result.missing.map((line) => line.description), ["z"]);
  assertEquals(result.unexpected, []);
});

Deno.test("reconcileEntries reports dates that differ and what is extra", () => {
  const result = reconcileEntries({
    ...range,
    entries: [
      entry({ amount: -100, date: "2026-12-15", id: "late" }),
      entry({ amount: -200, date: "2026-12-05", id: "extra" }),
      entry({ amount: -300, date: "2027-01-05", id: "outside" }),
    ],
    lines: [{ amount: -100, date: "2026-12-10", description: "x" }],
  });

  assertEquals(result.matched, []);
  assertEquals(result.misdated.map((match) => match.entry.id), ["late"]);
  assertEquals(result.unexpected.map((item) => item.id), ["extra"]);
});

Deno.test("reconcileEntries matches undated lines after the dated ones", () => {
  const result = reconcileEntries({
    ...range,
    entries: [entry({ amount: -100, date: "2026-12-10", id: "only" })],
    lines: [
      { amount: -100, description: "undated" },
      { amount: -100, date: "2026-12-10", description: "dated" },
    ],
  });

  assertEquals(result.matched[0].line.description, "dated");
  assertEquals(result.missing[0].description, "undated");
});

Deno.test("splitCancelled takes out a returned Pix, once per pair", () => {
  const day = "2026-12-21";

  const { cancelled, rest } = splitCancelled({
    lines: [
      { amount: -100, date: day, description: "sent" },
      { amount: 100, date: day, description: "returned" },
      { amount: 100, date: day, description: "another" },
    ],
  });

  assertEquals(cancelled.map((line) => line.description), ["sent", "returned"]);
  assertEquals(rest.map((line) => line.description), ["another"]);
});

Deno.test("sumAfter adds only what is dated later", () => {
  assertEquals(
    sumAfter({
      date: "2026-12-22",
      entries: [
        entry({ amount: -1, date: "2026-12-22", id: "a" }),
        entry({ amount: -20, date: "2026-12-23", id: "b" }),
      ],
    }),
    -20,
  );
});
