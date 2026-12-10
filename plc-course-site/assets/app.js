
const NUL={};
const $=(s,r=document)=>r.querySelector(s)||(NUL[s]||(NUL[s]=document.createElement('div')));
const $$=(s,r=document)=>[...r.querySelectorAll(s)];

/* ---------------- content: hardware ---------------- */
const HW={
 sensors:{tag:'Field side',name:'Input devices',sub:'Buttons, switches, sensors',
  role:'These tell the PLC what is happening in the machine. Each one either opens or closes a circuit, or switches a sensor signal on and off.',
  list:['Push button: start, stop, reset','Limit switch: a part reached its position','Proximity sensor: detects metal without touching','Photoelectric sensor: a box blocks a light beam','Float switch: water reached a level','Selector switch: Auto or Manual'],
  eg:'A stop button is wired normally closed (NC). If the wire breaks, the PLC sees “stop pressed” and the machine stops. That is fail-safe wiring.'},
 inmod:{tag:'PLC',name:'Input module',sub:'Terminals I1, I2, I3 …',
  role:'Converts the field voltage (for example 24 V DC or 230 V AC) into the small logic signal the CPU uses. It also isolates the CPU, so electrical noise and surges stay outside.',
  list:['One terminal = one input bit','An LED per terminal shows ON or OFF','Opto-isolator separates field and CPU','Sinking or sourcing type must match the sensor'],
  eg:'24 V arrives on terminal I1 when START is pressed. The module reports “input 1 = ON” to the CPU.'},
 cpu:{tag:'PLC',name:'CPU',sub:'The brain',
  role:'The processor runs your ladder program again and again. It reads the inputs, solves every rung from top to bottom, then updates the outputs.',
  list:['Solves rungs top to bottom, left to right','Runs timers and counters','Handles communication with PC and HMI','Mode switch: RUN, STOP, PROGRAM'],
  eg:'In STOP mode the program does not run and outputs turn off, which is why you stop the PLC before changing wiring.'},
 mem:{tag:'PLC',name:'Memory',sub:'Program and data',
  role:'Memory stores two things: your program, and the data the program uses while it runs.',
  list:['Program memory: your ladder, kept when power is off','Input image table: snapshot of the inputs','Output image table: results waiting to be sent out','Internal relays, timer and counter values'],
  eg:'An internal relay such as M1 exists only in memory. It has no terminal, but a rung can use it like a real relay.'},
 outmod:{tag:'PLC',name:'Output module',sub:'Terminals Q1, Q2, Q3 …',
  role:'Receives the CPU’s decisions and switches real devices on and off. Each output is a small switch inside the module.',
  list:['Relay output: any voltage, slower, limited current','Transistor output: 24 V DC, very fast','Triac output: AC loads','An LED per terminal shows ON or OFF'],
  eg:'Do not connect a large motor straight to an output. Switch a contactor with the output instead.'},
 outdev:{tag:'Field side',name:'Output devices',sub:'Lamps, contactors, valves',
  role:'These do the work. The PLC energizes them and the machine moves, lights up or makes sound.',
  list:['Pilot lamp: shows machine status','Contactor: switches the power to a motor','Solenoid valve: lets air, oil or water flow','Buzzer or horn: alarm'],
  eg:'Q1 energizes contactor K1. K1’s heavy contacts connect the three-phase motor to the mains.'},
 psu:{tag:'Support',name:'Power supply',sub:'Mains → 24 V DC',
  role:'Converts mains power into the low voltages the CPU and modules need. Many also supply 24 V DC for sensors.',
  list:['Keep it separate from the motor power circuit','Add up all current drawn to pick the size','Often has a fuse or breaker in front'],
  eg:'If the PLC keeps restarting, a weak power supply is one of the first things to check.'},
 port:{tag:'Support',name:'Programming port',sub:'USB, serial, Ethernet',
  role:'Connects a PC so you can load the program, and watch it run live. It can also link to touch screens (HMI) and other PLCs.',
  list:['Download the program into the CPU','Online monitor: see wires turn green like this lab','Modbus or Ethernet to other devices'],
  eg:'Programming software such as TRiLOGI draws the ladder on screen and sends it through this port.'}
};
const HW_MAIN=['sensors','inmod','cpu','outmod','outdev'];
const HW_SUP=['psu','mem','port'];
const TRACE=[
 ['sensors','The operator presses START. The button closes a circuit.'],
 ['inmod','The input module sees 24 V on I1 and turns input bit I1 ON.'],
 ['cpu','On the next scan the CPU solves the rung. START is true, so MOTOR becomes true.'],
 ['outmod','The output module closes the Q1 contact.'],
 ['outdev','Contactor K1 pulls in and the motor runs.']
];
let hwSel='cpu',traceT=[];
function hwBlock(k){const d=HW[k];return `<button class="blk" type="button" data-k="${k}"><span class="tag">${d.tag}</span><b>${d.name}</b><small>${d.sub}</small></button>`}
function hwDetail(k){
  hwSel=k;const d=HW[k];
  $$('.blk').forEach(b=>b.classList.toggle('sel',b.dataset.k===k));
  $('#detail').innerHTML=`<div><div class="eyebrow">${d.tag}</div><h3>${d.name}</h3><p class="role">${d.role}</p></div><ul>${d.list.map(x=>`<li>${x}</li>`).join('')}</ul><p class="eg"><b>Example.</b> ${d.eg}</p>`;
}
$('#hw').innerHTML=HW_MAIN.map(hwBlock).join('');
$('#hw2').innerHTML=HW_SUP.map(hwBlock).join('');
$$('.blk').forEach(b=>b.addEventListener('click',()=>{stopTrace();hwDetail(b.dataset.k)}));
function stopTrace(){traceT.forEach(clearTimeout);traceT=[];$$('.blk').forEach(b=>b.classList.remove('lit'));$('#tcap').textContent=''}
$('#trace').addEventListener('click',()=>{
  stopTrace();
  TRACE.forEach(([k,txt],i)=>traceT.push(setTimeout(()=>{
    $$('.blk').forEach(b=>b.classList.toggle('lit',b.dataset.k===k));
    hwDetail(k);$('#tcap').textContent=(i+1)+'/'+TRACE.length+'  '+txt;
  },i*1900)));
  traceT.push(setTimeout(()=>{$$('.blk').forEach(b=>b.classList.remove('lit'))},TRACE.length*1900));
});
hwDetail('cpu');

