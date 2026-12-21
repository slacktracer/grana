import { assertEquals } from "@std/assert";

import {
  parseLogTimestamp,
  parseNotificationLog,
  splitLogBlocks,
} from "./notifications.ts";

// A "Notification Log" export of the Inter app: text first, timestamp after.
const exported = `Inter

Compra no crédito
Olá, Thiago. Você acaba de comprar R$ 147,00 em DODA EXPRESS. A compra foi no crédito nacional, com o cartão final 1807.

18 Dec 2026 22:05:59


Saldo insuficiente. Sua compra em 18/12/2026 no estabelecimento DODA EXPRESS           BELEM         BRA não foi autorizada.

18 Dec 2026 22:05:19


Pix enviado
Você fez um Pix no valor de R$ 1.250,00 para Luiz Carlos Lima Barroso.

18 Dec 2026 11:39:01



18 Dec 2026 10:10:24


Olá Thiago, você acaba de comprar no débito no REDE SUPERMERCADO MAIS o valor de R$ 145,34.

18 Dec 2026 10:10:24
`;

Deno.test("parseLogTimestamp reads English and Portuguese months", () => {
  assertEquals(parseLogTimestamp({ line: "8 Dec 2026 09:44:14" }), {
    at: "2026-12-08T09:44",
    stamp: "2026-12-08T09:44:14",
  });

  assertEquals(
    parseLogTimestamp({ line: "18 dez. 2026 22:05:59" })?.at,
    "2026-12-18T22:05",
  );

  assertEquals(parseLogTimestamp({ line: "18/12/2026 22:05" }), undefined);

  assertEquals(parseLogTimestamp({ line: "18 Foo 2026 22:05:59" }), undefined);
});

Deno.test("splitLogBlocks ends each block at its timestamp, header dropped", () => {
  const blocks = splitLogBlocks({ lines: exported.split("\n") });

  assertEquals(blocks.length, 5);

  assertEquals(blocks[0].body.startsWith("Compra no crédito Olá"), true);

  assertEquals(blocks[3].body, "");
});

Deno.test("parseNotificationLog reads purchases, skips declined and empty", () => {
  const { notifications, warnings } = parseNotificationLog({ text: exported });

  assertEquals(notifications, [
    {
      amount: -14700,
      at: "2026-12-18T22:05",
      cardFinal: "1807",
      kind: "credit",
      recipient: "DODA EXPRESS",
    },
    {
      amount: -125000,
      at: "2026-12-18T11:39",
      cardFinal: "",
      kind: "pixOut",
      recipient: "Luiz Carlos Lima Barroso",
    },
    {
      amount: -14534,
      at: "2026-12-18T10:10",
      cardFinal: "",
      kind: "debit",
      recipient: "REDE SUPERMERCADO MAIS",
    },
  ]);

  // The declined one shares the minute with the real purchase and must still
  // be reported.
  assertEquals(warnings, ["2026-12-18T22:05: declined, not an op"]);
});

Deno.test("parseNotificationLog keeps one copy of a repeated export", () => {
  const { notifications } = parseNotificationLog({
    text: exported + exported,
  });

  assertEquals(notifications.length, 3);
});

Deno.test("parseNotificationLog keeps two same-minute purchases", () => {
  const twice =
    `Olá Thiago, você acaba de comprar no débito no DROGASIL 3133 o valor de R$ 14,48.

18 Dec 2026 10:46:57

Olá Thiago, você acaba de comprar no débito no DROGASIL 3133 o valor de R$ 14,48.

18 Dec 2026 10:46:12
`;

  assertEquals(parseNotificationLog({ text: twice }).notifications.length, 2);
});
