/* Cross-device sync, over the Firebase REST API (Google or email sign-in, one Firestore
   document per account). Off until CONFIG is filled in. A Firebase web key is not a secret:
   firestore.rules is what keeps each account to its own document.

   The root hub reads and writes this device's progress. A chapter page only uploads, because
   it holds its progress in memory and would save over anything written under it. */
(() => {
  'use strict';
  // Firebase web keys are browser-visible, but this key has been exposed and must be
  // revoked and replaced from the Firebase/Google Cloud console. Leaving it empty also
  // keeps cross-device sync from running with a key that has not been rotated/restricted.
  const CONFIG = { apiKey: 'AIzaSyD0MC3vbhwR-o6a-U63pZRUZub9BbW6QiY', projectId: 'mbbs-press', google: '603404741370-rs67qfm6ol1l32280jc5n0rnl0727tjt.apps.googleusercontent.com' };
  const AUTH = 'https://identitytoolkit.googleapis.com/v1/accounts';
  const TOKEN = 'https://securetoken.googleapis.com/v1/token';
  const STORE = 'https://firestore.googleapis.com/v1';
  // Names starting with "hubsync" are left out of backups and of sync itself.
  const SESSION = 'hubsync_session', BASE = 'hubsync_base', KEYS = 'hubsync_prefixes';
  // These chapters wipe progress that arrives without their edition marker, or with an older one.
  const EDITIONS = [['nsaid_', 'nsaid_build_version'], ['diabetes_', 'diabetes_ch08_build']];
  const OPEN = 'mbbs-chapter';

  const on = Boolean(CONFIG.apiKey && CONFIG.projectId);
  const isHub = document.currentScript?.dataset.role === 'hub';

  const read = (key) => { try { return localStorage.getItem(key); } catch (e) { return null; } };
  const json = (key) => { try { return JSON.parse(read(key)); } catch (e) { return null; } };
  const write = (key, value) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); return true; } catch (e) { return false; } };
  const tell = (name) => dispatchEvent(new Event(`hubsync:${name}`));
  const fail = (code) => Object.assign(new Error(code), { code });

  // ── What is synced ──────────────────────────────────────────────────
  const synced = (key, prefixes) => /^[\w-]{1,80}$/.test(key) && !/_theme$/.test(key) && prefixes.includes(key.split('_')[0]);
  function snapshot() {
    const prefixes = json(KEYS) || [], data = {};
    try {
      Object.keys(localStorage).filter((key) => synced(key, prefixes)).forEach((key) => { data[key] = read(key); });
    } catch (e) { /* storage is off: nothing to send */ }
    return data;
  }

  // ── Merging three copies: what both last agreed on, this device, the account ──
  const isMap = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
  const canon = (v) => (Array.isArray(v) ? `[${v.map(canon)}]` : isMap(v) ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`)}}` : String(JSON.stringify(v)));
  const same = (a, b) => canon(a) === canon(b);
  const open = (raw) => { if (typeof raw === 'string' && /^[[{]/.test(raw)) { try { return JSON.parse(raw); } catch (e) { /* plain text */ } } return raw; };
  const blank = (v) => v === undefined || v === null || v === '' || v === '0' || v === 'false' || ((Array.isArray(v) || isMap(v)) && !Object.keys(v).length);
  const idOf = (x) => (isMap(x) && x.id !== undefined ? `id:${x.id}` : canon(x));
  const isSet = (v) => Array.isArray(v) && new Set(v.map(idOf)).size === v.length;

  function merge(base, mine, theirs) {
    if (same(mine, theirs) || same(theirs, base)) return mine;
    if (same(mine, base)) return theirs;
    // Lists of ticks: everything either side added, less whatever either side removed.
    if (isSet(mine) && isSet(theirs)) {
      const was = new Set((Array.isArray(base) ? base : []).map(idOf)), a = new Set(mine.map(idOf)), b = new Set(theirs.map(idOf));
      return [...mine, ...theirs.filter((x) => !a.has(idOf(x)))].filter((x) => !was.has(idOf(x)) || (a.has(idOf(x)) && b.has(idOf(x))));
    }
    if (isMap(mine) && isMap(theirs)) {
      const out = {}, from = isMap(base) ? base : {};
      new Set([...Object.keys(mine), ...Object.keys(theirs)]).forEach((k) => {
        if (k === '__proto__') return;
        const v = merge(from[k], mine[k], theirs[k]);
        if (v !== undefined) out[k] = v;
      });
      return out;
    }
    return blank(mine) && !blank(theirs) ? theirs : mine;
  }

  function combine(base, mine, theirs) {
    const prefixes = json(KEYS) || [], out = {};
    new Set([...Object.keys(mine), ...Object.keys(theirs)]).forEach((key) => {
      if (!synced(key, prefixes)) return;
      let raw;
      const edition = EDITIONS.find(([prefix]) => key.startsWith(prefix));
      const ours = edition ? Number(mine[edition[1]]) || 0 : 0, other = edition ? Number(theirs[edition[1]]) || 0 : 0;
      if (ours !== other) raw = ours > other ? mine[key] : theirs[key];
      else {
        const a = open(mine[key]), b = open(theirs[key]), v = merge(open(base[key]), a, b);
        raw = v === undefined ? undefined : same(v, a) ? mine[key] : same(v, b) ? theirs[key] : typeof v === 'string' ? v : JSON.stringify(v);
      }
      if (typeof raw === 'string') out[key] = raw;
    });
    return out;
  }

  // ── Account ─────────────────────────────────────────────────────────
  async function call(url, options) {
    let response;
    try { response = await fetch(url, options); } catch (e) { throw fail('OFFLINE'); }
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = body.error || {};
      // Auth puts its code in "message", Firestore in "status".
      throw Object.assign(fail(error.status || String(error.message || response.status).split(' ')[0]), { http: response.status });
    }
    return body;
  }
  const post = (url, body) => call(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

  async function enter(how, proof) {
    const r = await post(`${AUTH}:${how}?key=${CONFIG.apiKey}`, { ...proof, returnSecureToken: true });
    if (!r.idToken) throw fail('EMAIL_EXISTS');
    write(BASE, null);
    if (!write(SESSION, JSON.stringify({ uid: r.localId, email: r.email, name: r.displayName || '', photo: r.photoUrl || '', provider: how === 'signInWithIdp' ? 'google' : 'password', id: r.idToken, refresh: r.refreshToken, until: Date.now() + (r.expiresIn - 60) * 1000 }))) throw fail('STORAGE');
    await run();
  }
  function signOut() { write(SESSION, null); write(BASE, null); tell('status'); }

  async function token() {
    const s = json(SESSION);
    if (!s) throw fail('SIGNED_OUT');
    if (Date.now() < s.until) return s.id;
    try {
      const r = await call(`${TOKEN}?key=${CONFIG.apiKey}`, { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: s.refresh }) });
      write(SESSION, JSON.stringify({ ...s, id: r.id_token, refresh: r.refresh_token, until: Date.now() + (r.expires_in - 60) * 1000 }));
      return r.id_token;
    } catch (error) {
      // A changed password or a removed account ends the sign-in.
      if (['TOKEN_EXPIRED', 'USER_DISABLED', 'USER_NOT_FOUND', 'INVALID_REFRESH_TOKEN', 'INVALID_ARGUMENT'].includes(error.code)) signOut();
      throw error;
    }
  }

  // ── The account's copy ──────────────────────────────────────────────
  const where = (uid) => `${STORE}/projects/${CONFIG.projectId}/databases/(default)/documents/progress/${uid}`;
  async function pull(uid, auth) {
    try {
      const doc = await call(where(uid), { headers: auth, cache: 'no-store' });
      return { at: doc.updateTime, state: JSON.parse(doc.fields.state.stringValue) };
    } catch (error) {
      if (error.http === 404) return { at: null, state: {} };
      throw error;
    }
  }
  // False if another device wrote first, so the merge has to be done again.
  async function push(uid, auth, at, state) {
    const only = at ? `currentDocument.updateTime=${encodeURIComponent(at)}` : 'currentDocument.exists=false';
    try {
      await call(`${where(uid)}?${only}`, {
        method: 'PATCH', headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: { state: { stringValue: JSON.stringify(state) } } })
      });
      return true;
    } catch (error) {
      if (['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'ABORTED', 'NOT_FOUND'].includes(error.code)) return false;
      throw error;
    }
  }

  const chapterOpen = async () => Boolean(navigator.locks) && (await navigator.locks.query()).held.some((lock) => lock.name === OPEN);

  async function once() {
    const uid = json(SESSION)?.uid;
    if (!uid) return;
    const auth = { Authorization: `Bearer ${await token()}` };
    for (let attempt = 0; attempt < 4; attempt++) {
      const remote = await pull(uid, auth);
      const mine = snapshot(), last = json(BASE);
      // With nothing agreed before, or nothing in the account, nothing can count as removed.
      const base = remote.at && last?.uid === uid ? last.state : {};
      const merged = combine(base, mine, remote.state);
      if (!same(merged, remote.state) && !(await push(uid, auth, remote.at, merged))) continue;
      if (json(SESSION)?.uid !== uid) return;
      if (isHub && !(await chapterOpen())) {
        // Keep anything that changed here while the upload was running.
        const now = snapshot(), next = combine(mine, now, merged);
        let changed = false;
        new Set([...Object.keys(now), ...Object.keys(next)]).forEach((key) => {
          if (now[key] === next[key]) return;
          changed = true;
          write(key, next[key] === undefined ? null : next[key]);
        });
        write(BASE, JSON.stringify({ uid, state: merged }));
        if (changed) tell('changed');
      } else write(BASE, JSON.stringify({ uid, state: mine }));
      api.at = Date.now();
      return;
    }
    throw fail('BUSY');
  }

  let running = null, again = false;
  function run() {
    if (!on || !json(SESSION)) return Promise.resolve();
    if (running) { again = true; return running; }
    running = (async () => {
      try { do { again = false; await once(); } while (again); api.error = null; }
      catch (error) { api.error = error.code || 'UNKNOWN'; throw error; }
      finally { running = null; tell('status'); }
    })();
    return running;
  }
  const quietly = () => { run().catch(() => { /* shown in the sync panel; tried again later */ }); };

  const api = window.hubSync = {
    on, at: 0, error: null, run,
    user: () => json(SESSION)?.email || null,
    profile() {
      const s = json(SESSION);
      if (!s) return null;
      const email = typeof s.email === 'string' ? s.email : '';
      let provider = s.provider || '';
      if (!provider && typeof s.id === 'string') {
        try {
          const encoded = s.id.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
          const payload = JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, '=')));
          if (payload.firebase?.sign_in_provider === 'google.com') provider = 'google';
        } catch (e) {}
      }
      return {
        name: typeof s.name === 'string' && s.name ? s.name : email.split('@')[0] || email,
        email,
        photo: typeof s.photo === 'string' ? s.photo : '',
        provider
      };
    },
    google: CONFIG.google,
    signIn: (email, password) => enter('signInWithPassword', { email, password }),
    signUp: (email, password) => enter('signUp', { email, password }),
    // Takes the ID token from Google's button, or from the account picker in the Android app.
    signInGoogle: (token) => enter('signInWithIdp', { postBody: `id_token=${encodeURIComponent(token)}&providerId=google.com`, requestUri: 'http://localhost' }),
    reset: (email) => post(`${AUTH}:sendOobCode?key=${CONFIG.apiKey}`, { requestType: 'PASSWORD_RESET', email }),
    signOut,
    // The hub knows which chapters exist, and records their key prefixes for chapter pages.
    start(prefixes) {
      write(KEYS, JSON.stringify(prefixes));
      if (!on) return;
      quietly();
      addEventListener('pageshow', (e) => { if (e.persisted) quietly(); });
      addEventListener('online', quietly);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') quietly(); });
    }
  };

  if (!on || isHub) return;

  // ── On a chapter page ───────────────────────────────────────────────
  let release = () => {};
  const hold = () => navigator.locks?.request(OPEN, { mode: 'shared' }, () => new Promise((done) => { release = done; }));
  hold();
  addEventListener('pagehide', () => release());
  // A page restored from memory holds old progress, so load it afresh.
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });

  let seen = canon(snapshot());
  const upload = () => {
    const now = canon(snapshot());
    if (now === seen) return;
    seen = now;
    run().catch(() => { seen = ''; });
  };
  quietly();
  setInterval(upload, 15000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') upload(); });
  addEventListener('online', quietly);
})();
