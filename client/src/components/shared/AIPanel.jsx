import React, { useState } from 'react';
import Button from './Button';

export default function AIPanel({ onGenerate, placeholder = 'AI output will appear here...', label = 'Generate' }) {
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const run = async () => {
    setOutput('');
    setLoading(true);
    try {
      await onGenerate(setOutput);
    } finally {
      setLoading(false);
    }
  };

  const copy = () => {
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="border rounded-lg p-4 bg-indigo-50 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-indigo-700">✦ AI Assistant</span>
        <div className="flex gap-2">
          {output && (
            <Button variant="ghost" className="text-xs py-1 px-2" onClick={copy}>
              {copied ? 'Copied!' : 'Copy'}
            </Button>
          )}
          <Button variant="primary" className="text-xs py-1 px-2" onClick={run} disabled={loading}>
            {loading ? 'Generating…' : label}
          </Button>
        </div>
      </div>
      {(output || loading) && (
        <pre className="whitespace-pre-wrap text-sm text-gray-800 bg-white rounded p-3 border max-h-64 overflow-y-auto">
          {output || <span className="text-gray-400 animate-pulse">{placeholder}</span>}
        </pre>
      )}
    </div>
  );
}
