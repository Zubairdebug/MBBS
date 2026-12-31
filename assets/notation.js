/* Screen typography only. Preserve the literal text used by search, Recall,
   saved positions, annotations and the QBank. No conversions or rounding. */
(() => {
  'use strict';
  const title=document.querySelector('html[data-study=chapter] .hero h1');
  if(title){
    // Keep line breaks between words without forcing layout via innerText.
    const heading=title.cloneNode(true);
    heading.querySelectorAll('br').forEach(br=>br.replaceWith(' '));
    const words=heading.textContent.split(/\s+/);
    if(words.some(w=>w.length>=14))title.classList.add('type-long');
    // Respect authored line breaks and emphasis. In older, plain headings
    // give the last short clause a turn of italic.
    if(title.childNodes.length===1 && title.firstChild.nodeType===3){
      const clause=title.textContent.match(/\s+((?:and|&) [^,]{2,18})$/)
        || title.textContent.match(/,\s+([^,]{2,22})$/);
      if(clause && clause[1].split(/\s+/).length<=4){
        const tail=title.firstChild.splitText(title.textContent.length-clause[1].length);
        const span=document.createElement('span');
        span.className='type-turn';
        tail.replaceWith(span);
        span.append(tail);
      }
    }
  }

  const blocks=[
    '.mod :is(p,li,td,dd,.q)', '.panel .q', '.qs', '.vq', '.patientStem',
    '.fc-s :is(.big,.ans)', '#practiceBody .ask', '#stem', '#explanation',
    '#cardFront', '#cardBack', '.ak-deck', '.td-definition', '.us-quote'
  ].join(',');
  const ignore='script,style,svg,math,figure,code,pre,button,select,textarea,output,[contenteditable],.mono,.src,.study-quantity,sup,sub,mark';
  const quantity=/(?<![\p{L}\p{N}_])\d+(?:[.,]\d+)?(?:[–-]\d+(?:[.,]\d+)?)?[ \u00a0\u202f]?(?:mcg|[µμunmk]?g|[µμunm]?mol|mEq|IU|units?|[kdmµμ]?L|ml|mm\s?Hg|bpm|°[CF]|%|[kM]?Pa|mV|mm|cm)(?:\/(?:kg|dL|mL|L|h|hr|min|day|m²)){0,3}(?![\p{L}\p{N}])/gu;

  function styleText(node){
    const source=node.data;
    if(!/\d/.test(source)||node.parentElement?.closest(ignore))return;
    let start=0;
    const parts=[];
    for(const match of source.matchAll(quantity)){
      if(match.index>start)parts.push(source.slice(start,match.index));
      const span=document.createElement('span');
      span.className='study-quantity';
      span.textContent=match[0];
      parts.push(span);
      start=match.index+match[0].length;
    }
    if(!parts.length)return;
    if(start<source.length)parts.push(source.slice(start));
    node.replaceWith(...parts);
  }
  function decorate(block){
    const walker=document.createTreeWalker(block,NodeFilter.SHOW_TEXT);
    const nodes=[];
    while(walker.nextNode())nodes.push(walker.currentNode);
    nodes.forEach(styleText);
  }
  // In older simulators a live output precedes the range inside its label.
  // The first labelable element then gets the name instead of the slider.
  // Handle both the initial markup and controls replaced by a new case.
  let rangeNumber=0;
  function labelRange(input){
    const label=input.closest('label');
    if(!label || label.htmlFor || label.control?.localName!=='output' || input.labels?.length)return;
    if(!input.id){
      let id;
      do {id='study-range-'+(++rangeNumber);} while(document.getElementById(id));
      input.id=id;
    }
    const output=label.control;
    label.htmlFor=input.id;
    if(!output.hasAttribute('for'))output.htmlFor.add(input.id);
    if(!input.hasAttribute('aria-label') && !input.hasAttribute('aria-labelledby')){
      const name=Array.from(label.childNodes).filter(n=>n!==output && n!==input)
        .map(n=>n.textContent).join(' ').trim().replace(/\s*·$/, '');
      if(name)input.setAttribute('aria-label',name);
    }
  }
  function scan(root){
    if(root.closest(ignore))return;
    if(root.matches('input[type=range]'))labelRange(root);
    else if(root.childElementCount)root.querySelectorAll('label input[type=range]').forEach(labelRange);
    if(root.closest(blocks))decorate(root);
    else root.querySelectorAll(blocks).forEach(decorate);
  }
  // Cards and questions can be mounted after the initial chapter. Only
  // inspect new nodes. Never traverse animated SVGs or poll for changes.
  const watch=new MutationObserver(changes=>{
    watch.disconnect();
    for(const change of changes){
      if(change.target.namespaceURI!=='http://www.w3.org/1999/xhtml')continue;
      for(const node of change.addedNodes){
        if(!node.isConnected)continue;
        if(node.nodeType===1)scan(node);
        else if(node.nodeType===3 && /\d/.test(node.data) && node.parentElement.closest(blocks))styleText(node);
      }
    }
    observe();
  });
  const observe=()=>watch.observe(document.body,{subtree:true,childList:true});
  scan(document.body);
  observe();
})();
