// Run with node scripts/check_accounts.js. All accounts and responses are local fixtures.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../sync.js'), 'utf8');
const reply = (body, status = 200) => ({ok: status < 400, status, json: async () => body});
const auth = uid => ({localId: uid, email: uid + '@example.org', idToken: 'id', refreshToken: 'refresh', expiresIn: 3600});

function browser(initial = {}, intercept = () => null) {
  const store = {path_ch01_v1: '[1]', mbbs_exam_sync_v1: 'alice', ...initial};
  Object.defineProperties(store, {
    getItem: {value: k => store[k] ?? null},
    setItem: {value: (k, v) => { store[k] = v; }},
    removeItem: {value: k => { delete store[k]; }}
  });
  const window = {}, requests = [];
  const fetch = async (url, options) => {
    const intercepted = intercept(url);
    if (intercepted) return intercepted;
    if (url.includes('identitytoolkit.googleapis.com')) {
      const body = JSON.parse(options.body);
      return reply(auth(body.email?.split('@')[0] || 'alice'));
    }
    assert(url.includes('/documents/progress/alice'));
    requests.push(options);
    if (options.method === 'PATCH') return reply({});
    return reply({error: {status: 'NOT_FOUND'}}, 404);
  };
  vm.runInNewContext(source, {
    window, localStorage: store, Event, URLSearchParams, fetch, navigator: {},
    document: {currentScript: {dataset: {role: 'hub'}}, addEventListener() {}},
    addEventListener() {}, dispatchEvent() {}
  });
  const api = window.hubSync;
  return {api, store, requests};
}

(async () => {
  const {api, store, requests} = browser();
  api.start(['path', 'mbbs']);
  const email = 'alice@example.org';
  assert.equal((await api.signUp(email, 'stub')).confirmEmail, email);
  assert.equal(api.user(), null);
  assert.equal(api.exams(), null);
  api.cancelLink();
  await assert.rejects(api.link(), {code: 'SIGNED_OUT'});
  assert.equal((await api.signInGoogle('stub')).confirmEmail, email);
  assert.equal(store.hubsync_session, undefined);
  assert.equal(requests.length, 0);
  await api.link();
  assert.equal(api.exams().uid, 'alice');
  const sent = JSON.parse(JSON.parse(requests[1].body).fields.state.stringValue);
  assert.deepEqual(sent, {path_ch01_v1: '[1]'});
  assert(api.at > 0);
  api.signOut();
  assert.equal(api.at, 0);
  assert.equal(api.user(), null);
  assert.equal(store.path_ch01_v1, '[1]');
  assert.equal(store.hubsync_owner, 'alice');
  await assert.rejects(api.signIn('bob@example.org', 'stub'), {code: 'OTHER_OWNER'});
  await assert.rejects(api.signUp('bob@example.org', 'stub'), {code: 'OTHER_OWNER'});
  assert.equal(requests.length, 2);
  assert.equal(api.user(), null);
  await api.signIn(email, 'stub');
  assert.equal(api.user(), email);

  const legacy = {hubsync_session: JSON.stringify({uid: 'alice', email, id: 'id', refresh: 'refresh', until: 0})};
  let finish;
  const old = browser(legacy, url => url.includes('securetoken.') && new Promise(resolve => { finish = resolve; }));
  const refresh = old.api.run();
  old.api.signOut();
  finish(reply({id_token: 'expired-session', refresh_token: 'late', expires_in: 3600}));
  await assert.rejects(refresh, {code: 'SIGNED_OUT'});
  assert.equal(old.api.user(), null);
  assert.equal(old.store.hubsync_owner, 'alice');
  assert.equal(old.requests.length, 0);

  const slow = browser({}, url => url.includes('/documents/') && new Promise(resolve => { finish = resolve; }));
  await slow.api.signIn(email, 'stub');
  const transfer = slow.api.link();
  await new Promise(resolve => setImmediate(resolve));
  slow.api.signOut();
  finish(reply({}, 404));
  await assert.rejects(transfer, {code: 'SIGNED_OUT'});
  assert.equal(slow.store.hubsync_base, undefined);
  assert.equal(slow.requests.length, 0);
  console.log('Account checks passed. Consent, ownership, exam opt-in, sign-out and delayed responses.');
})().catch(error => { console.error(error); process.exitCode = 1; });
