const express = require('express');
const db = require('../db');
const { upload, parseCSV } = require('../lib/csvParser');
const router = express.Router();

router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  try {
    const { headers, sample } = parseCSV(req.file.buffer);
    res.json({ headers, sample });
  } catch (err) {
    res.status(400).json({ error: 'Failed to parse CSV: ' + err.message });
  }
});

router.post('/import', (req, res) => {
  const { rows, mapping, headers } = req.body;
  if (!rows || !mapping) return res.status(400).json({ error: 'rows and mapping required' });

  const results = { contacts: 0, deals: 0 };
  const errors = [];

  const importAll = db.transaction(() => {
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      try {
        const get = (field) => {
          const idx = headers.findIndex(h => mapping[h] === field);
          return idx >= 0 ? (row[idx] || '').trim() : '';
        };

        const firstName = get('first_name');
        const lastName = get('last_name');
        const email = get('email');
        const phone = get('phone');
        const title = get('title');
        const companyName = get('company_name');
        const dealTitle = get('deal_title');
        const dealValue = get('deal_value');
        const tags = get('tags');

        if (!firstName && !email) {
          errors.push({ row: i + 1, error: 'No first_name or email — skipped' });
          continue;
        }

        let companyId = null;
        if (companyName) {
          const existing = db.prepare('SELECT id FROM companies WHERE name = ?').get(companyName);
          if (existing) {
            companyId = existing.id;
          } else {
            const r = db.prepare('INSERT INTO companies (name) VALUES (?)').run(companyName);
            companyId = r.lastInsertRowid;
          }
        }

        let contactId;
        const existingContact = email
          ? db.prepare('SELECT id FROM contacts WHERE email = ?').get(email)
          : null;

        if (existingContact) {
          db.prepare(`UPDATE contacts SET
            first_name = COALESCE(NULLIF(?, ''), first_name),
            last_name = COALESCE(NULLIF(?, ''), last_name),
            phone = COALESCE(NULLIF(?, ''), phone),
            title = COALESCE(NULLIF(?, ''), title),
            company_id = COALESCE(?, company_id),
            updated_at = datetime('now')
            WHERE id = ?`)
            .run(firstName, lastName, phone, title, companyId, existingContact.id);
          contactId = existingContact.id;
        } else {
          const r = db.prepare(
            `INSERT INTO contacts (first_name, last_name, email, phone, title, company_id, tags)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).run(firstName || 'Unknown', lastName || null, email || null,
                phone || null, title || null, companyId, tags || null);
          contactId = r.lastInsertRowid;
          results.contacts++;
        }

        if (dealTitle || dealValue) {
          const dTitle = dealTitle || `Deal for ${firstName} ${lastName}`.trim();
          const dValue = dealValue ? parseFloat(dealValue.replace(/[^0-9.]/g, '')) : null;
          const maxPos = db.prepare(`SELECT COALESCE(MAX(position),0)+1 AS pos FROM deals WHERE stage = 'Prospect'`).get().pos;
          db.prepare(
            `INSERT INTO deals (title, contact_id, company_id, value, position)
             VALUES (?, ?, ?, ?, ?)`
          ).run(dTitle, contactId, companyId, isNaN(dValue) ? null : dValue, maxPos);
          results.deals++;
        }
      } catch (err) {
        errors.push({ row: i + 1, error: err.message });
      }
    }
  });

  try {
    importAll();
    res.json({ imported: results, errors });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
