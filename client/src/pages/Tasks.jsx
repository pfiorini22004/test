import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTasks, createTask, completeTask, deleteTask } from '../api';
import Button from '../components/shared/Button';
import Badge from '../components/shared/Badge';
import Modal from '../components/shared/Modal';

const FILTERS = [
  { label: 'All', params: { completed: 'false' } },
  { label: 'Overdue', params: { overdue: 'true' } },
  { label: 'Completed', params: { completed: 'true' } },
];

function TaskForm({ onSave, onCancel }) {
  const [form, setForm] = useState({ title: '', description: '', due_date: '', priority: 'medium' });
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  return (
    <form onSubmit={e => { e.preventDefault(); onSave(form); }} className="space-y-3">
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Title *</label>
        <input required value={form.title} onChange={set('title')} className="w-full border rounded-lg px-3 py-2 text-sm" />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
        <textarea rows={2} value={form.description} onChange={set('description')} className="w-full border rounded-lg px-3 py-2 text-sm resize-none" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Due Date</label>
          <input type="datetime-local" value={form.due_date} onChange={set('due_date')} className="w-full border rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Priority</label>
          <select value={form.priority} onChange={set('priority')} className="w-full border rounded-lg px-3 py-2 text-sm">
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>
      <div className="flex gap-2 pt-2">
        <Button type="submit">Add Task</Button>
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

export default function Tasks() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState(FILTERS[0]);
  const [showNew, setShowNew] = useState(false);

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks', filter.params],
    queryFn: () => getTasks(filter.params),
  });

  const createMut = useMutation({
    mutationFn: createTask,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks'] }); setShowNew(false); }
  });

  const completeMut = useMutation({
    mutationFn: completeTask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] })
  });

  const deleteMut = useMutation({
    mutationFn: deleteTask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] })
  });

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Tasks</h1>
        <Button onClick={() => setShowNew(true)}>+ New Task</Button>
      </div>

      <div className="flex gap-2 mb-6">
        {FILTERS.map(f => (
          <button
            key={f.label}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter.label === f.label ? 'bg-indigo-600 text-white' : 'bg-white border text-gray-600 hover:bg-gray-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-gray-400">Loading…</p>}

      <div className="space-y-2">
        {tasks.length === 0 && !isLoading && (
          <p className="text-center py-12 text-gray-400">No tasks here.</p>
        )}
        {tasks.map(task => {
          const isOverdue = task.due_date && !task.completed && new Date(task.due_date) < new Date();
          return (
            <div key={task.id} className={`flex items-start gap-3 bg-white rounded-xl border p-4 ${task.completed ? 'opacity-60' : ''}`}>
              <button
                onClick={() => completeMut.mutate(task.id)}
                className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                  task.completed ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300 hover:border-indigo-500'
                }`}
              >
                {task.completed && '✓'}
              </button>
              <div className="flex-1 min-w-0">
                <p className={`font-medium text-sm ${task.completed ? 'line-through text-gray-400' : ''}`}>{task.title}</p>
                {task.description && <p className="text-xs text-gray-500 mt-0.5">{task.description}</p>}
                <div className="flex items-center gap-2 mt-1">
                  {task.due_date && (
                    <span className={`text-xs ${isOverdue ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
                      {isOverdue ? '⚠ ' : ''}{new Date(task.due_date).toLocaleDateString()}
                    </span>
                  )}
                  <Badge label={task.priority} />
                  {task.first_name && <span className="text-xs text-indigo-600">{task.first_name} {task.last_name}</span>}
                  {task.deal_title && <span className="text-xs text-purple-600">{task.deal_title}</span>}
                </div>
              </div>
              <button
                onClick={() => deleteMut.mutate(task.id)}
                className="text-gray-200 hover:text-red-400 transition-colors"
              >✕</button>
            </div>
          );
        })}
      </div>

      {showNew && (
        <Modal title="New Task" onClose={() => setShowNew(false)}>
          <TaskForm onSave={data => createMut.mutate(data)} onCancel={() => setShowNew(false)} />
        </Modal>
      )}
    </div>
  );
}
