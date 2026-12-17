import type { Command } from "../../types/command.js";

const command: Command = {
    name: "ping",
    description: "Shows the bot's latency.",
    descriptionLocalizations: { de: "Zeigt die Latenz des Bots." },
    example: "/ping",
    execute: async (client, interaction) => {
        await interaction.reply(`🏓 Pong! \`${client.ws.ping}ms\``);
    },
};

export default command;
