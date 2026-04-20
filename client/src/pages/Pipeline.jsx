import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { getDeals, reorderDeals, createDeal } from '../api';
import Button from '../components/shared/Button';
import Modal from '../components/shared/Modal';
import DealModal from '../components/pipeline/DealModal';
import Badge from '../components/shared/Badge';

const STAGES = ['Prospect', 'Qualified', 'Proposal', 'Closed Won', 'Closed Lost'];

function NewDealForm({ onSave, onCancel }) {
  const [form, setForm] = useState({ title: '', stage: 'Prospect', value: '', close_date: '', description: '' });
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  return (
    <form onSubmit={e => { e.preventDefault(); onSave(form); }} className="space-y-3">
      <div>
        <label className="text-xs font-medium text-gray-600">Title *</label>
        <input required value={form.title} onChange={set('title')} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-gray-600">Stage</label>
          <select value={form.stage} onChange={set('stage')} className="w-full border rounded-lg px-3 py-2 text-sm mt-1">
            {STAGES.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-gray-600">Value ($)</label>
          <input type="number" value={form.value} onChange={set('value')} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
        </div>
      </div>
      <div>
        <label className="text-xs font-medium text-gray-600">Close Date</label>
        <input type="date" value={form.close_date} onChange={set('close_date')} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
      </div>
      <div className="flex gap-2 pt-1">
        <Button type="submit">Create Deal</Button>
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

export default function Pipeline() {
  const qc = useQueryClient();
  const [showNew, setShowNew] = useState(false);
  const [activeDeal, setActiveDeal] = useState(null);

  const { data: deals = [] } = useQuery({ queryKey: ['deals'], queryFn: () => getDeals() });

  const reorderMut = useMutation({
    mutationFn: reorderDeals,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deals'] })
  });

  const createMut = useMutation({
    mutationFn: createDeal,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['deals'] }); setShowNew(false); }
  });

  const byStage = STAGES.reduce((acc, s) => {
    acc[s] = deals.filter(d => d.stage === s).sort((a, b) => a.position - b.position);
    return acc;
  }, {});

  const onDragEnd = ({ source, destination, draggableId }) => {
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const dealId = parseInt(draggableId);
    const newStage = destination.droppableId;
    const newList = [...byStage[newStage]].filter(d => d.id !== dealId);
    newList.splice(destination.index, 0, deals.find(d => d.id === dealId));

    // Optimistic update
    qc.setQueryData(['deals'], old => {
      if (!old) return old;
      return old.map(d => d.id === dealId ? { ...d, stage: newStage, position: destination.index } : d);
    });

    const items = newList.map((d, i) => ({ id: d.id, stage: newStage, position: i }));
    reorderMut.mutate(items);
  };

  const stageTotal = (stage) => byStage[stage].reduce((s, d) => s + (d.value || 0), 0);

  return (
    <div className="p-6 h-full flex flex-col">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-bold">Pipeline</h1>
        <Button onClick={() => setShowNew(true)}>+ New Deal</Button>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-4 overflow-x-auto flex-1 pb-4">
          {STAGES.map(stage => (
            <div key={stage} className="flex-shrink-0 w-64 flex flex-col">
              <div className="mb-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-sm">{stage}</h2>
                  <span className="text-xs text-gray-400">{byStage[stage].length}</span>
                </div>
                {stageTotal(stage) > 0 && (
                  <p className="text-xs text-gray-400">${stageTotal(stage).toLocaleString()}</p>
                )}
              </div>
              <Droppable droppableId={stage}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`flex-1 rounded-xl p-2 space-y-2 min-h-32 transition-colors ${snapshot.isDraggingOver ? 'bg-indigo-50 border-2 border-dashed border-indigo-200' : 'bg-gray-100'}`}
                  >
                    {byStage[stage].map((deal, index) => (
                      <Draggable key={deal.id} draggableId={String(deal.id)} index={index}>
                        {(prov, snap) => (
                          <div
                            ref={prov.innerRef}
                            {...prov.draggableProps}
                            {...prov.dragHandleProps}
                            onClick={() => setActiveDeal(deal.id)}
                            className={`bg-white rounded-lg p-3 shadow-sm cursor-pointer hover:shadow transition-shadow ${snap.isDragging ? 'shadow-lg rotate-1' : ''}`}
                          >
                            <p className="font-medium text-sm leading-snug">{deal.title}</p>
                            {deal.value && <p className="text-xs text-green-600 font-medium mt-1">${Number(deal.value).toLocaleString()}</p>}
                            {(deal.first_name || deal.company_name) && (
                              <p className="text-xs text-gray-400 mt-1">{deal.first_name} {deal.last_name} {deal.company_name ? `· ${deal.company_name}` : ''}</p>
                            )}
                            {deal.close_date && (
                              <p className="text-xs text-gray-400 mt-1">Closes {new Date(deal.close_date).toLocaleDateString()}</p>
                            )}
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          ))}
        </div>
      </DragDropContext>

      {showNew && (
        <Modal title="New Deal" onClose={() => setShowNew(false)}>
          <NewDealForm onSave={data => createMut.mutate(data)} onCancel={() => setShowNew(false)} />
        </Modal>
      )}

      {activeDeal && (
        <DealModal dealId={activeDeal} onClose={() => { setActiveDeal(null); qc.invalidateQueries({ queryKey: ['deals'] }); }} />
      )}
    </div>
  );
}
