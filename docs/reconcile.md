# Reconcile without vision (plan, 2026-12-17)

Drop screenshots/OCR (`operations ocr`, tesseract) as the source. Inter gives
text in three places; Denarii (`/operations`, `/transfers`, `/balances`) is the
other side. Each source has a job:

| source | how to get it | covers |
|---|---|---|
| **NotificationLog.txt** | phone app "Notification Log": share/save all Inter notifications (one export) | new ops: credit (`Compra no crédito`, card final), debit, Pix in/out — the daily feed |
| **Extrato conta corrente (CSV)** | Inter site → Conta → Extrato → período → CSV | **the bank truth for the checking account**: Pix, "Compra no débito", transfers to self, fund redemptions, fatura payment, saldos |
| **Fatura (text)** | Inter **app** → Faturas → "Despesas da fatura" → Universal Copy (Scroll mode) → paste | **the card truth**: billed amounts, IOF 3,5% lines, installments ("Parcela X de Y"), fatura total per month |
| **Denarii** | `GET /operations?from&to`, `/transfers`, `/balances` | what is recorded; `Inter` and `MasterCard Inter` accounts |

The fatura has **no download** while open (and the site doesn't list entries):
the app text + the fatura total shown there is the cross-check; the closed
fatura PDF/e-mail is optional.

## The pipeline today (kept, minus OCR)

1. NotificationLog.txt → `notifications.txt` (tab lines: `at  kind  amount  cardFinal  recipient`).
2. `grana operations prepare notifications.txt --rules ~/source/merchant-rules.json --reference-month YYYY-MM --out considered-ops`
3. review `considered-ops.csv` (`your_comment`, the `meal?` flags) → `grana operations create considered-ops.json -y`.

→ **Add `grana operations notifications <file>`** (or `parse-notifications`):
read the NotificationLog format (`Inter` header, `Pix enviado`/`Pix recebido`/
`Compra no crédito`/`Compra no débito`, "Você acaba de comprar R$ x em
<merchant> ... cartão final NNNN", `dd Mon yyyy HH:MM:SS`) and write
`notifications.txt`. Replaces `operations ocr` as step 1. Keep `ocr` for stray
screenshots but no longer the path.

## Reconcile commands (new)

**`grana operations reconcile --account <name> --statement <extrato.csv>`**

- parse the Inter CSV (UTF-8, `;`, values `-1.234,56`, dates `dd/mm/yyyy` local,
  Histórico/Descrição/Valor/Saldo, skip the 3 header lines);
- ops from `--month/--year` or all: filter account, convert `at` UTC → local
  date (America/Sao_Paulo, fixed −03), same signed cents;
- match by (amount, local date ±1 day); greedy, one-to-one;
- report: matched; **statement lines without op** (split: recorded as transfer
  (look in `/transfers` by amount ±1 day), known-skip list); **ops without
  statement line** (date-mismatch candidates by amount, and the rest,
  by date range); saldo column checksum (`saldo[i] = saldo[i+1] + valor[i]`,
  opening/closing); `/balances` account total vs statement closing.
- `--skip <pattern>` / `--skip-file` for lines you decided to ignore
  (transfers, "Maria de Nazare", fatura payment, Resgate Imediato Fundo,
  deleted Jéssica refunds) so the report stays clean.

**`grana operations reconcile --account "MasterCard Inter" --fatura <text>`**

- parse the Universal Copy text: dates `Dia, N de mês` (pt-BR month names),
  negative amounts `-R$ 1.234,56`, merchant lines; tolerate lost amounts and
  jumbled order (the copy shuffles blocks) — so:
  1. **Total first**: sum of `MasterCard Inter` ops for the fatura cycle
     (24th → 23rd, "melhor dia de compra") vs the fatura total read from the
     app header ("Aberta … R$ 6.859,57");
  2. per amount: every pasted value must have an op; report pasted values
     without op (missing) and ops without a pasted amount (installments the
     copy missed are normal — list them);
  3. **IOF check**: for every foreign-card op, 3,5% must exist as a
     `Banco/IOF` op within ±1 day (this round: the missing −4,47 and the
     DeepSeek 122,62 vs billed 127,78 were found exactly this way).

## Conventions learned this round (put in README)

- **Dates**: statement/fatura dates and the app are local (`America/Sao_Paulo`
  = UTC−3); Denarii stores UTC. Compare on local dates.
- **Card purchases** live on `MasterCard Inter` (from 2026-11-24 on; before
  that they sat on `Inter` — old data, don't chase it). The fatura payment
  (one line in the conta statement, "Pagamento Fatura") is not an op; it's the
  transfer to the card account.
- **Notification amount ≠ billed amount**: the notification can be an estimate
  (DeepSeek 122,62 → billed 127,78). The fatura/app value wins; reconcile
  catches it.
- **IOF 3,5%** on foreign purchases comes as its own small line on the fatura,
  one or two days later — a separate op in `Banco/IOF` (optionally commented
  with the purchase).
- **Pix to self** (Thiago Conduru Figueiredo / Unilos …) = transfers
  (`/transfers`), not ops; `Resgate Imediato Fundo` = investment movement,
  not an expense; `Pix enviado devolvido` pairs with the failed Pix (both
  nothing to record if re-sent).
- **Merchant name → category**: `PagarMe`/`Pagar Me` appears as both beer
  ("Zé", `Álcool/Cerveja`) and guaraná — the rule's comment may need a
  `review` flag; the fatura text gives the real merchant (`IFOODCOM`,
  `AMAZON…`).
- **Skip list** for the conta reconcile (this period): `Maria De Nazare`
  (2× −25.000), `Pagamento Fatura`, `Resgate Imediato Fundo`, the Jéssica
  refunds (deleted), and the credit-card purchases of 17–23/11 that only hit
  Inter via the fatura.

## Sequence when reconciling

1. NotificationLog → parse → `prepare` → review → `create` (bring the month up
   to date).
2. Conta CSV → reconcile → fix (missing ops, dates) → `/balances` total must
   equal the statement closing.
3. Fatura text (app) → compare the total to the card account → fix amounts /
   missing IOF → totals equal.
4. Anything left over goes in the skip list with a note in the vault.

## Files

- `docs/README.md`: replace the "OCR screenshots" section's "the source" claim
  with the NotificationLog flow; add helpers/commands above.
- Tests: parser unit tests (NotificationLog samples, Inter CSV fixture with
  the saldo checksum, fatura text sample with jumbled lines), reconcile with
  a fake ops list.
- `grana` code today: `operations ocr`, `operations prepare`, `operations
  create/update/delete`, `categories create/update`, `/balances` is unused by
  the CLI (no `grana balances` yet — small addition).
