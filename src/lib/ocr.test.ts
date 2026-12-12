import { assertEquals } from "@std/assert";

import { missingLanguages, parseLanguages, requestedLanguages } from "./ocr.ts";

Deno.test("parseLanguages drops the header line and blanks", () => {
  assertEquals(
    parseLanguages({
      output:
        "List of available languages in /usr/share/tessdata (2):\neng\npor\n",
    }),
    ["eng", "por"],
  );
});

Deno.test("requestedLanguages splits a combined code", () => {
  assertEquals(requestedLanguages({ lang: "por+eng" }), ["por", "eng"]);
  assertEquals(requestedLanguages({ lang: " por " }), ["por"]);
});

Deno.test("missingLanguages names what is not installed", () => {
  assertEquals(
    missingLanguages({ available: ["eng"], lang: "por" }),
    ["por"],
  );
  assertEquals(
    missingLanguages({ available: ["eng", "por"], lang: "por+eng" }),
    [],
  );
});
