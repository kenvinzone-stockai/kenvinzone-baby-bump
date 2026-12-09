/* BABYBUMP 1234 · site logic — theme, menu, chart replay, risk calculator, register modal */
(function(){
'use strict';

/* ---------- Theme + menu ---------- */
const root=document.documentElement;
const themeBtn=document.getElementById('kzTheme');
if(themeBtn){
  themeBtn.setAttribute('aria-pressed',root.dataset.theme==='light'?'true':'false');
  themeBtn.addEventListener('click',()=>{
    const next=root.dataset.theme==='light'?'dark':'light';
    root.dataset.theme=next;
    try{localStorage.setItem('kz-theme',next);}catch(e){}
    try{document.cookie='kz-theme='+next+';path=/;domain=.kenvinzone.com;max-age=31536000;SameSite=Lax';}catch(e){}
    themeBtn.setAttribute('aria-pressed',next==='light'?'true':'false');
  });
}
const menu=document.getElementById('kzMenu'),nav=document.getElementById('kzNav');
if(menu&&nav){
  menu.addEventListener('click',()=>{const o=nav.classList.toggle('open');menu.setAttribute('aria-expanded',o?'true':'false');});
  nav.addEventListener('click',e=>{if(e.target.tagName==='A'){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');}});
}

/* ---------- Chart renderer (no oscillator panel, no internal parameters) ---------- */
const C={up:'#00E676',dn:'#FF1744',t2u:'#FFD54F',t2d:'#FF8A65',storm:'#8A93A6',grid:'#18233A',axis:'#7D8BA3',
  cu:'#26A69A',cd:'#EF5350',good:'#4DFFA0',bad:'#FF5C7A',s:['#5EEAD4','#60A5FA','#C084FC','#F472B6']};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
function el(t,a,x){let s='<'+t;for(const k in a)s+=' '+k+'="'+a[k]+'"';return s+(x!=null?'>'+x+'</'+t+'>':'/>');}
const TL=(vi,en)=>document.documentElement.lang==='en'?en:vi;
const fmtR=v=>(v>=0?'+':'')+v.toFixed(2)+'R';
function isStorm(D,i){return D.d1[i]!==D.d2[i]||(D.c[i]<=Math.max(D.tsl1[i],D.tsl2[i])&&D.c[i]>=Math.min(D.tsl1[i],D.tsl2[i]));}

function drawChart(D,R,cur,focus,opt){
  opt=opt||{};
  const W=980,P1=opt.h||420,L=8,RA=62,plotW=W-L-RA,n=D.n,bw=plotW/n,H=P1+(opt.timeline?66:24);
  const X=i=>L+bw*(i+0.5);
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<n;i++){lo=Math.min(lo,D.l[i],D.tsl1[i],D.tsl2[i]);hi=Math.max(hi,D.h[i],D.tsl1[i],D.tsl2[i]);}
  lo-=10;hi+=16;
  const Y=v=>10+(hi-v)/(hi-lo)*(P1-20);
  const last=Math.min(cur,n-1);
  let g=el('rect',{x:0,y:0,width:W,height:H,fill:'#0B1220'});
  const step=20;for(let p=Math.ceil(lo/step)*step;p<=hi;p+=step){
    g+=el('line',{x1:L,x2:L+plotW,y1:Y(p).toFixed(1),y2:Y(p).toFixed(1),stroke:C.grid,'stroke-width':1});
    g+=el('text',{x:L+plotW+6,y:(Y(p)+4).toFixed(1),fill:C.axis,'font-size':11,'font-family':'JetBrains Mono,monospace'},p.toFixed(0));}
  // cloud
  for(let i=1;i<=last;i++){
    const st=isStorm(D,i),c=st?C.storm:(D.d1[i]===1?C.up:C.dn);
    const a0=D.tsl1[i-1],b0=D.tsl2[i-1],a=D.tsl1[i],b=D.tsl2[i];
    g+=el('path',{d:`M${X(i-1).toFixed(1)} ${Y(Math.max(a0,b0)).toFixed(1)}L${(X(i)+.4).toFixed(1)} ${Y(Math.max(a,b)).toFixed(1)}L${(X(i)+.4).toFixed(1)} ${Y(Math.min(a,b)).toFixed(1)}L${X(i-1).toFixed(1)} ${Y(Math.min(a0,b0)).toFixed(1)}Z`,fill:c,opacity:st?.30:.22});
  }
  // signal strips
  for(const t of R.trades)if(t.i<=last)g+=el('rect',{x:(X(t.i)-bw/2).toFixed(1),y:4,width:bw.toFixed(1),height:P1-8,fill:C.up,opacity:.09});
  // plan zones for focused trades
  for(const t of R.trades){if(t.i>last||!focus.includes(t.k))continue;
    const end=t.exit&&t.exit.i<=last?t.exit.i:last,x0=X(t.i),w=Math.max(X(end)+bw/2-x0,bw);
    g+=el('rect',{x:x0.toFixed(1),y:Y(t.entry+t.R).toFixed(1),width:w.toFixed(1),height:(Y(t.entry)-Y(t.entry+t.R)).toFixed(1),fill:C.up,opacity:.10});
    g+=el('rect',{x:x0.toFixed(1),y:Y(t.entry).toFixed(1),width:w.toFixed(1),height:(Y(t.sl0)-Y(t.entry)).toFixed(1),fill:C.dn,opacity:.10});
    const ln=(v,c,lab)=>{g+=el('line',{x1:x0.toFixed(1),x2:(x0+w).toFixed(1),y1:Y(v).toFixed(1),y2:Y(v).toFixed(1),stroke:c,'stroke-width':1.1,'stroke-dasharray':'5 4'});
      g+=el('text',{x:(x0+w+3).toFixed(1),y:(Y(v)+3).toFixed(1),fill:c,'font-size':10,'font-family':'JetBrains Mono,monospace'},lab);};
    ln(t.entry+t.R,C.good,'1R·S'+(t.k+1));ln(t.entry,'#D8DEE9','Entry');ln(t.sl0,C.bad,'SL');}
  // trailing lines (soft, broken at flips)
  const line=(v,d,cu,cd,w,dash)=>{let p='';
    const flush=(dir)=>{if(p)g+=el('path',{d:p,fill:'none',stroke:dir===1?cu:cd,'stroke-width':w,'stroke-linejoin':'round','stroke-linecap':'round','stroke-dasharray':dash||'none'});p='';};
    for(let i=0;i<=last;i++){if(i>0&&d[i]!==d[i-1]){flush(d[i-1]);g+=el('circle',{cx:X(i).toFixed(1),cy:Y(v[i]).toFixed(1),r:dash?3:5,fill:d[i]===1?cu:cd});}
      p+=(p?'L':'M')+X(i).toFixed(1)+' '+Y(v[i]).toFixed(1);}
    flush(d[last]);};
  line(D.tsl1,D.d1,C.up,C.dn,3);
  line(D.tsl2,D.d2,C.t2u,C.t2d,1.8,'2 4');
  // candles
  for(let i=0;i<=last;i++){const up=D.c[i]>=D.o[i],c=up?C.cu:C.cd,op=isStorm(D,i)?.45:1;
    const yt=Y(Math.max(D.o[i],D.c[i])),yb=Y(Math.min(D.o[i],D.c[i]));
    g+='<g opacity="'+op+'">'+el('line',{x1:X(i).toFixed(1),x2:X(i).toFixed(1),y1:Y(D.h[i]).toFixed(1),y2:Y(D.l[i]).toFixed(1),stroke:c,'stroke-width':1.2})
      +el('rect',{x:(X(i)-bw*.33).toFixed(1),y:yt.toFixed(1),width:(bw*.66).toFixed(1),height:Math.max(1.2,yb-yt).toFixed(1),fill:c})+'</g>';}
  // storm / clear markers
  if(opt.marks!==false)for(let i=1;i<=last;i++){const a=isStorm(D,i),b=isStorm(D,i-1);if(a!==b)
    g+=el('text',{x:X(i).toFixed(1),y:(Y(D.h[i])-9).toFixed(1),'text-anchor':'middle','font-size':12,fill:a?'#C3CAD7':'#FFD54F'},a?'⛈':'☀');}
  // entry labels (grouped by bar)
  const byBar={};for(const t of R.trades)if(t.i<=last)(byBar[t.i]=byBar[t.i]||[]).push(t);
  for(const i in byBar){const ts=byBar[i],x=X(+i),y=Y(D.l[i])+10;
    const txt=ts.length===4?'BUY':'B'+ts.map(t=>t.k+1).join('·');const w=Math.max(26,txt.length*7.4+10);
    g+=el('path',{d:`M${(x-5).toFixed(1)} ${(y+6).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}L${(x+5).toFixed(1)} ${(y+6).toFixed(1)}Z`,fill:'#00A152'});
    g+='<g>'+el('title',{},TL('Tín hiệu BUY · Setup ','BUY signal · Setup ')+ts.map(t=>t.k+1).join('·'))+el('rect',{x:(x-w/2).toFixed(1),y:(y+6).toFixed(1),width:w.toFixed(1),height:17,rx:3,fill:'#00A152'})
      +el('text',{x:x.toFixed(1),y:(y+18.5).toFixed(1),'text-anchor':'middle','font-size':11,'font-weight':700,fill:'#fff','font-family':'JetBrains Mono,monospace'},txt)+'</g>';}
  for(const b of R.blocked){if(b.i>last||b.fail[0]==='Setup đang có lệnh')continue;const x=X(b.i),y=Y(D.l[b.i])+12;
    g+='<g>'+el('title',{},TL('Tín hiệu bị chặn · ','Blocked signal · ')+(b.fail.some(f=>f.indexOf('T-SL2')>=0)?TL('giá đang trong vùng bão','price inside the storm zone'):TL('xu hướng chưa xác nhận','trend not confirmed')))
      +el('rect',{x:(x-14).toFixed(1),y:y.toFixed(1),width:28,height:16,rx:3,fill:'#2A3142',stroke:'#59627A'})
      +el('text',{x:x.toFixed(1),y:(y+12).toFixed(1),'text-anchor':'middle','font-size':10,fill:'#E5E7EB'},'⛔')+'</g>';}
  // partial + exits
  for(const t of R.trades){if(t.i>last)continue;
    if(t.partial&&t.partial.i<=last){const x=X(t.partial.i),y=Y(t.partial.price);
      g+='<g>'+el('title',{},'S'+(t.k+1)+TL(' chốt 60% tại +1R',' took 60% at +1R'))+el('path',{d:`M${x.toFixed(1)} ${(y-6).toFixed(1)}L${(x+6).toFixed(1)} ${y.toFixed(1)}L${x.toFixed(1)} ${(y+6).toFixed(1)}L${(x-6).toFixed(1)} ${y.toFixed(1)}Z`,fill:C.good,stroke:'#052e16'})+'</g>';}}
  const ex={};for(const t of R.trades)if(t.exit&&t.exit.i<=last)(ex[t.exit.i]=ex[t.exit.i]||[]).push(t);
  for(const i in ex){const ts=ex[i],sum=ts.reduce((a,t)=>a+t.res,0),x=X(+i),y=Y(ts[0].exit.price),c=sum>=0?C.good:C.bad;
    const tip=TL('THOÁT LỆNH · ','EXIT · ')+ts.length+TL(' lệnh · ',' trades · ')+fmtR(sum)+'\n'+ts.map(t=>'S'+(t.k+1)+' · '+fmtR(t.res)).join('\n');
    g+='<g class="xm">'+el('title',{},esc(tip))+el('circle',{cx:x.toFixed(1),cy:y.toFixed(1),r:9,fill:'transparent'})
      +el('path',{d:`M${(x-5).toFixed(1)} ${(y-5).toFixed(1)}L${(x+5).toFixed(1)} ${(y+5).toFixed(1)}M${(x+5).toFixed(1)} ${(y-5).toFixed(1)}L${(x-5).toFixed(1)} ${(y+5).toFixed(1)}`,stroke:c,'stroke-width':2.6,'stroke-linecap':'round'})+'</g>';
    if(opt.exitText)g+=el('text',{x:(x+10).toFixed(1),y:(y+16).toFixed(1),'font-size':10.5,fill:c,'font-family':'JetBrains Mono,monospace'},ts.length+TL(' lệnh · ',' trades · ')+fmtR(sum));}
  // setup timeline (no oscillator): dot where each setup confirms
  if(opt.timeline){const ty=P1+12;
    g+=el('text',{x:L,y:ty+2,fill:C.axis,'font-size':10.5,'font-family':'JetBrains Mono,monospace'},'SETUP ①–④');
    for(let k=0;k<4;k++){const yy=ty+12+k*11;
      g+=el('line',{x1:L+70,x2:L+plotW,y1:yy,y2:yy,stroke:C.grid});
      for(let i=1;i<=last;i++){const s=D.sig[k];if(s[i]>0&&s[i-1]<=0)g+=el('circle',{cx:X(i).toFixed(1),cy:yy,r:3.6,fill:C.s[k]});}
      g+=el('text',{x:L+56,y:yy+3.5,fill:C.s[k],'font-size':10,'font-family':'JetBrains Mono,monospace','text-anchor':'end'},String(k+1));}}
  if(cur<n)g+=el('line',{x1:(X(last)+bw/2).toFixed(1),x2:(X(last)+bw/2).toFixed(1),y1:4,y2:P1-4,stroke:'#FFD54F','stroke-width':1,opacity:.5,'stroke-dasharray':'2 3'});
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+TL('Biểu đồ nến minh hoạ BABYBUMP 1234','BABYBUMP 1234 illustrative candlestick chart')+'">'+g+'</svg>';
}

/* ---------- Hero: terminal slider (full static charts) ---------- */
const hero=document.getElementById('heroChart');
if(hero&&window.build){
  const S=[
    {D:build(SCEN.A),o:{},cap:['US100 · M1 · NHỒI 4 LỆNH','US100 · M1 · 4 SCALED ENTRIES'],st:['clear',['☀ TRỜI QUANG','☀ CLEAR SKY']],info:['4 lệnh · ✕ cắt theo T-SL2','4 trades · ✕ cut with T-SL2'],f:[0]},
    {D:build(SCEN.C),o:{},cap:['US100 · M1 · VÙNG BÃO','US100 · M1 · STORM ZONE'],st:['storm',['⛈ VÙNG BÃO → ☀','⛈ STORM ZONE → ☀']],info:['Sideway: tín hiệu bị khoá ⛔','Sideways: signals locked ⛔'],f:[]},
    {D:build(SCEN.D),o:{noT2Exit:true},cap:['US100 · M1 · GỒNG THEO T-SL','US100 · M1 · RIDING WITH T-SL'],st:['clear',['📈 GỒNG TREND','📈 RIDING THE TREND']],info:['Runner bám T-SL gốc','Runner trails the base T-SL'],f:[]}];
  S.forEach(x=>x.R=simulate(x.D,x.o));
  let k=0,timer=null;const $=id=>document.getElementById(id);
  const go=n=>{k=(n+S.length)%S.length;const x=S[k];
    hero.innerHTML=drawChart(x.D,x.R,x.D.n,x.f,{h:360,marks:k===1});
    $('heroCap').textContent=TL(x.cap[0],x.cap[1]);$('heroStatus').className='status '+x.st[0];$('heroStatus').textContent=TL(x.st[1][0],x.st[1][1]);$('heroInfo').textContent=TL(x.info[0],x.info[1]);
    $('heroIdx').textContent=(k+1)+' / '+S.length;
    document.querySelectorAll('#heroDots i').forEach((d,j)=>d.classList.toggle('on',j===k));
    document.querySelectorAll('[data-hs]').forEach((b,j)=>b.setAttribute('aria-selected',j===k?'true':'false'));};
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const start=()=>{if(reduce)return;clearInterval(timer);timer=setInterval(()=>go(k+1),6500);};
  $('heroPrev').onclick=()=>{go(k-1);start();};$('heroNext').onclick=()=>{go(k+1);start();};
  document.querySelectorAll('[data-hs]').forEach(b=>b.addEventListener('click',()=>{go(+b.dataset.hs);start();}));
  const term=$('heroTerm');term.addEventListener('mouseenter',()=>clearInterval(timer));term.addEventListener('mouseleave',start);
  go(0);start();
  document.addEventListener('kz:lang',()=>go(k));
}

/* ---------- Hero background: 12 clean-wick candlestick archetypes + Kumo cloud + glowing trajectory ---------- */
const cvs=document.getElementById('bbCanvas');
if(cvs&&cvs.getContext){
  const ctx=cvs.getContext('2d');const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const N=48,list=[];let p=.26;
  const arch=[
    {d:.085,up:.015,dn:.020},{d:.042,up:.055,dn:.025},{d:-.018,up:.068,dn:.014},{d:-.065,up:.022,dn:.018},
    {d:.008,up:.052,dn:.056},{d:.022,up:.012,dn:.095},{d:.098,up:.012,dn:.010},{d:.028,up:.042,dn:.036},
    {d:-.044,up:.030,dn:.022},{d:-.024,up:.018,dn:.078},{d:.072,up:.020,dn:.016},{d:.012,up:.034,dn:.030}
  ];
  for(let i=0;i<N;i++){
    const a=arch[i%12],o=p;let c=o+a.d+Math.sin(i*1.37)*.012;
    if(c>.84){p=.34+((i*7)%10)*.014;c=p+a.d*.8;}else if(c<.16){p=.24;c=p+Math.abs(a.d);}
    const tb=Math.max(o,c),bb=Math.min(o,c);
    list.push({o,c,h:Math.min(.95,tb+a.up),l:Math.max(.05,bb-a.dn)});p=c;
  }
  const drawCleanCandle=(x,bw,yh,yl,bt,bh,fc,wc,sw)=>{
    const bb=bt+bh;
    if(yh<bt-.5){ctx.beginPath();ctx.moveTo(x,yh);ctx.lineTo(x,bt);ctx.strokeStyle=wc;ctx.lineWidth=sw;ctx.stroke();}
    if(yl>bb+.5){ctx.beginPath();ctx.moveTo(x,bb);ctx.lineTo(x,yl);ctx.strokeStyle=wc;ctx.lineWidth=sw;ctx.stroke();}
    ctx.fillStyle=fc;ctx.fillRect(x-bw/2,bt,bw,bh);
    ctx.strokeStyle=wc;ctx.lineWidth=.9;ctx.strokeRect(x-bw/2,bt,bw,bh);
  };
  let t=0,vis=true;
  const size=()=>{const r=cvs.parentElement.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5);if(r.width<=0||r.height<=0)return;cvs.width=Math.round(r.width*dpr);cvs.height=Math.round(r.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);};
  const draw=()=>{const w=cvs.clientWidth,h=cvs.clientHeight;if(!w||!h)return;const light=document.documentElement.dataset.theme==='light';
    ctx.clearRect(0,0,w,h);
    const gs=48,sx=(t*10)%gs;ctx.strokeStyle=light?'rgba(0,161,82,.07)':'rgba(0,230,118,.05)';ctx.lineWidth=1;
    for(let x=-gs;x<w+gs*2;x+=gs){ctx.beginPath();ctx.moveTo(x-sx,-40);ctx.lineTo(x-sx-24,h+40);ctx.stroke();}
    for(let y=0;y<h+gs;y+=gs){ctx.beginPath();ctx.moveTo(-40,y);ctx.lineTo(w+40,y);ctx.stroke();}
    ctx.font="800 "+Math.max(24,Math.min(46,Math.round(w*.032)))+"px 'JetBrains Mono',monospace";
    ctx.fillStyle=light?'rgba(0,161,82,.06)':'rgba(0,230,118,.055)';ctx.fillText('BABYBUMP 1234 · CLOUD',w*.46-((t*5)%90),80);
    const sp=Math.max(22,w/42),lw=N*sp,sh=(t*20)%lw,tY=12,tH=Math.min(160,h*.28);
    for(let ps=0;ps<2;ps++)for(let i=0;i<N;i++){const c=list[i],x=i*sp-sh+ps*lw;if(x<-sp||x>w+sp)continue;
      const up=c.c>=c.o,yo=tY+(1-c.o)*tH,yc=tY+(1-c.c)*tH,yh=tY+(1-c.h)*tH,yl=tY+(1-c.l)*tH;
      const bt=Math.min(yo,yc),bh=Math.max(2.5,Math.abs(yc-yo)),bw=Math.max(7,sp*.48);
      const wc=up?(light?'rgba(0,135,63,.36)':'rgba(0,230,118,.58)'):(light?'rgba(213,0,50,.22)':'rgba(255,23,68,.40)');
      const fc=up?(light?'rgba(0,161,82,.24)':'rgba(0,230,118,.32)'):(light?'rgba(213,0,50,.15)':'rgba(255,23,68,.22)');
      drawCleanCandle(x,bw,yh,yl,bt,bh,fc,wc,1.4);
    }
    if(w<820)return;
    const pts=[[.04,.84],[.18,.70],[.28,.74],[.44,.54],[.56,.60],[.74,.36],[.92,.20]];
    const P=pts.map((q,idx)=>[q[0]*w,q[1]*h+Math.sin(t*.8+idx*.7)*4]);
    // Dual-tint Kumo cloud band (Storm gray left -> Clear emerald right)
    const cg=ctx.createLinearGradient(0,0,w,0);
    cg.addColorStop(0,light?'rgba(102,112,138,.08)':'rgba(138,147,166,.11)');
    cg.addColorStop(.38,light?'rgba(0,161,82,.07)':'rgba(0,230,118,.09)');
    cg.addColorStop(1,light?'rgba(0,161,82,.04)':'rgba(0,230,118,.06)');
    ctx.beginPath();P.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]+26):ctx.moveTo(q[0],q[1]+26));for(let i=P.length-1;i>=0;i--)ctx.lineTo(P[i][0],P[i][1]+66);ctx.closePath();
    ctx.fillStyle=cg;ctx.fill();
    const g=ctx.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(138,147,166,.12)');g.addColorStop(.45,light?'rgba(0,161,82,.48)':'rgba(0,230,118,.68)');g.addColorStop(1,light?'rgba(168,106,6,.55)':'rgba(243,190,98,.85)');
    ctx.save();
    ctx.shadowColor=light?'rgba(0,161,82,.2)':'rgba(0,230,118,.5)';ctx.shadowBlur=light?6:14;
    ctx.strokeStyle=g;ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();P.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();
    const head=P[P.length-1],prev=P[P.length-2],ang=Math.atan2(head[1]-prev[1],head[0]-prev[0]),hl=12;
    ctx.beginPath();ctx.moveTo(head[0],head[1]);ctx.lineTo(head[0]-hl*Math.cos(ang-.45),head[1]-hl*Math.sin(ang-.45));
    ctx.moveTo(head[0],head[1]);ctx.lineTo(head[0]-hl*Math.cos(ang+.45),head[1]-hl*Math.sin(ang+.45));
    ctx.strokeStyle=light?'rgba(168,106,6,.75)':'rgba(243,190,98,.92)';ctx.stroke();
    ctx.fillStyle=light?'rgba(168,106,6,.18)':'rgba(243,190,98,.26)';ctx.beginPath();ctx.arc(head[0],head[1],6+Math.sin(t*2.4)*2.2,0,Math.PI*2);ctx.fill();
    ctx.restore();
  };
  size();draw();addEventListener('resize',()=>{size();draw();});
  if(themeBtn)themeBtn.addEventListener('click',()=>requestAnimationFrame(draw));
  if(!reduce&&'IntersectionObserver' in window){new IntersectionObserver(e=>{vis=e[0].isIntersecting;}).observe(cvs);
    let odd=false;const loop=()=>{odd=!odd;if(vis&&odd&&!document.hidden){t+=1/30;draw();}requestAnimationFrame(loop);};requestAnimationFrame(loop);}
}

