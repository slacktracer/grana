import { Command } from "@cliffy/command";
import { CompletionsCommand } from "@cliffy/command/completions";

import { balancesCommand } from "./src/commands/balances.ts";
import { billsStatusCommand } from "./src/commands/bills/status.ts";
import { loginCommand } from "./src/commands/login.ts";
import { createCategoryCommand } from "./src/commands/categories/create.ts";
import { updateCategoryCommand } from "./src/commands/categories/update.ts";
import { createGroupCommand } from "./src/commands/groups/create.ts";
import { updateGroupCommand } from "./src/commands/groups/update.ts";
import { createOperationsCommand } from "./src/commands/operations/create.ts";
import { deleteOperationsCommand } from "./src/commands/operations/delete.ts";
import { fetchOperationsCommand } from "./src/commands/operations/fetch.ts";
import { createInstallmentsCommand } from "./src/commands/operations/installments.ts";
import { moveOperationCommand } from "./src/commands/operations/move.ts";
import { notificationsOperationsCommand } from "./src/commands/operations/notifications.ts";
import { ocrOperationsCommand } from "./src/commands/operations/ocr.ts";
import { prepareOperationsCommand } from "./src/commands/operations/prepare.ts";
import { reconcileOperationsCommand } from "./src/commands/operations/reconcile.ts";
import { updateOperationsCommand } from "./src/commands/operations/update.ts";
import { createTransferCommand } from "./src/commands/transfers/create.ts";
import { updateTransferCommand } from "./src/commands/transfers/update.ts";

await new Command()
  .name("grana")
  .version("0.1.0")
  .description("CLI to interact with the Denarii API.")
  .command("completions", new CompletionsCommand())
  .command("login", loginCommand)
  .command("balances", balancesCommand)
  .command(
    "bills",
    new Command()
      .description("Manage the monthly bills list.")
      .command("status", billsStatusCommand),
  )
  .command(
    "categories",
    new Command()
      .description("Manage categories.")
      .command("create", createCategoryCommand)
      .command("update", updateCategoryCommand),
  )
  .command(
    "groups",
    new Command()
      .description("Manage groups.")
      .command("create", createGroupCommand)
      .command("update", updateGroupCommand),
  )
  .command(
    "operations",
    new Command()
      .description("Manage operations.")
      .command("create", createOperationsCommand)
      .command("delete", deleteOperationsCommand)
      .command("fetch", fetchOperationsCommand)
      .command("installments", createInstallmentsCommand)
      .command("move", moveOperationCommand)
      .command("notifications", notificationsOperationsCommand)
      .command("ocr", ocrOperationsCommand)
      .command("prepare", prepareOperationsCommand)
      .command("reconcile", reconcileOperationsCommand)
      .command("update", updateOperationsCommand),
  )
  .command(
    "transfers",
    new Command()
      .description("Manage transfers.")
      .command("create", createTransferCommand)
      .command("update", updateTransferCommand),
  )
  .parse(Deno.args);
