import { assertEquals, assertThrows } from "@std/assert";

import {
  dedupeNotifications,
  formatNotifications,
  parseAmount,
  parseCardFinal,
  parseNotifications,
  readNotifications,
  splitBlocks,
} from "./notifications.ts";

// OCR captured with tesseract 5 (eng) from the Inter notification screenshots.
const creditWrappedMerchant = `
J Inter 04/12/2026 22:52

Compra no crédito
Ol3, Thiago. Vocé acaba de comprar
R$ 110,00 em ANTHROPIC* CLAUDE
SUB. A compra foi no crédito nacional,
com o cartdo final 1807.

No rules triggered
`;

const pixWithSplitAmount = `
a Inter 04/12/2026 18:01

Pix enviado
Vocé fez um Pix no valor de
R$ 1.000,00 para Lorena Maria
Barbalho Padrao.
No rules triggered
`;

const debit = `
Inter 05/12/2026 15:39
Olá, Thiago, você acaba de comprar no
débito no BURGER KING o valor de R$
93,80.
No rules triggered
`;

const pixIn = `
Inter 06/12/2026 11:53
Pix recebido
Jessica Ranieri Santana Conduru
Viegas te enviou um Pix de R$ 267,00
creditado na sua conta final
***3361-0.
No rules triggered
`;

const boleto = `
J Inter 03/12/2026 15:55
Novo boleto disponivel
O boleto de UNIMED BELEM
COOPERATIVA DE TRABALHO
MEDICO foi emitido no valor de R$
1086.47. Pague ou agende.
No rules triggered
`;

Deno.test("parseAmount handles Brazilian and boleto formats", () => {
  assertEquals(parseAmount({ value: "53,90" }), 5390);
  assertEquals(parseAmount({ value: "1.000,00" }), 100000);
  assertEquals(parseAmount({ value: "1086.47" }), 108647);
  assertEquals(parseAmount({ value: "1.086" }), 108600);
  assertEquals(parseAmount({ value: "40" }), 4000);
  assertThrows(() => parseAmount({ value: "R$" }));
});

Deno.test("parseCardFinal reads the card from the footer sentence", () => {
  assertEquals(parseCardFinal({ body: "com o cartão final 5723." }), "5723");
  assertEquals(parseCardFinal({ body: "com o cardto final 1807." }), "1807");
  assertEquals(parseCardFinal({ body: "com o cartdo final 1807." }), "1807");
  assertEquals(
    parseCardFinal({ body: "creditado na sua conta final ***3361-0." }),
    "",
  );
  assertEquals(parseCardFinal({ body: "Pix enviado" }), "");
});

Deno.test("parseNotifications reads a credit purchase with a wrapped merchant", () => {
  const { notifications, warnings } = parseNotifications({
    text: creditWrappedMerchant,
  });

  assertEquals(warnings, []);
  assertEquals(notifications.length, 1);
  assertEquals(notifications[0], {
    amount: -11000,
    at: "2026-12-04T22:52",
    cardFinal: "1807",
    kind: "credit",
    recipient: "ANTHROPIC* CLAUDE SUB",
  });
});

Deno.test("parseNotifications reads an amount split across lines", () => {
  const { notifications } = parseNotifications({ text: pixWithSplitAmount });

  assertEquals(notifications, [{
    amount: -100000,
    at: "2026-12-04T18:01",
    cardFinal: "",
    kind: "pixOut",
    recipient: "Lorena Maria Barbalho Padrao",
  }]);
});

Deno.test("parseNotifications reads a debit purchase", () => {
  const { notifications } = parseNotifications({ text: debit });

  assertEquals(notifications, [{
    amount: -9380,
    at: "2026-12-05T15:39",
    cardFinal: "",
    kind: "debit",
    recipient: "BURGER KING",
  }]);
});

Deno.test("parseNotifications reads a received Pix as income", () => {
  const { notifications } = parseNotifications({ text: pixIn });

  assertEquals(notifications, [{
    amount: 26700,
    at: "2026-12-06T11:53",
    cardFinal: "",
    kind: "pixIn",
    recipient: "Jessica Ranieri Santana Conduru Viegas",
  }]);
});

Deno.test("parseNotifications skips boletos and reports them", () => {
  const { notifications, warnings } = parseNotifications({ text: boleto });

  assertEquals(notifications, []);
  assertEquals(warnings, ["2026-12-03T15:55: boleto, not an op"]);
});

Deno.test("parseNotifications warns about a cut-off block", () => {
  const { notifications, warnings } = parseNotifications({
    text: "Inter 03/12/2026 15:38\n",
  });

  assertEquals(notifications, []);
  assertEquals(warnings, ["2026-12-03T15:38: cut off, no text"]);
});

Deno.test("parseNotifications drops warnings that another screenshot resolved", () => {
  const cutOff =
    "Inter 04/12/2026 22:52\nCompra no crédito\nOl3, Thiago. Vocé acaba\n";

  const { notifications, warnings } = parseNotifications({
    text: cutOff + creditWrappedMerchant,
  });

  assertEquals(warnings, []);
  assertEquals(notifications.length, 1);
});

Deno.test("parseNotifications drops the same notification seen twice", () => {
  const text = `${creditWrappedMerchant}\n${creditWrappedMerchant}`;

  const { notifications } = parseNotifications({ text });

  assertEquals(notifications.length, 1);
});

Deno.test("parseNotifications sorts newest first", () => {
  const text = `${debit}\n${pixIn}`;

  const { notifications } = parseNotifications({ text });

  assertEquals(
    notifications.map((n) => n.at),
    ["2026-12-06T11:53", "2026-12-05T15:39"],
  );
});

Deno.test("splitBlocks groups lines per header and drops app chrome", () => {
  const blocks = splitBlocks({
    lines: [
      "History",
      "Inter 01/12/2026 11:20",
      "Compra no crédito",
      "No rules triggered",
      "Inter 01/12/2026 06:10",
      "Patreon",
      "Settings",
    ],
  });

  assertEquals(blocks, [
    { at: "2026-12-01T11:20", body: "Compra no crédito" },
    { at: "2026-12-01T06:10", body: "Patreon" },
  ]);
});

Deno.test("dedupeNotifications keeps the first of equal entries", () => {
  const notification = {
    amount: -4000,
    at: "2026-12-10T16:48",
    cardFinal: "",
    kind: "debit" as const,
    recipient: "DODA EXPRESS",
  };

  assertEquals(
    dedupeNotifications({ notifications: [notification, notification] }),
    [notification],
  );
});

Deno.test("formatNotifications round-trips through readNotifications", () => {
  const { notifications } = parseNotifications({
    text: `${creditWrappedMerchant}\n${pixIn}\n${debit}`,
  });

  const text = formatNotifications({ notifications });

  assertEquals(readNotifications({ text }), notifications);
});

Deno.test("readNotifications rejects a broken line", () => {
  assertThrows(
    () => readNotifications({ text: "not a notification" }),
    Error,
    "Invalid notifications line",
  );
});
