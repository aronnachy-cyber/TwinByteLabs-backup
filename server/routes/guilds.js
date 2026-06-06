const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// GET all guilds
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM guilds ORDER BY name ASC'
    );
    res.json(result.rows);
  } catch (err) {
    console.error('[guilds] GET /', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// GET single guild
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM guilds WHERE id = $1', [id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Guild not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// POST upsert guild (called by bot)
router.post('/upsert', async (req, res) => {
  try {
    const { id, name, icon, owner_id, member_count } = req.body;
    if (!id || !name) return res.status(400).json({ error: 'id and name required' });

    await pool.query(`
      INSERT INTO guilds (id, name, icon, owner_id, member_count)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        icon = EXCLUDED.icon,
        owner_id = EXCLUDED.owner_id,
        member_count = EXCLUDED.member_count,
        updated_at = NOW()
    `, [id, name, icon || null, owner_id || null, member_count || 0]);

    // Ensure settings row exists
    await pool.query(`
      INSERT INTO guild_settings (guild_id) VALUES ($1)
      ON CONFLICT (guild_id) DO NOTHING
    `, [id]);

    const broadcast = req.app.get('broadcast');
    broadcast({ type: 'GUILD_UPDATED', guildId: id });

    res.json({ success: true });
  } catch (err) {
    console.error('[guilds] POST /upsert', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// DELETE guild
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM guilds WHERE id = $1', [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;
