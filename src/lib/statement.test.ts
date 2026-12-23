import { assertEquals, assertThrows } from "@std/assert";

import {
  parseFatura,
  parseFaturaDate,
  parseMoney,
  parseStatement,
} from "./statement.ts";

const inter = `\uFEFF Extrato Conta Corrente 
Conta ;12345
Período ;05/12/2026 a 07/12/2026
Saldo ;1.250,00

Data Lançamento;Histórico;Descrição;Valor;Saldo
06/12/2026;Pix recebido;Someone;300,00;1.250,00
06/12/2026;Compra no débito;Sorveteria        Belem        Bra;-50,00;950,00
05/12/2026;Pix enviado ;A; B;-5.000,00;1.000,00
`;

const ailos = `Conta;1
Titulares;
SOMEONE (***)
Saldo;150,5;Limite;0

Data do Extrato;23/11/2026 00:00:00;Saldo;100
ID;Titulo;Valor;Tipo;Data;Documento;Protocolo;TipoComprovante;TipoTransacao;ComprovantePix;DataTransacao
0;SALDO ANTERIOR;100;Todos;23/11/2026 00:00:00;;;0;0;False;2026-11-23 00:00:00

Data do Extrato;23/11/2026 00:00:00;Saldo;150,5
ID;Titulo;Valor;Tipo;Data;Documento;Protocolo;TipoComprovante;TipoTransacao;ComprovantePix;DataTransacao
;CR. INTERNET -  COMPANY;123,09;Credito;23/11/2026 00:00:00;1;;2;0;False;2026-11-22 20:20:33
;DB. COTAS;72,59;Debito;23/11/2026 00:00:00;1;;1;0;False;2026-11-23 21:04:04
`;

const fatura = `R$ 9.200,44
-R$ 350,00
VBN RESTAURANTE
Outros
-R$ 301,76
DEEPSEERWEA
Domingo, 20 de dez
Restaurantes
-R$ 1.110,63
IFOODCOM AGENCIA DE R  OSASCO        BRA
Antecipar fatura
`;

Deno.test("parseMoney reads Brazilian amounts, with or without cents", () => {
  assertEquals(parseMoney({ value: "-5.000,00" }), -500000);
  assertEquals(parseMoney({ value: "14770,6" }), 1477060);
  assertEquals(parseMoney({ value: "100" }), 10000);
  assertEquals(parseMoney({ value: "-R$ 1.234,56" }), -123456);
  assertEquals(parseMoney({ value: "-0,26" }), -26);
  assertEquals(parseMoney({ value: "9200.44" }), undefined);
  assertEquals(parseMoney({ value: "" }), undefined);
});

Deno.test("parseStatement reads Inter and checks the running balance", () => {
  const statement = parseStatement({ text: inter });

  assertEquals(statement.closing, 125000);
  assertEquals(statement.start, "2026-12-05");
  assertEquals(statement.end, "2026-12-07");
  assertEquals(statement.warnings, []);
  assertEquals(statement.lines, [
    { amount: 30000, date: "2026-12-06", description: "Pix recebido Someone" },
    {
      amount: -5000,
      date: "2026-12-06",
      description: "Compra no débito Sorveteria Belem Bra",
    },
    { amount: -500000, date: "2026-12-05", description: "Pix enviado A; B" },
  ]);
});

Deno.test("parseStatement warns when an Inter row is missing", () => {
  const text = inter.split("\n").filter((row) => !row.includes("Sorveteria"))
    .join("\n");

  assertEquals(parseStatement({ text }).warnings.length, 1);
});

Deno.test("parseStatement reads CrediFiesc: sign from Tipo, transaction day", () => {
  const statement = parseStatement({ text: ailos });

  assertEquals(statement.closing, 15050);
  assertEquals(statement.warnings, []);
  assertEquals(statement.lines, [
    {
      amount: 12309,
      date: "2026-11-22",
      description: "CR. INTERNET - COMPANY",
    },
    { amount: -7259, date: "2026-11-23", description: "DB. COTAS" },
  ]);
});

Deno.test("parseStatement warns when a CrediFiesc day does not add up", () => {
  const text = ailos.replace("72,59", "70,59");

  assertEquals(parseStatement({ text }).warnings.length, 1);
});

Deno.test("parseStatement rejects other files", () => {
  assertThrows(() => parseStatement({ text: "a;b\n1;2" }));
});

Deno.test("parseFaturaDate takes the latest year not after today", () => {
  const today = "2027-01-03";

  assertEquals(
    parseFaturaDate({ line: "Domingo, 20 de dez", today }),
    "2026-12-20",
  );
  assertEquals(
    parseFaturaDate({ line: "Terça-feira, 2 de janeiro", today }),
    "2027-01-02",
  );
  assertEquals(
    parseFaturaDate({ line: "1 de março de 2026", today }),
    "2026-03-01",
  );
  assertEquals(parseFaturaDate({ line: "Hoje", today }), today);
  assertEquals(parseFaturaDate({ line: "Restaurantes", today }), undefined);
});

Deno.test("parseFatura keeps purchases above the first day, undated", () => {
  const statement = parseFatura({ text: fatura, today: "2026-12-22" });

  assertEquals(statement.lines, [
    { amount: -35000, date: undefined, description: "VBN RESTAURANTE" },
    { amount: -30176, date: undefined, description: "DEEPSEERWEA" },
    {
      amount: -111063,
      date: "2026-12-20",
      description: "IFOODCOM AGENCIA DE R OSASCO BRA",
    },
  ]);
  assertEquals(statement.start, "2026-12-20");
  assertEquals(statement.end, "2026-12-22");
  assertEquals(statement.warnings.length, 1);
});

Deno.test("parseFatura rejects text without purchases", () => {
  assertThrows(() => parseFatura({ text: "Fatura", today: "2026-12-22" }));
});
