// All server calls go through the Fetch API; base URL comes from an environment variable.
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
let refreshInFlight;

const clearTokens = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
};

async function send(path, { method = 'GET', body } = {}, token = localStorage.getItem('token')) {
  try {
    return await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server. Check your connection.');
  }
}

async function refreshAccessToken() {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) return null;

      const res = await send('/auth/refresh', { method: 'POST', body: { refreshToken } }, null);
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        clearTokens();
        return null;
      }
      if (!res.ok) throw new Error(data.message || 'Could not refresh your session');
      localStorage.setItem('token', data.token);
      localStorage.setItem('refreshToken', data.refreshToken);
      return data.token;
    })().finally(() => { refreshInFlight = null; });
  }
  return refreshInFlight;
}

export async function api(path, { method = 'GET', body } = {}) {
  let res = await send(path, { method, body });
  const noRefresh = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'].includes(path);
  if (res.status === 401 && !noRefresh && localStorage.getItem('refreshToken')) {
    const token = await refreshAccessToken();
    if (token) res = await send(path, { method, body }, token);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.message || 'Request failed');
    error.status = res.status;
    throw error;
  }
  return data;
}
export const money = n => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
