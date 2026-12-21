const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {makeScene,project,buildFrame,drawFrame}=require('../public/assets/background.js');

test('projection gives closer geometry greater apparent size',()=>{
  const near=project([1,1,1],1440,900,0,0),far=project([1,1,-1],1440,900,0,0);
  assert(near.scale>far.scale);
  assert(near.x-720>far.x-720);
});
test('all frames have finite geometry, depth and repeatable world data on mobile and desktop',()=>{
  assert.deepEqual(makeScene(),makeScene());
  for(const [w,h] of [[320,844],[390,844],[1440,900],[2560,1440]]){
    for(const pointer of [-1,0,1]){
      const frame=buildFrame(makeScene(),w,h,8,pointer,-pointer,1500);
      assert.equal(frame.lattices.length,2);
      for(const l of frame.lattices)assert.equal(l.points.length,l.rows*l.cols);
      const points=[...frame.lattices.flatMap(l=>l.points),...frame.particles,...frame.fragments.flatMap(f=>f.vertices)];
      for(const p of points)assert([p.x,p.y,p.z,p.scale].every(Number.isFinite)&&p.scale>0);
      assert(new Set(points.map(p=>p.z)).size>50);
    }
  }
});
test('pointer, scroll and elapsed time independently change the projected geometry',()=>{
  const scene=makeScene(),f=buildFrame(scene,1440,900,0,0,0,0);
  assert.notDeepEqual(f.lattices,buildFrame(scene,1440,900,0,1,-1,0).lattices);
  assert.notDeepEqual(f.lattices,buildFrame(scene,1440,900,0,0,0,800).lattices);
  assert.notDeepEqual(f.lattices,buildFrame(scene,1440,900,2,0,0,0).lattices);
});
const source=fs.readFileSync(require.resolve('../public/assets/background.js'),'utf8');
function target(props={}){
  const handlers=new Map();
  return {...props,addEventListener:(name,fn)=>handlers.set(name,fn),dispatch:(name,event={})=>handlers.get(name)?.(event)};
}
function runtime({reduced=false,available=true}={}){
  let draws=0,next=0,coordinates=[],latest=[],errors=false;
  const render={setTransform(){},clearRect(){draws++;latest=[];coordinates=latest;if(errors)throw Error('simulated drawing error');},beginPath(){},moveTo(x,y){latest.push(x,y);},lineTo(){},stroke(){},closePath(){},fill(){},arc(){},createRadialGradient(){return {addColorStop(){}};}};
  const queue=new Map();
  const canvas=target({hidden:true,clientWidth:1440,clientHeight:900,getContext:()=>available?render:null});
  const button=target({hidden:true,textContent:'',attrs:{},setAttribute(name,value){this.attrs[name]=value;}});
  const doc=target({hidden:false,documentElement:target(),querySelector:id=>id==='#depth-canvas'?canvas:button});
  const win=target({scrollY:0,devicePixelRatio:2});
  const media=target({matches:reduced});
  vm.runInNewContext(source,{document:doc,window:win,matchMedia:()=>media,requestAnimationFrame:fn=>{queue.set(++next,fn);return next;},cancelAnimationFrame:id=>queue.delete(id)});
  return {canvas,button,doc,win,media,queue,draws:()=>draws,coordinates:()=>coordinates,
    tick(now){const frames=[...queue.values()];queue.clear();for(const fn of frames)fn(now);},
    fail(){errors=true;}};
}
test('runtime reacts to pointer, caps drawing rate, and pauses without capturing events',()=>{
  const r=runtime();assert(!r.canvas.hidden&&!r.button.hidden);
  assert.equal(r.button.attrs['aria-pressed'],'true');
  assert(r.canvas.width*r.canvas.height<2005000);
  r.tick(50);const old=r.coordinates(),draws=r.draws();
  r.tick(65);assert.equal(r.draws(),draws);
  r.win.dispatch('pointermove',{clientX:1250,clientY:100,pointerType:'mouse'});
  r.tick(100);assert.notDeepEqual(r.coordinates(),old);
  r.button.dispatch('click');assert.equal(r.button.attrs['aria-pressed'],'false');assert.equal(r.queue.size,0);
  const paused=r.draws();r.tick(150);assert.equal(r.draws(),paused);
  r.button.dispatch('click');assert.equal(r.queue.size,1);
  r.doc.hidden=true;r.doc.dispatch('visibilitychange');assert.equal(r.queue.size,0);
  r.doc.hidden=false;r.doc.dispatch('visibilitychange');assert.equal(r.queue.size,1);
});
test('reduced motion is static by default and preference changes stop motion',()=>{
  const r=runtime({reduced:true});
  assert.equal(r.button.attrs['aria-pressed'],'false');assert.equal(r.queue.size,0);assert(r.draws()>0);
  r.button.dispatch('click');assert.equal(r.queue.size,1);
  r.media.dispatch('change',{matches:true});assert.equal(r.queue.size,0);
});
test('unavailable canvas or rendering error falls back without affecting foreground',()=>{
  let r=runtime({available:false});assert(r.canvas.hidden&&r.button.hidden);assert.equal(r.queue.size,0);
  r=runtime();r.fail();r.tick(50);assert(r.canvas.hidden&&r.button.hidden);assert.equal(r.queue.size,0);
});
