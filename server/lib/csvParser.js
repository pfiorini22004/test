const multer = require('multer');
const { parse } = require('csv-parse/sync');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

function parseCSV(buffer) {
  const records = parse(buffer, {
    columns: false,
    skip_empty_lines: true,
    trim: true,
  });
  const headers = records[0] || [];
  const sample = records.slice(1, 6);
  const rows = records.slice(1);
  return { headers, sample, rows };
}

module.exports = { upload, parseCSV };