/* ---------------- content: scan cycle ---------------- */
const SCAN=[
 {t:'Read inputs',d:'The CPU copies the state of every input terminal into the input image table. This is a snapshot.',k:'Key idea',x:'While the program runs, it sees only the snapshot. If a button changes halfway through the scan, the program notices on the next scan.'},
 {t:'Run program',d:'The CPU solves rung 1, then rung 2, then rung 3, and so on. Inside a rung it works left to right.',k:'Key idea',x:'Order matters. A rung can use a result from a rung above it in the same scan, but a result from a rung below it only arrives on the next scan.'},
 {t:'Write outputs',d:'The results held in the output image table are copied to the real output terminals all at once.',k:'Key idea',x:'An output can change many times inside the program, but the real terminal changes only once per scan, with the final value.'},
 {t:'Housekeeping',d:'The CPU handles communication with the programming PC or touch screen, runs self-checks, then starts again at step 1.',k:'Key idea',x:'The time for one full loop is the scan time. A longer program means a longer scan time.'}
];
let scanI=0,scanPlay=true;
$('#scansteps').innerHTML=SCAN.map((s,i)=>`<button class="stp" type="button" data-i="${i}"><span class="n">STEP ${i+1}</span><b>${s.t}</b></button>`).join('');
function showScan(i){
  scanI=i;const s=SCAN[i];
  $$('.stp').forEach((b,j)=>b.classList.toggle('sel',j===i));
  $('#scantxt').innerHTML=`<h3>${i+1}. ${s.t}</h3><p>${s.d}</p><div><span class="k">${s.k}</span><p>${s.x}</p></div>`;
  $('#loopfill').style.transform=`translateX(${i*100}%)`;
}
$$('.stp').forEach(b=>b.addEventListener('click',()=>{scanPlay=false;$('#scanplay').textContent='Play';showScan(+b.dataset.i)}));
$('#scanplay').addEventListener('click',()=>{scanPlay=!scanPlay;$('#scanplay').textContent=scanPlay?'Pause':'Play'});
setInterval(()=>{if(scanPlay)showScan((scanI+1)%4)},2600);
showScan(0);

/* ---------------- ladder engine ---------------- */
const no=n=>({t:'no',n}),nc=n=>({t:'nc',n}),and=(...a)=>({t:'and',a}),or=(...a)=>({t:'or',a});
class Runner{
  constructor(def){this.def=def;this.reset()}
  reset(){
    const d=this.def;
    this.bits={...(d.init||{})};this.tm={};this.cnt={};this.prev={};this.pd=[];this.ctl={};this.sig='';
    d.controls.forEach(c=>{this.ctl[c.id]=c.type==='switch'?!!c.on:false});
    this.phys=d.phys?d.phys():{};
    this.sync();
  }
  sync(){for(const c of this.def.controls)this.bits[c.id]=c.type==='push'?(this.ctl[c.id]?!c.rest:!!c.rest):this.ctl[c.id]}
  ev(x){
    switch(x.t){
      case'no':return !!this.bits[x.n];
      case'nc':return !this.bits[x.n];
      case'and':return x.a.every(y=>this.ev(y));
      default:return x.a.some(y=>this.ev(y));
    }
  }
  scan(dt){
    const d=this.def;this.sync();if(d.sense)d.sense(this);
    d.rungs.forEach((rg,i)=>{
      const p=this.ev(rg.c),o=rg.o;
      switch(o.k){
        case'coil':this.bits[o.n]=p;break;
        case'set':if(p)this.bits[o.n]=true;break;
        case'rst':if(p)this.bits[o.n]=false;break;
        case'ton':{const t=p?Math.min(o.pt,(this.tm[o.n]||0)+dt):0;this.tm[o.n]=t;this.bits[o.n]=t>=o.pt;break}
        case'tof':{if(p){this.tm[o.n]=0;this.bits[o.n]=true}else if(this.bits[o.n]){const t=(this.tm[o.n]||0)+dt;this.tm[o.n]=t;if(t>=o.pt)this.bits[o.n]=false}break}
        case'ctu':{const pr=!!this.prev[i];if(p&&!pr)this.cnt[o.n]=Math.min(999,(this.cnt[o.n]||0)+1);this.prev[i]=p;this.bits[o.n]=(this.cnt[o.n]||0)>=o.pv;break}
        case'res':if(p){this.cnt[o.n]=0;this.bits[o.n]=false;this.tm[o.n]=0}break;
      }
    });
    if(d.act)d.act(this,dt);
  }
}

/* ---------------- ladder drawing ---------------- */
const wr=on=>`<i class="w ${on?'on':''}"></i>`;
function drawEl(r,x,pin){
  const bit=!!r.bits[x.n],pass=x.t==='no'?bit:!bit,pout=pin&&pass;
  const path=x.t==='no'?'M7 6v18M23 6v18':'M7 6v18M23 6v18M4 25L26 5';
  return{h:`<span class="el"><b class="lbl ${bit?'hi':''}">${x.n}</b><span class="row">${wr(pin)}<svg class="ct ${pass?'pass':''}" viewBox="0 0 30 30" aria-hidden="true"><path d="${path}"/></svg>${wr(pout)}</span></span>`,pout};
}
function drawExpr(r,x,pin){
  if(x.t==='no'||x.t==='nc')return drawEl(r,x,pin);
  if(x.t==='and'){let h='',p=pin;for(const y of x.a){const d=drawExpr(r,y,p);h+=d.h;p=d.pout}return{h:`<span class="ser">${h}</span>`,pout:p}}
  const ds=x.a.map(y=>drawExpr(r,y,pin)),pout=ds.some(d=>d.pout);
  return{h:`<span class="par ${pin?'pi':''} ${pout?'po':''}">${ds.map(d=>`<span class="br">${d.h}<i class="w fill ${d.pout?'on':''}"></i></span>`).join('')}</span>`,pout};
}
function drawOut(r,o,p){
  const lbl=`<b class="lbl ${r.bits[o.n]?'hi':''}">${o.n}</b>`;
  if(o.k==='coil'||o.k==='set'||o.k==='rst'){
    const ch={coil:'',set:'S',rst:'R'}[o.k];
    return `<span class="el">${lbl}<span class="row"><svg class="ct ${p?'pass':''}" viewBox="0 0 30 30" aria-hidden="true"><path d="M11 5Q4 15 11 25M19 5Q26 15 19 25"/>${ch?`<text x="15" y="19.5" text-anchor="middle" class="ct-t">${ch}</text>`:''}</svg>${wr(p)}</span></span>`;
  }
  let a,b,act=false;
  if(o.k==='ton'){const t=r.tm[o.n]||0;a=`TON ${o.pt} s`;b=`${t.toFixed(1)} s`;act=p}
  else if(o.k==='tof'){const t=r.tm[o.n]||0;a=`TOF ${o.pt} s`;b=`${t.toFixed(1)} s`;act=p||!!r.bits[o.n]}
  else if(o.k==='ctu'){const c=r.cnt[o.n]||0;a=`CTU ${o.pv}`;b=`count ${c}`;act=!!r.bits[o.n]}
  else{a='RESET';b=o.n;act=p}
  return `<span class="el">${lbl}<span class="row"><span class="box ${act?'act':''}"><span>${a}</span><span>${b}</span></span>${wr(p)}</span></span>`;
}
function drawLadder(r){
  return `<div class="rungs">${r.def.rungs.map((rg,i)=>{
    const d=drawExpr(r,rg.c,true);r.pd[i]=d.pout;
    return `<div class="rung"><span class="rn">${i+1}</span><span class="rail"></span>${d.h}<i class="w fill ${d.pout?'on':''}"></i>${drawOut(r,rg.o,d.pout)}<span class="rail"></span></div>`;
  }).join('')}</div>`;
}
function sigOf(r){return JSON.stringify([r.bits,Object.entries(r.tm).map(([k,v])=>[k,Math.round(v*10)]),r.cnt])}

