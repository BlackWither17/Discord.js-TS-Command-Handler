import { Collection, EmbedBuilder, Events, MessageFlags, PermissionsBitField } from "discord.js";
import type {
    ButtonInteraction,
    InteractionReplyOptions,
    PermissionResolvable,
    RepliableInteraction,
} from "discord.js";
import ms from "ms";
import client from "../index.js";
import logger from "../shared/logger.js";

const cooldowns = new Collection<string, number>();

const permNames = (perms: PermissionResolvable[]) =>
    new PermissionsBitField(perms).toArray().join(", ");

const replyError = async (interaction: RepliableInteraction, description: string) => {
    const payload: InteractionReplyOptions = {
        embeds: [new EmbedBuilder().setDescription(description).setColor("Red")],
        flags: MessageFlags.Ephemeral,
    };
    if (interaction.replied || interaction.deferred) await interaction.followUp(payload);
    else await interaction.reply(payload);
};

/** Returns the remaining cooldown text, or null if the user may proceed (and starts the cooldown). */
const checkCooldown = (key: string, cooldown?: number): string | null => {
    if (!cooldown) return null;
    const expires = cooldowns.get(key);
    if (expires && expires > Date.now()) {
        return (process.env.COOLDOWN_MESSAGE ?? "Please wait <duration>.").replace(
            "<duration>",
            ms(expires - Date.now(), { long: true }),
        );
    }
    cooldowns.set(key, Date.now() + cooldown);
    setTimeout(() => cooldowns.delete(key), cooldown);
    return null;
};

const handleButton = async (interaction: ButtonInteraction) => {
    // Exact customId first, then the part before ":" for dynamic ids like "confirm:123".
    const button =
        client.buttons.get(interaction.customId) ?? client.buttons.get(interaction.customId.split(":")[0]);
    // Unknown ids may belong to collectors, so leave them alone.
    if (!button) return;

    const cooldownText = checkCooldown(`button:${button.id}:${interaction.user.id}`, button.cooldown);
    if (cooldownText) {
        await interaction.reply({ content: cooldownText, flags: MessageFlags.Ephemeral });
        return;
    }
    if (interaction.inGuild() && button.botPerms?.length && !interaction.appPermissions.has(button.botPerms)) {
        await replyError(
            interaction,
            `🚫 ${interaction.user}, I miss the \`${permNames(button.botPerms)}\` permission!`,
        );
        return;
    }
    if (interaction.inGuild() && button.memberPerms?.length && !interaction.memberPermissions.has(button.memberPerms)) {
        await replyError(
            interaction,
            `🚫 ${interaction.user}, You miss the \`${permNames(button.memberPerms)}\` permission!`,
        );
        return;
    }

    try {
        await button.execute(client, interaction);
    } catch (err) {
        logger.error(`Button ${button.id} has an error:`, err);
        await replyError(interaction, "❌ An error appeared while handling this button.").catch(() => {});
    }
};

client.on(Events.InteractionCreate, async (interaction) => {
    if (interaction.isButton()) return handleButton(interaction);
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
    const cooldownText = checkCooldown(`${command.name}:${interaction.user.id}`, command.cooldown);
    if (cooldownText) {
        await interaction.reply({ content: cooldownText, flags: MessageFlags.Ephemeral });
        return;
    }

    try {
        await command.execute(client, interaction);
    } catch (err) {
        logger.error(`Slash command ${command.name} has an error:`, err);
        await replyError(interaction, "❌ An error appeared while executing this command.").catch(() => {});
    }
});
