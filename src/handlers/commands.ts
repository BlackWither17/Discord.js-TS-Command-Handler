import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import chalk from "chalk";
import { AlignmentEnum, AsciiTable3 } from "ascii-table3";
import {
    ApplicationCommandOptionType,
    ApplicationCommandType,
    ApplicationIntegrationType,
    InteractionContextType,
    PermissionsBitField,
    REST,
    Routes,
} from "discord.js";
import type {
    Client,
    LocalizationMap,
    RESTPostAPIChatInputApplicationCommandsJSONBody,
    RESTPutAPIApplicationCommandsResult,
} from "discord.js";
import logger from "../shared/logger.js";
import type { Command, CommandOption } from "../types/command.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const commandsDir = path.join(__dirname, "..", "commands");

type ApiChoiceInput = { name: string; value: string | number; nameLocalizations?: LocalizationMap };

// Discord's REST API expects snake_case keys; command files use discord.js-style camelCase.
// `example` is dropped here since it is only for the help output.
const toApiOptions = (options: readonly CommandOption[]): unknown[] =>
    options.map((option) => {
        const {
            nameLocalizations,
            descriptionLocalizations,
            example: _example,
            options: nested,
            ...rest
        } = option as CommandOption & { choices?: readonly ApiChoiceInput[] } & Record<string, unknown>;

        const { channelTypes, minValue, maxValue, minLength, maxLength, choices, ...other } = rest;

        return {
            ...other,
            name_localizations: nameLocalizations,
            description_localizations: descriptionLocalizations,
            channel_types: channelTypes,
            min_value: minValue,
            max_value: maxValue,
            min_length: minLength,
            max_length: maxLength,
            choices: choices?.map(({ nameLocalizations: nl, ...choice }) => ({
                ...choice,
                name_localizations: nl,
            })),
            options: nested ? toApiOptions(nested) : undefined,
        };
    });

const toApiCommand = (command: Command): RESTPostAPIChatInputApplicationCommandsJSONBody =>
    ({
        type: ApplicationCommandType.ChatInput,
        name: command.name,
        name_localizations: command.nameLocalizations,
        description: command.description,
        description_localizations: command.descriptionLocalizations,
        nsfw: command.nsfw,
        options: command.options ? toApiOptions(command.options) : undefined,
        integration_types: command.integrationTypes ?? [ApplicationIntegrationType.GuildInstall],
        contexts: command.contexts ?? [InteractionContextType.Guild],
        default_member_permissions: command.memberPerms?.length
            ? PermissionsBitField.resolve(command.memberPerms).toString()
            : null,
    }) as RESTPostAPIChatInputApplicationCommandsJSONBody;

const isSub = (option: CommandOption) =>
    option.type === ApplicationCommandOptionType.Subcommand ||
    option.type === ApplicationCommandOptionType.SubcommandGroup;

type Loaded = { category: string; command: Command };

