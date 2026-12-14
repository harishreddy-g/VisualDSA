export const API_BASE = import.meta.env?.VITE_API_URL || '/api';

export function updateSession(session) {
  if (session) {
    localStorage.setItem('user', JSON.stringify(session.user));
    localStorage.setItem('token', session.token);
  } else {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
  globalThis.window?.dispatchEvent(new Event('visualdsa-session'));
}

export const apiFetch = async (path, options = {}) => {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && token && token === localStorage.getItem('token')) {
      updateSession(null);
    }
    const error = new Error(response.status === 401 ? 'Your session expired. Please sign in again.' : data.message || 'Request failed');
    error.status = response.status;
    throw error;
  }

  return data;
};
