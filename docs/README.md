# docs

Longer-form notes and the OCR fixtures for the notifications pipeline. Command
reference lives in the [README](../README.md).

## `images/`

Fourteen screenshots of Inter push notifications, one month's worth of spending
(29/11/2026 → 10/12/2026) — the regression fixture for `grana operations ocr`.

**The images are not tracked** (`.gitignore` keeps them out): they are real
spending, so they stay local. Drop the screenshots in as `s01.jpeg` … `s14.jpeg`
in the order of the table below and the fixture is complete; with them in place
the folder must produce **40 notifications**, no more and no less.

| image      | notifications | covers (local, oldest → newest) | notes                 |
| ---------- | ------------- | ------------------------------- | --------------------- |
| `s01.jpeg` | 3             | 09/12 17:06 → 10/12 16:48       |                       |
| `s02.jpeg` | 3             | 08/12 13:29 → 09/12 06:05       |                       |
| `s03.jpeg` | 3             | 06/12 17:34 → 07/12 12:27       |                       |
| `s04.jpeg` | 3             | 06/12 00:42 → 06/12 17:17       |                       |
| `s05.jpeg` | 3             | 05/12 15:08 → 05/12 16:14       | last card cut off     |
| `s06.jpeg` | 3             | 04/12 23:05 → 05/12 14:52       | last card cut off     |
| `s07.jpeg` | 3             | 04/12 13:40 → 04/12 22:52       |                       |
| `s08.jpeg` | 2             | 03/12 16:08 → 03/12 23:28       | boleto card + cut off |
| `s09.jpeg` | 3             | 03/12 10:24 → 03/12 15:38       | last card cut off     |
| `s10.jpeg` | 3             | 02/12 17:46 → 03/12 10:15       |                       |
| `s11.jpeg` | 3             | 01/12 21:57 → 02/12 17:45       |                       |
| `s12.jpeg` | 2             | 01/12 15:41 → 01/12 15:53       | boleto card + cut off |
| `s13.jpeg` | 3             | 01/12 06:10 → 01/12 11:20       |                       |
| `s14.jpeg` | 3             | 29/11 18:52 → 30/11 20:02       |                       |

Consecutive screenshots overlap: the top card of one is usually the bottom card
of the previous one, sometimes cut in half. That is deliberate — it exercises
dedupe and the "cut off, resolved by another image" path.

Old WhatsApp filenames, in order: `…15.31.59.jpeg`, `…15.31.59 (1).jpeg`,
`…15.32.00.jpeg`, `…15.32.00 (1).jpeg`, `…15.32.00 (2).jpeg`, `…15.32.01.jpeg`,
`…15.32.01 (1).jpeg`, `…15.32.02.jpeg`, `…15.32.02 (1).jpeg`, `…15.32.03.jpeg`,
`…15.32.04.jpeg`, `…15.32.05.jpeg`, `…15.32.06.jpeg`, `…15.32.07.jpeg` — all
prefixed `WhatsApp Image 2026-12-12 at`. The `sNN` ids match the `shot` column
used while building `considered-ops.csv` by hand.

Two other cards live in these screenshots but are **not** operations: two
`Novo boleto disponível` cards (UNIMED, 01/12 20:12 and 03/12 15:55). The parser
is expected to skip them and say so.

### Checking the fixture

```bash
grana operations ocr docs/images -o /tmp/notifications.txt
```

Expect `40 notification(s) written` with two `boleto, not an op` warnings. The
run is stable: `-l por` and `-l eng` produce byte-identical notifications, which
is why language choice only matters for merchants you have not seen yet.

## `category-ideas.md`

What two years of operations (3.546 ops, 2025-01 → 2026-12) say about the
taxonomy: categories used once or twice, subscriptions stuck in
`Limbo/Não identificado`, reconciliation entries that are not purchases, and the
merchant patterns worth their own category. Produced with:

```bash
grana operations fetch 2025-01 --to 2026-12 --flat \
  -f at,amount,type,account,category,comments,operationID -o two-years.json
```

## What the notification feed misses

