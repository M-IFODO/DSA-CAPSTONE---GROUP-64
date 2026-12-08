const STORAGE_KEY = 'event-ticketing-session';

function storage() {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function readSession() {
  const store = storage();
  if (!store) return null;
  try {
    const value = JSON.parse(store.getItem(STORAGE_KEY) ?? 'null');
    if (!value || typeof value.token !== 'string' || !value.user) return null;
    return {
      token: value.token,
      user: {
        id: value.user.id,
        name: value.user.name,
        email: value.user.email,
        role: value.user.role,
      },
    };
  } catch {
    return null;
  }
}

export function saveSession({ token, user }) {
  if (typeof token !== 'string' || !user || typeof user !== 'object') return;
  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
  const store = storage();
  try {
    store?.setItem(STORAGE_KEY, JSON.stringify({ token, user: safeUser }));
  } catch {
    // Storage may be disabled; the login response can still be used this page load.
  }
}

export function getToken() {
  return readSession()?.token ?? null;
}

export function getUser() {
  return readSession()?.user ?? null;
}

export function getRole() {
  return getUser()?.role ?? null;
}

export function isLoggedIn() {
  return Boolean(getToken());
}

export function clearSession() {
  try {
    storage()?.removeItem(STORAGE_KEY);
  } catch {
    // Ignore unavailable session storage.
  }
}

export function logout(redirectTo = '/') {
  clearSession();
  window.location.assign(redirectTo);
}
