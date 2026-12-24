'use strict';
// Release check, not part of the ordinary tests: every guide answer needs its
// recorded clip, made from the text now on screen. tools/guide_clips.json holds
// the hashes written when the clips were generated: a changed answer, a swapped
// file or a name in the wrong letter case fails. Run before publishing:
// node tools/check_guide_clips.js [site folder] [manifest]
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..','public'));
const manifest=JSON.parse(fs.readFileSync(process.argv[3]||path.join(__dirname,'guide_clips.json'),'utf8'));
const {answers,fallback,unsure}=require(path.join(root,'assets','guide-answers.js'));
const all=[...Object.entries(answers),['fallback',fallback],['unsure',unsure]];
const sha=data=>createHash('sha256').update(data).digest('hex');
// Windows finds a file whatever its case; the web server will not.
function exists(url){
  let folder=root;
  return url.split('/').filter(Boolean).every(part=>{
    if(!fs.existsSync(folder)||!fs.readdirSync(folder).includes(part))return false;
    folder=path.join(folder,part);return true;
  });
}
const problems=[];
let good=0;
for(const [id,a] of all){
  const made=manifest.clips[id];
  const data=a.clip&&exists(a.clip)?fs.readFileSync(path.join(root,a.clip)):null;
  const problem=!data||!data.length?'missing clip':!made?'not in the manifest':
    sha(Buffer.from(a.text,'utf8'))!==made.text_sha256?'the text changed since the clip was made':
    sha(data)!==made.sha256?'the clip is not the one recorded':'';
  if(problem)problems.push(problem+': '+id+' '+a.clip);else good++;
}
const voice=path.join(root,'assets','voice'),used=new Set(all.map(([,a])=>path.basename(a.clip)));
for(const name of fs.existsSync(voice)?fs.readdirSync(voice):[])if(!used.has(name))problems.push('unused file: assets/voice/'+name);
for(const line of problems)console.log(line);
console.log(good+'/'+all.length+' clips present and matching their text');
process.exitCode=problems.length?1:0;
