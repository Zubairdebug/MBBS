/* QBank sessions. Private card content never enters an exam snapshot or the saved queue. */
(function(root) {
  'use strict';
  const $ = id => document.getElementById(id);
  const key = 'mbbs_qbank_unified_v1';
  const status = () => root.ankingMistakes?.status?.() ||
    {ready:true,loaded:false,error:'AnKing is unavailable. Reconnect and reload.'};
  function showPackNotice(message) {
    if (typeof document === 'undefined') return;
    const box = $('packNotice');
    if (!box || !box.showModal) return;
    const text = $('packNoticeText');
    if (text) text.textContent = message;
    const loadBtn = $('packNoticeLoad');
    if (loadBtn) loadBtn.hidden = !root.ankingMistakes?.load;
    if (!box.open) box.showModal();
  }
  function requirePack() {
    const state = status();
    if (state.ready && state.loaded) return true;
    if (state.error) showPackNotice(state.error);
    else root.ankingMistakes.load();
    return false;
  }
  function topics(questions,wholeChapters=false) {
    const scope = new Map();
    for (const q of questions) {
      const id=q.chapter.id, m=wholeChapters ? 0 : q.m;
      scope.set(id+'/'+m,[id,m]);
    }
    return [...scope.values()];
  }
  function shuffle(rows) {
    for (let i=rows.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [rows[i],rows[j]]=[rows[j],rows[i]];
    }
    return rows;
  }
  // Avoid prompts that rely on seeing the distractors or identify their source.
  const attribution = /\b(?:AnKing|Anki|QBank|MBBS Prof|USMLE Step 1|BD Practice)\b/i;
  function standalone(q) {
    const answer=q.o[q.a][0];
    return !attribution.test(q.q+' '+answer) &&
      !/\b(?:following|except|listed below|which (?:one )?of (?:these|those)|which (?:one |statement |option |pair )?is (?:true|false|correct|incorrect)|all (?:are|of)|not true|least likely|options? below)\b/i.test(q.q) &&
      !/\b(?:above|none of|both [A-E] and [A-E]|[A-E] only)\b/i.test(answer);
  }
  function usable(card) { return card && !attribution.test(card.prompt+' '+card.answer); }
  function mix(questions,cards,limit) {
    if (!questions.length || !cards.length) return [];
    const count = Math.min(Math.max(2,limit),questions.length+cards.length);
    const n = Math.min(cards.length, Math.max(count-questions.length,Math.floor(count/2)));
    return shuffle([...questions.slice(0,count-n).map(q=>({q})),...cards.slice(0,n).map(id=>({id}))]);
  }
  function linkedPlan(entries,plan,finish) {
    const reasons=new Map();
    if (plan.rank) for (const {q,answer} of entries) {
      if (answer==null) continue;
      const best=plan.rank(q,answer)[0].find(c=>!reasons.has(c.id) && plan.eligible(c.id) && plan.allow(c.id));
      if (best) reasons.set(best.id,best.why);
    }
    if (finish) for (const id of plan.due) {
      if (!reasons.has(id) && plan.allow(id)) reasons.set(id,'Due for review in this topic.');
    }
    return reasons;
  }

  // Learn keeps the explanation on screen until Next. Exams enter here only after submission.
  const offered = new WeakSet();
  async function linked(entries,scope,finish,current,done) {
    if (!status().loaded) return done();
    const pending=entries.filter(e=>!offered.has(e));
    if (!finish && !pending.length) return done();
    try {
      const plan=await root.ankingMistakes.practice(scope);
      if (!current()) return;
      const reasons=linkedPlan(pending,plan,finish);
      pending.forEach(e=>offered.add(e));
      if (reasons.size && !document.querySelector('dialog[open]')) {
        root.ankingMistakes.linked(plan.stamp,[...reasons.keys()],reasons,()=>{
          if (current()) done();
        });
        return;
      }
    } catch {
      if (!current()) return;
      $('exam-warning').textContent='Could not open related cards. Your question answers are saved separately.';
      $('exam-warning').hidden=false;
    }
    if (current()) done();
  }

  const labels = adaptive => adaptive ? ['Again','Hard','Good','Easy'] : ['Again','Good','Easy'];
  const plain = html => {
    const t=document.createElement('template');
    t.innerHTML=String(html).replace(/<br\s*\/?>/gi,' ');
    return t.content.textContent.replace(/\s+/g,' ').trim();
  };
  const element = (tag,text) => {
    const node=document.createElement(tag);
    node.textContent=text;
    return node;
  };
  let run, dialog, generation=0, busy=false, saving=false, started;
  const completed = () => run.pos===run.items.length;
  function resumeLabel() {
    const button=$('unifiedResume');
    button.hidden=!run;
    if (run) button.textContent=completed() ? 'Last Unified results' : 'Resume Unified · '+run.pos+'/'+run.items.length;
  }
  function save() {
    resumeLabel();
    try { sessionStorage.setItem(key,JSON.stringify(run)); }
    catch { $('unifiedNotice').textContent='Keep this page open. This browser could not save the session.'; }
  }
  function open() {
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
  }
  function clear() {
    $('unifiedNotice').textContent='';
    $('unifiedBody').replaceChildren();
    $('unifiedActions').replaceChildren();
    dialog.scrollTop=0;
  }
  function action(label,onclick,primary=false) {
    const b=element('button',label);
    b.type='button';
    b.onclick=onclick;
    if (primary) b.className='primary';
    $('unifiedActions').append(b);
    return b;
  }
  function heading(text) {
    $('unifiedTitle').textContent=text;
    $('unifiedTitle').focus({preventScroll:true});
  }
  function notice(message) {
    clear();
    heading('Unified practice');
    $('unifiedNotice').textContent=message;
    action('Back to setup',()=>dialog.close(),true);
  }
  async function face(item) {
    if (item.q) return {prompt:plain(item.q.q)+' ____',answer:plain(item.q.o[item.q.a][0])};
    return root.ankingMistakes.recall(run.stamp,item.id);
  }
  async function start(questions,scope,limit,replace=false) {
    if (!requirePack() || busy) return;
    if (!replace && run && !completed() && run.pos) {
      open();
      clear();
      heading('Continue your session?');
      $('unifiedClose').textContent='Cancel';
      $('unifiedBody').textContent=run.pos+' of '+run.items.length+' prompts reviewed. A new mix replaces this queue. Saved ratings stay on your schedule.';
      action('Resume',resume,true);
      action('Start new mix',()=>start(questions,scope,limit,true));
      return;
    }
    const token=++generation;
    busy=true;
    open();
    clear();
    $('unifiedClose').textContent='Cancel';
    heading('Preparing prompts…');
    try {
      if (!questions.length) return notice('These questions need visible answer choices. Select a wider topic or use Learn.');
      const plan=await root.ankingMistakes.practice(scope);
      const cards=[],seen=new Set();
      const candidates=plan.due.concat(shuffle(plan.fresh));
      // Read small batches. Skip media-dependent and empty clozes instead of guessing.
      const wanted=Math.max(Math.floor(limit/2),limit-questions.length,1);
      for (let i=0;i<candidates.length && cards.length<wanted;i+=20) {
        if (token!==generation) return;
        const batch=candidates.slice(i,i+20);
        const rows=await Promise.all(batch.map(id=>root.ankingMistakes.recall(plan.stamp,id)));
        rows.forEach((row,j)=>{
          if (usable(row) && !seen.has(row.prompt)) { cards.push(batch[j]); seen.add(row.prompt); }
        });
      }
      if (token!==generation) return;
      const items=mix(questions,cards,limit);
      if (!items.length) return notice('This selection needs both standalone questions and new or due text cards. Choose a wider topic or use Learn.');
      run={stamp:plan.stamp,adaptive:plan.adaptive,items,pos:0};
      save();
      await resume();
    } catch {
      if (token===generation) notice('Could not prepare this mix. Check your pack and browser storage, then try again.');
    } finally { if (token===generation) busy=false; }
  }
  async function resume() {
    if (!run || saving) return;
    const token=++generation;
    busy=false;
    open();
    clear();
    if (completed()) return results();
    $('unifiedClose').textContent='Save & exit';
    heading('Prompt '+(run.pos+1)+' of '+run.items.length);
    if (status().stamp!==run.stamp) {
      $('unifiedNotice').textContent='Load the same pack to continue this saved session.';
      if (root.ankingMistakes) action('Open pack settings',()=>{
        root.addEventListener('anking:pause',()=>{
          if (dialog.open && token===generation && status().stamp===run.stamp) resume();
        },{once:true});
        root.ankingMistakes.load();
      },true);
      if (run.pos) action('Finish now',end);
      return;
    }
    const item=run.items[run.pos];
    try {
      const view=await face(item);
      if (token!==generation) return;
      if (!view) throw Error();
      const prompt=element('p',view.prompt);
      prompt.className='recall-prompt';
      $('unifiedBody').append(prompt);
      started=performance.now();
      action('Reveal answer',()=>{
        if (token!==generation) return;
        const answer=element('p',view.answer);
        answer.className='recall-answer';
        $('unifiedBody').append(element('span','Answer'),answer);
        $('unifiedActions').replaceChildren();
        labels(run.adaptive).forEach((name,index)=>{
          action(name,()=>grade(token,item,index),name==='Good');
        });
        answer.tabIndex=-1;
        answer.focus();
      },true);
      if (run.pos) action('Finish now',end);
    } catch {
      if (token===generation) notice('Could not read this prompt. Reopen your saved session with the original pack.');
    }
  }
  function end() {
    if (saving || !run.pos) return;
    run.items.length=run.pos;
    save();
    resume();
  }
  async function grade(token,item,index) {
    if (saving || token!==generation) return;
    saving=true;
    $('unifiedClose').disabled=true;
    $('unifiedActions').inert=true;
    try {
      if (!item.q) await root.ankingMistakes.gradeRecall(run.stamp,item.id,index,
        performance.now()-started,run.adaptive);
      item.rating=labels(run.adaptive)[index];
      run.pos++;
      save();
    } catch {
      $('unifiedNotice').textContent='Could not save this rating. Check the pack and scheduling settings, then resume.';
      return;
    } finally {
      saving=false;
      $('unifiedClose').disabled=false;
      $('unifiedActions').inert=false;
    }
    resume();
  }
  function results() {
    $('unifiedClose').textContent='Done';
    heading('Unified results');
    const body=$('unifiedBody'),n=run.items.length;
    const questions=run.items.filter(item=>item.q).length;
    const again=run.items.filter(item=>item.rating==='Again').length;
    body.append(element('p',n+' reviewed · '+questions+' QBank · '+(n-questions)+' AnKing'),
      element('p',again+' marked Again. AnKing ratings update your schedule. Self-ratings stay separate from exam scores.'));
    run.items.forEach((item,i)=>{
      const detail=document.createElement('details'),q=item.q;
      detail.append(element('summary',(i+1)+'. '+(q?'QBank':'AnKing')+' · '+item.rating));
      detail.ontoggle=async()=>{
        if (!detail.open || detail.childElementCount>1) return;
        const info=element('p',q ? [root.qbMapModel?.questionExam(q),q.chapter.title,'Module '+q.m].filter(Boolean).join(' · ')
          : 'AnKing · Card '+(item.id+1));
        detail.append(info);
        try {
          const view=await face(item);
          detail.append(element('p',view.prompt),element('strong',view.answer));
          if (q) detail.append(element('p',plain(q.o[q.a][1] || q.e || '')));
        } catch { detail.append(element('p','Load the original pack to see this card.')); }
      };
      body.append(detail);
    });
    action('Back to QBank',()=>dialog.close(),true);
  }
  function init() {
    dialog=$('unified');
    try {
      const saved=JSON.parse(sessionStorage.getItem(key));
      if (saved && typeof saved.stamp==='string' && Array.isArray(saved.items) &&
          saved.items.length>0 && saved.items.length<=40 && Number.isInteger(saved.pos) &&
          saved.pos>=0 && saved.pos<=saved.items.length) run=saved;
    } catch {}
    resumeLabel();
    $('unifiedResume').onclick=resume;
    $('unifiedClose').onclick=()=>dialog.close();
    dialog.oncancel=e=>{if (saving) e.preventDefault();};
    dialog.onclose=()=>{generation++;busy=false;clear();};
    dialog.onkeydown=e=>{
      if (e.repeat || e.altKey || e.metaKey || e.ctrlKey || saving || !run || completed()) return;
      const buttons=$('unifiedActions').children;
      if (/^[1-4]$/.test(e.key) && buttons.length>=3) {
        e.preventDefault();
        buttons[Number(e.key)-1]?.click();
      } else if (e.key===' ' && buttons[0]?.textContent==='Reveal answer' && !e.target.closest('button')) {
        e.preventDefault();
        buttons[0].click();
      }
    };
  }
  const api={topics,standalone,mix,linkedPlan,status,requirePack,linked,start,init};
  if (typeof module!=='undefined') module.exports=api;
  else root.qbankSession=api;
})(globalThis);
