# grana

A Deno CLI to interact with the Denarii API. Supports login, interactive
management of transfers, operations, groups, and categories, and bulk creation
of operations from a JSON file.

## Requirements

- [Deno](https://deno.com/) 2.x
- A running Denarii server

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
- **Username**
- **Password**

The server URL is saved to `~/.grana/config.json` and the session to
`~/.grana/session.json`. You only need to log in once; subsequent commands reuse
the saved session.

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

## Session

The session cookie is stored at `~/.grana/session.json`. If your session expires
or you want to switch servers, just run `login` again.

Commands also recover on their own: on a `401` they prompt for your username and
password once, save the new session, and retry. That retry happens once for the
initial fetch and once for the per-operation loop, so a command does not abort
half way through a list just because the session expired.

## Notes

- Amounts are entered in cents (e.g. `10050` for $100.50, `50` for $0.50).
- Dates accept any format parseable by `new Date()` — ISO 8601 is recommended
  (e.g. `2026-04-01T15:00:00`).
