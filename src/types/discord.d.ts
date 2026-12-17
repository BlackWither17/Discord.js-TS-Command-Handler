import { Collection } from "discord.js";
import { MessageCommand, Command, RegisteredCommand, Button } from "./command.js"

declare module "discord.js" {
    interface Client {
        messageCommands: Collection<string, MessageCommand>;
        aliases: Collection<string, string>
        commands: Collection<string, Command>;
        registeredCommands: Collection<string, RegisteredCommand>;
        buttons: Collection<string, Button>;
        prefix: string;
    }
}
