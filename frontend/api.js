// frontend/src/utils/api.js
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

function getToken() { return localStorage.getItem('bm_token'); }

async function req(method, path, body, isFormData = false) {
  const headers = {};
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!isFormData) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: isFormData ? body : (body ? JSON.stringify(body) : undefined),
  });

  if (res.status === 401) {
    localStorage.removeItem('bm_token');
    localStorage.removeItem('bm_user');
    window.location.href = '/';
    return;
  }

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  // Auth
  login: (email, password) => req('POST', '/auth/login', { email, password }),
  changePassword: (currentPassword, newPassword) => req('PUT', '/auth/change-password', { currentPassword, newPassword }),

  // Dashboard
  ownerDashboard: () => req('GET', '/dashboard/owner'),

  // Tasks
  todayTasks: () => req('GET', '/tasks/today'),
  calendarTasks: (year, month) => req('GET', `/tasks/calendar?year=${year}&month=${month}`),
  completeTask: (logId, formData) => req('PUT', `/tasks/${logId}/complete`, formData, true),
  ownerTasks: (params) => req('GET', `/tasks/owner/all?${new URLSearchParams(params)}`),

  // Task templates & schedule
  getTemplates: () => req('GET', '/task-templates'),
  createTemplate: (data) => req('POST', '/task-templates', data),
  updateTemplate: (id, data) => req('PUT', `/task-templates/${id}`, data),
  deleteTemplate: (id) => req('DELETE', `/task-templates/${id}`),
  getSchedule: () => req('GET', '/task-schedule'),
  createSchedule: (data) => req('POST', '/task-schedule', data),
  deleteSchedule: (id) => req('DELETE', `/task-schedule/${id}`),

  // Leaves
  getLeaves: (month) => req('GET', `/leaves${month ? '?month=' + month : ''}`),
  markLeave: (data) => req('POST', '/leaves', data),
  unmarkLeave: (date) => req('DELETE', `/leaves/${date}`),

  // Meter readings
  getMeterReadings: (month) => req('GET', `/meter-readings${month ? '?month=' + month : ''}`),
  uploadMeterReading: (formData) => req('POST', '/meter-readings', formData, true),

  // Expenses
  getExpenses: (params) => req('GET', `/expenses?${new URLSearchParams(params)}`),
  addExpense: (formData) => req('POST', '/expenses', formData, true),
  deleteExpense: (id) => req('DELETE', `/expenses/${id}`),

  // Bills
  getBills: () => req('GET', '/bills'),
  addBill: (data) => req('POST', '/bills', data),
  updateBill: (id, data) => req('PUT', `/bills/${id}`, data),
  payBill: (id, formData) => req('POST', `/bills/${id}/pay`, formData, true),

  // Inventory
  getInventory: (category) => req('GET', `/inventory${category ? '?category=' + category : ''}`),
  addInventoryItem: (formData) => req('POST', '/inventory', formData, true),
  updateInventoryItem: (id, formData) => req('PUT', `/inventory/${id}`, formData, true),
  addService: (id, formData) => req('POST', `/inventory/${id}/service`, formData, true),
  getItemHistory: (id) => req('GET', `/inventory/${id}/history`),

  // Gas
  getGas: () => req('GET', '/gas'),
  refillCylinder: (formData) => req('POST', '/gas/refill', formData, true),
  markCylinderEmpty: (data) => req('POST', '/gas/empty', data),

  // Register
  getRegister: (month) => req('GET', `/register${month ? '?month=' + month : ''}`),
  addRegisterEntry: (formData) => req('POST', '/register', formData, true),

  // Shopping requests
  getShopping: () => req('GET', '/shopping'),
  addShoppingRequest: (formData) => req('POST', '/shopping', formData, true),
  updateShoppingStatus: (id, data) => req('PUT', `/shopping/${id}/status`, data),

  // Discarded items
  getDiscarded: () => req('GET', '/discarded'),
  addDiscarded: (formData) => req('POST', '/discarded', formData, true),

  // Mailing list
  getMailingList: () => req('GET', '/mailing-list'),
  addToMailingList: (data) => req('POST', '/mailing-list', data),
  updateMailingEntry: (id, data) => req('PUT', `/mailing-list/${id}`, data),
  removeFromMailingList: (id) => req('DELETE', `/mailing-list/${id}`),

  // Config
  getConfig: () => req('GET', '/config'),
  updateConfig: (key, value) => req('PUT', `/config/${key}`, { value }),

  // Notifications
  getNotifications: () => req('GET', '/notifications'),
  markRead: (id) => req('PUT', `/notifications/${id}/read`),
  markAllRead: () => req('PUT', '/notifications/read-all'),

  // Caretaker stats
  getCaretakerStats: () => req('GET', '/caretaker/stats'),
};