/* ---------- Replay section ---------- */
const META={
 A:{title:'Trend đẹp · nhồi 4 lệnh',sub:'1 xu hướng · 4 Setup · 4 lệnh',steps:[
   {b:14,t:'Mây còn chưa quang',x:'Hai đường Trailing vừa lật lên nhưng các Setup chưa xác nhận động lượng. Hệ thống đứng ngoài.'},
   {b:18,f:[0],t:'B1 · lệnh đầu tiên',x:'Setup ① xác nhận trong trời quang: giá trên cả hai đường Trailing và trên cấu trúc xu hướng. SL đặt tại T-SL, rủi ro 1R biết trước.'},
   {b:21,f:[1],t:'B2 · nhồi lệnh thứ hai',x:'Setup ② xác nhận. Mỗi Setup có lệnh riêng với SL và 1R riêng, không gộp chung.'},
   {b:27,f:[2],t:'B3 · lệnh thứ ba',x:'Xu hướng tiếp diễn, Setup ③ xác nhận. Đang giữ 3/4 lệnh.'},
   {b:33,f:[3],t:'B4 · đủ 4 lệnh',x:'Setup ④ (nhịp chậm nhất) xác nhận. Đạt giới hạn 4 lệnh cùng chiều.'},
   {b:38,f:[0],t:'S1 chạm +1R → chốt 60%',x:'Lệnh đầu tiên chạm 1R: chốt 60%, dời SL về hoà vốn. 40% còn lại chạy theo Trailing.'},
   {b:46,f:[1,2],t:'S2, S3 cũng an toàn',x:'S2, S3 lần lượt chạm 1R và về hoà vốn. Rủi ro của chuỗi lệnh gần như đã khoá.'},
   {b:59,f:[0,1,2,3],t:'✕ Guard line cắt lệnh',x:'Nến đóng dưới đường bảo vệ T-SL2. Toàn bộ runner thoát cùng lúc tại dấu ✕ — rê chuột vào ✕ để xem từng lệnh.'},
   {b:71,t:'Tổng kết chuỗi lệnh',x:'4 lệnh đều có lãi. Xem bảng R bên dưới.'}]},
 B:{title:'Vào xong đảo chiều',sub:'Guard line cắt lỗ sớm',steps:[
   {b:15,t:'Nhịp hồi tăng',x:'Hai đường Trailing đã lật lên, giá hồi về vùng đỉnh cũ.'},
   {b:18,f:[0],t:'B1',x:'Setup ① xác nhận trong trời quang → lệnh S1.'},
   {b:19,f:[1],t:'B2',x:'Setup ② xác nhận ngay nến sau → lệnh S2.'},
   {b:21,f:[0,1],t:'Lực mua cạn',x:'Giá nhích thêm rất ít, chưa tới 1R. Thanh khoản yếu.'},
   {b:24,f:[0,1],t:'✕ Thoát sớm bằng Guard line',x:'Nến đóng dưới đường bảo vệ: cắt cả hai lệnh ở khoảng −0.2R / −0.3R thay vì chờ −1R tại T-SL gốc.'},
   {b:26,t:'⛈ Giá chui vào mây',x:'Setup ③ vừa xác nhận nhưng giá đang trong vùng bão → tín hiệu bị vô hiệu hoá (⛔).'},
   {b:34,t:'Nếu không có Guard line',x:'Giá rơi tiếp về T-SL gốc. Không có đường bảo vệ, 3 lệnh sẽ cùng chạm SL gần −1R mỗi lệnh.'},
   {b:47,t:'Tổng kết',x:'Có Guard line: tổng khoảng −0.5R. Không có Guard line: khoảng −2.75R trên cùng đoạn giá.'}]},
 C:{title:'Sideway trong mây bão',sub:'Mọi tín hiệu bị khoá',steps:[
   {b:10,t:'⛈ Máy bay vào mây',x:'Hai đường Trailing ngược chiều, giá kẹt ở giữa. Mây chuyển xám, nến mờ đi.'},
   {b:14,t:'⛔ Tín hiệu bị khoá',x:'Một Setup xác nhận, nhưng vì đang trong vùng bão nên không có lệnh.'},
   {b:22,t:'⛔ Lại bị khoá',x:'Đi ngang tiếp tục. Ở đây phần lớn hệ thống trend-following sẽ bị cắt lỗ liên tục.'},
   {b:33,t:'⛔ Áp sát mép mây',x:'Giá chạm mép trên nhưng chưa đóng cửa ra ngoài → vẫn khoá.'},
   {b:34,t:'☀ Thoát khỏi mây',x:'Nến đóng trên đường bảo vệ, hai đường cùng hướng lên. Mây chuyển xanh: trời quang.'},
   {b:37,f:[1,2],t:'B2·B3 vào lệnh',x:'Các Setup xác nhận ngay khi trời quang → vào lệnh đúng lúc xu hướng mới bắt đầu.'},
   {b:45,f:[3],t:'B4 nhồi thêm',x:'Setup ④ xác nhận, thêm lệnh thứ ba trong cùng xu hướng.'},
   {b:49,t:'Lệnh đang chạy',x:'3 lệnh đang mở, mỗi lệnh được quản lý riêng.'}]}
};
const META_EN={
 A:{steps:[
   {t:"The sky isn't clear yet",x:"Both Trailing lines have just flipped up, but the Setups haven't confirmed momentum. The system stays out."},
   {t:"B1 · first entry",x:"Setup ① confirms under a clear sky: price is above both Trailing lines and the trend structure. SL sits at T-SL, 1R risk known upfront."},
   {t:"B2 · second entry",x:"Setup ② confirms. Each Setup has its own trade with its own SL and 1R, never merged."},
   {t:"B3 · third entry",x:"The trend continues and Setup ③ confirms. Holding 3/4 trades."},
   {t:"B4 · all 4 entries",x:"Setup ④ (the slowest beat) confirms. The 4-trade same-direction limit is reached."},
   {t:"S1 hits +1R → take 60%",x:"The first trade reaches 1R: take 60% and move SL to breakeven. The remaining 40% follows the Trailing line."},
   {t:"S2, S3 are safe too",x:"S2 and S3 reach 1R in turn and move to breakeven. The chain's risk is now almost fully locked."},
   {t:"✕ Guard line exits",x:"A candle closes below the T-SL2 guard line. All runners exit together at the ✕ — hover the ✕ to see each trade."},
   {t:"Chain summary",x:"All 4 trades are profitable. See the R table below."}]},
 B:{steps:[
   {t:"Bullish pullback",x:"Both Trailing lines have flipped up, price pulls back toward the previous high."},
   {t:"B1",x:"Setup ① confirms under a clear sky → trade S1."},
   {t:"B2",x:"Setup ② confirms on the next candle → trade S2."},
   {t:"Buying pressure fades",x:"Price barely moves further, not yet at 1R. Liquidity is thin."},
   {t:"✕ Early exit via the Guard line",x:"A candle closes below the guard line: both trades are cut around −0.2R / −0.3R instead of waiting for −1R at the base T-SL."},
   {t:"⛈ Price slips into the cloud",x:"Setup ③ has just confirmed but price is inside the storm zone → the signal is disabled (⛔)."},
   {t:"Without the Guard line",x:"Price keeps falling to the base T-SL. Without the guard line, 3 trades would all hit SL at close to −1R each."},
   {t:"Summary",x:"With the Guard line: about −0.5R in total. Without it: about −2.75R on the same price action."}]},
 C:{steps:[
   {t:"⛈ The plane enters the cloud",x:"The two Trailing lines point in opposite directions, price is stuck in between. The cloud turns grey, candles fade."},
   {t:"⛔ Signal locked",x:"A Setup confirms, but price is in the storm zone so no trade is opened."},
   {t:"⛔ Locked again",x:"The range continues. This is where most trend-following systems get stopped out again and again."},
   {t:"⛔ Pressing the cloud edge",x:"Price touches the upper edge but hasn't closed outside → still locked."},
   {t:"☀ Out of the cloud",x:"A candle closes above the guard line, both lines point up. The cloud turns green: clear sky."},
   {t:"B2·B3 enter",x:"Setups confirm as soon as the sky clears → entries right as the new trend begins."},
   {t:"B4 adds on",x:"Setup ④ confirms, adding a third trade in the same trend."},
   {t:"Trades running",x:"3 trades open, each managed on its own."}]}
};
const stepTxt=(sc,k)=>{const s=META[sc].steps[k];if(document.documentElement.lang!=='en')return s;const e=META_EN[sc].steps[k];return {t:e.t,x:e.x};};
const rpChart=document.getElementById('rpChart');
if(rpChart&&window.build){
  const cache={};for(const k of ['A','B','C']){const D=build(SCEN[k]);cache[k]={D,R:simulate(D),R2:k==='B'?simulate(D,{noT2:true}):null};}
  let sc='A',k=0;
  const $=id=>document.getElementById(id);
  const table=(curBar)=>{const {D,R,R2}=cache[sc];let rows='',tot=0,closedN=0,openN=0;
    const barIdx=Math.min(curBar,D.n-1);
    for(const t of R.trades){
      if(t.i>curBar)continue;
      const isClosed=t.exit&&t.exit.i<=curBar&&t.res!=null;
      const hasPartial=t.partial&&t.partial.i<=curBar;
      let val,stText;
      if(isClosed){
        val=t.res;tot+=val;closedN++;
        stText=t.exit.why.indexOf('T-SL2')>=0?'Guard line ✕':t.exit.why.indexOf('[6]')>=0?TL('Đảo xu hướng','Trend flip'):'Stop';
      }else{
        openN++;
        const rawR=(D.c[barIdx]-t.entry)/t.R;
        val=hasPartial?0.6+0.4*rawR:rawR;tot+=val;
        stText='<span style="color:var(--bb-up)">'+TL('Đang chạy','Running')+'</span>';
      }
      rows+='<tr><td style="color:'+C.s[t.k]+'">S'+(t.k+1)+'</td><td>'+(hasPartial?'60% @1R ✓':'—')+'</td><td>'+stText+'</td><td class="r '+(val>=0?'up':'dn')+'">'+fmtR(val)+(isClosed?'':'*')+'</td></tr>';
    }
    if(!rows){
      rows='<tr><td colspan="4" class="muted" style="white-space:normal;padding:12px 8px">'+TL('Chưa có lệnh nào mở ở nến '+curBar+' — hệ thống đang đứng ngoài chờ xác nhận.','No trades open at candle '+curBar+' — the system is waiting outside for confirmation.')+'</td></tr>';
    }
    const totLabel=closedN&&!openN?TL('Tổng '+closedN+' lệnh đã đóng','Total '+closedN+' closed trades'):openN&&!closedN?TL('Đang mở '+openN+' lệnh (tạm tính*)',openN+' open trades (provisional*)'):closedN&&openN?TL('Tổng '+closedN+' đóng · '+openN+' mở*','Total '+closedN+' closed · '+openN+' open*'):TL('Trạng thái hiện tại','Current state');
    let h=TL('<table><thead><tr><th>Lệnh</th><th>Chốt 1 phần</th><th>Thoát</th><th class="r">Kết quả</th></tr></thead><tbody>','<table><thead><tr><th>Trade</th><th>Partial</th><th>Exit</th><th class="r">Result</th></tr></thead><tbody>')+rows+
      '<tr class="tot"><td colspan="3">'+totLabel+'</td><td class="r '+((closedN+openN)?(tot>=0?'up':'dn'):'')+'">'+((closedN+openN)?fmtR(tot):'—')+'</td></tr></tbody></table>';
    if(R2&&k>=META[sc].steps.length-2){const t2=R2.trades.reduce((a,t)=>a+(t.res||0),0);h+='<p class="hint" style="margin-top:10px">'+TL('Đối chứng cùng đoạn giá nếu tắt Guard line và lọc mây: ','Same price action with the Guard line and cloud filter turned off: ')+'<b class="dn">'+R2.trades.length+TL(' lệnh · ',' trades · ')+fmtR(t2)+'</b></p>';}
    $('rpRes').innerHTML=h;};
  const show=()=>{const M=META[sc],s=M.steps[k],{D,R}=cache[sc];
    rpChart.innerHTML=drawChart(D,R,s.b,s.f||[],{h:400,timeline:true});
    const tx=stepTxt(sc,k);$('rpK').textContent=TL('BƯỚC ','STEP ')+(k+1)+'/'+M.steps.length+TL(' · NẾN ',' · CANDLE ')+s.b;$('rpT').textContent=tx.t;$('rpX').textContent=tx.x;
    $('rpPrev').disabled=k===0;$('rpNext').disabled=k===M.steps.length-1;
    $('rpDots').innerHTML=M.steps.map((_,j)=>'<button type="button" class="'+(j===k?'on':'')+'" data-j="'+j+'" aria-label="'+TL('Bước ','Step ')+(j+1)+'">'+(j+1)+'</button>').join('');
    const s2=isStorm(D,Math.min(s.b,D.n-1)),st=$('rpStatus');st.className='status '+(s2?'storm':'clear');st.textContent=s2?TL('⛈ VÙNG BÃO','⛈ STORM ZONE'):TL('☀ TRỜI QUANG','☀ CLEAR SKY');
    table(s.b);};
  document.querySelectorAll('[data-sc]').forEach(b=>b.addEventListener('click',()=>{sc=b.dataset.sc;k=0;
    document.querySelectorAll('[data-sc]').forEach(x=>x.setAttribute('aria-selected',x===b?'true':'false'));show();}));
  $('rpPrev').onclick=()=>{if(k>0){k--;show();}};
  $('rpNext').onclick=()=>{if(k<META[sc].steps.length-1){k++;show();}};
  $('rpAll').onclick=()=>{k=META[sc].steps.length-1;show();};
  $('rpDots').onclick=e=>{const b=e.target.closest('button');if(b){k=+b.dataset.j;show();}};
  show();
  document.addEventListener('kz:lang',show);
}


