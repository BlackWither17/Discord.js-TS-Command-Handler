import type {
    AnySelectMenuInteraction,
    ApplicationCommandOptionData,
    ApplicationIntegrationType,
    ButtonInteraction,
    ChannelType,
    ChatInputCommandInteraction,
    Client,
    InteractionContextType,
    LocalizationMap,
    MenuActionItemInteraction,
    Message,
    ModalSubmitInteraction,
    PermissionResolvable,
} from "discord.js";

export interface MessageCommand {
    name: string;
    aliases?: string[];
    description?: string;
    allowedChannelTypes?: ChannelType[];
    cooldown?: number; // in ms
    userPerms?: PermissionResolvable[];
    botPerms?: PermissionResolvable[];
    execute: (client: Client, message: Message, args: string[]) => Promise<void> | void;
}

export interface Command {
    name: string;
    description: string;
    nameLocalizations?: LocalizationMap;
    descriptionLocalizations?: LocalizationMap;
    example?: string;
    nsfw?: boolean;
    integrationTypes?: ApplicationIntegrationType[];
    contexts?: InteractionContextType[];
    cooldown?: number; // in ms
    memberPerms?: PermissionResolvable[];
    botPerms?: PermissionResolvable[];
    privateGuildOnly?: boolean;
    options?: readonly CommandOption[];
    execute: (client: Client, interaction: ChatInputCommandInteraction) => Promise<void> | void;
}

/** A slash command option. `example` is only used for help output and never sent to Discord. */
export type CommandOption = ApplicationCommandOptionData & {
    example?: string;
    options?: readonly CommandOption[];
};

/** A registered (sub)command with its Discord id, e.g. for a help command or </name:id> mentions. */
export interface RegisteredCommand {
    id: string;
    category: string;
    name: string;
    description: string;
    descriptionLocalizations?: LocalizationMap;
    example?: string;
    options?: readonly CommandOption[];
    privateGuildOnly: boolean;
}

/**
 * Shared by buttons, select menus, modals and menu action items. `id` matches the customId, or the part before
 * the first ":" so dynamic ids like "confirm:123" reach the "confirm" handler.
 */
export interface ComponentHandler {
    id: string;
    cooldown?: number; // in ms
    memberPerms?: PermissionResolvable[];
    botPerms?: PermissionResolvable[];
}

/** A select menu handler for all menu types. Narrow with e.g. `interaction.isStringSelectMenu()`. */
export interface SelectMenu extends ComponentHandler {
    execute: (client: Client, interaction: AnySelectMenuInteraction) => Promise<void> | void;
}

/** A clickable item inside an overflow menu. The overflow menu itself has no customId. */
export interface MenuActionItem extends ComponentHandler {
    execute: (client: Client, interaction: MenuActionItemInteraction) => Promise<void> | void;
}

export interface Modal extends ComponentHandler {
    execute: (client: Client, interaction: ModalSubmitInteraction) => Promise<void> | void;
}

export interface Button extends ComponentHandler {
    execute: (client: Client, interaction: ButtonInteraction) => Promise<void> | void;
}