The pipeline is a catch-up tool, not a bookkeeping system. Push notifications
are a partial view of the month:

- **Boletos are notifications but not operations** (it says a bill was issued,
  not that it was paid), so a bill paid by boleto never appears in the feed.
- **Card bills are not itemised**: the individual purchases arrive, the fatura
  payment does not.
- **Transfers between your own accounts and cash withdrawals** are not
  operations, and some of them produce no notification at all.
- **A payment made from another account or by someone else** is invisible.

That is why the month needs a second pass: `grana bills status` answers "was
each monthly bill actually paid?", and anything that produces neither an
operation nor a bill sits in `Limbo/Não identificado` until it is classified.

The intended rhythm is **daily**: OCR today's screenshots, `prepare`, check the
few flagged rows, create. A month at a time means a long review and a month of
guesses about which charge was what.

## Constraints and gaps

- **tesseract needs its language data.** The engine alone is not enough; the
  command checks `--list-langs` and names the missing package. A `deno compile`
  without `--allow-run=tesseract` makes the binary report "tesseract not found"
  even when it is installed — the permission is in `deno.json`'s `compile` and
  `operations` tasks for that reason.
- **A directory target OCRs every image in it.** Bank notifications and a stray
  photo look the same to the loop; the difference is that an image with no
  notifications is named in the output and its warnings are dropped. Point it at
  a dedicated folder when you can.
- **`prepare` writes names, not ids** (`account`, `category` as `Group/Name`),
  so it runs offline; `operations create` is what resolves them against the
  server and is therefore the step that validates them.
- **`operations create` is idempotent by `operationID`**: re-running the same
  payload file fails on the duplicate id instead of creating the operations
  twice.
- **Gap: re-categorising existing operations is not possible from grana.**
  `operations move` changes only the account, and `patchOperation` sends
  `accountID` alone. denarii's `PATCH /operations/:id` already accepts
  `categoryID` and `comments`, so an `operations update` (mapping file, or
  `--from <category>` + `--match <text>`) is the missing piece. Same for
  `operations delete`: `DELETE /operations/:id` exists, grana has no command.

## Merchant routing ideas (not implemented)

`merchant-rules.json` matches by pattern and is the source of truth. If it stops
scaling, the options for suggesting a category for an unknown merchant, in
increasing cost:

1. **Char-ngram nearest neighbour, pure TypeScript.** ~30 lines, no model, no
   runtime. On the two-year history (3.546 ops, ~250 categories) this is usually
   indistinguishable from an embedding model for short merchant strings, and it
   keeps `grana` dependency-free.
2. **Embedding + kNN.** `multilingual-e5-small`, 118M params, 384 dims, ~120MB
   f16, CPU-only. Embed the merchant, keep the labeled ops as the index.
   Deterministic, ~1ms, picks up variants for free (`SORVETERIA CAIRU` vs
   `Sorveteria Cairú`). Servable through llama.cpp's `/v1/embeddings`, so it can
   sit behind lllme without touching the dGPU.
3. **Tiny instruct LLM with constrained output.** Qwen3-0.6B (~400MB Q4) or
   Gemma-3-270M, given the category list plus a few examples and a GBNF/JSON
   grammar so only valid names can be emitted. Better on genuinely new
   merchants, ~0.5s/op on CPU, and 0.6B misjudges more than kNN on string
   matching.

Whatever is used, the suggestion belongs in `flags` next to a `review` hint —
never auto-applied, because a wrong category is silent. The place a model does
earn its keep is the other half of the problem: proposing a _taxonomy_ from the
`Limbo` comments, which is semantic reading rather than matching.

## Not in here

Deliberately kept out of the repo, because they are personal data rather than
fixtures or docs:

- `notifications.txt` — the 40 notifications parsed from `images/`
- `merchant-rules.json` — the live merchant → category rules
- `considered-ops.csv` / `.json` — a month's review sheet and payloads
- `two-years.json` — the full operation export
- `docs/images/*.jpeg` — the fixture screenshots themselves, git-ignored

The first four live in `~/source/`, next to each other, which is also where the
commands write by default.
