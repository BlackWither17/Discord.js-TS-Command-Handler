import { Collection, EmbedBuilder, Events, MessageFlags, PermissionsBitField } from "discord.js";
import type {
    AnySelectMenuInteraction,
    ButtonInteraction,
    InteractionReplyOptions,
    MenuActionItemInteraction,
    ModalSubmitInteraction,
    PermissionResolvable,
    RepliableInteraction,
} from "discord.js";
import ms from "ms";
import client from "../index.js";
import logger from "../shared/logger.js";
import type { ComponentHandler } from "../types/command.js";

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

/** Exact customId first, then the part before ":" for dynamic ids like "confirm:123". */
const findComponent = <T extends ComponentHandler>(handlers: Collection<string, T>, customId: string) =>
    handlers.get(customId) ?? handlers.get(customId.split(":")[0]);

/** Runs the cooldown and permission checks shared by all component handlers, then the handler. */
const runComponent = async (
    type: "button" | "select menu" | "modal" | "menu action item",
    component: ComponentHandler,
    interaction: ButtonInteraction | AnySelectMenuInteraction | ModalSubmitInteraction | MenuActionItemInteraction,
    execute: () => Promise<void> | void,
) => {
    const cooldownText = checkCooldown(`${type}:${component.id}:${interaction.user.id}`, component.cooldown);
    if (cooldownText) {
        await interaction.reply({ content: cooldownText, flags: MessageFlags.Ephemeral });
        return;
    }
    if (interaction.inGuild() && component.botPerms?.length && !interaction.appPermissions.has(component.botPerms)) {
        await replyError(
            interaction,
            `🚫 ${interaction.user}, I miss the \`${permNames(component.botPerms)}\` permission!`,
        );
        return;
    }
    if (
        interaction.inGuild() &&
        component.memberPerms?.length &&
        !interaction.memberPermissions.has(component.memberPerms)
    ) {
        await replyError(
            interaction,
            `🚫 ${interaction.user}, You miss the \`${permNames(component.memberPerms)}\` permission!`,
        );
        return;
    }

    try {
        await execute();
    } catch (err) {
        logger.error(`The ${type} ${component.id} has an error:`, err);
        await replyError(interaction, `❌ An error appeared while handling this ${type}.`).catch(() => {});
    }
};

client.on(Events.InteractionCreate, async (interaction) => {
    // Unknown component ids may belong to collectors, so leave them alone.
    if (interaction.isButton()) {
        const button = findComponent(client.buttons, interaction.customId);
        if (button) await runComponent("button", button, interaction, () => button.execute(client, interaction));
        return;
    }
    if (interaction.isAnySelectMenu()) {
        const menu = findComponent(client.selectMenus, interaction.customId);
        if (menu) await runComponent("select menu", menu, interaction, () => menu.execute(client, interaction));
        return;
    }
    if (interaction.isMenuActionItem()) {
        const item = findComponent(client.menuActionItems, interaction.customId);
        if (item) await runComponent("menu action item", item, interaction, () => item.execute(client, interaction));
        return;
    }
    if (interaction.isModalSubmit()) {
        const modal = findComponent(client.modals, interaction.customId);
        if (modal) await runComponent("modal", modal, interaction, () => modal.execute(client, interaction));
        return;
    }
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
