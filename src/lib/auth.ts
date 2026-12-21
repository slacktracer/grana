import * as p from "@clack/prompts";

import { apiLogin } from "./api.ts";
import { lookupPassword, storePassword } from "./keyring.ts";
import { exitIfCancelled } from "./prompts.ts";
import { loadConfig, saveConfig, saveSession } from "./session.ts";

const loginWithKeyring = async (
  { baseUrl, username }: { baseUrl: string; username: string },
): Promise<boolean> => {
  const password = await lookupPassword({ username });

  if (!password) {
    return false;
  }

  const spinner = p.spinner();

  spinner.start(
    `Logging in as ${username} with the keyring password...`,
  );

  try {
    const { cookie } = await apiLogin(
      baseUrl,
      username,
      password,
    );

    await saveSession({ cookie });

    spinner.stop("Logged in with the keyring password.");

    return true;
  } catch (err) {
    spinner.stop(
      `The keyring password did not work (${(err as Error).message}).`,
    );

    return false;
  }
};

const offerToSavePassword = async (
  { password, username }: { password: string; username: string },
): Promise<void> => {
  const save = exitIfCancelled(
    await p.confirm({
      initialValue: true,
      message: "Save the password in the keyring?",
    }),
  );

  if (!save) {
    return;
  }

  if (await storePassword({ password, username })) {
    p.log.success("Password saved in the keyring.");
  } else {
    p.log.warn("Could not save the password (is secret-tool installed?).");
  }
};

export const reLogin = async (
  { offerToSave }: { offerToSave?: boolean } = {},
): Promise<void> => {
  const config = await loadConfig();

  if (!config) {
    throw new Error("No server URL saved. Run: grana login");
  }

  // The automatic re-login tries the saved username first; `grana login` asks
  // for it. Either way the password is only asked for when the keyring has
  // none for that username (or it was rejected).
  const triedUsername = offerToSave ? undefined : config.username;

  if (
    triedUsername &&
    await loginWithKeyring({ baseUrl: config.baseUrl, username: triedUsername })
  ) {
    return;
  }

  const username = exitIfCancelled(
    await p.text({ initialValue: config.username ?? "", message: "Username" }),
  );

  if (
    username !== triedUsername &&
    await loginWithKeyring({ baseUrl: config.baseUrl, username })
  ) {
    await saveConfig({ ...config, username });

    return;
  }

  const password = exitIfCancelled(await p.password({ message: "Password" }));

  const spinner = p.spinner();

  spinner.start("Logging in...");

  const { cookie } = await apiLogin(config.baseUrl, username, password);

  await saveSession({ cookie });

  await saveConfig({ ...config, username });

  spinner.stop("Logged in successfully.");

  if (offerToSave) {
    await offerToSavePassword({ password, username });
  }
};
