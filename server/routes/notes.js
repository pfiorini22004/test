const express = require('express');
const db = require('../db');
const router = express.Router();

router.patch('/:id', (req, res) => {
  const note = db.prepare('SELECT id FROM notes WHERE id = ?').get(req.params.id);
  if (!note) return res.status(404).json({ error: 'Not found' });
  const { body } = req.body;
  if (!body) return res.status(400).json({ error: 'body is required' });
  db.prepare('UPDATE notes SET body = ?, ai_summary = NULL WHERE id = ?').run(body, req.params.id);
  res.json(db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM notes WHERE id = ?').run(req.params.id);
  if (!result.changes) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

module.exports = router;
