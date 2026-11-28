async function request(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Error de conexión con el servidor');
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  authStatus: () => request('/api/auth/status'),
  login: (password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  getProfiles: () => request('/api/profiles'),
  updateProfile: (id, payload) =>
    request(`/api/profiles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getProgress: (profileId) => request(`/api/profiles/${profileId}/progress`),
  saveProgress: (profileId, payload) =>
    request(`/api/profiles/${profileId}/progress`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
