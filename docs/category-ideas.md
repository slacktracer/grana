# Category ideas from two years of ops

Data: 2025-01-01 → 2027-01-01 (future-dated instalments included), 3.546 ops, 39
groups, 266 categories. Source: `two-years.json`
(`grana operations fetch 2025-01 --to 2026-12 --flat -f at,amount,type,account,category,comments,operationID`).

## 1. The taxonomy is item-level, not kind-level

129 of 266 categories are used once or twice — they are purchases, not
categories:

- `Coisas`: 105 ops across 40 categories, 30 of them single/double use (`Balde`,
  `Copo`, `Cuba de gelo`, `Desentupidor`, `Edredom`, `Garrafa`, `Lençol`,
  `Travesseiro`, `Pilhas`, `Quadro branco`…)
- `Comida`: `Banana`, `Carne`, `Peixe`, `Legumes`, `Fruta`, `Condimentos`,
  `Queijo ralado`, `Caldo`, `Açúcar`, `Feijão`, `Manteiga`, `Leite em Pó`
- `Saúde`: drug names (`Bup XL 300mg`, `Nebacetin 15g`,
  `Oxalato de
  Escitalopram`, `Valerato de betametasona`, `Xarope para tosse`)
  alongside `Saúde/Remédio`
- `Higiene, Banho e Beleza`: `Xampu` and `Condicionador` as separate categories
- `Ingresso`: `Café com Arte`, `Mangal das Garças`, `Museu do Encontro`,
  `Veneza Water Park`

**Merge map** (target ≈120 categories):

