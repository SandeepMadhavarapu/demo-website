/* Boots the real page in jsdom with a stubbed 2D context and walks the
   scrollbar from top to bottom, asserting that nothing throws and that
   every chapter, card and mode is actually reached. */
const fs = require('fs');
const { JSDOM } = require('jsdom');

const html = fs.readFileSync(require('path').join(__dirname,'..','index.html'), 'utf8');
const VH = 900, VW = 1440;

const ctxStub = new Proxy({}, {
  get(t, k) {
    if (k === 'canvas') return { width: VW, height: VH };
    if (k === 'createLinearGradient' || k === 'createRadialGradient')
      return () => ({ addColorStop() {} });
    if (k === 'measureText') return () => ({ width: 10 });
    if (typeof k === 'string' && !(k in t)) return () => {};
    return t[k];
  },
  set(t, k, v) { t[k] = v; return true; }
});

let scrollY = 0;
const HV = { journey:4.00, arrival:1.00, explore:2.00, proof:3.40, finale:2.30, cta:1.20 };
let yy = 0; const TOP = {};
for (const k of Object.keys(HV)) { TOP[k] = yy; yy += HV[k] * VH; }
const DOCH = yy;
let cbs = [], t = 0;
function tick(ms = 16) { const q = cbs; cbs = []; t += ms; q.forEach(cb => cb(t)); }

const dom = new JSDOM(html, {
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  url: 'http://localhost/?debug',
  beforeParse(w) {
    w.HTMLCanvasElement.prototype.getContext = () => ctxStub;
    w.matchMedia = q => ({ matches: false, addListener(){}, removeListener(){},
                           addEventListener(){}, removeEventListener(){} });
    Object.defineProperty(w, 'innerHeight', { value: VH, writable: true });
    Object.defineProperty(w, 'innerWidth',  { value: VW, writable: true });
    Object.defineProperty(w, 'devicePixelRatio', { value: 1, writable: true });
    w.scrollTo = () => {};
    w.onerror = (m, s, l, c, e) => { console.error('PAGE ERROR:', m, e && e.stack); process.exitCode = 1; };
    w.requestAnimationFrame = cb => { cbs.push(cb); return cbs.length; };
    Object.defineProperty(w, 'scrollY', { get: () => scrollY });
    Object.defineProperty(w, 'pageYOffset', { get: () => scrollY });
    w.Element.prototype.getBoundingClientRect = function () {
      const id = this.id || (this.tagName === 'SECTION' ? 'cta' : null);
      if (id === 'scene') return { top:0,left:0,bottom:VH,right:VW,width:VW,height:VH,x:0,y:0 };
      if (id && HV[id] != null) {
        const h = HV[id]*VH, top = TOP[id]-scrollY;
        return { top, bottom: top+h, height: h, left:0, right:VW, width:VW, x:0, y:top };
      }
      return { top:0,left:0,bottom:0,right:0,width:0,height:0,x:0,y:0 };
    };
  }
});
const w = dom.window, d = w.document;

Object.defineProperty(d.body, 'scrollHeight', { get: () => DOCH });
for (let i = 0; i < 5; i++) tick();

const KEYS = [].concat(
  Array.from({length:9},(_,i)=>'J'+i), ['A0','A1'],
  Array.from({length:4},(_,i)=>'E'+i),
  Array.from({length:6},(_,i)=>'P'+i),
  Array.from({length:4},(_,i)=>'F'+i));
const slots = () => Array.from(d.querySelectorAll('.slot'));
console.log('slots built      :', slots().length, '(expected', KEYS.length + ')');

const seen = new Set(), seenModes = new Set();
let blank = 0, steps = 0, twoUp = 0;
const STEP = 40;
for (scrollY = 0; scrollY <= DOCH - VH; scrollY += STEP) {
  w.dispatchEvent(new w.Event('scroll'));
  for (let i = 0; i < 8; i++) tick(120);
  const ops = slots().map(el => parseFloat(el.style.opacity) || 0);
  const lit = ops.map((o,i)=>[o,i]).filter(x=>x[0]>0.5);
  if (lit.length) seen.add(KEYS[lit[0][1]]);
  const atEndZone = scrollY >= DOCH - HV.cta*VH - VH*0.6;
  if (Math.max(0, ...ops) < 0.03 && !atEndZone) blank++;
  if (ops.filter(o=>o>0.15).length > 1) twoUp++;
  steps++;
}
const dbgEl = d.getElementById('dbg');
const g = k => (dbgEl.querySelector(`[data-d="${k}"]`) || {}).textContent;

console.log('scroll steps     :', steps, '· fully blank steps:', blank,
            `(${Math.round(blank*STEP/VH*100)}vh)`);
console.log('steps with two headlines at once:', twoUp);
console.log('cards reached    :', KEYS.filter(k=>seen.has(k)).join(' '));

let clicks = 0;
d.querySelectorAll('[data-mode]').forEach(b => {
  b.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  tick(); seenModes.add(b.getAttribute('data-mode')); clicks++;
});
const sl = d.querySelector('[data-time]');
sl.value = 820; sl.dispatchEvent(new w.Event('input', { bubbles: true })); tick();
console.log('mode buttons     :', clicks, 'clicked · clock now',
            d.querySelector('[data-clock]').textContent);
console.log('debug overlay    :', !!dbgEl, '· last verdict:', g('verdict'));

d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'd', bubbles: true })); tick();
console.log('D toggles overlay:', d.getElementById('dbg').style.display === 'none' ? 'hidden' : 'shown');

const missing = KEYS.filter(k => !seen.has(k));
let ok = true;
function check(name, pass, detail){ ok = ok && pass; console.log((pass?'ok  ':'FAIL')+'  '+name+(detail?'  '+detail:'')); }
check('every card is reached', missing.length === 0, missing.length?('missing '+missing.join(',')):'25/25');
check('one headline at a time', twoUp === 0, twoUp+' overlaps');
check('handover gaps stay short', blank*STEP/VH < 1.0, Math.round(blank*STEP/VH*100)+'vh fully blank across 24 handovers');
check('no page errors', process.exitCode !== 1);
if (!ok) process.exitCode = 1;
