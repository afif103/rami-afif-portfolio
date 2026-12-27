'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const {fitDock,handsLive,slotSeen,pictureDock,mayTravel,HANDS_FORM}=require('../public/assets/moving-core.js');
const root=path.join(__dirname,'..','public');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const bytes=name=>fs.readFileSync(path.join(root,name));
// Width and height of a lossy WebP, and whether it carries metadata chunks.
function webp(buffer){
  assert.equal(buffer.toString('ascii',0,4),'RIFF');assert.equal(buffer.toString('ascii',12,16),'VP8 ');
  assert.equal(buffer.readUInt32LE(4)+8,buffer.length);assert.equal(buffer.readUInt32LE(16)+20+(buffer.readUInt32LE(16)&1),buffer.length,'a single chunk: no EXIF or XMP');
  return [buffer.readUInt16LE(26)&0x3fff,buffer.readUInt16LE(28)&0x3fff];
}

test('the live Core replaces the still one only while it is really between the hands',()=>{
  const here={dock:'hands',ready:true,drawn:true,hidden:false,dragging:false,arrival:1};
  assert.equal(handsLive(here),true);
  for(const change of [{dock:'header'},{dock:'rail'},{ready:false},{drawn:false},{hidden:true},{dragging:true},{arrival:0},{arrival:.1}])
    assert.equal(handsLive({...here,...change}),false,JSON.stringify(change));
});
test('no path is ever drawn to or from the picture, or while he is on screen',()=>{
  for(const other of ['header','rail','demo','services','contact','hero']){
    for(const pair of [['hands',other],[other,'hands'],['rest',other],[other,'rest']])assert.equal(mayTravel(...pair,false),false,pair.join('>'));
    assert.equal(mayTravel(other,'header',true),false,other);
  }
  assert.equal(mayTravel('services','header',false),true);
  const controller=read('assets/moving-core.js');
  assert.match(controller,/if\(!mayTravel\(prior,id,portraitSeen\(\)\)\)\{snap\(next\);return;\}/);
  assert.match(controller,/if\(transit&&portraitSeen\(\)\)snap\(target\);/);
  assert.doesNotMatch(controller,/'flight'/);
  assert.match(controller,/slot\.appendChild\(gl\)/,'the held canvas scrolls with the picture');
});
test('one Core: while the still one shows, the floating one rests until the hands take over',()=>{
  const slot={height:100,top:700,bottom:800};
  assert.equal(slotSeen(slot,90,700),0);assert.equal(slotSeen(slot,90,750),.5);assert.equal(slotSeen(slot,90,900),1);
  assert.equal(slotSeen({height:100,top:20,bottom:120},90,800),.3);
  const s={ready:true,held:false,moving:true};
  assert.equal(pictureDock(0,s),null);
  assert.equal(pictureDock(.3,s),'rest');
  assert.equal(pictureDock(.6,s),'hands');
  assert.equal(pictureDock(.05,{...s,held:true}),'hands','held until it has left the screen');
  assert.equal(pictureDock(.05,{...s,moving:false}),'hands','paused: no empty moment');
  assert.equal(pictureDock(1,{...s,ready:false}),'rest','no WebGL: the still Core only');
  assert.match(read('assets/future.css'),/\.moving-core\[data-dock=rest\]\{visibility:hidden\}/);
});
test('the portrait is a still picture without scripts, in three sizes beside matching empty hands',()=>{
  const html=read('index.html'),img=html.match(/<img[^>]*alt="Semi-realistic portrait of Rami Afif"[^>]*>/)[0];
  assert.match(img,/src="\/assets\/about-800\.webp"/);assert.doesNotMatch(img,/about-open/);
  assert.doesNotMatch(html,/about-open|hands-empty/);
  const controller=read('assets/moving-core.js');
  for(const width of [480,800,1120]){
    assert.ok(img.includes('/assets/about-'+width+'.webp '+width+'w'));
    assert.ok(controller.includes('"/assets/about-open-'+width+'.webp"'));
    for(const name of ['about','about-open']){
      const data=bytes('assets/'+name+'-'+width+'.webp');
      assert.deepEqual(webp(data),[width,width*5/4]);assert.ok(data.length<90000,name+width+' '+data.length);
    }
    assert.notDeepEqual(bytes('assets/about-'+width+'.webp'),bytes('assets/about-open-'+width+'.webp'));
  }
  assert.match(html,/og:image" content="https:\/\/ramiafif\.com\/assets\/portrait\.webp"/);
});
test('the site names one address: canonical, og:url, article data, sitemap and robots agree',()=>{
  const all=fs.readdirSync(root,{recursive:true,withFileTypes:true}).filter(entry=>entry.isFile()).map(entry=>path.join(entry.parentPath,entry.name));
  for(const file of all){
    let content=fs.readFileSync(file,'latin1');
    if(file.endsWith('.pdf'))content+=[...pdfObjects(content).values()].map(object=>object.stream).join('\n');   // compressed parts too
    assert.doesNotMatch(content,/rami-afif-portfolio|vercel\\*\.app|workers\\*\.dev/i,path.relative(root,file));
  }
  const site='https://ramiafif.com',pages={'index.html':site+'/','ai-development-workflow.html':site+'/ai-development-workflow'};
  for(const [name,address] of Object.entries(pages)){
    const html=read(name);
    assert.deepEqual([...html.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map(m=>m[1]),[address],name);
    assert.deepEqual([...html.matchAll(/property="og:url" content="([^"]*)"/g)].map(m=>m[1]),[address],name);
    for(const [,image] of html.matchAll(/(?:og|twitter):image" content="([^"]*)"/g)){
      assert.ok(image.startsWith(site+'/'),image);assert.ok(fs.existsSync(path.join(root,image.slice(site.length))),image);
    }
  }
  const data=JSON.parse(read('ai-development-workflow.html').match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(data.url,pages['ai-development-workflow.html']);assert.equal(data.mainEntityOfPage,data.url);
  assert.equal(data.author.url,site);assert.ok(data.image.startsWith(site+'/'),data.image);
  assert.deepEqual([...read('sitemap.xml').matchAll(/<loc>([^<]*)<\/loc>/g)].map(m=>m[1]),Object.values(pages));
  assert.match(read('robots.txt'),/^Sitemap: https:\/\/ramiafif\.com\/sitemap\.xml\r?$/m);
});
// The objects of a PDF file: number -> dictionary text and, where there is one, the inflated stream.
function pdfObjects(latin1){
  const objects=new Map();
  for(const [,number,body] of latin1.matchAll(/^(\d+) 0 obj\r?\n([\s\S]*?)\r?\nendobj/gm)){
    const start=body.match(/stream\r?\n/);let stream='';
    if(start){
      const raw=Buffer.from(body.slice(start.index+start[0].length,body.lastIndexOf('endstream')),'latin1');
      stream=(/\/FlateDecode/.test(body.slice(0,start.index))?zlib.inflateSync(raw):raw).toString('latin1');
    }
    objects.set(Number(number),{dict:start?body.slice(0,start.index):body,stream});
  }
  return objects;
}
test('the résumé names and opens the site address, and the link lies on that text',()=>{
  const objects=pdfObjects(bytes('resume.pdf').toString('latin1')),all=[...objects.values()];
  const pages=all.filter(object=>/\/Type\/Page\b/.test(object.dict));assert.equal(pages.length,1);
  const fonts={};
  for(const object of all)for(const [,name,number] of object.dict.matchAll(/\/(F\d+) (\d+) 0 R/g)){
    const font=objects.get(Number(number)).dict,letters=new Map();
    const map=objects.get(Number(font.match(/\/ToUnicode (\d+) 0 R/)[1])).stream;
    for(const [,block] of map.matchAll(/beginbfchar([\s\S]*?)endbfchar/g))for(const [,code,hex] of block.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g))
      letters.set(parseInt(code,16),Buffer.from(hex,'hex').swap16().toString('utf16le'));
    fonts[name]={letters,first:Number(font.match(/\/FirstChar (\d+)/)[1]),widths:font.match(/\/Widths\s*\[([^\]]*)\]/)[1].trim().split(/\s+/).map(Number)};
  }
  const content=objects.get(Number(pages[0].dict.match(/\/Contents (\d+) 0 R/)[1])).stream;
  const runs=[...content.matchAll(/([\d.]+) ([\d.]+) Td \/(F\d+) ([\d.]+) Tf(\[[^\]]*\]\s*TJ|<[0-9A-Fa-f]+>\s*Tj)/g)].map(([,x,y,name,size,show])=>{
    const {letters,first,widths}=fonts[name];let text='',width=0;
    for(const [,hex,adjust] of show.matchAll(/<([0-9A-Fa-f]+)>|(-?\d+(?:\.\d+)?)/g)){
      if(hex)for(const code of Buffer.from(hex,'hex')){text+=letters.get(code);width+=widths[code-first];}
      else width-=Number(adjust);
    }
    return {x:Number(x),y:Number(y),end:Number(x)+width*Number(size)/1000,text};
  });
  const page=runs.map(run=>run.text).join('');
  assert.ok(page.includes('RAMI AFIF'),'the text was decoded');assert.doesNotMatch(page,/rami-afif-portfolio|vercel\.app|workers\.dev/i);
  const shown=runs.filter(run=>run.text==='ramiafif.com');assert.equal(shown.length,1);
  const links=all.filter(object=>/\/Subtype\/Link\b/.test(object.dict)).map(object=>({
    uri:object.dict.match(/\/URI\(([^)]*)\)/)[1],rect:object.dict.match(/\/Rect\s*\[([^\]]*)\]/)[1].trim().split(/\s+/).map(Number)}));
  assert.equal(links.length,5);
  const own=links.filter(link=>!/^(mailto:|https:\/\/(linkedin|github)\.com\/)/.test(link.uri));
  assert.deepEqual(own.map(link=>link.uri),['https://ramiafif.com/']);
  const [x0,y0,x1,y1]=own[0].rect,[run]=shown;
  assert.ok(Math.abs(x0-run.x)<.2&&Math.abs(x1-run.end)<.2,'link '+x0+'..'+x1+', text '+run.x+'..'+run.end);
  assert.ok(y0<run.y&&run.y<y1);
});
test('the hands slot reuses the one Core: no new context, canvas or form',()=>{
  const controller=read('assets/moving-core.js');
  assert.match(controller,/setAttribute\('data-core-dock','hands'\)/);
  assert.equal(HANDS_FORM,0);
  assert.equal(controller.match(/getContext/g).length,2);
  assert.doesNotMatch(read('assets/fx.js'),/getContext|createElement\('canvas'\)/);
});
test('without a WebGL Core the slot stays closed and the still picture stays',()=>{
  assert.match(read('assets/moving-core.js'),/handsReady=\(\)=>[^;]*glProgram&&!host\.dataset\.glReason&&host\.dataset\.render!=='static'/);
});
test('blueprint lines are wordless decoration that waits when motion is off',()=>{
  const fx=read('assets/fx.js'),css=read('assets/future.css');
  assert.match(fx,/<svg class="hands-lines"[^>]*aria-hidden="true"/);
  assert.doesNotMatch(fx,/<text/);
  assert.match(css,/\.hands-lines\{[^}]*pointer-events:none/);
  assert.match(css,/html\[data-motion=on\] \.about-portrait\[data-seen=false\] \.draw\{stroke-dashoffset:1\}/);
  assert.doesNotMatch(css,/\.about-portrait-image::after\{content/);
});
test('the contact slot keeps its size, shrinks to fit or gives up its room',()=>{
  assert.equal(fitDock(200,120,90),200);
  assert.equal(fitDock(200,34,90),144);
  assert.equal(fitDock(150,23,108),0);
  assert.equal(fitDock(150,-146,90),0);
  assert.equal(fitDock(150,24,90),84);
});
test('the landing ring is drawn only with the Core inside it',()=>{
  assert.match(read('assets/future.css'),/\.contact-dock:not\(\[data-docked\]\)::before,\.contact-dock:not\(\[data-docked\]\)::after\{opacity:0!important\}/);
  assert.match(read('assets/moving-core.js'),/toggleAttribute\('data-docked'\)/);
});

const {HANDS_HOLD,handsForm,handsClock,handsLook}=require('../public/assets/moving-core.js');
const holding={dock:'hands',live:true,animating:true,dragging:false,hovered:-1,full:true};
test('held Core: main, automation, RAG, full-stack, API and main again, five seconds each',()=>{
  assert.equal(HANDS_HOLD,5);assert.equal(handsForm(0),HANDS_FORM);
  assert.deepEqual([0,4.99,5,10,15,20,24.99,25,30].map(handsForm),[0,0,1,2,3,4,4,0,1]);
});
test('once he has held it the hands take over as they come into view, never back to the still one',()=>{
  const s={ready:true,held:false,moving:true,near:true};
  for(const seen of [0,.02,.3,.54,1])assert.equal(pictureDock(seen,s),'hands',String(seen));
  assert.equal(pictureDock(0,{...s,near:false}),null,'far away the floating Core is free');
  assert.equal(pictureDock(.3,{...s,ready:false}),'rest','no WebGL or Core hidden: still picture');
  assert.equal(pictureDock(0,{...s,ready:false}),null);
  const js=read('assets/moving-core.js');
  assert.match(js,/near=!!gr&&handsBegun&&motion&&/,'not before the first hold, nor paused');
  assert.match(js,/if\(assembleDue&&motion&&handsShare>=\.55\)/,'assembly waits until the hands can be seen');
});
test('a design is used up only after it was half on screen for about 300 ms',()=>{
  const {handsShownFor,HANDS_SHOWN}=require('../public/assets/moving-core.js');
  const on={live:true,animating:true,share:.5};
  let shown=0;for(let i=0;i<5;i++)shown=handsShownFor(shown,.05,on);
  assert.ok(shown<HANDS_SHOWN);assert.ok(handsShownFor(shown,.07,on)>=HANDS_SHOWN);
  for(const stop of [{live:false},{animating:false},{share:.49}])assert.equal(handsShownFor(.1,.05,{...on,...stop}),.1,JSON.stringify(stop));
  assert.equal(handsShownFor(0,60,on),.07);
});
test('the cycle holds, resumes without skipping and waits while away from the hands',()=>{
  assert.equal(handsClock(7,.016,holding),7.016);
  for(const stop of [{live:false},{animating:false},{dragging:true},{hovered:1},{full:false}])
    assert.equal(handsClock(7,.016,{...holding,...stop}),7,JSON.stringify(stop));
  assert.equal(handsClock(7,60,holding),7.07,'a long gap does not race through forms');
  assert.equal(handsClock(7,-1,holding),7);
  for(const dock of ['header','rail','rest','hero','services','demo','contact',''])assert.equal(handsClock(12,.016,{...holding,dock}),12,dock);
});
test('reduced motion rests on the main Core and the cycle never chooses a service',()=>{
  const controller=read('assets/moving-core.js');
  assert.match(controller,/if\(e\.matches\)handsTime=handsTurned=0;setMotion\(!e\.matches\)/);
  assert.equal(handsForm(handsClock(0,.05,{...holding,animating:false})),HANDS_FORM);
  const cycle=controller.slice(controller.indexOf('const HANDS_FORM=0'),controller.indexOf('const {paintCore'))+
    controller.slice(controller.indexOf('function dressHands'),controller.indexOf('const portraitSeen'));
  assert.doesNotMatch(cycle,/select\(|selected|current|setExample|aria-|textContent|dataset/);
  assert.match(controller,/let next=hovered>=0\?hovered\+1:dockId==='hands'\?handsForm\(handsTime\):dockId==='hero'\?0:dockId==='demo'\?current\+1:selected\+1;/);
});
test('the light eases from one form accent to the next in step with the morph',()=>{
  const {accents}=require('../public/assets/core-gl.js');
  assert.equal(handsLook(0,0,1).inner,'rgba(79,216,192,.18)');
  for(const form of [1,2,3,4])assert.equal(handsLook(0,form,1).inner,'rgba('+accents[form].map(v=>Math.round(v*255)).join(',')+',.18)');
  assert.equal(handsLook(2,4,0).inner,handsLook(1,2,1).inner);
  assert.equal(handsLook(2,4,.5).inner,'rgba(171,179,174,.18)');
  assert.match(read('assets/future.css'),/\.hands-dock \.core-gl\{[^}]*scale:var\(--fit,1\);translate:0 var\(--lift,0%\)\}/);
});

test('arrival assembles directly as its design, never a morph from another dock',()=>{
  const {arrives}=require('../public/assets/moving-core.js');
  assert.equal(arrives('rest','hands'),true);assert.equal(arrives('demo','hands'),true);
  assert.equal(arrives('hands','hands'),false);assert.equal(arrives('hands','rest'),false);
  assert.match(read('assets/moving-core.js'),/arrives\(drawnDock,dockId\)&&hovered<0\)previousShape=shape;/);
});
test('the wider forms are drawn smaller between the hands',()=>{
  assert.equal(handsLook(0,2,1).scale,.88);assert.equal(handsLook(0,4,1).scale,.84);assert.equal(handsLook(2,0,1).scale,1);
});
test('a focused resting Core shows its ring only; resizing fits at most once a frame',()=>{
  const css=read('assets/future.css'),js=read('assets/moving-core.js');
  assert.match(css,/\.moving-core\[data-dock=rest\] \.core-orb:focus-visible\{visibility:visible;/);
  assert.match(css,/\.moving-core\[data-dock=rest\] \.core-orb>\*\{visibility:hidden\}/);
  assert.match(js,/if\(picture&&!coreHidden\)return \[picture,gr\];/);
  assert.match(js,/'resize',\(\)=>\{cancelDrag\(\);queueFit\(\);invalidate\(\);\}/);
});

// One visit: the states of the page, fed through the same two steps the page uses.
function hands(){
  const {handsTurn}=require('../public/assets/moving-core.js');
  const h={turn:0,clock:0,prior:''};
  h.at=(dock,{seen=true,motion=true,wait=0}={})=>{
    [h.turn,h.clock]=handsTurn(h.turn,h.clock,h.prior,{dock,seen,motion});h.prior=dock;
    for(let i=0;i<wait*20;i++)h.clock=handsClock(h.clock,.05,{...holding,dock,animating:motion});
    return handsForm(h.clock);
  };
  h.away=o=>h.at('header',{seen:false,...o});
  h.reset=()=>{h.turn=h.clock=0;};
  return h;
}
test('each full leave is one step: first visit main, none skipped, main again after API',()=>{
  const h=hands();h.away();assert.equal(h.turn,0,'a page load away from the picture owes nothing');
  assert.equal(h.at('hands'),0);
  for(const next of [1,2,3,4,0,1]){h.away();h.away({wait:60});assert.equal(h.at('hands'),next);assert.equal(h.at('hands'),next);}
});
test('a partial leave resumes the same design with its remaining time',()=>{
  const h=hands();h.at('hands',{wait:3});
  for(let i=0;i<6;i++){h.at('rest');assert.equal(h.at('hands'),0);}
  h.at('header');assert.equal(h.turn,1,'the Core has gone but the picture still shows');
  assert.ok(Math.abs(h.clock-3)<.1);assert.equal(h.at('hands',{wait:1.8}),0);assert.equal(h.at('hands',{wait:.4}),1);
});
test('paused and reduced motion keep the design; reset and a refresh start at main',()=>{
  const h=hands();h.at('hands',{wait:6});
  h.away({motion:false});assert.equal(h.at('hands',{motion:false}),1,'left and returned paused');
  h.away();assert.equal(h.at('hands',{motion:false}),1,'left playing, returned paused');
  assert.equal(h.at('hands'),1);h.away();assert.equal(h.at('hands'),2);
  h.reset();assert.equal(h.at('hands'),0,'reset while he holds it');h.away();assert.equal(h.at('hands'),0,'the scroll the reset makes owes nothing');h.away();assert.equal(h.at('hands'),1);
  h.reset();h.away();assert.equal(h.at('hands'),0,'reset while away');
  assert.equal(hands().at('hands'),0);
  const js=read('assets/moving-core.js');
  assert.match(js,/forceDock=null;time=0;handsTime=handsTurned=0;/);
  assert.doesNotMatch(js,/localStorage|sessionStorage\.setItem\('hands/);
});

// showHands itself, run against a stand-in page.
function held(){
  const js=read('assets/moving-core.js');
  const body=js.slice(js.indexOf('function showHands('),js.indexOf('// Whether any of the picture itself'));
  const el=()=>{const a=new Set();return {a,style:{},setAttribute:n=>a.add(n),removeAttribute:n=>a.delete(n),toggleAttribute:(n,on)=>on?a.add(n):a.delete(n),appendChild(){},insertBefore(){},querySelector:()=>({style:{}})};};
  const page={slot:el(),host:el(),portrait:el(),orb:el()};
  const run=new Function('slot','host','portrait','orb',`let on=false,dockId='',motion=true,handsOn=false,glDock='',handsBegun=false,assembleDue=false,assemblyUsed=false,handsShare=1,coreDrawn=true,coreHidden=false,drag=null,transit=null,canvas=null;
    const handsLive=()=>on,handsReady=()=>true,renderCore=()=>{};${body}
    return {show(v,m=true){on=v;motion=m;dockId=v?'hands':'header';showHands(0);},reset(){handsBegun=assemblyUsed=false;}};`)(page.slot,page.host,page.portrait,page.orb);
  return {...run,playing:()=>page.slot.a.has('data-assemble')};
}
test('the assembly plays on the first hold only; returns show the Core at once; Reset Core allows it again',()=>{
  const h=held();h.show(true);assert.equal(h.playing(),true);
  for(let i=0;i<3;i++){h.show(false);h.show(true);assert.equal(h.playing(),false,'return '+i);}
  h.show(false);h.reset();h.show(true);assert.equal(h.playing(),true);
  const paused=held();paused.show(true,false);paused.show(false);paused.show(true);assert.equal(paused.playing(),false);
  assert.match(read('assets/moving-core.js'),/time=0;handsTime=handsTurned=0;handsBegun=assemblyUsed=false;/);
});
test('the assembly is cleared when it ends or motion pauses, so resuming cannot replay it',()=>{
  const js=read('assets/moving-core.js');
  assert.match(js,/slot\.addEventListener\('animationend',e=>\{if\(e\.animationName==='assemble-ring'\)slot\.removeAttribute\('data-assemble'\);\}\);/);
  assert.match(js,/function setMotion\(on\)\{motion=on;scrollUntil=0;if\(!on\)slot\?\.removeAttribute\('data-assemble'\);/);
  const css=read('assets/future.css'),time=name=>+css.match(new RegExp('animation:'+name+' (\\.\\d+)s'))[1];
  assert.ok(time('assemble-ring')>=time('assemble'),'the ring is the last to end');
});
