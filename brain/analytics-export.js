/* Generate downloads entirely on device. The PDF is a two-page visual
   summary. CSV and JSON retain the full group and calendar breakdowns. */
(() => {
  'use strict';
  window.mbbsReport={csv,pdf};
  const model=window.ankingStats;
  if (!model) return;
  const iso=model.iso;
  function report(ctx,s,compare) {
    const rows=[];
    const add=(section,name,values)=>rows.push({section,name,...values});
    const scope=f=>[f.subject,ctx.index.options.chapter.get(f.chapter),
      ctx.decks.find(x=>x.id===f.deck)?.deck.name,f.tag].filter(Boolean).join(' / ')||'All cards';
    const totals=(section,x)=>add(section,scope(x.filter),{from:iso(x.filter.start),to:iso(x.filter.end),
      ...x.stats,active_days:x.active,cards:x.ids.length,studied:x.seen.length,due:x.ready.length,estimated_recall:x.mean});
    totals('Summary',s);
    if(compare) for(const side of [compare.left,compare.right]) {
      if(!compare.other && compare.choices.length<2) break;
      totals('Compare',model.snapshot(ctx,side));
    }
    for (const [day,t] of [...s.days].sort((a,b)=>a[0]-b[0])) {
      if(day>=s.filter.start && day<=s.filter.end)add('Day',iso(day),t);
    }
    for (const field of ['subject','chapter','topic']) for (const g of model.mastery(ctx,s,field))
      add(field,g.name,{cards:g.ids.length,studied:g.seen,due:g.ready,rate:g.rate,estimated_recall:g.estimate,...g.stats});
    for(const [name,groups] of Object.entries(model.memory(ctx,s)))
      for(const g of groups) add(name,g.name,{cards:g.ids.length});
    for (const p of model.curve(ctx,s))add('Curve',iso(ctx.today+p.offset),{estimated_recall:p.mean,below_target:p.below.length});
    for(const [i,ids] of s.due.entries())add('Forecast',iso(ctx.today+i),{due:ids.length});
    for(const [i,h] of s.hours.entries())add('Local hour',i*4+'–'+(i+1)*4,h.stats);
    s.ratings.forEach((ids,i)=>add('Rating',['Again','Hard','Good','Easy','Recalled'][i],{ratings:ids.length}));
    for (const q of s.questions)add('QBank',q.ref,{correct:q.correct,attempts:q.tries,...q.card});
    const prep=model.readiness(ctx,s);
    add('Pace',iso(ctx.today),{new_per_day:s.pace,exam:prep.exam?iso(prep.exam):null,
      projected_first_pass:s.finish?iso(s.finish):null,below_target:prep.low.length,streak:s.streak.run});
    return rows;
  }
  function csv(rows) {
    const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))];
    const cell=v=>{
      const text=String(v??'');
      const safe=typeof v==='string' && /^[\s]*[=+@-]/.test(text)?"'"+text:text;
      return '"'+safe.replace(/"/g,'""')+'"';
    };
    return '\ufeff'+[keys,...rows.map(r=>keys.map(k=>r[k]))].map(row=>row.map(cell).join(',')).join('\r\n');
  }
  // JPEG pages preserve script shaping and all available local fonts.
  function pdf(images) {
    const pieces=[],offsets=[0],encoder=new TextEncoder();
    let size=0;
    function write(value) {
      const data=typeof value==='string'?encoder.encode(value):value;
      pieces.push(data);size+=data.length;
    }
    function object(id,body) { offsets[id]=size;write(id+' 0 obj\n'+body+'\nendobj\n'); }
    write('%PDF-1.4\n');
    object(1,'<< /Type /Catalog /Pages 2 0 R >>');
    object(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] >>');
    images.forEach((data,i)=>{
      const id=3+i*3;
      object(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im '+(id+2)+' 0 R >> >> /Contents '+(id+1)+' 0 R >>');
      const command='q 595 0 0 842 0 0 cm /Im Do Q';
      object(id+1,'<< /Length '+command.length+' >>\nstream\n'+command+'\nendstream');
      offsets[id+2]=size;
      write((id+2)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width 1190 /Height 1684 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+data.length+' >>\nstream\n');
      write(data);write('\nendstream\nendobj\n');
    });
    const xref=size;
    write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
    for(const offset of offsets.slice(1))write(String(offset).padStart(10,'0')+' 00000 n \n');
    write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
    return new Blob(pieces,{type:'application/pdf'});
  }
  async function summary(ctx,s,rows) {
    const canvas=document.createElement('canvas');
    canvas.width=1190;canvas.height=1684;
    const c=canvas.getContext('2d'),images=[];
    const pct=v=>v==null?'—':Math.round(v*100)+'%';
    const dark='#1b2428',muted='#47565f',red='#9c212c';
    function text(value,x,y,size=24,colour=dark,max=1020,face='Arial') {
      c.fillStyle=colour;c.font=size+'px '+face;
      let out=String(value);
      if(c.measureText(out).width>max) {
        out=out.slice(0,150);
        while(out && c.measureText(out+'…').width>max)out=out.slice(0,-1);
        out+='…';
      }
      c.fillText(out,x,y);
    }
    function rule(y) {c.fillStyle='#cdd2d1';c.fillRect(80,y,1030,2);}
    function header(page,title) {
      c.fillStyle='#fcfbf7';c.fillRect(0,0,1190,1684);
      text('ANKING   /   STUDY REPORT',80,96,24,red);
      text('0'+page+'   /   02',1000,96,22,muted);
      rule(127);text(title,80,228,76,dark,1020,'Georgia');
      text(rows[0].from+'   —   '+rows[0].to+'     ·     '+rows[0].name,80,289,26,muted);
      rule(1540);text('MED RESURRECTION     /     '+iso(ctx.today),80,1600,22,muted);
    }
    async function finish() {
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94));
      images.push(new Uint8Array(await blob.arrayBuffer()));
    }
    header(1,'Review activity');
    const t=s.stats;
    for(const [i,[name,value]] of [['Ratings',t.ratings],['First-try recall',pct(t.rate)+'   ·   '+t.hits+' / '+t.tests],
      ['Active days',s.active+' / '+s.period],['Timed study',Math.floor(t.ms/60000)+' min '+Math.floor(t.ms%60000/1000)+' sec'],
      ['Time per rating',t.speed==null?'—':(t.speed/1000).toFixed(1)+' sec'],['Streak at period end',s.streak.run+' days'],
      ['Current coverage¹',s.seen.length+' / '+s.ids.length],['Current estimated recall',pct(s.mean)+'   ·   '+s.rated.length+' FSRS cards'],
      ['Due now',s.ready.length],['Next 30 days',s.due.slice(1,31).flat().length+' scheduled']].entries()) {
      const y=395+i*82;
      text(name,80,y,28,muted);text(value,605,y,32,dark,490);rule(y+22);
    }
    text('Reading this report',80,1284,42,dark,1000,'Georgia');
    text(s.global?'Activity uses saved daily totals across packs and synced devices.':'Filtered history uses reviews recorded locally for the selected cards.',80,1344,24,muted);
    text('¹ Coverage counts cards studied at least once in the current selection.',80,1392,24,muted);
    text('Estimates use the current schedule. Missing measurements appear as a dash.',80,1440,24,muted);
    text('Timing includes active ratings from 0.5 to 120 seconds.',80,1488,24,muted);
    await finish();
    header(2,'Chapter review');
    text('Studied share',80,383,26,muted);text('Coverage',650,383,24,muted);text('Recall',850,383,24,muted);text('Due',1030,383,24,muted);
    rule(411);
    const groups=rows.filter(r=>r.section==='chapter');
    if(!groups.length)text('No chapters in this selection.',80,488,28,muted);
    groups.slice(0,11).forEach((r,i)=>{
      const y=470+i*82;
      text(r.name,80,y,26,dark,530);text(r.studied+' / '+r.cards,650,y,24,dark,185);
      text(pct(r.rate),850,y,24);text(r.due,1030,y,24,dark,85);
      c.fillStyle='#e1e4e2';c.fillRect(80,y+17,520,7);c.fillStyle=red;c.fillRect(80,y+17,520*r.studied/r.cards,7);
    });
    text('Lowest local recall first. Showing '+Math.min(groups.length,11)+' of '+groups.length+' chapters.',80,1390,24,muted);
    text('Cards may belong to more than one chapter.',80,1440,24,muted);
    text('CSV and JSON include the full chapter, topic and calendar breakdown.',80,1490,24,muted);
    await finish();
    return pdf(images);
  }
  window.ankingExport=async(ctx,s,type,compare)=>{
    const rows=report(ctx,s,compare);
    const file=type==='PDF'?await summary(ctx,s,rows):type==='CSV'?new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}):
      new Blob([JSON.stringify({asOf:iso(ctx.today),scope:s.filter,history:s.global?'saved daily totals':'device only',
        units:{rate:'fraction',speed:'milliseconds',ms:'milliseconds'},rows},null,2)],{type:'application/json'});
    const link=document.createElement('a');
    link.download='AnKing-'+iso(s.filter.end)+'.'+type.toLowerCase();
    link.href=URL.createObjectURL(file);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
})();
