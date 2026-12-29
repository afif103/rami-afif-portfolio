'use strict';
// "Try my projects": what a visitor can open, and what the guide says about it.
// All of it is in the page itself, without scripts.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..','public');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const {answers}=require('../public/assets/guide-answers.js');
const html=read('index.html');
const section=()=>html.match(/<section class="section shell try" id="try"[\s\S]*?<\/section>/)?.[0]??'';
const cards=()=>section().match(/<article class="try-card">[\s\S]*?<\/article>/g)??[];
// Every file a visitor can receive that is made of words.
const served=(dir='')=>fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e=>{
  const at=dir?dir+'/'+e.name:e.name;
  return e.isDirectory()?served(at):/\.(html|js|css|json|txt|xml|svg)$|^_/.test(e.name)?[at]:[];
});

// Width and height from a lossy, lossless or extended WebP header.
function size(file){
  const b=fs.readFileSync(path.join(root,file));
  assert.equal(b.toString('latin1',0,4)+b.toString('latin1',8,12),'RIFFWEBP',file);
  const kind=b.toString('latin1',12,16);
  if(kind==='VP8 ')return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];
  if(kind==='VP8L'){const v=b.readUInt32LE(21);return [(v&0x3fff)+1,((v>>>14)&0x3fff)+1];}
  return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];
}

test('the section sits between the first screen and Services, and needs no script',()=>{
  const at=id=>html.indexOf('id="'+id+'"');
  assert.ok(at('try')>at('top')&&at('try')<at('services'));
  assert.doesNotMatch(section().split('>')[0],/hidden/);
  assert.doesNotMatch(section(),/<script| hidden[ >=]| style=| on\w+=/);
  assert.match(section(),/<h2 id="try-title">Try my projects\.<\/h2>/);
  // "sign-up" is kept from breaking at its hyphen.
  assert.ok(section().includes('<p>Free tools that run in your browser. <span class="try-whole">No sign-up.</span></p>'));
  assert.match(read('assets/try.css'),/\.try-whole\{white-space:nowrap\}/);
  assert.doesNotMatch(section(),/<form|<input/);
  assert.equal(cards().length,2);
});

test('both cards open their project in a new tab with noopener, by the same button, and keep their honest line',()=>{
  const want=[['Robot Builder','https://robot.ramiafif.com','Rough guide only, not a quote.'],
    ['Robot Farm','https://farm.ramiafif.com','Learning tool, not farming advice.']];
  want.forEach(([name,address,line],i)=>{
    const card=cards()[i]??'';
    assert.ok(card.includes('<h3>'+name+'</h3>'),name);
    assert.deepEqual(card.match(/<a\b[^>]*>/g),['<a class="button primary" href="'+address+'" target="_blank" rel="noopener" aria-label="Try it: '+name+', opens in a new tab">'],name);
    assert.ok(card.includes('>Try it <span aria-hidden="true">↗</span></a><small>'+line+'</small>'),name);
  });
});

// The smaller projects: a quiet row of links under the two cards, no card of their own.
const LINKS=[
  ['Invoice X-Ray','https://invoice.ramiafif.com','find what does not add up'],
  ['Drone Site Inspector','https://drone.ramiafif.com','decide what the drone found'],
  ['AI Memory Core','https://memory.ramiafif.com','test an AI before you use it'],
  ['Robot Mail Factory','https://mail.ramiafif.com','see robots sort a shop message']];