/* ---------------- controls ---------------- */
function ctlTag(c,r){
  if(c.type==='push')return c.plc===false?'manual push':'push · '+(c.rest?'NC':'NO');
  const st=c.st||['OFF','ON'];return 'switch · '+st[r.ctl[c.id]?1:0];
}
function mountControls(r,box){
  box.innerHTML='';
  r.def.controls.forEach(c=>{
    const b=document.createElement('button');b.type='button';b.className='ctl'+(c.plc===false?' man':'');
    const paint=()=>{b.innerHTML=`<span>${c.label}</span><span class="t2">${ctlTag(c,r)}</span>`;b.classList.toggle('down',!!r.ctl[c.id]);if(c.type==='switch')b.setAttribute('aria-pressed',r.ctl[c.id])};
    if(c.type==='push'){
      const dn=()=>{r.ctl[c.id]=true;b.classList.add('down')},up=()=>{r.ctl[c.id]=false;b.classList.remove('down')};
      b.addEventListener('pointerdown',e=>{try{b.setPointerCapture(e.pointerId)}catch(_){}dn()});
      ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,up));
      b.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();dn()}});
      b.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();up()}});
      b.addEventListener('contextmenu',e=>e.preventDefault());
    }else{
      b.addEventListener('click',()=>{r.ctl[c.id]=!r.ctl[c.id];paint()});
    }
    paint();box.appendChild(b);
  });
}

/* ---------------- symbol cards ---------------- */
const CARDS=[
 {title:'Normally open contact',why:'Passes power when its bit is ON. Read it as: “if this is on”.',eg:'A start button. Nothing happens until someone presses it.',
  controls:[{id:'SW',label:'Switch',type:'switch',on:false}],rungs:[{c:no('SW'),o:{k:'coil',n:'LAMP'}}]},
 {title:'Normally closed contact',why:'Passes power when its bit is OFF. Read it as: “if this is not on”.',eg:'A guard door switch. The machine may run only while the door is not open.',
  controls:[{id:'SW',label:'Switch',type:'switch',on:false}],rungs:[{c:nc('SW'),o:{k:'coil',n:'LAMP'}}]},
 {title:'Contacts in series (AND)',why:'Both contacts must pass. Read it as: “if A and B”.',eg:'A press that needs both hands on two buttons before it moves.',
  controls:[{id:'A',label:'Switch A',type:'switch',on:false},{id:'B',label:'Switch B',type:'switch',on:false}],rungs:[{c:and(no('A'),no('B')),o:{k:'coil',n:'LAMP'}}]},
 {title:'Contacts in parallel (OR)',why:'Either path is enough. Read it as: “if A or B”.',eg:'A lamp that turns on from the front panel or from the remote panel.',
  controls:[{id:'A',label:'Switch A',type:'switch',on:false},{id:'B',label:'Switch B',type:'switch',on:false}],rungs:[{c:or(no('A'),no('B')),o:{k:'coil',n:'LAMP'}}]},
 {title:'Holding circuit (seal-in)',why:'The output contact is placed in parallel with START. Once the output is on, it holds itself on until STOP opens the rung.',eg:'Every motor start/stop circuit. Release the START button and the motor keeps running.',
  controls:[{id:'START',label:'START',type:'push',rest:false},{id:'STOP',label:'STOP',type:'push',rest:true}],rungs:[{c:and(or(no('START'),no('LAMP')),no('STOP')),o:{k:'coil',n:'LAMP'}}]},
 {title:'Set and reset',why:'A SET coil turns a bit on and leaves it on. A RESET coil turns it off. Nothing else changes it.',eg:'A latched alarm that stays on until an operator acknowledges it.',
  controls:[{id:'S',label:'SET button',type:'push',rest:false},{id:'R',label:'RESET button',type:'push',rest:false}],rungs:[{c:no('S'),o:{k:'set',n:'LAMP'}},{c:no('R'),o:{k:'rst',n:'LAMP'}}]},
 {title:'On-delay timer (TON)',why:'Starts timing when its rung is true. When the preset is reached, its done bit turns on. If the rung goes false, the timer resets to zero.',eg:'Wait 3 seconds after the conveyor starts before turning on the filling nozzle.',
  controls:[{id:'SW',label:'Switch',type:'switch',on:false}],rungs:[{c:no('SW'),o:{k:'ton',n:'T1',pt:3}},{c:no('T1'),o:{k:'coil',n:'LAMP'}}]},
 {title:'Off-delay timer (TOF)',why:'The done bit turns on at once when the rung is true. When the rung goes false, the bit stays on for the preset time, then turns off.',eg:'A cooling fan or stairwell light that keeps running for a short time after the switch is released.',
  controls:[{id:'SW',label:'Switch',type:'switch',on:false}],rungs:[{c:no('SW'),o:{k:'tof',n:'T1',pt:3}},{c:no('T1'),o:{k:'coil',n:'LAMP'}}]},
 {title:'Up counter (CTU)',why:'Adds one each time its rung goes from false to true. When the count reaches the preset, the done bit turns on. A RESET rung clears it.',eg:'Count bottles. After 3, the lamp says “crate full”.',
  controls:[{id:'PB',label:'Count pulse',type:'push',rest:false},{id:'RS',label:'RESET',type:'push',rest:false}],rungs:[{c:no('PB'),o:{k:'ctu',n:'C1',pv:3}},{c:no('C1'),o:{k:'coil',n:'LAMP'}},{c:no('RS'),o:{k:'res',n:'C1'}}]}
];
const views=[];
CARDS.forEach((c,i)=>{
  c.controls.forEach(x=>{if(c.title.startsWith('Switch')){}});
  const el=document.createElement('article');el.className='card';
  el.innerHTML=`<h3>${c.title}</h3><p class="why">${c.why}</p><div class="ladder"></div><div class="cardctl"><div class="ctls"></div><span class="lampdot" title="Output LAMP" aria-label="Output lamp"></span></div><p class="eg"><b>Real world.</b> ${c.eg}</p>`;
  $('#cards').appendChild(el);
  const r=new Runner(c);mountControls(r,$('.ctls',el));
  views.push({r,vis:true,root:el,ladder:$('.ladder',el),lamp:$('.lampdot',el),sig:null});
});

/* ---------------- machines ---------------- */
const L=(id,col,cx,cy,r)=>`<circle id="${id}" class="lamp" style="--c:var(--${col})" cx="${cx}" cy="${cy}" r="${r}"/>`;
const T=(x,y,s,cls='sv-s',a='middle')=>`<text class="${cls}" x="${x}" y="${y}" text-anchor="${a}">${s}</text>`;

