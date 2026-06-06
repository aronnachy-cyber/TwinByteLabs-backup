'use strict';

require('dotenv').config();

// ── Validate required env vars ────────────────────────────────
const REQUIRED = ['DATABASE_URL'];
const missing  = REQUIRED.filter(k => !process.env[k]);
if (missing.length) {
  console.error('\n[SP4RK Bot] ❌  Missing required environment variables:');
  missing.forEach(k => console.error(`             ${k}`));
  console.error('\n  Copy .env.example → .env and fill in the values.\n');
  process.exit(1);
}

const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  ChannelType,
} = require('discord.js');

// API base — use API_BASE_URL env var for Docker / remote deployments
const API_BASE = process.env.API_BASE_URL ||
  `http://localhost:${process.env.API_PORT || 3001}/api`;

// ── Helpers ───────────────────────────────────────────────────
async function apiPost(path, body) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  } catch (e) {
    console.error(`[bot] POST ${path} failed:`, e.message);
  }
}

async function apiPatch(path, body) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  } catch (e) {
    console.error(`[bot] PATCH ${path} failed:`, e.message);
  }
}

// ── Slash command definitions ─────────────────────────────────
const commands = [
  new SlashCommandBuilder()
    .setName('set-log-channel')
    .setDescription('Set the log channel for this server')
    .addChannelOption(opt =>
      opt.setName('channel')
        .setDescription('The channel to use for logs')
        .setRequired(true)
        .addChannelTypes(ChannelType.GuildText)
    ),
  new SlashCommandBuilder()
    .setName('set-prefix')
    .setDescription('Set the command prefix for this server')
    .addStringOption(opt =>
      opt.setName('prefix')
        .setDescription('New prefix (e.g. ! or .)')
        .setRequired(true)
        .setMinLength(1)
        .setMaxLength(5)
    ),
  new SlashCommandBuilder()
    .setName('owner')
    .setDescription('Open owner panel information'),
  new SlashCommandBuilder()
    .setName('stats')
    .setDescription('Show server statistics'),
  new SlashCommandBuilder()
    .setName('help')
    .setDescription('Show all available commands'),
].map(cmd => cmd.toJSON());

// ── Discord client ────────────────────────────────────────────
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
  ],
});

client.once('ready', async () => {
  console.log(`[SP4RK Bot] Logged in as ${client.user.tag}`);

  // Register slash commands globally
  if (process.env.DISCORD_TOKEN && process.env.DISCORD_CLIENT_ID) {
    try {
      const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
      await rest.put(
        Routes.applicationCommands(process.env.DISCORD_CLIENT_ID),
        { body: commands }
      );
      console.log('[SP4RK Bot] Slash commands registered globally');
    } catch (e) {
      console.error('[SP4RK Bot] Failed to register commands:', e.message);
    }
  } else {
    console.warn('[SP4RK Bot] DISCORD_CLIENT_ID not set — skipping command registration');
  }

  // Sync all guilds the bot is currently in
  let synced = 0;
  for (const guild of client.guilds.cache.values()) {
    await upsertGuild(guild);
    synced++;
  }
  console.log(`[SP4RK Bot] Synced ${synced} guild(s) on startup`);
});

// ── Guild events ──────────────────────────────────────────────
client.on('guildCreate', async (guild) => {
  await upsertGuild(guild);
  await apiPost(`/logs/${guild.id}`, {
    level:   'info',
    message: `SP4RK joined server: ${guild.name}`,
    meta:    { event: 'guild_create' },
  });
});

client.on('guildMemberAdd', async (member) => {
  const guildId = member.guild.id;
  await apiPost(`/analytics/${guildId}`, { event_type: 'member_join', value: 1 });
  await apiPost(`/logs/${guildId}`, {
    level:   'info',
    message: `Member joined: ${member.user.tag}`,
    meta:    { userId: member.user.id },
  });
});

client.on('guildMemberRemove', async (member) => {
  const guildId = member.guild.id;
  await apiPost(`/analytics/${guildId}`, { event_type: 'member_leave', value: 1 });
  await apiPost(`/logs/${guildId}`, {
    level:   'info',
    message: `Member left: ${member.user.tag}`,
    meta:    { userId: member.user.id },
  });
});

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;
  await apiPost(`/analytics/${message.guild.id}`, { event_type: 'message', value: 1 });
});

