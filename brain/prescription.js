// Keep typed orders out of study history, storage, sync, URLs and exports.
(() => {
  'use strict';
  const fields = ['Medicine and form','Dose and unit','Route','Frequency or timing','Duration or review'];
  function compare(value, example) {
    if (!value.trim()) return 'Missing';
    if (!example) return 'Self-check';
    // Never coerce amounts, units, case, decimal points or instructions.
    return value.trim() === example.trim() ? 'Same wording' : 'Compare wording';
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {compare,fields};
    return;
  }
  const $ = id => document.getElementById(id);
  const node = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const params = new URLSearchParams(location.search);
  const chapters = window.BRAIN?.chapters || [];
  const origin = chapters.find(c => c.id === params.get('chapter'));
  const bank = window.MBBS_PRESCRIPTIONS || [];
  const modes = [...document.querySelectorAll('[data-mode]')];
  const chapter = $('chapter'), scenario = $('scenario'), orders = $('orders');
  const context = $('context').querySelector('textarea'), safety = $('safety').querySelector('textarea');
  const drafts = new Map(), selections = new Map();
  let mode, item;
  if (origin) {
    const target = new URL('../'+origin.path,location.href);
    const m = Number(params.get('reading'));
    if (Number.isInteger(m) && m >= 1 && m <= origin.modules) target.hash = 'm'+m;
    const token = params.get('from');
    if (token && /^[a-z0-9]{4,50}$/.test(token)) target.searchParams.set('resume',token);
    if (/^\d+$/.test(params.get('y'))) target.searchParams.set('readY',params.get('y'));
    $('back').textContent = '← Return to '+origin.short;
    $('back').href = target.href;
    $('back').hidden = false;
  }
  function hideFeedback() {
    $('report').textContent = '';
    $('reference').replaceChildren();
    $('reference').hidden = true;
    $('sheet').querySelectorAll('.feedback').forEach(el=>el.remove());
  }
  const values = group => [...group.querySelectorAll('input')].map(el=>el.value);
  function keep() {
    if (!mode) return;
    drafts.set(item,{context:context.value, safety:safety.value, lines:[...orders.children].map(values)});
    selections.set(mode,item);
  }
  function confirmChange(message, action) {
    const dialog = $('confirm');
    $('confirmText').textContent = message;
    dialog.onsubmit = event => {
      event.preventDefault();
      dialog.close();
      if (event.submitter?.value === 'clear') action();
    };
    dialog.showModal();
  }
  function renumber() {
    [...orders.children].forEach((group,i)=>{
      group.querySelector('legend').textContent = 'Order '+(i+1);
      const button = group.querySelector('button');
      button.hidden = orders.children.length===1;
      button.setAttribute('aria-label','Remove order '+(i+1));
    });
  }
  function add(row=[]) {
    const group = node('fieldset'), grid = node('div','','fields');
    fields.forEach((name,i)=>{
      const label = node('label',name);
      const input = node('input');
      input.value = row[i] || '';
      label.append(input);
      grid.append(label);
    });
    const remove = node('button','Remove order','remove');
    remove.type = 'button';
    remove.onclick = () => {
      const clear = () => {
        hideFeedback();
        group.remove();
        renumber();
        $('add').focus();
      };
      if (values(group).some(Boolean)) confirmChange('Remove this order and its contents?',clear);
      else clear();
    };
    group.append(node('legend'),grid,remove);
    orders.append(group);
    renumber();
    return group;
  }
  function mount(next) {
    hideFeedback();
    item = next;
    const draft = drafts.get(item);
    context.value = draft?.context || '';
    safety.value = draft?.safety || '';
    $('context').hidden = !!item;
    $('review').textContent = item ? 'Compare with example' : 'Review draft';
    $('title').textContent = item?.title || 'Your own case';
    $('prompt').textContent = item ? item.prompt || 'Write your order for this scenario before opening the chapter example.' :
      'Choose a condition you have studied. Think about what you would check before writing your first order.';
    orders.replaceChildren();
    (draft?.lines || [[]]).forEach(add);
  }
  function choose(saved) {
    const choices = bank.filter(c=>c.bd===(mode==='bd') && c.chapter===chapter.value);
    scenario.replaceChildren();
    for (const c of choices) scenario.add(new Option(c.title,String(bank.indexOf(c))));
    const next = choices.includes(saved) ? saved : choices[0];
    scenario.value = String(bank.indexOf(next));
    $('status').textContent = (mode==='bd'?'[BD Practice] · ':'')+choices.length+' chapter examples';
    mount(next);
  }
  function setMode(next) {
    if (mode===next) return;
    keep();
    mode = next;
    for (const b of modes) b.setAttribute('aria-pressed',String(b.dataset.mode === mode));
    $('local').hidden = mode !== 'bd';
    $('cases').hidden = mode === 'blank';
    if (mode==='blank') {
      $('status').textContent = 'Free writing';
      mount(null);
      return;
    }
    const saved = selections.get(mode);
    const ids = new Set(bank.filter(x=>x.bd===(mode==='bd')).map(x=>x.chapter));
    chapter.replaceChildren();
    for (const c of chapters) if (ids.has(c.id)) chapter.add(new Option(c.title,c.id));
    if (saved) chapter.value = saved.chapter;
    else if (ids.has(origin?.id)) chapter.value = origin.id;
    choose(saved);
  }
  function feedback(label, text) {
    label.append(node('span',text,'feedback'));
  }
  function reference() {
    const ref = $('reference');
    ref.hidden = false;
    ref.append(node('p',item.bd?'[BD Practice] · Chapter example':'Chapter example','caption'));
    ref.append(node('h2',item.title));
    if (item.lines.length) {
      const list = node('ol');
      for (const row of item.lines) list.append(node('li',row.filter(Boolean).join(' · ')));
      ref.append(list);
    }
    for (const [label,text] of item.advice) ref.append(node('strong',label),node('p',text));
    const credit = node('p',item.credit,'note');
    credit.id = 'credit';
    ref.append(credit);
    const c = chapters.find(ch=>ch.id===item.chapter);
    const link = node('a','Open '+c.title+' →');
    link.href = '../'+c.path;
    ref.append(link);
  }
  function review(event) {
    event.preventDefault();
    hideFeedback();
    let missing = 0;
    if (!item) {
      if (!context.value.trim()) missing++;
      feedback($('context'),context.value.trim()?'Review the indication and relevant patient factors.':'Add a fictional indication and patient context.');
    }
    [...orders.children].forEach((group,n)=>{
      const row = item?.lines[n];
      [...group.querySelectorAll('input')].forEach((input,i)=>{
        const sample = row?.[i];
        const state = compare(input.value,sample);
        if (state==='Missing' && (!row || sample)) missing++;
        let note;
        if (sample) note = state==='Same wording' ? state : state+' · Example — '+sample;
        else if (row) note = 'No separate value in this example. Review the full order.';
        else if (state==='Missing') note = 'Check whether this field is needed.';
        else note = item ? 'Compare with the complete order below.' : 'Written · Check against your source.';
        feedback(input.parentElement,note);
      });
    });
    if (!safety.value.trim()) missing++;
    feedback($('safety'),safety.value.trim()?'Check your precautions and follow-up against the source.':'Consider precautions, monitoring and what you would tell the patient.');
    const summary = [missing ? missing+' blank '+(missing===1?'field':'fields')+' to review.' : 'All requested fields have an entry.'];
    if (item) {
      if (!item.lines.length) summary.push('This chapter gives a written plan. Compare each field yourself.');
      else {
        if (orders.children.length!==item.lines.length) summary.push('The chapter has '+item.lines.length+' order lines. Check for alternatives and conditional steps.');
        summary.push('Compared in chapter order. A wording difference can have several explanations.');
      }
      reference();
    } else summary.push('This checks completeness only. Use a chapter case to compare wording.');
    $('report').textContent = summary.join(' ');
    $('report').focus();
  }
  for (const b of modes) {
    const value = b.dataset.mode;
    if (value!=='blank' && !bank.some(x=>x.bd===(value==='bd') && chapters.some(c=>c.id===x.chapter))) {
      b.hidden = true;
      $('unavailable').hidden = false;
    }
    b.onclick = () => setMode(value);
  }
  chapter.onchange = () => { keep(); choose(); };
  scenario.onchange = () => { keep(); mount(bank[Number(scenario.value)]); };
  $('sheet').oninput = hideFeedback;
  $('sheet').onsubmit = review;
  $('add').onclick = () => { hideFeedback(); add().querySelector('input').focus(); };
  $('reset').onclick = () => confirmChange('Clear the current draft? Other case drafts will stay on this page.',()=>{
    drafts.delete(item);
    mount(item);
    (item ? orders.querySelector('input') : context).focus();
  });
  setMode(origin && bank.some(c=>c.chapter===origin.id&&!c.bd)?'general':'blank');
})();