const sceneMotor={
  svg:`<svg class="scene" viewBox="0 0 320 170" role="img" aria-label="Control panel with lamps and buttons, contactor K1 and a motor with a spinning fan">
    <rect class="sv-box" x="8" y="12" width="116" height="146" rx="6"/>${T(66,29,'CONTROL PANEL','sv-t')}
    ${L('s-run','g',38,60,11)}${T(38,84,'RUN')}${L('s-flt','r',94,60,11)}${T(94,84,'FAULT')}
    ${L('s-start','g',38,123,13)}${T(38,150,'START')}${L('s-stop','r',94,123,13)}${T(94,150,'STOP')}
    <path class="sv-w" d="M124 45H150"/>
    <rect class="sv-box" x="150" y="20" width="76" height="34" rx="4"/>${T(176,42,'K1','sv-t')}${L('s-k','y',208,37,7)}
    <path id="s-w" class="sv-w" d="M188 54V92"/>
    <rect class="sv-box" x="150" y="92" width="92" height="52" rx="8"/>${T(196,122,'MOTOR M1','sv-t')}
    <path class="sv-w" d="M242 118H250"/>
    <circle class="sv-box" cx="278" cy="118" r="30"/>
    <g id="s-rot"><path class="sv-bl" d="M252 118H304M278 92V144M259.6 99.6L296.4 136.4M296.4 99.6L259.6 136.4"/></g>
    <circle cx="278" cy="118" r="4" fill="var(--ink-soft)"/>
  </svg>`,
  update(r,s){
    const q=i=>s.querySelector('#'+i),b=r.bits;
    q('s-run').classList.toggle('on',!!b.RUNLAMP);q('s-flt').classList.toggle('on',!!b.FAULT);
    q('s-start').classList.toggle('on',!!b.START);q('s-stop').classList.toggle('on',!b.STOP);
    q('s-k').classList.toggle('on',!!b.MOTOR);q('s-w').classList.toggle('on',!!b.MOTOR);
    q('s-rot').setAttribute('transform',`rotate(${r.phys.ang.toFixed(1)} 278 118)`);
  }
};
const sceneTraffic={
  svg:`<svg class="scene" viewBox="0 0 320 170" role="img" aria-label="Traffic light with red, yellow and green lamps">
    <rect class="sv-box" x="102" y="8" width="76" height="154" rx="14"/>
    ${L('s-r','r',140,40,19)}${L('s-y','y',140,85,19)}${L('s-g','g',140,130,19)}
    ${T(200,34,'RED','sv-t','start')}${T(200,79,'YELLOW','sv-t','start')}${T(200,124,'GREEN','sv-t','start')}
    <text class="sv-big" id="s-t1" x="22" y="124">T1</text><text class="sv-big" id="s-t2" x="22" y="79">T2</text><text class="sv-big" id="s-t3" x="22" y="34">T3</text>
  </svg>`,
  update(r,s){
    const q=i=>s.querySelector('#'+i),b=r.bits,t=r.tm;
    q('s-r').classList.toggle('on',!!b.RED);q('s-y').classList.toggle('on',!!b.YELLOW);q('s-g').classList.toggle('on',!!b.GREEN);
    ['1','2','3'].forEach(n=>q('s-t'+n).textContent='T'+n+' '+(t['T'+n]||0).toFixed(1)+'s');
  }
};
const sceneTank={
  svg:`<svg class="scene" viewBox="0 0 320 170" role="img" aria-label="Water tank with low and high level sensors, an inlet pump and an outlet valve">
    <path id="s-in" class="sv-w" d="M52 104V28H170V46"/>
    <circle class="sv-box" cx="52" cy="124" r="20"/>${T(52,128,'P','sv-big')}${T(52,157,'PUMP','sv-t')}
    <rect id="s-water" class="water" x="121" y="140" width="98" height="0"/>
    <rect class="sv-box" x="120" y="20" width="100" height="120" rx="3" style="fill:none"/>
    ${L('s-hi','g',120,44,6)}${T(110,47,'HIGH','sv-s','end')}${L('s-lo','g',120,104,6)}${T(110,107,'LOW','sv-s','end')}
    <text id="s-pct" class="sv-big" x="170" y="88" text-anchor="middle">0%</text>
    <path id="s-out" class="sv-w" d="M220 126H300"/><path d="M246 117L262 135V117L246 135Z" fill="var(--ink-soft)"/>${T(254,152,'OUTLET','sv-t')}
  </svg>`,
  update(r,s){
    const q=i=>s.querySelector('#'+i),lv=r.phys.level,h=lv*1.2;
    const w=q('s-water');w.setAttribute('y',(140-h).toFixed(1));w.setAttribute('height',h.toFixed(1));
    q('s-hi').classList.toggle('on',!!r.bits.LS_HIGH);q('s-lo').classList.toggle('on',!!r.bits.LS_LOW);
    q('s-pct').textContent=Math.round(lv)+'%';
    q('s-in').classList.toggle('on',!!r.bits.PUMP);q('s-in').classList.toggle('flow',!!r.bits.PUMP);
    q('s-out').classList.toggle('on',lv>0.5);q('s-out').classList.toggle('flow',lv>0.5);
  }
};
const sceneConv={
  svg:`<svg class="scene" viewBox="0 0 320 170" role="img" aria-label="Conveyor belt carrying boxes past a photoelectric sensor, with a counter display and batch full lamp">
    <rect class="sv-box" x="20" y="112" width="280" height="14" rx="7"/><circle class="sv-box" cx="27" cy="119" r="9"/><circle class="sv-box" cx="293" cy="119" r="9"/>
    <g id="s-boxes"></g>
    <rect class="sv-box" x="150" y="36" width="20" height="16" rx="2"/>${T(160,30,'PHOTOEYE','sv-s')}
    <path id="s-beam" class="sv-w" d="M160 52V112" stroke-dasharray="4 4"/>
    <rect class="sv-box" x="206" y="12" width="96" height="40" rx="4"/>${T(254,27,'COUNTER C1','sv-s')}<text id="s-cnt" class="sv-big" x="254" y="46" text-anchor="middle">0 / 5</text>
    ${L('s-full','r',46,36,12)}${T(46,66,'BATCH FULL','sv-s')}
    ${L('s-run','g',100,36,12)}${T(100,66,'RUNNING','sv-s')}
  </svg>`,
  update(r,s){
    const q=i=>s.querySelector('#'+i);
    q('s-boxes').innerHTML=r.phys.boxes.map(b=>{const x=20+2.8*b.x;return x<14||x>296?'':`<rect class="sbox" x="${x.toFixed(1)}" y="88" width="24" height="24" rx="2"/>`}).join('');
    q('s-beam').classList.toggle('on',!!r.bits.SENSOR);
    q('s-cnt').textContent=(r.cnt.C1||0)+' / 5';
    q('s-full').classList.toggle('on',!!r.bits.FULL_LAMP);q('s-run').classList.toggle('on',!!r.bits.CONV);
  }
};

