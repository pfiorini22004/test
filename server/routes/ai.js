const express = require('express');
const db = require('../db');
const { mapColumns, summarizeNotes, streamEmailDraft } = require('../lib/claude.js');
const router = express.Router();

router.post('/map-columns', async (req, res) => {
  const { headers, sample } = req.body;
  if (!headers || !sample) return res.status(400).json({ error: 'headers and sample required' });
  try {
    const mapping = await mapColumns(headers, sample);
    res.json({ mapping });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/summarize-notes', async (req, res) => {
  const { contactId, dealId } = req.body;
  if (!contactId && !dealId) return res.status(400).json({ error: 'contactId or dealId required' });

  let notes;
  if (contactId) {
    notes = db.prepare('SELECT * FROM notes WHERE contact_id = ? ORDER BY created_at ASC').all(contactId);
  } else {
    notes = db.prepare('SELECT * FROM notes WHERE deal_id = ? ORDER BY created_at ASC').all(dealId);
  }

  if (!notes.length) return res.json({ summary: 'No notes to summarize.' });

  // Check cache: if the most recent note has ai_summary and no newer notes, reuse it
  const latest = notes[notes.length - 1];
  if (latest.ai_summary) return res.json({ summary: latest.ai_summary });

  try {
    const summary = await summarizeNotes(notes);
    db.prepare('UPDATE notes SET ai_summary = ? WHERE id = ?').run(summary, latest.id);
    res.json({ summary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/email-draft', async (req, res) => {
  const { contactId, dealId, tone, goal } = req.body;
  if (!contactId || !dealId) return res.status(400).json({ error: 'contactId and dealId required' });

  const contact = db.prepare(`
    SELECT ct.*, co.name AS company_name
    FROM contacts ct LEFT JOIN companies co ON co.id = ct.company_id
    WHERE ct.id = ?
  `).get(contactId);
  if (!contact) return res.status(404).json({ error: 'Contact not found' });

  const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(dealId);
  if (!deal) return res.status(404).json({ error: 'Deal not found' });

  const recentNotes = db.prepare(
    'SELECT body FROM notes WHERE contact_id = ? OR deal_id = ? ORDER BY created_at DESC LIMIT 3'
  ).all(contactId, dealId);

  try {
    await streamEmailDraft(res, contact, deal, recentNotes, tone, goal);
  } catch (err) {
    if (!res.headersSent) res.status(500).json({ error: err.message });
  }
});

module.exports = router;
