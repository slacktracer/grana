import { Command } from "@cliffy/command";
import * as p from "@clack/prompts";

import { getMonthOperations } from "../../lib/api.ts";
import type { ReferenceOperation, RuleBook } from "../../lib/classify.ts";
import { classifyNotifications } from "../../lib/classify.ts";
import type { Notification } from "../../lib/notifications.ts";
import { readNotifications } from "../../lib/notifications.ts";
import {
  formatProposalLine,
  formatProposalsCsv,
  toPayload,
} from "../../lib/proposals.ts";

const readJson = async (
  { path }: { path: string },
): Promise<unknown> => {
  const text = await Deno.readTextFile(path).catch(() => {
    throw new Error(`Could not read ${path}`);
  });

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${path} is not valid JSON`);
  }
};

export const readRules = async (
  { path }: { path: string },
): Promise<RuleBook> => {
  const parsed = await readJson({ path }) as RuleBook;

  if (
    typeof parsed !== "object" || parsed === null ||
    !Array.isArray(parsed.rules)
  ) {
    throw new Error(`${path}: expected an object with a "rules" array`);
  }

  const { cash, credit } = parsed.accounts ?? ({} as RuleBook["accounts"]);

  if (typeof cash !== "string" || typeof credit !== "string") {
    throw new Error(
      `${path}: "accounts.cash" and "accounts.credit" are required`,
    );
  }

  return parsed;
};

export const readReference = async (
  { path }: { path: string },
): Promise<ReferenceOperation[]> => {
  const parsed = await readJson({ path });

  if (!Array.isArray(parsed)) {
    throw new Error(`${path}: expected an array of operations`);
  }

  return parsed as ReferenceOperation[];
};

const readNotificationsFile = async (
  { path }: { path: string },
): Promise<Notification[]> => {
  const text = await Deno.readTextFile(path).catch(() => {
    throw new Error(`Could not read ${path}`);
  });

  return readNotifications({ text });
};

export const prepareOperationsCommand = new Command()
  .description(
    "Turn notifications into operations: a CSV to review, a JSON to send.",
  )
  .arguments("<notifications:string>")
  .option("-r, --rules <file:string>", "Merchant rules file.", {
    required: true,
  })
  .option("--reference <file:string>", "Recorded ops to compare against.", {
    collect: true,
  })
  .option(
    "--reference-month <month:string>",
    "Fetch a reference month from the API (YYYY-MM).",
  )
  .option(
    "-o, --out <prefix:string>",
    "Write <prefix>.csv and <prefix>.json.",
    {
      default: "considered-ops",
    },
  )
  .action(async ({ out, reference, referenceMonth, rules }, notifications) => {
    p.intro("operations prepare");

    let notificationsList: Notification[];

    let ruleBook: RuleBook;

    const references: ReferenceOperation[] = [];

    try {
      notificationsList = await readNotificationsFile({ path: notifications });

      ruleBook = await readRules({ path: rules });

      for (const path of reference ?? []) {
        references.push(...(await readReference({ path })));
      }
    } catch (error) {
      p.outro((error as Error).message);

      Deno.exit(1);
    }

    if (referenceMonth) {
      const result = await getMonthOperations({ month: referenceMonth }).catch(
        (error: Error) => {
          p.outro(`Could not fetch ${referenceMonth}: ${error.message}`);

          Deno.exit(1);
        },
      );

      references.push(...(result.operations as ReferenceOperation[]));

      p.log.step(`${result.operations.length} op(s) from ${result.month}.`);
    }

    const { duplicates, missingFixed, proposals, skipped } =
      classifyNotifications({
        notifications: notificationsList,
        reference: references,
        ruleBook,
      });

    const csv = formatProposalsCsv({ proposals });

    await Deno.writeTextFile(`${out}.csv`, csv);

    await Deno.writeTextFile(
      `${out}.json`,
      JSON.stringify(
        proposals.map((proposal) => toPayload({ proposal })),
        null,
        2,
      ) +
        "\n",
    );

    p.log.message(
      `\n${notificationsList.length} notification(s): ${proposals.length} to create, ${duplicates.length} already recorded, ${skipped.length} skipped.\n`,
    );

    for (const proposal of proposals) {
      p.log.message(formatProposalLine({ proposal }));
    }

    const mapped = proposals.filter((proposal) => proposal.flags.length === 0);

    p.log.message(
      `\n${mapped.length} need no review, ${
        proposals.length - mapped.length
      } flagged.\n`,
    );

    for (const proposal of proposals) {
      if (proposal.flags.length === 0) continue;

      p.log.warn(
        `${proposal.at.slice(0, 16)} ${proposal.recipient}: ${
          proposal.flags.join(", ")
        }`,
      );
    }

    for (const duplicate of duplicates) {
      p.log.step(
        `already recorded: ${duplicate.notification.at} ${
          (duplicate.notification.amount / 100).toFixed(2)
        } ${duplicate.notification.recipient}`,
      );
    }

    for (const skip of skipped) {
      p.log.step(
        `skipped: ${skip.notification.at} ${
          (skip.notification.amount / 100).toFixed(2)
        } ${skip.notification.recipient} — ${skip.reason}`,
      );
    }

    for (const missing of missingFixed) {
      p.log.warn(`fixed, never seen ${missing}`);
    }

    p.outro(
      `Wrote ${out}.csv (review, fill your_comment) and ${out}.json ` +
        `(${proposals.length} op(s)).\nNext: grana operations create ${out}.json --dry-run`,
    );
  });
