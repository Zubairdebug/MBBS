/* Cross-device sync via private Google Drive or the original Firebase REST API (one Firestore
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
  // The chapters share one local notebook. Keep its owner even after sign-out.
  const OWNER = 'hubsync_owner';
  // These chapters wipe progress that arrives without their edition marker, or with an older one.
  const EDITIONS = [['nsaid_', 'nsaid_build_version'], ['diabetes_', 'diabetes_ch08_build']];
  const OPEN = 'mbbs-chapter';

  // Local-only readers leave uploads to the hub, including for signed-in accounts.
  const on = !document.currentScript?.hasAttribute?.('data-local-only') && Boolean(CONFIG.google || (CONFIG.apiKey && CONFIG.projectId));
  const isHub = document.currentScript?.dataset.role === 'hub';
  const scriptURL = document.currentScript?.src;
  const DRIVE_OWNER = 'hubsync_drive_owner', DRIVE_TOKEN = 'hubsync_drive_token';

  const read = (key) => { try { return localStorage.getItem(key); } catch (e) { return null; } };
  const json = (key) => { try { return JSON.parse(read(key)); } catch (e) { return null; } };
  const write = (key, value) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); return true; } catch (e) { return false; } };
  const tell = (name) => dispatchEvent(new Event(`hubsync:${name}`));
  const fail = (code) => Object.assign(new Error(code), { code });

  // ── What is synced ──────────────────────────────────────────────────
  const PLACES = 'mbbs_reading_places_v1';
  const NOTES = 'mbbs_annotations_v1';
  const CARD_REASONS = 'mbbs_card_reasons_v1';
  const cardKey = key => key === CARD_REASONS || key.endsWith('_shaky_cards') ||
    key === 'physio_ch01_shaky_viva' || /^ans_p[12]_known$/.test(key);
  const SRS = 'mbbs_anking_srs_v1';
  const MISTAKES = 'mbbs_anking_mistakes_v1';
  const DAILY = 'mbbs_anking_daily_v1';
  const DECKS = 'mbbs_anking_decks_v1';
  // pharma/respiratory_pharmacology.html shares its prefix with unpublished drafts.
  const respiratoryKeys = new Set([
    'resp_ch09b_v1', 'resp_ch09b_shaky_sbas', 'resp_ch09b_shaky_cards', 'resp_ch09b_shaky_viva',
    'resp_ch09b_mistakes', 'resp_ch09b_seen', 'resp_ch09b_forms'
  ]);
  // Share progress and rubric ticks only. Written drafts and running blocks stay on the page.
  const hemodynamicsKeys = new Set([
    'path_ch03_v1', 'path_ch03_shaky_sbas', 'path_ch03_shaky_cards', 'path_ch03_shaky_viva',
    'path_ch03_mistakes', 'path_ch03_seen', 'path_ch03_forms', 'path_ch03_prof'
  ]);
  const neoplasiaKeys = new Set([
    'path_ch05_v1', 'path_ch05_shaky_sbas', 'path_ch05_shaky_cards', 'path_ch05_shaky_viva',
    'path_ch05_mistakes', 'path_ch05_seen', 'path_ch05_forms', 'path_ch05_prof'
  ]);
  const immunopathologyKeys = new Set([
    'path_ch04_v1', 'path_ch04_shaky_sbas', 'path_ch04_shaky_cards', 'path_ch04_shaky_viva',
    'path_ch04_mistakes', 'path_ch04_seen', 'path_ch04_forms', 'path_ch04_prof'
  ]);
  const synced = (key, prefixes) => key === 'mbbs_exam_sync_v1' ? false :
    key.startsWith('path_ch03_') ? hemodynamicsKeys.has(key) :
    key.startsWith('path_ch05_') ? neoplasiaKeys.has(key) :
    key.startsWith('path_ch04_') ? immunopathologyKeys.has(key) :
    key.startsWith('resp_ch09b_') ? respiratoryKeys.has(key) : key === PLACES || key === NOTES || key === SRS || key === MISTAKES || key === DAILY || key === DECKS || (!key.startsWith('mbbs_anking_') &&
    /^[\w-]{1,80}$/.test(key) && !/_theme$/.test(key) && prefixes.includes(key.split('_')[0]));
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

  // A review is indivisible. due - ivl recovers its calendar day, including
  // when a newer Again has a much earlier due date than an old Easy.
  function mergeSchedule(...copies) {
    const out = {};
    for (const copy of copies) {
      const data = open(copy);
      if (!isMap(data)) continue;
      for (const [id, row] of Object.entries(data)) {
        if (!/^(0|[1-9]\d*)$/.test(id) || !Number.isSafeInteger(+id)) continue;
        // Long schedules travel as tuples to fit the single Firestore document.
        const { due, ivl, reps, lapses } = Array.isArray(row)
          ? { due: row[0], ivl: row[1], reps: row[2], lapses: row[3] } : row || {};
        if (![due, ivl, reps, lapses].every(Number.isSafeInteger) ||
            due < 0 || ivl < 1 || reps < 1 || lapses < 0 || lapses > reps) continue;
        const prev = out[id];
        // Same-day ties favour more practice, then the more cautious interval.
        if (prev && (due - ivl - (prev.due - prev.ivl) || reps - prev.reps ||
            lapses - prev.lapses || prev.ivl - ivl) <= 0) continue;
        out[id] = { due, ivl, reps, lapses };
      }
    }
    return out;
  }

  // Reading positions are independent per chapter. A reset is a dated
  // record too, so an offline copy cannot silently undo it.
  function mergePlaces(...copies) {
    const out={};
    const integer=(v,min,max)=>Number.isSafeInteger(v) && v>=min && v<=max;
    for(const raw of copies){
      const rows=open(raw);
      if(!isMap(rows)) continue;
      for(const [id,r] of Object.entries(rows)){
        if(!/^[a-z][\w-]{0,79}$/i.test(id) || Object.hasOwn(Object.prototype,id) || !isMap(r) ||
           !integer(r.updated,1,Number.MAX_SAFE_INTEGER) || !['core','deep'].includes(r.depth)) continue;
        const {updated,depth}=r;
        let value={updated,depth,reset:true};
        if(r.reset!==true){
          const {m,top,offset,index,mark,first,last,section,opened}=r;
          if(!integer(m,1,10000) || !integer(index,-1,100000) ||
             ![top,offset].every(n=>integer(n,-10000000,10000000)) ||
             !Array.isArray(opened) || opened.length>2000 ||
             ![mark,first,last,section,...opened].every(v=>typeof v==='string' && /^[a-z0-9-]{0,32}$/.test(v))) continue;
          value={updated,depth,m,top,offset,index,mark,first,last,section,opened};
          if(isMap(r.trail)){
            value.trail={};
            value.since=integer(r.since,0,updated)?r.since:0;
            for(const [module,level] of Object.entries(r.trail)){
              if(/^[1-9]\d{0,3}$/.test(module)&&integer(level,1,4))value.trail[module]=level;
            }
          }
        }
        const old=out[id];
        const latest=!old || updated>old.updated || (updated===old.updated && canon(value)>canon(old))?value:old;
        out[id]=latest;
        // Keep the newest cursor, but combine landmarks from both devices
        // within the same reading period. Never restore a reset trail.
        if(old?.trail && value.trail && old.since===value.since){
          for(const [module,level] of Object.entries((latest===old?value:old).trail))
            latest.trail[module]=Math.max(latest.trail[module]||0,level);
        }
      }
    }
    return out;
  }

  // Keep deletion records so an offline copy cannot resurrect a highlight.
  function mergeAnnotations(...copies) {
    const result = {};
    for (const copy of copies) {
      const data = open(copy);
      if (!isMap(data)) continue;
      for (const [id,r] of Object.entries(data)) {
        if (!/^n[\da-z-]{8,72}$/.test(id) || !isMap(r) ||
            !Number.isSafeInteger(r.updated) || r.updated<=0) continue;
        let value = {updated:r.updated, deleted:true};
        if (r.deleted!==true) {
          if (typeof r.chapter!=='string' || !/^[\w-]{1,80}$/.test(r.chapter) ||
              !Number.isSafeInteger(r.m) || r.m<1 || !Number.isSafeInteger(r.start) || r.start<0 ||
              !['gold','mint','rose','blue'].includes(r.color) ||
              !['Both','MBBS','USMLE','BD Practice'].includes(r.track) ||
              !Object.entries({quote:4000, before:48, after:48, note:4000, prompt:500})
                .every(([k,max])=>typeof r[k]==='string' && r[k].length<=max) ||
              !r.quote.trim()) continue;
          const {updated,chapter,m,start,quote,before,after,note,track,color,prompt}=r;
          value={updated,chapter,m,start,quote,before,after,note,track,color,
            prompt:track==='BD Practice'?'':prompt, shaky:r.shaky===true};
        }
        const old=result[id];
        if (!old || value.updated>old.updated || (value.updated===old.updated &&
            (value.deleted && !old.deleted || !!value.deleted===!!old.deleted && canon(value)>canon(old)))) result[id]=value;
      }
    }
    return result;
  }

  // Union immutable attempts. Treat a rating and a manual action as separate
  // timestamped records, never as sets of numbers to merge element by element.
  function mergeMistakes(...copies) {
    const out = {};
    for (const copy of copies) {
      const data = open(copy);
      if (!isMap(data)) continue;
      for (const [id, row] of Object.entries(data)) {
        if (!Array.isArray(row) || !row.every(n => Number.isSafeInteger(n) && n >= 0)) continue;
        if (/^q\/[\w-]{1,80}\/[\w-]{1,80}\/[\w-]{1,64}$/.test(id)) {
          if (row.length !== 4 || row[1] > 10 || row[2] > 10) continue;
        } else if (/^t\/[\w-]{1,80}\/[\w-]{1,80}$/.test(id)) {
          if (row.length !== 5 || row[1] > 4294967295 || row[2] > 10 || row[3] > 1000000 || row[4] > 2) continue;
        } else if (/^[rs]\/[\w.:+-]{1,100}\/\d+$/.test(id)) {
          if (id[0] === 's' ? row.length !== 2 || row[1] > 2 :
              row.length !== 4 || row[1] > 6 || row[2] > 1000000) continue;
        } else continue;
        const old = out[id];
        if (!old || row[0] > old[0] || (row[0] === old[0] && canon(row) > canon(old))) out[id] = row;
      }
    }
    return out;
  }

  // Deck definitions contain rules and local pack IDs only. A deletion has a
  // timestamp alone, so another device cannot resurrect it on the next sync.
  const fields = new Set(['subject','chapter','module','topic','tag','status','question','block']);
  function validDeck(d) {
    const text = (v,n) => typeof v === 'string' && v.length<=n;
    const ids = a => Array.isArray(a) && a.every(i=>Number.isSafeInteger(i) && i>=0);
    return isMap(d) && text(d.name,100) && d.name.trim().length>0 && text(d.folder,180) &&
      ['','Prof','Item','Card','Term','USMLE'].includes(d.exam) &&
      Number.isInteger(d.date) && d.date>=0 && d.date<=2932896 &&
      Number.isInteger(d.limit) && d.limit>0 && d.limit<=1000 &&
      typeof d.star === 'boolean' && typeof d.smart === 'boolean' &&
      text(d.pack,100) && /^[\w-]+$/.test(d.pack) && ids(d.add) && ids(d.remove) &&
      Array.isArray(d.rules) && d.rules.every(rule=>Array.isArray(rule) && rule.length===4 &&
        ['AND','OR'].includes(rule[0]) && typeof rule[1]==='boolean' &&
        fields.has(rule[2]) && text(rule[3],2048) && rule[3].trim().length>0) &&
      Object.keys(d).every(k=>['name','folder','exam','date','limit','star','smart','pack','add','remove','rules'].includes(k));
  }
  function mergeDecks(...copies) {
    const out = {};
    for (const copy of copies) {
      const data = open(copy);
      if (!isMap(data)) continue;
      for (const [k,r] of Object.entries(data)) {
        if (!/^[du]\/[\w-]{1,64}$/.test(k) || !Array.isArray(r) ||
            !Number.isSafeInteger(r[0]) || r[0]<0 || r[0]>8640000000000000 ||
            !(r.length===1 || (k[0]==='d' && r.length===2 && validDeck(r[1])))) continue;
        const prev = out[k];
        if (!prev || r[0]>prev[0] || (r[0]===prev[0] &&
            (r.length<prev.length || (r.length===prev.length && canon(r)>canon(prev))))) out[k]=r;
      }
    }
    return out;
  }

  // Daily totals are cumulative per browser and local calendar day. Repeated
  // uploads replace that browser's row. Other devices' rows remain additive.
  // A session is a single checkpoint, including a timestamp-only completion.
  const generation = data => Array.isArray(data?.reset) && data.reset.length === 1 &&
    Number.isSafeInteger(data.reset[0]) && data.reset[0]>0 && data.reset[0]<=8640000000000000 ? data.reset[0] : 0;
  const ratingKey = k => /^(?:f\/|d\/|fit\/|deckstats\/|session$)/.test(k);
  function mergeDaily(...copies) {
    const out = {};
    const reset = Math.max(0,...copies.map(c=>generation(open(c))));
    const integer = n => Number.isSafeInteger(n) && n >= 0;
    for (const copy of copies) {
      const data = open(copy);
      if (!isMap(data)) continue;
      for (const [k, r] of Object.entries(data)) {
        if (!Array.isArray(r) || !integer(r[0])) continue;
        if (generation(data)!==reset && ratingKey(k)) continue;
        if (k==='reset') {
          if (!generation(data)) continue;
        } else if (k==='topics' || /^topic\/[\w-]{1,80}\/[1-9]\d{0,5}$/.test(k)) {
          if (r.length!==2 || ![0,1].includes(r[1]) || r[0]>8640000000000000) continue;
        } else if (/^deckstats\/[\w-]{1,64}\/[\w-]{1,48}$/.test(k)) {
          if (r.length!==4 || !r.every(integer) || r[3]>r[2] || r[2]>r[1]) continue;
        } else if (/^bookmark\/[\w-]{1,100}\/\d{1,10}$/.test(k)) {
          if (r.length!==2 || ![0,1].includes(r[1])) continue;
        } else if (k === 'teaching') {
          if (r.length!==2 || !['compact','expanded','auto','hidden'].includes(r[1])) continue;
        } else if (/^teach\/[\w-]{1,100}\/[\w-]{1,80}\/[\w-]{1,80}\/\d{1,10}$/.test(k)) {
          // Override per passage and pack card. Zero clears a correction on every device.
          if (r.length!==2 || ![0,1,2].includes(r[1])) continue;
        } else if (k === 'fsrs') {
          const steps = a => Array.isArray(a) && a.length && a.every((m,i) =>
            integer(m) && m > (a[i-1] || 0) && m < 1440);
          if (r.length !== 11 || ![1,7,8,9,10].every(i => [0,1].includes(r[i])) ||
              !integer(r[2]) || r[2]<70 || r[2]>99 || !integer(r[3]) || !r[3] || r[3]>36500 ||
              !steps(r[4]) || !steps(r[5]) || !integer(r[6]) || r[6]<2 || r[6]>100) continue;
        } else if (/^f\/[\w-]{1,100}\/\d+$/.test(k)) {
          if (r[0]>8640000000000000 || (r.length !== 1 && (r.length !== 13 ||
              !r.every((v,i)=>i===3 || i===4 ? Number.isFinite(v) : integer(v)) ||
              r[1]>3000000 || r[2]>8640000000000000 || r[3]<=0 || r[3]>36500 ||
              r[4]<1 || r[4]>10 || ![1,2,3].includes(r[5]) || !r[7] || r[8]>r[7] ||
              r[9]>36500 || r[12]>1))) continue;
        } else if (/^fit\/[\w-]{1,48}$/.test(k)) {
          if (r.length !== 4 || !r.every(integer) || r[2]>r[1] || r[3]>10000*r[1]) continue;
        } else if (k === 'plan') {
          if (r.length !== 6 || !r.every(integer) || ![0,5,10,15,30,60].includes(r[3]) ||
              r[4] > 2932896 || r[5] > 1) continue;
        } else if (k === 'session') {
          if (r.length !== 1) {
            const [, pack, items, pos, face, retries, elapsed] = r;
            if (r.length !== 7 || typeof pack !== 'string' || !/^[\w-]{1,100}$/.test(pack) ||
                !Array.isArray(items) || !items.length || !items.every(i => Array.isArray(i) && i.length === 3 &&
                i.every(integer) && [1,2,3].includes(i[1])) || !integer(pos) || ![0,1].includes(face) ||
                !Array.isArray(retries) || !retries.every(integer) || pos >= items.length + retries.length || !integer(elapsed)) continue;
            const ids = new Set(items.map(i => i[0]));
            if (ids.size !== items.length || !retries.every(id => ids.has(id)) || new Set(retries).size !== retries.length) continue;
          }
        } else if (!/^d\/\d{1,7}\/[\w-]{1,48}$/.test(k) || r.length !== 8 ||
            !r.every(integer) || r[2] > r[3] || r[3] > r[1] || r[4] + r[5] > r[1] || r[7] > r[1]) continue;
        const prev = out[k];
        if (!prev || r[0] > prev[0] || (r[0] === prev[0] && canon(r) > canon(prev))) out[k] = r;
      }
    }
    return out;
  }

  // Classic ratings have no individual timestamp. Compare the reset in each
  // full snapshot before merging any ratings, including those on missed cards.
  // Keep QBank attempts, manual controls, bookmarks, topics and settings.
  function mergeAnking(...copies) {
    const daily = mergeDaily(...copies.map(c=>c[DAILY]));
    const current = c => generation(open(c[DAILY]))===generation(daily);
    const mistakes = copies.map(c=>{
      const errors=mergeMistakes(c[MISTAKES]);
      if (!current(c)) for (const k of Object.keys(errors)) if (k.startsWith('r/')) delete errors[k];
      return errors;
    });
    return {[DAILY]:daily, [SRS]:mergeSchedule(...copies.filter(current).map(c=>c[SRS])),
      [MISTAKES]:mergeMistakes(...mistakes)};
  }

  function writeReviews(before,after) {
    const changed = [];
    try {
      for (const key of [SRS,MISTAKES,DAILY]) {
        if (before[key]===after[key]) continue;
        if (!write(key,after[key] ?? null)) throw fail('STORAGE');
        changed.push(key);
      }
    } catch (error) {
      for (const key of changed.reverse()) write(key,before[key] ?? null);
      throw error;
    }
    return changed.length;
  }
  function resetAnking() {
    const before = {};
    for (const key of [SRS,MISTAKES,DAILY]) {
      before[key]=localStorage.getItem(key);
      if (before[key]!=null && !isMap(open(before[key]))) throw fail('STORAGE');
    }
    const reset=Math.max(Date.now(),generation(open(before[DAILY]))+1);
    const state=mergeAnking(before,{[DAILY]:{reset:[reset]}});
    const after={};
    for (const key of [SRS,MISTAKES,DAILY]) after[key]=JSON.stringify(state[key]);
    writeReviews(before,after);
    dispatchEvent(new Event('anking:review'));
    return reset;
  }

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
    let reviews;
    new Set([...Object.keys(mine), ...Object.keys(theirs)]).forEach((key) => {
      if (!synced(key, prefixes)) return;
      if (key === PLACES) {
        out[key] = JSON.stringify(mergePlaces(mine[key],theirs[key]));
        return;
      }
      if (key === NOTES) {
        out[key] = JSON.stringify(mergeAnnotations(mine[key],theirs[key]));
        return;
      }
      if (key === DECKS) {
        out[key] = JSON.stringify(mergeDecks(mine[key],theirs[key]));
        return;
      }
      if (key === DAILY || key === MISTAKES || key === SRS) {
        reviews ||= mergeAnking(mine,theirs);
        out[key] = JSON.stringify(reviews[key]);
        return;
      }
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
      const code = url.startsWith(STORE) ? error.status : error.message;
      throw Object.assign(fail(String(code || error.message || response.status).split(/[ :]/)[0]), { http: response.status });
    }
    return body;
  }
  const post = (url, body) => call(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

  const owner = () => read(OWNER) || json(SESSION)?.uid || json(BASE)?.uid;
  function checkOwner(uid) {
    if (!uid || owner() !== uid || json(SESSION)?.uid !== uid) throw fail('SIGNED_OUT');
  }
  let loadingDrive, pendingToken;
  function loadDrive() {
    if (window.studyDrive) return Promise.resolve(window.studyDrive);
    return loadingDrive ||= new Promise((resolve,reject)=>{
      const s=document.createElement('script');
      s.src=new URL('brain/account-decks.js',scriptURL).href;
      s.onload=()=>resolve(window.studyDrive);
      s.onerror=()=>{loadingDrive=null; reject(fail('OFFLINE'));};
      document.head.append(s);
    });
  }
  function driveClient(s=json(SESSION)) {
    if (!on || s?.provider!=='drive' || !window.studyDrive) return null;
    function check() {
      checkOwner(s.uid);
      if (json(SESSION)?.driveId!==s.driveId || read(DRIVE_OWNER)!==s.driveId) throw fail('SIGNED_OUT');
    }
    return window.studyDrive.client(s.uid,check,()=>{
      check();
      const t=JSON.parse(sessionStorage.getItem(DRIVE_TOKEN)||'null');
      if (t?.sub!==s.driveId || !t.id || !(t.until>Date.now())) throw fail('DRIVE_EXPIRED');
      return t.id;
    });
  }
  // Existing Firebase notebooks can migrate only while the original account
  // is signed in, with a verified matching Google identity. Keep the old UID
  // as the local owner so its saved exam snapshots remain accessible.
  function sameGoogle(s,t) {
    if(!s?.id || !s.email || s.email.toLowerCase()!==t.email.toLowerCase())return false;
    try {
      const raw=s.id.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
      const claims=JSON.parse(atob(raw.padEnd(Math.ceil(raw.length/4)*4,'=')));
      const ids=claims.firebase?.identities?.['google.com'];
      return claims.sub===s.uid && claims.email_verified===true &&
        claims.email?.toLowerCase()===t.email.toLowerCase() && (!ids || ids.includes(t.sub));
    }catch{return false;}
  }
  async function signInDrive() {
    if(!isHub || !on || !window.studyDrive)throw fail('DRIVE_SETUP');
    cancelLink();
    const attempt=attemptId, session=json(SESSION), linked=read(DRIVE_OWNER);
    const t=await window.studyDrive.authorize(CONFIG.google,linked?session?.email:null);
    if(attempt!==attemptId)throw fail('SIGNED_OUT');
    const uid=owner();
    if(linked ? linked!==t.sub : uid && (session?.uid!==uid || !sameGoogle(session,t)))throw fail('OTHER_OWNER');
    pending={uid:uid || 'drive-'+t.sub,email:t.email,driveId:t.sub,provider:'drive'};
    pendingToken=t;
    if(!linked || session?.provider!=='drive')return {confirmEmail:t.email,drive:true};
    await link();
  }
  // Preserve the identity of an existing installation before the first sign-out.
  if (on && !read(OWNER) && owner()) write(OWNER, owner());
  let pending = null, attemptId = 0;
  function cancelLink() { pending = pendingToken = null; attemptId++; }
  async function link() {
    const candidate = pending;
    if (!candidate) throw fail('SIGNED_OUT');
    const commit = () => {
      if (pending !== candidate) throw fail('SIGNED_OUT');
      const uid = owner();
      if (uid && uid !== candidate.uid) throw fail('OTHER_OWNER');
      if (candidate.provider==='drive') {
        const linked=read(DRIVE_OWNER);
        if (linked && candidate.driveId!==linked) throw fail('OTHER_OWNER');
        sessionStorage.setItem(DRIVE_TOKEN,JSON.stringify(pendingToken));
        if (!write(DRIVE_OWNER,candidate.driveId)) throw fail('STORAGE');
      }
      cancelLink();
      if (!uid && !write(OWNER, candidate.uid)) throw fail('STORAGE');
      if (json(SESSION)?.provider!==candidate.provider) write(BASE,null);
      if (!write(SESSION, JSON.stringify(candidate))) {
        if (!uid && !json(SESSION)) write(OWNER, null);
        throw fail('STORAGE');
      }
      api.error = null;
    };
    if (navigator.locks?.request) await navigator.locks.request('mbbs-link', commit);
    else commit();
    await run();
  }
  async function enter(how, proof) {
    cancelLink();
    const attempt = attemptId;
    if (how === 'signUp' && owner()) throw fail('OTHER_OWNER');
    const r = await post(`${AUTH}:${how}?key=${CONFIG.apiKey}`, { ...proof, returnSecureToken: true });
    if (attempt !== attemptId) throw fail('SIGNED_OUT');
    if (!r.idToken) throw fail('EMAIL_EXISTS');
    if (!r.localId) throw fail('SIGNED_OUT');
    const uid = owner();
    if (uid && uid !== r.localId) throw fail('OTHER_OWNER');
    pending = { uid: r.localId, email: r.email || proof.email || '', name: r.displayName || '', photo: r.photoUrl || '', provider: how === 'signInWithIdp' ? 'google' : 'password', id: r.idToken, refresh: r.refreshToken, until: Date.now() + (r.expiresIn - 60) * 1000 };
    // No session or progress transfer until the student confirms the account.
    if (!uid) return { confirmEmail: pending.email };
    await link();
  }
  function signOut() {
    cancelLink();
    const uid = owner();
    // Clear the redundant baseline first to free space on older installations.
    write(BASE, null);
    if (uid && !read(OWNER) && !write(OWNER, uid)) throw fail('STORAGE');
    if (json(SESSION)?.provider==='drive') {
      sessionStorage.removeItem(DRIVE_TOKEN);
      sessionStorage.removeItem('hubsync_drive_upload');
    }
    if (!write(SESSION, null)) throw fail('STORAGE');
    api.libraryStatus='';
    api.at = 0;
    api.error = null;
    tell('status');
  }

  async function token() {
    const s = json(SESSION);
    if (!s || s.provider==='drive') throw fail('SIGNED_OUT');
    checkOwner(s.uid);
    if (Date.now() < s.until) return s.id;
    try {
      const r = await call(`${TOKEN}?key=${CONFIG.apiKey}`, { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: s.refresh }) });
      checkOwner(s.uid);
      const latest = json(SESSION);
      if (latest?.refresh !== s.refresh) {
        if (latest?.uid === s.uid && Date.now() < latest.until) return latest.id;
        throw fail('BUSY');
      }
      if (!write(SESSION, JSON.stringify({ ...s, id: r.id_token, refresh: r.refresh_token, until: Date.now() + (r.expires_in - 60) * 1000 }))) throw fail('STORAGE');
      return r.id_token;
    } catch (error) {
      // A changed password or a removed account ends the sign-in.
      if (json(SESSION)?.refresh === s.refresh && ['TOKEN_EXPIRED', 'USER_DISABLED', 'USER_NOT_FOUND', 'INVALID_REFRESH_TOKEN', 'INVALID_ARGUMENT'].includes(error.code)) signOut();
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

  function wireState(state) {
    if (!(state[SRS]?.length > 512000)) return state;
    const rows = JSON.parse(state[SRS]);
    for (const [id, r] of Object.entries(rows)) rows[id] = [r.due, r.ivl, r.reps, r.lapses];
    return { ...state, [SRS]: JSON.stringify(rows) };
  }

  // The schedule merges independently of the three-way baseline. Don't keep
  // a second, escaped copy of every reviewed card in localStorage.
  function saveBase(uid, data) {
    const state = { ...data };
    delete state[SRS];
    delete state[MISTAKES];
    delete state[DAILY];
    delete state[DECKS];
    delete state[NOTES];
    delete state[PLACES];
    write(BASE, JSON.stringify({ uid, state }));
  }

  const chapterOpen = async () => Boolean(navigator.locks) && (await navigator.locks.query()).held.some((lock) => lock.name === OPEN);

  // Open lessons can redraw card flags without resetting the student's place.
  // Keep the cloud baseline separate from any edits made during the upload.
  function applyCards(mine, merged) {
    const keys = [...new Set([...Object.keys(mine), ...Object.keys(merged)])].filter(cardKey);
    if (!keys.some(key => mine[key] !== merged[key])) return;
    const now = snapshot(), next = combine(mine, now, merged), changed = [];
    for (const key of keys) {
      const edition = EDITIONS.find(([prefix]) => key.startsWith(prefix));
      if (edition && now[edition[1]] !== merged[edition[1]]) continue;
      if (next[key] !== now[key]) {
        if (!write(key, next[key] ?? null)) throw fail('STORAGE');
        changed.push(key);
      }
      if (merged[key] === undefined) delete mine[key];
      else mine[key] = merged[key];
    }
    if (changed.length) dispatchEvent(new CustomEvent('hubsync:cards', { detail: changed }));
  }

  async function once() {
    const session=json(SESSION), uid=session?.uid;
    if (!uid) return;
    if (session.provider==='drive') await loadDrive();
    const drive=driveClient(session);
    const auth = drive ? null : { Authorization: `Bearer ${await token()}` };
    const verify=()=>{
      checkOwner(uid);
      if(json(SESSION)?.provider!==session.provider)throw fail('SIGNED_OUT');
      drive?.check();
    };
    for (let attempt = 0; attempt < 4; attempt++) {
      verify();
      let remote;
      try {remote = drive ? await drive.pull(combine) : await pull(uid, auth);}
      catch(error){if(drive && error.code==='NOT_FOUND')continue;throw error;}
      verify();
      const mine = snapshot(), last = json(BASE);
      // With nothing agreed before, or nothing in the account, nothing can count as removed.
      const base = remote.at && last?.uid === uid ? last.state : {};
      const merged = combine(base, mine, remote.state);
      const wire = wireState(merged);
      if (drive) {
        if (!same(merged,remote.state) || remote.at?.length>1) await drive.push(remote.at,merged);
      } else if (!same(wire, remote.state) && !(await push(uid, auth, remote.at, wire))) continue;
      const apply = isHub && !(await chapterOpen());
      verify();
      if (apply) {
        // Keep anything that changed here while the upload was running.
        const now = snapshot(), next = combine(mine, now, merged);
        let changed = !!writeReviews(now,next);
        new Set([...Object.keys(now), ...Object.keys(next)]).forEach((key) => {
          if (key===SRS || key===MISTAKES || key===DAILY) return;
          if (now[key] === next[key]) return;
          changed = true;
          if (!write(key, next[key] === undefined ? null : next[key])) throw fail('STORAGE');
        });
        saveBase(uid, merged);
        if (changed) tell('changed');
      } else {
        // Topic selections and resets must also arrive on a direct AnKing visit.
        // Never replace the current question or any chapter's saved answers.
        if (document.getElementById?.('anking') || generation(open(merged[DAILY]))>generation(open(mine[DAILY]))) {
          const now = snapshot(), next = combine(mine,now,merged);
          if (writeReviews(now,next)) tell('changed');
        }
        // Apply reading records without moving an active reader.
        if (merged[PLACES]) {
          const local=read(PLACES), next=JSON.stringify(mergePlaces(local,merged[PLACES]));
          if (next!==local) {
            if (!write(PLACES,next)) throw fail('STORAGE');
            tell('places');
          }
        }
        // Annotations are also safe to apply while a chapter is open. They
        // re-render from storage and never overwrite in-memory lesson progress.
        if (merged[NOTES]) {
          const local=read(NOTES), next=JSON.stringify(mergeAnnotations(local,merged[NOTES]));
          if (next!==local) {
            if (!write(NOTES,next)) throw fail('STORAGE');
            tell('annotations');
          }
        }
        applyCards(mine, merged);
        saveBase(uid, mine);
      }
      api.at = Date.now();
      api.deferred = !apply;
      if (drive && isHub && !api.libraryBusy) await syncLibrary(drive);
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
      catch (error) { api.error = json(SESSION) ? error.code || 'UNKNOWN' : null; throw error; }
      finally { running = null; tell('status'); }
    })();
    tell('status');
    return running;
  }
  const quietly = () => { run().catch(() => { /* shown in the sync panel; tried again later */ }); };

  function libraryStatus(message) {
    api.libraryStatus=message;
    tell('status');
  }
  async function syncLibrary(drive,upload=false) {
    if(!drive || !isHub || !window.ankingDaily?.drivePack || api.libraryBusy)return;
    api.libraryBusy=true;
    try {
      libraryStatus('Checking your decks…');
      const current=await drive.latest();
      const message=await window.ankingDaily.drivePack(drive,current,upload,libraryStatus);
      drive.check();
      libraryStatus(message);
    } catch(error) {
      libraryStatus(upload ? 'No collection saved here yet. Choose the same file to retry.' : '');
      throw error.code && typeof error.code==='string'?error:fail('DRIVE_PACK');
    } finally {
      api.libraryBusy=false;
      tell('status');
    }
  }

  // Store each exam separately so large histories do not fill the progress
  // document. Only download snapshots whose short revision has changed.
  function exams() {
    const uid=on && json(SESSION)?.uid;
    if (!uid || owner() !== uid) return null;
    if (json(SESSION).provider==='drive') {
      // Keep the owner visible even while the offline script is loading.
      const callDrive=async (method,args)=>{
        await loadDrive();
        const drive=driveClient();
        if(!drive || drive.uid!==uid)throw fail('SIGNED_OUT');
        return drive.exams[method](...args);
      };
      return {uid,...Object.fromEntries(['list','get','revision','put'].map(k=>[k,(...args)=>callDrive(k,args)]))};
    }
    async function request(suffix,options={}) {
      if (json(SESSION)?.uid!==uid || json(SESSION)?.provider==='drive') throw fail('SIGNED_OUT');
      const auth=await token();
      if (json(SESSION)?.uid!==uid) throw fail('SIGNED_OUT');
      return call(where(uid)+'/exams'+suffix,{cache:'no-store',...options,headers:{
        Authorization:'Bearer '+auth,'Content-Type':'application/json'
      }});
    }
    function item(run) {
      if (!/^[\w-]{1,120}$/.test(run)) throw fail('INVALID_ARGUMENT');
      return '/'+run;
    }
    return {
      uid,
      async list() {
        const rows=new Map();
        let next='';
        do {
          const page=await request('?pageSize=250&mask.fieldPaths=rev'+(next?'&pageToken='+encodeURIComponent(next):''));
          for (const d of page.documents||[]) {
            rows.set(d.name.split('/').pop(),{at:d.updateTime,rev:d.fields?.rev?.stringValue||''});
          }
          next=page.nextPageToken;
        } while (next);
        return rows;
      },
      async get(run) {
        const doc=await request(item(run));
        return JSON.parse(doc.fields.snapshot.stringValue);
      },
      async revision(run) {
        try {
          const doc=await request(item(run)+'?mask.fieldPaths=rev');
          return {at:doc.updateTime,rev:doc.fields?.rev?.stringValue};
        } catch(error) {
          if(error.http!==404)throw error;
          return null;
        }
      },
      put(run,b,at) {
        const only=at?'currentDocument.updateTime='+encodeURIComponent(at):'currentDocument.exists=false';
        return request(item(run)+'?'+only,{method:'PATCH',body:JSON.stringify({fields:{
          rev:{stringValue:b.rev},snapshot:{stringValue:JSON.stringify(b)}
        }})});
      }
    };
  }
  const api = window.hubSync = {
    exams, link, cancelLink, linked: () => Boolean(owner()),
    loadDrive,signInDrive,libraryStatus:'',libraryBusy:false,
    async uploadDecks(file){
      await loadDrive();
      if (!driveClient())throw fail('SIGNED_OUT');
      await syncLibrary(driveClient(),file || true);
    },
    async driveImage(file,start,end){
      if(!on || json(SESSION)?.provider!=='drive')throw fail('SIGNED_OUT');
      await loadDrive();
      const client=driveClient();
      if(!client)throw fail('SIGNED_OUT');
      return client.range(file,start,end);
    },
    get busy() { return Boolean(running); },
    on, at: 0, error: null, run, mergePlaces, mergeAnnotations, mergeSchedule, mergeMistakes, mergeDaily, mergeAnking, resetAnking, mergeDecks, validDeck,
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

  addEventListener('storage', (e) => {
    if (e.key !== null && e.key !== SESSION) return;
    if (e.key && e.oldValue && e.newValue) {
      try {
        const before=JSON.parse(e.oldValue),after=JSON.parse(e.newValue);
        if (before.uid===after.uid && before.provider===after.provider) return;
      } catch {}
    }
    cancelLink();
    api.at = 0;
    api.error = null;
    tell('status');
    if (isHub && json(SESSION)) quietly();
  });

  // Batch ratings during a sitting. Failed uploads never block local review.
  let reviewTimer;
  const flushReviews = () => {
    if (!reviewTimer) return;
    clearTimeout(reviewTimer);
    reviewTimer = null;
    quietly();
  };
  addEventListener('anking:review', () => {
    if (!reviewTimer && json(SESSION)) reviewTimer = setTimeout(flushReviews, 15000);
  });
  addEventListener('anking:pause', flushReviews);
  const queueReview = () => {
    if (on && !reviewTimer && json(SESSION)) reviewTimer = setTimeout(flushReviews, 2500);
  };
  addEventListener('annotations:changed', queueReview);
  addEventListener('cards:changed', queueReview);
  addEventListener('mistakes:changed', () => {
    if (!reviewTimer && json(SESSION)) reviewTimer = setTimeout(flushReviews, 15000);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushReviews(); });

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
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') upload();
    else if (document.getElementById?.('anking')) quietly();
  });
  addEventListener('online', quietly);
})();
