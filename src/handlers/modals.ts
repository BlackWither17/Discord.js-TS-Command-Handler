import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import chalk from "chalk";
import { AlignmentEnum, AsciiTable3 } from "ascii-table3";
import type { Client } from "discord.js";
import logger from "../shared/logger.js";
import type { Modal } from "../types/command.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const modalsDir = path.join(__dirname, "..", "modals");

const isSource = (file: string) => /\.(ts|js)$/.test(file) && !file.endsWith(".d.ts");

export default async (client: Client) => {
    if (!fs.existsSync(modalsDir)) {
        logger.warn(`No modal folder found at ${modalsDir}.`);
        return;
    }

    const table = new AsciiTable3("Modals")
        .setHeading("Category", "Modal", "Stat")
        .setAlign(3, AlignmentEnum.CENTER);

    const loadFile = async (category: string, filePath: string) => {
        const fileName = path.parse(filePath).name;
        try {
            const { default: modal } = (await import(pathToFileURL(filePath).href)) as { default?: Modal };

            if (!modal?.id || typeof modal.execute !== "function") {
                table.addRow(category, fileName, "⛔");
                return;
            }
            if (client.modals.has(modal.id)) {
                table.addRow(category, modal.id, "⛔");
                logger.warn(`Duplicate modal id "${modal.id}" in ${fileName}, skipped.`);
                return;
            }

            client.modals.set(modal.id, modal);
            table.addRow(category, modal.id, "✅");
        } catch (err) {
            table.addRow(category, fileName, "❌");
            logger.error(`Modal ${fileName} could not be loaded:`, err);
        }
    };

    // Files directly in modals/ and in one level of category folders.
    for (const entry of fs.readdirSync(modalsDir, { withFileTypes: true })) {
        if (entry.isFile() && isSource(entry.name)) {
            await loadFile("-", path.join(modalsDir, entry.name));
        } else if (entry.isDirectory()) {
            const categoryDir = path.join(modalsDir, entry.name);
            for (const file of fs.readdirSync(categoryDir).filter(isSource)) {
                await loadFile(entry.name, path.join(categoryDir, file));
            }
        }
    }

    logger.log(chalk.yellowBright(table.toString()));
};