// ── Interactions ──────────────────────────────────────────────
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  const { commandName, guild, user } = interaction;

  if (!guild) {
    return interaction.reply({ content: 'This command must be used in a server.', ephemeral: true });
  }

  // Track every command in analytics + logs
  await Promise.all([
    apiPost(`/analytics/${guild.id}`, {
      event_type: 'command_executed',
      value: 1,
      meta: { command: commandName, userId: user.id },
    }),
    apiPost(`/logs/${guild.id}`, {
      level:   'info',
      message: `Command /${commandName} used by ${user.tag}`,
      meta:    { command: commandName, userId: user.id },
    }),
    apiPost(`/action-logs/${guild.id}`, {
      actor_id:    user.id,
      actor_name:  user.tag,
      action_type: 'COMMAND_EXECUTED',
      target:      `/${commandName}`,
      details:     `Executed in #${interaction.channel?.name || 'unknown'}`,
      source:      'bot',
    }),
  ]);

  if (commandName === 'set-log-channel') {
    const channel = interaction.options.getChannel('channel');
    await apiPatch(`/settings/${guild.id}`, { log_channel_id: channel.id });
    await Promise.all([
      apiPost(`/action-logs/${guild.id}`, {
        actor_id:    user.id,
        actor_name:  user.tag,
        action_type: 'LOG_CHANNEL_SET',
        target:      `#${channel.name}`,
        details:     `Log channel set to <#${channel.id}> (${channel.id})`,
        source:      'bot',
      }),
      apiPost(`/logs/${guild.id}`, {
        level:   'info',
        message: `Log channel set to #${channel.name} (${channel.id}) by ${user.tag}`,
        meta:    { channelId: channel.id, channelName: channel.name },
      }),
    ]);
    return interaction.reply({
      content: `✅ Log channel set to <#${channel.id}>. The dashboard has been updated.`,
    });
  }

  if (commandName === 'set-prefix') {
    const prefix = interaction.options.getString('prefix');
    await apiPatch(`/settings/${guild.id}`, { prefix });
    await apiPost(`/action-logs/${guild.id}`, {
      actor_id:    user.id,
      actor_name:  user.tag,
      action_type: 'PREFIX_CHANGED',
      target:      prefix,
      details:     `Command prefix changed to "${prefix}"`,
      source:      'bot',
    });
    return interaction.reply({ content: `✅ Prefix set to \`${prefix}\`. Dashboard updated.` });
  }

  if (commandName === 'owner') {
    return interaction.reply({
      content: `🔧 **SP4RK Owner Panel**\nAccess the full owner panel at your dashboard.\n\nCurrent server: **${guild.name}**`,
      ephemeral: true,
    });
  }

  if (commandName === 'stats') {
    return interaction.reply({
      content: `📊 **${guild.name} Stats**\nMembers: **${guild.memberCount}**\nChannels: **${guild.channels.cache.size}**\nRoles: **${guild.roles.cache.size}**`,
    });
  }

  if (commandName === 'help') {
    return interaction.reply({
      content: [
        '📋 **SP4RK Commands**',
        '`/set-log-channel` — Set the log channel',
        '`/set-prefix`     — Set command prefix',
        '`/stats`          — Show server stats',
        '`/owner`          — Owner panel info',
        '`/help`           — Show this message',
      ].join('\n'),
      ephemeral: true,
    });
  }
});

// ── Helpers ───────────────────────────────────────────────────
async function upsertGuild(guild) {
  try {
    await apiPost('/guilds/upsert', {
      id:           guild.id,
      name:         guild.name,
      icon:         guild.iconURL() || null,
      owner_id:     guild.ownerId,
      member_count: guild.memberCount,
    });
    console.log(`[SP4RK Bot] Synced guild: ${guild.name}`);
  } catch (e) {
    console.error(`[SP4RK Bot] Failed to sync guild "${guild.name}":`, e.message);
  }
}

// ── Login ─────────────────────────────────────────────────────
if (process.env.DISCORD_TOKEN) {
  client.login(process.env.DISCORD_TOKEN).catch(err => {
    console.error('[SP4RK Bot] Login failed:', err.message);
    console.error('            Is DISCORD_TOKEN correct?');
    process.exit(1);
  });
} else {
  console.warn('[SP4RK Bot] ⚠️  DISCORD_TOKEN not set.');
  console.warn('            The bot will not connect to Discord.');
  console.warn('            Set DISCORD_TOKEN in your .env file to enable it.');
}

// Graceful shutdown
process.on('SIGTERM', () => { client.destroy(); process.exit(0); });
process.on('SIGINT',  () => { client.destroy(); process.exit(0); });
