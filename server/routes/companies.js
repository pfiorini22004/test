const express = require('express');
const db = require('../db');
const router = express.Router();

router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT c.*, COUNT(ct.id) AS contact_count
    FROM companies c
    LEFT JOIN contacts ct ON ct.company_id = c.id
    GROUP BY c.id
    ORDER BY c.name
  `).all();
  res.json(rows);
});

router.post('/', (req, res) => {
  const { name, domain, industry, website, phone, address, notes } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const result = db.prepare(
    `INSERT INTO companies (name, domain, industry, website, phone, address, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(name, domain, industry, website, phone, address, notes);
  res.status(201).json(db.prepare('SELECT * FROM companies WHERE id = ?').get(result.lastInsertRowid));
});

router.get('/:id', (req, res) => {
  const company = db.prepare('SELECT * FROM companies WHERE id = ?').get(req.params.id);
  if (!company) return res.status(404).json({ error: 'Not found' });
  company.contacts = db.prepare('SELECT * FROM contacts WHERE company_id = ?').all(req.params.id);
  company.deals = db.prepare('SELECT * FROM deals WHERE company_id = ?').all(req.params.id);
  res.json(company);
});

router.patch('/:id', (req, res) => {
  const company = db.prepare('SELECT id FROM companies WHERE id = ?').get(req.params.id);
  if (!company) return res.status(404).json({ error: 'Not found' });
  const fields = ['name', 'domain', 'industry', 'website', 'phone', 'address', 'notes'];
  const updates = fields.filter(f => f in req.body);
  if (!updates.length) return res.status(400).json({ error: 'No fields to update' });
  const set = updates.map(f => `${f} = ?`).join(', ');
  db.prepare(`UPDATE companies SET ${set}, updated_at = datetime('now') WHERE id = ?`)
    .run(...updates.map(f => req.body[f]), req.params.id);
  res.json(db.prepare('SELECT * FROM companies WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM companies WHERE id = ?').run(req.params.id);
  if (!result.changes) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

module.exports = router;
