# Cleanup map (2026-12-16)

**Applied 2026-12-16**: `NET/Mensalidade NET` 3 → `Serviços/NET`,
`Tecido Aéreo/Mensalidade TA` 1 → `Serviços/Tecido Aéreo`, `Violão/Conserto` 2 →
`Serviços/Conserto de violão`, `Leitura/Gibi` 3 → `Lazer/Gibi`,
`Bônus/Shift Code` 13 → `Salário/Shift Code`; the 5 groups deleted. Left as they
are (his call): `Contribuição`, `Aposta`, `Pontos`, `Prêmio`,
`Orçamento Mensal`, `Saldo Inicial`, `Aluguel`. Also: the Maison Classique
−3.000 moved from `Imobiliária` to `Caução` (now 8 ops), `Imobiliária` has only
−3.971,25, and the −28,75 sits in a new `Moradia/Limbo` (comment "Maison
Classique. Imobiliária.").

The state: 24,822 ops, 62 groups, 1,077 categories — every category in use, no
empty group. What is left are 12 single-category groups and a few leftovers.

## Single-category groups

His calls already: `NET`, `Violão`, `Tecido Aéreo` → `Serviços`; `Leitura/Gibi`
→ `Lazer`.

| group / category                      | ops                                        | what it is                                                                                                          | proposal                                            |
| ------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `NET/Mensalidade NET`                 | 3 (2013, −286,30)                          | old NET bill                                                                                                        | → `Serviços/NET`; delete group                      |
| `Tecido Aéreo/Mensalidade TA`         | 1 (2012, −50,00)                           | aerial fabric class (like a gym)                                                                                    | → `Serviços/Tecido Aéreo`; delete group             |
| `Violão/Conserto`                     | 2 (2023, −240,00, "Rafael Lira. 1/2, 2/2") | a repair                                                                                                            | → `Serviços/Conserto de violão`; delete group       |
| `Leitura/Gibi`                        | 3 (2024, −82,60)                           | comics                                                                                                              | → `Lazer/Gibi`; delete group                        |
| `Bônus/Shift Code`                    | 13 (2016-12 → 2017-05, +27.380,70 Income)  | Shift Code salary, advance, 13th, VR, rescisão                                                                      | → `Salário/Shift Code`; delete group                |
| `Contribuição/Aniversariantes do mês` | 6 (2017, −40,00, "Fábrica/Shift Code.")    | work birthday pool                                                                                                  | → `Presente/Aniversariantes do mês`; delete group   |
| `Aposta/Ismael`                       | 2 (2015 +100,00; 2016 −2,00)               | a bet with Ismael                                                                                                   | → `Pessoas/Ismael`? or leave                        |
| `Pontos/Dotz`                         | 2 (2017, +25,00, "Angeloni.")              | Dotz points                                                                                                         | → `Ajustes/Cashback`                                |
| `Prêmio/Geek Hunter`                  | 1 (2017, +770,25)                          | a prize                                                                                                             | → `Salário/Prêmio`? or leave                        |
| `Orçamento Mensal/Despesas Diversas`  | 45 (2026, −91.010,00)                      | 2026 monthly envelopes: 5.000, 10.000 "Mês.", 1.500, 2.000 … with "Diaristas", "Planos de saúde", "Psicóloga" notes | decide: keep as a budget category, split, or rename |
| `Saldo Inicial/Saldo Inicial`         | 5 (2012-03-18, +13.737,79)                 | opening balances                                                                                                    | keep                                                |
| `Aluguel/Bernal do Couto, 126`        | 155 (+140.543,15 Income)                   | rent received                                                                                                       | keep                                                |

So: 4 groups go by his calls (NET, Tecido Aéreo, Violão, Leitura), 3 more by
proposal (Bônus, Contribuição, Pontos), 2 marked "?" (Aposta, Prêmio), 1 to
decide (Orçamento Mensal), 2 stay.

## Other leftovers

| item                                                                      | ops                                                                                                         | state                                                                     |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `Ingresso` venues                                                         | 26 cats, 36 ops                                                                                             | plan in `docs/venues.md` (types: Bar, Balada, Show, Museu, Parque, Circo) |
| `Venda` group (idea c)                                                    | `Celular` 17, `Aparelho Eletrônico` 8, `Imóvel` 2, `Extensão elétrica` 1, `Casa` 1 vs `Celular/Crédito` 126 | deferred to a future pass                                                 |
| `Moradia/Maison Classique` −28,75 (2026-02-16, "Classique. Imobiliária.") | 1                                                                                                           | unknown, left there                                                       |
| `Limbo`                                                                   | 106 ops                                                                                                     | saved for a future rework                                                 |
| `CrediFiesc`                                                              | `Contribuição PF` 102, `Contribuição PJ` 106, `Sobras` 24                                                   | fine as is (employer-related)                                             |

## Name fixes (2026-12-16)

12 categories had a control character (`\x1a`) in place of an accented letter
from an old import, plus 3 accent typos; all renamed:

`Saúde/Aferidor de pressão`, `Saúde/Bota ortopédica`,
`Eletrônicos/Capa impermeável para telefone`, `Mercado/Castanha do Pará`,
`Estimação/Castração` (`Castra\x1a\x1ao`), `Moradia/Instalação de chuveiro`,
`Mercado/Massa de cupuaçu`, `Serviços/Pedágio`,
`Eletrônicos/Pilhas recarregáveis`, `Moradia/Tela de proteção`,
`Casa/Varal de chão`, `Estimação/Xixi-não`; `Serviços/Assistência Técnica` (was
Assisténcia), `Serviços/Dedetização` (was Dedetizacão),
`Vestuário e acessórios/Tênis` (was Ténis). A scan for control chars, double
spaces, leading/trailing spaces and mojibake (`Ã`, `Â`, U+FFFD) in all group and
category names is clean now.

## Comments sweep (2026-12-16)

The old import also left `\x1a` in **3,662 comments** (631 distinct words, e.g.
`Z\x1a` Zé 451×, `Rold\x1ao` Roldão 315×, `Florian\x1apolis` 26×). Fixed 3,639
ops: 252 words resolved against the clean-comment vocabulary, 344 mapped by
hand; the whole comment was rewritten per op. Left: **25 comments / 20 tokens**
that are proper names I could not guess (`Quit\x1aria` 3, `PizzaL\x1aca` 3,
`nen\x1a\x1a\x1a\x1am` 2, `T\x1aricas`, `L\x1adica`, `Maraca\x1ape`, `Pucu\x1a`,
`Condur\x1a`, `Pizzal\x1aca`, `Eletrom\x1aveis`, `Ilh\x1au`, `Queir\x1as`,
`Cain\x1a`, `D\x1adiva`, `pan\x1ao`, `Sap\x1alio`, `mal\x1ao`, `Caribe\x1ao`,
`Manch\x1aria`, `Carab\x1as`) and **26 comments with a `\ufffd`** (a lost char,
likely punctuation) — untouched.

Follow-up: his fixes applied (`PizzaLôca` → "Pizza Lôca" ×4, `Queirós`, `Cainã`,
`Dádiva`, `Sapólio`, `malão`, `Manchúria`, `Carabás`, `neném` ×4); the 10
unresolved tokens are marked `[?]` inside 12 comments (`Quit[?]ria` 3,
`T[?]ricas`, `L[?]dica`, `Maraca[?]pe`, `Pucu[?]`, `Condur[?]`,
`Eletrom[?]veis`, `Ilh[?]u`, `pan[?]o`, `Caribe[?]o`). No `\x1a` left in any
comment. `Banco/VISA` → `Banco/Cobrança não identificada`.

Final: `Quitéria` (3), `Lúdica`, `Picuí`; the other guesses applied (`Tóricas`,
`Maracaípe`, `Condurú`, `Eletromóveis`, `panão`); the 26 `\ufffd` became `.`
(one `—`: "+Barba. (Senhor líder — em casa)"); only `Ilh[?]u` and
`Pato de Caribe[?]o` stay marked. No `\x1a`, no `\ufffd` left in any comment.
