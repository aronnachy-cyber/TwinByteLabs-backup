const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// GET analytics summary for a guild
router.get('/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    const days = parseInt(req.query.days) || 30;

    // Total commands
    const commandsRes = await pool.query(`
      SELECT COALESCE(SUM(value), 0) as total
      FROM analytics_events
      WHERE guild_id = $1 AND event_type = 'command_executed'
        AND created_at > NOW() - INTERVAL '${days} days'
    `, [guildId]);

    // Messages tracked
    const messagesRes = await pool.query(`
      SELECT COALESCE(SUM(value), 0) as total
      FROM analytics_events
      WHERE guild_id = $1 AND event_type = 'message'
        AND created_at > NOW() - INTERVAL '${days} days'
    `, [guildId]);

    // Members joined
    const membersJoinedRes = await pool.query(`
      SELECT COALESCE(SUM(value), 0) as total
      FROM analytics_events
      WHERE guild_id = $1 AND event_type = 'member_join'
        AND created_at > NOW() - INTERVAL '${days} days'
    `, [guildId]);

    // Members left
    const membersLeftRes = await pool.query(`
      SELECT COALESCE(SUM(value), 0) as total
      FROM analytics_events
      WHERE guild_id = $1 AND event_type = 'member_leave'
        AND created_at > NOW() - INTERVAL '${days} days'
    `, [guildId]);

    // Events per day (last 30 days)
    const dailyRes = await pool.query(`
      SELECT
        DATE_TRUNC('day', created_at) as day,
        event_type,
        SUM(value) as total
      FROM analytics_events
      WHERE guild_id = $1
        AND created_at > NOW() - INTERVAL '${days} days'
      GROUP BY day, event_type
      ORDER BY day ASC
    `, [guildId]);

    // Top commands
    const topCommandsRes = await pool.query(`
      SELECT meta->>'command' as command, SUM(value) as count
      FROM analytics_events
      WHERE guild_id = $1 AND event_type = 'command_executed'
        AND created_at > NOW() - INTERVAL '${days} days'
      GROUP BY meta->>'command'
      ORDER BY count DESC
      LIMIT 10
    `, [guildId]);

    res.json({
      summary: {
        commands: parseInt(commandsRes.rows[0].total),
        messages: parseInt(messagesRes.rows[0].total),
        members_joined: parseInt(membersJoinedRes.rows[0].total),
        members_left: parseInt(membersLeftRes.rows[0].total),
      },
      daily: dailyRes.rows,
      top_commands: topCommandsRes.rows,
    });
  } catch (err) {
    console.error('[analytics] GET /:guildId', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// POST track event
router.post('/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    const { event_type, value = 1, meta = {} } = req.body;

    if (!event_type) return res.status(400).json({ error: 'event_type required' });

    const result = await pool.query(
      'INSERT INTO analytics_events (guild_id, event_type, value, meta) VALUES ($1, $2, $3, $4) RETURNING *',
      [guildId, event_type, value, JSON.stringify(meta)]
    );

    const broadcast = req.app.get('broadcast');
    broadcast({ type: 'ANALYTICS_EVENT', guildId, event: result.rows[0] });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('[analytics] POST /:guildId', err);
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;
