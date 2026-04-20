const express = require('express');
const db = require('../db');
const router = express.Router();

router.get('/', (req, res) => {
  const { stage } = req.query;
  let sql = `
    SELECT d.*, ct.first_name, ct.last_name, co.name AS company_name
    FROM deals d
    LEFT JOIN contacts ct ON ct.id = d.contact_id
    LEFT JOIN companies co ON co.id = d.company_id
    WHERE 1=1
  `;
  const params = [];
  if (stage) { sql += ` AND d.stage = ?`; params.push(stage); }
  sql += ` ORDER BY d.stage, d.position, d.created_at DESC`;
  res.json(db.prepare(sql).all(...params));
});

router.post('/', (req, res) => {
  const { title, contact_id, company_id, stage, value, currency, close_date, description } = req.body;
  if (!title) return res.status(400).json({ error: 'title is required' });
  const maxPos = db.prepare(`SELECT COALESCE(MAX(position),0)+1 AS pos FROM deals WHERE stage = ?`)
    .get(stage || 'Prospect').pos;
  const result = db.prepare(
    `INSERT INTO deals (title, contact_id, company_id, stage, value, currency, close_date, description, position)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(title, contact_id || null, company_id || null, stage || 'Prospect',
        value || null, currency || 'USD', close_date || null, description || null, maxPos);
  res.status(201).json(db.prepare('SELECT * FROM deals WHERE id = ?').get(result.lastInsertRowid));
});

router.patch('/reorder', (req, res) => {
  const items = req.body;
  if (!Array.isArray(items)) return res.status(400).json({ error: 'Expected array' });
  const update = db.prepare(`UPDATE deals SET stage = ?, position = ?, updated_at = datetime('now') WHERE id = ?`);
  db.transaction(() => {
    for (const { id, stage, position } of items) update.run(stage, position, id);
  })();
  res.json({ ok: true });
});

router.get('/:id', (req, res) => {
  const deal = db.prepare(`
    SELECT d.*, ct.first_name, ct.last_name, ct.email, co.name AS company_name
    FROM deals d
    LEFT JOIN contacts ct ON ct.id = d.contact_id
    LEFT JOIN companies co ON co.id = d.company_id
    WHERE d.id = ?
  `).get(req.params.id);
  if (!deal) return res.status(404).json({ error: 'Not found' });
  deal.notes = db.prepare('SELECT * FROM notes WHERE deal_id = ? ORDER BY created_at DESC').all(req.params.id);
  deal.tasks = db.prepare('SELECT * FROM tasks WHERE deal_id = ? ORDER BY due_date ASC').all(req.params.id);
  res.json(deal);
});

router.patch('/:id', (req, res) => {
  const deal = db.prepare('SELECT id FROM deals WHERE id = ?').get(req.params.id);
  if (!deal) return res.status(404).json({ error: 'Not found' });
  const fields = ['title', 'contact_id', 'company_id', 'stage', 'value', 'currency', 'close_date', 'description', 'position'];
  const updates = fields.filter(f => f in req.body);
  if (!updates.length) return res.status(400).json({ error: 'No fields to update' });
  const set = updates.map(f => `${f} = ?`).join(', ');
  db.prepare(`UPDATE deals SET ${set}, updated_at = datetime('now') WHERE id = ?`)
    .run(...updates.map(f => req.body[f]), req.params.id);
  res.json(db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM deals WHERE id = ?').run(req.params.id);
  if (!result.changes) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

router.get('/:id/notes', (req, res) => {
  res.json(db.prepare('SELECT * FROM notes WHERE deal_id = ? ORDER BY created_at DESC').all(req.params.id));
});

router.post('/:id/notes', (req, res) => {
  const { body, contact_id } = req.body;
  if (!body) return res.status(400).json({ error: 'body is required' });
  const deal = db.prepare('SELECT id FROM deals WHERE id = ?').get(req.params.id);
  if (!deal) return res.status(404).json({ error: 'Not found' });
  const result = db.prepare('INSERT INTO notes (deal_id, contact_id, body) VALUES (?, ?, ?)')
    .run(req.params.id, contact_id || null, body);
  res.status(201).json(db.prepare('SELECT * FROM notes WHERE id = ?').get(result.lastInsertRowid));
});

module.exports = router;
