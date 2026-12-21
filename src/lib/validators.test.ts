import { assertEquals } from "@std/assert";

import { validateAmount, validateCount } from "./validators.ts";

Deno.test("validateAmount accepts a positive integer string", () => {
  assertEquals(validateAmount("10050"), undefined);
});

Deno.test("validateAmount accepts surrounding whitespace", () => {
  assertEquals(validateAmount("  10050  "), undefined);
});

Deno.test("validateAmount rejects undefined and empty", () => {
  assertEquals(typeof validateAmount(undefined), "string");
  assertEquals(typeof validateAmount(""), "string");
});

Deno.test("validateAmount rejects zero and negative", () => {
  assertEquals(typeof validateAmount("0"), "string");
  assertEquals(typeof validateAmount("-5"), "string");
});

Deno.test("validateAmount rejects decimals", () => {
  assertEquals(typeof validateAmount("10.5"), "string");
});

Deno.test("validateAmount rejects leading zeros", () => {
  assertEquals(typeof validateAmount("007"), "string");
});

Deno.test("validateAmount rejects trailing junk", () => {
  assertEquals(typeof validateAmount("100abc"), "string");
});

Deno.test("validateCount accepts a positive integer string", () => {
  assertEquals(validateCount("6"), undefined);
});

Deno.test("validateCount rejects zero, negatives and decimals", () => {
  assertEquals(typeof validateCount("0"), "string");
  assertEquals(typeof validateCount("-2"), "string");
  assertEquals(typeof validateCount("2.5"), "string");
  assertEquals(typeof validateCount(""), "string");
  assertEquals(typeof validateCount("6a"), "string");
});
