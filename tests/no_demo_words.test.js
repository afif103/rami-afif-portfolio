'use strict';
// No visitor sees or hears the word "demo"; visitors who type it still get the
// same answers as before.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const {answers,fallback,unsure,match}=require('../public/assets/guide-answers.js');

// Page text, the attributes that are shown or read out, and in-page addresses.
// Class names, data attributes and other code-only names are not visible.
function seen(html){
  const page=html.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi,' ');
  const attributes=[...page.matchAll(/\s(?:alt|aria-label|title|placeholder|content|value|href|aria-description)="([^"]*)"/g)].map(m=>m[1]);
  return [page.replace(/<[^>]*>/g,'\n'),...attributes].join('\n').split('\n').filter(line=>/demo/i.test(line));
}

test('no page text, label or link says demo',()=>{
  for(const file of ['public/index.html','public/ai-development-workflow.html','public/sitemap.xml','README.md'])
    assert.deepEqual(seen(read(file)),[],file);
});

test('the section that reaches the address bar is not named demo, and the old link is still known',()=>{
  const page=read('public/index.html'),controller=read('public/assets/moving-core.js');
  assert.deepEqual([...page.matchAll(/\s(?:id|aria-controls)="([^"]*demo[^"]*)"/gi)].map(m=>m[1]),['demo-summary']);
  assert.match(page,/<section id="workflow-example"/);
  assert.match(controller,/location\.hash==='#workflow-demo'\)location\.replace\('#workflow-example'\)/);
});

test('no guide question or answer says demo',()=>{
  for(const a of [...Object.values(answers),fallback,unsure]){
    assert.doesNotMatch(a.question,/demo/i);
    assert.doesNotMatch(a.text,/demo/i);
  }
});

test('typed words with demo are answered as before',()=>{
  for(const words of ['demo','can I try a demo','where are the demos'])
    assert.deepEqual(match(words),{type:'alias',id:'demos'},words);
  assert.deepEqual(match('do you have a live demo'),{type:'suggest',ids:['live','demos','services']});
  assert.deepEqual(match('How do I try the demos?'),{type:'alias',id:'demos'});
  assert.equal(answers.demos.text,'Go to Services, choose one, and test it with sample data in your browser.');
});
