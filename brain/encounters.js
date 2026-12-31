/* One in-chapter patient encounter. No exam or card records are changed. */
(() => {
  'use strict';
  const stages = ['History','Examination','Investigations','Diagnosis','Treatment','Follow-up'];
  const prompts = ['What would you ask?', 'What would you examine first?', 'Which investigation helps most now?',
    'Which diagnosis fits best?', 'What would you do next?', 'What needs attention now?'];
  function encounter(patient) {
    const rounds = patient.decisions.map(options => {
      // Only the presentation order changes. The first source pair is the key.
      const order = options.map((_,i)=>i);
      for (let i=order.length-1;i>0;i--) {
        const j = Math.floor(Math.random()*(i+1));
        [order[i],order[j]] = [order[j],order[i]];
      }
      return {order,options,tried:[]};
    });
    const asked = new Set();
    let step = 0;
    return {
      asked, rounds,
      get step() {return step;},
      get done() {return step > rounds.length;},
      get score() {return rounds.filter(r=>r.tried[0] === 0).length;},
      get ready() {return step === 0 ? asked.size > 0 : !!rounds[step-1]?.tried.includes(0);},
      ask(i) {if (!this.done && patient.history[i]) asked.add(i);},
      choose(i) {
        const r = rounds[step-1];
        if (r && !this.ready && r.options[i] && !r.tried.includes(i)) r.tried.push(i);
      },
      next() {if (this.ready) step++;}
    };
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {stages, encounter};
    return;
  }
  const {src,dataset:{chapter}} = document.currentScript;
  const data = document.createElement('script');
  data.src = new URL('patients.js',src).href;
  data.onload = () => {
    const patients = window.chapterPatients?.filter(p=>p.lessons[chapter]);
    if (!patients?.length) return;
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = new URL('encounters.css',src).href;
    document.head.append(css);
    install(patients);
  };
  document.head.append(data);

  function element(tag,text,cls) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  function button(text,act,cls='') {
    const b = element('button',text,cls);
    b.type = 'button';
    b.onclick = e => {e.stopPropagation();act(b);};
    return b;
  }
  function install(patients) {
    const dialog = element('dialog','','ce-dialog');
    dialog.setAttribute('aria-labelledby','ce-title');
    const body = element('div','','ce-body');
    const heading = element('h2');
    heading.id = 'ce-title';
    heading.tabIndex = -1;
    const head = element('header','','ce-head');
    const label = element('span','Clinical case','ce-label');
    head.append(label,button('Close',()=>dialog.close()));
    dialog.append(head,body);
    document.body.append(dialog);
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    const sessions = new Map();
    let patient, state, available;
    const forModule = m => patients.filter(p=>!m || p.lessons[chapter].includes(Number(m)));
    function begin(p,reset=false) {
      patient = p;
      if (reset || !sessions.has(p)) sessions.set(p,encounter(p));
      state = sessions.get(p);
      draw();
    }
    function focusTitle() {
      dialog.scrollTop = 0;
      heading.focus({preventScroll:true});
    }
    function list() {
      label.textContent = 'Clinical cases';
      heading.textContent = 'Choose a patient';
      body.replaceChildren(heading);
      for (const p of available) {
        const s = sessions.get(p);
        const choice = button(p.title,()=>begin(p),'ce-choice');
        choice.append(element('span',s?.done ? 'Review encounter' : s ? 'Continue · ' + stages[s.step] : p.setting,'ce-caption'));
        body.append(choice);
      }
      focusTitle();
    }
    function open(set) {
      if (!set.length) return;
      available = set;
      dialog.showModal();
      if (set.length === 1) begin(set[0]);
      else list();
    }
    function chart() {
      const record = element('details','','ce-chart');
      const remaining = patient.history.length - state.asked.size;
      record.append(element('summary',remaining ? 'Patient notes · Ask more' : 'Patient notes'));
      for (const i of state.asked) {
        const [q,a] = patient.history[i];
        record.append(element('strong',q),element('p',a));
      }
      for (const [i] of patient.history.entries()) {
        if (!state.asked.has(i)) record.append(question(i));
      }
      for (const [i,r] of state.rounds.entries()) {
        if (!r.tried.includes(0)) break;
        record.append(element('strong',stages[i+1] + ' · ' + r.options[0][0]),element('p',r.options[0][1]));
      }
      return record;
    }
    function question(i) {
      const [q,a] = patient.history[i];
      const row = element('details','','ce-question');
      row.open = state.asked.has(i);
      row.append(element('summary',q),element('p',a));
      row.ontoggle = () => {
        if (!row.open || !row.isConnected) return;
        state.ask(i);
        body.querySelector('.ce-next').disabled = !state.ready;
        if (state.step && state.asked.size === patient.history.length) {
          body.querySelector('.ce-chart summary').textContent = 'Patient notes';
        }
      };
      return row;
    }
    function history() {
      body.append(element('p','Ask in any order. You can ask more later in Patient notes.','ce-caption'));
      for (const [i] of patient.history.entries()) body.append(question(i));
    }
    function decide() {
      const r = state.rounds[state.step-1];
      const choices = element('div','','ce-choices');
      const response = element('div','','ce-feedback');
      response.setAttribute('role','status');
      response.tabIndex = -1;
      function feedback(focus) {
        const last = r.tried.at(-1);
        if (last == null) return;
        response.dataset.correct = String(state.ready);
        response.replaceChildren(element('strong',state.ready ? 'Finding and reasoning' : 'Reconsider this choice'),
          element('p',r.options[last][1]));
        if (!state.ready) response.append(element('p','Choose another option.','ce-caption'));
        if (focus) {
          response.focus({preventScroll:true});
          response.scrollIntoView({block:'nearest'});
        }
      }
      function mark() {
        for (const [j,b] of [...choices.children].entries()) {
          const i = r.order[j];
          b.disabled = state.ready || r.tried.includes(i);
          if (r.tried.includes(i)) b.dataset.result = i===0 ? 'Best choice' : 'Reconsider';
        }
      }
      for (const i of r.order) choices.append(button(r.options[i][0],()=>{
        state.choose(i);
        mark();
        body.querySelector('.ce-next').disabled = !state.ready;
        feedback(true);
      },'ce-choice'));
      body.append(choices,response);
      mark();
      feedback(false);
    }
    function report() {
      const n = state.rounds.length;
      body.append(element('p',state.score + ' of ' + n + ' decisions correct on the first try · ' +
        state.asked.size + ' of ' + patient.history.length + ' history questions asked','ce-caption'));
      body.append(element('p',patient.outcome,'ce-note'));
      for (const [i,r] of state.rounds.entries()) {
        const area = element('details','','ce-chart');
        area.open = r.tried.length > 1;
        area.append(element('summary',stages[i+1] + (area.open ? ' · Corrected' : ' · First try')));
        for (const [j,[choice,why]] of r.options.entries()) {
          const prefix = j===0 ? 'Best choice' : r.tried.includes(j) ? 'Your earlier choice' : 'Alternative';
          area.append(element('strong',prefix + ' · ' + choice),element('p',why));
        }
        body.append(area);
      }
      const source = element('div','','ce-source');
      source.append(element('strong','Teaching sources'),element('p',patient.sources));
      body.append(source);
      for (const m of patient.lessons[chapter]) {
        const a = element('a','Review module ' + m + ' ↗');
        a.href = '#m' + m;
        a.onclick = event => {
          dialog.close();
          document.querySelector('#chapter-practice[open]')?.close();
          // Earlier readers switch hidden modules through their own buttons.
          const jump = document.querySelector('button[data-go="'+m+'"]');
          if (jump) {
            event.preventDefault();
            jump.click();
          }
        };
        body.append(a);
      }
      body.append(button('Try this case again',()=>begin(patient,true),'ce-primary'));
    }
    function draw() {
      const {step,done} = state;
      label.textContent = done ? 'Case review' : (step+1) + ' / ' + stages.length + ' · ' + stages[step];
      heading.textContent = patient.title;
      body.replaceChildren(heading,element('p',patient.stem,'ce-stem'));
      if (done) report();
      else {
        if (patient.urgent) body.append(element('p','Emergency replay · The team is already responding. Assess and treat in parallel.','ce-note'));
        if (step) body.append(chart());
        if (step > 1) body.append(element('p',state.rounds[step-2].options[0][1],'ce-finding'));
        if (step === 1) body.append(element('p',[...state.asked].map(i=>patient.history[i][1]).join(' '),'ce-finding'));
        body.append(element('h3',patient.prompts?.[step] || prompts[step]));
        if (!step) history();
        else decide();
        const next = button(stages[step+1] ? 'Continue to ' + stages[step+1].toLowerCase() : 'Review encounter',
          ()=>{state.next();draw();},'ce-next ce-primary');
        next.disabled = !state.ready;
        body.append(next);
      }
      if (available.length > 1) body.append(button('Choose a patient',list));
      body.append(element('p','Simulated patient · For study only. Progress lasts while this chapter stays open.','ce-caption'));
      focusTitle();
    }

    // Reuse Practice and the local case area. Some chapters mount their
    // menus only when the relevant module or ward tab becomes visible.
    function launch(set) {
      const b = button('Clinical case' + (set.length>1 ? 's (' + set.length + ')' : ''),()=>open(set),'ce-launch');
      b.setAttribute('aria-haspopup','dialog');
      return b;
    }
    function practice() {
      const menu = document.getElementById('chapter-practice');
      if (!menu) return;
      const select = menu.querySelector('select');
      const start = button('',()=>open(forModule(select.value)),'read-btn');
      start.setAttribute('aria-haspopup','dialog');
      function update() {
        const n = forModule(select.value).length;
        start.hidden = !n;
        start.textContent = n === 1 ? 'Clinical case' : 'Clinical cases (' + n + ')';
      }
      menu.querySelector('.read-links').append(start);
      select.addEventListener('change',update);
      new MutationObserver(update).observe(menu,{attributes:true,attributeFilter:['open']});
      update();
    }
    for (const slot of document.querySelectorAll('[data-disease-patient]')) {
      const patient = patients.find(p => p.id === slot.dataset.diseasePatient);
      if (patient) slot.replaceWith(launch([patient]));
    }
    if (document.getElementById('chapter-practice')) practice();
    else addEventListener('chapter:practice-ready',practice,{once:true});
    if (chapter === 'physio_ch01') {
      const bank = document.getElementById('bank');
      const update = () => {
        bank.parentElement.querySelector('.ce-launch')?.remove();
        const set = forModule(new URL(bank.href,location.href).searchParams.get('module'));
        if (set.length) bank.parentElement.append(launch(set));
      };
      new MutationObserver(update).observe(bank,{attributes:true,attributeFilter:['href']});
      update();
      return;
    }
    const holder = document.querySelector('#practiceBody,#p-review');
    function ward() {
      const slot = document.querySelector('#p-ward,#lab-cases,#cases > h3,#p-review #cases,label[for="caseMenu"],label[for="bedside"],#caseItem');
      if (!slot || slot.parentElement.querySelector('.ce-launch')) return;
      if (slot.tagName==='H3') slot.after(launch(patients));
      else slot.before(launch(patients));
    }
    ward();
    if (holder) new MutationObserver(ward).observe(holder,{childList:true});
  }
})();
