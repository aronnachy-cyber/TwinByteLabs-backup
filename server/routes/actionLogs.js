const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// GET action logs for a guild
router.get('/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    const limit = Math.min(parseInt(req.query.limit) || 100, 500);
    const source = req.query.source;
    const action_type = req.query.action_type;

    let query = 'SELECT * FROM action_logs WHERE guild_id = $1';
    const vals = [guildId];
    let i = 2;

    if (source) { query += ` AND source = $${i++}`; vals.push(source); }
    if (action_type) { query += ` AND action_type = $${i++}`; vals.push(action_type); }

    query += ` ORDER BY created_at DESC LIMIT $${i}`;
    vals.push(limit);

    const result = await pool.query(query, vals);
    res.json(result.rows);
  } catch (err) {
    console.error('[actionLogs] GET /:guildId', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// POST add action log
router.post('/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    const { actor_id, actor_name, action_type, target, details, source = 'dashboard' } = req.body;

    if (!action_type) return res.status(400).json({ error: 'action_type required' });

    const result = await pool.query(
      `INSERT INTO action_logs (guild_id, actor_id, actor_name, action_type, target, details, source)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [guildId, actor_id || null, actor_name || null, action_type, target || null, details || null, source]
    );

    const broadcast = req.app.get('broadcast');
    broadcast({ type: 'ACTION_LOG', guildId, log: result.rows[0] });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('[actionLogs] POST /:guildId', err);
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;
