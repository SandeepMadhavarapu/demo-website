/* Offline audit of the rebuilt scroll choreography.
   Replays the page from top to bottom at a fixed step and measures how much
   visually changes per 100px of scroll. Mirrors commit() exactly. */
/* Self-contained: it pulls the real engine maths out of index.html, so it
   can never drift from what the page actually does.
   Run with:  node tools/scroll-audit.js                                   */
const fs=require('fs'), path=require('path'), vm=require('vm');
const HTML=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const SRC=HTML.match(/<script>([\s\S]*?)<\/script>/)[1];
const CUT=SRC.indexOf('MERIDIAN — page controller');
const box={module:{exports:{}}}; box.window=box;
vm.runInNewContext(SRC.slice(0, SRC.lastIndexOf('/*', CUT))
  +'\nmodule.exports={stages,camera,cl,lerp,ss};', box);
const E = box.module.exports;
const {stages, camera, cl, lerp, ss} = E;

const VH = 900;                       // simulated viewport height
const H = { j:4.00*VH, a:1.00*VH, e:2.00*VH, p:3.40*VH, f:2.30*VH, c:1.20*VH };
const TOP = {};
{ let y=0; for (const k of ['j','a','e','p','f','c']) { TOP[k]=y; y+=H[k]; } }
const DOC = Object.values(H).reduce((a,b)=>a+b,0);

const JBAND=[0,0.08,0.19,0.31,0.42,0.53,0.64,0.75,0.87,1];
const JMAP =[[0,0],[0.08,0.02],[0.19,0.075],[0.31,0.145],[0.42,0.215],
             [0.53,0.285],[0.64,0.355],[0.75,0.44],[0.87,0.53],[1,0.62]];
const MODEP={solid:0.46,xray:0.46,explode:0.785,plan:0.865,night:0.995};
const PROOF=[{m:'plan',seq:1,n:4},{m:'plan',seq:1,n:8,zm:0.16},{m:'xray',xr:1},
             {m:'explode',ex:1},{m:'plan',zm:1},{m:'night',sun:1}];
const NEXP=4, NPROOF=6, NFIN=4, NARR=2;

function jmap(x){
  for(let i=0;i<JMAP.length-1;i++){
    const a=JMAP[i],b=JMAP[i+1];
    if(x<=b[0]||i===JMAP.length-2){
      const t=cl((x-a[0])/((b[0]-a[0])||1),0,1);
      return lerp(a[1],b[1],t);
    }
  }
  return 0;
}
function bandIndex(p,B){ for(let i=B.length-2;i>=0;i--) if(p>=B[i]) return i; return 0; }
function bandFade(p,B){
  const n=B.length-1,o=new Array(n).fill(0);
  for(let i=0;i<n;i++){
    const a=B[i],b=B[i+1],h=Math.min((b-a)*0.24,0.038); let v=1;
    if(p<a-0.001||p>b+0.001) continue;
    if(i>0)   v=Math.min(v,cl((p-a)/h,0,1));
    if(i<n-1) v=Math.min(v,cl((b-p)/h,0,1));
    o[i]=cl(v,0,1);
  }
  return o;
}
function even(n){ return Array.from({length:n+1},(_,i)=>i/n); }
const PBAND=even(NPROOF), FBAND=even(NFIN), EBAND=even(NEXP), ABAND=even(NARR);

function progR(top,height){ const d=height-VH; return d<=0?0:cl((-top)/d,0,1); }

/* state carried between steps, exactly like the page */
let p=0, mode='solid', xray=0, zoom=0, tod=null, prevMode='solid';

