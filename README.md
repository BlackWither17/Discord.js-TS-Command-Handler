<div align="center">
    <h1>Discord.js TypeScript Command Handler</h1>
    <p>A template for Discord bots with auto-loaded commands, events and components.</p>
    <p>
        <a href="https://github.com/BlackWither17/Discord.js-TS-Command-Handler/actions/workflows/lint.yml"><img src="https://github.com/BlackWither17/Discord.js-TS-Command-Handler/actions/workflows/lint.yml/badge.svg" alt="Lint status" /></a>
        <a href="https://discord.js.org"><img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FBlackWither17%2FDiscord.js-TS-Command-Handler%2Fmain%2Fpackage-lock.json&query=%24.packages%5B%27node_modules%2Fdiscord.js%27%5D.version&label=discord.js&prefix=v&logo=discord&logoColor=fff&color=5865F2" alt="Installed discord.js version" /></a>
        <a href="https://github.com/BlackWither17/Discord.js-TS-Command-Handler/commits/main"><img src="https://img.shields.io/github/last-commit/BlackWither17/Discord.js-TS-Command-Handler.svg?logo=github&logoColor=ffffff" alt="Last commit" /></a>
        <a href="https://github.com/BlackWither17/Discord.js-TS-Command-Handler/issues"><img src="https://img.shields.io/github/issues/BlackWither17/Discord.js-TS-Command-Handler" alt="Open issues" /></a>
        <a href="https://github.com/BlackWither17/Discord.js-TS-Command-Handler/graphs/contributors"><img src="https://img.shields.io/github/contributors/BlackWither17/Discord.js-TS-Command-Handler.svg?maxAge=3600&logo=github&logoColor=fff&color=00c7be" alt="Contributors" /></a>
    </p>
</div>

## Features

- Slash commands, registered with Discord on every start, either globally or only in your private server
- Message commands with a configurable prefix and aliases
- Handlers for buttons, select menus, modals and menu action items, including dynamic IDs like `confirm:123`
- Cooldowns and permission checks for commands and components

## Installation

You need [Node.js](https://nodejs.org) 22.13 or newer (24 recommended) and an application from the [Discord Developer Portal](https://discord.com/developers/applications).

1. In the Developer Portal, open **Bot** and enable the **Presence**, **Server Members** and **Message Content** intents. The bot cannot log in without them.
2. Clone the repository and install the dependencies:

    ```sh
    git clone https://github.com/BlackWither17/Discord.js-TS-Command-Handler.git
    cd Discord.js-TS-Command-Handler
    npm install
    cp .env.example .env
    ```

3. Fill in your credentials in `.env` (see [Configuration](#configuration)).
4. Start the bot. It restarts automatically when you change a file:

    ```sh
    npm run dev
    ```

For production, run `npm run build` and then `npm start`.

## Configuration

| Variable                 | Required | Description                                                                               |
| ------------------------ | -------- | ----------------------------------------------------------------------------------------- |
| `DISCORD_TOKEN`          | Yes      | Bot token                                                                                 |
| `CLIENT_ID`              | Yes      | Application ID                                                                            |
| `GUILD_ID`               | No       | Server for commands with `privateGuildOnly`. Remove the placeholder if you don't need it. |
| `PREFIX`                 | No       | Prefix for message commands, `!` by default                                               |
| `DEBUG`                  | No       | Any value turns on debug logs, even `FALSE`. Leave it empty to turn them off.             |
| `NO_PERMISSIONS_MESSAGE` | No       | Reply when a user lacks permissions for a message command (`<user>`, `<permissions>`)     |
| `COOLDOWN_MESSAGE`       | No       | Reply while a cooldown is active (`<duration>`)                                           |

## Usage

Files are loaded from these folders in `src/`. Create the component folders when you need them.

| Folder                        | Content           | Type             |
| ----------------------------- | ----------------- | ---------------- |
| `commands/<category>/`        | Slash commands    | `Command`        |
| `messageCommands/<category>/` | Message commands  | `MessageCommand` |
| `events/`                     | Event listeners   | -                |
| `buttons/`                    | Buttons           | `Button`         |
| `selectMenus/`                | Select menus      | `SelectMenu`     |
| `modals/`                     | Modals            | `Modal`          |
| `menuActionItems/`            | Menu action items | `MenuActionItem` |

Component files can also be placed in one level of category folders. All available fields are defined in [`src/types/command.d.ts`](src/types/command.d.ts).

### Slash command

```ts
// src/commands/utility/hello.ts
import type { Command } from "../../types/command.js";

const command: Command = {
    name: "hello",
    description: "Says hello.",
    cooldown: 5000, // in ms
    execute: async (_client, interaction) => {
        await interaction.reply(`Hello ${interaction.user}!`);
    },
};

export default command;
```

Set `privateGuildOnly: true` to register a command only in the `GUILD_ID` server.

### Button

```ts
// src/buttons/confirm.ts
import type { Button } from "../types/command.js";

const button: Button = {
    id: "confirm", // also handles "confirm:123"
    execute: async (_client, interaction) => {
        const [, value] = interaction.customId.split(":");
        await interaction.reply(`Confirmed ${value ?? ""}`);
    },
};

export default button;
```

## Scripts

| Script              | Description                          |
| ------------------- | ------------------------------------ |
| `npm run dev`       | Start the bot and restart on changes |
| `npm run build`     | Compile TypeScript to `dist/`        |
| `npm start`         | Start the compiled bot               |
| `npm run lint`      | Check the code with ESLint           |
| `npm run lint:fix`  | Fix ESLint problems where possible   |
| `npm run format`    | Format all files with Prettier       |
| `npm run typecheck` | Check types without compiling        |
