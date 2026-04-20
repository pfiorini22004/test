import React from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Contacts from './pages/Contacts';
import ContactDetail from './components/contacts/ContactDetail';
import Pipeline from './pages/Pipeline';
import Tasks from './pages/Tasks';

const NAV = [
  { to: '/', label: 'Dashboard', icon: '⊞' },
  { to: '/contacts', label: 'Contacts', icon: '👤' },
  { to: '/pipeline', label: 'Pipeline', icon: '⬡' },
  { to: '/tasks', label: 'Tasks', icon: '✓' },
];

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex h-screen overflow-hidden">
        <nav className="w-56 bg-gray-900 text-white flex flex-col py-6 flex-shrink-0">
          <div className="px-5 mb-8">
            <span className="text-xl font-bold tracking-tight">Sales CRM</span>
          </div>
          <div className="flex flex-col gap-1 px-3">
            {NAV.map(({ to, label, icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                  }`
                }
              >
                <span>{icon}</span>
                {label}
              </NavLink>
            ))}
          </div>
        </nav>
        <main className="flex-1 overflow-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/contacts" element={<Contacts />} />
            <Route path="/contacts/:id" element={<ContactDetail />} />
            <Route path="/pipeline" element={<Pipeline />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
