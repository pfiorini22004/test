import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getDeals, getTasks, getContacts } from '../api';
import Badge from '../components/shared/Badge';

function StatCard({ label, value, sub }) {
  return (
    <div className="bg-white rounded-xl border p-6">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-3xl font-bold mt-1">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

export default function Dashboard() {
  const { data: deals = [] } = useQuery({ queryKey: ['deals'], queryFn: () => getDeals() });
  const { data: tasks = [] } = useQuery({ queryKey: ['tasks', { overdue: true }], queryFn: () => getTasks({ overdue: true }) });
  const { data: contacts = [] } = useQuery({ queryKey: ['contacts'], queryFn: () => getContacts() });

  const openDeals = deals.filter(d => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost');
  const totalValue = openDeals.reduce((s, d) => s + (d.value || 0), 0);
  const recentDeals = [...deals].sort((a, b) => b.id - a.id).slice(0, 5);

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
      <div className="grid grid-cols-4 gap-4 mb-8">
        <StatCard label="Open Deals" value={openDeals.length} sub={`$${totalValue.toLocaleString()} pipeline`} />
        <StatCard label="Total Contacts" value={contacts.length} />
        <StatCard label="Overdue Tasks" value={tasks.length} sub="needs attention" />
        <StatCard label="Won Deals" value={deals.filter(d => d.stage === 'Closed Won').length} />
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border p-6">
          <h2 className="font-semibold mb-4">Recent Deals</h2>
          {recentDeals.length === 0 && <p className="text-gray-400 text-sm">No deals yet</p>}
          <div className="space-y-3">
            {recentDeals.map(deal => (
              <div key={deal.id} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium">{deal.title}</p>
                  <p className="text-gray-400">{deal.first_name} {deal.last_name}</p>
                </div>
                <div className="flex items-center gap-3">
                  {deal.value && <span className="text-gray-600">${deal.value.toLocaleString()}</span>}
                  <Badge label={deal.stage} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border p-6">
          <h2 className="font-semibold mb-4">Overdue Tasks</h2>
          {tasks.length === 0 && <p className="text-gray-400 text-sm">No overdue tasks</p>}
          <div className="space-y-3">
            {tasks.map(task => (
              <div key={task.id} className="flex items-start gap-3 text-sm">
                <span className="text-red-500 mt-0.5">⚠</span>
                <div>
                  <p className="font-medium">{task.title}</p>
                  <p className="text-gray-400">{task.due_date ? new Date(task.due_date).toLocaleDateString() : ''}</p>
                </div>
              </div>
            ))}
          </div>
          {tasks.length > 0 && (
            <Link to="/tasks" className="text-indigo-600 text-sm mt-3 block hover:underline">View all tasks →</Link>
          )}
        </div>
      </div>
    </div>
  );
}
