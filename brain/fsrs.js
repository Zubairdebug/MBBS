/* Offline adapter for ts-fsrs 6.0.1, FSRS-6. Daily data holds one compact
   record per pack/card. Switching off the overlay restores the old queues. */
((root, lib) => {
  'use strict';
  const DAY = 86400000;
  const dayOf = d => Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()) / DAY;
  // Updated, enabled, retention %, max days, steps (minutes), relearning,
  // leech threshold, bury siblings, balance, calibrate, exam cap.
  const defaults = [0,1,90,36500,[1,10],[10],8,1,1,1,1];
  const prefs = data => data.fsrs || defaults;
  const key = (stamp,id) => 'f/'+stamp+'/'+id;
  // Reviewed ms, due day, timed due ms or 0, stability, difficulty, state,
  // step, repetitions, lapses, scheduled days, last linked miss, Again count,
  // included in normal reviews. A timestamp alone retires an old overlay.
  function rows(data,stamp) {
    const prefix = key(stamp,'');
    const result = new Map();
    if (prefs(data)[1]) for (const k in data) {
      if (k.startsWith(prefix) && data[k].length > 1) result.set(+k.slice(prefix.length),data[k]);
    }
    return result;
  }
  function overlay(schedule,records) {
    for (const [id,r] of records) if (r[12]) {
      schedule[id] = { due:r[1], at:r[2], ivl:r[9], reps:r[7], lapses:r[8], learning:r[5] !== 2 };
    }
    return schedule;
  }
  function mistake(progress,card,records,day,now=Date.now()) {
    const r = records.get(card.id);
    if (!r || r[10] !== card.last || progress.control) return progress;
    const mastered = r[5] === 2 && r[9] >= 30;
    return { ...progress, adaptive:true, step:r[7], status:mastered?'Mastered':'Learning',
      ready:!mastered && r[1] <= day && r[2] <= now, due:r[1], at:r[2] };
  }
  function gate(groups,records,day,on) {
    const seen = new Map();
    if (on && groups) for (const [id,r] of records) {
      if (groups[id] != null && dayOf(new Date(r[0])) === day) seen.set(groups[id],id);
    }
    return id => {
      if (!on || groups?.[id] == null) return true;
      const group = groups[id];
      if (!seen.has(group)) seen.set(group,id);
      return seen.get(group) === id;
    };
  }
  // Fit a single personal interval multiplier against held-out, next-day
  // recall predictions. Shrink toward the preset when the sample is small.
  function calibration(data) {
    let n = 0, hits = 0, predicted = 0;
    for (const k in data) if (k.startsWith('fit/')) {
      const row = data[k];
      n += row[1]; hits += row[2]; predicted += row[3]/10000;
    }
    const factor = prefs(data)[9] && n >= 20
      ? Math.min(1.2,Math.max(.7,Math.exp(4*(hits-predicted)/(n+50)))) : 1;
    return {n,factor};
  }
  function fit(data,device,probability,success,now) {
    if (probability == null) return;
    const row = data['fit/'+device] ||= [0,0,0,0];
    row[0] = Math.max(row[0]+1,now);
    row[1]++;
    row[2] += Number(success);
    row[3] += Math.round(10000*probability);
  }
  function spread(days,counts,min,max) {
    const margin = Math.min(7,Math.floor(days*.1));
    let best = days;
    for (let d=1; d<=margin; d++) for (const i of [days-d,days+d]) {
      if (i >= min && i <= max && (counts.get(i)||0) < (counts.get(best)||0)) best = i;
    }
    return best;
  }
  async function scheduler(data) {
    const [,,goal,max,steps,relearn] = prefs(data);
    return lib.DefaultScheduler({ version:'FSRS-6', desiredRetention:goal/100, maximumInterval:max,
      learningSteps:steps.map(n=>n+'m'), relearningSteps:relearn.map(n=>n+'m'), enableFuzz:false });
  }
  function recall(s,r,day) {
    return s.model.forgettingCurve({stability:r[3],difficulty:r[4]},Math.max(0,day-dayOf(new Date(r[0]))));
  }
  async function preview({data,stamp,id,normal,legacy,miss,progress,now=new Date(),schedule={}}) {
    const config = prefs(data), day = dayOf(now);
    const records = rows(data,stamp), r = records.get(id);
    const s = await scheduler(data);
    // FSRS-6 uses whole days. Synthetic UTC midnights avoid DST and UTC
    // rollover changing the elapsed interval in the middle of a local day.
    const date = new Date(day*DAY);
    const card = s.newCard({now:date,cardId:String(id)});
    if (r) {
      const stepCount = r[5] === 3 ? config[5].length : config[4].length;
      Object.assign(card,{stability:r[3],difficulty:r[4],state:r[5],scheduleStatus:r[5]===2?'review':'learning',
        learningStep:Math.min(stepCount-1,r[6]),reps:r[7],lapses:r[8],scheduledDays:r[9],
        lastReviewAt:new Date(Math.min(day,dayOf(new Date(r[0])))*DAY),dueAt:new Date(r[1]*DAY)});
    } else if (legacy || progress?.step) {
      const ivl = legacy?.ivl || [1,1,3,7,14,30][progress.step] || 1;
      const due = legacy?.due ?? progress.due;
      Object.assign(card,{stability:Math.min(36500,ivl),difficulty:5,state:2,scheduleStatus:'review',
        reps:legacy?.reps || progress.step,lapses:legacy?.lapses || 0,scheduledDays:ivl,
        lastReviewAt:new Date(Math.min(day,due-ivl)*DAY),dueAt:new Date(due*DAY)});
    }
    const elapsed = card.lastReviewAt ? day-card.lastReviewAt.getTime()/DAY : 0;
    const probability = card.reps ? s.model.forgettingCurve(card,elapsed) : null;
    const {factor} = calibration(data);
    const untilExam = (data.plan?.[4] || 0)-day;
    const cap = config[10] && untilExam > 1 ? Math.min(config[3],untilExam-1) : config[3];
    const counts = new Map();
    const count = d => counts.set(d-day,(counts.get(d-day)||0)+1);
    for (const k in schedule) if (+k !== id && !records.has(+k)) count(schedule[k].due);
    for (const [k,row] of records) if (k !== id) count(row[1]);
    let previous = 0;
    const choices = [1,2,3,4].map(grade => {
      const next = s.review({card,grade,now:date}).card;
      let days = next.scheduledDays, at = 0, due, label;
      if (days > 0) {
        days = Math.min(cap,Math.max(1,previous,Math.round(days*factor)));
        if (config[8]) days = spread(days,counts,Math.max(1,previous),cap);
        previous = days;
        due = day+days;
        label = days+'d';
      } else {
        const ms = +next.dueAt - +date;
        at = +now+ms;
        due = dayOf(new Date(at));
        label = Math.floor(ms/60000)+'m'+(ms%60000 ? (ms%60000)/1000+'s' : '');
      }
      const row = [Math.max(+now,(data[key(stamp,id)]?.[0]||0)+1),due,at,next.stability,next.difficulty,next.state,
        next.learningStep,next.reps,next.lapses,days,miss?.last || r?.[10] || 0,
        (r?.[11] ?? legacy?.lapses ?? 0)+Number(grade===1),Number(!!(normal || legacy || r?.[12]))];
      return {label,row};
    });
    return { choices, probability, sample:r && elapsed>0 ? probability : null, leech:config[6],
      stability:card.stability, difficulty:card.difficulty, misses:r?.[11] ?? legacy?.lapses ?? 0 };
  }
  const api = { defaults,prefs,key,rows,overlay,mistake,gate,calibration,fit,scheduler,recall,preview };
  if (typeof module !== 'undefined') module.exports = api;
  else root.ankingFSRS = api;
})(globalThis,typeof module !== 'undefined' ? require('./ts-fsrs.js') : globalThis.FSRS);
