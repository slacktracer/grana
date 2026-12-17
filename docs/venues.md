# Ingresso venues → types (plan, 2026-12-16)

`Cinema` (63 ops) already lives in `Lazer`. What is left in `Ingresso` is 26
venue categories, 36 ops, −1.908,50 — every name is an event or a venue, and
each is used 1–3 times (only 6 repeat). The idea: keep the venue name in the
comment (as now) and file the op under a **type**. The `Ingresso` group would
then be empty and deleted; the type categories sit in `Lazer` next to `Cinema`
(or a new `Lazer` type per row below).

## Types proposed

`Bar` · `Balada` · `Show` · `Museu` · `Parque` · `Circo` — 6 kinds for 26
venues. Mergeable if too many: `Balada` into `Bar`, `Circo` into `Show`.

## The map

| venue (category)             | ops | total   | dates             | comment hints                                                 | type         |
| ---------------------------- | --- | ------- | ----------------- | ------------------------------------------------------------- | ------------ |
| Palafita                     | 3   | −60,00  | 2012-04 → 2018-01 | "Aniversário do Rafael!"                                      | Bar          |
| 1007                         | 1   | −88,00  | 2017-05           |                                                               | Bar          |
| Cabôca                       | 1   | −40,00  | 2023-08           | "Cabôca."                                                     | Bar          |
| Cantinho da Fama             | 1   | −10,00  | 2017-07           |                                                               | Bar          |
| Devassa                      | 1   | −35,00  | 2016-12           |                                                               | Bar          |
| General Lee                  | 1   | −18,00  | 2017-07           |                                                               | Bar          |
| Jivago                       | 1   | −25,00  | 2017-09           |                                                               | Bar          |
| Mormaço                      | 1   | −10,00  | 2016-04           |                                                               | Bar          |
| Treze                        | 3   | −70,00  | 2017-04 → 2017-10 |                                                               | Bar (?)      |
| Café com Arte                | 3   | −113,00 | 2016-06 → 2025-08 | "Com o Rafael."                                               | Bar/café (?) |
| Nova Itália Danceteria       | 1   | −30,00  | 2017-01           | "Aniversário do Jerônimo. Com Kádio e João."                  | Balada       |
| Pink Elephant                | 1   | −40,00  | 2015-12           | "No réveillon com a Nude!"                                    | Balada       |
| Studio Pub                   | 1   | −20,00  | 2012-07           | "Alice in Chains Cover."                                      | Show         |
| Front in Floripa             | 1   | −35,00  | 2016-11           |                                                               | Show         |
| Amazon Fantasy               | 1   | −83,00  | 2022-11           | "Amazon Fantasy."                                             | Show (?)     |
| MASP                         | 1   | −15,00  | 2012-12           |                                                               | Museu        |
| Instituto Brennand           | 1   | −125,00 | 2024-01           |                                                               | Museu        |
| Museu da Ilusão              | 1   | −105,00 | 2023-09           |                                                               | Museu        |
| Museu do Encontro            | 2   | −20,00  | 2022-06 → 2025-06 |                                                               | Museu        |
| Exposição Van Gogh           | 1   | −175,00 | 2023-08           |                                                               | Museu        |
| Templários                   | 1   | −60,00  | 2013-03           | "Com Zana."                                                   | Museu        |
| Veneza Water Park            | 3   | −468,00 | 2024-01 → 2025-08 | "Armário, cartão e crédito.", "Balneário Paraíso da Família." | Parque       |
| Mangal das Garças (atrações) | 2   | −133,00 | 2021-08 → 2025-01 |                                                               | Parque       |
| Borboletario                 | 1   | −10,50  | 2023-07           | "Mangal."                                                     | Parque       |
| Passeio de cavalo            | 1   | −30,00  | 2023-08           | "Chiquinho. Dieguito e Vanilla. Paraíso."                     | Parque       |
| Circo                        | 1   | −90,00  | 2023-01           | "Americano."                                                  | Circo        |

Rough totals by type:

| type              | venues | ops | total   |
| ----------------- | ------ | --- | ------- |
| Bar               | 9      | 13  | −356,00 |
| Balada            | 2      | 2   | −70,00  |
| Show              | 3      | 3   | −138,00 |
| Museu             | 6      | 7   | −500,00 |
| Parque            | 4      | 7   | −641,50 |
| Circo             | 1      | 1   | −90,00  |
| Café com Arte (?) | 1      | 3   | −113,00 |

## What applying it means

- 6 new categories in `Lazer` (`Bar`, `Balada`, `Show`, `Museu`, `Parque`,
  `Circo`) — 36 op moves
  (`operations update --ids … --to "Lazer/Bar" --unsafe`), comments untouched
  (the venue stays in the comment).
- 26 venue categories deleted, `Ingresso` group deleted.
- Questions to settle first: `Treze` (3 ops), `Café com Arte` (3),
  `Amazon
  Fantasy` — the three guesses marked (?).