const MACHINES=[
 {id:'motor',name:'Motor start / stop',scene:sceneMotor,
  blurb:'The most important circuit in PLC programming. A push button starts a motor, the program holds it running, and a stop or overload cuts it.',
  controls:[
   {id:'START',label:'START button',type:'push',rest:false},
   {id:'STOP',label:'STOP button',type:'push',rest:true},
   {id:'OL',label:'Overload relay',type:'switch',on:true,st:['tripped','healthy']}],
  rungs:[
   {c:and(or(no('START'),no('MOTOR')),no('STOP'),no('OL')),o:{k:'coil',n:'MOTOR'},says:'START or MOTOR is on, and STOP is healthy, and the overload is healthy: energize MOTOR. Because MOTOR is in parallel with START, it holds itself on after START is released.'},
   {c:no('MOTOR'),o:{k:'coil',n:'RUNLAMP'},says:'Whenever MOTOR is on, light the green RUN lamp.'},
   {c:nc('OL'),o:{k:'coil',n:'FAULT'},says:'The overload contact is wired normally closed, so the input is ON while healthy. When it trips, the input turns OFF and this normally closed contact lights the red FAULT lamp.'}],
  io:[['I1','START','Green push button, normally open (NO)','bit'],['I2','STOP','Red push button, normally closed (NC). The input is ON until it is pressed.','bit'],['I3','OL','Thermal overload contact, NC. The input is ON while healthy.','bit'],['Q1','MOTOR','Contactor K1 coil, which switches the motor','bit'],['Q2','RUNLAMP','Green pilot lamp','bit'],['Q3','FAULT','Red pilot lamp','bit']],
  tryit:['Press and release START. The motor keeps running because MOTOR holds itself on.','Press STOP. The rung opens and the motor stops. Release it, and the motor stays off.','Turn the overload to “tripped” while the motor runs. It stops and the FAULT lamp lights.','With the overload tripped, press START. Nothing happens, which is what protects the motor.'],
  note:'Stop buttons and overload contacts are wired normally closed. That is why the ladder uses a normally open contact for them: the input is ON when everything is fine. A broken wire looks like a pressed stop, so the failure is safe.',
  phys:()=>({ang:0,sp:0}),
  act:(r,dt)=>{const p=r.phys;p.sp+=((r.bits.MOTOR?1:0)-p.sp)*Math.min(1,dt*2.5);p.ang=(p.ang+p.sp*540*dt)%360}},

 {id:'traffic',name:'Traffic light',scene:sceneTraffic,
  blurb:'Three timers in a chain. Each timer starts when the one before it is done, so the lamps follow a fixed sequence: green, yellow, red.',
  controls:[{id:'RUN',label:'RUN switch',type:'switch',on:true}],
  rungs:[
   {c:and(no('RUN'),nc('T3')),o:{k:'ton',n:'T1',pt:4},says:'While RUN is on and the whole cycle is not finished, time 4 seconds. This is the green period.'},
   {c:no('T1'),o:{k:'ton',n:'T2',pt:2},says:'When T1 is done, time 2 more seconds. This is the yellow period.'},
   {c:no('T2'),o:{k:'ton',n:'T3',pt:4},says:'When T2 is done, time 4 more seconds. This is the red period. When T3 finishes, it opens rung 1 for one scan, which resets all three timers and restarts the cycle.'},
   {c:and(no('RUN'),nc('T1')),o:{k:'coil',n:'GREEN'},says:'Green is on while RUN is on and T1 is still timing.'},
   {c:and(no('T1'),nc('T2')),o:{k:'coil',n:'YELLOW'},says:'Yellow is on after T1 is done, until T2 is done.'},
   {c:no('T2'),o:{k:'coil',n:'RED'},says:'Red is on once T2 is done, until the cycle restarts.'}],
  io:[['I1','RUN','Selector switch: traffic light on or off','bit'],['Q1','GREEN','Green lamp','bit'],['Q2','YELLOW','Yellow lamp','bit'],['Q3','RED','Red lamp','bit'],['T1','T1','Timer, 4 s (green period)','tm'],['T2','T2','Timer, 2 s (yellow period)','tm'],['T3','T3','Timer, 4 s (red period)','tm']],
  tryit:['Watch one full cycle: 4 s green, 2 s yellow, 4 s red, then green again.','Turn RUN off. Every timer resets to zero and all lamps go out.','Turn RUN on again. The cycle starts from green, because the timers started from zero.','Look at the ladder: each timer box shows its elapsed time, and its name turns green when done.'],
  note:'Timers T1, T2 and T3 are not wired to anything. They are memory inside the PLC. Only GREEN, YELLOW and RED have output terminals.',
  phys:()=>({})},

 {id:'tank',name:'Tank filling pump',scene:sceneTank,
  blurb:'A float switch pair controls a pump. The pump starts when the water falls below LOW and stops when it reaches HIGH. Water is also used up all the time.',
  controls:[{id:'AUTO',label:'AUTO switch',type:'switch',on:true},{id:'DRAIN',label:'Open outlet fast',type:'push',rest:false,plc:false}],
  init:{},
  rungs:[
   {c:and(or(nc('LS_LOW'),no('PUMP')),nc('LS_HIGH'),no('AUTO')),o:{k:'coil',n:'PUMP'},says:'Start the pump when the LOW sensor is dry. Keep it running by itself (the PUMP contact in parallel) until the HIGH sensor gets wet. AUTO must be on.'},
   {c:nc('LS_LOW'),o:{k:'coil',n:'ALARM'},says:'If the water is below the LOW sensor, turn on the alarm output.'}],
  io:[['I1','AUTO','Selector switch: automatic mode','bit'],['I2','LS_LOW','Low-level float switch. ON when water is above it.','bit'],['I3','LS_HIGH','High-level float switch. ON when water is above it.','bit'],['Q1','PUMP','Pump motor contactor','bit'],['Q2','ALARM','Low-level alarm lamp','bit']],
  tryit:['Watch the pump fill the tank. It stops when the water reaches the HIGH sensor.','Hold “Open outlet fast”. The level drops. When it falls below LOW, the pump starts again.','Notice the pump keeps running after the water rises above LOW. The holding contact does that.','Turn AUTO off. The pump stops, and the level slowly falls.'],
  note:'The “Open outlet fast” button is a manual valve, not wired to the PLC. It is only here to change the water level for you. The sensors are the PLC inputs.',
  phys:()=>({level:22}),
  sense:r=>{r.bits.LS_LOW=r.phys.level>30;r.bits.LS_HIGH=r.phys.level>80},
  act:(r,dt)=>{const p=r.phys,inflow=r.bits.PUMP?14:0,out=(r.ctl.DRAIN?20:0)+(p.level>0?3:0);p.level=Math.max(0,Math.min(100,p.level+(inflow-out)*dt))}},

 {id:'conv',name:'Box counting conveyor',scene:sceneConv,
  blurb:'A conveyor moves boxes past a photoelectric sensor. The PLC counts them, and when 5 boxes have passed it stops the belt and lights BATCH FULL.',
  controls:[{id:'START',label:'START button',type:'push',rest:false},{id:'STOP',label:'STOP button',type:'push',rest:true},{id:'RESET',label:'RESET counter',type:'push',rest:false}],
  init:{CONV:true},
  rungs:[
   {c:and(or(no('START'),no('CONV')),no('STOP'),nc('C1')),o:{k:'coil',n:'CONV'},says:'Run the conveyor with the same holding circuit as the motor. A new condition is added: the belt may not run once the counter C1 is done.'},
   {c:no('SENSOR'),o:{k:'ctu',n:'C1',pv:5},says:'Every time a box blocks the beam, the rung goes from false to true and the counter adds one. At 5, C1 is done.'},
   {c:no('C1'),o:{k:'coil',n:'FULL_LAMP'},says:'When the counter is done, light the BATCH FULL lamp.'},
   {c:no('RESET'),o:{k:'res',n:'C1'},says:'Pressing RESET clears the counter back to 0, so the next batch can start.'}],
  io:[['I1','START','Green push button, NO','bit'],['I2','STOP','Red push button, NC (ON until pressed)','bit'],['I3','SENSOR','Photoelectric sensor. ON while a box blocks the beam.','bit'],['I4','RESET','Blue push button, NO','bit'],['Q1','CONV','Conveyor motor contactor','bit'],['Q2','FULL_LAMP','Batch full lamp','bit'],['C1','C1','Counter, preset 5','ct']],
  tryit:['Watch the counter go up each time a box crosses the beam.','When it reaches 5, the belt stops and the lamp lights.','Press RESET, then START. The belt runs and counts a new batch.','Press STOP in the middle of a batch. The belt stops but the count stays.'],
  note:'The counter counts a false-to-true change, not “sensor is on”. A box that sits in the beam for a long time still counts once.',
  phys:()=>({boxes:[{x:6},{x:26}],sp:0.8}),
  sense:r=>{r.bits.SENSOR=r.phys.boxes.some(b=>b.x<=51&&b.x+9>=49)},
  act:(r,dt)=>{const p=r.phys;if(r.bits.CONV){p.boxes.forEach(b=>b.x+=18*dt);p.sp+=dt;if(p.sp>=1.7){p.sp=0;p.boxes.push({x:-9})}}p.boxes=p.boxes.filter(b=>b.x<110)}}
];
const mviews=MACHINES.map(def=>({r:new Runner(def),vis:true,sig:null}));
let mcur=0,mv=null;
function showMachine(i){
  mcur=i;mv=mviews[i];const d=mv.r.def;
  $$('.tab').forEach((b,j)=>{b.classList.toggle('sel',j===i);b.setAttribute('aria-selected',j===i)});
  $('#mblurb').textContent=d.blurb;
  $('#mscene').innerHTML=d.scene.svg;
  mountControls(mv.r,$('#mctls'));
  $('#mio').innerHTML=d.io.map(x=>`<tr><td class="a">${x[0]}</td><td class="n">${x[1]}</td><td>${x[2]}</td><td data-v="${x[1]}" data-k="${x[3]}"></td></tr>`).join('');
  $('#msays').innerHTML=d.rungs.map((g,k)=>`<li><b>${k+1}</b><span>${g.says}</span></li>`).join('');
  $('#mtry').innerHTML=d.tryit.map(x=>`<li>${x}</li>`).join('');
  $('#mnote').textContent=d.note;
  mv.sig=null;
}
$('#mtabs').innerHTML=MACHINES.map((m,i)=>`<button class="tab" type="button" role="tab" data-i="${i}">${m.name}</button>`).join('');
$$('.tab').forEach(b=>b.addEventListener('click',()=>showMachine(+b.dataset.i)));
$('#mreset').addEventListener('click',()=>{mv.r.reset();mountControls(mv.r,$('#mctls'));mv.sig=null});

