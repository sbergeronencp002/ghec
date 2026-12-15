// Synchronisation commune des pages GHEC. Aucun secret n’est conservé ici.
const GHECSync = (() => {
  const ROOT = 'https://api.github.com/repos/sbergeronencp002/ghec/';
  const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);
  async function request(url, options = {}, format = 'json', timeoutMs = 12000) {
    const controller = new AbortController();
    let timer;
    try {
      return await Promise.race([
        (async()=>{
          const r=await fetch(url,{...options,cache:'no-store',signal:controller.signal});
          if(!r.ok) {const error=new Error('GitHub : erreur '+r.status);error.status=r.status;throw error;}
          return format==='text'?r.text():format==='blob'?r.blob():r.json();
        })(),
        new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new Error('Le chargement a dépassé le délai prévu. Réessaie.'));},timeoutMs);})
      ]);
    } finally { clearTimeout(timer); }
  }

  const head = async headers => (await request(ROOT+'git/ref/heads/main?t='+Date.now(), {headers})).object.sha;
  async function readFile(path, headers, ref) {
    const commit = ref || await head(headers);
    const d = await request(ROOT+'contents/'+path+'?ref='+commit, {headers});
    let content;
    if(d.content) content = new TextDecoder().decode(Uint8Array.from(atob(d.content.replace(/\n/g,'')),c=>c.charCodeAt(0)));
    else if(d.download_url) content = await request(d.download_url, {}, 'text');
    else throw new Error('Contenu GitHub absent : '+path);
    return {content,sha:d.sha,commit};
  }
  async function stableRead(headers, {maxWait=45000, poll=1000} = {}) {
    const start=Date.now();
    while(Date.now()-start < maxWait) {
      const snapshot=await readFile('questions.js',headers);
      if(await head(headers) === snapshot.commit) return snapshot;
      await new Promise(resolve=>setTimeout(resolve,poll));
    }
    throw new Error('Les données changent encore. Aucune écriture effectuée. Réessaie dans un instant.');
  }
  // Fusion à trois versions : les champs distincts se combinent; le même champ divergeant bloque.
  function merge(base, local, remote, path='données') {
    if(equal(base,local)) return clone(remote);
    if(equal(base,remote) || equal(local,remote)) return clone(local);
    if(base && local && remote && !Array.isArray(base) && !Array.isArray(local) && !Array.isArray(remote)
      && typeof base==='object' && typeof local==='object' && typeof remote==='object') {
      const out={};
      for(const k of new Set([...Object.keys(base),...Object.keys(local),...Object.keys(remote)])) {
        const v=merge(base[k],local[k],remote[k],path+'.'+k);
        if(v!==undefined) out[k]=v;
      }
      return out;
    }
    throw new Error('Conflit sur '+path+' : une autre modification ou suppression a été publiée. Recharge avant de réessayer.');
  }
  function mergeState(base, local, remote) {
    const map = qs => Object.fromEntries(qs.map(q=>[q.id,q]));
    const merged=merge({QUESTIONS:map(base.QUESTIONS),REGLETTES:base.REGLETTES,IMAGE_DB:base.IMAGE_DB},
      {QUESTIONS:map(local.QUESTIONS),REGLETTES:local.REGLETTES,IMAGE_DB:local.IMAGE_DB},
      {QUESTIONS:map(remote.QUESTIONS),REGLETTES:remote.REGLETTES,IMAGE_DB:remote.IMAGE_DB});
    merged.QUESTIONS=Object.values(merged.QUESTIONS);
    return merged;
  }
  const parse = content => new Function(content+'\nreturn {QUESTIONS,REGLETTES,IMAGE_DB};')();
  // Un seul déplacement de main rend la banque et son index visibles simultanément.
  // Les blobs/arbre/commit intermédiaires ne modifient pas la branche.
  async function commitFiles(headers, parent, message, files) {
    const writeHeaders={...headers,'Content-Type':'application/json'};
    const write=(path,body,method='POST')=>request(ROOT+path,{method,headers:writeHeaders,body:JSON.stringify(body)});
    const base=await request(ROOT+'git/commits/'+parent,{headers});
    const blobs=await Promise.all(Object.entries(files).map(async ([path,content])=>{
      const blob=await write('git/blobs',{content,encoding:'utf-8'});
      return {path,mode:'100644',type:'blob',sha:blob.sha};
    }));
    const tree=await write('git/trees',{base_tree:base.tree.sha,tree:blobs});
    const commit=await write('git/commits',{message,tree:tree.sha,parents:[parent]});
    try {
      await write('git/refs/heads/main',{sha:commit.sha,force:false},'PATCH');
    } catch(e) {
      if(e.status===422 && await head(headers)!==parent) e.status=409;
      throw e;
    }
    return {commit:commit.sha,blobs:Object.fromEntries(blobs.map(b=>[b.path,b.sha]))};
  }
  async function edit({base, mutate, headers, message}) {
    const local=clone(base);
    if(mutate(local) === false) return null;
    for(let attempt=0;attempt<3;attempt++) {
      const snapshot=await stableRead(headers);
      const merged=mergeState(base,local,parse(snapshot.content));
      try {
        const bank=generateQuestionsJs(merged.QUESTIONS,merged.REGLETTES,merged.IMAGE_DB);
        const result=await commitFiles(headers,snapshot.commit,message,{
          'questions.js':bank,'questions-index.js':generateIndexJs(merged.QUESTIONS)
        });
        return {state:merged,sha:result.blobs['questions.js']};
      } catch(e) { if(e.status!==409 || attempt===2)throw e; }
    }
  }
  let indexQueue=Promise.resolve();
  async function publishIndex(headers,message) {
    const run=async()=>{
      for(let attempt=0;attempt<3;attempt++) {
        const snapshot=await stableRead(headers);
        const questions=parse(snapshot.content).QUESTIONS;
        const index=await readFile('questions-index.js',headers,snapshot.commit);
        const content=generateIndexJs(questions);
        if(content===index.content)return;
        if(await head(headers)!==snapshot.commit)continue;
        try {
          await commitFiles(headers,snapshot.commit,message+' [index]',{'questions-index.js':content});
          const latest=await stableRead(headers);
          if(latest.sha===snapshot.sha)return;
        } catch(e) { if(e.status!==409)throw e; }
      }
      throw new Error('Index non synchronisé : réessaie après actualisation.');
    };
    const pending=indexQueue.then(run,run);indexQueue=pending.catch(()=>{});return pending;
  }
  async function finishIndex(headers,message) {
    const id='ghec-index-sync-warning';
    try { await publishIndex(headers,message);document.getElementById(id)?.remove(); }
    catch(e) {
      console.error(e);
      let banner=document.getElementById(id);
      if(!banner) {
        banner=document.createElement('div');banner.id=id;banner.setAttribute('role','alert');
        banner.style.cssText='position:fixed;bottom:16px;left:16px;right:16px;padding:16px;background:#fff3cd;color:#513d00;border:1px solid #d5b759;z-index:10000';
        const text=document.createElement('span');text.textContent='La modification est enregistrée, mais la liste principale n’est pas encore synchronisée. ';
        const button=document.createElement('button');button.textContent='Réessayer la synchronisation';
        button.onclick=async()=>{button.disabled=true;await finishIndex(headers,message);button.disabled=false;};
        banner.append(text,button);document.body.appendChild(banner);
      }
    }
  }


  // Images remplacées sous un nom identique : URL immuable du commit GitHub.
  // Les onglets de ce navigateur partagent le numéro de version via localStorage.
  const IMAGE_VERSIONS_KEY='ghec_image_versions_v1';
  const IMAGE_RAW_ROOT='https://raw.githubusercontent.com/sbergeronencp002/ghec/';
  function readImageVersions() {
    try {
      const data=JSON.parse(localStorage.getItem(IMAGE_VERSIONS_KEY)||'{}');
      return data && typeof data==='object' && !Array.isArray(data) ? data : {};
    } catch(_) { return {}; }
  }
  let imageVersions=readImageVersions();
  function imageNameFromUrl(src) {
    try {
      const url=new URL(src,location.href);
      if(url.origin===location.origin && url.pathname.includes('/images/'))
        return decodeURIComponent(url.pathname.split('/').at(-1));
      if(url.origin==='https://raw.githubusercontent.com' &&
        url.pathname.startsWith('/sbergeronencp002/ghec/') &&
        url.pathname.includes('/images/'))
        return decodeURIComponent(url.pathname.split('/').at(-1));
    } catch(_) {}
    return '';
  }
  function imageUrl(src) {
    const name=imageNameFromUrl(src);
    const commit=name && imageVersions[name];
    if(!commit || !/^[0-9a-f]{40}$/i.test(commit)) return src;
    return IMAGE_RAW_ROOT+commit+'/images/'+encodeURIComponent(name);
  }
  function refreshImageElement(el) {
    if(!el || el.tagName!=='IMG') return;
    const original=el.getAttribute('src');
    if(!original) return;
    const updated=imageUrl(original);
    if(updated!==original) el.setAttribute('src',updated);
  }
  let imageObserver;
  function observeImages() {
    if(!document.documentElement || imageObserver) return;
    document.querySelectorAll('img[src]').forEach(refreshImageElement);
    imageObserver=new MutationObserver(records=>{
      for(const record of records) {
        if(record.type==='attributes') refreshImageElement(record.target);
        else for(const node of record.addedNodes) {
          if(node.nodeType!==1) continue;
          refreshImageElement(node);
          node.querySelectorAll?.('img[src]').forEach(refreshImageElement);
        }
      }
    });
    imageObserver.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
  }
  function imageReplaced(name,commit) {
    if(!/^[^/\\?#]+\.(?:png|jpe?g|webp|gif|svg)$/i.test(name) || !/^[0-9a-f]{40}$/i.test(commit)) return;
    imageVersions={...imageVersions,[name]:commit};
    try { localStorage.setItem(IMAGE_VERSIONS_KEY,JSON.stringify(imageVersions)); } catch(_) {}
    document.querySelectorAll('img[src]').forEach(refreshImageElement);
  }
  if(typeof document!=='undefined') {
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',observeImages);
    else observeImages();
    window.addEventListener('storage',e=>{
      if(e.key!==IMAGE_VERSIONS_KEY) return;
      imageVersions=readImageVersions();
      document.querySelectorAll('img[src]').forEach(refreshImageElement);
    });
  }

  return {request,head,readFile,stableRead,merge,mergeState,clone,parse,edit,publishIndex,finishIndex,imageUrl,imageReplaced};
})();
