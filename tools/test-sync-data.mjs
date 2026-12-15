import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const sandbox={console,setTimeout,clearTimeout,AbortController,TextDecoder,TextEncoder,atob,btoa};vm.createContext(sandbox);
for(const f of ['questions-io.js','sync-data.js'])vm.runInContext(fs.readFileSync(root+f,'utf8'),sandbox);
const sync=vm.runInContext('GHECSync',sandbox);
const state=(qs,extra={})=>({QUESTIONS:qs,REGLETTES:{},IMAGE_DB:extra});
const base=state([{id:'Q1',enonce:'Ancien',guide:'Réponse'},{id:'Q2',enonce:'Autre'}]);
const local=sync.clone(base);local.QUESTIONS[0].enonce='Nouveau';
const remote=sync.clone(base);remote.QUESTIONS[0].guide='Réponse précisée';remote.QUESTIONS.pop();
const merged=sync.mergeState(base,local,remote);
assert.equal(merged.QUESTIONS.length,1);assert.equal(merged.QUESTIONS[0].guide,'Réponse précisée');assert.equal(merged.QUESTIONS[0].enonce,'Nouveau');
remote.QUESTIONS[0].enonce='Modification concurrente';assert.throws(()=>sync.mergeState(base,local,remote),/Conflit/);
assert.throws(()=>sync.mergeState(base,local,state([])),/Conflit/);
assert.equal(sync.mergeState(base,base,state([])).QUESTIONS.length,0);
const json=value=>({ok:true,json:async()=>value});
let changing=0;
sandbox.fetch=async url=>url.includes('/git/ref/')?json({object:{sha:'c'+(++changing)}}):json({sha:'blob',content:btoa('const QUESTIONS=[];const REGLETTES={};const IMAGE_DB={};')});
await assert.rejects(sync.stableRead({}, {maxWait:10,poll:0}),/Aucune écriture/);
let current=sync.clone(base),sha='q0',commit='c0',index='const QUESTIONS=[];',indexSha='i0';
let blobs=new Map(),trees=new Map(),commits=new Map(),patches=[],counter=0,conflictOnce=true;
sandbox.fetch=async(url,opts={})=>{
 if(url.includes('/git/ref/'))return json({object:{sha:commit}});
 if(url.includes('/git/commits/') && (!opts.method || opts.method==='GET'))return json({tree:{sha:'base-tree'}});
 if(opts.method) {
  const body=JSON.parse(opts.body);
  if(url.endsWith('/git/blobs')) {assert.equal(body.encoding,'utf-8');const id='b'+(++counter);blobs.set(id,body.content);return json({sha:id});}
  if(url.endsWith('/git/trees')) {assert.equal(body.base_tree,'base-tree');const id='t'+(++counter);trees.set(id,body.tree);return json({sha:id});}
  if(url.endsWith('/git/commits')) {const id='c'+(++counter);commits.set(id,body);return json({sha:id});}
  if(url.endsWith('/git/refs/heads/main')) {
   assert.equal(opts.method,'PATCH');assert.equal(body.force,false);
   const next=commits.get(body.sha);assert.deepEqual(next.parents,[commit]);
   if(conflictOnce){conflictOnce=false;commit='concurrent';current.QUESTIONS[0].guide='Guide concurrent';return {ok:false,status:422};}
   const entries=trees.get(next.tree);patches.push(entries.map(e=>e.path));
   for(const e of entries) {
    if(e.path==='questions.js'){current=sync.parse(blobs.get(e.sha));sha=e.sha;}
    else if(e.path==='questions-index.js'){index=blobs.get(e.sha);indexSha=e.sha;}
   }
   commit=body.sha;return json({object:{sha:commit}});
  }
  throw Error('Écriture inattendue '+url);
 }
 if(url.includes('/questions-index.js?'))return json({sha:indexSha,content:Buffer.from(index).toString('base64')});
 return json({sha,content:Buffer.from(sandbox.generateQuestionsJs(current.QUESTIONS,current.REGLETTES,current.IMAGE_DB)).toString('base64')});
};
const saved=await sync.edit({base,headers:{},message:'Test',mutate:s=>{s.QUESTIONS[0].enonce='Modifié';}});
assert.equal(saved.state.QUESTIONS[0].enonce,'Modifié');
assert.equal(saved.state.QUESTIONS[0].guide,'Guide concurrent');
assert.deepEqual(patches,[['questions.js','questions-index.js']]);
assert.equal(new Function(index+';return QUESTIONS')()[0].enonce,'Modifié');
await sync.publishIndex({},'Test');assert.equal(patches.length,1);
index='const QUESTIONS=[];';await sync.publishIndex({},'Réparer');assert.deepEqual(patches[1],['questions-index.js']);
// Même contrat pour la voie Worker : banque et index sont visibles dans un seul commit.
const worker=fs.readFileSync(root+'worker/index.js','utf8');
const helper=worker.slice(worker.indexOf('async function commitBank('),worker.indexOf('// ── Handler principal'));
const workerCtx=vm.createContext({fetch:sandbox.fetch,OWNER:'sbergeronencp002',REPO:'ghec',BRANCH:'main',QUESTIONS_PATH:'questions.js',generateQuestionsJs:sandbox.generateQuestionsJs,generateIndexJs:sandbox.generateIndexJs});
vm.runInContext(helper+';globalThis.commitBank=commitBank',workerCtx);
const q=sync.clone(current);q.QUESTIONS[0].enonce='Worker';
const workerSha=await workerCtx.commitBank('mock-token',commit,'Worker',q.QUESTIONS,q.REGLETTES,q.IMAGE_DB);
assert.equal(workerSha,sha);assert.deepEqual(patches[2],['questions.js','questions-index.js']);
assert.equal(new Function(index+';return QUESTIONS')()[0].enonce,'Worker');
console.log('✓ Synchronisation : fusion, conflit de branche, publication atomique client et Worker, réparation de l’index.');
