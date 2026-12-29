'use strict';
// The top AI Core changes by itself. Times are checked with a clock the test
// turns itself, so 3 s and 6 s are exact.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {AUTO_STEP,AUTO_PICK,autoCore,autoRest}=require('../public/assets/moving-core.js');

function rig(){
  let now=0,id=0;
  const timers=new Map(),seen=[];
  const auto=autoCore({
    set:(f,ms)=>{timers.set(++id,{f,at:now+ms});return id;},
    clear:key=>timers.delete(key),
    change:()=>seen.push([now,auto.shown()])
  });
  function wait(ms){
    const end=now+ms;
    for(;;){
      const due=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];
      if(!due)break;
      timers.delete(due[0]);now=due[1].at;due[1].f();
    }
    now=end;
  }
  return {auto,wait,seen,timers};
}
const watching={ready:true,paused:false,motion:true,still:false,hidden:false,dialog:false,dock:'hero',coreHidden:false,seen:1,dragging:false,held:-1};

test('three seconds a design and six for a picked one',()=>{
  assert.equal(AUTO_STEP,3000);assert.equal(AUTO_PICK,6000);
});

test('every three seconds the next design, through all four and round again',()=>{
  const {auto,wait,seen,timers}=rig();
  assert.equal(auto.shown(),-1);
  auto.run(true);
  wait(2999);assert.deepEqual(seen,[]);
  wait(1);assert.deepEqual(seen,[[3000,0]]);
  wait(12000);
  assert.deepEqual(seen,[[3000,0],[6000,1],[9000,2],[12000,3],[15000,0]]);
  assert.equal(timers.size,1);
});

test('asking again to run does not start the three seconds over',()=>{
  const {auto,wait,seen}=rig();
  auto.run(true);wait(2000);auto.run(true);wait(1000);
  assert.deepEqual(seen,[[3000,0]]);
});

test('a picked design stays six seconds, then the change goes on from there',()=>{
  const {auto,wait,seen}=rig();
  auto.run(true);wait(1000);
  auto.pick(2);assert.equal(auto.shown(),2);
  wait(5999);assert.deepEqual(seen,[]);
  wait(1);assert.deepEqual(seen,[[7000,3]]);
  wait(3000);assert.deepEqual(seen,[[7000,3],[10000,0]]);
});

test('another pick starts the six seconds again',()=>{
  const {auto,wait,seen,timers}=rig();
  auto.run(true);auto.pick(0);wait(5000);auto.pick(3);
  wait(5999);assert.deepEqual(seen,[]);
  wait(1);assert.deepEqual(seen,[[11000,0]]);
  assert.equal(timers.size,1);
});

test('resting keeps no timer, and nothing is made up for afterwards',()=>{
  const {auto,wait,seen,timers}=rig();
  auto.run(true);wait(2900);
  auto.run(false);assert.equal(timers.size,0);
  wait(60000);assert.deepEqual(seen,[]);
  auto.run(true);
  wait(2999);assert.deepEqual(seen,[]);
  wait(1);assert.equal(seen.length,1);assert.equal(seen[0][1],0);
});

test('a pick that leads away gets its six seconds when the visitor is back',()=>{
  const {auto,wait,seen}=rig();
  auto.run(true);auto.pick(1);wait(500);auto.run(false);wait(20000);auto.run(true);
  wait(5999);assert.deepEqual(seen,[]);
  wait(1);assert.deepEqual(seen,[[26500,2]]);
});

test('a pick while resting shows at once and starts no timer',()=>{
  const {auto,timers}=rig();
  auto.pick(3);assert.equal(auto.shown(),3);assert.equal(timers.size,0);
});

test('reset goes back to the resting form; turning starts the wait again',()=>{
  const {auto,wait,seen}=rig();
  auto.run(true);auto.pick(2);auto.reset();
  assert.equal(auto.shown(),-1);
  wait(3000);assert.deepEqual(seen,[[3000,0]]);
  wait(2000);auto.restart();wait(2999);assert.equal(seen.length,1);
  wait(1);assert.deepEqual(seen[1],[8000,1]);
});

test('it runs only while it can be watched',()=>{
  assert.equal(autoRest(watching),'');
  const reasons=[
    [{ready:false},'not-ready'],[{paused:true},'paused'],[{motion:false},'motion'],[{hidden:true},'tab'],
    [{dialog:true},'dialog'],[{dock:'header'},'elsewhere'],[{dock:'services'},'elsewhere'],[{coreHidden:true},'elsewhere'],
    [{seen:.2},'out-of-view'],[{dragging:true},'dragging'],[{held:0},'link'],[{held:3},'link']
  ];
  for(const [change,why] of reasons)assert.equal(autoRest({...watching,...change}),why,JSON.stringify(change));
});

test('with motion reduced it changes only after the visitor pressed play; pause wins',()=>{
  assert.equal(autoRest({...watching,motion:false}),'motion');
  assert.equal(autoRest({...watching,motion:false,still:true}),'');
  assert.equal(autoRest({...watching,motion:false,still:true,paused:true}),'paused');
});

test('the caption has a labelled pause button and announces nothing',()=>{
  const page=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
  const figure=page.slice(page.indexOf('<figure class="core-card"'),page.indexOf('</figure>',page.indexOf('<figure class="core-card"')));
  assert.match(figure,/<button id="core-auto" hidden type="button" aria-label="Pause design changes"/);
  assert.doesNotMatch(figure,/aria-live|role="status"|role="alert"/);
  const css=fs.readFileSync(path.join(__dirname,'../public/assets/moving-core.css'),'utf8');
  assert.match(css,/#core-auto\{[^}]*min-width:44px;min-height:44px/);
});

test('no pause button while the Core is hidden; a named design still says one can tap or click',()=>{
  const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
  const js=read('../public/assets/moving-core.js');
  assert.ok(js.includes("const shown=ready&&!coreHidden?'':'hidden';"));
  assert.ok(js.includes("+' · '+(coarse.matches?'tap':'click')+' to try'"));
  // Held width, so the buttons stay put while the caption changes.
  assert.match(read('../public/assets/moving-core.css'),/#core-hint\{min-width:16em/);
  // The local browser check looks at the wiring too.
  assert.match(read('browser-qa/qa-local.html'),/#core-auto/);
});
