const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
    body: options.body && typeof options.body === 'object' && !(options.body instanceof FormData)
      ? JSON.stringify(options.body)
      : options.body,
  });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// Contacts
export const getContacts = (params = {}) => request('/contacts?' + new URLSearchParams(params));
export const getContact = (id) => request(`/contacts/${id}`);
export const createContact = (data) => request('/contacts', { method: 'POST', body: data });
export const updateContact = (id, data) => request(`/contacts/${id}`, { method: 'PATCH', body: data });
export const deleteContact = (id) => request(`/contacts/${id}`, { method: 'DELETE' });
export const addContactNote = (id, body) => request(`/contacts/${id}/notes`, { method: 'POST', body: { body } });

// Companies
export const getCompanies = () => request('/companies');
export const getCompany = (id) => request(`/companies/${id}`);
export const createCompany = (data) => request('/companies', { method: 'POST', body: data });
export const updateCompany = (id, data) => request(`/companies/${id}`, { method: 'PATCH', body: data });
export const deleteCompany = (id) => request(`/companies/${id}`, { method: 'DELETE' });

// Deals
export const getDeals = (params = {}) => request('/deals?' + new URLSearchParams(params));
export const getDeal = (id) => request(`/deals/${id}`);
export const createDeal = (data) => request('/deals', { method: 'POST', body: data });
export const updateDeal = (id, data) => request(`/deals/${id}`, { method: 'PATCH', body: data });
export const deleteDeal = (id) => request(`/deals/${id}`, { method: 'DELETE' });
export const reorderDeals = (items) => request('/deals/reorder', { method: 'PATCH', body: items });
export const addDealNote = (id, body) => request(`/deals/${id}/notes`, { method: 'POST', body: { body } });

// Tasks
export const getTasks = (params = {}) => request('/tasks?' + new URLSearchParams(params));
export const createTask = (data) => request('/tasks', { method: 'POST', body: data });
export const updateTask = (id, data) => request(`/tasks/${id}`, { method: 'PATCH', body: data });
export const completeTask = (id) => request(`/tasks/${id}/complete`, { method: 'PATCH' });
export const deleteTask = (id) => request(`/tasks/${id}`, { method: 'DELETE' });

// Notes
export const updateNote = (id, body) => request(`/notes/${id}`, { method: 'PATCH', body: { body } });
export const deleteNote = (id) => request(`/notes/${id}`, { method: 'DELETE' });

// CSV
export const uploadCSV = (file) => {
  const form = new FormData();
  form.append('file', file);
  return request('/csv/upload', { method: 'POST', body: form, headers: {} });
};
export const importCSV = (data) => request('/csv/import', { method: 'POST', body: data });

// AI
export const aiMapColumns = (data) => request('/ai/map-columns', { method: 'POST', body: data });
export const aiSummarizeNotes = (data) => request('/ai/summarize-notes', { method: 'POST', body: data });
