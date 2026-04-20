import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getContacts, createContact, deleteContact } from '../api';
import Button from '../components/shared/Button';
import Modal from '../components/shared/Modal';
import CSVUploader from '../components/csv/CSVUploader';

function ContactForm({ onSave, onCancel }) {
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '', title: '', tags: '' });
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  return (
    <form onSubmit={e => { e.preventDefault(); onSave(form); }} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">First Name *</label>
          <input required value={form.first_name} onChange={set('first_name')} className="w-full border rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Last Name</label>
          <input value={form.last_name} onChange={set('last_name')} className="w-full border rounded-lg px-3 py-2 text-sm" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Email</label>
        <input type="email" value={form.email} onChange={set('email')} className="w-full border rounded-lg px-3 py-2 text-sm" />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Phone</label>
        <input value={form.phone} onChange={set('phone')} className="w-full border rounded-lg px-3 py-2 text-sm" />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Title</label>
        <input value={form.title} onChange={set('title')} className="w-full border rounded-lg px-3 py-2 text-sm" />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Tags (comma-separated)</label>
        <input value={form.tags} onChange={set('tags')} className="w-full border rounded-lg px-3 py-2 text-sm" />
      </div>
      <div className="flex gap-2 pt-2">
        <Button type="submit">Save Contact</Button>
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

export default function Contacts() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showImport, setShowImport] = useState(false);

  const { data: contacts = [], isLoading } = useQuery({
    queryKey: ['contacts', search],
    queryFn: () => getContacts(search ? { q: search } : {}),
  });

  const createMut = useMutation({
    mutationFn: createContact,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['contacts'] }); setShowNew(false); }
  });

  const deleteMut = useMutation({
    mutationFn: deleteContact,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contacts'] })
  });

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Contacts</h1>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setShowImport(true)}>⬆ Import CSV</Button>
          <Button onClick={() => setShowNew(true)}>+ New Contact</Button>
        </div>
      </div>

      <input
        type="text"
        placeholder="Search contacts…"
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full border rounded-lg px-4 py-2 text-sm mb-6"
      />

      {isLoading && <p className="text-gray-400">Loading…</p>}

      <div className="bg-white rounded-xl border overflow-hidden">
        {contacts.length === 0 && !isLoading && (
          <p className="text-center py-12 text-gray-400">No contacts yet. Add one or import a CSV.</p>
        )}
        {contacts.map((c, i) => (
          <div key={c.id} className={`flex items-center justify-between px-5 py-3.5 ${i > 0 ? 'border-t' : ''} hover:bg-gray-50`}>
            <Link to={`/contacts/${c.id}`} className="flex-1 min-w-0">
              <p className="font-medium text-indigo-700 hover:underline">{c.first_name} {c.last_name}</p>
              <p className="text-xs text-gray-500">{c.title}{c.company_name ? ` · ${c.company_name}` : ''}</p>
            </Link>
            <div className="flex items-center gap-4 text-sm text-gray-500">
              {c.email && <span>{c.email}</span>}
              {c.phone && <span>{c.phone}</span>}
              <button
                onClick={() => { if (confirm('Delete this contact?')) deleteMut.mutate(c.id); }}
                className="text-gray-300 hover:text-red-500 transition-colors"
              >✕</button>
            </div>
          </div>
        ))}
      </div>

      {showNew && (
        <Modal title="New Contact" onClose={() => setShowNew(false)}>
          <ContactForm onSave={(data) => createMut.mutate(data)} onCancel={() => setShowNew(false)} />
        </Modal>
      )}

      {showImport && (
        <Modal title="Import Contacts from CSV" onClose={() => setShowImport(false)} wide>
          <CSVUploader onDone={() => { setShowImport(false); qc.invalidateQueries({ queryKey: ['contacts'] }); }} />
        </Modal>
      )}
    </div>
  );
}
