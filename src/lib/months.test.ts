import { assertEquals, assertThrows } from "@std/assert";

import { monthOf, parseMonth } from "./months.ts";

// Read an ISO timestamp as local wall-clock time, so these assertions hold in
// any machine timezone.
const localStamp = ({ iso }: { iso: string }): string =>
  new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeStyle: "medium" })
    .format(new Date(iso));

Deno.test("parseMonth covers the whole month", () => {
  const { from, month, to } = parseMonth({ month: "2026-11" });

  assertEquals(month, "2026-11");
  assertEquals(localStamp({ iso: from }), "2026-11-01 00:00:00");
  assertEquals(localStamp({ iso: to }), "2026-11-30 23:59:59");
});

Deno.test("parseMonth pads a single digit month", () => {
  assertEquals(parseMonth({ month: "2026-1" }).month, "2026-01");
});

Deno.test("parseMonth ends on the real last day", () => {
  assertEquals(
    localStamp({ iso: parseMonth({ month: "2026-02" }).to }),
    "2026-02-28 23:59:59",
  );
  assertEquals(
    localStamp({ iso: parseMonth({ month: "2026-12" }).to }),
    "2026-12-31 23:59:59",
  );
});

Deno.test("parseMonth rejects bad input", () => {
  assertThrows(
    () => parseMonth({ month: "2026-13" }),
    Error,
    "expected 01 to 12",
  );
  assertThrows(
    () => parseMonth({ month: "11/2026" }),
    Error,
    "expected YYYY-MM",
  );
  assertThrows(() => parseMonth({ month: "2026" }), Error, "expected YYYY-MM");
});

Deno.test("monthOf reads the local month of a UTC timestamp", () => {
  assertEquals(monthOf({ at: "2026-12-15T12:00:00.000Z" }), "2026-12");
  assertEquals(monthOf({ at: "2026-01-15T12:00:00.000Z" }), "2026-01");
});