export default async (client: Client) => {
    const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;
    if (!DISCORD_TOKEN || !CLIENT_ID) {
        logger.error("DISCORD_TOKEN or CLIENT_ID are missing in the .env.");
        return;
    }
    if (!fs.existsSync(commandsDir)) {
        logger.warn(`No slash command folder found at ${commandsDir}.`);
        return;
    }

    const table = new AsciiTable3("Slash Commands")
        .setHeading("Category", "Command", "Scope", "Stat")
        .setAlign(4, AlignmentEnum.CENTER);

    const publicBody: RESTPostAPIChatInputApplicationCommandsJSONBody[] = [];
    const privateBody: RESTPostAPIChatInputApplicationCommandsJSONBody[] = [];
    const loaded = new Map<string, Loaded>();

    const categories = fs.readdirSync(commandsDir, { withFileTypes: true }).filter((entry) => entry.isDirectory());

    for (const category of categories) {
        const categoryDir = path.join(commandsDir, category.name);
        const files = fs.readdirSync(categoryDir).filter((file) => /\.(ts|js)$/.test(file) && !file.endsWith(".d.ts"));

        for (const file of files) {
            const fileName = path.parse(file).name;
            try {
                const { default: command } = (await import(pathToFileURL(path.join(categoryDir, file)).href)) as {
                    default?: Command;
                };

                if (!command?.name || typeof command.execute !== "function") {
                    table.addRow(category.name, fileName, "-", "⛔");
                    continue;
                }
                const scope = command.privateGuildOnly ? "private" : "public";
                if (loaded.has(command.name)) {
                    table.addRow(category.name, command.name, scope, "⛔");
                    logger.warn(`Duplicate slash command name "${command.name}" in ${file}, skipped.`);
                    continue;
                }
                if (command.privateGuildOnly && !GUILD_ID) {
                    table.addRow(category.name, command.name, scope, "⛔");
                    logger.warn(`"${command.name}" is privateGuildOnly but GUILD_ID is missing in the .env, skipped.`);
                    continue;
                }

                client.commands.set(command.name, command);
                loaded.set(command.name, { category: category.name, command });

                if (command.privateGuildOnly) {
                    // Guild commands only exist in that guild, so guild install/context is the only valid setup.
                    privateBody.push({
                        ...toApiCommand(command),
                        integration_types: [ApplicationIntegrationType.GuildInstall],
                        contexts: [InteractionContextType.Guild],
                    });
                } else {
                    publicBody.push(toApiCommand(command));
                }
                table.addRow(category.name, command.name, scope, "✅");
            } catch (err) {
                table.addRow(category.name, fileName, "-", "❌");
                logger.error(`Slash command ${fileName} could not be loaded:`, err);
            }
        }
    }

    logger.log(chalk.yellow(table.toString()));

    const rest = new REST({ version: "10" }).setToken(DISCORD_TOKEN);
    client.registeredCommands.clear();

    const addRegistered = (registered: RESTPutAPIApplicationCommandsResult) => {
        for (const apiCommand of registered) {
            const entry = loaded.get(apiCommand.name);
            if (!entry) continue;
            const { category, command } = entry;

            // Flatten subcommands and subcommand groups into "cmd sub" / "cmd group sub".
            const addEntries = (
                prefix: string,
                options: readonly CommandOption[] | undefined,
                fallback: CommandOption | Command,
            ) => {
                const subs = options?.filter(isSub) ?? [];
                if (!subs.length) {
                    client.registeredCommands.set(prefix, {
                        id: apiCommand.id,
                        category,
                        name: prefix,
                        description: fallback.description,
                        descriptionLocalizations: fallback.descriptionLocalizations,
                        example: fallback.example,
                        options,
                        privateGuildOnly: command.privateGuildOnly ?? false,
                    });
                    return;
                }
                for (const sub of subs) {
                    addEntries(`${prefix} ${sub.name}`, (sub as { options?: readonly CommandOption[] }).options, sub);
                }
            };

            addEntries(command.name, command.options, command);
        }
    };

    try {
        const registered = (await rest.put(Routes.applicationCommands(CLIENT_ID), {
            body: publicBody,
        })) as RESTPutAPIApplicationCommandsResult;
        addRegistered(registered);
        logger.success(`Reloaded ${registered.length} global application (/) commands.`);
    } catch (err) {
        logger.error("Global slash commands could not be registered:", err);
    }

    // Always PUT when GUILD_ID is set (even an empty list) so removed private commands disappear.
    if (GUILD_ID) {
        try {
            const registered = (await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), {
                body: privateBody,
            })) as RESTPutAPIApplicationCommandsResult;
            addRegistered(registered);
            logger.success(`Reloaded ${registered.length} private guild (/) commands for ${GUILD_ID}.`);
        } catch (err) {
            logger.error(`Private slash commands could not be registered in guild ${GUILD_ID}:`, err);
        }
    }
};