/* ---------------- main loop ---------------- */
const allRunners=[...views.map(v=>v.r),...mviews.map(v=>v.r)];
function renderCard(v){
  const r=v.r,s=sigOf(r);
  if(s!==v.sig){v.sig=s;v.ladder.innerHTML=drawLadder(r);v.lamp.classList.toggle('on',!!r.bits.LAMP)}
}
function renderMachine(){
  const v=mv,r=v.r,s=sigOf(r);
  if(s!==v.sig){
    v.sig=s;$('#mladder').innerHTML=drawLadder(r);
    $$('#msays li').forEach((li,i)=>li.classList.toggle('live',!!r.pd[i]));
    $$('#mio td[data-v]').forEach(td=>{
      const id=td.dataset.v,k=td.dataset.k;
      if(k==='bit'){const on=!!r.bits[id];td.innerHTML=`<span class="pill ${on?'on':''}">${on?'ON':'OFF'}</span>`}
      else if(k==='tm'){const o=r.def.rungs.find(g=>g.o.n===id).o;td.innerHTML=`<span class="pill ${r.bits[id]?'on':''}">${(r.tm[id]||0).toFixed(1)} / ${o.pt} s</span>`}
      else{const o=r.def.rungs.find(g=>g.o.n===id).o;td.innerHTML=`<span class="pill ${r.bits[id]?'on':''}">${r.cnt[id]||0} / ${o.pv}</span>`}
    });
  }
  r.def.scene.update(r,$('#mscene'));
}
let last=performance.now(),acc=0;
function frame(now){
  acc+=Math.min(0.25,(now-last)/1000);last=now;
  while(acc>=0.05){allRunners.forEach(r=>r.scan(0.05));acc-=0.05}
  views.forEach(v=>{if(v.vis)renderCard(v)});
  if(mv&&mvVisible)renderMachine();
  requestAnimationFrame(frame);
}
let mvVisible=!!document.querySelector('#machines');
if('IntersectionObserver' in window){
  const io=new IntersectionObserver(es=>es.forEach(e=>{
    if(e.target.id==='machines'){mvVisible=e.isIntersecting;return}
    const v=views.find(x=>x.root===e.target);if(v)v.vis=e.isIntersecting;
  }),{rootMargin:'100px'});
  views.forEach(v=>io.observe(v.root));io.observe($('#machines'));
}

/* ---------------- glossary ---------------- */
const GL=[
 ['Input / Output','Signals going into the PLC (buttons, sensors) and out of it (lamps, contactors).'],
 ['Rung','One line of ladder logic: conditions on the left, an action on the right.'],
 ['Power rails','The two vertical lines. Think of power flowing from the left rail through the rung to the right rail.'],
 ['Contact','A question about a bit: “is it on?” or “is it off?”. It does not switch anything by itself.'],
 ['Coil','An action: it turns an output or memory bit on while its rung has power.'],
 ['Normally open (NO)','Passes power only when the bit is ON.'],
 ['Normally closed (NC)','Passes power only when the bit is OFF.'],
 ['Scan','One complete loop: read inputs, run program, write outputs, housekeeping.'],
 ['Seal-in (holding)','An output contact in parallel with START so the output holds itself on.'],
 ['Interlock','A condition that blocks an action, for example “do not start forward while reverse is on”.'],
 ['TON','On-delay timer. Times while its rung is true, then turns its done bit on.'],
 ['CTU','Up counter. Adds one on every false-to-true change of its rung.'],
 ['Internal relay','A bit in memory that works like a relay but has no terminal.'],
 ['Image table','The PLC’s copy of the inputs and outputs that the program works on during a scan.']
];
$('#gl').innerHTML=GL.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');


/* ---------------- analog scaler ---------------- */
(function(){
  const ma=$('#a-ma'),lo=$('#a-lo'),hi=$('#a-hi'),un=$('#a-un');
  function run(){
    const m=+ma.value,l=+lo.value,h=+hi.value,u=un.value;
    const f=(m-4)/16,val=l+f*(h-l);
    $('#a-mal').textContent=m.toFixed(1)+' mA';
    const bad=m<3.8||m>20.5;
    $('#a-val').textContent=bad?'—':(Math.round(val*10)/10)+' '+u;
    $('#a-raw').textContent=Math.round(m/20*4095);
    $('#a-st').textContent=m<3.8?'Fault: wire broken or sensor dead':m>20.5?'Fault: over range':'OK';
    const g=$('#a-g');g.classList.toggle('bad',bad);
    $('#a-gi').style.width=Math.max(0,Math.min(100,f*100))+'%';
  }
  [ma,lo,hi,un].forEach(e=>e.addEventListener('input',run));run();
})();

/* ---------------- bits ---------------- */
(function(){
  const B=Array(16).fill(0),grid=$('#bitgrid'),inp=$('#b-in');
  grid.innerHTML=B.map((_,i)=>`<div class="bc"><small>${15-i}</small><button type="button" class="bit" data-i="${i}" aria-label="bit ${15-i}">0</button></div>`).join('');
  function val(){let v=0;B.forEach((b,i)=>{if(b)v+=Math.pow(2,15-i)});return v}
  function draw(fromInput){
    const v=val();
    $$('.bit',grid).forEach((b,i)=>{b.textContent=B[i];b.classList.toggle('on',!!B[i])});
    $('#b-u').textContent=v;$('#b-s').textContent=v>=32768?v-65536:v;
    $('#b-h').textContent='0x'+v.toString(16).toUpperCase().padStart(4,'0');
    $('#b-b').textContent=v.toString(2).padStart(16,'0').replace(/(.{4})(?=.)/g,'$1 ');
    if(!fromInput)inp.value=v;
  }
  grid.addEventListener('click',e=>{const b=e.target.closest('.bit');if(!b)return;const i=+b.dataset.i;B[i]=B[i]?0:1;draw(false)});
  inp.addEventListener('input',()=>{
    let v=Math.max(0,Math.min(65535,Math.floor(+inp.value||0)));
    for(let i=0;i<16;i++)B[i]=Math.floor(v/Math.pow(2,15-i))%2;draw(true);
  });
  draw(false);
})();

