/* Schematic 3D frame: geometry, illustrative deformation and response.
 * No engineering solver, stress values or quantitative predictions are implied. */
(() => {
  'use strict';
  const host = document.getElementById('spatial-drawing');
  const canvas = document.getElementById('spatial-frame');
  const label = document.getElementById('frame-mode');
  const toggle = document.getElementById('frame-toggle');
  if (!host || !canvas || !label || !toggle) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const modes = ['01 / FRAME GEOMETRY', '02 / SCHEMATIC DEFORMATION', '03 / QUALITATIVE RESPONSE'];
  const xy = [-1.5, 0, 1.5], zz = [0, 1, 2, 3];
  const nodes = [], members = [], floors = [];
  const id = (i,j,k) => k*9+j*3+i;
  for (let k=0;k<4;k++) for (let j=0;j<3;j++) for (let i=0;i<3;i++) {
    nodes.push({x:xy[i],y:xy[j],z:zz[k],i,j,k});
    if(k>0) members.push({a:id(i,j,k-1),b:id(i,j,k),column:true});
    if(k>0 && i>0) members.push({a:id(i-1,j,k),b:id(i,j,k),column:false});
    if(k>0 && j>0) members.push({a:id(i,j-1,k),b:id(i,j,k),column:false});
  }
  for(let k=1;k<4;k++) for(let j=0;j<2;j++) for(let i=0;i<2;i++) {
    floors.push([id(i,j,k),id(i+1,j,k),id(i+1,j+1,k),id(i,j+1,k)]);
  }
  let paused = reduced.matches, visible = true, frame = 0, last = 0, elapsed = 0, previousMode = -1;
  let w=0,h=0,dpr=1;
  const fit = () => {
    const r=host.getBoundingClientRect();
    if(r.width<=0||r.height<=0) return false;
    w=r.width; h=r.height; dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    return true;
  };
  const segment = (a,b,color,width,dash=[]) => {
    ctx.strokeStyle=color; ctx.lineWidth=width;ctx.setLineDash(dash);
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([]);
  };
  const path = (pts, fill, stroke, width=1) => {
    if(!pts.length) return;
    ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);
    pts.slice(1).forEach(p=>ctx.lineTo(p.x,p.y));ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  };
  const dot=(p,r,fill)=>{ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();};
  const arrow=(a,b,color)=>{
    segment(a,b,color,1.55);
    const t=Math.atan2(b.y-a.y,b.x-a.x);
    path([b,{x:b.x-8*Math.cos(t-.46),y:b.y-8*Math.sin(t-.46)},{x:b.x-8*Math.cos(t+.46),y:b.y-8*Math.sin(t+.46)}],color);
  };
  function draw(t) {
    if(!w||!h) return;
    ctx.clearRect(0,0,w,h);
    const period=8.5, mode=Math.floor(t/period)%3, local=t%period;
    const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
    const mix=smooth(local/1.25)*smooth((period-local)/1.25);
    const theta=.72+t*Math.PI*2/55;
    const cs=Math.cos(theta),sn=Math.sin(theta), tilt=.47;
    const raw=(x,y,z)=>({x:x*cs-y*sn,y:(x*sn+y*cs)*tilt-z*.95,depth:x*sn+y*cs+z*.15});
    const box=[-1.85,1.85].flatMap(x=>[-1.85,1.85].flatMap(y=>[0,3.33].map(z=>raw(x,y,z))));
    const xmin=Math.min(...box.map(p=>p.x)),xmax=Math.max(...box.map(p=>p.x));
    const ymin=Math.min(...box.map(p=>p.y)),ymax=Math.max(...box.map(p=>p.y));
    const areaH=Math.max(45,h-26);
    const scale=Math.min(w*.91/(xmax-xmin),areaH*.94/(ymax-ymin));
    const project=(x,y,z)=>{
      const p=raw(x,y,z);return {x:w/2+(p.x-(xmin+xmax)/2)*scale,
        y:areaH/2+(p.y-(ymin+ymax)/2)*scale,depth:p.depth};
    };
    const drift=(mode===1?mix:0)*(.23+.14*Math.sin(t*2.2));
    const reference=nodes.map(n=>project(n.x,n.y,n.z));
    const p=nodes.map(n=>project(n.x+drift*Math.pow(n.z/3,1.6),n.y+drift*.30*Math.pow(n.z/3,1.6),n.z));
    const g=ctx.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,Math.max(w,h)*.59);
    g.addColorStop(0,'rgba(54,132,207,.12)');g.addColorStop(1,'rgba(17,46,81,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    ctx.lineCap='round';ctx.lineJoin='round';
    const ground=[project(-1.82,-1.82,0),project(1.82,-1.82,0),project(1.82,1.82,0),project(-1.82,1.82,0)];
    path(ground,'rgba(55,115,181,.11)','#759dcc70',.85);
    for(let i=0;i<=12;i++){
      const v=-1.8+i*.3;
      segment(project(v,-1.8,0),project(v,1.8,0),'rgba(130,185,240,.18)',.65);
      segment(project(-1.8,v,0),project(1.8,v,0),'rgba(130,185,240,.18)',.65);
    }
    for(const n of nodes.filter(n=>n.k===0)){
      const s=.13;
      path([project(n.x-s,n.y-s,0),project(n.x+s,n.y-s,0),project(n.x+s,n.y+s,0),project(n.x-s,n.y+s,0)],'#102947','#a5d0fc99',.8);
    }
    if(mode===1 && mix>.02) for(const e of members) segment(reference[e.a],reference[e.b],'rgba(170,208,250,.32)',.8,[3,4]);
    const layer=floors.map(ids=>({pts:ids.map(i=>p[i]),depth:ids.reduce((s,i)=>s+p[i].depth,0)/4}));
    layer.sort((a,b)=>a.depth-b.depth);
    for(const f of layer) path(f.pts,'rgba(94,176,255,.045)','rgba(129,190,255,.13)',.6);
    const lines=members.map(e=>({...e,depth:(p[e.a].depth+p[e.b].depth)/2})).sort((a,b)=>a.depth-b.depth);
    const heat=['#77c6ff','#67dbdc','#f3d37a','#ff985d'];
    for(const e of lines){
      const a=p[e.a],b=p[e.b],n=nodes[e.b];
      const near=Math.max(0,Math.min(1,(e.depth+2.4)/5.5));
      let color='rgba('+Math.round(100+near*65)+','+Math.round(162+near*45)+',255,'+(.60+near*.35)+')';
      if(mode===2 && mix>.02){
        const level=Math.min(3,Math.floor((n.k/3*.8+Math.abs(n.i-1)*.09+Math.abs(n.j-1)*.09)*4));
        color=heat[level];
      }else if(mode===1 && mix>.05 && n.i===2 && n.k>=2){color='#ffd08a';}
      segment(a,b,'rgba(48,137,227,.19)',e.column?5:4);
      segment(a,b,color,e.column?1.7:1.35);
    }
    for(let i=0;i<p.length;i++){
      const n=nodes[i];if(!n.k)continue;
      const hot=mode!==0&&n.i===2&&n.k===3;
      if(hot){dot(p[i],5,'rgba(255,179,104,.14)');dot(p[i],2.2,'#ffd59c');}
      else dot(p[i],1.3,'#b7dfff');
    }
    if(mode===1&&mix>.10){
      for(let k=1;k<=3;k++){
        const a=project(1.75+drift,-1.5,k),b=project(2.13+drift,-1.5,k);
        arrow(b,a,'#ffc184');
      }
    }
    if(mode===2&&mix>.10){
      const lx=w-10,ly=Math.max(14,areaH*.25);
      for(let i=0;i<heat.length;i++){ctx.fillStyle=heat[heat.length-1-i];ctx.fillRect(lx,ly+i*9,4,9);}
    }
    const origin=project(-1.8,-1.8,0);
    const axes=[{end:project(-1.3,-1.8,0),color:'#ff9f89',name:'X'},{end:project(-1.8,-1.3,0),color:'#8de1bd',name:'Y'},{end:project(-1.8,-1.8,.5),color:'#9dd1ff',name:'Z'}];
    ctx.font='600 9px system-ui,sans-serif';ctx.textAlign='center';
    axes.forEach(a=>{arrow(origin,a.end,a.color);ctx.fillStyle=a.color;ctx.fillText(a.name,a.end.x,a.end.y-5);});
    if(mode!==previousMode){label.textContent=modes[mode];previousMode=mode;}
  }
  const syncButton=()=>{
    toggle.textContent=paused?'▶ Play':'Ⅱ Pause';
    toggle.setAttribute('aria-label',paused?'Play spatial frame animation':'Pause spatial frame animation');
    toggle.setAttribute('aria-pressed',String(paused));
  };
  const stop=()=>{if(frame) cancelAnimationFrame(frame);frame=0;last=0;};
  const loop=(now)=>{
    frame=0;
    if(paused||!visible||document.hidden)return;
    if(last)elapsed+=Math.min((now-last)/1000,.08);
    last=now;draw(elapsed);frame=requestAnimationFrame(loop);
  };
  const start=()=>{if(!frame&&!paused&&visible&&!document.hidden){last=0;frame=requestAnimationFrame(loop);}};
  const resize=()=>{if(fit())draw(elapsed);};
  if(!fit())return;
  draw(0);
  canvas.hidden=false;host.querySelector('.frame-display').hidden=false;host.classList.add('is-live');
  syncButton();
  toggle.addEventListener('click',()=>{paused=!paused;syncButton();if(paused)stop();else start();});
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(host);else window.addEventListener('resize',resize);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)start();else stop();}).observe(host);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else start();});
  if(reduced.addEventListener)reduced.addEventListener('change',e=>{if(e.matches){paused=true;stop();syncButton();}});
  start();
})();
