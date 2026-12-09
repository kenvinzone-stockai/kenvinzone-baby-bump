/* BABYBUMP PRO · funnel illustration + evidence tabs (không chứa tham số hệ thống) */
(function(){
'use strict';
const L=(vi,en)=>document.documentElement.lang==='en'?en:vi;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Funnel: tín hiệu Standard rơi qua 3 lớp lọc PRO ---------- */
const host=document.getElementById('funnel');
if(host){
  const W=520,H=430,NS='http://www.w3.org/2000/svg';
  const layers=[
    {y:120,label:['★1 BỐI CẢNH KHUNG LỚN','★1 HIGHER-TIMEFRAME CONTEXT'],c:'#F3BE62',why:['ngược bối cảnh lớn','against the bigger context']},
    {y:210,label:['★2 THIÊN HƯỚNG NGÀY','★2 INTRADAY BIAS'],c:'#60A5FA',why:['ngược thiên hướng ngày','against the intraday bias']},
    {y:300,label:['★3 LÁ CHẮN TIN','★3 NEWS SHIELD'],c:'#FF8A65',why:['ngày tin vĩ mô','macro news day']}];
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 '+W+' '+H);
  const mk=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);(p||svg).appendChild(e);return e;};
  const defs=mk('defs',{});
  const gr=mk('linearGradient',{id:'fnl',x1:0,y1:0,x2:0,y2:1},defs);
  mk('stop',{offset:'0','stop-color':'#00E676','stop-opacity':'.10'},gr);mk('stop',{offset:'1','stop-color':'#F3BE62','stop-opacity':'.16'},gr);
  // grid
  for(let y=30;y<H;y+=30)mk('line',{x1:0,x2:W,y1:y,y2:y,stroke:'#141E31','stroke-width':1});
  // funnel body (wide top -> narrow bottom)
  const top=[60,W-60],bot=[W/2-46,W/2+46];
  mk('path',{d:`M${top[0]} 52 L${top[1]} 52 L${bot[1]} 372 L${bot[0]} 372 Z`,fill:'url(#fnl)',stroke:'#2A3550','stroke-width':1.2});
  const xAt=(y,side)=>{const t=(y-52)/320;return side<0?top[0]+(bot[0]-top[0])*t:top[1]+(bot[1]-top[1])*t;};
  // header + footer labels
  const txt=(x,y,s,c,a,sz,w)=>{const e=mk('text',{x,y,fill:c,'font-size':sz||11,'font-family':'JetBrains Mono,monospace','text-anchor':a||'middle','font-weight':w||600});e.textContent=s;return e;};
  const tTop=txt(W/2,36,'','#9FB0C8','middle',11.5,700);
  const tBot=txt(W/2,404,'','#F3BE62','middle',12.5,800);
  const labs=[];
  // filter layers
  const gates=layers.map(L=>{
    const xl=xAt(L.y,-1),xr=xAt(L.y,1);
    const ln=mk('line',{x1:xl,x2:xr,y1:L.y,y2:L.y,stroke:L.c,'stroke-width':2.2,'stroke-dasharray':'7 5',opacity:.85});
    labs.push([txt(W/2,L.y-9,'',L.c,'middle',10.5,700),L.label]);
    return {L,ln,xl,xr};});
  // exit slot
  mk('rect',{x:W/2-46,y:372,width:92,height:8,rx:4,fill:'#F3BE62',opacity:.85});
  const relabel=()=>{tTop.textContent=L('TÍN HIỆU BABYBUMP STANDARD','BABYBUMP STANDARD SIGNALS');tBot.textContent=L('TÍN HIỆU PRO','PRO SIGNALS');labs.forEach(x=>x[0].textContent=L(x[1][0],x[1][1]));};
  relabel();document.addEventListener('kz:lang',relabel);
  host.appendChild(svg);

  const $=id=>document.getElementById(id);let nIn=0,nOut=0,nPass=0;
  const upd=()=>{$('fcIn').textContent=nIn;$('fcOut').textContent=nOut;$('fcPass').textContent=nPass;};
  const live=$('fcLive');
  const liveInit=()=>{if(live&&(live.textContent==='đang lọc…'||live.textContent==='filtering…'))live.textContent=L('đang lọc…','filtering…');};liveInit();document.addEventListener('kz:lang',liveInit);
  // deterministic pseudo-random so the illustration is stable
  let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
  const drop=()=>{
    nIn++;const buy=rnd()<.5,col=buy?'#00E676':'#FF1744';
    // which gate stops it (−1 = passes). Roughly: ~55% stopped somewhere.
    const r=rnd();const stopAt=r<.24?0:r<.42?1:r<.55?2:-1;
    const x0=W/2+(rnd()-.5)*(top[1]-top[0]-60);
    const g=mk('g',{});const c=mk('circle',{cx:x0,cy:58,r:7,fill:col,opacity:.95},g);
    const t=mk('text',{x:x0,y:61.5,'font-size':8.5,'text-anchor':'middle',fill:'#03170C','font-family':'JetBrains Mono,monospace','font-weight':800},g);t.textContent=buy?'B':'S';
    const endY=stopAt<0?376:layers[stopAt].y-8,xEnd=stopAt<0?W/2+(rnd()-.5)*50:Math.min(Math.max(x0,xAt(endY,-1)+14),xAt(endY,1)-14);
    const dur=stopAt<0?2600:900+stopAt*700,t0=performance.now();
    const step=now=>{const p=Math.min(1,(now-t0)/dur),e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
      const y=58+(endY-58)*e,x=x0+(xEnd-x0)*e;c.setAttribute('cx',x);c.setAttribute('cy',y);t.setAttribute('x',x);t.setAttribute('y',y+3.5);
      if(p<1){requestAnimationFrame(step);return;}
      if(stopAt>=0){nOut++;const G=gates[stopAt];G.ln.setAttribute('opacity','1');setTimeout(()=>G.ln.setAttribute('opacity','.85'),300);
        c.setAttribute('fill','#2A3142');c.setAttribute('stroke',G.L.c);t.textContent='⛔';t.setAttribute('fill','#fff');
        if(live)live.textContent='⛔ '+L(G.L.why[0],G.L.why[1]);
        setTimeout(()=>{g.style.transition='opacity .6s';g.style.opacity='0';setTimeout(()=>g.remove(),650);},700);}
      else{nPass++;c.setAttribute('r',8.5);c.setAttribute('stroke','#F3BE62');c.setAttribute('stroke-width',2);if(live)live.textContent=L('✓ đủ điều kiện PRO','✓ PRO-qualified');
        setTimeout(()=>{g.style.transition='opacity .6s';g.style.opacity='0';setTimeout(()=>g.remove(),650);},500);}
      upd();};
    requestAnimationFrame(step);};
  if(reduce){nIn=24;nOut=13;nPass=11;upd();if(live)live.textContent=L('minh hoạ','illustration');}
  else{let vis=true,timer=null;
    const run=()=>{clearInterval(timer);timer=setInterval(()=>{if(vis&&!document.hidden)drop();},780);};
    if('IntersectionObserver' in window)new IntersectionObserver(e=>{vis=e[0].isIntersecting;}).observe(host);
    for(let i=0;i<3;i++)setTimeout(drop,i*260);run();}
}

/* ---------- Evidence tabs: Vàng / Nasdaq ---------- */
const tabs=document.querySelectorAll('[data-ev]');
if(tabs.length){
  let cur='xau';
  const set=m=>{cur=m;tabs.forEach(b=>b.setAttribute('aria-selected',b.dataset.ev===m?'true':'false'));
    const key=(m==='nq'?'n':'x')+(document.documentElement.lang==='en'?'en':'');
    document.querySelectorAll('#evGrid [data-x]').forEach(e=>{const v=e.dataset[key]!=null?e.dataset[key]:e.dataset[m==='nq'?'n':'x'];if(v!=null)e.textContent=v;});};
  tabs.forEach(b=>b.addEventListener('click',()=>set(b.dataset.ev)));
  document.addEventListener('kz:lang',()=>set(cur));set('xau');
}
})();
