import type {
    ApplicationCommandOptionData,
    ApplicationIntegrationType,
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