/* ---------- Dual stop: Guard (T-SL2) vs Trend (T-SL1) ---------- */
const dc=document.getElementById('dualChart');
if(dc&&window.build){
  const $=id=>document.getElementById(id);let sc='D',mode='guard';
  const data={B:build(SCEN.B),D:build(SCEN.D)};
  const res=(D,t)=>{if(t.res!=null)return {v:t.res,open:false};const r=(D.c[D.n-1]-t.entry)/t.R;return {v:t.partial?0.6+0.4*r:r,open:true};};
  const show=()=>{const D=data[sc],R=simulate(D,mode==='trend'?{noT2Exit:true}:{});
    dc.innerHTML=drawChart(D,R,D.n,[],{h:340,marks:false,exitText:true});
    let rows='',tot=0;
    for(const t of R.trades){const x=res(D,t);tot+=x.v;
      rows+='<tr><td style="color:'+C.s[t.k]+'">S'+(t.k+1)+'</td><td>'+(t.partial?'60% @1R ✓':'—')+'</td><td>'+(x.open?TL('Đang gồng theo T-SL','Riding with T-SL'):t.exit.why.indexOf('T-SL2')>=0?TL('✕ Cắt theo T-SL2','✕ Cut by T-SL2'):t.exit.why.indexOf('Hard')>=0?TL('SL tại T-SL','SL at T-SL'):'Trailing T-SL')+'</td><td class="r '+(x.v>=0?'up':'dn')+'">'+fmtR(x.v)+(x.open?'*':'')+'</td></tr>';}
    $('dualRes').innerHTML=TL('<table><thead><tr><th>Lệnh</th><th>Chốt 1 phần</th><th>Thoát</th><th class="r">Kết quả</th></tr></thead><tbody>','<table><thead><tr><th>Trade</th><th>Partial</th><th>Exit</th><th class="r">Result</th></tr></thead><tbody>')+rows+
      '<tr class="tot"><td colspan="3">'+TL('Tổng '+R.trades.length+' lệnh','Total '+R.trades.length+' trades')+'</td><td class="r '+(tot>=0?'up':'dn')+'">'+fmtR(tot)+'</td></tr></tbody></table>'+
      (R.trades.some(t=>t.res==null)?'<p class="hint" style="margin-top:8px">'+TL('* Lệnh còn mở, tạm tính theo giá đóng cửa cuối.','* Trade still open, valued at the last close.')+'</p>':'');
    $('dualNote').textContent=sc==='D'
      ?(mode==='guard'?TL('Nhịp hồi xuyên T-SL2 → cắt sớm, khoá lợi nhuận. Nhưng xu hướng chạy tiếp mà bạn đã ra ngoài.','The pullback crosses T-SL2 → early cut, profit locked. But the trend continues after you are out.'):TL('Nhịp hồi chưa phá T-SL gốc → giữ lệnh, runner ăn trọn phần tiếp diễn của xu hướng.','The pullback holds above the base T-SL → the trade stays on and the runner captures the rest of the trend.'))
      :(mode==='guard'?TL('Vừa vào giá quay đầu → T-SL2 cắt ở khoảng −0.2R / −0.3R.','Price turns right after entry → T-SL2 cuts at about −0.2R / −0.3R.'):TL('Giữ lệnh đến T-SL gốc → mỗi lệnh lỗ gần trọn 1R.','Holding until the base T-SL → each trade loses close to the full 1R.'));};
  document.querySelectorAll('[data-dsc]').forEach(b=>b.addEventListener('click',()=>{sc=b.dataset.dsc;document.querySelectorAll('[data-dsc]').forEach(x=>x.setAttribute('aria-selected',x===b?'true':'false'));show();}));
  document.querySelectorAll('[data-dmode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.dmode;document.querySelectorAll('[data-dmode]').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));show();}));
  show();
  document.addEventListener('kz:lang',show);
}

/* ---------- Prop firm risk calculator ---------- */
const cal=document.getElementById('calc');
if(cal){
  const $=id=>document.getElementById(id);let pos=4;
  const money=v=>'$'+Math.round(v).toLocaleString('en-US');
  const upd=()=>{
    const acc=Math.max(0,+$('cAcc').value||0),dd=+$('cDD').value,risk=+$('cRisk').value;
    $('oDD').textContent=dd.toFixed(1)+'%';$('oRisk').textContent=risk.toFixed(2)+'%';
    const wave=pos*risk,ddUsd=acc*dd/100,waveUsd=acc*wave/100,waves=wave>0?Math.floor(dd/wave+1e-9):0,safe=dd*0.5/pos;
    $('rWave').textContent=wave.toFixed(2)+'% · '+money(waveUsd);
    $('rDD').textContent=dd.toFixed(1)+'% · '+money(ddUsd);
    $('rWaves').textContent=waves+TL(' chuỗi',waves===1?' chain':' chains');
    $('rSafe').textContent='≤ '+safe.toFixed(2)+TL('% / lệnh','% / trade');
    const pct=Math.min(100,wave/dd*100);const m=$('rMeter');m.style.width=pct+'%';
    m.style.background=pct<=50?'var(--bb-up)':pct<=80?'var(--kz-gold)':'var(--bb-dn)';
    $('rPct').textContent=pct.toFixed(0)+TL('% giới hạn lỗ ngày','% of the daily loss limit');
    const v=$('rVerdict');
    if(pct<=50){v.className='verdict ok';v.textContent=TL('An toàn: một chuỗi '+pos+' lệnh cùng chạm SL chỉ dùng '+pct.toFixed(0)+'% giới hạn lỗ ngày.','Safe: a chain of '+pos+' trades all hitting SL uses only '+pct.toFixed(0)+'% of the daily loss limit.');}
    else if(pct<100){v.className='verdict warn';v.textContent=TL('Cẩn trọng: một chuỗi '+pos+' lệnh thua trọn đã chiếm '+pct.toFixed(0)+'% giới hạn ngày. Nên hạ rủi ro mỗi lệnh.','Caution: a full losing chain of '+pos+' trades already takes '+pct.toFixed(0)+'% of the daily limit. Consider lowering risk per trade.');}
    else{v.className='verdict bad';v.textContent=TL('Nguy hiểm: một chuỗi '+pos+' lệnh thua trọn sẽ vượt giới hạn lỗ ngày. Hãy giảm rủi ro hoặc số lệnh tối đa.','Danger: a full losing chain of '+pos+' trades would breach the daily loss limit. Reduce risk or the max number of trades.');}
  };
  cal.addEventListener('input',upd);
  document.addEventListener('kz:lang',upd);
  cal.querySelectorAll('[data-pos]').forEach(b=>b.addEventListener('click',()=>{pos=+b.dataset.pos;
    cal.querySelectorAll('[data-pos]').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));upd();}));
  upd();
}

