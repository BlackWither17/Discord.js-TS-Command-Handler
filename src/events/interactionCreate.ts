import { Collection, EmbedBuilder, Events, MessageFlags, PermissionsBitField } from "discord.js";
import type { ChatInputCommandInteraction, InteractionReplyOptions, PermissionResolvable } from "discord.js";
import ms from "ms";
import client from "../index.js";
import logger from "../shared/logger.js";

const cooldowns = new Collection<string, number>();

const permNames = (perms: PermissionResolvable[]) =>
    new PermissionsBitField(perms).toArray().join(", ");

const replyError = async (interaction: ChatInputCommandInteraction, description: string) => {
    const payload: InteractionReplyOptions = {
        embeds: [new EmbedBuilder().setDescription(description).setColor("Red")],
        flags: MessageFlags.Ephemeral,
    };
    if (interaction.replied || interaction.deferred) await interaction.followUp(payload);
    else await interaction.reply(payload);
};

client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    // Safety net for stale registrations: private commands only run in the GUILD_ID guild.
    if (command.privateGuildOnly && interaction.guildId !== process.env.GUILD_ID) return;

    // Member permissions are enforced by Discord via default_member_permissions.
    if (interaction.inGuild() && command.botPerms?.length && !interaction.appPermissions.has(command.botPerms)) {
        await replyError(
            interaction,
            `🚫 ${interaction.user}, I miss the \`${permNames(command.botPerms)}\` permission!`,
        );
        return;
    }

    // Cooldown
    const key = `${command.name}:${interaction.user.id}`;
    if (command.cooldown) {
        const expires = cooldowns.get(key);
        if (expires && expires > Date.now()) {
            const text = (process.env.COOLDOWN_MESSAGE ?? "Please wait <duration>.").replace(
                "<duration>",
                ms(expires - Date.now(), { long: true }),
            );
            await interaction.reply({ content: text, flags: MessageFlags.Ephemeral });
            return;
        }
        cooldowns.set(key, Date.now() + command.cooldown);
        setTimeout(() => cooldowns.delete(key), command.cooldown);
    }

    try {
        await command.execute(client, interaction);
    } catch (err) {
        logger.error(`Slash command ${command.name} has an error:`, err);
        await replyError(interaction, "❌ An error appeared while executing this command.").catch(() => {});
    }
});
