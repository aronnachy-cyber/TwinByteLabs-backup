const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// GET spark logs for a guild
router.get('/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    const limit = Math.min(parseInt(req.query.limit) || 100, 500);
    const level = req.query.level;

    let query = 'SELECT * FROM spark_logs WHERE guild_id = $1';
    const vals = [guildId];

    if (level) {
      query += ' AND level = $2';
      vals.push(level);
    }

    query += ' ORDER BY created_at DESC LIMIT $' + (vals.length + 1);
    vals.push(limit);

    const result = await pool.query(query, vals);
    res.json(result.rows);
  } catch (err) {
    console.error('[logs] GET /:guildId', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// POST add a spark log (called by bot or dashboard)
router.post('/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    const { level = 'info', message, meta = {} } = req.body;

    if (!message) return res.status(400).json({ error: 'message required' });

    const result = await pool.query(
      'INSERT INTO spark_logs (guild_id, level, message, meta) VALUES ($1, $2, $3, $4) RETURNING *',
      [guildId, level, message, JSON.stringify(meta)]
    );

    const broadcast = req.app.get('broadcast');
    broadcast({ type: 'SPARK_LOG', guildId, log: result.rows[0] });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('[logs] POST /:guildId', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// DELETE clear logs for a guild
router.delete('/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    await pool.query('DELETE FROM spark_logs WHERE guild_id = $1', [guildId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;