| fold into                     | from                                                                                                                                                                                                                                        |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Coisas/Para casa`            | Balde, Copo, Cuba de gelo, Descartáveis, Desentupidor, Edredom, Garrafa, Lençol, Travesseiro, Cortinas, Tapete, Placa, Quadro branco, Segurador de porta, Amolador de facas, Bolsa, Para casa, Diversos, Bola, Pilhas, Pilhas recarregáveis |
| `Coisas/Eletrônicos`          | Adaptador, Benjamim, Extensão Elétrica, Fonte, Pendrive, Capa para Celular, Óculos Escuros                                                                                                                                                  |
| `Comida/Ingredientes`         | Banana, Carne, Peixe, Legumes, Fruta, Condimentos, Queijo ralado, Caldo, Mel, Nescau, Nescau Light, Açúcar, Feijão, Leite em Pó, Manteiga, Churrasco, Requeijão, Tapioca                                                                    |
| `Saúde/Remédio`               | Bup XL, Nebacetin, Oxalato de Escitalopram, Valerato de betametasona, Xarope para tosse; plus the whole `Farmácia` group (`Farmácia/Esparadrapo`)                                                                                           |
| `Saúde/Outros`                | Balança, Máscara, Máscara relaxante, Lentes de Contato                                                                                                                                                                                      |
| `Higiene/Banho`               | Xampu, Condicionador                                                                                                                                                                                                                        |
| `Higiene/Fraldas`             | Fraldas, Lenços Umedecidos                                                                                                                                                                                                                  |
| `Ingresso/Passeio`            | Café com Arte, Mangal das Garças, Museu do Encontro, Veneza Water Park                                                                                                                                                                      |
| `Computador/Periféricos`      | Cabo, Conector para HD Externo, Controle, Modem/Router, Laptop                                                                                                                                                                              |
| `Vestuário/Roupa`             | Bermuda, Meias, Vestido (keep `Roupa`)                                                                                                                                                                                                      |
| `Material de Limpeza/Produto` | Sabão, Vassoura, Água Sanitária                                                                                                                                                                                                             |
| `Ferramentas/Ferramenta`      | Fita Isolante                                                                                                                                                                                                                               |
| `Transporte/App`              | Táxi (keep `Uber`)                                                                                                                                                                                                                          |
| `Mobília/Móvel`               | Estante                                                                                                                                                                                                                                     |

Keep as-is: `Serviços/*` per vendor (it matches the fixed-monthly sheet),
`Guloseimas/*`, `Estimação/*`, meals in `Comida`.

## 2. Subscriptions stuck in Limbo (58 ops, 2.756,57)

These are recurring, have a fixed day and are simply sitting in
`Limbo/Não identificado`:

| merchant                         | ops | total    | proposed category                                                  |
| -------------------------------- | --- | -------- | ------------------------------------------------------------------ |
| Claude                           | 16  | 1.760,00 | `Serviços/Claude` — **created in December, just move the old ops** |
| Farmkind                         | 6   | 463,92   | `Doação/Farmkind` exists — move them                               |
| Fly.io                           | 13  | 201,06   | `Serviços/Fly.io` (new)                                            |
| Patreon (incl. NB/NS/Blownapart) | 17  | 127,50   | `Doação/Patreon` exists — move them                                |
| Deepseek                         | 1   | 114,91   | `Serviços/Deepseek` (new)                                          |
| Amazon Kindle Unlimited          | 3   | 74,70    | `Serviços/Kindle Unlimited` (new; books stay `Coisas/Livro`)       |
| Buzzkill                         | 1   | 12,99    | `Serviços/Buzzkill` (new)                                          |
| Telegram                         | 1   | 1,49     | `Serviços/Telegram` (new)                                          |

`Limbo/Miskatonic Fund` already exists as its own category — worth checking
whether it is a recurring charge that belongs in `Doação` or `Serviços`.

## 3. Reconciliation entries need their own home (12 ops, net +1.390,47)

Nothing in Limbo is an expense in about a dozen cases — they are adjustments to
make the balance match the bank:

Cashback +593,94 / +323,88, "Ajuste. Não sei o que causou" +1.059,78,
"Discrepância notada hoje" −191,75, "Valor devolvido pela senhora Patrícia"
+50,00, "Não encontrado… para ajustar o cartão" −27,00, "Necessário para ajustar
o cartão" +27,00, "16.24 de ajuste do Render" −17,50, "Eu imagino que esta
diferença…" −220,00, "Esse valor aparece na fatura como não confirmado" −60,00,
"Descobrir" −113,08.

Proposed: new group `Ajustes` with `Cashback`, `Estorno`, `Diferença`,
`Desconhecido`. This keeps `Limbo` meaning "I don't know what this purchase
was", which is a different question from "this is not a purchase".

## 4. CNH / vehicle documents (your own note: "tenho de criar grupo CNH")

- `Boleto do Detran` −188,02
- `Exame toxicológico para CNH` −200,00
- `Registro Civil` −5,00 ×2
- plus `Nissan Kicks Sense 23/24/IPVA` (2) and `…/Seguro`, `…/Lavagem`

Proposed: group `CNH` with `Exame`, `Taxas` (Detran, Registro Civil), keeping
the car's own group for IPVA/seguro/lavagem/gasolina.

## 5. Groups that are really accounts or vendors

- `Inter` (118 ops, IOF 352,62) and `BB` (IOF, ANUIDADE CARTÃO) — both are
  accounts; `CrediFiesc` (Contribuição PF/PJ, IOF, Sobras) is a bank too.
  Proposal: group `Banco` with `IOF`, `Anuidade`, `Tarifas`, `Seguro Cartão`,
  and keep `CrediFiesc` as the employer-related contributions it already is.
- `Play Store/GOOG` (1 op) → `Serviços/Play Store`.
- `Celular/Crédito` (3) vs `Venda/Celular` (instalments) — decide which one owns
  phone purchases; today the same concept sits in two groups.
- `Miscelânea/Supermercado` is a group with exactly one category — the group
  earns nothing but indirection.
- `Limbo/Não registrado?` next to `Limbo/Não identificado` — two spellings of
  the same idea.

## 6. Categories the data says are missing

Merchants repeating in the comments without a category of their own:

| merchant                                                    | proposed                                                                                              |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Oplima (29 ops, filed under 10 different categories)        | `Ferramentas/Oplima` or `Coisas/Para casa` + note                                                     |
| Mercado Livre (2, plus the "Enrolador de cabelos")          | `Coisas/Compra online`                                                                                |
| Tudo Conveniência (2)                                       | `Comida/Conveniência` (or `Tabaco/Cigarros` when it is smokes)                                        |
| Pet Center (285,69, "???")                                  | `Estimação/Ração` or `Estimação/Remédio` once you check                                               |
| Festa Color + Planet Festas + "Fest e fest" (4 ops)         | `Presente/Festa` (birthday party cluster for the Filhocas)                                            |
| Extratora 556,90 + produto 192,41 + rodinhas 340,58 / 40,93 | `Moradia/Reparos` (exists) or new `Limbo/Eletrodoméstico` — the extratora is a purchase, not a repair |
| Registro Civil ×2, Cartório ×2, Certificadora, Fotos 3x4    | `Serviços/Documentos`                                                                                 |

## 7. Applying it

1. Create the new categories in grana: `grana categories create` — no bulk
   import yet.
2. Add the merchant patterns to `~/source/merchant-rules.json` so the pipeline
   files them automatically from next month on (`"pattern": "FLY IO"`,
   `"category": "Serviços/Fly.io"`).
3. Re-categorising the 3.546 existing ops is **not possible from grana today**:
   `operations move` only changes the account, and `patchOperation` sends
   `accountID` alone. denarii's `PATCH /operations/:id` does accept `categoryID`
   and `comments`, so a `grana operations update` (`--set-category <old> <new>`,
   or a mapping file) would be the piece to add — then this whole list is one
   command per mapping.

## Progress (2026-12-16)

The data really starts 2012-03-18, not 2014: 2012-03..2026-12 is **24,805 ops,
1,036 categories**, 59 groups. The counts above (2025-01..2026-12) are unchanged
by the older years; the subscription clusters are the same.

- **Done: step 1, Limbo subscriptions.** 63 ops moved out of
  `Limbo/Não identificado` (`operations update --ids … --unsafe`, and
  `patchOperation` for Fly.io): Claude 16 → `Serviços/Claude`, Patreon 20 →
  `Doação/Patreon`, Fly.io 15 → `Serviços/Fly.io`, Farmkind 6 →
  `Doação/Farmkind`, Kindle Unlimited 3, Deepseek 1, Buzzkill 1, Telegram 1 →
  new `Serviços/*` categories. Limbo is now 214 ops.
- **`Serviços/Fly.io` existed twice**: `43f06e9c` (2025-02-05, the real one) and
  `6894df31` (2026-03-09, its `categoryID` equals the `Serviços` groupID), 5 ops
  and 1 op. The stray op was moved to `43f06e9c`; the duplicate was soft-deleted
  through `DELETE /categories/:id` (0 ops referenced it).
  `getCategories`/`getGroups` in grana now drop `deleted` rows — denarii returns
  them — and `deleteCategory` was added to `src/lib/api.ts`; there is no
  `categories delete` command yet.
- **Done: steps 2–3 and 5, 654 ops.**
  - `Ajustes`: `Cashback` 2, `Desconhecido` 6, `Diferença` 4, `Estorno` 1 (the
    reconciliation entries from Limbo; `Do João para a conta no porco voador`
    +150,00 was left in Limbo, it is not an adjustment).
  - `CNH`: `Exame` 2 (toxicológico, exame prático), `Taxas` 4 (Detran, 2×
    Registro Civil, taxa do exame teórico). `Serviços/Cartório`,
    `Certificadora`, `Fotos 3x4` and the `Do Detran.` −7,50 in `Guloseimas/Doce`
    were left alone.
  - `Banco`: `IOF` 284, `Anuidade` 112, `Tarifas` 180 (BB/TED, BB/TPS BB,
    ENCARGOS, TRANSFERÊNCIA, CrediFiesc CADASTRO/TARIFA CADASTRO/Taxas),
    `Seguro Cartão` 59. Left: BB `AJUSTE VAR CAMBIAL` 15, `Variação cambial` 1,
    `JUROS ABSURDOS` 1, `CARTÃO BB TOTAL` 25, `Estorno de crédito/débito` 4;
    CrediFiesc `Juros` 2, `PIX` 1, `ESTORNO CARTAO AILOS` 1 (contributions and
    Sobras stay); `Itaú/Cartão de Crédito` 15. The `Inter` group is now empty.
- The subscription merchant patterns were added to
  `~/source/merchant-rules.json` so `operations prepare` files them from next
  month on.

## Left for review (2026-12-16)

Done since: Jéssica refunds already soft-deleted; `Serviços/Carro` →
`Carro Alugado/Aluguel`; JP 702 renamed
`Moradia/Condomínio Jerônimo Pimentel,
236, 702`; 40 unused categories and the
empty `Inter`, `Miscelânea`, `Carro`, `Coisas`, `Play Store`, `BB`, `Itaú`
groups deleted; **Limbo triage**: 197 → 106 (91 ops filed: 2024-07 piles,
Venvanse/Neural/Alegra/Água termal to `Farmácia`, parque/fichas/baralho/dados to
`Lazer`, Oplima/thinner/rodinhas/filtro/pregos/ prensa/desentupidor etc. to
`Casa`, festa items to `Presente/Festa`, drinks to `Comida/Conveniência`;
comments lost their item name, kept the shop; Miskatonic Fund 11 →
`Ajustes/Desconhecido`, the João +150 → `Ajustes/Estorno`; `Não registrado?`
merged into `Não identificado`); `Serviços/Documentos` (Cartório 9 +
Certificadora 4 + Fotos 3x4 2); `Play Store` split: GOOG 3 →
`Serviços/Play Store`, Taxa única −95,14 → `Software/Google Play`; **Banco**:
`Banco/Câmbio` 16 (BB câmbio), `Banco/Juros` 3 (BB + CrediFiesc), `Banco/Fatura`
40 (BB/CARTÃO BB TOTAL 25 + Itaú/Cartão de Crédito 15), `Ajustes/Estorno` +5 (BB
estornos + CrediFiesc AILOS), `CrediFiesc/PIX` → `Banco/Tarifas`.

Open:

- **Idea c — deferred to a future pass (2026-12-16)**: `Celular/Crédito` 126 vs
  `Venda/Celular` 17 — decide which group owns phone purchases (`Venda` holds
  Expense phone/electronics installments, `Celular` the line credits).
- **`Moradia/Maison Classique`** six Feb-2026 move-in entries (−10.000, −6.000,
  −1.000, −3.971,25, −3.000 and −28,75 "imobiliária").
- **Limbo 106 ops** saved for a future rework (`Não identificado` 79, `Perdido?`
  11, `VISA` 10, `Troco Errado?` 2, `Perdido!` 2, `Roubado pelo Inter` 1,
  `Registro errado?` 1).
- `Guloseimas/Doce` "Do Detran." −7,50 — fine as is (a sweet bought at Detran).

## Priority

1. ~~Move the 58 subscription ops out of Limbo~~ (done, see Progress).
2. `Ajustes` group for the 12 reconciliation entries — stops noise at the
   source.
3. CNH group — 5 ops, and you already wanted it.
4. Merge map for `Coisas`/`Comida`/`Saúde` — the tedious one; only worth doing
   together with a bulk re-categorise command.
5. `Banco` group and the account-as-group cleanup — cosmetic, do last.