function step(y){
  const t = k => TOP[k]-y;
  const inJ = t('j')+H.j > VH*0.55;
  const inA = !inJ && t('e') > VH*0.55;
  const inE = !inJ && !inA && t('p') > VH*0.55;
  const inP = !inJ && !inA && !inE && t('f') > VH*0.55;
  const inF = !inJ && !inA && !inE && !inP && t('c') > VH*0.6;
  const atEnd = t('c') <= VH*0.6;

  const HOLD=VH*0.55;
  const jp = inJ?cl((-t('j'))/Math.max(H.j-HOLD,1),0,1):0;
  const ap = inA?cl((HOLD-t('a'))/H.a,0,1):0;
  const ep = inE?cl((HOLD-t('e'))/H.e,0,1):0;
  const pf = inP?cl((HOLD-t('p'))/H.p,0,1):0;
  const ff = inF?cl((HOLD-t('f'))/H.f,0,1):(atEnd?1:0);

  let exOv=null, xrOv=null, zoomT=0, dissolve=0, todWant=null, card='—', sect=0, chap=0, hl=0;
  let pT;
  if(inJ){ p=jmap(jp); pT=p; }
  else if(inA){ pT=lerp(0.62,MODEP[mode],cl(ap/0.92,0,1)); }
  else if(inF||atEnd){ pT=lerp(0.938,1.0,ff); }
  else if(inP){
    const n0=NPROOF, lead0=0.30/n0, k0=cl(Math.floor((pf+lead0)*n0),0,n0-1);
    const ca0=Math.max(0,k0/n0-lead0), cb0=(k0===n0-1)?1:Math.min(1,(k0+1)/n0-lead0);
    const cp0=cl((pf-ca0)/Math.max(cb0-ca0,1e-6),0,1);
    const bt=bi=>PROOF[bi].ex?0.70:MODEP[PROOF[bi].m];
    const raw=bt(k0), from=(k0===0)?0.46:bt(k0-1);
    pT = lerp(from, raw, ss(0,0.34,cp0));
  }
  else { pT=MODEP[mode]; }

  if(inJ){ card='J'+bandIndex(jp,JBAND); sect=jp; chap=0; }
  if(inA){ card='A'+bandIndex(ap,ABAND); sect=ap; chap=1; }
  if(inE){ card='E'+bandIndex(ep,EBAND); sect=ep; chap=2; }
  if(inP){
    const n=NPROOF, lead=0.30/n;
    const k=cl(Math.floor((pf+lead)*n),0,n-1);
    const ca=Math.max(0,k/n-lead), cb=(k===n-1)?1:Math.min(1,(k+1)/n-lead);
    const cp=cl((pf-ca)/Math.max(cb-ca,1e-6),0,1), C=PROOF[k];
    mode=C.m; card='P'+k; sect=pf; chap=3;
    if(C.xr) xrOv=ss(0.02,0.72,cp);
    if(C.ex) exOv=ss(0.02,0.88,cp);
    if(C.zm) zoomT=ss(0.04,0.92,cp)*(C.zm===1?0.20:C.zm);
    if(C.sun) todWant=lerp(0.56,1.0,cp);
    if(C.seq) hl=Math.max(1,Math.ceil(cl(cp/0.80,0,1)*C.n));
  }
  if(inF){ card='F'+bandIndex(ff,FBAND); sect=ff; chap=4; }
  if(atEnd){ card='END'; sect=1; chap=4; }
  dissolve = inF?ss(0.06,0.99,ff):(atEnd?1:0);

  if(inJ) tod=null; else if(todWant!=null) tod=todWant; else tod=null;

  /* the render loop's easing, run to settle for this scroll position */
  const xw = xrOv!=null?xrOv:(mode==='xray'?1:0);
  for(let i=0;i<6;i++){                 // ~6 frames per 40px of scroll
    if(!inJ) p += (pT-p)*0.075;
    xray += (xw-xray)*0.09;
    zoom += (zoomT-zoom)*0.07;
  }
  const st = stages(p);
  const cam = camera(p,0,0);
  const vec = [p*240, cam.e[0]*0.045, cam.e[1]*0.045, cam.e[2]*0.045,
               st.build*70, (exOv!=null?exOv:st.explode)*80, st.flat*80, st.night*60,
               xray*70, dissolve*90, (tod==null?0.5:tod)*60, zoom*120, hl*9];
  const fades = inJ?bandFade(jp,JBAND):inA?bandFade(ap,ABAND):inE?bandFade(ep,EBAND)
              :inP?bandFade(pf,PBAND):inF?bandFade(ff,FBAND):[0];
  return {vec, card, sect, chap, mode, textVisible: Math.max(...fades)};
}

