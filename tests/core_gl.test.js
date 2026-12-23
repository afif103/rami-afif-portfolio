'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const gl=require('../public/assets/core-gl.js');
const root=path.join(__dirname,'..','public');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');

test('there is one form, accent and resting view for the idle Core and each service',()=>{
  for(const list of [gl.accents,gl.views])assert.equal(list.length,5);
  for(const name of ['shapeSeed','shapeAutomation','shapeRetrieval','shapeStack','shapeLink'])assert.ok(gl.fragmentSource.includes('vec2 '+name+'('),name);
  assert.equal(new Set(gl.accents.map(String)).size,5);
});
test('view matrix is a finite rotation at any pose',()=>{
  for(const [yaw,pitch] of [[0,0],[1.3,-.7],[-8,5]]){
    const m=gl.viewMatrix(yaw,pitch),col=i=>m.slice(i*3,i*3+3),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)assert.ok(Math.abs(dot(col(i),col(j))-(i===j?1:0))<1e-9);
  }
});
test('pose follows the morph between resting views and responds to the visitor',()=>{
  const start=gl.pose(3,1,0,0,0,0),end=gl.pose(3,1,1,0,0,0);
  assert.deepEqual(start,gl.views[1]);assert.deepEqual(end,gl.views[3]);
  assert.notDeepEqual(gl.pose(0,0,1,.5,0,0),gl.pose(0,0,1,0,0,0));
});
test('quality steps down on slow frames, never up, and gives up only when unusable',()=>{
  const run=ms=>Array(18).fill(ms),last=gl.levels.length-1;
  assert.equal(gl.nextQuality(0,run(33)),0);
  assert.equal(gl.nextQuality(0,run(70)),1);
  assert.equal(gl.nextQuality(last,run(60)),last);
  assert.equal(gl.nextQuality(last,run(90)),-1);
  assert.equal(gl.nextQuality(0,[500,500]),0);
  assert.equal(gl.nextQuality(2,run(20)),2);
});
test('both pages load only local scripts, styles and fonts',()=>{
  for(const page of ['index.html','ai-development-workflow.html']){
    const html=read(page);
    const loaded=[...html.matchAll(/<(?:script[^>]*\ssrc|link[^>]*rel="stylesheet"[^>]*\shref)="([^"]+)"/g)].map(m=>m[1]);
    assert.ok(loaded.length,page);
    for(const url of loaded){assert.ok(url.startsWith('/assets/'),url);assert.ok(fs.existsSync(path.join(root,url)),url);}
  }
  for(const css of ['future.css','world.css','article.css','portfolio.css','moving-core.css'])assert.doesNotMatch(read('assets/'+css),/url\(["']?https?:|@import/);
});
test('the WebGL Core loads before its controller and decoration stays out of the content',()=>{
  const html=read('index.html');
  assert.ok(html.indexOf('core-gl.js')<html.indexOf('moving-core.js'));
  assert.ok(html.indexOf('moving-core.js')<html.indexOf('fx.js'));
  const fx=read('assets/fx.js');
  assert.match(fx,/setAttribute\('aria-hidden','true'\)/);
  assert.doesNotMatch(fx,/textContent\s*=|innerText/);
  assert.match(read('assets/future.css'),/\.boot\{[^}]*pointer-events:none/);
});

// Run the browser half of the module against a small mocked context.
function mount({context=true,linked=true}={}){
  const vm=require('node:vm');
  const handlers={},queue=[],states=[];
  const context2=new Proxy({isContextLost:()=>false,getExtension:()=>null,getParameter:()=>'mock',
    getProgramParameter:()=>linked,getShaderInfoLog:()=>'bad',getProgramInfoLog:()=>'bad',createProgram:()=>({}),createShader:()=>({})},
    {get:(o,k)=>k in o?o[k]:typeof k==='string'&&/^[A-Z_]+$/.test(k)?1:()=>({})});
  const canvas={setAttribute(){},getContext:()=>context?context2:null,addEventListener:(n,f)=>handlers[n]=f};
  const host={dataset:{}},window={};
  vm.runInNewContext(read('assets/core-gl.js'),{window,document:{createElement:()=>canvas},devicePixelRatio:2,
    setTimeout:f=>queue.push(f),clearTimeout(){},PerformanceObserver:class{observe(){}}});
  const core=window.CoreGL.create({host,before:{parentNode:{insertBefore(){}}},coarse:false,onState:()=>states.push(host.dataset.engine)});
  const flush=()=>{for(let i=0;i<12&&queue.length;i++)queue.shift()();};
  flush();
  const frame={size:370,time:1,yaw:0,pitch:0,shape:0,prev:0,blend:1,now:0,animating:false};
  return {host,canvas,handlers,states,flush,draw:extra=>core.draw({...frame,...extra})};
}
test('a working context draws within the pixel budget',()=>{
  const r=mount();
  assert.equal(r.host.dataset.engine,'webgl');assert.equal(r.draw(),true);
  assert.ok(r.canvas.width<=488,String(r.canvas.width));
});
test('no context, a failed shader build or a lost context all hand back to the 2D Core',()=>{
  let r=mount({context:false});
  assert.equal(r.host.dataset.engine,'2d');assert.equal(r.host.dataset.glReason,'unavailable');assert.equal(r.draw(),false);
  r=mount({linked:false});
  assert.equal(r.host.dataset.glReason,'compile');assert.equal(r.draw(),false);
  r=mount();r.handlers.webglcontextlost({preventDefault(){}});
  assert.equal(r.host.dataset.engine,'2d');assert.equal(r.draw(),false);
  r.handlers.webglcontextrestored();r.flush();
  assert.equal(r.host.dataset.engine,'webgl');assert.equal(r.draw(),true);
});
test('the throttled cadence of the other docks never lowers quality, a slow hero does',()=>{
  const run=(r,hero,gap)=>{for(let i=1;i<=40;i++)r.draw({animating:true,hero,now:i*gap});};
  let r=mount();run(r,false,66);
  assert.equal(r.host.dataset.glLevel,undefined);
  r=mount();run(r,true,66);
  assert.ok(Number(r.host.dataset.glLevel)>0);
});
test('the depth field shifts with the scroll position it is given',()=>{
  const {paintBackground}=require('../public/assets/core-art.js');
  const record=scroll=>{
    const calls=[],c=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{set:()=>true,get:(o,k)=>o[k]??((...a)=>{calls.push(k+a.join());})});
    paintBackground(c,390,844,10,{x:.5,y:.5},{x:200,y:300},scroll);return calls.join(';');
  };
  assert.equal(record(0),record(0));
  assert.notEqual(record(0),record(500));
});
test('coarse pointers get fewer pixels and steps, and reuse two small buffers',()=>{
  assert.ok(gl.lightLevels[0].steps<gl.levels[1].steps);
  assert.equal(gl.nextQuality(gl.lightLevels.length-1,Array(18).fill(90),gl.lightLevels.length),-1);
  const r=mount(),sizes=new Set();
  for(let size=60;size<=170;size+=5){r.draw({size});sizes.add(r.canvas.width);}
  assert.equal(sizes.size,2,[...sizes].join());
});
test('while only the first program exists a chosen service keeps its 2D form',()=>{
  const vm=require('node:vm'),queue=[],host={dataset:{}},window={};
  const context=new Proxy({isContextLost:()=>false,getExtension:()=>null,getParameter:()=>'mock',getProgramParameter:()=>true,createProgram:()=>({}),createShader:()=>({})},
    {get:(o,k)=>k in o?o[k]:typeof k==='string'&&/^[A-Z_]+$/.test(k)?1:()=>({})});
  vm.runInNewContext(read('assets/core-gl.js'),{window,document:{createElement:()=>({setAttribute(){},getContext:()=>context,addEventListener(){}})},
    devicePixelRatio:1,setTimeout:f=>queue.push(f),clearTimeout(){},PerformanceObserver:class{observe(){}}});
  const core=window.CoreGL.create({host,before:{parentNode:{insertBefore(){}}},coarse:false,onState(){}});
  for(let i=0;i<8&&host.dataset.glProgram!=='seed';i++)queue.shift()();
  const frame={size:370,time:1,yaw:0,pitch:0,shape:2,prev:0,blend:1,now:0,animating:false};
  assert.equal(core.draw(frame),false);assert.equal(host.dataset.engine,'2d');
  assert.equal(core.draw({...frame,shape:0}),true);assert.equal(host.dataset.engine,'webgl');
});
