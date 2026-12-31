/* Browser side of the login system.
   - The short-lived access token is kept in memory only (never localStorage), so a script injected into the
     page can't read a long-lived credential.
   - The long-lived refresh token lives in an HttpOnly cookie that JavaScript cannot see.
   - localStorage only holds a harmless "you were logged in" hint, so logged-out visitors skip a pointless request. */
const Auth = (() => {
  const HINT = 'epaper_session';
  let token = null, user = null, refreshing = null;

  async function call(url, { method = 'GET', body, headers = {} } = {}) {
    try {
      const res = await fetch(url, {
        method, credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      let data = {};
      try { data = await res.json(); } catch (e) { /* empty body */ }
      return { ok: res.ok, status: res.status, data };
    } catch (e) {
      return { ok: false, status: 0, data: { error: 'network', message: 'সার্ভারে সংযোগ করা যায়নি।' } };
    }
  }

  function adopt(data) {
    token = data.access_token;
    user = data.user;
    localStorage.setItem(HINT, '1');
  }

  function forget() {
    token = null; user = null;
    localStorage.removeItem(HINT);
  }

  function refresh() {
    if (refreshing) return refreshing;
    refreshing = (async () => {
      for (let i = 0; i < 3; i++) {
        const r = await call('/api/auth/refresh', { method: 'POST' });
        if (r.ok) { adopt(r.data); return true; }
        if (r.status === 409) { await new Promise(s => setTimeout(s, 400)); continue; }  // another tab refreshed first
        if (r.status === 0) return false;       // offline: keep the hint, try again later
        break;
      }
      forget();
      return false;
    })().finally(() => { refreshing = null; });
    return refreshing;
  }

  return {
    call,
    refresh,
    /** Returns the logged-in user, or null. Safe to call on every page. */
    async init() {
      if (user) return user;
      if (!localStorage.getItem(HINT)) return null;
      return (await refresh()) ? user : null;
    },
    user: () => user,
    async login(identifier, password) {
      const r = await call('/api/auth/login', { method: 'POST', body: { identifier, password } });
      if (r.ok) adopt(r.data);
      return r;
    },
    async logout() {
      await call('/api/auth/logout', { method: 'POST' });
      forget();
    },
    async logoutEverywhere() {
      const r = await this.fetch('/api/auth/logout-all', { method: 'POST' });
      forget();
      return r;
    },
    /** fetch() with the access token attached; refreshes it once if it has expired. Returns null if not logged in. */
    async fetch(url, opts = {}) {
      if (!token && !(await refresh())) return null;
      const send = () => fetch(url, { credentials: 'same-origin', ...opts,
        headers: { ...(opts.headers || {}), Authorization: 'Bearer ' + token } });
      let res = await send();
      if (res.status === 401) {
        if (!(await refresh())) return null;
        res = await send();
      }
      return res;
    },
    adopt
  };
})();
