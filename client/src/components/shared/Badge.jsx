import React from 'react';

const COLORS = {
  Prospect: 'bg-blue-100 text-blue-800',
  Qualified: 'bg-yellow-100 text-yellow-800',
  Proposal: 'bg-purple-100 text-purple-800',
  'Closed Won': 'bg-green-100 text-green-800',
  'Closed Lost': 'bg-red-100 text-red-800',
  high: 'bg-red-100 text-red-700',
  medium: 'bg-yellow-100 text-yellow-700',
  low: 'bg-gray-100 text-gray-600',
};

export default function Badge({ label }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${COLORS[label] || 'bg-gray-100 text-gray-700'}`}>
      {label}
    </span>
  );
}
