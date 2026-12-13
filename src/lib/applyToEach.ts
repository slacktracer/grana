import * as p from "@clack/prompts";

import { reLogin } from "./auth.ts";
import { SessionExpiredError } from "./api.ts";

// Runs one API call per item, like `operations move`: OK/FAIL per item, one
// relogin retry for the whole run, and a summary the caller can print.
export const applyToEach = async <T>(
  {
    apply,
    itemLabel,
    items,
  }: {
    apply: (item: T) => Promise<void>;
    itemLabel: (item: T) => string;
    items: T[];
  },
): Promise<{ failures: number; successes: number }> => {
  let failures = 0;

  let reloggedIn = false;

  let successes = 0;

  for (const item of items) {
    try {
      await apply(item);

      p.log.success(`OK   ${itemLabel(item)}`);

      successes++;
    } catch (error) {
      if (error instanceof SessionExpiredError && !reloggedIn) {
        p.log.warn("Session expired. Logging in again...");

        await reLogin();

        reloggedIn = true;

        try {
          await apply(item);

          p.log.success(`OK   ${itemLabel(item)}`);

          successes++;
        } catch (retryError) {
          p.log.error(
            `FAIL ${itemLabel(item)}: ${
              retryError instanceof Error
                ? retryError.message
                : String(retryError)
            }`,
          );

          failures++;
        }

        continue;
      }

      p.log.error(
        `FAIL ${itemLabel(item)}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      failures++;
    }
  }

  return { failures, successes };
};
