export const IMAGE_EXTENSIONS = [".jpeg", ".jpg", ".png", ".webp"];

const decoder = new TextDecoder();

const isImage = ({ name }: { name: string }): boolean =>
  IMAGE_EXTENSIONS.some((extension) => name.toLowerCase().endsWith(extension));

export const expandTargets = async (
  { targets }: { targets: string[] },
): Promise<string[]> => {
  const paths: string[] = [];

  for (const target of targets) {
    const stat = await Deno.stat(target).catch(() => undefined);

    if (!stat) throw new Error(`No such file or directory: ${target}`);

    if (stat.isDirectory) {
      for await (const entry of Deno.readDir(target)) {
        if (!entry.isFile || !isImage({ name: entry.name })) continue;

        const base = target.endsWith("/") ? target.slice(0, -1) : target;

        paths.push(`${base}/${entry.name}`);
      }

      continue;
    }

    paths.push(target);
  }

  return [...new Set(paths)].sort();
};

export const hasTesseract = async (): Promise<boolean> => {
  try {
    const { success } = await new Deno.Command("tesseract", {
      args: ["--version"],
      stderr: "null",
      stdout: "null",
    }).output();

    return success;
  } catch {
    return false;
  }
};

export const ocrImage = async (
  { lang, path }: { lang: string; path: string },
): Promise<string> => {
  const { success, stderr, stdout } = await new Deno.Command("tesseract", {
    args: [path, "stdout", "-l", lang],
    stderr: "piped",
    stdout: "piped",
  }).output();

  if (!success) {
    throw new Error(
      `tesseract failed on ${path}: ${decoder.decode(stderr).trim()}`,
    );
  }

  return decoder.decode(stdout);
};

export const ocrImages = async (
  {
    lang,
    onProgress,
    paths,
  }: {
    lang: string;
    onProgress?: (path: string, index: number, total: number) => void;
    paths: string[];
  },
): Promise<string> => {
  const parts: string[] = [];

  for (const [index, path] of paths.entries()) {
    onProgress?.(path, index + 1, paths.length);

    parts.push(`===== ${path}\n${await ocrImage({ lang, path })}`);
  }

  return parts.join("\n");
};

export const parseLanguages = ({ output }: { output: string }): string[] =>
  output
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("List of available"));

export const requestedLanguages = ({ lang }: { lang: string }): string[] =>
  lang.split("+").map((code) => code.trim()).filter(Boolean);

export const missingLanguages = (
  { available, lang }: { available: string[]; lang: string },
): string[] =>
  requestedLanguages({ lang }).filter((code) => !available.includes(code));

export const listLanguages = async (): Promise<string[]> => {
  try {
    const { stderr, stdout } = await new Deno.Command("tesseract", {
      args: ["--list-langs"],
      stderr: "piped",
      stdout: "piped",
    }).output();

    const decoder = new TextDecoder();

    return parseLanguages({
      output: `${decoder.decode(stdout)}\n${decoder.decode(stderr)}`,
    });
  } catch {
    return [];
  }
};

// Screenshots are dropped here by default so `grana operations ocr` needs no
// argument: one place, cleared out after each month is filed.
export const defaultImagesPath = (): string =>
  `${Deno.env.get("HOME") ?? "."}/source/grana-images`;
