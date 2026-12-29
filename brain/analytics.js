/* Full-page report on the hub route #analytics. Reuse the active pack,
   existing reader and shared theme, including when opened from disk. */
(() => {
  'use strict';
  const api=window.ankingDaily, decks=window.ankingDeckModel, model=window.ankingStats;
  const $=id=>document.getElementById('an-'+id);
  const page=$('page'),body=$('body'),panel=$('detail'),content=$('content'),iso=model.iso;
  const el=(tag,text,cls)=>{
    const e=document.createElement(tag);
    if(text!=null) e.textContent=text;
    if(cls) e.className=cls;
    return e;
  };
  function box(cls,...els) {const e=el('div',null,cls);e.append(...els);return e;}
  const row=(...els)=>box('an-row',...els);
  const help=text=>el('p',text,'an-help');
  const mono=text=>el('span',text,'an-mono');
  function button(text,run,cls='ctl br') {
    const b=el('button',text,cls);
    b.type='button';
    b.onclick=run;
    return b;
  }
  function input(type,value,name) {
    const n=el('input');n.type=type;n.value=value;n.setAttribute('aria-label',name);return n;
  }
  function select(name,options,value,change) {
    const n=el('select');
    n.setAttribute('aria-label',name);
    for (const [k,v] of options) n.add(new Option(v,k));
    n.value=value;
    n.onchange=()=>change(n.value);
    return n;
  }
  const fmt=(d,args={month:'short',day:'numeric'})=>new Date(d*86400000).toLocaleDateString('en-GB',{...args,timeZone:'UTC'});
  const num=n=>n.toLocaleString('en-US');
  const pct=n=>n==null?'—':Math.round(n*100)+'%';
  const speed=n=>n==null?'—':(n/1000).toFixed(1)+' s';
  const cards=n=>num(n)+(n===1?' card':' cards');
  const duration=ms=>ms<60000?Math.round(ms/1000)+'s':ms<3600000?Math.floor(ms/60000)+'m':
    Math.floor(ms/3600000)+'h '+Math.floor(ms/60000)%60+'m';
  const rated=['Again','Hard','Good','Easy','Recalled'];
  const compact=matchMedia('(max-width:640px)');
  const bucketCount=()=>compact.matches?Math.max(4,Math.floor((innerWidth-50)/60)):12;
  const views=['Overview','Activity','Memory','Mastery','Forecast','Compare'];
  let ctx,filter,s,view=views[0],period='30',horizon=30,dimension='subject',generation=0,priorHash='',returnTo=null;
  const targetKey='mbbs_anking_weekly_v1';
  function weeklyGoal() {return Math.max(1,Math.min(7,Number(localStorage.getItem(targetKey))||5));}
  function section(title,note,...children) {
    const b=el('section',null,'an-section');
    b.append(el('h2',title));
    if(note) b.append(help(note));
    b.append(...children);return b;
  }
  function stat(name,value,note='') {
    return box('an-stat',mono(name),el('strong',value),help(note));
  }
  function showDetail(title,...items) {
    $('heading').textContent=title;
    content.replaceChildren(...items);
    if (!panel.open) panel.showModal();
    panel.scrollTop=0;
  }
  function inspect(name,ids,note='') {
    const unique=[...new Set(ids)];
    const available=unique.filter(i=>ctx.cards[i]?.ready);
    showDetail(name,help(note),el('h3',cards(unique.length)+' · '+available.length+' due'));
    if(!unique.length) {
      content.append(help('No individual cards were logged here. Older and synced totals have no card identifiers.'));
      return;
    }
    const actions=row(button('Preview cards',()=>api.previewDeck(unique),'ctl solid'));
    if (available.length) actions.append(button('Review due',()=>{
      const p=decks.plan(available,ctx.metrics,api.policy().allow,25);
      if(p.ids.length) api.studyDeck(ctx.pack.stamp,p.ids,{...p,name:'Focused revision'});
      else showDetail(name,help('These cards are in a paused daily queue or buried with a sibling. Resume Daily review or check again tomorrow.'));
    }));
    content.append(actions,help('Select a card to reveal it in the reader. Focused reviews use the shared schedule.'));
    const more=button('Show more',append);
    let start=0;
    function append() {
      more.remove();
      for (const id of unique.slice(start,start+20)) {
        const c=ctx.cards[id],b=button('',()=>api.previewDeck([id]),'an-line');
        b.append(el('span','#'+id+' · '+c.topic),mono(c.maturity+' · '+pct(c.recall)));
        content.append(b);
      }
      start+=20;
      if (start<unique.length) content.append(more);
    }
    append();
  }
  function bars(rows,action) {
    const host=box('an-bars');
    const high=Math.max(1,...rows.map(r=>r.value));
    for(const r of rows) {
      const b=button('',()=>action?action(r):inspect(r.name,r.ids,r.label),'an-line');
      const bar=el('i');bar.style.width=(r.value/high*100)+'%';
      b.append(el('span',r.name),box('an-track',bar),mono(r.label??num(r.value)));
      host.append(b);
    }
    return host;
  }
  function chart(points,format,domain) {
    // A missing measurement breaks the line. Zero is a real result.
    if (!points.some(p=>p.y!=null)) {
      return box('an-empty',el('strong','No measurements yet'),
        help('Try a wider date range or review a previously studied card to see your recall trend.'));
    }
    const chart=box('an-chart');
    const high=domain || Math.max(1,...points.map(p=>p.y||0));
    const n=points.length;
    chart.style.setProperty('--n',n);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 1000 100');
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-hidden','true');
    let line='',start=true;
    for(const [i,p] of points.entries()) {
      if(p.y==null) { start=true;continue; }
      line+=(start?'M':'L')+(i+.5)*1000/n+' '+(100-p.y*100/high)+' ';
      start=false;
    }
    const path=document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',line);path.setAttribute('vector-effect','non-scaling-stroke');
    svg.append(path);
    chart.append(svg);
    for (const p of points) {
      const note=p.name+' · '+format(p.y)+(p.note?' · '+p.note:'');
      const b=button('',()=>inspect(p.name,p.ids,note),'an-point');
      b.setAttribute('aria-label',note);
      b.title=note;
      if (p.y!=null) {
        const dot=el('i');
        dot.style.bottom=p.y*100/high+'%';b.append(dot);
      }
      b.append(el('strong',format(p.y)),el('span',p.tick));
      chart.append(b);
    }
    return box('an-scroll',chart);
  }
  function insight(text,ids,action) {
    const b=button('',()=>action?action():inspect('Suggested revision',ids,text),'an-insight');
    b.append(el('span',text),mono('→'));
    return b;
  }
  function overview() {
    const st=s.stats,last=s.previous,trend=model.timeline(s,bucketCount());
    const periodDiff=st.rate!=null && last.rate!=null?Math.round(100*(st.rate-last.rate)):null;
    const text=periodDiff==null?'No comparable prior period':!periodDiff?'Unchanged from previous period':(periodDiff>0?'+':'')+periodDiff+' percentage points vs previous period';
    const headline=box('an-feature',box('an-lead',mono('First-try recall'),el('strong',pct(st.rate)),
      help(st.tests?st.hits+' recalled out of '+st.tests+' repeat attempts. '+text+'.':'Repeat a previously studied card to measure recall.')),
      box('an-series',mono('Retention trend'),chart(trend.map(t=>({tick:fmt(t.day),name:fmt(t.day)+' – '+fmt(t.last),y:t.rate,ids:t.ids,note:t.hits+'/'+t.tests+' recalled'})),pct,1)));
    body.append(headline,box('an-split',stat('Ratings',num(st.ratings),s.active+' active days out of '+s.period),
      stat('Recorded time',duration(st.ms),speed(st.speed)+' per timed rating'),stat('Due now',num(s.ready.length),'Current selection · '+cards(s.ids.length))));
    const tips=section('Where to focus','Based on this selection and your current schedule.');
    if (s.ready.length) tips.append(insight(cards(s.ready.length)+' ready. Review due cards before introducing new material.',s.ready));
    const {low}=model.readiness(ctx,s);
    if (low.length) tips.append(insight(cards(low.length)+' below your '+pct(ctx.target)+' recall target. Preview the weakest first.',low.sort((a,b)=>ctx.cards[a].recall-ctx.cards[b].recall)));
    const weak=model.mastery(ctx,s,'chapter').find(x=>x.stats.tests>=5 && x.rate<ctx.target);
    if (weak) tips.append(insight(weak.name+' · '+pct(weak.rate)+' recall across '+weak.stats.tests+' repeat attempts. Revisit the explanations.',weak.ids));
    if (s.remaining && !s.ready.length) tips.append(insight(cards(s.remaining)+' still unseen. Check the pace needed for your exam.',[],()=>switchView('Forecast')));
    if(tips.children.length===2) tips.append(help('No overdue work or clear weak areas in the available records.'));
    body.append(tips);
  }
  function calendar() {
    const end=s.filter.end,start=end-364;
    const frame=box('an-calendar'),grid=box('an-heat'),note=help('');
    const pick=input('date',iso(end),'Inspect calendar day');
    pick.min=iso(start);pick.max=iso(end);
    const cells=[],week=box('an-week');
    grid.tabIndex=0;
    grid.setAttribute('role','slider');
    grid.setAttribute('aria-label','Review day. Arrow keys select a day. Enter opens its cards.');
    grid.setAttribute('aria-valuemin',start);
    grid.setAttribute('aria-valuemax',end);
    const high=Math.max(1,...Array.from({length:365},(_,i)=>s.days.get(start+i)?.ratings||0));
    const header=row(pick,button('Inspect cards',()=>inspectDay(+pick.valueAsNumber/86400000)));
    function inspectDay(d) {
      if(!Number.isInteger(d)||d<start||d>end) return;
      const t=model.range(s.days,d,d);
      inspect(iso(d),s.byDay.get(d)||[],t.ratings+' ratings · '+duration(t.ms)+' recorded · '+pct(t.rate)+' recall');
    }
    function highlight(d) {
      if (!Number.isInteger(d)||d<start||d>end) return;
      pick.value=iso(d);
      const t=model.range(s.days,d,d);
      note.textContent=fmt(d)+' · '+num(t.ratings)+' ratings · '+duration(t.ms)+' · '+pct(t.rate)+' recall';
      cells.forEach((b,i)=>{b.classList.toggle('an-chosen',start+i===d);});
      grid.setAttribute('aria-valuenow',d);
      grid.setAttribute('aria-valuetext',iso(d)+' · '+t.ratings+' ratings');
      week.replaceChildren();
      const first=Math.min(end-6,Math.max(start,d-3));
      for(let x=first;x<first+7;x++) {
        const day=button('',()=>{highlight(x);inspectDay(x);},'an-weekday');
        day.setAttribute('aria-label',iso(x)+' · '+(s.days.get(x)?.ratings||0)+' ratings');
        day.setAttribute('aria-pressed',String(d===x));
        day.append(el('span',fmt(x,{month:'short'})),el('strong',fmt(x,{day:'numeric'})));
        week.append(day);
      }
    }
    pick.onchange=()=>highlight(pick.valueAsNumber/86400000);
    grid.onkeydown=e=>{
      const d=pick.valueAsNumber/86400000;
      if(e.key==='Enter'||e.key===' ') {e.preventDefault();inspectDay(d);return;}
      const delta={ArrowLeft:-7,ArrowRight:7,ArrowUp:-1,ArrowDown:1,Home:start-d,End:end-d}[e.key];
      if(delta!=null){e.preventDefault();highlight(Math.max(start,Math.min(end,d+delta)));}
    };
    grid.onclick=e=>{
      const b=e.target.closest('.an-cell');
      if (!b) return;
      const d=Number(b.dataset.day);
      highlight(d);
      if(!compact.matches)inspectDay(d);
    };
    for(let d=start;d<=end;d++) {
      const n=s.days.get(d)?.ratings||0;
      const b=el('i',null,'an-cell');
      b.title=iso(d)+' · '+n+' ratings';
      b.dataset.day=d;b.setAttribute('aria-hidden','true');
      b.dataset.level=n?Math.ceil(4*Math.sqrt(n/high)):0;
      grid.append(b);cells.push(b);
    }
    highlight(end);
    frame.append(box('an-between',mono(iso(start)),mono('Fewer  →  More'),mono(iso(end))),grid,week,header,note);
    return frame;
  }
  function activity() {
    const t=ctx.today,trend=model.timeline(s,bucketCount());
    const rows=[['Today',t],['This week',t-((t+3)%7)],['This month',t-new Date(t*86400000).getUTCDate()+1],['All recorded time',0]];
    const times=box('an-list');
    for(const [name,start] of rows) {
      const totals=model.range(s.days,start,t);
      times.append(box('an-line',el('span',name),mono(duration(totals.ms)+' · '+num(totals.samples)+' timed')));
    }
    const week=rows[1][1];
    const done=[...s.days].filter(([d,r])=>d>=week&&d<=t&&r.ratings).length;
    const target=select('Weekly study target',Array.from({length:7},(_,i)=>[i+1,(i+1)+' days / week']),weeklyGoal(),v=>{
      localStorage.setItem(targetKey,v);render();
    });
    body.append(section('A year of reviews','365 days ending '+iso(filter.end)+'. Select a day or use the date field. Brighter squares indicate more ratings.',calendar()),
      box('an-split',stat('Streak at range end',s.streak.run+' days','Best through this date · '+s.streak.best+' days'),
        stat('Days without ratings',num(s.period-s.active),'In the selected range, including days before logging.'),
        box('an-stat',mono('This week'),el('strong',done+' / '+weeklyGoal()),target)),
      section('Study time','Calendar totals through today. Only active rating times from 0.5 to 120 seconds are included.',times),
      section('Answering speed','Average time per timed rating for each period. Lower times can reflect easier material.',
        chart(trend.map(d=>({tick:fmt(d.day),name:fmt(d.day)+' – '+fmt(d.last),ids:d.ids,y:d.speed,note:d.samples+' timed ratings'})),speed)));
    const hrs=s.hours.map((bin,i)=>({name:String(4*i).padStart(2,'0')+'–'+String(4*i+4).padStart(2,'0'),
      value:bin.stats.ratings,ids:bin.ids,label:bin.stats.ratings+' · '+pct(bin.stats.tests?bin.stats.hits/bin.stats.tests:null),bin}));
    const best=hrs.filter(r=>r.bin.stats.tests>=5).sort((a,b)=>b.bin.stats.hits/b.bin.stats.tests-a.bin.stats.hits/a.bin.stats.tests)[0];
    body.append(section('Time of day','Local hour · ratings and recall from this device.',bars(hrs),
      help(best?'Highest observed recall among periods with at least five repeat attempts was '+best.name+' ('+best.bin.stats.tests+' attempts).':'Record five repeat attempts in a time window to compare patterns.')),
      section('Rating mix','Local ratings in the selected range. Recalled is the Classic mistake button.',
        bars(s.ratings.map((ids,i)=>({name:rated[i],ids,value:ids.length})))));
  }
  function memory() {
    const curve=model.curve(ctx,s).filter((p,i)=>!compact.matches || [0,2,4,5,7].includes(i));
    if(curve.length) body.append(section('Forgetting curve','Estimated mean recall from today with no further ratings. Select a point to see cards below your target at that time.',
      chart(curve.map(p=>({name:fmt(ctx.today+p.offset),tick:p.offset?'+'+p.offset+'d':'Now',ids:p.below,y:p.mean,note:cards(p.below.length)+' below target'})),pct,1)));
    else body.append(help('Rate cards using FSRS to see memory estimates for this selection.'));
    const charts=box('an-pair');
    for (const [name,groups] of Object.entries(model.memory(ctx,s))) {
      const text={Maturity:'Young reviews have intervals under 21 days. Mature cards have intervals of 21 days or more.',
        Difficulty:'Higher values indicate more difficult cards.','Stability (days)':'Estimated days until recall falls to 90% after review.',
        'Recall probability':'Estimated chance of remembering each card today.'}[name];
      charts.append(section(name,text,bars(groups.map(g=>({...g,value:g.ids.length})))));
    }
    body.append(charts);
    const ids=s.ids.filter(id=>ctx.cards[id].leech).sort((a,b)=>ctx.cards[b].misses-ctx.cards[a].misses);
    const leeches=section('Repeated misses','Leeches have at least '+ctx.config[6]+' recorded misses. Ranked by lifetime misses in the current schedule.');
    if(ids.length) leeches.append(button('Revise '+cards(ids.length),()=>api.inspect(ids),'ctl solid'),
      bars(ids.slice(0,12).map(id=>({name:'#'+id+' · '+ctx.cards[id].topic,ids:[id],value:ctx.cards[id].misses}))));
    else leeches.append(help('No cards have reached this threshold.'));
    body.append(leeches);
  }
  function mastery() {
    const picker=select('Group by',[['subject','Subject'],['chapter','Chapter'],['topic','Topic']],dimension,v=>{dimension=v;render();});
    const groups=model.mastery(ctx,s,dimension);
    const query=input('search','','Search groups');query.placeholder='Find a '+dimension;
    const table=box('an-table');
    function draw() {
      const rows=groups.filter(g=>g.name.toLowerCase().includes(query.value.toLowerCase()));
      table.replaceChildren();
      if(!rows.length) {
        table.append(help('No matching groups.'),button('Reset',()=>{query.value='';reset();}));
        return;
      }
      let start=0;
      const more=button('Show more',append);
      function append() {
        more.remove();
        for (const g of rows.slice(start,start+20)) {
          const note=g.seen+'/'+g.ids.length+' studied · '+g.ready+' due · '+g.stats.tests+' local repeat attempts';
          const b=button('',()=>inspect(g.name,g.ids,note),'an-group');
          const bar=el('i');bar.style.width=pct(g.coverage);
          b.append(box('',el('strong',g.name),help(note),box('an-track',bar)),
            box('',mono('Recall'),el('strong',pct(g.rate))),box('',mono('Estimated'),el('strong',pct(g.estimate))));
          table.append(b);
        }
        start+=20;
        if(start<rows.length)table.append(more);
      }
      append();
    }
    query.oninput=draw;draw();
    body.append(section('Mastery by '+dimension,'Lowest measured recall first. Bars show coverage today. Shared cards count once within each group. Estimates use current FSRS states.',row(picker,query),table));
    const compare=section('QBank and recall','Finalized local answers and first-try recall on the closest matching cards during this period. Matches use shared terms. A question may share cards with another question.');
    const pairs=s.questions.filter(q=>q.card.tests);
    if(!s.questions.length) compare.append(help('No matching submitted answers yet. Unanswered questions and unfinished timed blocks are excluded.'));
    else {
      const attempts=pairs.reduce((t,q)=>t+q.tries,0);
      const hits=pairs.reduce((t,q)=>t+q.correct,0);
      const unique=[...new Set(pairs.flatMap(q=>q.ids))];
      const repeat=unique.reduce((t,id)=>t+(s.byId.get(id)?.tests||0),0);
      const recalled=unique.reduce((t,id)=>t+(s.byId.get(id)?.hits||0),0);
      compare.append(help(pairs.length+' of '+s.questions.length+' linked questions have repeat reviews. '+(attempts?
        'Question accuracy '+pct(hits/attempts)+' ('+attempts+' attempts). Card recall '+pct(recalled/repeat)+' ('+repeat+' attempts).':'')));
      let start=0;
      const more=button('Show more questions',append);
      function append() {
        more.remove();
        for(const q of s.questions.slice(start,start+12)) {
          const note=q.correct+'/'+q.tries+' correct · '+q.card.hits+'/'+q.card.tests+' recalled';
          const b=button('',()=>inspect(q.ref,q.ids,note),'an-line');
          b.append(el('span',q.ref),mono('QBank '+pct(q.correct/q.tries)+' · Cards '+pct(q.card.tests?q.card.hits/q.card.tests:null)));
          compare.append(b);
        }
        start+=12;if(start<s.questions.length) compare.append(more);
      }
      append();
    }
    body.append(compare);
  }
  function forecast() {
    const picker=select('Forecast length',[7,30,90,365].map(n=>[n,n+' days']),horizon,v=>{horizon=+v;render();});
    const points=[],step=Math.ceil(horizon/bucketCount());
    for(let i=1;i<=horizon;i+=step) {
      const end=Math.min(i+step-1,horizon);
      const ids=s.due.slice(i,end+1).flat();
      points.push({name:iso(ctx.today+i)+' – '+iso(ctx.today+end),ids,y:ids.length,tick:fmt(ctx.today+i)});
    }
    const total=points.reduce((n,p)=>n+p.y,0);
    const peak=Math.max(...s.due.slice(1,horizon+1).map(a=>a.length));
    const {exam,left,goal,low,onTrack}=model.readiness(ctx,s);
    const status=exam && left>0 ? (onTrack===null?'Pace unknown':onTrack?'On pace for coverage':'Behind coverage pace') : left===0?'Exam day':'Coverage outlook';
    body.append(section('Scheduled reviews','Next due date per card, starting tomorrow. Includes active mistakes. Future ratings can change the counts.',
      picker,el('h3',cards(total)+' · '+duration(total*ctx.activity.seconds*1000)+' estimated'),
      chart(points,num),help('Peak day · '+cards(peak)+'. Due today or earlier · '+cards(s.due[0].length)+'.')),
      section('Exam preparation','Use this as a coverage and recall estimate. It does not predict an exam score.',
        el('h3',status),help(exam?iso(exam)+' · '+(left>0?left+' days left. Aim for '+goal+' new cards per day.':left===0?'Exam day.':'This date has passed.'):'Set an exam date in Daily review or choose a deck with an exam date.'),
        box('an-split',stat('Covered',pct(s.ids.length?s.seen.length/s.ids.length:null),cards(s.remaining)+' unseen'),
          stat('Recall now',pct(s.mean),cards(s.rated.length)+' with memory estimates'),stat('Due now',num(s.ready.length),'Target recall · '+pct(ctx.target))),
        help('At '+s.pace.toFixed(2)+' new cards per calendar day logged locally in this period, '+(!s.remaining?'all cards have been seen.':
          s.finish?'first-pass coverage is projected for '+iso(s.finish)+'.':'there is no completion estimate yet. Study some new cards to establish a pace.')),
        ...(low.length?[insight(cards(low.length)+' below the recall target.',low)]:[])));
  }
  let compareType='period',a='',b='',custom=null;
  function comparison() {
    const other=compareType==='period';
    const choices=compareType==='subject'?[...ctx.index.options.subject]:ctx.decks.map(d=>[d.id,d.deck.name]);
    const left={...filter},right={...filter};
    if(other) Object.assign(right,custom||{start:filter.start-s.period,end:filter.start-1});
    else {
      if(!a) a=choices[0]?.[0];if(!b)b=choices[1]?.[0];
      left[compareType]=a;right[compareType]=b;
    }
    return {left,right,choices,other};
  }
  function compare() {
    const type=select('Compare by',[['period','Study periods'],['subject','Subjects'],['deck','Decks']],compareType,v=>{compareType=v;a=b='';custom=null;render();});
    const {left,right,choices,other}=comparison();
    const area=section('Side by side','The top filters apply to both selections. Comparing a subject or deck replaces that filter on each side.',type);
    body.append(area);
    if(!other && choices.length<2) {area.append(help('Two available '+compareType+'s are needed for comparison.'));return;}
    const two=box('an-pair');
    for(const [i,f] of [left,right].entries()) {
      const snap=model.snapshot(ctx,f),t=snap.stats;
      const head=other?mono(iso(f.start)+' – '+iso(f.end)):select(i?'Second selection':'First selection',choices,f[compareType],v=>{if(i)b=v;else a=v;render();});
      const column=box('an-col',head);
      for(const [name,v] of [['Ratings',num(t.ratings)],['First-try recall',pct(t.rate)],['Repeat attempts',t.tests],['Active days',snap.active],['Study time',duration(t.ms)],['Average time',speed(t.speed)],['New cards',t.fresh]]) {
        column.append(box('an-line',el('span',name),mono(String(v))));
      }
      column.append(button('Explore reviewed cards',()=>inspect('Reviewed cards',[...snap.byId.keys()],iso(f.start)+' – '+iso(f.end))));
      two.append(column);
    }
    if(other) area.append(dates(right.start,right.end,(start,end)=>{custom={start,end};render();},'Comparison'));
    area.append(two);
  }
  function dates(start,end,change,prefix='Report') {
    const from=input('date',iso(start),prefix+' start'),to=input('date',iso(end),prefix+' end');
    from.max=to.max=iso(ctx.today);from.min=to.min='1970-01-01';
    const apply=button('Apply dates',()=>{
      const x=from.valueAsNumber/86400000,y=to.valueAsNumber/86400000;
      if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>y||y>ctx.today) {
        from.setCustomValidity('Choose a start date on or before the end date, through today.');from.reportValidity();return;
      }
      from.setCustomValidity('');change(x,y);
    });
    from.oninput=to.oninput=()=>from.setCustomValidity('');
    return row(mono(prefix),from,mono('to'),to,apply);
  }
  function reset() {
    period='30';
    filter={subject:'',chapter:'',deck:'',tag:'',start:ctx.today-29,end:ctx.today};
    custom=null;drawFilters();render();
  }
  function drawFilters() {
    const opts=ctx.index.options;
    const host=$('filters');
    const expanded=host.querySelector('details')?.open ?? !matchMedia('(max-width:760px)').matches;
    host.replaceChildren();
    const panelFilters=el('details','','an-scope');
    panelFilters.open=expanded;
    const summary=el('summary','Filters');
    const caption=el('span','','an-mono');
    caption.id='an-scope-caption';
    summary.append(caption);
    const area=box('an-options');
    for (const [key,name,items] of [['subject','Subjects',opts.subject],['chapter','Chapters',opts.chapter],
      ['deck','Decks',ctx.decks.map(x=>[x.id,x.deck.name])]]) {
      const control=select(name,[['','All '+name.toLowerCase()],...items],filter[key],v=>{filter[key]=v;render();});
      area.append(control);
    }
    const tag=button(filter.tag||'All tags',()=>{
      const query=input('search','','Find tags');query.placeholder='Search all tag paths';
      const list=box('an-list');
      function choose(value){filter.tag=value;panel.close();drawFilters();render();}
      function search() {
        list.replaceChildren();
        const results=[...opts.tag.keys()].filter(t=>t.toLowerCase().includes(query.value.toLowerCase()));
        let start=0;
        const more=button('Show more',append);
        function append() {
          more.remove();
          for(const name of results.slice(start,start+30))list.append(button(name,()=>choose(name),'an-line'));
          start+=30;
          if(start<results.length)list.append(more);
        }
        append();
        if (!results.length) list.append(help('No tags match. Choose all tags to reset.'));
      }
      query.oninput=search;search();
      showDetail('AnKing tags',query,button('All tags',()=>choose('')),list);
      query.focus();
    },'an-tag');
    tag.title=filter.tag||'All tags';
    area.append(tag,select('Report period',[['7','Last 7 days'],['30','Last 30 days'],['90','Last 90 days'],['365','Last year'],['all','All recorded days'],['custom','Custom dates']],period,v=>{
      period=v;custom=null;
      if (period!=='custom') {
        filter.end=ctx.today;
        filter.start=v==='all'?Math.min(ctx.today,...ctx.activity.days.keys(),...new Set(ctx.events.map(e=>e.day))):ctx.today-Number(v)+1;
      }
      drawFilters();render();
    }),button('Reset',reset));
    panelFilters.append(summary,area);
    if(period==='custom')panelFilters.append(dates(filter.start,filter.end,(start,end)=>{filter.start=start;filter.end=end;custom=null;render();}));
    host.append(panelFilters);
  }
  function switchView(name) {
    view=name;
    render();
    if ($('nav').getBoundingClientRect().top <= page.getBoundingClientRect().top+2) {
      page.scrollTop+=body.getBoundingClientRect().top-$('nav').getBoundingClientRect().bottom-24;
    }
  }
  function render() {
    s=model.snapshot(ctx,filter);
    $('date').textContent=iso(filter.start)+' – '+iso(filter.end);
    const selected=[filter.subject,filter.chapter,filter.deck,filter.tag].filter(Boolean).length;
    $('scope-caption').textContent=(selected ? selected+' active' : 'All cards')+' · '+s.period+' days';
    for (const b of $('nav').children) b.setAttribute('aria-pressed',String(b.textContent===view));
    body.replaceChildren();
    const history=s.global?'Unfiltered activity uses saved daily totals across packs and synced devices.':
      'Filtered activity uses detailed reviews on this device and current card membership.';
    if (!ctx.pack) body.append(row(help('Load the local AnKing pack to explore cards and memory estimates.'),button('Load pack',api.settings)));
    if (!s.ids.length && !s.global) {
      body.append(row(help('No cards match this combination.'),button('Clear filters',reset)));
      if(view!=='Compare')return;
    }
    const paint={Overview:overview,Activity:activity,Memory:memory,Mastery:mastery,Forecast:forecast,Compare:compare};
    paint[view]();
    body.append(box('an-notes',help(history+' Dates filter past activity. Memory, mastery coverage and schedules reflect the current pack.'),
      help('Detailed ratings, card links and hour of study are stored on this device from this update. '+
        (ctx.first==null?'No detailed ratings yet.':'Earliest detailed rating in this pack · '+iso(ctx.first)+'.'))));
  }
  function message(text) {
    $('status').textContent=text;$('status').hidden=!text;
  }
  async function load() {
    const mine=++generation;
    $('export').disabled=true;
    try {
      const warnings=[];
      const history=await api.historyEvents().catch(()=>({rows:[],logFailed:true}));
      if(history.logFailed)warnings.push('Some local review details could not be saved or read.');
      const pack=await api.library();
      const state=api.read(),fs=api.scheduler(),today=api.today();
      const config=fs.prefs(state),engine=await fs.scheduler(state);
      const normal=pack?api.schedule():{};
      const index=pack?decks.catalog(pack,window.BRAIN,pack.errors):{options:{subject:new Map(),chapter:new Map(),tag:new Map()},sets:{subject:new Map(),chapter:new Map()}};
      const metrics=pack?decks.states(pack,normal,state,fs,engine,today,Date.now()):[];
      const cards=pack?model.currentCards(pack,metrics,normal,fs,state,today):[];
      const active=pack?decks.definitions().filter(x=>!decks.different(x.deck,pack.stamp)):[];
      const events=history.rows.filter(e=>pack && e.pack===pack.stamp && cards[e.id]);
      const questions=pack?await api.linkOutcomes(history.rows.filter(e=>e.ref)).catch(()=>{warnings.push('QBank linking is unavailable.');return [];}):[];
      if(pack?.unavailable)warnings.push('Mistake matching is unavailable. Reconnect and reload to include those cards.');
      if(mine!==generation||!page.open)return;
      const memo=new Map();
      ctx={pack,state,fs,today,config,target:config[2]/100,engine,metrics,cards,index,events,questions,
        first:events.reduce((d,e)=>d==null?e.day:Math.min(d,e.day),null),activity:api.activity(state,today),decks:active,
        deckIds(id) {
          const item=active.find(x=>x.id===id);
          if(!item)return new Set();
          if(!memo.has(id))memo.set(id,new Set(decks.matches(item.deck,index,metrics,pack.stamp)));
          return memo.get(id);
        }};
      $('nav').replaceChildren(...views.map(name=>button(name,()=>switchView(name),'ctl')));
      if(!filter || filter.deck&&!active.some(x=>x.id===filter.deck))reset();
      else {drawFilters();render();}
      message(warnings.join(' '));$('export').disabled=false;
    } catch(e) {
      if (mine!==generation)return;
      console.error(e);
      message('Unable to read analytics. Check browser storage and reload this page.');
      body.replaceChildren(button('Retry',load));
    }
  }
  $('export').onclick=()=>{
    showDetail('Export report',help('Uses the active filters. Reports contain study metrics and group names. Card text, images and answer choices stay on this device.'),
      row(...['PDF','CSV','JSON'].map(type=>button(type,async e=>{
        const btn=e.currentTarget;btn.disabled=true;
        try {await window.ankingExport(ctx,s,type,view==='Compare'?comparison():null);}
        catch(err){console.error(err);content.append(help('Export failed. Try a shorter date range.'));}
        finally{btn.disabled=false;}
      }))));
  };
  $('close').onclick=()=>panel.close();
  $('theme').onclick=()=>{
    document.querySelector('#btn-theme button[value="'+(document.documentElement.dataset.theme==='dark'?'arrakis':'dark')+'"]').click();
    theme();
  };
  function theme() {$('theme').textContent=document.documentElement.dataset.theme==='dark'?'Arrakis':'NYC';}
  function openPage() {
    page.showModal();page.scrollTop=0;theme();message('Reading study history…');
    $('back').textContent=document.getElementById('daily-review')?.open?'← Daily review':'← Study hub';
    load();
  }
  function leave() {
    generation++;
    if(panel.open)panel.close();
    if(page.open)page.close();
    ctx=s=filter=null;
    view='Overview';
    body.replaceChildren();$('filters').replaceChildren();$('nav').replaceChildren();
    returnTo?.focus({preventScroll:true});
  }
  function route() {
    if(location.hash==='#analytics') {
      if (!page.open)openPage();
    } else if(page.open)leave();
  }
  document.querySelectorAll('a[href="#analytics"]').forEach(link=>link.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    priorHash=location.hash;returnTo=link;
  }));
  $('back').onclick=()=>{
    history.replaceState(history.state,'',location.href.split('#')[0]+priorHash);
    leave();
    dispatchEvent(new Event('hashchange'));
  };
  page.oncancel=e=>{e.preventDefault();$('back').click();};
  compact.addEventListener('change',()=>{if(page.open && ctx)render();});
  addEventListener('hashchange',route);
  for (const event of ['anking:pause','hubsync:changed']) addEventListener(event,()=>{
    if(page.open && !document.querySelector('dialog.ak[open]')) {if(panel.open)panel.close();load();}
  });
  addEventListener('storage',e=>{
    if(!page.open)return;
    if(e.key==='pharma_theme')theme();
    if(e.key?.startsWith('mbbs_anking_'))load();
  });
  route();
})();
