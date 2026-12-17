import type { Command } from "../../types/command.js";
import {
    ApplicationIntegrationType,
    ContainerBuilder,
    InteractionContextType,
    MessageFlags,
    TextDisplayBuilder
} from "discord.js";

const command: Command = {
    name: "help",
    description: "Shows the command list of the bot.",
    descriptionLocalizations: { de: "Zeigt alle Bot Befehle an." },
    // TODO Add autocomplete help for checking a specific command
    integrationTypes: [ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall],
    contexts: [InteractionContextType.Guild, InteractionContextType.PrivateChannel, InteractionContextType.BotDM],
    execute: async (client, interaction) => {
        const commandsText = client.registeredCommands.map(cmd => `</${cmd.name}:${cmd.id}>\n> ${cmd.description}`).join("\n\n");

        const container = new ContainerBuilder()
            .addTextDisplayComponents([
                new TextDisplayBuilder()
                    .setContent(`**__COMMAND OVERVIEW__**\n\n${commandsText}`)
            ]);

        await interaction.reply({ components: [container], flags: MessageFlags.IsComponentsV2 })
    },
};

export default command;
