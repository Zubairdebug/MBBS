/* Extend the chapter's own oral exam. The chapter still owns its questions,
   scoring, shuffle, keyboard controls, flags and mistake notebook. */
(() => {
  'use strict';
  const moduleNumber = value => Number(String(value).replace(/^m/, ''));
  function questions(chain, cards) {
    return (chain.steps || chain.s).map(step => {
      if (typeof step === 'string') {
        const card = cards.find(c => c.id === step);
        return {q:card.q, answer:card.a, m:moduleNumber(card.m)};
      }
      const m = moduleNumber(chain.m);
      if (Array.isArray(step)) return {q:step[0], answer:step[1], m};
      // The NSAID chapter shuffles a keyed-first source array for display.
      const key = step.a ?? 0;
      const alternatives = step.o.filter((o,i) => i !== key && o[1])
        .sort((a,b) => b[1].length - a[1].length);
      return {q:step.q, m, answer:step.w, choice:step.o[key][0], alternatives, src:step.src};
    });
  }

  // Make a short completion question from the model response itself. Keep
  // numbers, punctuation and units intact. Prefer a term in the keyed choice.
  const term = /[\p{L}][\p{L}\p{M}\d-]*/gu;
  const skip = new Set(('about after again against also another because before between both could during each either first from have into more most other should their there these they this those through under very what when where which while with would your').split(' '));
  function foundation(answer, choice = '') {
    const line = answer.split(/(?<=[.!?])\s+|\n/)[0];
    const words = new Set(choice.toLowerCase().match(term));
    const score = s => (words.has(s.toLowerCase()) ? 20 : 0) + Math.min(s.length,14);
    const candidates = (line.match(term) || []).filter(s => s.length >= 4 && !skip.has(s.toLowerCase()));
    const target = candidates.sort((a,b) => score(b) - score(a))[0];
    if (!target || line.length < target.length + 8) return null;
    const prompt = line.replace(term, s => s.toLowerCase() === target.toLowerCase() ? '____' : s);
    return {prompt, target};
  }

  // Keep first-pass errors even when the chapter allows a correction.
  // A second pass is a separate oral self-check, never another scored attempt.
  function round(chain, cards) {
    const steps = questions(chain, cards);
    const misses = new Map();
    return {
      chain, steps, misses, defences:new Map(),
      miss(i, count = (misses.get(i) || 0) + 1) {
        misses.set(i, Math.max(misses.get(i) || 0, count));
      },
      revision() {
        return [...misses.keys()].sort((a,b) => misses.get(b) - misses.get(a) || a - b);
      }
    };
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {round, foundation};
    return;
  }
  const deck = typeof VIVA !== 'undefined' ? VIVA : window.__nsaid?.VIVA;
  if (!deck?.length) return;
  const cards = typeof CARDS !== 'undefined' ? CARDS : [];
  const byId = id => document.getElementById(id);
  function plain(value) {
    const template = document.createElement('template');
    template.innerHTML = String(value || '').replace(/<br\s*\/?>|<\/p>/gi, ' ');
    return template.content.textContent.replace(/\s+/g,' ').trim();
  }
  function node(tag, text, cls) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function button(label, action, primary = false) {
    const b = node('button',label,'read-btn' + (primary ? ' read-primary' : ''));
    b.type = 'button';
    b.onclick = e => { e.stopPropagation(); action(b); };
    return b;
  }
  function lesson(step) {
    const a = node('a','Review module ' + step.m + ' ↗','va-link');
    a.href = '#m' + step.m;
    return a;
  }
  function cue(title) {
    const box = node('div','','viva-guide');
    box.append(node('strong',title,'va-label'));
    return box;
  }
  function reveal(box, label, answer, after) {
    box.append(button(label, b => {
      const text = node('div',answer,'va-response');
      text.tabIndex = -1;
      b.replaceWith(text);
      if (after) after();
      text.focus({preventScroll:true});
    }));
  }

  function help(run, i, onReveal) {
    const step = run.steps[i], n = run.misses.get(i);
    const gap = foundation(plain(step.answer),plain(step.choice));
    const box = cue(n > 1 ? 'Revisit the foundation' : 'Foundation check');
    if (gap) {
      const hint = n > 1 ? ' It starts with “' + gap.target[0] + '”.' : '';
      box.append(node('p','Say the missing term aloud.' + hint), node('p',gap.prompt,'va-prompt'));
      reveal(box,'Check the term',gap.target,onReveal);
    } else {
      box.append(node('p','Give the shortest answer you can, then explain it.'),node('p',plain(step.q),'va-prompt'));
      reveal(box,'Check the answer',plain(step.choice || step.answer),onReveal);
    }
    if (n > 1) box.append(lesson(step));
    return box;
  }

  function followUp(run, i) {
    const step = run.steps[i];
    const linked = i > 0 && !run.misses.has(i-1);
    const compare = linked && i > 1 && !run.misses.has(i-2) && step.alternatives?.length > 1;
    const box = cue(compare ? 'Follow-up · compare two alternatives' : 'Follow-up · defend your answer');
    if (step.alternatives?.length) {
      const alternatives = step.alternatives.slice(0,compare ? 2 : 1);
      const task = compare ? 'Which alternative would you rule out first? Give a reason for ruling out each one.' :
        linked ? 'Use a clue from the case or the mechanism to explain why this alternative falls short.' :
        'Why would you rule out this alternative?';
      const prompt = alternatives.map(([option],j) => (compare ? (j+1) + '. ' : '') + plain(option)).join('\n');
      const answer = alternatives.map(([,why],j) => (compare ? (j+1) + '. ' : '') + plain(why)).join('\n');
      box.append(node('p',task),node('p',prompt,'va-prompt'));
      reveal(box,'Compare my reasoning',answer,() => {
        box.append(button('Practise this again', b => {
          run.defences.set(i,{task,prompt,answer});
          run.miss(i,1);
          b.replaceWith(node('span','Added to this round’s revision.'));
        }));
      });
    } else {
      box.append(node('p',linked ? 'Connect this answer to your previous one. What explains the link?' :
        'Which detail in the case supports your answer?'));
    }
    return box;
  }

  function recap(run) {
    const order = run.revision();
    const box = cue('Round feedback');
    if (!order.length) {
      box.append(node('p','No steps marked for review. Try explaining the whole case without the prompts.'));
      return box;
    }
    const first = run.steps[order[0]];
    box.append(node('p','Start with step ' + (order[0] + 1) + '. ' + plain(first.q),'va-prompt'));
    box.append(button('Retry missed only (' + order.length + ')', b => retry(run,order,b),true),lesson(first));
    return box;
  }

  // A modal keeps the original answers out of view during oral recall.
  function retry(run, order, opener) {
    const dialog = node('dialog','','read-panel va-retry');
    dialog.setAttribute('aria-label','Viva revision');
    const close = button('Return to viva',() => dialog.close());
    const body = node('div','','viva-guide');
    dialog.append(close,body);
    document.body.append(dialog);
    dialog.onclose = () => { dialog.remove(); opener.focus({preventScroll:true}); };
    dialog.addEventListener('keydown',e => e.stopPropagation());
    const pending = [];
    let pos = 0;
    function draw() {
      const label = node('strong',pos === order.length ? 'Revision complete' :
        'Oral retry · ' + (pos + 1) + ' of ' + order.length,'va-label');
      label.tabIndex = -1;
      body.replaceChildren(label);
      if (pos === order.length) {
        body.append(node('p','Recalled independently · ' + (order.length - pending.length) + ' of ' + order.length));
        for (const i of pending) {
          const a = lesson(run.steps[i]);
          a.onclick = () => dialog.close();
          body.append(node('p',plain(run.steps[i].q)),a);
        }
        if (pending.length) body.append(button('Retry remaining (' + pending.length + ')',() => {
          order = pending.splice(0);
          pos = 0;
          draw();
        }));
      } else {
        const step = run.steps[order[pos]];
        const defence = run.defences.get(order[pos]);
        const choice = plain(step.choice), model = plain(step.answer);
        const answer = choice && !model.includes(choice) ? choice + '\n' + model : model;
        if (run.local) body.append(node('strong','[BD Practice] · Prof Viva','va-label'));
        body.append(node('p',plain(run.chain.st || run.chain.q)),node('p',plain(step.q),'va-prompt'));
        if (defence) body.append(node('p',defence.task),node('p',defence.prompt,'va-prompt'));
        body.append(node('p','Answer aloud before checking the model response.'));
        reveal(body,'Check my answer',defence ? answer + '\n' + defence.answer : answer,() => {
          const source = step.src || run.chain.src;
          if (source) body.append(node('p',plain(source),'va-source'));
          body.append(button('Got it',() => { pos++; draw(); },true),
            button('Still unsure',() => { pending.push(order[pos++]); draw(); }));
        });
      }
      dialog.scrollTop = 0;
      label.focus({preventScroll:true});
    }
    dialog.showModal();
    draw();
  }

  // The chapters redraw their own panels after clicks AND number-key answers.
  // Observe only replacement of panel children, never the whole lesson.
  function watch(panel, render) {
    if (!panel) return;
    const observer = new MutationObserver(update);
    function update() {
      observer.disconnect();
      render(panel);
      observer.observe(panel,{childList:true});
    }
    update();
  }

  function choices(panel) {
    let run;
    panel.addEventListener('click', e => {
      if (e.target.closest('[data-vs],[data-vx="again"],[data-vx="list"]')) run = null;
    },true);
    watch(panel, el => {
      const id = el.querySelector('[data-vf]')?.dataset.vf;
      const chain = deck.find(v => v.id === id);
      if (!chain || el.querySelector('.viva-guide')) return;
      if (run?.chain !== chain) run = round(chain,cards);
      const again = el.querySelector('[data-vx="again"]');
      if (again) {
        again.parentElement.before(recap(run));
        return;
      }
      const i = parseInt(el.querySelector('.meta .mono')?.textContent,10) - 1;
      if (!run.steps[i]) return;
      const wrong = el.querySelectorAll('[data-vp].wrong');
      if (wrong.length) run.miss(i,wrong.length);
      const next = el.querySelector('[data-vx="next"]');
      if (next) {
        if (!run.misses.has(i)) next.before(followUp(run,i));
        else next.before(node('p','You corrected this step. It will return in the end-of-round review.','va-corrected'));
      } else if (wrong.length) {
        wrong[wrong.length - 1].after(help(run,i));
      }
    });
  }

  // ANS chains already have a spoken self-rating and a chapter-specific hint.
  function spokenCards(panel) {
    let run, i = 0;
    panel.addEventListener('click',e => {
      const action = e.target.closest('[data-do]')?.dataset.do;
      if (action === 'vmiss') run?.miss(i);
      if (action === 'another') run = null;
    },true);
    byId('oral').addEventListener('change',() => { run = null; },true);
    byId('vreset')?.addEventListener('click',() => { run = null; },true);
    watch(panel,el => {
      const chain = deck.find(v => v.id === byId('oral').value);
      if (!chain || el.querySelector('.viva-guide')) return;
      if (run?.chain !== chain) run = round(chain,cards);
      const another = el.querySelector('[data-do="another"]');
      if (another) return another.before(recap(run));
      i = Number(el.querySelector('small')?.textContent.match(/(\d+)\s*\//)?.[1]) - 1;
      const speak = el.querySelector('[data-do="speak"]');
      if (!speak || !run.steps[i]) return;
      if (run.misses.has(i)) speak.before(help(run,i));
      else if (i > 0) speak.before(node('p','Follow-up · connect your answer to the previous step before you check.','va-corrected'));
    });
  }

  // Keep local Prof material and the standard oral rounds in separate panels.
  function spokenPairs(panel, list) {
    let run;
    panel.addEventListener('change',e => { if (e.target.matches('select')) run = null; },true);
    watch(panel, el => {
      const chain = list[el.querySelector('select')?.selectedIndex];
      const response = el.querySelector('.response');
      const forward = response?.querySelector('[data-a="forward"]');
      const i = Number(el.querySelector('.micro')?.textContent.match(/(\d+)\s*\//)?.[1]) - 1;
      if (!chain || !forward || !chain.s[i] || response.querySelector('.viva-guide')) return;
      if (run?.chain !== chain || i === 0) run = round(chain,cards);
      run.local = el.id === 'p-oral';
      const grade = cue('How did your spoken answer compare?');
      forward.hidden = true;
      function rate(correct) {
        const model = response.querySelector('p');
        if (!correct) {
          run.miss(i);
          model.hidden = true;
        }
        const guide = correct ? followUp(run,i) : help(run,i,() => { model.hidden = false; });
        grade.replaceWith(guide);
        if (i === run.steps.length-1) guide.after(recap(run));
        forward.hidden = false;
        guide.tabIndex = -1;
        guide.focus({preventScroll:true});
      }
      grade.append(button('Got it',() => rate(true)),button('Needs work',() => rate(false)));
      forward.parentElement.before(grade);
    });
  }

  function respiratory(panel) {
    // Respiratory retains answered steps when moving between cases.
    const rounds = new Map();
    let answered = false;
    panel.addEventListener('click',e => {
      answered = !!e.target.closest('#oral .answer');
      if (e.target.closest('#next')?.textContent.includes('Start over')) rounds.clear();
    },true);
    watch(panel,el => {
      const select = el.querySelector('#chain');
      const chain = deck.find(v => select?.selectedOptions[0]?.textContent.endsWith(v.t));
      const retryButton = el.querySelector('#retryViva');
      if (!chain || !retryButton || el.querySelector('.viva-guide')) return;
      if (!rounds.has(chain)) rounds.set(chain,round(chain,cards));
      const run = rounds.get(chain);
      const i = chain.s.findIndex(step => plain(step.q) === plain(el.querySelector('.ask')?.textContent));
      if (i < 0) return;
      const wrong = el.querySelector('.answer.wrong');
      if (wrong) run.miss(i,answered ? undefined : 1);
      answered = false;
      retryButton.before(wrong ? help(run,i) : followUp(run,i));
      if (i === run.steps.length-1) retryButton.after(recap(run));
    });
  }

  if (typeof ORAL !== 'undefined' && Array.isArray(ORAL)) {
    spokenPairs(byId('p-viva'),ORAL);
    spokenPairs(byId('p-oral'),deck);
  } else if (deck[0].steps) spokenCards(byId('examiner'));
  else if (byId('practiceBody')) respiratory(byId('practiceBody'));
  else choices(byId('p-viva') || byId('vx'));
})();
