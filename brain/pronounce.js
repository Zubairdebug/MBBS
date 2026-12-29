/* Chapter pronunciation uses the device's installed English voices only.
   Only an explicit spelling correction is stored. Selections are transient. */
(() => {
  'use strict';
  const sheet=document.createElement('link');
  sheet.rel='stylesheet';
  sheet.href=new URL('pronounce.css',document.currentScript.src).href;
  document.head.append(sheet);

  const clean=text=>text.replace(/\s+/g,' ').trim();
  const allowed=text=>text.length<=150 && /\p{L}/u.test(text);
  const synth=window.speechSynthesis;
  const dialog=document.createElement('dialog');
  dialog.id='say-term';
  dialog.setAttribute('aria-labelledby','say-title');
  dialog.innerHTML=`
    <header><span>Pronunciation</span><button type="button" aria-label="Close pronunciation" autofocus>×</button></header>
    <h2 id="say-title"></h2>
    <div class="say-actions"><button type="button" data-speed="1">Normal</button>
      <button type="button" data-speed="0.7">Slow</button><button type="button" data-stop>Stop</button></div>
    <p role="status"></p>
    <details><summary>Adjust pronunciation</summary>
      <label for="say-as">Say it as</label>
      <input id="say-as" maxlength="150" autocomplete="off" spellcheck="false">
      <p>Try a different spelling with Normal or Slow. Save it for this term across chapters on this device.</p>
      <div class="say-actions"><button type="button" data-save>Save</button><button type="button" data-reset>Reset</button></div>
      <p role="status"></p>
    </details>`;
  document.body.append(dialog);
  const $=s=>dialog.querySelector(s);
  const input=$('input'),status=$('p'),notice=$('details p[role]'),stop=$('[data-stop]');
  const rates=[...dialog.querySelectorAll('[data-speed]')];
  let term,key,active,timer;
  function voice(){
    if(!synth || !window.SpeechSynthesisUtterance)return null;
    const voices=synth.getVoices().filter(v=>v.localService && /^en(?:[-_]|$)/i.test(v.lang));
    return voices.find(v=>v.default) || voices[0];
  }
  function available(){
    const local=voice();
    for(const b of rates)b.disabled=!local;
    if(!local)status.textContent=!synth || !window.SpeechSynthesisUtterance
      ? 'Speech is unavailable in this browser. Try a browser with device speech support.'
      : 'No local English voice found. Install an English voice in your device’s speech settings and reopen this page.';
    else if(!active)status.textContent=local.name+' · On this device';
    return local;
  }
  function finish(message){
    clearTimeout(timer);
    active=null;
    stop.disabled=true;
    for(const b of rates)b.removeAttribute('aria-current');
    status.textContent=message;
  }
  function cancel(){
    const playing=active;
    finish('Stopped');
    if(playing)synth.cancel();
  }
  function speak(rate){
    cancel();
    const local=available();
    if(!local)return;
    const utterance=new SpeechSynthesisUtterance(clean(input.value)||term);
    utterance.lang=local.lang;
    utterance.voice=local;
    utterance.rate=rate;
    active=utterance;
    stop.disabled=false;
    rates.find(b=>Number(b.dataset.speed)===rate).setAttribute('aria-current','true');
    status.textContent='Playing · '+local.name;
    const failed='Couldn’t play this term. Check your device’s speech settings and try again.';
    utterance.onend=()=>{if(active===utterance)finish(local.name+' · On this device');};
    utterance.onerror=()=>{if(active===utterance)finish(failed);};
    timer=setTimeout(()=>{if(active===utterance){cancel();status.textContent=failed;}},45000);
    try{synth.speak(utterance);}catch{finish(failed);}
  }
  synth?.addEventListener('voiceschanged',()=>{if(dialog.open)available();});
  voice(); // Start asynchronous voice discovery before the first tap.
  for(const b of rates)b.onclick=()=>speak(Number(b.dataset.speed));
  stop.onclick=cancel;
  $('header button').onclick=()=>dialog.close();
  dialog.addEventListener('close',cancel);
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  addEventListener('pagehide',cancel);
  document.addEventListener('visibilitychange',()=>{if(document.hidden && active)cancel();});
  function save(value){
    try{
      if(value)localStorage.setItem(key,value);
      else localStorage.removeItem(key);
      input.value=value;
      notice.textContent=value?'Saved on this device.':'Original pronunciation restored.';
    }catch{notice.textContent='Couldn’t update this spelling. Check browser storage.';}
  }
  $('[data-save]').onclick=()=>save(clean(input.value));
  $('[data-reset]').onclick=()=>save('');
  input.oninput=()=>{notice.textContent='';};
  function open(text){
    term=text;
    key='mbbs.pronunciation.v1.'+text.normalize('NFC').toLowerCase();
    $('#say-title').textContent=text;
    input.placeholder=text;
    input.value=notice.textContent='';
    try{input.value=(localStorage.getItem(key)||'').slice(0,150);}catch{}
    $('details').open=false;
    dialog.showModal();
    speak(1);
  }
  function speaker(text){
    const button=document.createElement('button');
    button.type='button';
    button.className='say-play';
    button.title='Hear '+text;
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-haspopup','dialog');
    button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/></svg>';
    button.onclick=e=>{
      e.preventDefault();
      e.stopPropagation();
      open(text);
    };
    return button;
  }

  window.studyPronunciation={speaker};

  // New chapters can mark a plain label with data-pronounce. Older
  // chapters render several different layouts, often after a filter change.
  const labels=[
    '[data-pronounce]','#gl-list dt','#dictionary dt','#matches p>strong:first-child','#hits p>b:first-child',
    '#results .jump>span:first-child','#results a[href="#glossary"]',
    '#p-decoder #d-l code','#decode tbody td:nth-child(2)>b:first-child','#dec-list dt',
    '#p-decoder article.sheet h3','#p-decoder details>summary','#stemList article.item h4'
  ].join(',');
  function decorate(root){
    for(const el of root.querySelectorAll(labels)){
      if(el.closest('button,.say-link') || el.querySelector('.say-play'))continue;
      let raw=el.dataset.pronounce || el.textContent;
      if(el.closest('#dictionary'))raw=el.firstChild.textContent;
      if(el.matches('a'))raw=el.firstChild.textContent;
      if(el.matches('summary') && el.querySelector('.stem'))raw=el.querySelector('.stem').textContent;
      const text=clean(raw.split(' · ')[0]);
      if(!allowed(text))continue;
      const b=speaker(text);
      const link=el.closest('a');
      if(link){
        // Keep the chapter jump and speaker separate keyboard targets.
        const row=document.createElement('div');
        row.className='say-link';
        link.before(row);
        row.append(link,b);
      }else el.append(b);
    }
  }
  decorate(document);
  const host='#gl-list,#dictionary,#matches,#hits,#results,#p-decoder,#decode,#dec-list,#stemList';
  new MutationObserver(changes=>{
    const changed=new Set();
    for(const change of changes){
      const target=change.target;
      if(!(target instanceof HTMLElement) || target.closest('#say-term,.nb-palette'))continue;
      for(const node of change.addedNodes){
        if(!(node instanceof HTMLElement) || node.matches('.say-play,.say-link'))continue;
        const panel=target.closest(host);
        if(panel)changed.add(panel);
        else if(node.matches(host+', [data-pronounce]') || node.querySelector(host+', [data-pronounce]'))changed.add(target);
      }
    }
    for(const root of changed)decorate(root);
  }).observe(document.body,{childList:true,subtree:true});
})();
