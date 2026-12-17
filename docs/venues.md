# Ingresso venues → types (applied 2026-12-16)

**Applied**: 7 categories created in `Lazer` (`Bar`, `Balada`, `Show`, `Evento`,
`Museu`, `Parque`, `Circo`), 36 ops moved (comments untouched), the 26 venue
categories and the `Ingresso` group deleted. `Café com Arte` went to `Bar` (easy
to move later). Verified: 24,822 ops, 56 groups, 1,060 categories, all in use.

## Original plan

`Cinema` (63 ops) already lives in `Lazer`. What is left in `Ingresso` is 26
venue categories, 36 ops, −1.908,50 — every name is an event or a venue, each
used 1–3 times (only 6 repeat). The idea: keep the venue name in the comment (as
now) and file the op under a **type**. The `Ingresso` group is then empty and
deleted; the type categories sit in `Lazer` next to `Cinema`.

His calls (2026-12-16): `Treze` and `1007` → Balada; `Front in Floripa` →
Evento; `Amazon Fantasy` → Parque; `Templários` → Bar. Bar vs Balada is fuzzy
for some — no per-venue categories now; he may create sub-categories inside each
type later if he wants.

## Types proposed

`Bar` · `Balada` · `Show` · `Evento` · `Museu` · `Parque` · `Circo`

## The map

| venue (category)             | ops | total   | dates             | comment hints                                                 | type    |
| ---------------------------- | --- | ------- | ----------------- | ------------------------------------------------------------- | ------- |
| Palafita                     | 3   | −60,00  | 2012-04 → 2018-01 | "Aniversário do Rafael!"                                      | Bar     |
| Café com Arte                | 3   | −113,00 | 2016-06 → 2025-08 | "Com o Rafael."                                               | Bar (?) |
| Cabôca                       | 1   | −40,00  | 2023-08           | "Cabôca."                                                     | Bar     |
| Cantinho da Fama             | 1   | −10,00  | 2017-07           |                                                               | Bar     |
| Devassa                      | 1   | −35,00  | 2016-12           |                                                               | Bar     |
| General Lee                  | 1   | −18,00  | 2017-07           |                                                               | Bar     |
| Jivago                       | 1   | −25,00  | 2017-09           |                                                               | Bar     |
| Mormaço                      | 1   | −10,00  | 2016-04           |                                                               | Bar     |
| Templários                   | 1   | −60,00  | 2013-03           | "Com Zana."                                                   | Bar     |
| Treze                        | 3   | −70,00  | 2017-04 → 2017-10 |                                                               | Balada  |
| 1007                         | 1   | −88,00  | 2017-05           |                                                               | Balada  |
| Nova Itália Danceteria       | 1   | −30,00  | 2017-01           | "Aniversário do Jerônimo. Com Kádio e João."                  | Balada  |
| Pink Elephant                | 1   | −40,00  | 2015-12           | "No réveillon com a Nude!"                                    | Balada  |
| Studio Pub                   | 1   | −20,00  | 2012-07           | "Alice in Chains Cover."                                      | Show    |
| Front in Floripa             | 1   | −35,00  | 2016-11           |                                                               | Evento  |
| MASP                         | 1   | −15,00  | 2012-12           |                                                               | Museu   |
| Instituto Brennand           | 1   | −125,00 | 2024-01           |                                                               | Museu   |
| Museu da Ilusão              | 1   | −105,00 | 2023-09           |                                                               | Museu   |
| Museu do Encontro            | 2   | −20,00  | 2022-06 → 2025-06 |                                                               | Museu   |
| Exposição Van Gogh           | 1   | −175,00 | 2023-08           |                                                               | Museu   |
| Veneza Water Park            | 3   | −468,00 | 2024-01 → 2025-08 | "Armário, cartão e crédito.", "Balneário Paraíso da Família." | Parque  |
| Mangal das Garças (atrações) | 2   | −133,00 | 2021-08 → 2025-01 |                                                               | Parque  |
| Borboletario                 | 1   | −10,50  | 2023-07           | "Mangal."                                                     | Parque  |
| Passeio de cavalo            | 1   | −30,00  | 2023-08           | "Chiquinho. Dieguito e Vanilla. Paraíso."                     | Parque  |
| Amazon Fantasy               | 1   | −83,00  | 2022-11           | "Amazon Fantasy."                                             | Parque  |
| Circo                        | 1   | −90,00  | 2023-01           | "Americano."                                                  | Circo   |

Totals by type:

| type   | venues         | ops | total   |
| ------ | -------------- | --- | ------- |
| Bar    | 9 (1 marked ?) | 13  | −371,00 |
| Balada | 4              | 6   | −228,00 |
| Show   | 1              | 1   | −20,00  |
| Evento | 1              | 1   | −35,00  |
| Museu  | 5              | 6   | −440,00 |
| Parque | 5              | 8   | −724,50 |
| Circo  | 1              | 1   | −90,00  |

## What applying it means

- 7 new categories in `Lazer` (`Bar`, `Balada`, `Show`, `Evento`, `Museu`,
  `Parque`, `Circo`), 36 op moves
  (`operations update --ids … --to "Lazer/Bar"
  --unsafe`), comments untouched
  (the venue stays in the comment).
- 26 venue categories deleted, `Ingresso` group deleted.
- Open: `Café com Arte` (Bar? or a café type).