/* ---------------- languages ---------------- */
(function(){
  const LANGS=[
   {k:'Ladder (LD)',d:'Graphical. It looks like a relay circuit, with power flowing from the left rail to the right. The most widely used PLC language and the easiest for electricians to read.',best:'Machine logic with many on/off conditions, and for fault finding on site.',
    code:` |       START    STOP    OL            MOTOR |
 |---+---] [---+---] [---] [------------( )---|
 |   |         |
 |   +---] [---+
 |       MOTOR`},
   {k:'Structured Text (ST)',d:'Text, similar to Pascal. Good for maths, loops, arrays and long decisions that would take many rungs in ladder.',best:'Calculations, data handling, recipes and anything algorithmic.',
    code:`(* Motor start / stop *)
MOTOR   := (START OR MOTOR) AND STOP AND OL;
RUNLAMP := MOTOR;
FAULT   := NOT OL;

(* On-delay timer *)
T1(IN := RUN AND NOT T3.Q, PT := T#4s);
IF T1.Q THEN
    GREEN := FALSE;
END_IF;`},
   {k:'Function Block (FBD)',d:'Graphical. Blocks such as AND, OR, timers and counters are wired together, and signals flow from left to right.',best:'Signal processing and control loops, and teams that think in block diagrams.',
    code:`START ─┐
       [OR]──┐
MOTOR ─┘     │
STOP ────────[AND]──── MOTOR
OL ──────────┘`},
   {k:'Instruction List (IL)',d:'Low-level text, one instruction per line, like assembly. It is being phased out in the newest edition of the standard, but old programs still use it.',best:'Reading older programs. New projects use ladder or ST instead.',
    code:`LD   START
OR   MOTOR
AND  STOP
AND  OL
ST   MOTOR`},
   {k:'Sequential Function Chart (SFC)',d:'Graphical. A process is drawn as steps and transitions. The program is in one step at a time, and moves on when the next condition is true.',best:'Sequences such as washing machines, batch mixing and filling lines.',
    code:`[S0  IDLE]            initial step
     │  transition: START AND STOP AND OL
[S1  RUNNING]         action: MOTOR := TRUE
     │  transition: NOT STOP OR NOT OL
back to S0`}
  ];
  const tabs=$('#langtabs'),panel=$('#langpanel');
  tabs.innerHTML=LANGS.map((l,i)=>`<button class="ptab" type="button" data-i="${i}">${l.k}</button>`).join('');
  function show(i){
    $$('.ptab',tabs).forEach((b,j)=>b.classList.toggle('sel',j===i));
    const l=LANGS[i];panel.innerHTML=`<h3>${l.k}</h3><p>${l.d}</p><pre class="code">${l.code.replace(/</g,'&lt;')}</pre><p><b>Best for.</b> ${l.best}</p>`;
  }
  tabs.addEventListener('click',e=>{const b=e.target.closest('.ptab');if(b)show(+b.dataset.i)});show(0);
})();

/* ---------------- troubleshooting ---------------- */
(function(){
  const FIX=[
   {k:'An input LED does not light',s:['Is the button or sensor really operated? Look at the sensor’s own LED.','Measure the voltage at the input terminal and at the sensor.','Check the 24 V supply and the common (0 V) wire.','Check that the sensor type (PNP or NPN) matches the input module.','Look for a loose terminal or a broken wire.']},
   {k:'The output LED is on but the device does nothing',s:['Measure the voltage at the output terminal and at the device.','Check that the output common and the load supply are powered, and the fuse is good.','Check the device itself: contactor coil, valve coil, lamp.','Look for a tripped overload or an open safety contact in series with the device.']},
   {k:'The ladder shows power but the output LED is off',s:['Is the PLC in RUN mode?','Is the output forced off, or disabled?','Does the output address in the program match the terminal you wired?','Is the same coil used in another rung that turns it off? (double coil)','Check the output module fault LED.']},
   {k:'It worked in the simulator but not on the machine',s:['Compare NO and NC devices with the program. The simulator treats every input as you drew it.','Check that the real I/O addresses match the program.','Real sensors bounce or are slow. Add a short filter or a timer if needed.','Check the grounding and look for electrical noise from motors.','Check the timer presets. Real machines are slower than a simulation.']},
   {k:'The machine stops by itself',s:['Check for a tripped overload relay.','Look for a loose wire in the NC stop circuit.','Watch the ladder online and see which contact opens when it stops.','Check whether a timer or counter done bit is stopping it.','Check for dips in the power supply.']}
  ];
  const tabs=$('#fixtabs'),panel=$('#fixpanel');
  tabs.innerHTML=FIX.map((f,i)=>`<button class="ptab" type="button" data-i="${i}">${f.k}</button>`).join('');
  function show(i){
    $$('.ptab',tabs).forEach((b,j)=>b.classList.toggle('sel',j===i));
    panel.innerHTML=`<h3>${FIX[i].k}</h3><ol>${FIX[i].s.map(x=>`<li>${x}</li>`).join('')}</ol>`;
  }
  tabs.addEventListener('click',e=>{const b=e.target.closest('.ptab');if(b)show(+b.dataset.i)});show(0);
})();

/* ---------------- brands ---------------- */
$('#brands').innerHTML=[
 ['Siemens','TIA Portal (STEP 7)','S7-1200 and S7-1500 families. Very common in Europe and worldwide.'],
 ['Rockwell Automation (Allen-Bradley)','Studio 5000 Logix Designer','ControlLogix and CompactLogix. Very common in North America.'],
 ['Mitsubishi Electric','GX Works3','MELSEC iQ-F and iQ-R families. Common in Asia.'],
 ['Omron','Sysmac Studio','NX and NJ controllers.'],
 ['Schneider Electric','EcoStruxure Machine Expert','Modicon controllers.'],
 ['Delta','ISPSoft','Compact PLCs popular for small machines and teaching.'],
 ['CODESYS','CODESYS Development System','One IEC 61131-3 environment used by many different brands.'],
 ['TRiLOGI','TRiLOGI (the Educational edition you have installed)','Ladder-based PLC programming software from Triangle Research International. Check its Help for the editor and the simulator.']
].map(b=>`<div class="tile"><span class="k">${b[0]}</span><h3>${b[1]}</h3><p>${b[2]}</p></div>`).join('');

