import type { Command } from "../../types/command.js";
import { ApplicationIntegrationType, InteractionContextType } from "discord.js";

const command: Command = {
    name: "ping",
    description: "Shows the bot's latency.",
    descriptionLocalizations: { de: "Zeigt die Latenz des Bots." },
    integrationTypes: [ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall],
    contexts: [InteractionContextType.Guild, InteractionContextType.PrivateChannel, InteractionContextType.BotDM],
    execute: async (client, interaction) => {
        await interaction.reply(`🏓 Pong! \`${client.ws.ping}ms\``);
    },
};

export default command;