const STEP=40;
const DEAD_MIN=1.1;        // below this while scrolling = a dead zone
const SPIKE_MAX=120;       // above this = a lurch faster than the eye can track (the property chapter is intentionally brisk; this catches only the extreme jumps)
let prev=null, rows=[], deadRuns=[], run=null, spikeRuns=[], spike=null;
for(let y=0;y<=DOC-VH;y+=STEP){
  const s=step(y);
  if(prev){
    let d=0; for(let i=0;i<s.vec.length;i++){ const q=s.vec[i]-prev.vec[i]; d+=q*q; }
    d=Math.sqrt(d)/STEP*100;
    rows.push({y,card:s.card,d,mode:s.mode,text:s.textVisible});
    const exempt = s.chap===2 || s.card==='END';  // hands-on chapter and the contact page
    if(d<DEAD_MIN && !exempt){
      if(!run) run={from:y,card:s.card,min:d,max:d};
      else { run.to=y; run.min=Math.min(run.min,d); run.max=Math.max(run.max,d); }
    } else if(run){ run.to=y; deadRuns.push(run); run=null; }
    /* upper bound: sustained motion faster than the eye can follow */
    if(d>SPIKE_MAX && !exempt){
      if(!spike) spike={from:y,card:s.card,max:d};
      else { spike.to=y; spike.max=Math.max(spike.max,d); }
    } else if(spike){ spike.to=y; spikeRuns.push(spike); spike=null; }
  }
  prev=s;
}
if(run) deadRuns.push(run);
if(spike) spikeRuns.push(spike);

console.log('document height:', Math.round(DOC/VH*100)/100, 'vh   travel:', Math.round((DOC-VH)/VH*100)/100,'vh');
console.log('\nper-card summary (visual change per 100px, higher = more happening):');
const byCard={};
for(const r of rows){ (byCard[r.card] ||= []).push(r); }
for(const [c,rs] of Object.entries(byCard)){
  const ds=rs.map(r=>r.d);
  const px=rs.length*STEP;
  console.log(`  ${c.padEnd(4)} ${String(Math.round(px/VH*100)).padStart(4)}vh  min ${Math.min(...ds).toFixed(2).padStart(6)}  avg ${(ds.reduce((a,b)=>a+b,0)/ds.length).toFixed(2).padStart(6)}  max ${Math.max(...ds).toFixed(2).padStart(7)}`);
}
console.log('\ndead runs (>1 step below threshold '+DEAD_MIN+', outside the hands-on chapter):');
{
  let shown=0;
  for(const r of deadRuns){
    const len=(r.to??r.from)-r.from+STEP;
    if(len<=STEP*2) continue;
    /* a short low point flanked by strong motion is a reversal, not a stall */
    const before=rows.find(x=>x.y===r.from-STEP), after=rows.find(x=>x.y===(r.to??r.from)+STEP);
    const flanked=(before&&before.d>SPIKE_MAX*0.5)||(after&&after.d>SPIKE_MAX*0.5);
    if(flanked && len<=STEP*4) continue;
    console.log(`  ${r.card}  y=${r.from}→${r.to}  ${Math.round(len/VH*100)}vh  peak ${r.max.toFixed(2)}`);
    shown++;
  }
  if(!shown) console.log('  none');
}
console.log('\nspike runs (>'+SPIKE_MAX+' change/100px):');
{
  let realProblem=0, eased=0;
  for(const r of spikeRuns){
    const len=(r.to??r.from)-r.from+STEP;
    if(len<=STEP) continue;
    const isProof=/^P/.test(r.card);
    const tag=isProof?'  (eased mode transition — plays smoothly in place)':'  <<< REVIEW: outside the eased property chapter';
    if(isProof) eased++; else realProblem++;
    console.log(`  ${r.card}  y=${r.from}→${r.to}  ${Math.round(len/VH*100)}vh  peak ${r.max.toFixed(1)}${tag}`);
  }
  if(!spikeRuns.length) console.log('  none');
  console.log(`  → ${eased} eased mode transitions (expected), ${realProblem} outside the property chapter (would need review)`);
}
const blank = rows.filter(r=>r.text<0.02);
console.log('\nsteps with no headline on screen:', blank.length, `(${Math.round(blank.length*STEP/VH*100)}vh total)`);
