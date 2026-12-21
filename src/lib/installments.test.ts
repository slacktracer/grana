import { assertEquals, assertThrows } from "@std/assert";

import {
  addMonthsISO,
  installmentComment,
  makeInstallmentSchedule,
  parseFirstAt,
} from "./installments.ts";

Deno.test("addMonthsISO keeps the local day and time one month later", () => {
  const at = new Date(2026, 11, 21, 13, 51).toISOString();

  assertEquals(
    addMonthsISO({ at, months: 1 }),
    new Date(2027, 0, 21, 13, 51).toISOString(),
  );
});

Deno.test("addMonthsISO rolls the year over", () => {
  const at = new Date(2026, 11, 21, 13, 51).toISOString();

  assertEquals(
    addMonthsISO({ at, months: 2 }),
    new Date(2027, 1, 21, 13, 51).toISOString(),
  );
});

Deno.test("addMonthsISO clamps the day to the end of the month", () => {
  const at = new Date(2027, 0, 31, 9, 0).toISOString();

  assertEquals(
    addMonthsISO({ at, months: 1 }),
    new Date(2027, 1, 28, 9, 0).toISOString(),
  );
});

Deno.test("addMonthsISO clamps to the leap day in a leap year", () => {
  const at = new Date(2024, 0, 31, 9, 0).toISOString();

  assertEquals(
    addMonthsISO({ at, months: 1 }),
    new Date(2024, 1, 29, 9, 0).toISOString(),
  );
});

Deno.test("addMonthsISO rejects an invalid date", () => {
  assertThrows(() => addMonthsISO({ at: "nope", months: 1 }));
});

Deno.test("installmentComment prefixes the index and count", () => {
  assertEquals(
    installmentComment({ comments: "Máquina de lavar.", count: 6, index: 0 }),
    "1/6. Máquina de lavar.",
  );
  assertEquals(
    installmentComment({ comments: "Máquina de lavar.", count: 6, index: 5 }),
    "6/6. Máquina de lavar.",
  );
});

Deno.test("installmentComment omits the space with empty comments", () => {
  assertEquals(
    installmentComment({ comments: "", count: 2, index: 0 }),
    "1/2.",
  );
});

Deno.test("makeInstallmentSchedule makes one row per month", () => {
  const at = new Date(2026, 11, 21, 13, 51).toISOString();
  const rows = makeInstallmentSchedule({ at, comments: "Forno.", count: 3 });

  assertEquals(rows, [
    {
      at: new Date(2026, 11, 21, 13, 51).toISOString(),
      comments: "1/3. Forno.",
    },
    {
      at: new Date(2027, 0, 21, 13, 51).toISOString(),
      comments: "2/3. Forno.",
    },
    {
      at: new Date(2027, 1, 21, 13, 51).toISOString(),
      comments: "3/3. Forno.",
    },
  ]);
});

Deno.test("parseFirstAt reads a local date and time", () => {
  assertEquals(
    parseFirstAt({ value: "2026-12-21 13:51" }),
    new Date(2026, 11, 21, 13, 51).toISOString(),
  );
  assertEquals(
    parseFirstAt({ value: "2026-12-21T13:51" }),
    new Date(2026, 11, 21, 13, 51).toISOString(),
  );
});

Deno.test("parseFirstAt rejects garbage", () => {
  assertThrows(() => parseFirstAt({ value: "not a date" }));
});
