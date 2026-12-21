import { Command } from "@cliffy/command";
import * as p from "@clack/prompts";

import { createOperation, getAccounts, getCategories } from "../../lib/api.ts";
import { applyToEach } from "../../lib/applyToEach.ts";
import { formatCreateOperationRow } from "../../lib/format.ts";
import {
  makeInstallmentSchedule,
  parseFirstAt,
} from "../../lib/installments.ts";
import type { OperationInput } from "../../lib/operationsFile.ts";
import {
  parseOperations,
  resolveAccountID,
  resolveCategoryID,
} from "../../lib/operationsFile.ts";
import {
  exitIfCancelled,
  runWithSpinner,
  selectAccount,
} from "../../lib/prompts.ts";
import { validateAmount, validateCount } from "../../lib/validators.ts";

const pad = ({ value }: { value: number }): string =>
  String(value).padStart(2, "0");

const nowInput = (): string => {
  const now = new Date();

  return `${now.getFullYear()}-${pad({ value: now.getMonth() + 1 })}-${
    pad({ value: now.getDate() })
  } ${pad({ value: now.getHours() })}:${pad({ value: now.getMinutes() })}`;
};

const validateAt = (value: string | undefined): string | undefined => {
  try {
    parseFirstAt({ value: value ?? "" });
  } catch (error) {
    return (error as Error).message;
  }
};

const getLocalTimeZone = (): string =>
  Intl.DateTimeFormat().resolvedOptions().timeZone;

export const createInstallmentsCommand = new Command()
  .alias("parcelado")
  .alias("parcelados")
  .description(
    "Create an installment purchase (parcelado): N monthly operations.",
  )
  .option("--account <account:string>", "Account name (asked when omitted).")
  .option(
    "--category <category:string>",
    "Category, Group/Name or name (asked when omitted).",
  )
  .option(
    "--amount <amount:string>",
    "Amount per installment in cents (asked when omitted).",
  )
  .option(
    "--count <count:string>",
    "Number of installments (asked when omitted).",
  )
  .option(
    "--at <at:string>",
    'First installment date/time, e.g. "2026-12-21 13:51" (asked when omitted).',
  )
  .option(
    "--comments <comments:string>",
    'Description; each operation gets the "i/N. " prefix (asked when omitted).',
  )
  .option("--type <type:string>", "Expense or Income.", {
    default: "Expense",
  })
  .option("--dry-run", "Print the payloads without sending them.")
  .option("-y, --yes", "Skip the confirmation prompt.")
  .action(
    async (
      { account, amount, at, category, comments, count, dryRun, type, yes },
    ) => {
      p.intro("operations installments");

      if (type !== "Expense" && type !== "Income") {
        p.outro('Invalid --type: use "Expense" or "Income".');

        Deno.exit(1);
      }

      const accounts = await runWithSpinner({
        action: getAccounts,
        failure: "Failed to fetch accounts.",
        start: "Fetching accounts...",
        success: (list) => `${list.length} account(s) loaded.`,
      });

      const categories = await runWithSpinner({
        action: getCategories,
        failure: "Failed to fetch categories.",
        start: "Fetching categories...",
        success: (list) => `${list.length} category(ies) loaded.`,
      });

      let accountID = "";

      if (account) {
        try {
          accountID = resolveAccountID({ accounts, input: { account } });
        } catch (error) {
          p.outro((error as Error).message);

          Deno.exit(1);
        }
      } else {
        accountID = await selectAccount({ accounts, message: "Account" });
      }

      const categoryInput = category ?? exitIfCancelled(
        await p.text({
          message: "Category (Group/Name or name)",
          validate: (value) =>
            value?.trim() ? undefined : "Category is required",
        }),
      );

      let categoryID = "";

      try {
        categoryID = resolveCategoryID({
          categories,
          input: { category: categoryInput },
        });
      } catch (error) {
        p.outro((error as Error).message);

        Deno.exit(1);
      }

      const amountInput = amount ?? exitIfCancelled(
        await p.text({
          message: "Amount per installment (in cents)",
          placeholder: "20000",
          validate: validateAmount,
        }),
      );

      const amountError = validateAmount(amountInput);

      if (amountError) {
        p.outro(amountError);

        Deno.exit(1);
      }

      const countInput = count ?? exitIfCancelled(
        await p.text({
          message: "Number of installments",
          placeholder: "6",
          validate: validateCount,
        }),
      );

      const countError = validateCount(countInput);

      if (countError) {
        p.outro(countError);

        Deno.exit(1);
      }

      const atInput = at ?? exitIfCancelled(
        await p.text({
          defaultValue: nowInput(),
          message: "First installment date (YYYY-MM-DD HH:MM)",
          validate: validateAt,
        }),
      );

      let firstAt = "";

      try {
        firstAt = parseFirstAt({ value: atInput });
      } catch (error) {
        p.outro((error as Error).message);

        Deno.exit(1);
      }

      const commentsInput = comments ?? exitIfCancelled(
        await p.text({
          defaultValue: "",
          message: "Comments (optional)",
          placeholder: "",
        }),
      );

      const schedule = makeInstallmentSchedule({
        at: firstAt,
        comments: commentsInput,
        count: parseInt(countInput, 10),
      });

      const atTimezone = getLocalTimeZone();

      const inputs: OperationInput[] = schedule.map((item) => ({
        accountID,
        amount: parseInt(amountInput, 10),
        at: item.at,
        atTimezone,
        categoryID,
        comments: item.comments,
        confirmed: true,
        type,
      }));

      const { errors, operations } = parseOperations({
        accounts,
        categories,
        file: { operations: inputs },
      });

      if (errors.length > 0) {
        p.log.error(`${errors.length} invalid entry(ies):\n`);

        for (const error of errors) {
          p.log.message(error);
        }

        p.outro("Fix the values and run again. Nothing was created.");

        Deno.exit(1);
      }

      const accountNames = new Map(
        accounts.map((item) => [item.accountID, item.name]),
      );

      const categoryNames = new Map(
        categories.map((item) => [
          item.categoryID,
          `${item.group.name}/${item.name}`,
        ]),
      );

      p.log.message(`\n${operations.length} operation(s) to create:\n`);

      for (const operation of operations) {
        p.log.message(
          formatCreateOperationRow({ accountNames, categoryNames, operation }),
        );
      }

      if (dryRun) {
        console.log(JSON.stringify(operations, null, 2));
        p.outro("Dry run. Nothing was created.");

        return;
      }

      if (!yes) {
        const confirmed = await p.confirm({
          message: `Create these ${operations.length} operation(s)?`,
        });

        if (p.isCancel(confirmed) || !confirmed) {
          p.outro("Aborted.");

          return;
        }
      }

      const { failures, successes } = await applyToEach({
        apply: (operation) =>
          createOperation({ data: operation }).then(() => undefined),
        itemLabel: (operation) => operation.operationID,
        items: operations,
      });

      p.outro(`Done. ${successes} succeeded, ${failures} failed.`);
    },
  );
