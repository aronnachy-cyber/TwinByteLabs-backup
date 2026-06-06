require('dotenv').config();
const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder, ChannelType } = require('discord.js');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

const API_BASE = `http://localhost:${process.env.API_PORT || 3001}/api`;

async function apiPost(path, body) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.json();
  } catch (e) {
    console.error('[bot] API error:', e.message);
  }
}

async function apiPatch(path, body) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.json();
  } catch (e) {
    console.error('[bot] API error:', e.message);
  }
}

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
      console.log('[SP4RK Bot] Slash commands registered');
    } catch (e) {
      console.error('[SP4RK Bot] Failed to register commands:', e.message);
    }
  }

  // Upsert all guilds the bot is in
  for (const guild of client.guilds.cache.values()) {
    await upsertGuild(guild);
  }
});

client.on('guildCreate', async (guild) => {
  await upsertGuild(guild);
  await apiPost(`/logs/${guild.id}`, {
    level: 'info',
    message: `SP4RK joined server: ${guild.name}`,
    meta: { event: 'guild_create' },
  });
});

client.on('guildMemberAdd', async (member) => {
  const guildId = member.guild.id;
  await apiPost(`/analytics/${guildId}`, { event_type: 'member_join', value: 1 });
  await apiPost(`/logs/${guildId}`, {
    level: 'info',
    message: `Member joined: ${member.user.tag}`,
    meta: { userId: member.user.id },
  });
});

client.on('guildMemberRemove', async (member) => {
  const guildId = member.guild.id;
  await apiPost(`/analytics/${guildId}`, { event_type: 'member_leave', value: 1 });
  await apiPost(`/logs/${guildId}`, {
    level: 'info',
    message: `Member left: ${member.user.tag}`,
    meta: { userId: member.user.id },
  });
});

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;
  await apiPost(`/analytics/${message.guild.id}`, { event_type: 'message', value: 1 });
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  const { commandName, guild, user } = interaction;

  if (!guild) {
    return interaction.reply({ content: 'This command must be used in a server.', ephemeral: true });
  }

  // Track command
  await apiPost(`/analytics/${guild.id}`, {
    event_type: 'command_executed',
    value: 1,
    meta: { command: commandName, userId: user.id },
  });

  // Log spark
  await apiPost(`/logs/${guild.id}`, {
    level: 'info',
    message: `Command /${commandName} used by ${user.tag}`,
    meta: { command: commandName, userId: user.id },
  });

  // Log action
  await apiPost(`/action-logs/${guild.id}`, {
    actor_id: user.id,
    actor_name: user.tag,
    action_type: 'COMMAND_EXECUTED',
    target: `/${commandName}`,
    details: `Slash command executed in #${interaction.channel?.name || 'unknown'}`,
    source: 'bot',
  });

  if (commandName === 'set-log-channel') {
    const channel = interaction.options.getChannel('channel');
    await apiPatch(`/settings/${guild.id}`, { log_channel_id: channel.id });

    await apiPost(`/action-logs/${guild.id}`, {
      actor_id: user.id,
      actor_name: user.tag,
      action_type: 'LOG_CHANNEL_SET',
      target: `#${channel.name}`,
      details: `Log channel set to <#${channel.id}> (${channel.id})`,
      source: 'bot',
    });

    await apiPost(`/logs/${guild.id}`, {
      level: 'info',
      message: `Log channel set to #${channel.name} (${channel.id}) by ${user.tag}`,
      meta: { channelId: channel.id, channelName: channel.name },
    });

    return interaction.reply({
      content: `✅ Log channel set to <#${channel.id}>. The dashboard has been updated.`,
      ephemeral: false,
    });
  }

  if (commandName === 'set-prefix') {
    const prefix = interaction.options.getString('prefix');
    await apiPatch(`/settings/${guild.id}`, { prefix });

    await apiPost(`/action-logs/${guild.id}`, {
      actor_id: user.id,
      actor_name: user.tag,
      action_type: 'PREFIX_CHANGED',
      target: prefix,
      details: `Command prefix changed to "${prefix}"`,
      source: 'bot',
    });

    return interaction.reply({
      content: `✅ Prefix set to \`${prefix}\`. Dashboard updated.`,
      ephemeral: false,
    });
  }

  if (commandName === 'owner') {
    return interaction.reply({
      content: `🔧 **SP4RK Owner Panel**\nAccess the full owner panel at your dashboard.\n\nCurrent server: **${guild.name}**`,
      ephemeral: true,
    });
  }

  if (commandName === 'stats') {
    const memberCount = guild.memberCount;
    return interaction.reply({
      content: `📊 **${guild.name} Stats**\nMembers: **${memberCount}**\nChannels: **${guild.channels.cache.size}**\nRoles: **${guild.roles.cache.size}**`,
      ephemeral: false,
    });
  }

  if (commandName === 'help') {
    return interaction.reply({
      content: `📋 **SP4RK Commands**\n\`/set-log-channel\` — Set the log channel\n\`/set-prefix\` — Set command prefix\n\`/stats\` — Show server stats\n\`/owner\` — Owner panel info\n\`/help\` — Show this message`,
      ephemeral: true,
    });
  }
});

async function upsertGuild(guild) {
  try {
    let ownerTag = null;
    try {
      const owner = await guild.fetchOwner();
      ownerTag = owner.user.tag;
    } catch {}

    await apiPost('/guilds/upsert', {
      id: guild.id,
      name: guild.name,
      icon: guild.iconURL() || null,
      owner_id: guild.ownerId,
      member_count: guild.memberCount,
    });

    console.log(`[SP4RK Bot] Synced guild: ${guild.name}`);
  } catch (e) {
    console.error(`[SP4RK Bot] Failed to upsert guild ${guild.name}:`, e.message);
  }
}

if (process.env.DISCORD_TOKEN) {
  client.login(process.env.DISCORD_TOKEN).catch(err => {
    console.error('[SP4RK Bot] Login failed:', err.message);
  });
} else {
  console.warn('[SP4RK Bot] No DISCORD_TOKEN set — bot will not connect to Discord. Set DISCORD_TOKEN to enable.');
}
