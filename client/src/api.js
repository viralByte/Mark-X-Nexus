const BASE = (import.meta.env.VITE_API_URL || '') + '/api';
export const token = {
  get: () => localStorage.getItem('nexus_token'),
  set: (t) => localStorage.setItem('nexus_token', t),
  clear: () => localStorage.removeItem('nexus_token'),
};

async function request(path, method = 'GET', body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token.get() ? { Authorization: `Bearer ${token.get()}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token.get()) { token.clear(); window.dispatchEvent(new Event('nexus-logout')); }
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, b = {}) => request(p, 'POST', b),
  patch: (p, b = {}) => request(p, 'PATCH', b),
  del: (p) => request(p, 'DELETE'),
};

export const fmTime = (m) => {
  const h = Math.floor(m / 60) % 24;
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
export const hourLabel = (h) => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`;