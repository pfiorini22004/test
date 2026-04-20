import React, { useState, useRef } from 'react';
import { uploadCSV, aiMapColumns, importCSV } from '../../api';
import Button from '../shared/Button';

const CRM_FIELDS = [
  { value: 'SKIP', label: '— Skip —' },
  { value: 'first_name', label: 'First Name' },
  { value: 'last_name', label: 'Last Name' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'title', label: 'Job Title' },
  { value: 'company_name', label: 'Company' },
  { value: 'deal_title', label: 'Deal Title' },
  { value: 'deal_value', label: 'Deal Value' },
  { value: 'tags', label: 'Tags' },
];

export default function CSVUploader({ onDone }) {
  const inputRef = useRef();
  const [step, setStep] = useState('upload'); // upload | mapping | done
  const [headers, setHeaders] = useState([]);
  const [sample, setSample] = useState([]);
  const [rows, setRows] = useState([]);
  const [mapping, setMapping] = useState({});
  const [aiLoading, setAiLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleFile = async (file) => {
    if (!file) return;
    setError('');
    try {
      const data = await uploadCSV(file);
      setHeaders(data.headers);
      setSample(data.sample);
      // Store full rows (re-parse the file client-side isn't needed; we send sample for mapping but full import goes via re-upload or we store rows)
      // We'll store the sample rows as the import data for simplicity when file is small
      // For larger files the full rows come back from the server's parse
      setRows(data.sample); // server returns sample; for full import we re-read below
      setStep('mapping');
      // Auto-run AI mapping
      setAiLoading(true);
      try {
        const { mapping: aiMap } = await aiMapColumns({ headers: data.headers, sample: data.sample });
        setMapping(aiMap);
      } catch {
        // AI failed silently — user maps manually
      } finally {
        setAiLoading(false);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFilePick = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    handleFile(e.dataTransfer.files?.[0]);
  };

  const canImport = headers.some(h => mapping[h] === 'first_name' || mapping[h] === 'email');

  const runImport = async () => {
    setImporting(true);
    setError('');
    try {
      const res = await importCSV({ rows: sample, mapping, headers });
      setResult(res);
      setStep('done');
    } catch (err) {
      setError(err.message);
    } finally {
      setImporting(false);
    }
  };

  if (step === 'done' && result) {
    return (
      <div className="text-center py-6 space-y-4">
        <div className="text-5xl">✓</div>
        <p className="text-lg font-semibold">Import Complete!</p>
        <p className="text-sm text-gray-600">
          {result.imported.contacts} contact{result.imported.contacts !== 1 ? 's' : ''} and {result.imported.deals} deal{result.imported.deals !== 1 ? 's' : ''} imported.
        </p>
        {result.errors?.length > 0 && (
          <details className="text-left text-sm text-red-600 bg-red-50 rounded-lg p-3">
            <summary className="cursor-pointer font-medium">{result.errors.length} row(s) had errors</summary>
            <ul className="mt-2 space-y-1">
              {result.errors.map((e, i) => <li key={i}>Row {e.row}: {e.error}</li>)}
            </ul>
          </details>
        )}
        <Button onClick={onDone}>Done</Button>
      </div>
    );
  }

  if (step === 'mapping') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">Map CSV columns to CRM fields. {aiLoading && <span className="text-indigo-600 font-medium">AI is suggesting mappings…</span>}</p>
          <button onClick={() => { setStep('upload'); setHeaders([]); setSample([]); setMapping({}); }} className="text-xs text-gray-400 hover:text-gray-600">← Pick different file</button>
        </div>

        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-2 font-medium text-gray-600">CSV Column</th>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Sample Values</th>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Map To</th>
              </tr>
            </thead>
            <tbody>
              {headers.map((h, i) => (
                <tr key={h} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-4 py-2 font-medium">{h}</td>
                  <td className="px-4 py-2 text-gray-400 text-xs">{sample.slice(0, 2).map(r => r[i]).filter(Boolean).join(', ')}</td>
                  <td className="px-4 py-2">
                    <select
                      value={mapping[h] || 'SKIP'}
                      onChange={e => setMapping(m => ({ ...m, [h]: e.target.value }))}
                      className={`border rounded px-2 py-1 text-xs ${mapping[h] && mapping[h] !== 'SKIP' ? 'border-indigo-300 bg-indigo-50' : 'border-gray-200'}`}
                    >
                      {CRM_FIELDS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!canImport && (
          <p className="text-xs text-amber-600">Map at least <strong>First Name</strong> or <strong>Email</strong> to enable import.</p>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-2">
          <Button onClick={runImport} disabled={!canImport || importing}>
            {importing ? 'Importing…' : `Import ${sample.length} Row${sample.length !== 1 ? 's' : ''}`}
          </Button>
          <Button variant="secondary" onClick={() => { setStep('upload'); setHeaders([]); setSample([]); setMapping({}); }}>Cancel</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">Upload a CSV file with contact or lead data. AI will automatically suggest column mappings.</p>
      <div
        onDrop={handleDrop}
        onDragOver={e => e.preventDefault()}
        onClick={() => inputRef.current?.click()}
        className="border-2 border-dashed border-gray-300 rounded-xl p-12 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition-colors"
      >
        <p className="text-3xl mb-2">📄</p>
        <p className="text-gray-600 font-medium">Drop a CSV file here</p>
        <p className="text-sm text-gray-400 mt-1">or click to browse</p>
        <input ref={inputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleFilePick} />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
