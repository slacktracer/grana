// The password lives in the desktop keyring (GNOME Keyring, KWallet or any
// Secret Service provider), reached through `secret-tool` from libsecret. Every
// failure (tool missing, keyring locked, permission not granted) reads as "no
// password", so callers fall back to the prompts.

const service = "grana";

export const readSecret = ({ stdout }: { stdout: string }): string =>
  stdout.replace(/\n$/, "");

export const lookupPassword = async (
  { username }: { username: string },
): Promise<string | undefined> => {
  try {
    const { stdout, success } = await new Deno.Command("secret-tool", {
      args: ["lookup", "service", service, "username", username],
      stderr: "null",
      stdin: "null",
      stdout: "piped",
    }).output();

    if (!success) {
      return undefined;
    }

    const password = readSecret({
      stdout: new TextDecoder().decode(stdout),
    });

    return password || undefined;
  } catch {
    return undefined;
  }
};

export const storePassword = async (
  { password, username }: { password: string; username: string },
): Promise<boolean> => {
  try {
    const child = new Deno.Command("secret-tool", {
      args: [
        "store",
        "--label=grana",
        "service",
        service,
        "username",
        username,
      ],
      stderr: "null",
      stdin: "piped",
      stdout: "null",
    }).spawn();

    const writer = child.stdin.getWriter();

    await writer.write(new TextEncoder().encode(password));

    await writer.close();

    const { success } = await child.status;

    return success;
  } catch {
    return false;
  }
};
