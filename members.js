/* الدليل الكامل للأعضاء: دخول Firebase + بيانات مشتركة + وسائط محمية */
const G=document.getElementById('gate'),gate=(h)=>{G.innerHTML=h;G.hidden=false};
const DEMO=new URLSearchParams(location.search).has('demo');
const PRIV=new Set(window.PRIV_FILES||[]);
const runMain=()=>{const s=document.createElement('script');s.textContent=document.getElementById('main-src').textContent;document.body.append(s);G.hidden=true};
if(DEMO){runMain()}
else if(!window.FB_CONFIG){gate('البوابة قيد الإعداد.')}
else{
const B='https://www.gstatic.com/firebasejs/10.14.1/';
let A,F,auth,db;
try{const m=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-auth.js'),import(B+'firebase-firestore.js')]);A=m[1];F=m[2];const app=m[0].initializeApp(window.FB_CONFIG);auth=A.getAuth(app);db=F.getFirestore(app)}
catch(e){gate('تعذر الاتصال. تأكد من الإنترنت وحدّث الصفحة.')}
const CH=900000,key=n=>n.replace(/\//g,'~'),rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
/* ----- مخزن الوسائط: مقاطع داخل قاعدة البيانات + نسخة محلية في المتصفح ----- */
const mem=new Map();let cache=null;try{cache=await caches.open('faiha-media-v1')}catch(e){}
async function mblob(name){
  const k=key(name),cu='https://media.invalid/'+encodeURIComponent(k);
  if(cache){try{const r=await cache.match(cu);if(r)return await r.blob()}catch(e){}}
  const s0=await F.getDoc(F.doc(db,'media',k+'__0'));if(!s0.exists())throw new Error('missing');
  const d0=s0.data(),parts=[d0.b.toUint8Array()];
  if(d0.n>1){const rest=await Promise.all(Array.from({length:d0.n-1},(_,i)=>F.getDoc(F.doc(db,'media',k+'__'+(i+1)))));rest.forEach(s=>parts.push(s.data().b.toUint8Array()))}
  const b=new Blob(parts,{type:d0.t||'application/octet-stream'});
  if(cache){try{await cache.put(cu,new Response(b,{headers:{'Content-Type':b.type}}))}catch(e){}}
  return b}
function murl(name){if(!mem.has(name))mem.set(name,mblob(name).then(b=>URL.createObjectURL(b)).catch(e=>{mem.delete(name);throw e}));return mem.get(name)}
async function mput(name,bytes,type,onp){const k=key(name),n=Math.max(1,Math.ceil(bytes.length/CH));
  for(let i=0;i<n;i++){await F.setDoc(F.doc(db,'media',k+'__'+i),{k:name,i,n,t:type,b:F.Bytes.fromUint8Array(bytes.subarray(i*CH,(i+1)*CH))});if(onp)onp(i+1,n)}}
async function mdel(name){const k=key(name),s=await F.getDoc(F.doc(db,'media',k+'__0'));if(!s.exists())return;for(let i=0;i<s.data().n;i++)await F.deleteDoc(F.doc(db,'media',k+'__'+i));mem.delete(name);if(cache)try{await cache.delete('https://media.invalid/'+encodeURIComponent(k))}catch(e){}}
const nameOf=u=>{if(!u)return null;if(u.startsWith('/_blob/'))return 'u/'+decodeURIComponent(u.slice(7));const m=/^(?:\.\/)?((?:ph|vid|help)\/[\w.\-]+)$/.exec(u);return m&&PRIV.has(m[1])?m[1]:null};
const PX='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
function fix(e){if(e.nodeType!==1)return;const t=e.tagName;if(t!=='IMG'&&t!=='VIDEO'&&t!=='SOURCE')return;
  for(const a of (t==='VIDEO'?['src','poster']:['src'])){const v=e.getAttribute(a),n=nameOf(v);if(!n)continue;
    e.setAttribute(a,a==='src'&&t!=='IMG'?'':PX);if(a==='src'&&t!=='IMG')e.removeAttribute(a);e.dataset['m'+a]=n;
    murl(n).then(u=>{if(e.dataset['m'+a]===n)e.setAttribute(a,u)}).catch(()=>{})}}
new MutationObserver(ms=>{for(const m of ms){if(m.type==='attributes')fix(m.target);else m.addedNodes.forEach(x=>{if(x.nodeType!==1)return;fix(x);x.querySelectorAll&&x.querySelectorAll('img,video,source').forEach(fix)})}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src','poster']});
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="/_blob/"]');if(!a)return;e.preventDefault();const w=window.open('','_blank');murl(nameOf(a.getAttribute('href'))).then(u=>{if(w)w.location=u;else location.href=u}).catch(()=>{if(w)w.close();alert('تعذر فتح المرفق.')})},true);
/* ----- واجهات الصفحة الأصلية فوق Firebase ----- */
const snapOf=docs=>({docs:docs.map(([id,d])=>({id,data:()=>d}))});
const all=async c=>(await F.getDocs(F.collection(db,c))).docs.map(d=>[d.id,d.data()]);
const clean=o=>JSON.parse(JSON.stringify(o));
const IK=['type','cat','text','block','name','u','st','pr','at','by','from'],ideaBody=x=>{const o={};IK.forEach(k=>{if(x[k]!==undefined)o[k]=x[k]});if(!o.st)o.st='new';return o};
function makeDb(me){return {
  collection:c=>({get:async()=>{
    if(c==='work'){const [t,m]=await Promise.all([all('tasks'),all('meetings')]);return snapOf([...t.map(([id,d])=>[id,{...d,k:'t',owner:d.ownerName||''}]),...m.map(([id,d])=>[id,{...d,k:'m'}])])}
    if(c==='ideas')return snapOf((await all('ideas')).map(([id,d])=>[id,{items:[{...d,id}]}]));
    return snapOf(await all(c))}}),
  doc:p=>{const i=p.indexOf('/'),c=p.slice(0,i),id=p.slice(i+1);return {
    get:async()=>{if(c==='ideas'){if(id===me.id)return {exists:false,data:()=>({})};const s=await F.getDoc(F.doc(db,'ideas',id));return {exists:s.exists(),data:()=>s.exists()?{items:[{...s.data(),id}]}:{}}}
      const s=await F.getDoc(F.doc(db,c,id));return {exists:s.exists(),data:()=>s.data()}},
    set:async b=>{b=clean(b);
      if(c==='work'){if(b.k==='m'){const {k,...r}=b;return F.setDoc(F.doc(db,'meetings',id),{...r,by:me.id},{merge:true})}
        const {k,owner,...r}=b;return F.setDoc(F.doc(db,'tasks',id),{...r,ownerName:owner||'',by:me.id},{merge:true})}
      if(c==='ideas'){const items=Array.isArray(b.items)?b.items:[];
        if(id!==me.id&&!items.some(x=>x.id===id))await F.deleteDoc(F.doc(db,'ideas',id));
        for(const x of items){const ref=F.doc(db,'ideas',x.id||rid()),body=ideaBody(x);
          if(id===me.id){const s=await F.getDoc(ref).catch(()=>null);if(s&&s.exists())continue;await F.setDoc(ref,{...body,st:'new',by:me.id})}else await F.setDoc(ref,body,{merge:true})}
        return}
      return F.setDoc(F.doc(db,c,id),b)},
    delete:async()=>{if(c==='work'){await F.deleteDoc(F.doc(db,'tasks',id)).catch(()=>{});await F.deleteDoc(F.doc(db,'meetings',id)).catch(()=>{});return}return F.deleteDoc(F.doc(db,c,id))}}}}}
async function shrink(f){const im=await createImageBitmap(f),k=Math.min(1,1800/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.82));return new Uint8Array(await b.arrayBuffer())}
const assets={upload:async f=>{let bytes,type=f.type||'application/octet-stream';
    if(/^image\/(jpeg|png|webp)/.test(type)){try{bytes=await shrink(f);type='image/jpeg'}catch(e){}}
    if(!bytes){if(f.size>30e6)throw new Error('الملف أكبر من 30 ميغابايت');bytes=new Uint8Array(await f.arrayBuffer())}
    const id=rid();await mput('u/'+id,bytes,type);return {id,contentType:type}},
  delete:id=>mdel('u/'+id)};
const dl={save:async({filename,data})=>{const b=data instanceof Blob?data:new Blob([data],{type:typeof data==='string'?'text/html;charset=utf-8':'application/octet-stream'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}};
/* ----- استيراد وسائط الدليل (للمدير، مرة واحدة) ----- */
async function importUI(){let man=null;try{const s=await F.getDoc(F.doc(db,'media','_manifest'));man=s.exists()?s.data():null}catch(e){}
  const have=new Set((man&&man.names)||[]),need=[...PRIV].filter(n=>!have.has(n));if(!need.length)return;
  const bar=document.createElement('div');bar.id='imp';bar.innerHTML='<b>صور وفيديوهات الدليل لم تُستورد بعد ('+need.length+' ملفاً).</b> <span id="imp-s">اختر ملف «faiha-media.pack» الذي أُرسل لك.</span> <label class="btn" style="cursor:pointer">اختر الملف<input type="file" hidden></label>';document.body.append(bar);
  const st=bar.querySelector('#imp-s'),fi=bar.querySelector('input');
  fi.onchange=async()=>{const f=fi.files[0];if(!f)return;fi.disabled=true;try{
      const buf=new Uint8Array(await f.arrayBuffer()),dv=new DataView(buf.buffer);if(new TextDecoder().decode(buf.subarray(0,7))!=='FAIHA1\n')throw new Error('هذا ليس ملف الوسائط الصحيح');
      const jl=dv.getUint32(7,true),idx=JSON.parse(new TextDecoder().decode(buf.subarray(11,11+jl)));let off=11+jl,done=0;
      for(const it of idx){const bytes=buf.subarray(off,off+it.s);off+=it.s;done++;if(have.has(it.n)||!PRIV.has(it.n))continue;
        st.textContent='جارٍ الرفع '+done+' من '+idx.length+': '+it.n;await mput(it.n,bytes,it.t);have.add(it.n);
        if(done%8===0)await F.setDoc(F.doc(db,'media','_manifest'),{names:[...have],at:Date.now()})}
      await F.setDoc(F.doc(db,'media','_manifest'),{names:[...have],at:Date.now()});st.textContent='اكتمل الاستيراد.';mem.clear();document.querySelectorAll('[data-msrc],[data-mposter]').forEach(e=>{for(const k of ['src','poster']){const n=e.dataset['m'+k];if(n)murl(n).then(u=>e.setAttribute(k,u)).catch(()=>{})}});setTimeout(()=>bar.remove(),2500)
    }catch(e){st.textContent='تعذر الاستيراد: '+((e&&e.message)||'خطأ')+'. أعد المحاولة، ويُكمل من حيث توقف.';fi.disabled=false;fi.value=''}}}
/* ----- الدخول ----- */
if(auth)A.onAuthStateChanged(auth,async u=>{
  if(!u){location.replace('portal.html');return}
  let p=null;try{const s=await F.getDoc(F.doc(db,'users',u.uid));p=s.exists()?s.data():null}catch(e){}
  if(!p||p.status!=='active'){gate('حسابك لم يُعتمد بعد. <a href="portal.html">العودة إلى بوابة اللجان</a>');return}
  const me={id:u.uid,...p},edit=['admin','president','chair'].includes(p.role),fdb=makeDb(me);
  if(!edit)document.body.classList.add('ro');
  window.claude={use:async n=>n==='db'?fdb:n==='assets'?(edit?assets:null):n==='downloads'?dl:n==='user'?{id:async()=>u.uid,canEdit:async()=>true}:null};
  const R={admin:'مدير الموقع',president:'الرئيس العام',chair:'رئيس لجنة',member:'عضو لجنة'};
  document.getElementById('mb-name').textContent=p.name+' · '+R[p.role];document.getElementById('mb-out').onclick=()=>A.signOut(auth).then(()=>location.replace('portal.html'));document.getElementById('mbar').hidden=false;
  if(G.dataset.ran)return;G.dataset.ran=1;runMain();
  const PF=document.getElementById('panel-f'),pl=()=>{if(location.hash==='#panel'&&PF&&!PF.getAttribute('src'))PF.src='portal.html?embed=1'};addEventListener('hashchange',pl);pl();
  addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&e.data.fh&&PF)PF.style.height=Math.max(500,e.data.fh+24)+'px'});
  if(p.role==='admin')importUI();
});
}
