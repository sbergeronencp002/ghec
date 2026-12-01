// Parse uniquement les littéraux de données produits par le sérialiseur GHEC, sans exécution de code.
export function parseBank(source) {
 let i=0; const ws=()=>{while(i<source.length&&/\s/.test(source[i]))i++};
 const fail=()=>{throw new Error('Format de données invalide à la position '+i)};
 const eat=s=>{ws();if(!source.startsWith(s,i))fail();i+=s.length};
 const token=re=>{ws();re.lastIndex=i;const m=re.exec(source);if(!m)fail();i=re.lastIndex;return m[0]};
 function value(depth=0) {
  if(depth>40)fail();ws();const ch=source[i];
  if(ch==='"')return JSON.parse(token(/"(?:[^"\\\u0000-\u001f]|\\["\\/bfnrt]|\\u[0-9a-fA-F]{4})*"/y));
  if(ch==='['||ch==='{'){
   const array=ch==='[', end=array?']':'}', out=array?[]:{};i++;ws();
   while(source[i]!==end){
    if(array)out.push(value(depth+1));else{
     ws();const key=source[i]==='"'?value(depth+1):token(/[A-Za-z_$][A-Za-z0-9_$]*/y);
     if(['__proto__','prototype','constructor'].includes(key)||Object.hasOwn(out,key))fail();
     eat(':');out[key]=value(depth+1);
    }
    ws();if(source[i]===end)break;eat(',');ws();
   }
   eat(end);return out;
  }
  if(ch==='t'){eat('true');return true}if(ch==='f'){eat('false');return false}if(ch==='n'){eat('null');return null}
  const n=Number(token(/-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y));if(!Number.isFinite(n))fail();return n;
 }
 const result={};ws();while(i<source.length){
  eat('const');const name=token(/[A-Za-z_$][A-Za-z0-9_$]*/y);
  if(!['QUESTIONS','REGLETTES','IMAGE_DB'].includes(name)||Object.hasOwn(result,name))fail();
  eat('=');result[name]=value();ws();if(source[i]===';')i++;ws();
 }
 if(!Array.isArray(result.QUESTIONS))fail();
 return result;
}