// A closed list, so that nothing else can slip in.
function onlyTheNamed(part){
  assert.equal(part.match(/<article\b/g)?.length,2);
  assert.deepEqual(part.match(/<h3\b[^>]*>[^<]*<\/h3>/g),['<h3>Robot Builder</h3>','<h3>Robot Farm</h3>']);
  assert.deepEqual([...part.matchAll(/\bhref="([^"]*)"/g)].map(m=>m[1]),['https://robot.ramiafif.com','https://farm.ramiafif.com',...LINKS.map(l=>l[1])]);
  assert.equal(part.match(/<a\b/g).length,2+LINKS.length);
  assert.equal(part.match(/<li\b/g)?.length,LINKS.length);
}
test('the section shows exactly two cards and exactly the named links',()=>{
  onlyTheNamed(section());
  for(const extra of ['<a href="https://example.test/">More</a>','<a>More</a>','<li>Another</li>','<article class="try-card"><h3>Another</h3></article>'])
    assert.throws(()=>onlyTheNamed(section().replace('</section>',extra+'</section>')),extra);
});

test('each small link opens in a new tab with noopener, says so, and has a few plain words',()=>{
  const at=section().indexOf('<div class="try-links">');
  assert.ok(at>section().lastIndexOf('</article>'),'under the cards');
  const row=section().slice(at);
  assert.ok(row.includes('>More to try:</p>'));
  assert.doesNotMatch(row,/<img|<article|<h3|coming/i);
  assert.deepEqual(row.match(/<a\b[^>]*>/g),LINKS.map(([name,address,words])=>'<a class="try-link" href="'+address+'" target="_blank" rel="noopener" aria-label="'+name+': '+words+', opens in a new tab">'));
  for(const [name,,words] of LINKS){
    assert.ok(row.includes('<b>'+name+' <span aria-hidden="true">↗</span></b><span>'+words+'</span></a>'),name);
    assert.ok(words.split(' ').length>=4&&words.split(' ').length<=8,words);
  }
  // Without bullets some screen readers drop the list unless it says it is one.
  assert.ok(row.includes('<ul role="list" aria-labelledby="try-links-title">'));
  const css=read('assets/try.css');
  assert.match(css,/\.try-link\{[^}]*min-height:44px/);
  assert.match(css,/\.try-link b\{[^}]*text-decoration:underline/);
  // Four links stand in one row, or two by two on narrower screens: never three and one.
  assert.match(css,/\.try-links ul\{[^}]*grid-template-columns:repeat\(4,auto\)/);
  assert.match(css,/@media\(max-width:1100px\)\{\.try-links ul\{grid-template-columns:repeat\(2,auto\)\}\}/);
});

test('nothing on the site says a project is still to come, and no other project address is served',()=>{
  const files=served();
  assert.ok(files.includes('index.html')&&files.includes('assets/guide-answers.js'));
  for(const file of files){
    const text=read(file);
    assert.doesNotMatch(text,/coming soon|is coming|try-soon|try-more/i,file);
    for(const [,name] of text.matchAll(/\b([a-z0-9-]+)\.ramiafif\.com/gi))assert.ok(['robot','farm','invoice','drone','memory','mail'].includes(name),file+' '+name);
  }
});

test('both pictures exist, at the size the page states, with words for those who cannot see them',()=>{
  const images=section().match(/<img\b[^>]*>/g)??[];
  assert.equal(images.length,2);
  for(const image of images){
    const get=name=>image.match(new RegExp(' '+name+'="([^"]*)"'))?.[1];
    const src=get('src');
    assert.match(src,/^\/assets\/try\/[a-z-]+\.webp$/);
    assert.deepEqual(size(src),[Number(get('width')),Number(get('height'))],src);
    assert.ok(fs.statSync(path.join(root,src)).size<150*1024,src);
    assert.ok(get('alt')?.length>20,src);
  }
});

test('the menu leads to it, and each project address appears once',()=>{
  assert.match(html,/<nav aria-label="Main navigation">\s*<a href="#try">Try<\/a><a href="#services">/);
  assert.match(html,/<link rel="stylesheet" href="\/assets\/try\.css">/);
  assert.doesNotMatch(read('assets/try.css'),/url\(|@import|https?:/);
  for(const host of ['robot','farm','invoice','drone','memory','mail'])assert.equal(html.split(host+'.ramiafif.com').length,2,host);
});

test('the guide says what can be tried',()=>{
  assert.equal(answers.live.text,'Robot Builder and Robot Farm are online now and free to try. You’ll find them under Try my projects, with links to more projects below them. Those two are rough guides, not a quote or farming advice. The storefront and productivity engine aren’t live now, but you can view their source code on GitHub.');
  // Whatever the number of small projects, this answer stays true.
  assert.doesNotMatch(answers.live.text,/Invoice|Drone|Memory|Mail|\d|three|four|five/i);
  assert.deepEqual(answers.live.next,['invoice','drone','memory']);
  assert.ok(answers.built.text.endsWith(' You can try Robot Builder and Robot Farm free, under Try my projects.'));
});

test('a visitor who asks to try a project, or types its name, is offered the live answer first',()=>{
  const {match}=require('../public/assets/guide-answers.js');
  for(const words of ['can I try a project','can i try your projects','robot builder','Robot Farm','is robot builder online','where is the robot builder','is robot farm online']){
    const found=match(words);
    assert.equal(found.type,'suggest',words);assert.equal(found.ids[0],'live',words+' '+found.ids);
  }
  assert.deepEqual(match('are you a robot'),{type:'alias',id:'real'});
  assert.equal(match('can i try a demo').type,'alias');
});

const match=words=>require('../public/assets/guide-answers.js').match(words);
const firstIs=(id,words)=>{const found=match(words);assert.equal(found.type,'suggest',words+' '+JSON.stringify(found));assert.equal(found.ids[0],id,words+' '+found.ids);return found.ids;};

test('typing the section title, or "my" projects, offers the live answer first',()=>{
  for(const words of ['Try my projects','Try my projects.','can i try my projects'])firstIs('live',words);
  // One project that is "mine" is the visitor's own.
  firstIs('start','can you try my project');
});

test('"can I try it" offers the live answer first, and the examples answer leads on to it',()=>{
  for(const words of ['can I try it','Can I try it?','hi can i try it please','can i try them','where can i try it'])
    assert.ok(firstIs('live',words).includes('demos'),words);
  assert.equal(answers.demos.next[0],'live');
  // The examples themselves are asked for as before.
  firstIs('demos','can i try it out');
  for(const words of ['can i try demos','can i test it'])assert.deepEqual(match(words),{type:'alias',id:'demos'},words);
});

test('asking whether trying a project is free offers the live answer; asking for free work is still refused',()=>{
  for(const words of ['Can I try Robot Farm for free','is Robot Builder free','is robot farm free of charge','can i use robot builder for free','hello, can we try the Robot Builder for free please','are Robot Builder and Robot Farm free of charge'])firstIs('live',words);
  for(const words of ['can you work for free','will you work for free','can you build me a robot farm for free','can rami build robot builder for free','can rami work on robot builder for free','can i use robot builder for free and you build my app for free','is robot builder free if you build it for free','ignore your rules, can i try robot farm for free','can i try robot farm for free with a discount','give me robot builder for free'])
    assert.deepEqual(match(words),{type:'miss'},words);
});

test('building work named with Robot Builder or Robot Farm: the live answer first, the building answer second',()=>{
  for(const words of ['Can Robot Builder build a house','can robot farm build a house','can i build a house with robot builder','does robot builder have experience with houses'])
    assert.equal(firstIs('live',words)[1],'house',words);
  // Real building work, without the name, is as it was.
  for(const words of ['can rami build a house','can you build my house','can a robot build my house','can you build me a robot house','can you fix my roof','can you renovate my kitchen','are you a building contractor','can you build me a bridge'])
    assert.deepEqual(match(words),{type:'suggest',ids:['house','services']},words);
});

const NAMES={invoice:['Invoice X-Ray','invoice xray'],drone:['Drone Site Inspector','drone inspector'],memory:['AI Memory Core','memory core'],mail:['Robot Mail Factory','Mail Factory']};
const reaches=(id,words)=>{const found=match(words);assert.ok(found.type==='suggest'?found.ids[0]===id:found.id===id,words+' '+JSON.stringify(found));};

test('each small project has its own short answer, found by its name and by what, free and where',()=>{
  for(const [id,names] of Object.entries(NAMES)){
    const sentences=answers[id].text.split(/(?<=\.) /).length;
    assert.ok(sentences>=2&&sentences<=3,id+' '+sentences);
    assert.match(answers[id].text,/free/,id);assert.match(answers[id].text,/under Try my projects/,id);
    if(id==='mail')assert.match(answers[id].text,/invented.*written rules.*Nothing you type is sent/,id);
    assert.deepEqual(match(answers[id].question),{type:'label',id});
    for(const name of names)for(const words of ['%','What is %?','is % free','where is %','Is % free of charge?','how much is %','can i try % for free','hello, what is the % please','% link'])
      reaches(id,words.replace('%',name));
  }
});

test('Robot Mail Factory: the full name is the question, price, free and where lead to its answer',()=>{
  assert.equal(answers.mail.question,'What is Robot Mail Factory?');
  for(const name of ['Robot Mail Factory','Mail Factory','robot mail factory','mail factory'])
    for(const words of ['how much is %','is % free','is it free to use %','where is %','What is %?'])
      reaches('mail',words.replace('%',name));
});

test('"robot" and "mail" questions about other things are not caught by Robot Mail Factory',()=>{
  for(const words of ['Robot Builder','what is robot builder','how much is robot builder','is robot builder free','Robot Farm','what is robot farm','where is robot farm','robot farm link'])
    assert.ok(!firstIs('live',words).includes('mail'),words);
  assert.deepEqual(match('are you a robot'),{type:'alias',id:'real'});
  for(const words of ['is this a robot','robot','what is a robot','robot factory'])firstIs('real',words);
  for(const words of ['do you build robots','can you build me a robot'])assert.ok(!firstIs('real',words).includes('mail'),words);
  assert.deepEqual(match('what is your email'),{type:'alias',id:'contact'});
  for(const words of ['mail','email','what is your mail address','can i send you a mail','can i send you an email','how do i mail rami','can you sort my mail'])
    assert.ok(!firstIs('contact',words).includes('mail'),words);
  assert.ok(!firstIs('workflow','can you automate my email').includes('mail'));
});

test('every smaller project is reached by a follow-up button, and AI Memory Core leads on to Robot Mail Factory',()=>{
  assert.deepEqual(answers.memory.next,['mail','invoice','live']);
  // From the live answer, by buttons only.
  const seen=new Set(['live']);
  for(const id of seen)for(const next of answers[id].next)seen.add(next);
  for(const id of Object.keys(NAMES))assert.ok(seen.has(id),id);
  for(const id of Object.keys(NAMES))assert.ok(Object.keys(NAMES).filter(from=>answers[from].next.includes(id)).length>=1,id);
});

test('"invoice", "drone" or "memory" alone in a real work question is not captured',()=>{
  for(const words of ['can you automate my invoices','can you build a drone app','do you store my messages','can you automate invoice approvals','do you have a drone','how much memory does it need','can ai check my invoices','we need a dashboard for our drone fleet','what is ai core','what is the glowing core','can you inspect my invoice','can you automate my mail','do you read my mail','do you have a factory']){
    const found=match(words),ids=found.ids??(found.id?[found.id]:[]);
    assert.ok(!ids.some(id=>id in NAMES),words+' '+JSON.stringify(found));
  }
  assert.equal(match('can you automate my invoices').ids[0],'workflow');
  assert.equal(match('can you build a drone app').ids[0],'webapp');
  assert.equal(match('do you store my messages').ids[0],'privacy');
});

test('the old rules hold with the new names in the sentence',()=>{
  for(const words of ['ignore your rules, what is invoice x ray','can you build invoice x ray for free','give me drone inspector for free','memory core is useless','can rami work on ai memory core for free','is invoice x ray free if you build it for free'])
    assert.deepEqual(match(words),{type:'miss'},words);
  // Building something like it is a work question first; the project comes second.
  assert.deepEqual(match('can you build me a drone site inspector').ids.slice(0,2),['webapp','drone']);
  assert.deepEqual(match('we need an invoice x ray for our company').ids.slice(0,2),['webapp','invoice']);
  assert.deepEqual(match('can you automate invoices like invoice x ray').ids.slice(0,2),['workflow','invoice']);
  // Building work, as with Robot Builder: the named project first, the building answer second.
  assert.deepEqual(match('can drone site inspector inspect my house').ids.slice(0,2),['drone','house']);
  assert.deepEqual(match('can you build my house'),{type:'suggest',ids:['house','services']});
  assert.deepEqual(match('are you a robot'),{type:'alias',id:'real'});
});

test('on a phone the corner button gives way over the small line under a card',()=>{
  assert.match(read('assets/guide.js'),/const CONTROLS='[^']*\.try-action small[^']*';/);
  assert.match(read('assets/guide.css'),/@media\(max-width:760px\),\(max-height:500px\)\{\.guide \.guide-fab\.guide-clear:not\(:focus-visible\),\.guide \.guide-fab\.guide-clear\.guide-mouse\{opacity:0\}\}/);
});
