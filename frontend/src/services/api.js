import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor to attach the JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('timetable_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export const login = (credentials) => api.post('/auth/login', credentials);
export const signup = (userData) => api.post('/auth/signup', userData);
export const updateProfile = (data) => api.put('/auth/profile', data);
export const changePassword = (data) => api.put('/auth/password', data);

export const getConfig = () => {
  if (!localStorage.getItem('timetable_token')) {
    return Promise.resolve({ data: { department: '', sectionsPerYear: { 1: ['A', 'B'], 2: ['A', 'B'], 3: ['A', 'B'] }, subjects: { 1: [], 2: [], 3: [] }, teachers: [], classrooms: [], slots: ['9:00 - 10:00', '10:00 - 11:00', '11:00 - 12:00', '12:00 - 1:00', '2:00 - 3:00', '3:00 - 4:00'], days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], manualFixes: [], history: [] } });
  }
  return api.get('/config');
};

export const updateConfig = (config) => {
  if (!localStorage.getItem('timetable_token')) {
    return Promise.resolve({ data: { success: true } });
  }
  return api.post('/config', config);
};

export const generateTimetable = (config) => api.post('/generate', { config });
export const getHistory = () => api.get('/history');
export const getHistoryDetail = (id) => api.get(`/history/${id}`);

export default api;
