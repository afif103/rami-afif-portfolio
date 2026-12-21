const test=require('node:test'),assert=require('node:assert/strict');
const {spring,simulate,runExample,makeDraft,paintCore,paintBackground}=require('../public/assets/moving-core.js');
test('valid and incomplete orders are independent and never return a real notification',()=>{
  assert.equal(simulate('valid').stock,4);assert.equal(simulate('missing').stock,5);
  assert.deepEqual(simulate('missing').states,['done','hold','hold','idle']);assert.equal(simulate('missing').details[3],'Not sent');
  assert.equal(simulate('valid').details[3],'Simulated');assert.equal(simulate('bogus').stock,5);
  assert.equal(simulate('valid').stock,4);assert.equal(simulate('idle').stock,5);
});
test('draft includes selected service and relevant exception only',()=>{
  assert.match(makeDraft(0,'missing'),/missing information/);
  assert.doesNotMatch(makeDraft(1,'missing'),/inventory/);
  assert.match(makeDraft(2,'idle'),/full-stack AI/);assert.match(makeDraft(),/Project goal/);
});
test('critically damped spring approaches target without overshoot across refresh rates and stalls',()=>{
  for(const hz of [30,60,90,120,144]){
    let x=0,v=0;
    for(let i=0;i<Math.ceil(hz*.6);i++){[x,v]=spring(x,v,100,1/hz);assert(x>=0&&x<=100);}
    assert(x>99.5);
  }
  assert.deepEqual(spring(14,100,99,.18),[99,0]);
});
test('Core and background paint finite coordinates at compact and hero sizes',()=>{
  function mock(){let count=0;const finite=(...values)=>{assert(values.every(Number.isFinite));count++;};
    return [new Proxy({createRadialGradient(...args){finite(...args);return{addColorStop(){}};}},{set(o,k,v){o[k]=v;return true;},get(o,k){return o[k]??((...args)=>{if(args.length&&typeof args[0]==='number')finite(...args);});}}),()=>count];}
  for(const size of [72,224,480])for(const t of [0,1,5,120])for(let k=0;k<=4;k++){
    const [c,count]=mock();paintCore(c,size,t,.31,t===120?5:-.28,k,(k+1)%5,t===1?.4:1,size<=170);assert(count()>100);
  }
  const [c,count]=mock();paintBackground(c,390,844,10,{x:.5,y:.2},{x:200,y:330});assert(count()>100);
});

test('all interactive demos show the expected result and reset independently',()=>{
  const expected=[[4,5,5],[1,0,0],[0,1,1],[1,1,0]];
  expected.forEach((row,i)=>assert.deepEqual(['valid','missing','idle'].map(x=>runExample(i,x).stock),row));
  assert.match(runExample(1,'valid').message,/14 days/);
  assert.equal(runExample(1,'missing').details[3],'Withheld');
  assert.equal(runExample(2,'missing').details[2],'Skipped');
  assert.equal(runExample(3,'missing').before,2);
  assert.equal(runExample(3,'valid').before,1);
});