/* ---------- Register modal (Apps Script + Telegram fallback) ---------- */
const KZ_FORM_ENDPOINT='https://script.google.com/macros/s/AKfycbw2o1gP0WjUt8dPOT6O4TGRe5O6s2qmr37dL5Slr3xzx5b29YxWXPcLPlZuXiAaIIcTxw/exec';
const modal=document.getElementById('regModal');
if(modal){
  const $=id=>document.getElementById(id);let opened=Date.now(),lastFocus=null,payload='';
  const open=plan=>{opened=Date.now();lastFocus=document.activeElement;if(plan)$('fPlan').value=plan;
    $('fForm').hidden=false;$('fDone').hidden=true;$('fErr').hidden=true;
    modal.hidden=false;document.body.classList.add('modal-open');setTimeout(()=>$('fTv').focus(),40);};
  const close=()=>{modal.hidden=true;document.body.classList.remove('modal-open');if(lastFocus)lastFocus.focus();};
  window.openRegisterModal=open;
  document.querySelectorAll('[data-plan]').forEach(b=>b.addEventListener('click',()=>open(b.dataset.plan)));
  $('fClose').onclick=close;
  modal.addEventListener('click',e=>{if(e.target===modal)close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden)close();});
  const err=m=>{$('fErr').textContent=m;$('fErr').hidden=false;};
  $('fForm').addEventListener('submit',async e=>{
    e.preventDefault();$('fErr').hidden=true;
    const tv=$('fTv').value.trim().replace(/^@/,''),contact=$('fContact').value.trim(),email=$('fEmail').value.trim(),sel=$('fPlan'),plan=sel.options[sel.selectedIndex].text;
    if(!tv||!contact||!email){err(TL('Vui lòng điền đủ TradingView username, liên hệ và email.','Please fill in your TradingView username, contact and email.'));return;}
    if(!/^[A-Za-z0-9_.\-]{2,40}$/.test(tv)){err(TL('TradingView username chỉ gồm chữ, số, dấu gạch dưới, dấu chấm hoặc gạch ngang.','A TradingView username only contains letters, digits, underscores, dots or hyphens.'));return;}
    payload=TL('[ĐĂNG KÝ ','[SIGN-UP ')+(modal.dataset.product||'BABYBUMP 1234 CLOUD')+']\n• TV ID: '+tv+TL('\n• Gói: ','\n• Plan: ')+plan+'\n• Email: '+email+TL('\n• Liên hệ: ','\n• Contact: ')+contact;
    $('fPayload').textContent=payload;$('fTg').href='https://t.me/kenvinhoang?text='+encodeURIComponent(payload);
    let sent=false;const btn=$('fSubmit');
    if(KZ_FORM_ENDPOINT&&Date.now()-opened>2500){
      const old=btn.textContent;btn.disabled=true;btn.textContent=TL('Đang gửi…','Sending…');
      try{const ctrl=new AbortController(),tm=setTimeout(()=>ctrl.abort(),15000);
        const res=await fetch(KZ_FORM_ENDPOINT,{method:'POST',signal:ctrl.signal,body:JSON.stringify({product:'BABYBUMP',plan,tv,email,contact,lang:document.documentElement.lang||'vi',page:location.href,website:$('fWeb').value})});
        clearTimeout(tm);const out=await res.json();
        if(out.ok)sent=true;
        else if(out.error==='tv'){err(TL('TradingView username không hợp lệ.','Invalid TradingView username.'));btn.disabled=false;btn.textContent=old;return;}
        else if(out.error==='email'){err(TL('Email không hợp lệ.','Invalid email address.'));btn.disabled=false;btn.textContent=old;return;}
        else if(out.error==='rate'){err(TL('Bạn đã gửi nhiều lần. Vui lòng thử lại sau 10 phút hoặc nhắn Telegram.','Too many attempts. Please try again in 10 minutes or message us on Telegram.'));btn.disabled=false;btn.textContent=old;return;}
      }catch(x){}
      btn.disabled=false;btn.textContent=old;}
    $('fSent').hidden=!sent;$('fManual').hidden=sent;$('fForm').hidden=true;$('fDone').hidden=false;
  });
  $('fCopy').onclick=()=>{const done=()=>{$('fCopy').textContent=TL('✓ Đã sao chép','✓ Copied');setTimeout(()=>$('fCopy').textContent=TL('Sao chép nội dung','Copy message'),2200);};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(payload).then(done,()=>{});};
  const fc=()=>{$('fCopy').textContent=TL('Sao chép nội dung','Copy message');};fc();document.addEventListener('kz:lang',fc);
  $('fAgain').onclick=()=>{$('fForm').hidden=false;$('fDone').hidden=true;};
}

