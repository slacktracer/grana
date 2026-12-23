# grana

A Deno CLI to interact with the Denarii API. Supports login, interactive
management of transfers, operations, groups, and categories, and a pipeline for
turning bank notifications (a Notification Log export, or screenshots) into
operations.

## Requirements

- [Deno](https://deno.com/) 2.x
- A running Denarii server
- `tesseract` (only for `operations ocr`): the engine plus a language model —
  `sudo zypper install tesseract-ocr tesseract-ocr-traineddata-eng` (add
  `tesseract-ocr-traineddata-por` for Portuguese text, which the Inter
  notifications are)
- `secret-tool` (optional, from libsecret: `sudo zypper install secret-tool`) to
  keep the password in the desktop keyring — see [Session](#session)

## Setup

Run once from the project directory to make `grana` available and set up shell
completions:

```bash
deno task install
source ~/.zshrc
```

This adds the project to your `PATH` and registers completions in `~/.zshrc`
automatically. After that you can run `grana` from anywhere.

## Usage

### Login

Authenticates against a Denarii server and saves the session locally.

```bash
deno task login
```

You will be prompted for:

- **Server URL** — prefilled with the last URL you used (or
  `http://localhost:2099` on first run); press Enter to keep it
- **Username** — prefilled with the last username you used
- **Password** — only when the keyring has none for that username (or it was
  rejected); with one stored, login uses it and asks nothing more

After a typed password you are asked whether to **save it in the keyring**
(default yes).

The server URL and username are saved to `~/.grana/config.json` and the session
to `~/.grana/session.json`; the password is never written to a file. You only
need to log in once; subsequent commands reuse the saved session.

---

### Show the balances

```bash
deno task balances
```

One row per account: the balance up to today, what is dated later (instalments)
and the total. Accounts with nothing in them are hidden unless `--all` is
passed. For a card, compare "up to today" with the open fatura and "total" with
the limit in use.

---

### Create a transfer

```bash
deno task transfers create
```

Interactive flow:

1. Fetches your accounts from the server
2. Prompts you to select the **from** account
3. Prompts you to select the **to** account
4. Asks for the input mode (unless `--quick`/`--full` is passed):
   - **Quick** — enter amount and date on one line:
     `value year month day hour minute [second]` (e.g. `1494071 * 7 17 21 53`,
     amount in cents). Use `*` for any date field to use the current value, and
     omit `second` to default it to `0`.
   - **Full** — prompts for the **amount** (in cents) and then the **date**
     field by field, defaulting to now
5. Prompts for optional **comments**

Pass the mode directly to skip the picker:

```bash
deno task transfers create --quick
deno task transfers create --full
```

Prints the created transfer as JSON on success.

---

### Update a transfer

```bash
deno task transfers update
```

Interactive flow:

1. Fetches your transfers and accounts from the server
2. Shows a list of transfers to pick from (displayed as
   `From → To | $amount | date`)
3. Asks which fields you want to update (amount, date, from account, to account)
4. Prompts for new values for each selected field, showing current values as
   reference

Prints the updated transfer as JSON on success.

---

### Create operations from a JSON file

```bash
deno task operations create ./operations.json
```

Reads a JSON file, resolves accounts and categories, shows what it will create,
asks for confirmation, then POSTs each operation. Options:

- `--dry-run` — print the resolved payloads and exit without creating anything
- `-y`, `--yes` — skip the confirmation prompt

Nothing is sent if any entry is invalid; every error is listed with its entry
number so the whole file can be fixed in one pass.

#### File format

Either a bare array of operations, or an object with `defaults` (merged into
every entry, per-entry values win) and `operations`:

```json
{
  "defaults": {
    "atTimezone": "America/Sao_Paulo",
    "confirmed": true,
    "type": "Expense",
    "unitCount": 1
  },
  "operations": [
    {
      "account": "MasterCard Inter",
      "amount": -6400,
      "at": "2026-09-17T08:12",
      "category": "Miscelânea/Supermercado",
      "comments": "OPLIMA"
    }
  ]
}
```

Fields:

- `account` / `accountID` — required (one of them). `account` matches an account
  name, case-insensitively; `accountID` wins when both are present.
- `category` / `categoryID` — required (one of them). `category` matches a
  category name or `Group/Name`; an ambiguous name is an error.
- `at` — required. With a `Z` or `±HH:MM` offset it is used as given; without
  one it is read as local wall-clock time (`2026-09-17T08:12`). A date-only
  value becomes local midnight.
- `amount` — integer cents. The sign is forced from `type`, so `6400` and
  `-6400` both mean `-6400` for an `Expense`.
- `amountPerUnit` — optional integer cents. When present, `amount` is derived as
  `unitCount * amountPerUnit`; otherwise `amountPerUnit` is `amount / unitCount`
  and must divide evenly.
- `unitCount` — optional integer, defaults to `1`.
- `type` — `"Expense"` (default) or `"Income"`.
- `comments` — optional string, defaults to `""`.
- `confirmed` — optional boolean, defaults to `true`.
- `atTimezone` — optional IANA name, defaults to the machine timezone.
- `operationID` — optional UUID. One is generated when it is absent; supplying
  it makes a re-run idempotent (the server rejects a duplicate ID).

---

### Create an installment purchase (parcelado)

```bash
deno task operations installments
deno task operations parcelado --account "MasterCard Inter" \
  --category "Eletrodoméstico/Reparos" --amount 20000 --count 6 \
  --at "2026-12-21 13:51" --comments "Máquina de lavar. Assistência técnica Samsung."
```

Creates one operation per installment, one month apart, on the same local day
and time (day 31 in a shorter month lands on its last day). Each operation's
comments get the `i/N.` prefix, like the existing installments (`1/6. …`).
Anything not passed as an option is asked interactively. The command is also
available as `parcelado` and `parcelados`. Options:

- `--account <name>` — account name (asked when omitted)
- `--category <category>` — category, `Group/Name` or name (asked when omitted)
- `--amount <cents>` — amount **per installment**, in cents (asked when omitted)
- `--count <n>` — number of installments (asked when omitted)
- `--at <date>` — first installment, e.g. `"2026-12-21 13:51"`; without a zone
  it is read as local time, default now when asked (asked when omitted)
- `--comments <text>` — description; the `i/N.` prefix is added per operation
- `--type <type>` — `Expense` (default) or `Income`
- `--dry-run` — print the resolved payloads and exit without creating anything
- `-y`, `--yes` — skip the confirmation prompt

The account, category, amount and count are validated before anything is sent;
nothing is created if any check fails.

---

### Read a Notification Log export into notifications

```bash
deno task operations notifications ~/Downloads/NotificationLog.txt
deno task operations notifications old-export.txt new-export.txt -o notifications.txt
```

The main way in. The phone app "Notification Log" exports the Inter
notifications as text: each one is its text followed by a timestamp line
(`18 Dec 2026 22:05:59`; English or Portuguese month abbreviations). This reads
one or more exports and writes `notifications.txt` in the format described
below, ready for `operations prepare`. Options:

- `-o`, `--out <file>` — output path, defaults to `notifications.txt`

It reads the same notifications as the OCR path (credit with the card final,
debit, `Pix enviado`, `Pix recebido`) and also:

- a declined purchase (`Saldo insuficiente … não foi autorizada`) is not an op:
  it is skipped with a `declined` warning
- a timestamp with no text (the app's group summary) and the `Inter` header line
  are ignored
- overlapping exports are fine: a notification is kept once, while two real
  purchases in the same minute (different seconds) are both kept

---

### OCR screenshots into notifications

The fallback for screenshots, when there is no export.

```bash
deno task operations ocr                       # uses ~/source/grana-images
deno task operations ocr ~/Downloads/screenshots
```

Runs `tesseract` over every image (files and/or directories) and writes the
notifications it recognises to `notifications.txt`. With no target it reads
`~/source/grana-images`, and creates that directory if it is missing — one place
to drop the month's screenshots. Options:

- `-o`, `--out <file>` — output path, defaults to `notifications.txt`
- `-l`, `--lang <code>` — tesseract language data, defaults to `eng`; `por` or
  `eng+por` reads accented Portuguese better
- `--raw` — write the raw OCR text instead of the parsed notifications

Each file looks like this (tab-separated, one notification per line):

```
# at	kind	amount	cardFinal	recipient
2026-12-10T16:48	debit	-4000		DODA EXPRESS
2026-12-09T06:05	credit	-5190	5723	NETFLIX.COM
2026-12-04T18:01	pixOut	-100000		Lorena Maria Barbalho Padrao
```

If the engine is installed but the language data is not, the command names the
missing package instead of failing mid-run. An image with no notifications is
listed by name, so a stray photo in the folder is obvious.

The OCR fixture is fourteen real screenshots in
[`docs/images`](docs/README.md#images) (local only, git-ignored — drop them in
as `s01`…`s14`): with them in place that folder must produce 40 notifications.
Working notes (taxonomy, regroup, Aluguel, venues, cleanup, reconcile plan) are
in the vault: `~/source/mindscape/ongoing/grana/`.

`at` is local wall-clock time, `kind` is `credit`, `debit`, `pixIn` or `pixOut`,
`amount` is signed cents (`pixIn` positive), and `cardFinal` is the last four
digits the notification mentions.

Recognised: credit purchases (`Compra no crédito`, with the card final), debit
purchases, `Pix enviado`, `Pix recebido`. Boletos are never operations, so they
are skipped with a warning. The same notification captured twice (overlapping
screenshots) is kept once, and a notification cut in half at the bottom of a
screenshot is dropped when a later screenshot shows it whole. Fix any OCR slip
in `notifications.txt` before the next step — the file is the input, not the
images.

---

### Prepare operations from notifications

```bash
deno task operations prepare notifications.txt --rules merchant-rules.json \
  --reference ops-2026-11.json --reference ops-2026-12.json --out considered-ops
```

Turns `notifications.txt` into two files:

- `considered-ops.csv` — one aligned row per operation, with `comments` and
  `flags` prefilled and an empty `your_comment` column for you to review
- `considered-ops.json` — the payloads, ready for `operations create`

Options:

- `-r`, `--rules <file>` — required, the merchant rules (see below)
- `--reference <file>` — operations already recorded, repeatable; pass the last
  months' exports so nothing is created twice
- `--reference-month <YYYY-MM>` — fetch that month from the API instead (same
  code as `operations fetch`)
- `-o`, `--out <prefix>` — writes `<prefix>.csv` and `<prefix>.json`, defaults
  to `considered-ops`

What it decides, in order:

1. **Already recorded?** same amount and within one day of an existing operation
   (compared in that operation's `atTimezone`) — dropped and reported
2. **Installment?** same amount as an existing `X/n.` operation one month
   earlier — the comment gets the next number, `X+1/n.`, keeping the rule's
   comment after it
3. **Which account?** the rule's account, else the card final (credit), else
   `accounts.cash` for debit and Pix
4. **Which category and comment?** the first matching rule, else a `fixed`
   entry, else `defaultCategory` with the merchant as the comment
5. **Maybe recorded already?** an operation within one day whose amount is
   within 10% (same sign) is not dropped but flagged
   `maybe recorded: <amount> on <date> in <category>` — a foreign charge's
   notification is an estimate and the op usually carries the billed amount
   (DeepSeek 122,62 notified, 127,78 billed)
6. **Worth a second look?** unresolved merchants, `review` hints on a rule, and
   an unmapped card final are listed as flags at the end

It also reports `fixed` entries that never appeared in the notifications for a
month they were expected in — the "did Netflix get charged this month?" check.
Nothing is sent by this command; review the CSV, then run `operations create`.

#### Rules file

```json
{
  "accounts": {
    "cards": { "1807": "MasterCard Inter" },
    "cash": "Inter",
    "credit": "MasterCard Inter"
  },
  "defaultCategory": "Limbo/Não identificado",
  "skipKinds": ["pixIn"],
  "rules": [
    {
      "category": "Comida/Jantar",
      "comments": "",
      "pattern": "IFOODCOM",
      "review": "meal? almoço/jantar/pizza"
    },
    { "category": "Tabaco/Cigarros", "comments": "Doda.", "pattern": "DODA" }
  ],
  "fixed": [
    { "category": "Serviços/Netflix", "day": 24, "pattern": "NETFLIX" }
  ]
}
```

- `accounts.cash` / `accounts.credit` — required; `accounts.cards` maps a card
  final to an account
- `rules` — first match wins, so put the specific patterns first. `pattern` is
  matched case- and accent-insensitively against the notification's recipient,
  which is what makes it survive OCR (`Sorveteria Cairú` vs `SORVETERIA CAIRU`)
- `review` — an optional flag raised on every match, for merchants whose
  category varies (which meal was that iFood order?)
- `fixed` — expected recurring charges: `day` is the day of month it usually
  lands on, `category` is optional, and the day is used for the never-seen check
  (a ±3 day window)
- `skipKinds` — notification kinds that never become operations, e.g. `pixIn`.
  Money received back from a person is not an operation: the original outgoing
  operation is commented and deleted instead

---

### Reconcile an account with the bank

```bash
deno task operations reconcile -a "Unilos PF" --statement ./extrato.csv
deno task operations reconcile -a "MasterCard Inter" --fatura ./fatura.txt --total 9200,44
```

Read-only: compares one account with what the bank says and reports the
differences. Options:

- `-a`, `--account <name>` — required, the Denarii account
- `--statement <file>` — a statement CSV, Inter or CrediFiesc (told by its
  header); its own running balance is checked first
- `--fatura <file>` — the open fatura as text, copied from the Inter app; lines
  above the first day have no date and are matched by amount only
- `--total <reais>` — the balance the bank shows; for a fatura, its total
- `--skip <text>` — ignore bank lines containing this text, repeatable

Operations and transfers are paired with bank lines one to one, by exact amount,
on Brasília days: the same day, then one day off. What is left is listed as:

- **In the bank, not in Denarii** — probably missing
- **In Denarii, not in the bank** (or not in the copied text)
- **Same amount, another day** — up to 7 days off (31 on a fatura), to check
- **Cancel each other out** — such as a Pix that was returned

The last line compares the balances on the statement's last day (today for a
fatura), so instalments dated later do not count.

---

### Fetch operations

```bash
deno task operations fetch 2026-11 -o ops-2026-11.json
deno task operations fetch 2026-01 --to 2026-12 --flat -f at,amount,category -o year.json
```

Writes operations as JSON — the format `prepare --reference` reads. Prints to
stdout when `--out` is omitted. Options:

- `--to <month>` — fetch a range instead of a single month, inclusive of both
  ends
- `--flat` — flatten `account` to its name and `category` to `Group/Name`
  instead of nested objects with ids
- `-f`, `--fields <list>` — keep only these fields, comma-separated; unknown
  names are rejected with the list of valid ones. With `--flat` the valid fields
  are `account`, `amount`, `at`, `category`, `comments`, `operationID`, `type`

Two years of everything is ~2MB and awkward to read;
`--flat -f
at,amount,type,category,comments` brings a year down to ~300KB and is
what you want for analysis (counting categories, finding clusters worth their
own category) rather than for `prepare --reference`, which needs the full
objects.

The month call is exported as `getMonthOperations` in `src/lib/api.ts`, so other
commands can fetch a month without shelling out.

---

### Move operations between accounts

```bash
deno task operations move
```

Reassigns every operation on one account, inside a date range, to another
account — the usual fix after a card was recorded under the wrong account.

Interactive flow:

1. Fetches your accounts from the server
2. Prompts you to select the **from** account
3. Prompts you to select the **to** account (the from account is not offered)
4. Prompts for the **from** and **to** dates as `year month day`, with `*` for
   any field to keep the current value (for example `2026 12 1` or `* * *`). The
   from date defaults to the first day of the current month and the to date to
   today
5. Lists every operation on the from account in that range as
   `date | type | amount | account | comments | operationID`, followed by
   `Income | Expense | Net` totals
6. Asks for confirmation, then PATCHes each operation one at a time, printing
   `OK operationID` or `FAIL operationID: message`

Both ends of the range are whole days: from `00:00:00` of the from date to
`23:59:59.999` of the to date. Only the account is changed; amounts, dates,
categories, and comments stay as they are. Accounts and dates are saved to
`~/.grana/config.json` and offered as defaults next time.

Ends with `Done. N succeeded, M failed.` If the from account has no operations
in the range it prints `Nothing to do.`

---

### Update operations (experimental, disabled by default)

```bash
deno task operations update --month 2026-11 --from "Limbo/Não identificado" \
  --match fly.io --to "Serviços/Fly.io"
```

Re-categorises or re-comments existing operations. **It only writes when
`--unsafe` is passed**; without it the command prints what it would change and
stops.

- `--month <YYYY-MM>` or `--file <ops.json>` — where the operations come from
- `--from <Group/Name or name>` — current category
- `--match <text>` — narrow to operations whose comments contain the text
- `--ids <id,id>` — explicit operationIDs, overrides the other criteria
- `--to <Group/Name or name>` — new category
- `--comments <text>` — new comments, replaces the current ones
- `--unsafe` — actually send the PATCHes

The selection has to be explicit: with no `--from`, `--match` or `--ids` the
command refuses to run rather than touching a whole month.

---

### Delete operations (experimental, disabled by default)

```bash
deno task operations delete --month 2026-11 \
  --from "Doação/Doação Extraoficial" --match "Jéssica" --unsafe
```

Same selection options as `update`, also needs `--unsafe` to write. denarii soft
deletes: the row stays with `deleted = true`, so the operation disappears from
the app but is still in the database.

---

### Create a category

```bash
deno task categories create
```

Prompts for the **group** (sorted by name) and a **name**, then POSTs the
category. Prints the created category as JSON. Requires at least one group.

---

### Update a category

```bash
deno task categories update
```

Interactive flow:

1. Fetches your categories and prompts you to pick one (shown as `Name (Group)`,
   sorted by name)
2. Asks which fields you want to update — **name**, **group**, or both
3. Prompts for the new values, showing the current ones as defaults

Prints the updated category as JSON.

---

### Create a group

```bash
deno task groups create
```

Prompts for a **name**, then POSTs the group. Prints the created group as JSON.

---

### Update a group

```bash
deno task groups update
```

Prompts you to pick a group (sorted by name), then for a new name with the
current one as the default. Prints the updated group as JSON.

---

### Monthly bills

```bash
deno task bills status
deno task bills status --month 2026-11 --today 2026-11-22
```

Compares the bills list against a month of operations and prints one line per
bill, ordered by urgency:

| mark | state     | meaning                                                   |
| ---- | --------- | --------------------------------------------------------- |
| `X`  | overdue   | the usual day has passed this month and nothing matched   |
| `!`  | due       | falls within the next 5 days                              |
| `x`  | missing   | a past month with no matching operation                   |
| `=`  | accounted | listed as handled this month, e.g. a card bill paid later |
| `.`  | upcoming  | later this month                                          |
| `v`  | paid      | matched, with the date and amount that matched            |
| `-`  | cancelled | kept in the file for the record                           |

Options:

- `--file <file>` — bills file, defaults to
  `~/source/mindscape/grana/bills.json` (the vault's app folder)
- `--month <YYYY-MM>` — month to check, defaults to the current one
- `--today <YYYY-MM-DD>` — pretend today is this day
- `--ops <file>` — read operations from JSON instead of the API
- `--record` — append this month's matches to each bill's `history` (last 3
  kept)

The file is plain JSON and hand-editable:

```json
{
  "bills": [
    {
      "account": "MasterCard Inter",
      "category": "Serviços/Netflix",
      "day": 24,
      "history": [{ "at": "2026-11-24", "value": 5190 }],
      "match": ["NETFLIX"],
      "name": "Netflix",
      "value": 5780
    },
    {
      "accounted": { "2026-12": "on the card, pays in January" },
      "day": 10,
      "match": ["UNIMED"],
      "name": "Plano de Saúde Unimed",
      "value": 82391
    }
  ]
}
```

- `match` — one or more patterns looked for in the operation's comments, case-
  and accent-insensitively; `category` is an alternative match
- `value` — usual amount in cents; omit it for bills that vary (USD charges) and
  any amount on the right day will match
- `tolerance` — cents of slack on `value`, default 15% (minimum 5,00)
- `window` — days of slack around `day`, default 6
- `accounted` — month → note, for bills that are covered without an operation
- `cancelled` — keep a bill in the file without it ever counting

---

## Session

The session cookie is stored at `~/.grana/session.json`. If your session expires
or you want to switch servers, just run `login` again.

Commands also recover on their own: on a `401` they log in again, save the new
session, and retry. If a password for the saved username is in the keyring they
use it without asking; otherwise they prompt for the username, try the keyring
for that name, and only then ask for the password (nothing stored, keyring
locked, `secret-tool` missing, or the stored password rejected). That retry
happens once for the initial fetch and once for the per-operation loop, so a
command does not abort half way through a list just because the session expired.

### Password in the keyring

The password is kept in the Secret Service keyring (GNOME Keyring, KWallet)
through `secret-tool`, under the attributes `service grana` and
`username <name>`. `grana login` offers to store it; to manage it by hand:

```bash
secret-tool store --label=grana service grana username <name>  # asks for it
secret-tool lookup service grana username <name>                # prints it
secret-tool clear service grana username <name>                 # removes it
```

The keyring unlocks with the desktop session, so over SSH or before logging in
to the desktop the lookup fails and grana falls back to the prompts. The binary
and the `deno task` entries are allowed to run `secret-tool` and nothing else
besides `tesseract`.

## Notes

- Amounts are entered in cents (e.g. `10050` for $100.50, `50` for $0.50).
- Dates accept any format parseable by `new Date()` — ISO 8601 is recommended
  (e.g. `2026-04-01T15:00:00`).
