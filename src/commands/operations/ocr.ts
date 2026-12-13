import { Command } from "@cliffy/command";
import * as p from "@clack/prompts";

import {
  dedupeNotifications,
  formatNotifications,
  keepUnresolvedWarnings,
  parseNotifications,
} from "../../lib/notifications.ts";
import {
  defaultImagesPath,
  expandTargets,
  hasTesseract,
  listLanguages,
  missingLanguages,
  ocrImages,
} from "../../lib/ocr.ts";

export const ocrOperationsCommand = new Command()
  .description("OCR screenshots of bank notifications into notifications.txt.")
  .arguments("[targets...:string]")
  .option("-o, --out <file:string>", "Output file.", {
    default: "notifications.txt",
  })
  .option(
    "-l, --lang <code:string>",
    "tesseract language(s): por, eng, por+eng.",
    { default: "por" },
  )
  .option(
    "--raw",
    "Write the raw OCR text instead of the parsed notifications.",
  )
  .action(async ({ lang, out, raw }, ...given: string[]) => {
    p.intro("operations ocr");

    if (!(await hasTesseract())) {
      p.outro(
        "tesseract not found. Install it first:\n" +
          "  sudo zypper install tesseract-ocr tesseract-ocr-traineddata-eng\n" +
          "(or tesseract-ocr-traineddata-por for Portuguese notifications)",
      );

      Deno.exit(1);
    }

    const missing = missingLanguages({
      available: await listLanguages(),
      lang,
    });

    if (missing.length > 0) {
      p.outro(
        `tesseract has no ${missing.join(", ")} language data. Install it:\n` +
          `  sudo zypper install ${
            missing.map((code) => `tesseract-ocr-traineddata-${code}`).join(" ")
          }\nOr run with a language you have: -l eng`,
      );

      Deno.exit(1);
    }

    const targets = given.length > 0 ? given : [defaultImagesPath()];

    if (given.length === 0) {
      await Deno.mkdir(targets[0], { recursive: true }).catch(() => {});

      p.log.step(`No target given, using ${targets[0]}`);
    }

    let paths: string[];

    try {
      paths = await expandTargets({ targets });
    } catch (error) {
      p.outro((error as Error).message);

      Deno.exit(1);
    }

    if (paths.length === 0) {
      p.outro("No images found.");

      return;
    }

    p.log.message(`\n${paths.length} image(s):\n`);

    for (const path of paths) p.log.message(`  ${path}`);

    const text = await ocrImages({
      lang,
      onProgress: (path, index, total) =>
        p.log.step(`${index}/${total} ${path.split("/").at(-1)}`),
      paths,
    });

    if (raw) {
      await Deno.writeTextFile(out, text);

      p.outro(`Wrote raw OCR text to ${out}.`);

      return;
    }

    // Parse per image so an image without any notification can be named. Files
    // that are not bank notifications (a scanned document, a photo of a sheet)
    // otherwise slip in as "unknown notification" warnings.
    const chunks = text.split(/^===== /m).filter(Boolean);

    const parsed = chunks.map((chunk) => {
      const [path, ...rest] = chunk.split("\n");

      return { ...parseNotifications({ text: rest.join("\n") }), path };
    });

    const notifications = [...dedupeNotifications({
      notifications: parsed.flatMap((result) => result.notifications),
    })].sort((a, b) => b.at.localeCompare(a.at));

    // Warnings from an image with no notifications add nothing: naming the file
    // is the whole message.
    const warnings = keepUnresolvedWarnings({
      notifications,
      warnings: parsed
        .filter((result) => result.notifications.length > 0)
        .flatMap((result) => result.warnings),
    });

    for (const result of parsed) {
      if (result.notifications.length > 0) continue;

      p.log.warn(`no notifications in ${result.path.split("/").at(-1)}`);
    }

    if (notifications.length === 0) {
      await Deno.writeTextFile(`${out}.raw`, text);

      p.outro(`No notifications recognised. Raw OCR text is in ${out}.raw.`);

      Deno.exit(1);
    }

    await Deno.writeTextFile(out, formatNotifications({ notifications }));

    for (const warning of warnings) p.log.warn(warning);

    p.outro(
      `${notifications.length} notification(s) written to ${out}` +
        `${warnings.length ? `, ${warnings.length} warning(s)` : ""}.\n` +
        "Check the file, fix any OCR slip, then run: grana operations prepare " +
        out,
    );
  });
