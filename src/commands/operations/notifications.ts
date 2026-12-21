import { Command } from "@cliffy/command";
import * as p from "@clack/prompts";

import type { Notification } from "../../lib/notifications.ts";
import {
  formatNotifications,
  parseNotificationLog,
} from "../../lib/notifications.ts";

const readExport = async ({ path }: { path: string }): Promise<string> => {
  try {
    return await Deno.readTextFile(path);
  } catch {
    throw new Error(`Could not read ${path}`);
  }
};

const notificationKey = ({ notification }: { notification: Notification }) =>
  [
    notification.at,
    notification.kind,
    notification.amount,
    notification.recipient,
  ]
    .join("|");

export const notificationsOperationsCommand = new Command()
  .description(
    "Read Notification Log exports (Inter) into notifications.txt.",
  )
  .arguments("<files...:string>")
  .option("-o, --out <file:string>", "Output file.", {
    default: "notifications.txt",
  })
  .action(async ({ out }, ...files: string[]) => {
    p.intro("operations notifications");

    const notifications: Notification[] = [];

    const warnings: string[] = [];

    const seen = new Set<string>();

    for (const path of files) {
      let text: string;

      try {
        text = await readExport({ path });
      } catch (error) {
        p.outro((error as Error).message);

        Deno.exit(1);
      }

      const parsed = parseNotificationLog({ text });

      if (parsed.notifications.length === 0) {
        p.log.warn(`no notifications in ${path}`);
      }

      // Two exports usually overlap; the same notification in both is kept once.
      for (const notification of parsed.notifications) {
        const key = notificationKey({ notification });

        if (!seen.has(key)) {
          seen.add(key);

          notifications.push(notification);
        }
      }

      warnings.push(...parsed.warnings);
    }

    if (notifications.length === 0) {
      p.outro("No notifications recognised.");

      Deno.exit(1);
    }

    notifications.sort((a, b) => b.at.localeCompare(a.at));

    await Deno.writeTextFile(out, formatNotifications({ notifications }));

    for (const warning of warnings) {
      p.log.warn(warning);
    }

    p.outro(
      `${notifications.length} notification(s) written to ${out}` +
        `${warnings.length ? `, ${warnings.length} warning(s)` : ""}.\n` +
        `Next: grana operations prepare ${out} --rules <rules.json> ` +
        "--reference-month <YYYY-MM>",
    );
  });
