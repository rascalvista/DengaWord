// Czech Hunspell expansion for DengaWord. Source and GPL notice: slovnik-LICENSE.txt.
const ROOT='https://raw.githubusercontent.com/LibreOffice/dictionaries/b3a1c0be50d1ad0b404070124463fb4af90bbe39/cs_CZ/';
const norm=w=>w.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
self.onmessage=async()=>{try{
const dictCacheKey=new URL('dictionary-expanded-v12.json',self.location.href).href;
let dictCache=null;try{dictCache=await caches.open('dengaword-dictionary-v12');const stored=await dictCache.match(dictCacheKey);if(stored){const value=await stored.json();if(Array.isArray(value.words)&&value.words.length>20000){self.postMessage(value);return}}}catch{}

const [dic,aff]=await Promise.all(['cs_CZ.dic','cs_CZ.aff'].map(async name=>{const r=await fetch(ROOT+name);if(!r.ok)throw Error('HTTP '+r.status);return r.text()}));
const rules=new Map(), headers=new Map();
for(const line of aff.split(/\r?\n/)){const p=line.trim().split(/\s+/);if(!['PFX','SFX'].includes(p[0]))continue;const key=p[0]+p[1];if(p.length===4&&/^[YN]$/.test(p[2])){headers.set(key,p[2]==='Y');continue}if(p.length<5)continue;const pre=p[0]==='PFX',[add,cont='']=p[3].split('/');const r={pre,strip:p[2]==='0'?'':p[2],add:add==='0'?'':add,cont,cross:headers.get(key),rx:new RegExp(pre?'^(?:'+p[4]+')':'(?:'+p[4]+')$','u')};if(!rules.has(p[1]))rules.set(p[1],[]);rules.get(p[1]).push(r)}
const result=new Set(), forbidden=new Set();
function record(w){if(w.length<4||w.length>8)return;const v=norm(w);if(/^[a-z]{4,8}$/.test(v))result.add(v)}
function apply(w,r){if(!r.rx.test(w)||(r.pre?!w.startsWith(r.strip):!w.endsWith(r.strip)))return null;return r.pre?r.add+w.slice(r.strip.length):w.slice(0,w.length-r.strip.length)+r.add}
let entries=0;
for(const line of dic.split(/\r?\n/).slice(1)){const [w,flags='']=line.trim().split(/\s+/)[0].split('/');if(!/^[a-záčďéěíňóřšťúůýžäöü]+$/u.test(w)||w.length>16)continue;if(flags.includes('q')){forbidden.add(norm(w));continue}entries++;record(w);const rs=[...flags].flatMap(f=>rules.get(f)||[]);const prefixes=rs.filter(r=>r.pre&&r.cross);for(const r of rs){const v=apply(w,r);if(!v)continue;record(v);for(const f of r.cont){for(const rr of rules.get(f)||[]){const vv=apply(v,rr);if(vv)record(vv)}}if(!r.pre&&r.cross&&v.length<=8){for(const p of prefixes){const vv=apply(v,p);if(vv)record(vv)}}}}
for(const w of forbidden)result.delete(w);if(entries<10000||result.size<20000)throw Error('Neúplný slovník');const data={words:[...result],entries};if(dictCache){try{await dictCache.put(dictCacheKey,new Response(JSON.stringify(data),{headers:{'Content-Type':'application/json'}}))}catch{}}self.postMessage(data);
}catch(e){self.postMessage({error:String(e)})}};
