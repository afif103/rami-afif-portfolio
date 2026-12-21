'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {makeGeometry,buildFrame,pick,mul,transform,perspective}=require('../public/assets/portfolio.js');
const geometry=makeGeometry();
test('all geometric meshes have valid vertices and unit normals',()=>{
  assert.equal(Object.keys(geometry).length,12);
  for(const [name,{v,mode}] of Object.entries(geometry)){
    assert.ok(v.length>0&&v.length%6===0,name);
    assert.ok(v.every(Number.isFinite),name);
    const count=v.length/6;
    if(mode==='TRIANGLES')assert.equal(count%3,0,name);
    if(mode==='LINES')assert.equal(count%2,0,name);
    for(let i=3;i<v.length;i+=6)assert.ok(Math.abs(Math.hypot(v[i],v[i+1],v[i+2])-1)<1e-5,name);
  }
});
test('scene contains real 3D depth and all commands reference valid geometry',()=>{
  const frame=buildFrame(0,0,0,-1,1);
  assert.equal(frame.draws.length,28);
  const sphere=geometry.sphere.v;
  assert.ok(sphere.some((x,i)=>i%6===2&&x>.9));
  assert.ok(sphere.some((x,i)=>i%6===2&&x<-.9));
  for(const d of frame.draws){assert.ok(geometry[d.id],d.id);assert.equal(d.m.length,16);assert.ok(d.m.every(Number.isFinite));}
});
test('hover module projects to a distinct, pickable location',()=>{
  for(const time of [0,3,6,12,28]){
    const frame=buildFrame(time,.25,-.12,-1,1);
    assert.equal(frame.labels.length,4);
    for(const p of frame.labels){
      assert.ok(p.x>0&&p.x<1&&p.y>0&&p.y<1);
      assert.equal(pick(frame.labels,p.x,p.y,500,500),p.index);
    }
    assert.equal(pick(frame.labels,.5,.5,500,500),-1);
  }
  assert.equal(pick([],0,0,400,400),-1);
});
test('rotation changes meshes and projected satellite positions; target enlarges module',()=>{
  const a=buildFrame(0,0,0,-1,1), b=buildFrame(5,.33,-.20,1,1);
  assert.notDeepEqual(a.draws[0].m,b.draws[0].m);
  assert.notDeepEqual(a.labels,b.labels);
  const normal=buildFrame(5,.33,-.2,-1,1);
  const t0=normal.draws.find(d=>d.id==='octa'), t1=b.draws.find(d=>d.id==='octa');
  const length=m=>Math.hypot(m[0],m[1],m[2]);
  assert.ok(length(t1.m)>length(t0.m));
  assert.ok(t1.e>t0.e);
});
