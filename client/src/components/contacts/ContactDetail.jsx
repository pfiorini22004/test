import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getContact, updateContact, deleteContact, addContactNote, createTask, completeTask, aiSummarizeNotes } from '../../api';
import Button from '../shared/Button';
import Badge from '../shared/Badge';
import AIPanel from '../shared/AIPanel';

export default function ContactDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: contact, isLoading } = useQuery({ queryKey: ['contact', id], queryFn: () => getContact(id) });
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState(null);
  const [newNote, setNewNote] = useState('');
  const [newTask, setNewTask] = useState('');

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => updateContact(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['contact', id] }); setEditMode(false); }
  });
  const deleteMut = useMutation({
    mutationFn: deleteContact,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['contacts'] }); navigate('/contacts'); }
  });
  const noteMut = useMutation({
    mutationFn: ({ id, body }) => addContactNote(id, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['contact', id] }); setNewNote(''); }
  });
  const taskMut = useMutation({
    mutationFn: createTask,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['contact', id] }); qc.invalidateQueries({ queryKey: ['tasks'] }); setNewTask(''); }
  });
  const completeMut = useMutation({
    mutationFn: completeTask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contact', id] })
  });

  if (isLoading) return <div className="p-8"><p className="text-gray-400">Loading…</p></div>;
  if (!contact) return <div className="p-8"><p>Contact not found.</p></div>;

  const startEdit = () => {
    setForm({ first_name: contact.first_name, last_name: contact.last_name || '', email: contact.email || '', phone: contact.phone || '', title: contact.title || '', tags: contact.tags || '' });
    setEditMode(true);
  };

  const summarizeNotes = async (setOutput) => {
    const data = await aiSummarizeNotes({ contactId: Number(id) });
    setOutput(data.summary);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <button onClick={() => navigate('/contacts')} className="text-indigo-600 text-sm hover:underline mb-4 block">← Back to Contacts</button>

      <div className="bg-white rounded-xl border p-6 mb-6">
        {editMode && form ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-600">First Name</label>
                <input value={form.first_name} onChange={e => setForm(f => ({...f, first_name: e.target.value}))} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Last Name</label>
                <input value={form.last_name} onChange={e => setForm(f => ({...f, last_name: e.target.value}))} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Email</label>
              <input type="email" value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Phone</label>
              <input value={form.phone} onChange={e => setForm(f => ({...f, phone: e.target.value}))} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Title</label>
              <input value={form.title} onChange={e => setForm(f => ({...f, title: e.target.value}))} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Tags</label>
              <input value={form.tags} onChange={e => setForm(f => ({...f, tags: e.target.value}))} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
            </div>
            <div className="flex gap-2 pt-1">
              <Button onClick={() => updateMut.mutate({ id, data: form })}>Save</Button>
              <Button variant="secondary" onClick={() => setEditMode(false)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold">{contact.first_name} {contact.last_name}</h1>
              {contact.title && <p className="text-gray-500 mt-0.5">{contact.title}</p>}
              {contact.company_name && <p className="text-indigo-600 text-sm mt-1">{contact.company_name}</p>}
              <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-600">
                {contact.email && <a href={`mailto:${contact.email}`} className="hover:text-indigo-600">✉ {contact.email}</a>}
                {contact.phone && <span>📞 {contact.phone}</span>}
                {contact.linkedin_url && <a href={contact.linkedin_url} target="_blank" rel="noopener noreferrer" className="hover:text-indigo-600">LinkedIn</a>}
              </div>
              {contact.tags && (
                <div className="flex gap-1 flex-wrap mt-2">
                  {contact.tags.split(',').map(t => t.trim()).filter(Boolean).map(t => (
                    <span key={t} className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">{t}</span>
                  ))}
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" className="text-xs py-1.5 px-3" onClick={startEdit}>Edit</Button>
              <Button variant="danger" className="text-xs py-1.5 px-3" onClick={() => { if (confirm('Delete contact?')) deleteMut.mutate(id); }}>Delete</Button>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="bg-white rounded-xl border p-5">
            <h2 className="font-semibold mb-3">Notes</h2>
            {contact.notes?.length > 0 && (
              <AIPanel label="Summarize Notes" placeholder="Generating summary…" onGenerate={summarizeNotes} />
            )}
            <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
              {contact.notes?.map(n => (
                <div key={n.id} className="bg-gray-50 rounded-lg p-3 text-sm">
                  <p>{n.body}</p>
                  <p className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</p>
                </div>
              ))}
              {!contact.notes?.length && <p className="text-gray-400 text-sm">No notes yet.</p>}
            </div>
            <div className="flex gap-2 mt-3">
              <input
                value={newNote}
                onChange={e => setNewNote(e.target.value)}
                placeholder="Add a note…"
                className="flex-1 border rounded-lg px-3 py-2 text-sm"
                onKeyDown={e => e.key === 'Enter' && newNote && noteMut.mutate({ id, body: newNote })}
              />
              <Button className="text-xs" onClick={() => newNote && noteMut.mutate({ id, body: newNote })}>Add</Button>
            </div>
          </div>

          <div className="bg-white rounded-xl border p-5">
            <h2 className="font-semibold mb-3">Tasks</h2>
            <div className="space-y-2 mb-3">
              {contact.tasks?.map(t => (
                <div key={t.id} className={`flex items-center gap-2 text-sm ${t.completed ? 'opacity-50' : ''}`}>
                  <button onClick={() => completeMut.mutate(t.id)} className={`w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center text-xs ${t.completed ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300'}`}>
                    {t.completed ? '✓' : ''}
                  </button>
                  <span className={t.completed ? 'line-through text-gray-400' : ''}>{t.title}</span>
                </div>
              ))}
              {!contact.tasks?.length && <p className="text-gray-400 text-sm">No tasks yet.</p>}
            </div>
            <div className="flex gap-2">
              <input
                value={newTask}
                onChange={e => setNewTask(e.target.value)}
                placeholder="Add a task…"
                className="flex-1 border rounded-lg px-3 py-2 text-sm"
                onKeyDown={e => e.key === 'Enter' && newTask && taskMut.mutate({ title: newTask, contact_id: Number(id) })}
              />
              <Button className="text-xs" onClick={() => newTask && taskMut.mutate({ title: newTask, contact_id: Number(id) })}>Add</Button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-5">
          <h2 className="font-semibold mb-3">Deals</h2>
          {!contact.deals?.length && <p className="text-gray-400 text-sm">No deals linked yet.</p>}
          <div className="space-y-3">
            {contact.deals?.map(deal => (
              <div key={deal.id} className="border rounded-lg p-3">
                <p className="font-medium text-sm">{deal.title}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge label={deal.stage} />
                  {deal.value && <span className="text-xs text-green-600">${Number(deal.value).toLocaleString()}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
