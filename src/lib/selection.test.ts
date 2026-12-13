import { assertEquals } from "@std/assert";

import {
  hasSelection,
  operationCategoryLabel,
  selectOperations,
} from "./selection.ts";

const make = (
  operationID: string,
  group: string,
  name: string,
  comments = "",
) => ({
  category: { group: { name: group }, name: name },
  comments,
  operationID,
});

const operations = [
  make("a", "Limbo", "Não identificado", "Fly.io."),
  make("b", "Limbo", "Não identificado", "Deepseek."),
  make("c", "Doação", "Patreon", "NB."),
];

Deno.test("operationCategoryLabel joins group and name", () => {
  assertEquals(
    operationCategoryLabel({ operation: operations[0] }),
    "Limbo/Não identificado",
  );
  assertEquals(
    operationCategoryLabel({
      operation: { operationID: "x", category: { name: "Patreon" } },
    }),
    "Patreon",
  );
  assertEquals(operationCategoryLabel({ operation: { operationID: "x" } }), "");
});

Deno.test("hasSelection needs at least one criterion", () => {
  assertEquals(hasSelection({ selection: {} }), false);
  assertEquals(hasSelection({ selection: { ids: [] } }), false);
  assertEquals(
    hasSelection({ selection: { from: "Limbo/Não identificado" } }),
    true,
  );
});

Deno.test("selectOperations by category label", () => {
  assertEquals(
    selectOperations({
      operations,
      selection: { from: "Limbo/Não identificado" },
    }).map((o) => o.operationID),
    ["a", "b"],
  );
});

Deno.test("selectOperations by bare category name", () => {
  assertEquals(
    selectOperations({ operations, selection: { from: "Patreon" } }).map((o) =>
      o.operationID
    ),
    ["c"],
  );
});

Deno.test("selectOperations narrows with match on comments", () => {
  assertEquals(
    selectOperations({
      operations,
      selection: { from: "Limbo/Não identificado", match: "fly.io" },
    }).map((o) => o.operationID),
    ["a"],
  );
});

Deno.test("selectOperations by explicit ids ignores other criteria", () => {
  assertEquals(
    selectOperations({
      operations,
      selection: { from: "Patreon", ids: ["a"] },
    }).map((o) => o.operationID),
    ["a"],
  );
});

Deno.test("selectOperations matches nothing when the category is wrong", () => {
  assertEquals(
    selectOperations({ operations, selection: { from: "Serviços/Claude" } }),
    [],
  );
});
