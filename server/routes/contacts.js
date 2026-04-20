const express = require('express');
const db = require('../db');
const router = express.Router();

router.get('/', (req, res) => {
  const { q, company_id } = req.query;
  let sql = `
    SELECT ct.*, co.name AS company_name
    FROM contacts ct
    LEFT JOIN companies co ON co.id = ct.company_id
    WHERE 1=1
  `;
  const params = [];
  if (q) {
    sql += ` AND (ct.first_name LIKE ? OR ct.last_name LIKE ? OR ct.email LIKE ?)`;
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (company_id) {
    sql += ` AND ct.company_id = ?`;
    params.push(company_id);
  }
  sql += ` ORDER BY ct.first_name, ct.last_name`;
  res.json(db.prepare(sql).all(...params));
});

router.post('/', (req, res) => {
  const { first_name, last_name, email, phone, title, company_id, linkedin_url, tags } = req.body;
  if (!first_name) return res.status(400).json({ error: 'first_name is required' });
  const result = db.prepare(
    `INSERT INTO contacts (first_name, last_name, email, phone, title, company_id, linkedin_url, tags)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(first_name, last_name, email, phone, title, company_id || null, linkedin_url, tags);
  res.status(201).json(db.prepare('SELECT * FROM contacts WHERE id = ?').get(result.lastInsertRowid));
});

router.get('/:id', (req, res) => {
  const contact = db.prepare(`
    SELECT ct.*, co.name AS company_name
    FROM contacts ct LEFT JOIN companies co ON co.id = ct.company_id
    WHERE ct.id = ?
  `).get(req.params.id);
  if (!contact) return res.status(404).json({ error: 'Not found' });
  contact.notes = db.prepare('SELECT * FROM notes WHERE contact_id = ? ORDER BY created_at DESC').all(req.params.id);
  contact.deals = db.prepare('SELECT * FROM deals WHERE contact_id = ? ORDER BY created_at DESC').all(req.params.id);
  contact.tasks = db.prepare('SELECT * FROM tasks WHERE contact_id = ? ORDER BY due_date ASC').all(req.params.id);
  res.json(contact);
});

router.patch('/:id', (req, res) => {
  const contact = db.prepare('SELECT id FROM contacts WHERE id = ?').get(req.params.id);
  if (!contact) return res.status(404).json({ error: 'Not found' });
  const fields = ['first_name', 'last_name', 'email', 'phone', 'title', 'company_id', 'linkedin_url', 'tags'];
  const updates = fields.filter(f => f in req.body);
  if (!updates.length) return res.status(400).json({ error: 'No fields to update' });
  const set = updates.map(f => `${f} = ?`).join(', ');
  db.prepare(`UPDATE contacts SET ${set}, updated_at = datetime('now') WHERE id = ?`)
    .run(...updates.map(f => req.body[f]), req.params.id);
  res.json(db.prepare('SELECT * FROM contacts WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM contacts WHERE id = ?').run(req.params.id);
  if (!result.changes) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

router.get('/:id/notes', (req, res) => {
  res.json(db.prepare('SELECT * FROM notes WHERE contact_id = ? ORDER BY created_at DESC').all(req.params.id));
});

router.post('/:id/notes', (req, res) => {
  const { body } = req.body;
  if (!body) return res.status(400).json({ error: 'body is required' });
  const contact = db.prepare('SELECT id FROM contacts WHERE id = ?').get(req.params.id);
  if (!contact) return res.status(404).json({ error: 'Not found' });
  const result = db.prepare('INSERT INTO notes (contact_id, body) VALUES (?, ?)').run(req.params.id, body);
  res.status(201).json(db.prepare('SELECT * FROM notes WHERE id = ?').get(result.lastInsertRowid));
});

module.exports = router;