/* ---------- Motion: progress laser · dock · reveal · holo glare · tilt · aura · counters ---------- */
(function(){
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches,fine=matchMedia('(pointer:fine)').matches;
  const prog=document.getElementById('bbProgress'),dock=document.getElementById('bbDock'),pricingSec=document.getElementById('bang-gia');
  const sel='.sec-head,.card,.plan,.stat,.shot,.tbl,.trial,.faq details,.replay,.calc,.sky .card,.more';
  const els=[...document.querySelectorAll(sel)].filter(e=>!e.closest('.hero2')&&!e.closest('.modal'));
  const revealVisible=()=>{const vh=innerHeight;els.forEach(e=>{if(!e.classList.contains('in')){const r=e.getBoundingClientRect();if(r.top<vh+140&&r.bottom>-120)e.classList.add('in');}});};
  let ticking=false;
  const onScroll=()=>{if(ticking)return;ticking=true;requestAnimationFrame(()=>{ticking=false;
    const st=scrollY,dh=document.documentElement.scrollHeight-innerHeight;
    if(prog)prog.style.width=(dh>0?Math.min(100,st/dh*100):0)+'%';
    if(dock){
      let nearPricing=false;
      if(pricingSec){const pr=pricingSec.getBoundingClientRect();nearPricing=pr.top<innerHeight-80&&pr.bottom>120;}
      dock.classList.toggle('on',st>620&&st<dh-260&&!nearPricing);
    }
    revealVisible();
  });};
  addEventListener('scroll',onScroll,{passive:true});onScroll();
  // staggered reveal (fail-safe: never leaves jumped sections blank)
  if(!reduce&&'IntersectionObserver' in window){
    els.forEach(e=>{e.classList.add('rv');const sib=[...e.parentElement.children].filter(x=>x.matches(sel));const i=sib.indexOf(e);if(i>0)e.style.transitionDelay=Math.min(i,4)*55+'ms';});
    revealVisible();
    document.documentElement.classList.add('bb-motion');
    const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target);}}),{rootMargin:'160px 0px 100px 0px',threshold:.01});
    els.forEach(e=>{if(!e.classList.contains('in'))io.observe(e);});
    const revealAfterJump=()=>{setTimeout(revealVisible,60);setTimeout(revealVisible,280);setTimeout(revealVisible,620);};
    addEventListener('hashchange',revealAfterJump);
    document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',revealAfterJump));
  }
  // Cursor-Following Ambient Glow Orb on Key Sections (Pipcy/AURORA style)
  if(fine&&!reduce&&innerWidth>=900){
    document.querySelectorAll('#he-thong,#hai-duong-stop,#prop-firm,#bang-gia').forEach(sec=>{
      sec.classList.add('kz-orb-host');
      const orb=document.createElement('div');orb.className='kz-cursor-orb';orb.setAttribute('aria-hidden','true');
      sec.insertBefore(orb,sec.firstChild);
      let raf=0,gx=0,gy=0;
      sec.addEventListener('pointermove',e=>{const r=sec.getBoundingClientRect();gx=e.clientX-r.left;gy=e.clientY-r.top;orb.classList.add('is-active');
        if(!raf)raf=requestAnimationFrame(()=>{orb.style.transform='translate3d('+(gx-220).toFixed(1)+'px,'+(gy-220).toFixed(1)+'px,0)';raf=0;});},{passive:true});
      sec.addEventListener('pointerleave',()=>orb.classList.remove('is-active'),{passive:true});
    });
  }
  // Gallery Lightbox zoom
  const lb=document.getElementById('bbLightbox'),lbImg=document.getElementById('lbImg'),lbCap=document.getElementById('lbCap'),lbClose=document.getElementById('lbClose');
  if(lb&&lbImg){
    const closeLb=()=>{lb.hidden=true;document.body.classList.remove('modal-open');};
    document.querySelectorAll('.gallery .shot img').forEach(img=>{
      img.addEventListener('click',()=>{
        lbImg.src=img.src;lbImg.alt=img.alt||'';
        const cap=img.closest('.shot').querySelector('figcaption');
        if(lbCap)lbCap.innerHTML=cap?cap.innerHTML:'';
        lb.hidden=false;document.body.classList.add('modal-open');
      });
    });
    if(lbClose)lbClose.addEventListener('click',closeLb);
    lb.addEventListener('click',e=>{if(e.target===lb)closeLb();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!lb.hidden)closeLb();});
  }
  // Copy JSON button on huong-dan.html
  const copyJson=document.getElementById('copyJsonBtn'),jsonPre=document.getElementById('jsonAlertSample');
  if(copyJson&&jsonPre){
    copyJson.addEventListener('click',()=>{
      const txt=jsonPre.textContent.trim();
      const done=()=>{copyJson.textContent=TL('✓ Đã sao chép JSON','✓ JSON copied');setTimeout(()=>{copyJson.textContent='📋 Copy JSON';},2200);};
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,()=>{});
    });
  }
  // holographic glare + subtle tilt
  if(fine&&!reduce)document.querySelectorAll('.card,.plan,.stat').forEach(c=>{c.classList.add('holo');let raf=0,mx=0,my=0;
    c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top;
      if(!raf)raf=requestAnimationFrame(()=>{raf=0;c.style.setProperty('--mx',mx+'px');c.style.setProperty('--my',my+'px');
        if(!c.closest('.calc')&&!c.matches('.mode,.author')){const rx=((my/r.height)-.5)*-4,ry=((mx/r.width)-.5)*4;c.style.transform='perspective(900px) rotateX('+rx.toFixed(2)+'deg) rotateY('+ry.toFixed(2)+'deg) translateY(-3px)';}});},{passive:true});
    c.addEventListener('pointerleave',()=>{c.style.transform='';});});
  // hero terminal 3D tilt
  const stage=document.querySelector('.h-stage'),term=document.getElementById('heroTerm');
  if(stage&&term&&fine&&!reduce){stage.addEventListener('pointermove',e=>{const r=stage.getBoundingClientRect(),nx=(e.clientX-r.left)/r.width-.5,ny=(e.clientY-r.top)/r.height-.5;
    term.style.transform='rotateY('+(nx*5).toFixed(2)+'deg) rotateX('+(-ny*5).toFixed(2)+'deg)';},{passive:true});
    stage.addEventListener('pointerleave',()=>{term.style.transform='';});}
  // cursor aura
  const aura=document.getElementById('bbAura');
  if(aura&&fine&&!reduce){let raf=0,x=0,y=0;document.addEventListener('pointermove',e=>{x=e.clientX;y=e.clientY;if(!raf)raf=requestAnimationFrame(()=>{raf=0;aura.style.opacity='1';aura.style.transform='translate3d('+x+'px,'+y+'px,0)';});},{passive:true});
    document.addEventListener('pointerleave',()=>{aura.style.opacity='0';});}
  // counters (snappy 550ms)
  const cnt=document.querySelectorAll('.cnt');
  if(cnt.length&&'IntersectionObserver' in window&&!reduce){const io=new IntersectionObserver(es=>es.forEach(en=>{if(!en.isIntersecting)return;io.unobserve(en.target);
    const el=en.target,to=+el.dataset.to,suf=el.dataset.suf||'',t0=performance.now();const tick=n=>{const p=Math.min(1,(n-t0)/550),v=Math.round(to*(1-Math.pow(1-p,3)));el.textContent=v+suf;if(p<1)requestAnimationFrame(tick);};requestAnimationFrame(tick);}),{threshold:.2});
    cnt.forEach(c=>io.observe(c));}
})();

})();