/* ---------------- quiz ---------------- */
(function(){
  const Q=[
   {q:'What does a normally closed (NC) contact do in a ladder rung?',o:['Passes power when its bit is ON','Passes power when its bit is OFF','Always passes power','Never passes power'],a:1,e:'An NC contact is the opposite of an NO contact: it passes power when the bit is OFF.'},
   {q:'What is the correct order of the scan cycle?',o:['Run program, read inputs, write outputs','Write outputs, run program, read inputs','Read inputs, run program, write outputs','Read inputs, write outputs, run program'],a:2,e:'The CPU reads the inputs, solves the program, then writes the outputs, and does housekeeping before it starts again.'},
   {q:'Why is a stop button usually wired normally closed?',o:['It is cheaper','A broken wire then stops the machine','It uses less power','The PLC cannot read normally open buttons'],a:1,e:'With an NC stop button, a broken wire looks like a press, so the machine stops. This is fail-safe.'},
   {q:'Which IEC 61131-3 language is text-based and similar to Pascal?',o:['Ladder diagram','Function block diagram','Structured Text','Sequential function chart'],a:2,e:'Structured Text (ST) is a high-level text language.'},
   {q:'When does a TON timer’s done bit turn on?',o:['As soon as the rung is true','When the rung has been true for the whole preset time','When the rung becomes false','When the PLC starts'],a:1,e:'A TON (on-delay) timer must stay true for the full preset. If the rung goes false, it resets.'},
   {q:'What keeps a motor running after the START button is released?',o:['A bigger button','A contact of the motor output in parallel with START','A counter','A second PLC'],a:1,e:'This is the holding (seal-in) circuit: the output’s own contact holds the rung true.'},
   {q:'A 4 to 20 mA sensor suddenly reads 0 mA. What is the most likely cause?',o:['The tank is empty','The value is exactly zero','A broken wire or dead sensor','The PLC is in STOP mode'],a:2,e:'The live zero at 4 mA exists so that a reading of 0 mA means a fault.'},
   {q:'Which output type suits fast switching of a DC load, with no moving parts?',o:['Relay','Transistor','Triac','Contactor'],a:1,e:'Transistor outputs are fast, DC only, and have no contacts to wear out.'},
   {q:'What happens when the same output coil is used in two rungs (a double coil)?',o:['Both rungs control it equally','The program will not download','The last rung to execute decides the final state','The PLC adds the two results'],a:2,e:'Each scan, the last rung to execute sets the final value, which often hides the first one.'},
   {q:'When does an up counter (CTU) add one?',o:['Every scan while its rung is true','When its rung goes from false to true','When its rung goes from true to false','Every second'],a:1,e:'A CTU counts the false-to-true change (the rising edge), not the time the rung stays true.'}
  ];
  let done=0,score=0;const box=$('#quizbox'),out=$('#quizscore');
  box.innerHTML=Q.map((x,i)=>`<div class="q" data-i="${i}"><h3>${i+1}. ${x.q}</h3><div class="opts">${x.o.map((t,j)=>`<button type="button" class="opt" data-j="${j}">${t}</button>`).join('')}</div><p class="exp" hidden></p></div>`).join('');
  box.addEventListener('click',e=>{
    const b=e.target.closest('.opt');if(!b||b.disabled)return;
    const q=b.closest('.q'),x=Q[+q.dataset.i],j=+b.dataset.j;
    $$('.opt',q).forEach((o,k)=>{o.disabled=true;if(k===x.a)o.classList.add('right')});
    if(j!==x.a)b.classList.add('wrong');else score++;
    const p=$('.exp',q);p.hidden=false;p.textContent=(j===x.a?'Correct. ':'Not quite. ')+x.e;
    done++;out.textContent=done<Q.length?`Score so far: ${score} / ${done}`:`Final score: ${score} / ${Q.length}. ${score>=9?'Excellent.':score>=7?'Good work. Review the explanations you missed.':'Go back through the sections above and try again.'}`;
  });
})();

/* ---------------- projects ---------------- */
$('#pjs').innerHTML=[
 ['Two-hand safety start','Beginner','A press may run only while two buttons are pressed together.',['I: BUTTON_L, BUTTON_R','Q: PRESS'],'Put both contacts in series. What should happen if one button is taped down?'],
 ['Stairwell light timer','Beginner','Press a button and the light stays on for a set time, then turns off.',['I: BUTTON','Q: LIGHT'],'Use an off-delay timer, or a TON timer that resets a holding circuit. Test with a short time first.'],
 ['Alarm with acknowledge','Beginner','A fault turns on a lamp and a horn. The operator presses ACK to silence the horn. The lamp stays on until the fault clears.',['I: FAULT, ACK','Q: LAMP, HORN'],'Latch the alarm, then use ACK to drop only the horn. Think about what happens if the fault returns.'],
 ['Garage door','Intermediate','OPEN and CLOSE buttons move a door. Limit switches stop it at the ends. It must never drive both ways at once.',['I: OPEN, CLOSE, STOP, LIMIT_UP, LIMIT_DOWN','Q: MOTOR_UP, MOTOR_DOWN'],'Use a holding circuit for each direction and put an NC contact of the other direction in each rung (interlock).'],
 ['Car park counter','Intermediate','Count cars in and out. Show FULL at 20 cars and open the barrier only when there is space.',['I: SENSOR_IN, SENSOR_OUT','Q: FULL_SIGN, BARRIER'],'Use CTU and CTD, or one up/down counter. Compare the count with 20.'],
 ['Pedestrian crossing','Intermediate','A button requests a crossing. After a delay, cars get red and people get green for a fixed time.',['I: REQUEST','Q: CAR_G, CAR_Y, CAR_R, PED_G, PED_R'],'Latch the request in memory, then run a chain of timers like the traffic light machine.'],
 ['Tank mixing','Intermediate','Fill liquid A to a level, fill liquid B to a higher level, mix for 10 seconds, then drain.',['I: LEVEL_1, LEVEL_2, LEVEL_EMPTY, START','Q: VALVE_A, VALVE_B, MIXER, DRAIN'],'Use one memory bit per step. Only one step bit may be on at a time.'],
 ['Bottle filling','Intermediate','A conveyor stops a bottle under a nozzle. The nozzle fills for a time, then the bottle moves on.',['I: BOTTLE_SENSOR, START, STOP','Q: CONVEYOR, NOZZLE'],'Stop the conveyor when the sensor sees a bottle. Start the fill timer, then release the conveyor when it is done.'],
 ['Star-delta starter','Advanced','Start a motor in star for a few seconds, then switch to delta. The two contactors must never be on together.',['I: START, STOP, OVERLOAD','Q: MAIN, STAR, DELTA'],'Use a timer for the star period and a short dead time before delta. Interlock STAR and DELTA with NC contacts.'],
 ['Washing machine cycle','Advanced','Fill, wash, drain and spin in sequence, with a door lock and a stop button.',['I: START, STOP, DOOR_CLOSED, WATER_FULL, WATER_EMPTY','Q: FILL_VALVE, MOTOR, DRAIN_PUMP, DOOR_LOCK'],'Draw the sequence first. Use one step bit per phase and a timer for each wash and spin phase.']
].map(p=>`<details class="pj"><summary>${p[0]}<span class="lvl">${p[1]}</span></summary><p>${p[2]}</p><ul>${p[3].map(x=>`<li class="mono" style="font-size:12.5px">${x}</li>`).join('')}</ul><p><b>Hint.</b> ${p[4]}</p></details>`).join('');

showMachine(0);
if(document.querySelector('#cards')||document.querySelector('#machines'))requestAnimationFrame(frame);

/* ---------------- theme toggle ---------------- */
(function(){
  const b=document.getElementById('theme');if(!b)return;const root=document.documentElement;
  b.addEventListener('click',()=>{
    const dark=root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
    const n=dark?'light':'dark';root.dataset.theme=n;try{localStorage.setItem('plc-theme',n)}catch(_){}
  });
})();
