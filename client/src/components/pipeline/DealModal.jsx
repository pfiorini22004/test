import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getDeal, updateDeal, deleteDeal, addDealNote, createTask, completeTask, deleteTask } from '../../api';
import Modal from '../shared/Modal';
import Button from '../shared/Button';
import Badge from '../shared/Badge';
import AIPanel from '../shared/AIPanel';

const STAGES = ['Prospect', 'Qualified', 'Proposal', 'Closed Won', 'Closed Lost'];

export default function DealModal({ dealId, onClose }) {
  const qc = useQueryClient();
  const { data: deal, isLoading } = useQuery({ queryKey: ['deal', dealId], queryFn: () => getDeal(dealId) });
  const [newNote, setNewNote] = useState('');
  const [newTask, setNewTask] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => updateDeal(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['deal', dealId] }); qc.invalidateQueries({ queryKey: ['deals'] }); setEditing(false); }
  });
  const deleteMut = useMutation({
    mutationFn: deleteDeal,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['deals'] }); onClose(); }
  });
  const noteMut = useMutation({
    mutationFn: ({ id, body }) => addDealNote(id, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['deal', dealId] }); setNewNote(''); }
  });
  const taskMut = useMutation({
    mutationFn: createTask,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['deal', dealId] }); qc.invalidateQueries({ queryKey: ['tasks'] }); setNewTask(''); }
  });
  const completeMut = useMutation({
    mutationFn: completeTask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deal', dealId] })
  });

  const startEdit = () => {
    setForm({ title: deal.title, stage: deal.stage, value: deal.value || '', close_date: deal.close_date || '', description: deal.description || '' });
    setEditing(true);
  };

  const generateEmail = async (setOutput) => {
    const res = await fetch('/api/ai/email-draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contactId: deal.contact_id, dealId: deal.id, tone: 'professional', goal: 'follow up' })
    });
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let text = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value);
      const lines = chunk.split('\n');
      for (const line of lines) {
        if (line.startsWith('data: ') && line !== 'data: [DONE]') {
          try { const { text: t } = JSON.parse(line.slice(6)); text += t; setOutput(text); } catch {}
        }
      }
    }
  };

  if (isLoading || !deal) return <Modal title="Deal" onClose={onClose}><p>Loading…</p></Modal>;

  return (
    <Modal title={deal.title} onClose={onClose} wide>
      <div className="space-y-6">
        {editing && form ? (
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-gray-600">Title</label>
              <input value={form.title} onChange={e => setForm(f => ({...f, title: e.target.value}))} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-600">Stage</label>
                <select value={form.stage} onChange={e => setForm(f => ({...f, stage: e.target.value}))} className="w-full border rounded-lg px-3 py-2 text-sm mt-1">
                  {STAGES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Value ($)</label>
                <input type="number" value={form.value} onChange={e => setForm(f => ({...f, value: e.target.value}))} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Close Date</label>
              <input type="date" value={form.close_date} onChange={e => setForm(f => ({...f, close_date: e.target.value}))} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Description</label>
              <textarea rows={2} value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} className="w-full border rounded-lg px-3 py-2 text-sm mt-1 resize-none" />
            </div>
            <div className="flex gap-2">
              <Button onClick={() => updateMut.mutate({ id: deal.id, data: form })}>Save</Button>
              <Button variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge label={deal.stage} />
                {deal.value && <span className="text-sm font-semibold">${Number(deal.value).toLocaleString()}</span>}
              </div>
              {deal.first_name && <p className="text-sm text-gray-600">Contact: {deal.first_name} {deal.last_name}</p>}
              {deal.company_name && <p className="text-sm text-gray-600">Company: {deal.company_name}</p>}
              {deal.close_date && <p className="text-sm text-gray-600">Close: {deal.close_date}</p>}
              {deal.description && <p className="text-sm text-gray-600 mt-2">{deal.description}</p>}
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" className="text-xs py-1.5 px-3" onClick={startEdit}>Edit</Button>
              <Button variant="danger" className="text-xs py-1.5 px-3" onClick={() => { if (confirm('Delete deal?')) deleteMut.mutate(deal.id); }}>Delete</Button>
            </div>
          </div>
        )}

        {deal.contact_id && (
          <AIPanel
            label="Draft Email"
            placeholder="Generating email draft…"
            onGenerate={generateEmail}
          />
        )}

        <div>
          <h3 className="font-semibold text-sm mb-3">Notes</h3>
          <div className="space-y-2 mb-3 max-h-40 overflow-y-auto">
            {deal.notes?.map(n => (
              <div key={n.id} className="bg-gray-50 rounded-lg p-3 text-sm">
                <p>{n.body}</p>
                <p className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</p>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={newNote}
              onChange={e => setNewNote(e.target.value)}
              placeholder="Add a note…"
              className="flex-1 border rounded-lg px-3 py-2 text-sm"
              onKeyDown={e => e.key === 'Enter' && newNote && noteMut.mutate({ id: deal.id, body: newNote })}
            />
            <Button className="text-xs" onClick={() => newNote && noteMut.mutate({ id: deal.id, body: newNote })}>Add</Button>
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-sm mb-3">Tasks</h3>
          <div className="space-y-2 mb-3">
            {deal.tasks?.map(t => (
              <div key={t.id} className={`flex items-center gap-2 text-sm ${t.completed ? 'opacity-50' : ''}`}>
                <button onClick={() => completeMut.mutate(t.id)} className={`w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center ${t.completed ? 'bg-green-500 border-green-500 text-white text-xs' : 'border-gray-300'}`}>
                  {t.completed ? '✓' : ''}
                </button>
                <span className={t.completed ? 'line-through' : ''}>{t.title}</span>
                {t.due_date && <span className="text-xs text-gray-400">{new Date(t.due_date).toLocaleDateString()}</span>}
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={newTask}
              onChange={e => setNewTask(e.target.value)}
              placeholder="Add a task…"
              className="flex-1 border rounded-lg px-3 py-2 text-sm"
              onKeyDown={e => e.key === 'Enter' && newTask && taskMut.mutate({ title: newTask, deal_id: deal.id })}
            />
            <Button className="text-xs" onClick={() => newTask && taskMut.mutate({ title: newTask, deal_id: deal.id })}>Add</Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
