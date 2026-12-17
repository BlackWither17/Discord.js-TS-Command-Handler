import type {
    ApplicationCommandOptionData,
    ApplicationIntegrationType,
    ButtonInteraction,
    ChannelType,
    ChatInputCommandInteraction,
    Client,
    InteractionContextType,
    LocalizationMap,
    Message,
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
 * A button handler. `id` matches the button's customId, or the part before the first ":"
 * so dynamic ids like "confirm:123" reach the "confirm" button.
 */
export interface Button {
    id: string;
    cooldown?: number; // in ms
    memberPerms?: PermissionResolvable[];
    botPerms?: PermissionResolvable[];
    execute: (client: Client, interaction: ButtonInteraction) => Promise<void> | void;
}
