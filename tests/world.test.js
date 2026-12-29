'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const world=require('../public/assets/world.js');
const root=path.join(__dirname,'..','public');
const source=fs.readFileSync(path.join(root,'assets/world.js'),'utf8');

const sections=[[0,800],[800,1100],[1900,1400],[3300,800],[4100,900],[5000,700],[5700,700]]
  .map(([top,height],i)=>({top,height,station:world.places[i][1],focus:world.places[i][2]}));

test('every section has a place and the flight only ever moves forward with the scroll',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  for(const [id] of world.places)assert.ok(html.includes('id="'+id+'"'),id);
  const keys=world.keysFrom(sections,800);
  let last=-1;
  for(let y=0;y<=6500;y+=10){
    const v=world.viewAt(y,keys);
    assert.ok(Number.isFinite(v.station)&&Number.isFinite(v.focus));
    assert.ok(v.station>=last,'backwards at '+y);
    assert.ok(v.station-last<.2||last<0,'jump at '+y);
    last=v.station;
  }
  assert.equal(world.viewAt(-50,keys).station,0);
  assert.equal(world.viewAt(1000,keys).station,1);
  assert.equal(world.viewAt(99999,keys).station,5);
  const travel=world.viewAt((keys[0].to+keys[1].from)/2,keys).station;
  assert.ok(travel>0&&travel<1,String(travel));
});
test('the camera sits one spacing further along for each station',()=>{
  assert.equal(world.cameraZ(0)-world.cameraZ(1),world.SPACING);
  assert.ok(world.cameraZ(5)<world.cameraZ(4.5));
});
test('pause, reduced motion, a hidden tab, an open dialog and a slow device all stop motion',()=>{
  const on={motion:true,reduced:false,hidden:false,dialog:false,still:false};
  assert.equal(world.mayMove(on),true);
  for(const change of [{motion:false},{reduced:true},{hidden:true},{dialog:true},{still:true}])
    assert.equal(world.mayMove({...on,...change}),false,JSON.stringify(change));
});
test('geometry is finite, complete per vertex and lighter on phones',()=>{
  const full=world.build(1),light=world.build(.42);
  for(const scene of [full,light])for(const data of Object.values(scene)){
    assert.ok(data.length>0&&data.length%10===0);
    assert.ok(data.every(Number.isFinite));
  }
  assert.ok(light.points.length<full.points.length*.6);
  assert.ok(light.lines.length<full.lines.length*.75);
});
test('the world stays local and takes no words or pointer events',()=>{
  assert.doesNotMatch(source,/https?:\/\/|fetch\(|XMLHttpRequest|textContent\s*=|innerText|preventDefault\(\)[^\n]*(wheel|touch)|addEventListener\('(wheel|touchmove)'/);
  assert.match(source,/setAttribute\('aria-hidden','true'\)/);
  assert.match(fs.readFileSync(path.join(root,'assets/world.css'),'utf8'),/\.world-gl\{[^}]*pointer-events:none/);
});

// The browser half against a mocked page and graphics context.
// tries: a "Try my projects" section between the first screen and Services.
function mount({context=true,linked=true,reduced=false,tries=null}={}){
  const listeners={},canvasHandlers={},frames=[],timers=[],watched=[];
  const calls={draw:0,cam:[]};
  const gl=new Proxy({isContextLost:()=>false,getExtension:()=>null,getProgramParameter:()=>linked,
    createProgram:()=>({}),createShader:()=>({}),createBuffer:()=>({}),getAttribLocation:()=>0,
    getUniformLocation:(p,n)=>n,drawArrays:()=>calls.draw++,uniform2f:(n,x,y)=>{if(n==='u_touch')calls.touch=[x,y];},uniform3f:(n,x,y,z)=>{if(n==='u_cam')calls.cam.push(z);}},
    {get:(o,k)=>k in o?o[k]:typeof k==='string'&&/^[A-Z_]+$/.test(k)?1:()=>{}});
  const doc={hidden:false,addEventListener:(n,f)=>listeners[n]=f,documentElement:{dataset:{}},fonts:null,body:{}};
  const dialog={open:false};
  const holder={appendChild(){}};
  const canvas={setAttribute(){},getContext:()=>context?gl:null,addEventListener:(n,f)=>canvasHandlers[n]=f};
  const tops={top:0,services:800,projects:1900,about:3300,experience:4100,skills:5000,contact:5700};
  const window={MutationObserver:true};
  if(tries!==null){for(const id in tops)if(id!=='top')tops[id]+=900;if(tries)tops.try=800;}
  const tall={projects:1400,try:900};
  const scope={window,document:Object.assign(doc,{
      querySelector:s=>s==='.depth-background'?holder:null,querySelectorAll:()=>[dialog],
      getElementById:id=>id in tops?{getBoundingClientRect:()=>({top:tops[id]-scope.scrollY,bottom:tops[id]-scope.scrollY+(tall[id]??800),left:0,width:1440,height:tall[id]??800})}:null,
      createElement:()=>canvas,createTreeWalker:()=>({nextNode:()=>null}),createRange:()=>({})}),
    NodeFilter:{SHOW_TEXT:4},matchMedia:q=>({matches:reduced&&q.includes('reduced'),addEventListener(){}}),
    innerWidth:1440,innerHeight:900,scrollY:0,devicePixelRatio:1,
    addEventListener:(n,f)=>listeners[n]=f,dispatchEvent(){},Event:class{},
    MutationObserver:class{constructor(f){this.f=f;}observe(){watched.push(this.f);}},
    requestAnimationFrame:f=>(frames.push(f),frames.length),cancelAnimationFrame:()=>{frames.length=0;},
    setTimeout:f=>(timers.push(f),timers.length),clearTimeout(){}};
  vm.runInNewContext(source,scope);
  const flush=()=>{for(let i=0;i<30&&timers.length;i++)timers.shift()();};
  let now=0;
  const run=(n,gap=50)=>{for(let i=0;i<n&&frames.length;i++)frames.shift()(now+=gap);};
  flush();
  return {scope,doc,dialog,listeners,canvasHandlers,frames,calls,flush,run,
    root:doc.documentElement.dataset,api:window.World,changed:()=>watched.forEach(f=>f())};
}
test('the world draws, follows the scroll and never takes it over',()=>{
  const r=mount();
  assert.equal(r.root.world,'on');r.run(5);
  assert.ok(r.calls.draw>0);assert.equal(r.frames.length,1);
  r.scope.scrollY=1900;r.listeners.scroll();r.run(80);
  assert.ok(Math.abs(r.api.stats.station-2)<.01,String(r.api.stats.station));
  assert.equal(r.scope.scrollY,1900);
});
test('the flight holds at the first place to the end of "Try my projects"',()=>{
  // The same layout with and without the section's element: services at 1700.
  const at=tries=>{const r=mount({tries});r.run(2);r.scope.scrollY=700;r.listeners.scroll();r.run(80);return r.api.stats.station;};
  assert.ok(at(true)<.01,'held: '+at(true));
  assert.ok(at(false)>.1,'without it the flight has already left: '+at(false));
});
test('paused and reduced motion draw one still scene per place, then rest',()=>{
  for(const r of [mount({reduced:true}),(()=>{const r=mount();r.run(2);r.root.motion='off';r.changed();return r;})()]){
    r.run(5);assert.equal(r.frames.length,0);
    const before=r.calls.draw;r.run(5);assert.equal(r.calls.draw,before);
    r.scope.scrollY=3300;r.listeners.scroll();r.run(5);
    assert.ok(r.calls.draw>before);assert.equal(r.api.stats.station,3);assert.equal(r.frames.length,0);
  }
});
test('a hidden tab and an open dialog stop all drawing',()=>{
  const r=mount();r.run(3);
  r.doc.hidden=true;r.listeners.visibilitychange();
  let before=r.calls.draw;r.listeners.scroll();r.run(5);assert.equal(r.calls.draw,before);
  r.doc.hidden=false;r.listeners.visibilitychange();r.run(3);assert.ok(r.calls.draw>before);
  r.dialog.open=true;r.changed();r.run(1);before=r.calls.draw;r.run(5);
  assert.equal(r.calls.draw,before);assert.equal(r.frames.length,0);
  r.dialog.open=false;r.changed();r.run(3);assert.ok(r.calls.draw>before);
});
test('no context, a failed build or a lost context leave the static backdrops',()=>{
  let r=mount({context:false});
  assert.equal(r.root.world,undefined);assert.equal(r.api.stats.reason,'unavailable');
  r=mount({linked:false});
  assert.equal(r.root.world,undefined);assert.equal(r.api.stats.reason,'compile');
  r=mount();r.run(3);r.canvasHandlers.webglcontextlost({preventDefault(){}});
  assert.equal(r.root.world,undefined);
  const before=r.calls.draw;r.listeners.scroll();r.run(5);assert.equal(r.calls.draw,before);
  r.canvasHandlers.webglcontextrestored();r.flush();r.run(3);
  assert.equal(r.root.world,'on');assert.ok(r.calls.draw>before);
});
test('slow frames lighten the world step by step, then hold a still picture',()=>{
  const r=mount();r.run(31,90);assert.equal(r.api.stats.level,0);
  r.run(31,90);assert.equal(r.api.stats.level,1);
  r.run(200,90);
  assert.equal(r.api.stats.level,2);assert.equal(r.api.stats.still,true);assert.equal(r.frames.length,0);
  assert.equal(r.root.world,'on');assert.equal(r.root.worldLevel,'still');
  const before=r.calls.draw;r.scope.scrollY=1900;r.listeners.scroll();r.run(3,90);
  assert.ok(r.calls.draw>before);assert.equal(r.api.stats.station,2);
});
test('with motion off, positions between sections show the nearest place, side focus included',()=>{
  const keys=world.keysFrom(sections,800);
  for(let y=0;y<=6500;y+=25){
    const v=world.stillView(y,keys,6000),key=keys.find(k=>k.station===v.station);
    assert.equal(v.focus,key.focus,'focus slides at '+y);assert.ok(v.rest<=6000);
  }
  const r=mount({reduced:true}),seen=new Map();r.run(3);
  for(let y=0;y<=5000;y+=70){
    r.scope.scrollY=y;r.listeners.scroll();r.run(2);
    const {station,focus}=r.api.stats;
    if(seen.has(station))assert.equal(focus,seen.get(station),'rendered focus moved at '+y);
    seen.set(station,focus);
  }
  assert.ok(seen.size>3);
});
test('a still picture is drawn once per place and only copied while scrolling',()=>{
  const r=mount({reduced:true});r.run(3);
  const scenes=r.api.stats.scenes,draws=r.api.stats.draws;
  for(const y of [20,60,120,200]){r.scope.scrollY=y;r.listeners.scroll();r.run(2);}
  assert.equal(r.api.stats.scenes,scenes);assert.equal(r.api.stats.draws,draws+4);
  r.scope.scrollY=1900;r.listeners.scroll();r.run(2);assert.equal(r.api.stats.scenes,scenes+1);
});
test('quality needs two slow windows, ignores a 30 Hz phone and steps back only once',()=>{
  const start={level:0,bad:0,good:0,still:false,raised:false};
  const feed=(q,ms,n,coarse=true)=>{for(let i=0;i<n;i++)q=world.nextQuality(q,ms,coarse,3);return q;};
  assert.equal(feed(start,33.4,10).level,0);
  assert.equal(feed(start,45,1).level,0);
  assert.equal(feed(start,45,2).level,1);
  assert.equal(feed(start,45,6).still,false);
  assert.equal(feed(start,60,6).still,true);
  const down=feed(start,45,2),up=feed(down,16,6);
  assert.equal(up.level,0);
  assert.equal(feed(feed(up,45,2),16,20).level,1);
});
test('the text caps hand the fragment stage box sizes, never page coordinates',()=>{
  const data=world.capData([[20,20000,370,20024]],38,390);
  assert.equal(data.length,36);
  for(let i=0;i<data.length;i+=6){
    for(const v of data.slice(i+2,i+6))assert.ok(Math.abs(v)<300,String(v));
    assert.ok(data[i+1]>19000);
  }
  const varyings=world.capVertex.match(/v_off=[^;]+;v_half=[^;]+;v_round=[^;]+;/)[0];
  assert.doesNotMatch(varyings,/a_at|u_scroll/);
  assert.doesNotMatch(world.capFragment,/v_at|v_box/);
});
test('no shader relies on a smoothstep with reversed edges',()=>{
  const core=require('../public/assets/core-gl.js');
  for(const text of [world.vertexSource,world.fragmentSource,world.capFragment,core.fragmentSource])
    for(const [,a,b] of text.matchAll(/smoothstep\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,/g))assert.ok(Number(a)<Number(b),a+' '+b);
  assert.doesNotMatch(world.vertexSource,/smoothstep\(u_far,u_far\*/);
});

test('the phone portal ellipse stays outside every line of the contact block',()=>{
  // Eyebrow, heading, paragraph, call to action and address at 390 px.
  const rects=[[140,290,250,310],[90,322,300,400],[38,420,352,522],[52,552,338,640],[110,672,280,694]];
  for(const base of [194,120,300]){
    const {a,b,cy}=world.portalFit(rects,390,base);
    assert.ok(a>=Math.min(195,base)&&a<=199,String(a));assert.ok(b>=base);
    for(const [l,t,r,bottom] of rects)for(const x of [l,r])for(const y of [t,bottom])
      assert.ok(((x-195)/a)**2+((y-cy)/b)**2<1,'corner '+x+','+y+' reaches the ring at base '+base);
  }
});
test('on a short narrow screen the portal closes above the footer by opening sideways',()=>{
  const rects=[[100,240,220,256],[60,270,260,356],[20,380,300,530],[36,570,284,670],[70,700,250,716]];
  const {a,b,cy}=world.portalFit(rects,320,160,745);
  assert.ok(cy+b<=Math.max(745,cy+(716-240)/2+30)+1e-9,String(cy+b));
  for(const [l,t,r,bottom] of rects)for(const x of [l,r])for(const y of [t,bottom])
    assert.ok(((x-160)/a)**2+((y-cy)/b)**2<1,'corner '+x+','+y);
});
test('road, passages and portal keep to their own depths',()=>{
  const {points,lines}=world.build(1),end=-(5*world.SPACING-6),seen={8:0,9:0};
  for(const data of [points,lines])for(let i=0;i<data.length;i+=10){
    const z=data[i+2],kind=data[i+7];
    if(kind===8||kind===9){seen[kind]++;assert.ok(z>end,'kind '+kind+' at '+z+' would be treated as the portal');}
    if(kind===4)assert.ok(z<=end);
  }
  assert.ok(seen[8]>0&&seen[9]>0);
  assert.doesNotMatch(world.vertexSource,/floor\(-p\.z/);
});
test('the world answers the pointer only while motion is allowed',()=>{
  const r=mount();r.run(3);assert.deepEqual(r.calls.touch,[9,9]);
  r.listeners.pointermove({pointerType:'mouse',clientX:1440,clientY:0});r.run(60);
  assert.ok(Math.abs(r.calls.touch[0]-1)<.05&&Math.abs(r.calls.touch[1]-1)<.05,String(r.calls.touch));
  r.root.motion='off';r.changed();r.run(5);
  assert.deepEqual(r.calls.touch,[9,9]);assert.equal(r.frames.length,0);
});

test('a picture stilled by a slow spell is retried once by itself and on resuming motion',()=>{
  assert.deepEqual(world.retry({level:2,bad:1,good:3,still:true,raised:false}),{level:2,bad:0,good:0,still:false,raised:false});
  const fine={level:0,bad:0,good:0,still:false,raised:false};assert.equal(world.retry(fine),fine);
  const r=mount();r.run(300,90);assert.equal(r.api.stats.still,true);
  r.flush();assert.equal(r.api.stats.still,false,'cool-down');r.run(5);assert.ok(r.frames.length>0);
  r.run(300,90);assert.equal(r.api.stats.still,true);
  r.flush();assert.equal(r.api.stats.still,true,'only one retry by itself');
  r.root.motion='off';r.changed();r.run(3);assert.equal(r.api.stats.still,true);
  r.root.motion='on';r.changed();assert.equal(r.api.stats.still,false,'resuming motion');
});
test('a resize behind an open dialog puts one still frame back',()=>{
  const r=mount();r.run(3);r.dialog.open=true;r.changed();r.run(2);
  let before=r.calls.draw;r.changed();r.run(3);assert.equal(r.calls.draw,before,'opening alone draws nothing');
  r.scope.innerWidth=1200;r.listeners.resize();r.flush();r.run(3);
  assert.ok(r.calls.draw>before);assert.equal(r.frames.length,0);
  before=r.calls.draw;r.run(3);assert.equal(r.calls.draw,before);
});
test('a context lost during setup never marks the world ready',()=>{
  const r=mount();r.run(2);
  r.canvasHandlers.webglcontextlost({preventDefault(){}});
  r.canvasHandlers.webglcontextrestored();
  r.canvasHandlers.webglcontextlost({preventDefault(){}});
  r.flush();assert.equal(r.root.world,undefined);
});
test('words moving without a height change re-measure the text caps',()=>{
  assert.match(source,/addEventListener\('wordsmoved',relayout\)/);
  assert.match(fs.readFileSync(path.join(root,'assets/moving-core.js'),'utf8'),/dispatchEvent\(new Event\('wordsmoved'\)\)/);
});
test('the road thins out before its far end',()=>{
  const {tris}=world.build(1),end=12-world.SPACING*4-46;let near=0,far=0;
  for(let i=0;i<tris.length;i+=10){
    if(Math.abs(tris[i+6]-.16)<1e-6)near++;
    if(tris[i+2]<end+1.5&&tris[i+2]>=end-.01&&Math.abs(tris[i+1]+4.2)<.6)far=Math.max(far,tris[i+6]);
  }
  assert.ok(near>0);assert.ok(far<.01,String(far));
});
