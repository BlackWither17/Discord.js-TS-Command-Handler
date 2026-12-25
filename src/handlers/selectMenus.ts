import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import chalk from "chalk";
import { AlignmentEnum, AsciiTable3 } from "ascii-table3";
import type { Client } from "discord.js";
import logger from "../shared/logger.js";
import type { SelectMenu } from "../types/command.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const selectMenusDir = path.join(__dirname, "..", "selectMenus");

const isSource = (file: string) => /\.(ts|js)$/.test(file) && !file.endsWith(".d.ts");

export default async (client: Client) => {
    if (!fs.existsSync(selectMenusDir)) {
        logger.warn(`No select menu folder found at ${selectMenusDir}.`);
        return;
    }

    const table = new AsciiTable3("Select Menus")
        .setHeading("Category", "Select Menu", "Stat")
        .setAlign(3, AlignmentEnum.CENTER);

    const loadFile = async (category: string, filePath: string) => {
        const fileName = path.parse(filePath).name;
        try {
            const { default: selectMenu } = (await import(pathToFileURL(filePath).href)) as { default?: SelectMenu };

            if (!selectMenu?.id || typeof selectMenu.execute !== "function") {
                table.addRow(category, fileName, "⛔");
                return;
            }
            if (client.selectMenus.has(selectMenu.id)) {
                table.addRow(category, selectMenu.id, "⛔");
                logger.warn(`Duplicate select menu id "${selectMenu.id}" in ${fileName}, skipped.`);
                return;
            }

            client.selectMenus.set(selectMenu.id, selectMenu);
            table.addRow(category, selectMenu.id, "✅");
        } catch (err) {
            table.addRow(category, fileName, "❌");
            logger.error(`Select menu ${fileName} could not be loaded:`, err);
        }
    };

    // Files directly in selectMenus/ and in one level of category folders.
    for (const entry of fs.readdirSync(selectMenusDir, { withFileTypes: true })) {
        if (entry.isFile() && isSource(entry.name)) {
            await loadFile("-", path.join(selectMenusDir, entry.name));
        } else if (entry.isDirectory()) {
            const categoryDir = path.join(selectMenusDir, entry.name);
            for (const file of fs.readdirSync(categoryDir).filter(isSource)) {
                await loadFile(entry.name, path.join(categoryDir, file));
            }
        }
    }

    logger.log(chalk.magentaBright(table.toString()));
};
