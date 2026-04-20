const express = require('express');
const db = require('../db');
const router = express.Router();

router.get('/', (req, res) => {
  const { contact_id, deal_id, completed, overdue } = req.query;
  let sql = `
    SELECT t.*,
      ct.first_name, ct.last_name,
      d.title AS deal_title
    FROM tasks t
    LEFT JOIN contacts ct ON ct.id = t.contact_id
    LEFT JOIN deals d ON d.id = t.deal_id
    WHERE 1=1
  `;
  const params = [];
  if (contact_id) { sql += ` AND t.contact_id = ?`; params.push(contact_id); }
  if (deal_id) { sql += ` AND t.deal_id = ?`; params.push(deal_id); }
  if (completed !== undefined) { sql += ` AND t.completed = ?`; params.push(completed === 'true' ? 1 : 0); }
  if (overdue === 'true') { sql += ` AND t.completed = 0 AND t.due_date < datetime('now')`; }
  sql += ` ORDER BY t.completed ASC, t.due_date ASC NULLS LAST, t.priority DESC`;
  res.json(db.prepare(sql).all(...params));
});

router.post('/', (req, res) => {
  const { title, description, contact_id, deal_id, due_date, priority } = req.body;
  if (!title) return res.status(400).json({ error: 'title is required' });
  const result = db.prepare(
    `INSERT INTO tasks (title, description, contact_id, deal_id, due_date, priority)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(title, description || null, contact_id || null, deal_id || null,
        due_date || null, priority || 'medium');
  res.status(201).json(db.prepare('SELECT * FROM tasks WHERE id = ?').get(result.lastInsertRowid));
});

router.patch('/:id', (req, res) => {
  const task = db.prepare('SELECT id FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Not found' });
  const fields = ['title', 'description', 'contact_id', 'deal_id', 'due_date', 'completed', 'priority'];
  const updates = fields.filter(f => f in req.body);
  if (!updates.length) return res.status(400).json({ error: 'No fields to update' });
  const set = updates.map(f => `${f} = ?`).join(', ');
  db.prepare(`UPDATE tasks SET ${set}, updated_at = datetime('now') WHERE id = ?`)
    .run(...updates.map(f => req.body[f]), req.params.id);
  res.json(db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id));
});

router.patch('/:id/complete', (req, res) => {
  const task = db.prepare('SELECT id, completed FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Not found' });
  db.prepare(`UPDATE tasks SET completed = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(task.completed ? 0 : 1, req.params.id);
  res.json(db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  if (!result.changes) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

module.exports = router;
