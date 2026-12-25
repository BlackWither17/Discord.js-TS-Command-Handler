import type { Collection } from "discord.js";
import type {
    MessageCommand,
    Command,
    RegisteredCommand,
    Button,
    SelectMenu,
    Modal,
    MenuActionItem,
} from "./command.js";

declare module "discord.js" {
    interface Client {
        messageCommands: Collection<string, MessageCommand>;
        aliases: Collection<string, string>;
        commands: Collection<string, Command>;
        registeredCommands: Collection<string, RegisteredCommand>;
        buttons: Collection<string, Button>;
        selectMenus: Collection<string, SelectMenu>;
        modals: Collection<string, Modal>;
        menuActionItems: Collection<string, MenuActionItem>;
        prefix: string;
    }
}
