import { assertEquals } from "@std/assert";

import { readSecret } from "./keyring.ts";

Deno.test("readSecret drops the one trailing newline secret-tool may add", () => {
  assertEquals(readSecret({ stdout: "hunter2\n" }), "hunter2");
});

Deno.test("readSecret keeps other whitespace, which may be part of the password", () => {
  assertEquals(readSecret({ stdout: " pass word \n\n" }), " pass word \n");
});

Deno.test("readSecret leaves a secret with no newline as it is", () => {
  assertEquals(readSecret({ stdout: "hunter2" }), "hunter2");
});
