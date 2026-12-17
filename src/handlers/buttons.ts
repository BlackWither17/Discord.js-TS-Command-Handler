import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import chalk from "chalk";
import { AlignmentEnum, AsciiTable3 } from "ascii-table3";
import type { Client } from "discord.js";
import logger from "../shared/logger.js";
import type { Button } from "../types/command.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const buttonsDir = path.join(__dirname, "..", "buttons");

const isSource = (file: string) => /\.(ts|js)$/.test(file) && !file.endsWith(".d.ts");

export default async (client: Client) => {
    if (!fs.existsSync(buttonsDir)) {
        logger.warn(`No button folder found at ${buttonsDir}.`);
        return;
    }

    const table = new AsciiTable3("Buttons")
        .setHeading("Category", "Button", "Stat")
        .setAlign(3, AlignmentEnum.CENTER);

    const loadFile = async (category: string, filePath: string) => {
        const fileName = path.parse(filePath).name;
        try {
            const { default: button } = (await import(pathToFileURL(filePath).href)) as { default?: Button };

            if (!button?.id || typeof button.execute !== "function") {
                table.addRow(category, fileName, "⛔");
                return;
            }
            if (client.buttons.has(button.id)) {
                table.addRow(category, button.id, "⛔");
                logger.warn(`Duplicate button id "${button.id}" in ${fileName}, skipped.`);
                return;
            }

            client.buttons.set(button.id, button);
            table.addRow(category, button.id, "✅");
        } catch (err) {
            table.addRow(category, fileName, "❌");
            logger.error(`Button ${fileName} could not be loaded:`, err);
        }
    };

    // Files directly in buttons/ and in one level of category folders.
    for (const entry of fs.readdirSync(buttonsDir, { withFileTypes: true })) {
        if (entry.isFile() && isSource(entry.name)) {
            await loadFile("-", path.join(buttonsDir, entry.name));
        } else if (entry.isDirectory()) {
            const categoryDir = path.join(buttonsDir, entry.name);
            for (const file of fs.readdirSync(categoryDir).filter(isSource)) {
                await loadFile(entry.name, path.join(categoryDir, file));
            }
        }
    }

    logger.log(chalk.cyanBright(table.toString()));
};
