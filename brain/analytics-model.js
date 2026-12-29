/* Calendar arithmetic uses the same local day numbers as the AnKing reader. */
(() => {
  'use strict';
  const DAY=86400000;
  const iso=d=>new Date(d*DAY).toISOString().slice(0,10);
  const ratio=(a,b)=>b?a/b:null;
  const blank=()=>({ratings:0,fresh:0,tests:0,hits:0,samples:0,ms:0});
  const inc=(total,x)=>{ for(const k of Object.keys(total)) total[k]+=x[k]||0; };
  function record(t,e) {
    t.ratings++;
    if(e.fresh) t.fresh++;
    if(e.test) {t.tests++;t.hits+=Number(e.rating!==1);}
    if(e.ms) {t.samples++;t.ms+=e.ms;}
  }
  function range(days,start,end) {
    const t=blank();
    for(const [day,x] of days) if(day>=start && day<=end) inc(t,x);
    return {...t,rate:ratio(t.hits,t.tests),speed:ratio(t.ms,t.samples)};
  }
  function streak(days,end) {
    let last,run=0,best=0;
    for(const d of [...days.keys()].filter(d=>d<=end && days.get(d).ratings).sort((a,b)=>a-b)) {
      run=last===d-1?run+1:1;
      best=Math.max(best,run);
      last=d;
    }
    return {run:last>=end-1?run:0,best};
  }
  function weekStart(d) {return d-((d+3)%7);}
  function currentCards(pack,metrics,normal,fs,state,today) {
    const records=fs.rows(state,pack.stamp);
    const mistakes=new Map(pack.cards.map(c=>[c.id,fs.mistake(c,c,records,today)]));
    return pack.catalog.map(c=>{
      const id=c.id,m=metrics[id],r=records.get(id),base=normal[id],miss=mistakes.get(id);
      const seen=m.flags.has('seen');
      const due=Math.min(base?.due??Infinity,miss && !miss.control && miss.status!=='Mastered'?miss.due||today:Infinity);
      const interval=r?.[9] ?? base?.ivl ?? 0;
      const maturity=!seen?'New':(r?r[5]!==2:interval<=1)?'Learning':interval<21?'Young':'Mature';
      return {id,seen,due,ready:m.flags.has('due'),maturity,recall:m.recall,difficulty:m.difficulty,
        stability:r?.[3],row:r,leech:m.flags.has('leech'),misses:r?.[11]??base?.lapses??0,
        topic:c.topic?.replaceAll('_',' ')||'Unsorted'};
    });
  }
  function selectIds(ctx,filter) {
    const {index,cards}=ctx;
    const deck=filter.deck?ctx.deckIds(filter.deck):null;
    const subject=filter.subject && index.sets.subject.get(filter.subject);
    const chapter=filter.chapter && index.sets.chapter.get(filter.chapter);
    return cards.filter(({id})=>(!filter.subject||subject?.has(id)) && (!filter.chapter||chapter?.has(id)) &&
      (!filter.deck||deck?.has(id)) && (!filter.tag||index.cards[id].tags.some(t=>t===filter.tag || t.startsWith(filter.tag+'::')))).map(c=>c.id);
  }
  function snapshot(ctx,filter) {
    const {today,cards}=ctx, {start,end}=filter;
    const ids=selectIds(ctx,filter),selected=new Set(ids);
    const global=!(filter.subject||filter.chapter||filter.deck||filter.tag);
    const days=global?ctx.activity.days:new Map(),events=[],byDay=new Map(),byId=new Map();
    const ratings=Array.from({length:5},()=>[]),hours=Array.from({length:6},()=>({stats:blank(),ids:new Set()}));
    for(const e of ctx.events) {
      if (!selected.has(e.id)) continue;
      if(!global) {
        if(!days.has(e.day)) days.set(e.day,blank());
        record(days.get(e.day),e);
      }
      if(!byDay.has(e.day)) byDay.set(e.day,new Set());
      byDay.get(e.day).add(e.id);
      if(e.day<start||e.day>end) continue;
      events.push(e);
      if(!byId.has(e.id)) byId.set(e.id,blank());
      record(byId.get(e.id),e);
      ratings[e.rating-1].push(e.id);
      const bin=hours[Math.floor(e.hour/4)];
      record(bin.stats,e);
      bin.ids.add(e.id);
    }
    const stats=range(days,start,end),period=end-start+1;
    const previous=range(days,start-period,start-1);
    const active=[...days].filter(([d,r])=>d>=start && d<=end && r.ratings).length;
    const seen=ids.filter(id=>cards[id].seen),rated=ids.filter(id=>cards[id].row);
    const ready=ids.filter(id=>cards[id].ready),remaining=ids.length-seen.length;
    const due=Array.from({length:366},()=>[]);
    for (const id of ids) {
      const d=Math.max(0,cards[id].due-today);
      if(d<=365) due[d].push(id);
    }
    const mean=rated.length?rated.reduce((s,id)=>s+cards[id].recall,0)/rated.length:null;
    const byQuestion=new Map();
    for (const q of ctx.questions) {
      if(q.day<start||q.day>end) continue;
      const matched=q.ids.filter(id=>selected.has(id));
      if(!matched.length) continue;
      if(!byQuestion.has(q.ref)) byQuestion.set(q.ref,{ref:q.ref,ids:matched,tries:0,correct:0});
      const item=byQuestion.get(q.ref);
      item.tries++;item.correct+=Number(q.correct);
    }
    for(const item of byQuestion.values()) {
      item.card=blank();
      for (const id of item.ids) inc(item.card,byId.get(id)||{});
    }
    const weekly=range(days,weekStart(today),today);
    // Completion is specific to the current pack. Old multi-pack totals
    // cannot tell us how many cards in this selection were introduced.
    const pace=new Set(events.filter(e=>e.fresh).map(e=>e.id)).size/period;
    const finish=remaining===0?today:pace?today+Math.ceil(remaining/pace):null;
    return {ids,selected,global,days,byId,byDay,events,ratings,hours,stats,previous,weekly,
      active,period,seen,rated,mean,ready,remaining,due,pace,finish,
      streak:streak(days,end),questions:[...byQuestion.values()],filter};
  }
  function mastery(ctx,s,field) {
    let groups;
    if(field==='topic') {
      groups=new Map();
      for(const id of s.ids) {
        const name=ctx.cards[id].topic;
        if(!groups.has(name)) groups.set(name,[]);
        groups.get(name).push(id);
      }
    } else groups=ctx.index.sets[field];
    const out=[];
    for(const [key,set] of groups) {
      const ids=[...set].filter(id=>s.selected.has(id));
      if (!ids.length) continue;
      const stats=blank();
      let seen=0,ready=0,recall=0,rated=0;
      for(const id of ids) {
        const c=ctx.cards[id];
        if(c.seen) seen++;
        if(c.ready) ready++;
        if(c.row) {recall+=c.recall;rated++;}
        inc(stats,s.byId.get(id)||{});
      }
      out.push({key,name:ctx.index.options[field]?.get(key)||key,ids,seen,ready,stats,
        coverage:seen/ids.length,rate:ratio(stats.hits,stats.tests),estimate:ratio(recall,rated)});
    }
    return out.sort((a,b)=>(a.rate??2)-(b.rate??2) || b.ready-a.ready || b.ids.length-a.ids.length || a.name.localeCompare(b.name));
  }
  function curve(ctx,s) {
    if(!s.rated.length) return [];
    return [0,1,3,7,14,30,60,90].map(offset=>{
      const below=[];
      let sum=0;
      for(const id of s.rated) {
        const p=ctx.fs.recall(ctx.engine,ctx.cards[id].row,ctx.today+offset);
        if(p<ctx.target) below.push(id);
        sum+=p;
      }
      return {offset,mean:sum/s.rated.length,below};
    });
  }
  function buckets(ids,value,bounds,labels) {
    const groups=labels.map(name=>({name,ids:[]}));
    for(const id of ids) {
      const n=value(id);
      const i=bounds.findIndex(limit=>n<limit);
      groups[i===-1?bounds.length:i].ids.push(id);
    }
    return groups;
  }
  function timeline(s,pointsMax=12) {
    const {start,end}=s.filter,step=Math.ceil(s.period/pointsMax);
    const points=[];
    for(let day=start;day<=end;day+=step) {
      const last=Math.min(day+step-1,end);
      const ids=new Set();
      for(let d=day;d<=last;d++) for(const id of s.byDay.get(d)||[]) ids.add(id);
      points.push({day,last,ids:[...ids],...range(s.days,day,last)});
    }
    return points;
  }
  function memory(ctx,s) {
    const cards=ctx.cards;
    return {
      Maturity:['New','Learning','Young','Mature'].map(name=>({name,ids:s.ids.filter(id=>cards[id].maturity===name)})),
      Difficulty:buckets(s.rated,id=>cards[id].difficulty,[3,5,7,9],['1–<3','3–<5','5–<7','7–<9','9–10']),
      'Stability (days)':buckets(s.rated,id=>cards[id].stability,[1,7,21,90],['Under 1','1–<7','7–<21','21–<90','90+']),
      'Recall probability':buckets(s.rated,id=>cards[id].recall,[.5,.7,.8,.9,.95],['Under 50%','50–<70%','70–<80%','80–<90%','90–<95%','95–100%'])
    };
  }
  function readiness(ctx,s) {
    const exam=ctx.decks.find(x=>x.id===s.filter.deck)?.deck.date || ctx.state.plan?.[4] || 0;
    const left=exam-ctx.today,goal=left>0?Math.ceil(s.remaining/left):null;
    const low=s.rated.filter(id=>ctx.cards[id].recall<ctx.target);
    const onTrack=left>0 && s.finish!=null?s.finish<exam:null;
    return {exam,left,goal,low,onTrack};
  }
  const model={iso,range,streak,currentCards,selectIds,snapshot,mastery,curve,timeline,memory,readiness};
  if(typeof module!=='undefined') module.exports=model;
  else window.ankingStats=model;
})();
