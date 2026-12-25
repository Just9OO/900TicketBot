<div align="center">

# 900TicketBot

**Ticket panels, forms and staff applications for Discord, set up from a /setup dashboard.**

![Node](https://img.shields.io/badge/Node.js-22%2B-22C55E)
![discord.js](https://img.shields.io/badge/discord.js-14-5865F2)
![Database](https://img.shields.io/badge/Database-SQLite-3B82F6)
![Intents](https://img.shields.io/badge/Privileged%20intents-none-F97316)
![License](https://img.shields.io/badge/License-MIT-8B919C)

[Features](#features) · [Setup](#setup) · [Using it](#using-it) · [Commands](#commands) · [Troubleshooting](#troubleshooting)

<img src="docs/banner.png" width="100%" alt="900TicketBot">

</div>

---

## Features

- Panels with a custom title, colour, banner and footer, using buttons or a dropdown (up to 25 topics)
- Per-topic staff role, category, transcript channel and form questions
- Forms with text and dropdown questions
- Claim, release, transfer, priority, close requests, reopen
- Staff applications with accept or deny and a DM to the applicant
- HTML transcripts and 1 to 5 star ratings
- Ticket log channel and ticket bans
- Help articles shown before a ticket is opened
- Panels can be exported and imported as `.json` templates
- Needs only the `Guilds` intent, one SQLite file

<p>
  <img src="docs/panel.png" alt="Ticket panel" width="49%">
  <img src="docs/ticket.png" alt="Ticket welcome message" width="49%">
</p>

## Requirements

- Node.js 22 or newer
- A Discord application with a bot user. No privileged intents are needed.

## Setup

### 1. Create the bot

Open the [Developer Portal](https://discord.com/developers/applications), create an application, then under **Bot** reset the token and copy it. Leave the privileged intents off.

### 2. Invite it

Replace `YOUR_CLIENT_ID` with the application ID from **General Information**:

```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=268561424&scope=bot%20applications.commands
```

| Permission | Used for |
|---|---|
| Manage Channels | Creating and deleting ticket channels and categories |
| View Channels, Send Messages, Embed Links | Panels and ticket messages |
| Attach Files, Read Message History | Building and uploading transcripts |
| Manage Messages | Staff message management inside tickets |
| Manage Roles | Locking tickets and granting roles to accepted applicants. The bot's role must be above any role it grants |

### 3. Install and run

```bash
git clone https://github.com/Just9OO/900TicketBot.git
cd 900TicketBot
npm install
cp .env.example .env     # add your token
npm start
```

The first start creates `data/tickets.db` and registers the slash commands. Set `GUILD_ID` while testing so commands appear immediately.

### 4. Post a panel

Run `/setup` (needs Manage Server), press **New panel**, choose the channel and staff role, adjust the look, and press **Post panel**.

## Configuration

| Variable | Required | Default | Description |
|---|---|---|---|
| `DISCORD_TOKEN` | yes | | Bot token |
| `GUILD_ID` | no | global | Register commands to one server only |
| `DB_PATH` | no | `./data/tickets.db` | Database location |
| `MAX_TRANSCRIPT_MESSAGES` | no | `5000` | Messages kept per transcript. Longer tickets keep the most recent |
| `CREATE_COOLDOWN_SECONDS` | no | `10` | Delay between tickets opened by the same member |

## Using it

### The /setup dashboard

`/setup` opens a private message that expires after 30 minutes of inactivity. From the home screen you can create a panel or edit and delete existing ones.

| Page | Contents |
|---|---|
| Main | Panel type, staff role, channel, transcript channel, preview, title, text, banner, footer, colour |
| Settings | Claim button, ratings, form, category per topic, topic list, help-article timing, shared category, form limits |
| Topics | Add, edit, remove and reorder topics: label, emoji, button colour, staff role, category, questions, ticket or application |

A panel is the message members click. A topic is one button or dropdown entry on it. Anything left empty on a topic falls back to the panel's setting.

### Forms

Separate questions with `|` or a new line. Put options in square brackets to make a dropdown:

```text
What do you need help with? | Platform? [PC, Console, Mobile] | Server name
```

Up to 5 questions, at most 4 of them dropdowns. Labels are limited to 45 characters, and a dropdown can have up to 25 options of 100 characters. Answers appear as fields in the ticket's welcome message. Topics use the panel's questions unless they have their own.

### Applications

Set a topic's kind to application. The topic needs its own questions. The applicant fills in the form, a private review channel opens, and staff accept (optionally granting a role) or deny with a reason. The applicant is told by DM.

### Ticket log and bans

```text
/admin log channel:#ticket-log
/admin log off:true
/admin ban user:@Member reason:"Spamming tickets" duration:7d
/admin unban user:@Member
/admin banlist
```

Durations are `30m`, `12h`, `7d`, `2w` or `perm`. Bans expire on their own. If the log channel is deleted or the bot loses access, logging is skipped.

### Templates

```text
/panel export panel:1
/panel import file:<template.json> channel:#support staff_role:@Support
```

A template holds the look, topics, questions and settings, not roles or channels. Import accepts only a `.json` file up to 100 KB, allows banner images only from Discord's CDN, and validates everything before posting.

### Help articles

`/articles add` creates an article, `/articles link` ties it to a topic so it is shown before the ticket opens, and `/faq` lets anyone search them.

### Inside a ticket

`/close` and `/claim` are shortcuts. The rest is under `/ticket`: `info`, `priority`, `transfer`, `claim`, `close`, `request-close`, `add`, `remove`, `rename`, `reopen`, `delete` and `open`.

## Commands

| Command | Description | Who |
|---|---|---|
| `/setup` | Dashboard for panels | Manage Server |
| `/panel create`, `list`, `delete`, `questions` | Manage panels | Manage Server |
| `/panel topic add/edit/remove/list` | Manage topics | Manage Server |
| `/panel export`, `import` | Move panels as templates | Manage Server |
| `/articles add/remove/list/link/unlink` | Help articles | Manage Server |
| `/admin log`, `ban`, `unban`, `banlist` | Log channel and bans | Manage Server |
| `/admin purge [scope]` | Bulk-delete ticket channels | Administrator |
| `/stats` | Ticket counts and ratings | Manage Server |
| `/close [reason]`, `/claim` | Close or claim the current ticket | Staff |
| `/ticket ...` | Manage the current ticket | Staff |
| `/mytickets` | Your open tickets | Everyone |
| `/faq`, `/ping`, `/help` | Search articles, latency, command list | Everyone |

## Hosting

One Node process and one SQLite file, so any host with a persistent disk works.

```bash
npm install -g pm2
pm2 start src/index.js --name 900-ticket-bot
pm2 save && pm2 startup
```

Or with systemd:

```ini
[Unit]
Description=Ticket Bot
After=network-online.target

[Service]
WorkingDirectory=/opt/900-ticket-bot
ExecStart=/usr/bin/node src/index.js
Restart=always
User=ticketbot

[Install]
WantedBy=multi-user.target
```

All state is in `data/tickets.db`. On container hosts put it on a persistent volume and set `DB_PATH`. Back it up while running with `sqlite3 data/tickets.db ".backup 'backup.db'"`. The bot closes the database cleanly on `SIGINT` and `SIGTERM`.

To update: `git pull`, `npm install`, restart. The database migrates itself, and slash commands are re-registered only if their definitions changed.

Upgrading from 1.x: the old commands `/topic`, `/form`, `/open`, `/add-user`, `/remove-user`, `/rename`, `/delete`, `/request-close` and `/roleall` are gone. See the [changelog](CHANGELOG.md) for their replacements.

## Troubleshooting

- **Commands do not appear.** Global commands can take up to an hour. Set `GUILD_ID` to register to one server immediately, and check the bot was invited with the `applications.commands` scope.
- **"I could not create your ticket".** The bot lacks Manage Channels, or the category is full (50 channels per category, 500 per server).
- **Panels or transcripts fail to send.** Give the bot View Channel, Send Messages and Embed Links in the target channel, plus Attach Files for the transcript channel.
- **/setup says it expired.** Editor state is kept in memory for 30 minutes and is cleared on restart. Run `/setup` again. Saved panels are not affected.
- **Accepted applicants do not get their role.** The bot needs Manage Roles and its role must be above the role it grants.
- **Ratings or transcripts do not arrive.** Ratings go to the transcript channel, so set one. Transcripts are also DMed to the opener, which fails if their DMs are closed.
- **`GLIBC_2.38 not found` or `ERR_DLOPEN_FAILED`.** The host's Linux is older than the prebuilt `better-sqlite3` needs. The bot falls back to Node's built-in SQLite on Node 22.5 or newer, so choose a newer Node version on the host.
- **`npm install` fails on `better-sqlite3`.** If no prebuilt binary matches, it compiles from source and needs Python 3 and a C++ toolchain.
- **Renaming a ticket is slow.** Discord allows 2 channel renames per 10 minutes per channel.

## Limits

| Limit | Value |
|---|---|
| Topics per panel | 25 |
| Form questions | 5 (4 dropdowns at most), 900 characters per text answer |
| Help articles per server | 100 |
| Template file | 100 KB |
| Transcript size | `MAX_TRANSCRIPT_MESSAGES` (default 5000) |

## Project layout

```
src/
  index.js            client setup, cache limits, start-up, shutdown
  config.js           environment variables
  db.js, sql.js       SQLite connection, schema, migrations and statements
  deploy.js           registers slash commands when they changed
  handlers.js         routes interactions
  actions.js          logic shared by commands and buttons
  setup.js            the /setup dashboard
  panels.js           create, update, delete, export, import
  tickets.js          open, close, reopen, delete, permissions, live status
  topics.js           topic settings, inheritance, questions
  bans.js, log.js, survey.js, knowledge.js
  transcript.js       collects messages and delivers the file
  transcriptHtml.js   HTML renderer
  ui.js               embeds, buttons, dropdowns, modals
  commands/           one file per slash command
docs/                 README images
```

A new command is one file in `src/commands/` exporting `data` and `execute(interaction)`.

## License

[MIT](LICENSE)
