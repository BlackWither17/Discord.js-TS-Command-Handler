import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import chalk from "chalk";
import { AlignmentEnum, AsciiTable3 } from "ascii-table3";
import type { Client } from "discord.js";
import logger from "../shared/logger.js";
import type { MenuActionItem } from "../types/command.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const menuActionItemsDir = path.join(__dirname, "..", "menuActionItems");

const isSource = (file: string) => /\.(ts|js)$/.test(file) && !file.endsWith(".d.ts");

export default async (client: Client) => {
    if (!fs.existsSync(menuActionItemsDir)) {
        logger.warn(`No menu action item folder found at ${menuActionItemsDir}.`);
        return;
    }

    const table = new AsciiTable3("Menu Action Items")
        .setHeading("Category", "Menu Action Item", "Stat")
        .setAlign(3, AlignmentEnum.CENTER);

    const loadFile = async (category: string, filePath: string) => {
        const fileName = path.parse(filePath).name;
        try {
            const { default: menuActionItem } = (await import(pathToFileURL(filePath).href)) as {
                default?: MenuActionItem;
            };

            if (!menuActionItem?.id || typeof menuActionItem.execute !== "function") {
                table.addRow(category, fileName, "⛔");
                return;
            }
            if (client.menuActionItems.has(menuActionItem.id)) {
                table.addRow(category, menuActionItem.id, "⛔");
                logger.warn(`Duplicate menu action item id "${menuActionItem.id}" in ${fileName}, skipped.`);
                return;
            }

            client.menuActionItems.set(menuActionItem.id, menuActionItem);
            table.addRow(category, menuActionItem.id, "✅");
        } catch (err) {
            table.addRow(category, fileName, "❌");
            logger.error(`Menu action item ${fileName} could not be loaded:`, err);
        }
    };

    // Files directly in menuActionItems/ and in one level of category folders.
    for (const entry of fs.readdirSync(menuActionItemsDir, { withFileTypes: true })) {
        if (entry.isFile() && isSource(entry.name)) {
            await loadFile("-", path.join(menuActionItemsDir, entry.name));
        } else if (entry.isDirectory()) {
            const categoryDir = path.join(menuActionItemsDir, entry.name);
            for (const file of fs.readdirSync(categoryDir).filter(isSource)) {
                await loadFile(entry.name, path.join(categoryDir, file));
            }
        }
    }

    logger.log(chalk.whiteBright(table.toString()));
};
