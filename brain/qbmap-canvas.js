// Canvas is a view of the same objects as the keyboard-accessible index.
(() => {
  'use strict';
  const tau=Math.PI*2, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const compact=matchMedia('(max-width:680px)'), calm=matchMedia('(prefers-reduced-motion:reduce)');
  const cssVars=['bg','surface','ink','soft','dim','accent','learning','good','bad','lead','gap','wire','anki'];
  function hash(text) {
    let h=47;
    for(const c of text)h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;
    return (h%10000)/10000;
  }
  // A deterministic starting point per volume, followed by separation of
  // chapter centres. No physics simulation runs while the student studies.
  function layout(chapters,edges,box) {
    const {w,h,x,y}=box, nodes=new Map(), volumes=new Map();
    const spacing=Math.sqrt(w*h/Math.max(4,chapters.length));
    const degree=new Map();
    for(const e of edges)if(e.kind==='clinical')for(const k of [e.a,e.b])degree.set(k,(degree.get(k)||0)+1);
    for(const c of chapters) {
      if(!volumes.has(c.vol))volumes.set(c.vol,[]);
      volumes.get(c.vol).push(c);
    }
    const weight=group=>group.reduce((n,c)=>n+(degree.get(c.id)||0),0);
    const groups=[...volumes.values()].sort((a,b)=>weight(b)-weight(a));
    const spread=Math.max(.48,Math.min(1,chapters.length/10));
    groups.forEach((group,i)=>{
      const t=i*2.39996+.42, dist=Math.sqrt((i+.13)/groups.length)*.5*spread;
      const cx=w*(.5+dist*Math.cos(t)),cy=h*(.5+dist*Math.sin(t));
      group.forEach((c,j)=>{
        const a=t+1.1+j*tau/group.length, offset=group.length===1?0:spacing*.44;
        const r=clamp(spacing*.135,9,23)*(.58+Math.sqrt(c.rows.length/110)*.49);
        nodes.set(c.id,{c,x:cx+Math.cos(a)*offset,y:cy+Math.sin(a)*offset,r});
      });
    });
    const list=[...nodes.values()];
    for(let n=0;n<85;n++) {
      for(let i=0;i<list.length;i++) {
        const a=list[i];
        for(let j=i+1;j<list.length;j++) {
          const b=list[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
          const gap=spacing*(a.c.vol===b.c.vol?.72:.86);
          const push=(gap-d)*.34/d;
          if(push>0){a.x-=dx*push;a.y-=dy*push;b.x+=dx*push;b.y+=dy*push;}
        }
        const mx=Math.min(w*.18,spacing*.47),my=Math.min(h*.18,spacing*.41);
        a.x=clamp(a.x,mx,w-mx);
        a.y=clamp(a.y,my,h-my);
      }
    }
    for(const n of list) {
      n.x+=x;n.y+=y;
      const modules=[...n.c.modules.values()];
      n.children=modules.map((m,i)=>{
        const a=tau*(i+.31*hash(m.id))/modules.length+hash(n.c.id)*tau;
        const radius=n.r+spacing*(.12+.18*hash(m.id+'d'));
        return {m,dx:Math.cos(a)*radius,dy:Math.sin(a)*radius};
      });
    }
    return nodes;
  }
  window.qbCanvas=function(canvas,select,index,navigation) {
    const base=canvas.getContext('2d'),tip=document.getElementById('tooltip'),scale=document.getElementById('scale');
    const overlay=document.createElement('canvas');
    overlay.className='spotlight';
    overlay.setAttribute('aria-hidden','true');
    canvas.after(overlay);
    const spot=overlay.getContext('2d');
    let ctx=base, candidate, intent, spotFrame;
    let w=0,h=0,dpr=1,zoom=1,tx=0,ty=0,scene,nodes=new Map(),colors,frame=0;
    let selected,hover,hotNodes=[],hotWires=[],gesture,pinch;
    let raster,settle,transforming=false,glide=0,goal;
    const viewport=canvas.parentElement;
    const toolbar=viewport.querySelector('.toolbar'),foot=viewport.querySelector('.mapfoot');
    const suggestions=document.getElementById('moves');
    let bounds;
    const pulses=document.createElement('div');
    pulses.className='pulses';
    viewport.append(pulses);
    const pointers=new Map();
    function palette(){
      const style=getComputedStyle(document.documentElement);
      colors=Object.fromEntries(cssVars.map(k=>[k,style.getPropertyValue('--'+k).trim()]));
      request();
    }
    function request(){if(!frame)frame=requestAnimationFrame(draw);}
    function box(){
      const mobile=compact.matches, moves=scene?.lens==='moves'&&!suggestions.hidden;
      const x=moves&&!mobile?suggestions.offsetLeft+suggestions.offsetWidth+8:0;
      const y=toolbar.offsetTop+toolbar.offsetHeight+12;
      const bottom=moves&&mobile?suggestions.offsetTop:foot.offsetTop;
      return {x:x+8,y,w:Math.max(140,w-x-16),h:Math.max(140,bottom-y-12)};
    }
    function stopGlide(){
      cancelAnimationFrame(glide);glide=0;goal=null;
    }
    function reset(){
      stopGlide();finishTransform();zoom=1;tx=ty=0;
      if(scene){
        bounds=box();
        nodes=layout(scene.chapters,scene.edges,bounds);
      }
      clearHover();request();
    }
    function resize(){
      const ratio=Math.min(3,devicePixelRatio||1);
      if(w===canvas.clientWidth&&h===canvas.clientHeight&&ratio===dpr)return;
      w=canvas.clientWidth;h=canvas.clientHeight;dpr=ratio;
      canvas.width=overlay.width=Math.round(w*dpr);
      canvas.height=overlay.height=Math.round(h*dpr);
      for(const layer of [base,spot])layer.setTransform(dpr,0,0,dpr,0,0);
      reset();
    }
    function set(next,fit=false){
      const changed=fit || !scene || scene.lens!==next.lens ||
        next.chapters.map(c=>c.id).join()!==scene.chapters.map(c=>c.id).join();
      scene=next;
      if(changed)reset();
      else {
        for(const c of next.chapters){
          const n=nodes.get(c.id);
          n.c=c;
          for(const child of n.children)child.m=c.modules.get(child.m.m);
        }
        clearHover();request();
      }
    }
    // Composite the current frame while pinching, panning or using a
    // trackpad. Re-rasterise at native resolution when the gesture settles.
    function finishTransform(){
      clearTimeout(settle);
      if(!transforming)return;
      transforming=false;
      canvas.style.transform='';
      viewport.classList.remove('moving');
      request();
    }
    function transform(){
      if(!raster||calm.matches){request();return;}
      const ratio=zoom/raster.zoom,dx=tx-raster.tx*ratio,dy=ty-raster.ty*ratio;
      transforming=true;
      viewport.classList.add('moving');
      canvas.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+ratio+')';
      scale.value=Math.round(zoom*100)+'%';
      clearTimeout(settle);
      if(ratio<.74||ratio>1.5||Math.abs(dx)>w*.45||Math.abs(dy)>h*.45)finishTransform();
      else settle=setTimeout(finishTransform,115);
    }
    function zoomAt(factor,x=w/2,y=h/2,continuous=false){
      navigation.visit(null);
      stopGlide();
      const next=clamp(zoom*factor,.45,9);
      tx=x-(x-tx)*next/zoom;ty=y-(y-ty)*next/zoom;
      zoom=next;
      clearHover();
      if(continuous)transform();else{finishTransform();request();}
    }
    // Buttons and keys ease towards the requested magnification. Continuous
    // gestures stay coupled to the pointer and can interrupt a button zoom.
    function zoomBy(factor){
      if(!bounds)return;
      const x=bounds.x+bounds.w/2,y=bounds.y+bounds.h/2;
      if(calm.matches)return zoomAt(factor,x,y);
      navigation.visit(null);
      const next=clamp((goal??zoom)*factor,.45,9);
      stopGlide();clearHover();finishTransform();
      const start=performance.now(),from=zoom;
      const dx=tx-x,dy=ty-y;
      goal=next;
      function tick(now){
        const t=calm.matches?1:clamp((now-start)/260,0,1);
        zoom=from*(next/from)**(1-(1-t)**3);
        tx=x+dx*zoom/from;ty=y+dy*zoom/from;
        request();
        if(t<1)glide=requestAnimationFrame(tick);
        else stopGlide();
      }
      glide=requestAnimationFrame(tick);
    }
    const circle=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,tau);};
    function disc(x,y,r,color){circle(x,y,r);ctx.fillStyle=color;ctx.fill();}
    function ring(x,y,r,color,line=1,fraction=1){
      if(fraction<=0)return;
      ctx.beginPath();ctx.arc(x,y,r,-tau/4,tau*(fraction-.25));
      ctx.lineWidth=line;ctx.strokeStyle=color;ctx.stroke();
    }
    function ink(s){
      if(s.state==='lead')return colors.lead;
      if(s.gap&&scene.gaps)return colors.gap;
      if(s.state==='cleared')return colors.good;
      if(s.answered)return colors.learning;
      if(s.scheduled)return colors.anki;
      if(s.read||s.started)return colors.soft;
      return scene.fog?colors.dim:colors.ink;
    }
    function alpha(active){return ctx===base||active?1:0;}
    function neighborhood(){
      const set=new Set(),wires=new Set();
      if(!hover||ctx===base)return {set,wires};
      const id=hover.parent||hover.id;
      set.add(id);
      for(const e of scene.edges)if(e.id===id || e.a===id || e.b===id){
        wires.add(e.id);set.add(e.a);set.add(e.b);
      }
      return {set,wires};
    }
    function wire(e,a,b,offset,active,hot){
      const loop=e.a===e.b;
      const fog=scene.fog&&scene.lens==='atlas'&&!loop&&!hot;
      const ends=e.ends||[];
      if(fog&&!ends.some(s=>s.reveal))return;
      let x1,y1,x2,y2,cx,cy;
      if(loop){
        const side=a.x<w*.5?1:-1;
        x1=a.x+side*a.r*.7;y1=a.y-a.r*.75;
        x2=a.x+side*a.r*.7;y2=a.y+a.r*.75;
        cx=a.x+side*(a.r*3+55+offset*24);cy=a.y-30;
      }else{
        const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
        const sign=e.a<e.b?1:-1;
        const bend=(offset*24+(hash([e.a,e.b].sort().join())-.5)*Math.min(155,d*.5))*sign;
        cx=(a.x+b.x)/2-dy/d*bend;cy=(a.y+b.y)/2+dx/d*bend;
        const u=Math.atan2(cy-a.y,cx-a.x),v=Math.atan2(cy-b.y,cx-b.x);
        x1=a.x+Math.cos(u)*(a.r+3);y1=a.y+Math.sin(u)*(a.r+3);
        x2=b.x+Math.cos(v)*(b.r+3);y2=b.y+Math.sin(v)*(b.r+3);
      }
      const light=e.kind==='shared', hurt=e.broken && !light;
      const color=loop?colors.bad:light?colors.wire:hurt?(e.weak?colors.bad:colors.gap):
        e.strength?colors.good:colors.accent;
      const opacity=hot?1:active?.85:loop?.92:light?.32:hurt?.84:e.paired?.46:.28;
      // Subdivide the same Bézier for the visible route and its hit area.
      // A single discovered endpoint only exposes its own end of the line.
      const partial=fog&&ends.some(s=>!s.reveal);
      function segment(back,t,interactive=false){
        if(t<=0)return;
        const k=1-t, ax=back?x2:x1,ay=back?y2:y1,bx=back?x1:x2,by=back?y1:y2;
        const u=k*ax+t*cx,v=k*ay+t*cy;
        const fx=k*u+t*(k*cx+t*bx),fy=k*v+t*(k*cy+t*by);
        ctx.beginPath();ctx.moveTo(ax,ay);ctx.quadraticCurveTo(u,v,fx,fy);ctx.stroke();
        if(interactive)hotWires.push({e,x1:ax,y1:ay,x2:fx,y2:fy,cx:u,cy:v,
          x:(ax+2*u+fx)/4,y:(ay+2*v+fy)/4,partial});
      }
      ctx.globalAlpha=alpha(active)*opacity*(e.cooled&&!hot?.55:1);
      ctx.strokeStyle=hot?colors.ink:color;
      ctx.lineWidth=(loop?1.4+Math.min(4,Math.log2(e.count)):light?.9:e.reinforced?2.6:1.15)+(hot?1.5:0);
      ctx.setLineDash(loop?[5,4]:e.paired && !light?[2.4,5]:light?[]:[1,5]);
      if(partial)ends.forEach((end,i)=>{
        if(end.reveal)segment(i,.16+.32*Math.max(end.reveal,end.signal),true);
      });
      else segment(false,1,true);
      ctx.setLineDash([]);
      if(e.strength){
        ctx.globalAlpha=alpha(active)*(light?.45:e.cooled?.48:.98);
        segment(false,e.strength);
      }
      ends.forEach((end,i)=>{
        if(!end.signal)return;
        ctx.globalAlpha=alpha(active)*(.55+.45*end.signal);
        ctx.lineWidth=1.7+2*end.signal;ctx.strokeStyle=colors.anki;
        ctx.setLineDash([1,3]);segment(i,.055+.4*end.signal);ctx.setLineDash([]);
      });
      if(!partial&&!light&&(hot||loop||zoom>1.45||hurt)){
        disc((x1+2*cx+x2)/4,(y1+2*cy+y2)/4,hot?4:2.6,color);
      }
    }
    function hub(n,active,hot,now){
      const {x,y,r,c}=n,s=c.stats,color=ink(s);
      const opacity=alpha(active);
      const fog=scene.fog&&scene.lens==='atlas';
      const hidden=fog&&!s.reveal&&!s.open&&!hot;
      if(hidden){
        ctx.globalAlpha=opacity;
        disc(x,y,r+1,colors.bg);
        ctx.setLineDash([2,4]);ring(x,y,r+1,colors.dim+'aa',1);ctx.setLineDash([]);
        ring(x,y,r*.74,colors.dim+'48',1);
        disc(x,y,r*.72,colors.dim+'12');disc(x,y,Math.max(2,r*.14),colors.dim);
        hotNodes.push({x,y,r:Math.max(10,r+3),item:c});
        return;
      }
      ctx.globalAlpha=opacity*(s.refresh?.75:1);
      if(s.open || s.reveal || hot){
        const aura=ctx.createRadialGradient(x,y,0,x,y,r*2.5);
        aura.addColorStop(0,color+'72');aura.addColorStop(1,color+'00');
        disc(x,y,r*2.5,aura);
      }
      disc(x,y,r+2,colors.bg);
      ring(x,y,r+1,color+'85',1);
      if(s.read)ring(x,y,r+1,colors.ink,1.7,s.read);
      if(scene.gaps&&s.gap){ctx.setLineDash([3,3]);ring(x,y,r+5,colors.gap,1.6);ctx.setLineDash([]);}
      if(s.scheduled)ring(x,y,r+4,colors.anki,2,.04+.96*s.cardSignal);
      disc(x,y,r*.79,color+(fog?Math.round(22+s.reveal*103).toString(16):'43'));
      ring(x,y,r*.76,color+'ad',1);
      ring(x,y,r*.76,color,Math.max(2,r*.17),s.right/s.total);
      if(hot)ring(x,y,r+7,colors.accent,1.5);
      if(zoom>1.55 && r>=17 && s.answered){
        ctx.font='500 '+Math.round(r*.44)+'px "JetBrains Mono",monospace';ctx.fillStyle=colors.ink;
        ctx.fillText(Math.round(s.accuracy*100)+'%',x,y+.5);
      }else disc(x,y,Math.max(2,r*.26),s.open?colors.bad:color);
      if(s.refresh){disc(x+r*.75,y-r*.75,4,colors.bg);ring(x+r*.75,y-r*.75,3,colors.gap,1.5);}
      hotNodes.push({x,y,r:Math.max(10,r+3),item:c});
      const beacon=scene.moves.findIndex(a=>a.m.parent===c.id);
      if(scene.lens==='moves'&&beacon>=0){
        const marks=scene.moves.flatMap((v,i)=>v.m.parent===c.id?['0'+(i+1)]:[]);
        marks.forEach((mark,i)=>{
          const bx=x+(i-(marks.length-1)/2)*28,by=y-r-18;
          disc(bx,by,13,colors.accent);
          ctx.font='600 12px "JetBrains Mono",monospace';ctx.fillStyle=colors.bg;ctx.fillText(mark,bx,by);
          hotNodes.push({x:bx,y:by,r:13,badge:true,item:scene.moves[Number(mark)-1].m});
        });
      }
    }
    function diamonds(m,u,v,dx,dy,r,light){
      if(zoom<2.5||!m.cards.length||scene.density==='quiet')return;
      const angle=Math.atan2(dy,dx),dist=r+clamp(zoom*8,24,40);
      const cards=m.diamonds;
      cards.forEach((card,i)=>{
        const t=angle+(i-(cards.length-1)/2)*1.08;
        const x=u+dist*Math.cos(t),y=v+dist*Math.sin(t);
        if(x<5||x>w-5||y<5||y>h-5)return;
        const id='anki:'+m.id+'/'+card.id, hot=hover?.id===id||selected===id;
        const color=card.isDue?colors.gap:card.reviewed?colors.anki:colors.soft;
        ctx.globalAlpha=light*.5;ctx.strokeStyle=color;ctx.lineWidth=.9;
        ctx.beginPath();ctx.moveTo(u+(r+3)*Math.cos(t),v+(r+3)*Math.sin(t));ctx.lineTo(x,y);ctx.stroke();
        ctx.globalAlpha=light;ctx.lineWidth=hot?2.4:1.5;
        ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x+5,y);ctx.lineTo(x,y+5);ctx.lineTo(x-5,y);ctx.closePath();
        ctx.fillStyle=card.reviewed?color:colors.bg;ctx.fill();ctx.stroke();
        if(hot)ring(x,y,10,colors.ink);
        hotNodes.push({x,y,r:10,item:{kind:'anki',id,scope:m.id,cardId:card.id,parent:m.parent,
          name:'AnKing · Card '+(card.id+1)+' · '+(card.isDue?'Due':card.reviewed?'Scheduled':'New')}});
      });
    }
    function volumes(points){
      const groups=new Map();
      for(const p of points){
        if(!groups.has(p.c.vol))groups.set(p.c.vol,[]);
        groups.get(p.c.vol).push(p);
      }
      for(const [id,group] of groups){
        if(group.length===1)continue;
        const x=group.reduce((a,p)=>a+p.x,0)/group.length,y=group.reduce((a,p)=>a+p.y,0)/group.length;
        const r=Math.max(...group.map(p=>Math.hypot(p.x-x,p.y-y)+p.r))+8;
        disc(x,y,r,colors.dim+'13');
        ring(x,y,r,colors.wire+'45');
        const title=scene.volumes[id].short.replace(' Pharmacology','');
        group.forEach((p,i)=>{p.volume=i===0?{x,y,r,title}:false;});
      }
    }
    function labels(points,hood){
      const boxes=hotNodes.filter(p=>p.badge||p.item.kind==='chapter'||zoom>1.7)
        .map(p=>[p.x-p.r,p.y-p.r,p.x+p.r,p.y+p.r]);
      const b=bounds;
      const conflicts=(x,y,u,v)=>x<4 || u>w-4 || y<b.y-9 || v>b.y+b.h+8 || x<b.x-7 ||
        boxes.some(r=>x<r[2]&&u>r[0]&&y<r[3]&&v>r[1]);
      function label(item,x,y,r,text,font,color,opacity,center=false){
        ctx.font=font;
        const half=ctx.measureText(text).width/2+5;
        const pos=center?[[x,y]]:[[x,y+r+15],[x,y-r-15],[x+r+half+4,y],[x-r-half-4,y]];
        for(let [a,b] of pos){
          a=clamp(a,half+5,w-half-5);
          if(conflicts(a-half,b-10,a+half,b+10))continue;
          boxes.push([a-half,b-10,a+half,b+10]);
          ctx.globalAlpha=opacity;
          ctx.lineWidth=4;ctx.strokeStyle=colors.bg;ctx.strokeText(text,a,b);
          ctx.fillStyle=color;ctx.fillText(text,a,b);
          hotNodes.push({x:a,y:b,r:10,half,item});
          break;
        }
      }
      const rank=n=>Number(n.c.id===hover?.id)*10+Number(n.c.id===selected)*5+Number(hood.set.has(n.c.id))*3+n.r/50;
      for(const {c,x,y,r,volume} of points.sort((a,b)=>rank(b)-rank(a))){
        if(x<0||x>w||y<0||y>h)continue;
        const lit=hood.set.has(c.id),hot=c.id===hover?.id||c.id===selected;
        if(volume!==undefined&&!hot){
          if(volume)label(c,volume.x,volume.y,volume.r,volume.title,'500 13px Inter,sans-serif',colors.ink,alpha(lit));
          continue;
        }
        if(!hot&&!lit&&scene.density==='quiet'&&r<15)continue;
        const text=zoom>2.7?c.short+' · '+c.stats.answered+'/'+c.stats.total:c.short;
        label(c,x,y,r,text,'590 '+(compact.matches?11.5:zoom>1.4?15:13)+'px Inter,sans-serif',
          hot?colors.accent:scene.fog&&!c.stats.reveal?colors.soft:colors.ink,alpha(lit));
      }
      if(zoom>1.7 && scene.density!=='quiet'){
        for(const p of hotNodes.slice())if(p.item.kind==='module'&&!p.half){
          const m=p.item, detail=zoom>3.5||scene.density==='all';
          const focus=selected===m.id||hover?.id===m.id;
          const extra=focus?m.title:m.stats.answered?Math.round(m.stats.accuracy*100)+'%':
            m.stats.due?m.stats.due+' due':m.stats.scheduled?m.stats.scheduled+' reviewed':m.stats.read?'Read':'';
          const text='M'+m.m+((detail||focus)&&extra?' · '+extra:'');
          label(m,p.x,p.y,p.r,text,focus?'550 13px Inter,sans-serif':'500 11px "JetBrains Mono",monospace',
            focus?colors.ink:colors.soft,alpha(hood.set.has(m.parent)));
        }
        if(zoom>=3.5)for(const p of hotNodes.slice()){
          const card=p.item;
          if(card.kind!=='anki'||p.half||!(selected===card.scope||hover?.id===card.id||scene.density==='all'))continue;
          label(card,p.x,p.y,p.r,card.name.slice(7),'500 12px "JetBrains Mono",monospace',colors.anki,alpha(hood.set.has(card.parent)));
        }
      }
      if(zoom>1.5&&scene.density!=='quiet'||scene.density==='all'){
        for(const {e,x,y,partial} of hotWires){
          if(partial||e.kind==='shared'||x<0||x>w||y<0||y>h)continue;
          const text=e.kind==='confusion'?e.count+' errors':e.name+(e.paired?' · '+Math.round(e.strength*100)+'%':'');
          if(text.length<50)label(e,x,y,0,text,'500 11px "JetBrains Mono",monospace',colors.accent,alpha(hood.wires.has(e.id)),true);
        }
      }
    }
    function draw(){
      frame=0;if(!w||!scene||transforming)return;
      raster={zoom,tx,ty};
      paint(false);
      if(hover)light();
    }
    // Keep the original hit regions and layout intact during hover.
    // Fading the static layer is composited independently of the new ink.
    function light(){
      if(!hover||transforming)return;
      const labels=hotNodes,curves=hotWires;
      ctx=spot;
      paint(true);
      ctx=base;hotNodes=labels;hotWires=curves;
      viewport.classList.add('lit');
    }
    function paint(local){
      hotNodes=[];hotWires=[];
      ctx.clearRect(0,0,w,h);
      ctx.lineJoin='round';ctx.lineCap='round';ctx.textAlign='center';ctx.textBaseline='middle';
      const hood=neighborhood(),map=new Map(),points=[];
      const z=Math.min(2.7,Math.pow(zoom,.62));
      for(const n of nodes.values()){
        const p={...n,x:n.x*zoom+tx,y:n.y*zoom+ty,r:n.r*z};
        points.push(p);map.set(n.c.id,p);
      }
      const overview=zoom<.84;
      const fog=scene.fog&&scene.lens==='atlas';
      if(fog&&!local)for(const {x,y,r,c} of points){
        const amount=c.stats.reveal;
        if(!amount)continue;
        const radius=r*(3+3*amount);
        const pool=ctx.createRadialGradient(x,y,r*.9,x,y,radius);
        pool.addColorStop(0,ink(c.stats)+'32');pool.addColorStop(1,ink(c.stats)+'00');
        ctx.globalAlpha=.32+.68*amount;disc(x,y,radius,pool);
      }
      ctx.globalAlpha=1;
      if(overview&&!local)volumes(points);
      for(const e of scene.edges){
        if(local&&!hood.wires.has(e.id))continue;
        if(overview&&e.kind==='shared')continue;
        const a=map.get(e.a),b=map.get(e.b);
        if(!a||!b)continue;
        wire(e,a,b,scene.offsets.get(e.id)||0,hood.wires.has(e.id),hover?.id===e.id||selected===e.id);
      }
      if(!overview)for(const {x,y,c,children} of points){
        if(local&&!hood.set.has(c.id))continue;
        const light=alpha(hood.set.has(c.id));
        for(const {m,dx,dy} of children){
          if(scene.lens==='leads' && !scene.leadModules.has(m.id))continue;
          if(fog&&!m.stats.reveal&&!m.stats.open&&m.id!==selected)continue;
          const u=x+dx*zoom,v=y+dy*zoom;
          if(u<0||u>w||v<0||v>h)continue;
          const color=ink(m.stats);
          ctx.globalAlpha=light*(fog?.28+.6*m.stats.reveal:zoom>1.5?.38:.22);ctx.lineWidth=.8+m.stats.cardSignal;ctx.strokeStyle=color;
          ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+u)/2+(v-y)*.13,(y+v)/2-(u-x)*.13,u,v);ctx.stroke();
          ctx.globalAlpha=light*(fog?.55+.45*m.stats.reveal:m.stats.answered||m.stats.open||zoom>1.5?.95:.62);
          const r=clamp((.9+Math.sqrt(m.rows.length)*.52)*zoom,1.1,13);
          disc(u,v,r,color);
          if(zoom>1.5||hover?.id===m.id||selected===m.id){
            ring(u,v,r+2,m.stats.read?colors.ink:color+'81');
            if(hover?.id===m.id||selected===m.id)ring(u,v,r+4,colors.accent,1.5);
          }
          diamonds(m,u,v,dx,dy,r,light);
          if(zoom>1.25)hotNodes.push({x:u,y:v,r:Math.max(6,r+3),item:m});
        }
      }
      let count=0;
      const displayed=local?points.filter(p=>hood.set.has(p.c.id)):points;
      for(const n of displayed){
        hub(n,hood.set.has(n.c.id),local&&hover?.id===n.c.id||selected===n.c.id);
        if(local)continue;
        if(n.c.stats.open&&!calm.matches){
          const pulse=pulses.children[count++]||pulses.appendChild(document.createElement('i'));
          pulse.style.cssText='left:'+n.x+'px;top:'+n.y+'px;width:'+(2*n.r+10)+'px;opacity:'+alpha(hood.set.has(n.c.id));
        }
      }
      if(!local)while(pulses.childElementCount>count)pulses.lastChild.remove();
      labels(displayed,hood);
      ctx.globalAlpha=1;
      if(local)return;
      const pct=Math.round(zoom*100)+'%';
      if(scale.value!==pct)scale.value=pct;
    }
    function hit(x,y,touch=false){
      // A real node or label wins over a neighbour's expanded touch area.
      let nearest=null,distance=Infinity;
      for(let i=hotNodes.length-1;i>=0;i--){
        const n=hotNodes[i],dx=Math.abs(x-n.x),dy=Math.abs(y-n.y);
        const gap=n.half ? Math.hypot(Math.max(0,dx-n.half),Math.max(0,dy-n.r))
                         : Math.hypot(dx,dy)-n.r;
        if(gap<=0)return n.item;
        if(!touch || gap>=distance)continue;
        if(n.half ? dx<=Math.max(22,n.half)&&dy<=22 : dx*dx+dy*dy<=22*22){
          distance=gap;
          nearest=n.item;
        }
      }
      if(nearest)return nearest;
      let best=touch?13:6,found=null;
      for(const p of hotWires){
        if(x<Math.min(p.x1,p.x2,p.cx)-best||x>Math.max(p.x1,p.x2,p.cx)+best||
           y<Math.min(p.y1,p.y2,p.cy)-best||y>Math.max(p.y1,p.y2,p.cy)+best)continue;
        let a=p.x1,b=p.y1;
        for(let j=1;j<=18;j++){
          const t=j/18,k=1-t,u=k*k*p.x1+2*k*t*p.cx+t*t*p.x2,v=k*k*p.y1+2*k*t*p.cy+t*t*p.y2;
          const dx=u-a,dy=v-b,f=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1);
          const d=Math.hypot(x-a-dx*f,y-b-dy*f);
          if(d<best){best=d;found=p.e;}
          a=u;b=v;
        }
      }
      return found;
    }
    function clearHover(){
      clearTimeout(intent);candidate=null;
      if(hover){hover=null;viewport.classList.remove('lit');}
      canvas.style.cursor='grab';tip.hidden=true;
    }
    function spotlight(x,y){
      const item=hit(x,y);
      if(item!==candidate){
        clearTimeout(intent);
        candidate=item;
        // Pass over dense threads without flashing a tooltip for each one.
        intent=setTimeout(()=>{
          if(!item){clearHover();return;}
          hover=item;
          cancelAnimationFrame(spotFrame);
          spotFrame=requestAnimationFrame(light);
          describe(item,x,y);
        },item?65:50);
      }
      if(item&&item===hover)positionTip(x,y);
    }
    function describe(item,x,y){
        const s=item.stats;
        tip.textContent=item.kind==='anki'?item.name:item.short?item.short+' · '+(item.kind==='module'?item.title+' · ':'')+
          s.answered+'/'+s.total+' answered'+(s.scheduled?' · '+s.scheduled+' Anki reviewed':'')+(s.answered?' · '+Math.round(s.accuracy*100)+'% accuracy':''):
          item.name+' · '+(item.kind==='confusion'?item.count+' errors':item.kind==='shared'?'shared term':item.paired?Math.round(item.strength*100)+'% connected':'reading bridge');
        tip.hidden=false;
        tip.style.left='0';tip.style.top='0';
        tipWidth=tip.offsetWidth;tipHeight=tip.offsetHeight;
        canvas.style.cursor='pointer';
        positionTip(x,y);
    }
    function positionTip(x,y){
      const left=clamp(x+15,4,w-tipWidth-6);
      const top=y+tipHeight+18>h-6?y-tipHeight-14:y+18;
      tip.style.transform='translate3d('+left+'px,'+clamp(top,4,h-tipHeight-6)+'px,0)';
    }
    let tipWidth=0,tipHeight=0;
    function point(e){const r=viewport.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
    function pair(){
      const [a,b]=pointers.values();
      return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)||1};
    }
    canvas.onpointerdown=e=>{
      if(e.button!==0)return;
      stopGlide();finishTransform();
      const p=point(e);
      canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,p);
      clearHover();
      if(pointers.size>1){gesture=null;pinch=pair();return;}
      const item=hit(p.x,p.y,e.pointerType==='touch');
      gesture={...p,item,node:nodes.get(item?.id),moved:false};
    };
    canvas.onpointermove=e=>{
      const p=point(e),prev=pointers.get(e.pointerId);
      if(!prev){if(!transforming&&!pointers.size&&e.pointerType!=='touch')spotlight(p.x,p.y);return;}
      pointers.set(e.pointerId,p);
      if(pinch&&pointers.size>=2){
        const next=pair();
        tx+=next.x-pinch.x;ty+=next.y-pinch.y;
        zoomAt(next.d/pinch.d,next.x,next.y,true);pinch=next;return;
      }
      if(!gesture)return;
      if(Math.hypot(p.x-gesture.x,p.y-gesture.y)>(e.pointerType==='touch'?8:4))gesture.moved=true;
      if(!gesture.moved)return;
      navigation.visit(null);
      canvas.style.cursor='grabbing';
      const dx=p.x-prev.x,dy=p.y-prev.y;
      if(gesture.node){gesture.node.x+=dx/zoom;gesture.node.y+=dy/zoom;}
      else if(gesture.item?.kind==='module'){
        const child=nodes.get(gesture.item.parent).children.find(c=>c.m.id===gesture.item.id);
        if(child){child.dx+=dx/zoom;child.dy+=dy/zoom;}
      }else{tx+=dx;ty+=dy;transform();return;}
      request();
    };
    canvas.onpointerup=canvas.onpointercancel=e=>{
      pointers.delete(e.pointerId);
      finishTransform();
      const tap=gesture&&!gesture.moved&&e.type==='pointerup'&&gesture.item;
      gesture=null;pinch=pointers.size>1?pair():null;clearHover();
      if(tap)select(tap);
    };
    canvas.onpointerleave=clearHover;
    function fit(){navigation.reset();reset();}
    canvas.ondblclick=fit;
    viewport.addEventListener('wheel',e=>{
      if(e.target.closest('button,select,input,#display,#moves'))return;
      e.preventDefault();const {x,y}=point(e);
      zoomAt(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-150,150)*.0025),x,y,true);
    },{passive:false});
    canvas.onkeydown=e=>{
      if(e.metaKey||e.ctrlKey||e.altKey)return;
      if(e.key==='0')fit();
      else if(['+','=','-'].includes(e.key))zoomBy(e.key==='-'?.8:1.25);
      else if(e.key==='Enter')index();
      else if(e.key.startsWith('Arrow')){
        navigation.visit(null);
        stopGlide();tx+=({ArrowLeft:48,ArrowRight:-48}[e.key]||0);ty+=({ArrowUp:48,ArrowDown:-48}[e.key]||0);request();
      }else return;
      e.preventDefault();
    };
    palette();
    new MutationObserver(palette).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    new ResizeObserver(resize).observe(canvas);
    addEventListener('resize',resize);calm.addEventListener('change',request);
    document.fonts.ready.then(request);
    function locate(module){
      // The inspector may have just closed. Use the expanded viewport.
      stopGlide();resize();
      const n=nodes.get(module.parent),child=n?.children.find(p=>p.m.id===module.id);
      if(!child)return;
      selected=module.id;zoom=4;
      tx=w/2-(n.x+child.dx)*zoom;
      ty=h/2-(n.y+child.dy)*zoom;
      clearHover();request();
    }
    return {set,reset:fit,locate,zoom:zoomBy,highlight(id){selected=id;request();}};
  };
})();
