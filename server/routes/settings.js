const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// GET settings for a guild
router.get('/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    const result = await pool.query(
      'SELECT * FROM guild_settings WHERE guild_id = $1',
      [guildId]
    );
    if (!result.rows.length) {
      return res.json({
        guild_id: guildId,
        log_channel_id: null,
        prefix: '!',
        welcome_channel_id: null,
        mute_role_id: null,
        auto_mod: false,
        anti_spam: false,
        extra: {}
      });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('[settings] GET /:guildId', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// PATCH update settings for a guild
router.patch('/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    const {
      log_channel_id,
      prefix,
      welcome_channel_id,
      mute_role_id,
      auto_mod,
      anti_spam,
      extra
    } = req.body;

    // Ensure settings row exists
    await pool.query(`
      INSERT INTO guild_settings (guild_id) VALUES ($1)
      ON CONFLICT (guild_id) DO NOTHING
    `, [guildId]);

    const sets = [];
    const vals = [guildId];
    let i = 2;

    if (log_channel_id !== undefined) { sets.push(`log_channel_id = $${i++}`); vals.push(log_channel_id); }
    if (prefix !== undefined) { sets.push(`prefix = $${i++}`); vals.push(prefix); }
    if (welcome_channel_id !== undefined) { sets.push(`welcome_channel_id = $${i++}`); vals.push(welcome_channel_id); }
    if (mute_role_id !== undefined) { sets.push(`mute_role_id = $${i++}`); vals.push(mute_role_id); }
    if (auto_mod !== undefined) { sets.push(`auto_mod = $${i++}`); vals.push(auto_mod); }
    if (anti_spam !== undefined) { sets.push(`anti_spam = $${i++}`); vals.push(anti_spam); }
    if (extra !== undefined) { sets.push(`extra = $${i++}`); vals.push(JSON.stringify(extra)); }

    if (sets.length === 0) return res.json({ success: true, message: 'No changes' });

    sets.push(`updated_at = NOW()`);

    await pool.query(
      `UPDATE guild_settings SET ${sets.join(', ')} WHERE guild_id = $1`,
      vals
    );

    // Log this action
    await pool.query(`
      INSERT INTO action_logs (guild_id, action_type, details, source, actor_name)
      VALUES ($1, 'SETTINGS_UPDATED', $2, 'dashboard', 'Dashboard User')
    `, [guildId, `Updated: ${Object.keys(req.body).join(', ')}`]);

    // Log spark
    await pool.query(`
      INSERT INTO spark_logs (guild_id, level, message, meta)
      VALUES ($1, 'info', 'Settings updated via dashboard', $2)
    `, [guildId, JSON.stringify({ fields: Object.keys(req.body) })]);

    const broadcast = req.app.get('broadcast');
    broadcast({ type: 'SETTINGS_UPDATED', guildId });

    res.json({ success: true });
  } catch (err) {
    console.error('[settings] PATCH /:guildId', err);
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;
