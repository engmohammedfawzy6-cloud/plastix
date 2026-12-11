/* Plastix: missed-search log, photo search and AI assistant */
(function(){
const PX=window.PX;if(!PX)return;
const {S,PIC,esc,nf,money,nav,addCart,openD,closeD,quoteForm,supplyForm,editP,byId,catN,flash,cartN}=PX;
const $=s=>document.querySelector(s);
const getLS=(k,d)=>{try{const v=localStorage.getItem('pp_'+k);return v?JSON.parse(v):d}catch(e){return d}};
const setLS=(k,v)=>{try{localStorage.setItem('pp_'+k,JSON.stringify(v))}catch(e){}};
const AR=s=>String(s||'').toLowerCase().replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي');
const SYN={'تفلون':'تيفلون','تيفلن':'تيفلون','ptfe':'تيفلون','teflon':'تيفلون','انفيرتر':'انفرتر','inverter':'انفرتر','heater':'سخان','سخانه':'سخان','شمعه':'شمعه','كارتريدج':'شمعه','سيراميك':'خزف','ceramic':'خزف','bearing':'رولمان','رمان':'رولمان','بلي':'رولمان','thinner':'تنر','glue':'لزق','غرا':'لزق','silicone':'سيليكون','sensor':'حساس','breaker':'قاطع','contactor':'كونتاكتور','nozzle':'نوزل','فونيه':'نوزل','screw':'بريمه','barrel':'سلندر','gloves':'جوانتي','جوانتيات':'جوانتي','thermocouple':'ثرموكابل','ثرموكبل':'ثرموكابل','filament':'فيلامنت','فلمنت':'فيلامنت'};
const toks=q=>AR(q).split(/[\s،,.\-_/()]+/).filter(t=>t.length>1).map(t=>SYN[t]||t);
function score(p,T){const hay=AR([p.name,p.pn,p.fit,catN(p.cat),p.specs,(p.opts||[]).map(o=>o.n).join(' ')].join(' '));let s=0;for(const t of T){if(hay.includes(t))s+=t.length>3?2:1;else if(t.length>4&&hay.includes(t.slice(0,-1)))s+=1}return s}
function find(q,n){const T=toks(q);if(!T.length)return[];return S.prods.map(p=>({p,s:score(p,T)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,n||8).map(x=>x.p)}

/* ---------- missed searches ---------- */
let dbP=null;const db=()=>dbP||(dbP=(window.claude&&window.claude.use?window.claude.use('db'):Promise.resolve(null)).catch(()=>null));
async function logMiss(q,src){q=String(q||'').trim().slice(0,120);if(!q)return;const e={q,src:src||'بحث',t:Date.now()};
 const L=getLS('miss',[]);L.unshift(e);setLS('miss',L.slice(0,300));
 try{const d=await db();if(d)await d.collection('misses').doc(e.t.toString(36)+Math.random().toString(36).slice(2,7)).set(e)}catch(x){}}
async function allMiss(){let L=getLS('miss',[]).map(x=>({...x,loc:1}));try{const d=await db();if(d){const s=await d.collection('misses').orderBy('t','desc').limit(300).get();const R=s.docs.map(x=>({...x.data(),id:x.id}));const seen=new Set(R.map(x=>x.t+'|'+x.q));L=R.concat(L.filter(x=>!seen.has(x.t+'|'+x.q)))}}catch(x){}return L}
const listMatch=q=>{q=q.trim().toLowerCase();return S.prods.filter(p=>(!S.f.cat||p.cat===S.f.cat)&&(p.name+' '+p.pn+' '+p.fit+' '+catN(p.cat)).toLowerCase().includes(q)).length};
$('#sForm').addEventListener('submit',()=>{const q=$('#q').value.trim();if(q&&!listMatch(q))logMiss(q,'بحث')});

/* ---------- styles ---------- */
const st=document.createElement('style');st.textContent=`
.camb{border:0;background:#fff;color:#141414;width:46px;display:grid;place-items:center;border-inline-start:1px solid #ddd;cursor:pointer}
.aib{position:fixed;bottom:16px;left:16px;z-index:45;min-height:52px;padding:0 18px 0 14px;border-radius:999px;border:0;background:var(--hd);color:#fff;font-weight:700;box-shadow:0 8px 24px #0004;display:flex;align-items:center;gap:8px}
.aib i{width:30px;height:30px;border-radius:50%;background:var(--or);color:#141414;display:grid;place-items:center;font-style:normal}
.aip{position:fixed;bottom:16px;left:16px;z-index:46;width:min(400px,calc(100vw - 24px));height:min(620px,calc(100dvh - 90px));background:var(--card);border-radius:16px;box-shadow:0 18px 50px #0006;display:none;flex-direction:column;overflow:hidden;border:1px solid var(--line)}
.aip.on{display:flex}
.aip .hh{background:var(--hd);color:#fff;padding:12px 14px;display:flex;align-items:center;gap:10px}
.aip .hh b{flex:1;font-size:16px}.aip .hh small{display:block;color:#ccc;font-weight:400;font-size:12px}
.aip .hh button{width:40px;height:40px;border-radius:50%;border:0;background:#ffffff22;color:#fff;font-size:20px}
.aim{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:var(--bg)}
.bub{max-width:88%;padding:10px 12px;border-radius:14px;font-size:14.5px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
.bub.u{align-self:flex-start;background:var(--or);color:#141414;border-end-start-radius:4px}
.bub.a{align-self:flex-end;background:var(--card);border:1px solid var(--line);border-end-end-radius:4px}
.bub img{display:block;max-width:180px;border-radius:8px;margin-bottom:6px}
.pch{display:flex;flex-direction:column;gap:6px;align-self:flex-end;width:88%}
.pch button{display:flex;gap:10px;align-items:center;border:1px solid var(--line);background:var(--card);border-radius:10px;padding:6px 8px;text-align:start;color:var(--ink)}
.pch .im{width:44px;height:38px;flex:none;background:var(--coS);border-radius:6px;display:grid;place-items:center}
.pch .im svg{width:80%;height:80%;color:var(--co)}
.pch span{flex:1;font-size:13.5px;line-height:1.35}.pch b{font-size:13.5px;white-space:nowrap}
.sug{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 10px;background:var(--bg)}
.sug button{border:1px solid var(--line);background:var(--card);border-radius:999px;padding:6px 12px;font-size:13px;color:var(--ink)}
.aif{display:flex;gap:6px;padding:10px;border-top:1px solid var(--line);background:var(--card);align-items:flex-end}
.aif textarea{flex:1;min-height:44px;max-height:120px;resize:none;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:16px;background:var(--bg)}
.aif button{width:44px;height:44px;border-radius:50%;border:0;flex:none;display:grid;place-items:center}
.aif .snd{background:var(--or);color:#141414}.aif .ph{background:var(--coS);color:var(--ink)}
.aiq{display:flex;gap:6px;padding:0 10px 10px;background:var(--card);flex-wrap:wrap}
.aiq button{border:0;background:none;color:var(--co);font-size:13px;padding:2px 4px;text-decoration:underline}
.attach{display:flex;align-items:center;gap:8px;padding:6px 10px;background:var(--card);font-size:13px}
.attach img{width:40px;height:40px;object-fit:cover;border-radius:6px}
.miss{padding:16px;margin-bottom:16px}
.miss h2{margin:0 0 4px;font-size:20px}
.mrow{display:flex;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--line);flex-wrap:wrap}
.mrow .q{flex:1;min-width:160px;font-weight:500}
.mrow .c{background:var(--or);color:#141414;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:700}
.mrow small{color:var(--mut);font-size:13px}
.mrow .btn{min-height:36px;font-size:14px;padding:0 12px}
.near{margin-top:14px}
@media(max-width:520px){.aip{left:8px;bottom:8px;width:calc(100vw - 16px);height:calc(100dvh - 80px)}}`;document.head.appendChild(st);

/* ---------- photo search ---------- */
let smP=null;const smp=()=>smP||(smP=(window.claude&&window.claude.use?window.claude.use('sample'):Promise.resolve(null)).catch(()=>null));
async function shrink(file){try{const bm=await createImageBitmap(file);const k=Math.min(1,1024/Math.max(bm.width,bm.height));const c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(b=>r(b||file),'image/jpeg',.85))}catch(e){return file}}
function pickImage(cb){const i=document.createElement('input');i.type='file';i.accept='image/*';i.setAttribute('capture','environment');i.onchange=()=>{const f=i.files&&i.files[0];if(f)cb(f)};i.click()}
const cam=document.createElement('button');cam.type='button';cam.className='camb';cam.setAttribute('aria-label','دوّر بالصورة');cam.title='دوّر بالصورة';
cam.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const sf=$('#sForm');sf.insertBefore(cam,sf.querySelector('button'));
cam.onclick=()=>pickImage(photoSearch);
const mini=p=>`<button data-p="${p.id}"><span class="im">${PIC[p.pic]||PIC.svc}</span><span>${esc(p.name)}</span><b class="num">${p.quote?'عرض سعر':money(p.price)}</b></button>`;
function parseJSON(t){const m=String(t||'').match(/\{[\s\S]*\}/);if(!m)return null;try{return JSON.parse(m[0])}catch(e){return null}}
async function photoSearch(file){const blob=await shrink(file);const url=URL.createObjectURL(blob);
 openD(`<h2 style="margin:0 0 12px;font-size:22px">البحث بالصورة</h2><div style="display:flex;gap:14px;align-items:center"><img src="${url}" alt="" style="width:110px;height:110px;object-fit:cover;border-radius:10px"><div id="psS" style="color:var(--mut)">بنتعرف على القطعة اللي في الصورة…</div></div><div id="psR" style="margin-top:14px"></div>`);
 const s=await smp();
 if(!s){$('#psS').textContent='البحث بالصورة مش متاح على الجهاز ده دلوقتي. اكتب اسم القطعة في البحث، أو ابعتها في طلب عرض سعر.';$('#psR').innerHTML='<button class="btn or" data-quote="">اطلب عرض سعر</button>';return}
 try{const lim=await s.limits();if(lim&&lim.images===false)throw {code:'no_images'};
  const r=await s('انت خبير قطع غيار ومستلزمات مصانع في مصر. حدد القطعة أو المنتج اللي في الصورة. رد بـ JSON بس بالشكل ده: {"name":"اسم القطعة بالعربي زي ما بيقولوها في السوق المصري","query":"3 إلى 6 كلمات بحث بالعربي والإنجليزي","specs":"أي مقاسات أو أرقام باينة في الصورة","sure":true أو false}. لو الصورة مش لقطعة صناعية خلي name فاضي.',{images:[blob],modelTier:'default'});
  const j=parseJSON(r.text)||{};
  if(!j.name){$('#psS').textContent='معرفناش نحدد القطعة من الصورة. جرّب صورة أقرب وواضحة، أو اكتب اسمها.';return}
  const R=find((j.name||'')+' '+(j.query||''),6);
  $('#psS').innerHTML=`<b style="color:var(--ink);font-size:17px">${esc(j.name)}</b>${j.specs?`<div style="font-size:14px">${esc(j.specs)}</div>`:''}${j.sure===false?'<div style="font-size:13px">مش متأكدين 100%، راجع النتايج.</div>':''}`;
  if(R.length)$('#psR').innerHTML=`<b style="display:block;margin-bottom:8px">لقينا عندنا:</b><div class="pch" style="width:100%">${R.map(mini).join('')}</div>`;
  else{logMiss(j.name+(j.specs?' ('+j.specs+')':''),'صورة');$('#psR').innerHTML=`<div class="note">الصنف ده مش موجود على الموقع حاليا، وسجلناه عشان نوفره. ابعت طلب عرض سعر وهنرد عليك بالسعر ومدة التوريد.</div><button class="btn or" data-quote="" data-qtext="${esc(j.name+(j.specs?' - '+j.specs:''))}">اطلب توفيرها</button>`}}
 catch(e){$('#psS').textContent=e&&e.code==='rate_limited'?'في ضغط دلوقتي، جرّب كمان شوية.':'البحث بالصورة مش متاح دلوقتي. اكتب اسم القطعة في البحث.'}}

/* fill quote form with the searched text */
document.addEventListener('click',e=>{const t=e.target.closest('[data-quote=""]');if(!t)return;const txt=t.dataset.qtext||S.q;if(!txt)return;setTimeout(()=>{const i=$('#qItem');if(i&&!i.value)i.value=txt},0)});

/* ---------- near matches on empty results + missed list in admin ---------- */
async function enhance(){const v=$('#view');if(!v)return;
 const em=v.querySelector('.rgrid .empty');if(em&&S.q&&!v.querySelector('.near')){const R=find(S.q,6);const d=document.createElement('div');d.className='near';
  d.innerHTML=`<div class="note">الصنف ده اتسجل عندنا عشان نوفره. اطلب توفيره وهنكلمك بالسعر.</div><button class="btn or" data-quote="">اطلب توفير «${esc(S.q)}»</button>${R.length?`<b style="display:block;margin:16px 0 8px;color:var(--ink)">منتجات قريبة من اللي بتدوّر عليه</b><div class="pch" style="width:100%;max-width:520px;margin:0 auto">${R.map(mini).join('')}</div>`:''}`;em.appendChild(d)}
 const adm=v.querySelector('.adm');if(adm&&!adm.querySelector('.miss')){const box=document.createElement('section');box.className='card miss';box.innerHTML='<h2>مطلوب ومش موجود</h2><p class="sample" style="margin:0 0 6px">أصناف العملاء دوّروا عليها، بالكتابة أو بالصورة أو مع المساعد، وملقوهاش. وفّرها وضيفها كمنتج.</p><div id="mL" class="sample">بيحمّل…</div>';adm.insertBefore(box,adm.querySelector('.tabs'));drawMiss()}}
async function drawMiss(){const el=$('#mL');if(!el)return;const done=getLS('missDone',[]);const L=(await allMiss()).filter(x=>!done.includes(AR(x.q).trim()));
 const g={};L.forEach(x=>{const k=AR(x.q).trim();(g[k]=g[k]||{q:x.q,n:0,t:0,src:new Set()});g[k].n++;g[k].t=Math.max(g[k].t,x.t);g[k].src.add(x.src)});
 const G=Object.entries(g).sort((a,b)=>b[1].n-a[1].n||b[1].t-a[1].t);
 if(!$('#mL'))return;
 $('#mL').innerHTML=G.length?G.slice(0,50).map(([k,x])=>`<div class="mrow"><span class="q">${esc(x.q)}</span><span class="c num">${nf(x.n)}</span><small>${esc([...x.src].join('، '))} · ${new Date(x.t).toLocaleString('ar-EG',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}</small><button class="btn or" data-madd="${esc(x.q)}">أضفه كمنتج</button><button class="btn" data-mdone="${esc(k)}">اتوفر</button></div>`).join(''):'لسه مفيش. أي حد يدوّر على صنف مش موجود هيظهر هنا.'}
document.addEventListener('click',e=>{const a=e.target.closest('[data-madd]'),b=e.target.closest('[data-mdone]');
 if(a){editP('');setTimeout(()=>{const i=$('#fNm');if(i)i.value=a.dataset.madd},0)}
 if(b){const L=getLS('missDone',[]);L.push(b.dataset.mdone);setLS('missDone',L);drawMiss()}});
new MutationObserver(()=>enhance()).observe($('#view'),{childList:true});enhance();

/* ---------- AI assistant ---------- */
const SYS=`انت "مساعد Plastix"، مهندس مبيعات في متجر Plastix لتوريدات المصانع في مصر: قطع غيار مكن البلاستيك، السخانات والشمعات (عادي وخزف)، التيفلون (نيتو وفرش وشريط)، الكهرباء والانفرترات والقواطع والحساسات، الهيدروليك، الميكانيكا، المستهلكات (لزق، قطن، تنر، شحم)، الكيماويات، العدد، السلامة، التغليف، وطابعات 3D.
القواعد:
- اتكلم بالعامية المصرية، باحترام وباختصار (3 إلى 6 سطور غالبا). نص عادي من غير جداول ولا نجوم ماركداون.
- قبل ما ترشح أي منتج لازم تستخدم أداة search_products. مترشحش غير منتجات رجعت من الأداة، وبأسعارها زي ما هي. متخترعش أسعار ولا مواصفات ولا مدة توريد.
- اسأل سؤال واحد بس لو محتاج معلومة ضرورية (المقاس، القدرة بالوات، الجهد، نوع الثرموكابل J ولا K، قدرة الموتور، محلي ولا مستورد).
- ساعد العميل فنيا: مثلا قدرة الانفرتر لازم تكون قد قدرة الموتور أو أكبر، التيفلون النيتو ألواح وعمدان للتخريط والجوانات والتيفلون الفرش قماش لفكوك اللحام، الشمعة الخزف أطول عمرا في الحرارة العالية.
- لو الصنف مش موجود: استخدم log_missing باسم الصنف ومواصفاته، وقوله إننا ممكن نوفره، واقترح عليه زرار "اطلب عرض سعر" أو "ابعت قايمة احتياجات مصنعك".
- متضفش حاجة للسلة غير لو العميل طلب صراحة، وساعتها استخدم add_to_cart.
- لو بعت صورة، حدد القطعة الأول وبعدين دوّر عليها.
- في آخر ردك، لو رشحت منتجات، اكتب سطر أخير لوحده بالشكل ده بالظبط: [[id1,id2]] بأرقام المنتجات (من نتايج الأداة بس). لو مفيش ترشيحات متكتبوش.`;
const TOOLS=[
 {name:'search_products',description:'دوّر في كتالوج المتجر. رجّع لحد 8 منتجات بالرقم والاسم والسعر والوحدة والأنواع والمنشأ والتوفر.',inputSchema:{type:'object',properties:{query:{type:'string',description:'كلمات البحث بالعربي'}},required:['query']},
  execute:({query})=>{const R=find(query,8);if(!R.length)return{results:[],note:'مفيش نتايج'};return{results:R.map(p=>({id:p.id,name:p.name,category:catN(p.cat),price:p.quote?'بعرض سعر':p.price,unit:p.unit||'قطعة',options:p.opts?p.opts.map(o=>o.n+': '+o.price+' ج.م'):undefined,origin:p.origin,in_stock:p.quote?'بالطلب':p.stock,fits:p.fit,specs:p.specs}))}}},
 {name:'add_to_cart',description:'ضيف منتج للسلة لما العميل يطلب ده صراحة.',inputSchema:{type:'object',properties:{id:{type:'string'},qty:{type:'number'},option_index:{type:'number',description:'رقم النوع لو للمنتج أنواع، يبدأ من 0'}},required:['id']},
  execute:({id,qty,option_index})=>{const p=byId(id);if(!p)throw new Error('رقم منتج غلط');if(p.quote)return{ok:false,reason:'المنتج ده بعرض سعر، اقترح طلب عرض سعر'};if(!p.stock)return{ok:false,reason:'مش متوفر'};addCart(id,Math.max(1,Math.round(qty||1)),Math.max(0,Math.round(option_index||0)));return{ok:true,cart_items:S.cart.reduce((s,c)=>s+c.qty,0)}}},
 {name:'log_missing',description:'سجّل صنف العميل طلبه ومش موجود عشان الإدارة توفره.',inputSchema:{type:'object',properties:{name:{type:'string'}},required:['name']},execute:({name})=>{logMiss(name,'المساعد');return{ok:true}}}];
const SUG=['محتاج سخان خزف لسلندر قطره 100 مم','إيه الفرق بين التيفلون النيتو والفرش؟','عايز انفرتر لموتور 2 حصان 380 فولت','عندكم شمعات تسخين مستورد؟'];
const msgs=[];let busy=false,att=null,ctl=null;
const btn=document.createElement('button');btn.className='aib';btn.innerHTML='<i><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7z"/></svg></i>اسأل مساعد Plastix';
const pan=document.createElement('section');pan.className='aip';pan.setAttribute('aria-label','مساعد Plastix');
pan.innerHTML=`<div class="hh"><b>مساعد Plastix<small>مهندس مبيعات بالذكاء الاصطناعي، بيدوّر في المنتجات معاك</small></b><button data-aix aria-label="اقفل">×</button></div><div class="aim" id="aiM" aria-live="polite"><div class="bub a">أهلا بيك. قولي المصنع محتاج إيه: اسم القطعة، أو المقاس، أو صوّرها، وأنا أدوّرلك عليها وأقولك المناسب.</div></div><div class="sug" id="aiS">${SUG.map(s=>`<button data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div><div id="aiA"></div><div class="aif"><button class="ph" data-aiph aria-label="ابعت صورة"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></button><textarea id="aiT" rows="1" placeholder="اكتب سؤالك هنا" aria-label="رسالتك"></textarea><button class="snd" data-aisend aria-label="ابعت"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20 4L3 11l6 2 2 6z" transform="scale(-1,1) translate(-24,0)"/></svg></button></div><div class="aiq"><button data-quote="">اطلب عرض سعر</button><button data-supply>ابعت قايمة احتياجات مصنعك</button><button data-aiclear>محادثة جديدة</button></div>`;
document.body.appendChild(btn);document.body.appendChild(pan);
const M=$('#aiM');
const scroll=()=>{M.scrollTop=M.scrollHeight};
function addBub(role,text,img){const b=document.createElement('div');b.className='bub '+(role==='user'?'u':'a');if(img){const i=document.createElement('img');i.src=img;i.alt='';b.appendChild(i)}const s=document.createElement('span');s.textContent=text;b.appendChild(s);M.appendChild(b);scroll();return s}
function showAtt(){const a=$('#aiA');a.innerHTML=att?`<div class="attach"><img src="${att.url}" alt=""><span>صورة جاهزة تتبعت مع رسالتك</span><button class="lk" data-aidel>شيلها</button></div>`:''}
btn.onclick=()=>{pan.classList.add('on');btn.style.display='none';setTimeout(()=>$('#aiT').focus(),50)};
function closeP(){pan.classList.remove('on');btn.style.display=''}
const clean=t=>String(t||'').replace(/\[\[[^\]]*\]\]\s*$/,'').replace(/\[\[[^\]]*$/,'').trim();
async function send(text){text=String(text||'').trim();if(busy||(!text&&!att))return;if(!text)text='إيه القطعة دي؟ وعندكم زيها؟';
 $('#aiS').style.display='none';const a=att;att=null;showAtt();
 addBub('user',text,a&&a.url);msgs.push({role:'user',content:text});
 const out=addBub('assistant','بيفكر…');busy=true;
 const s=await smp();
 if(!s){out.textContent='المساعد مش متاح على الجهاز ده دلوقتي. تقدر تدوّر من البحث فوق، أو تبعت طلب عرض سعر وهنرد عليك.';busy=false;msgs.pop();return}
 const c0=msgs.slice(-12);while(c0.length&&c0[0].role!=='user')c0.shift();const conv=c0.map((m,i)=>i===0?{role:m.role,content:SYS+'\n\nرسالة العميل:\n'+m.content}:m);
 ctl=new AbortController();
 try{const opts={tools:TOOLS,onText:({text})=>{out.textContent=clean(text)||'بيفكر…';scroll()},signal:ctl.signal,cache:false,modelTier:'default'};
  if(a){const lim=await s.limits().catch(()=>({}));if(lim&&lim.images!==false)opts.images=[a.blob]}
  const r=await s(conv,opts);const full=r.text||'';msgs.push({role:'assistant',content:full});out.textContent=clean(full)||'تمام.';
  const m=full.match(/\[\[([^\]]*)\]\]/);if(m){const P=m[1].split(/[\s,،]+/).map(byId).filter(Boolean).slice(0,4);if(P.length){const d=document.createElement('div');d.className='pch';d.innerHTML=P.map(mini).join('');M.appendChild(d)}}
  cartN();scroll()}
 catch(e){out.textContent=e&&e.code==='rate_limited'?'في ضغط على المساعد دلوقتي، جرّب كمان دقيقة.':e&&e.code==='not_granted'?'المساعد محتاج إذن عشان يشتغل. افتح الصفحة تاني ووافق على الإذن.':(e&&e.text?clean(e.text):'حصلت مشكلة، جرّب تاني.');msgs.pop()}
 busy=false}
pan.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
 if(d.aix!==undefined)closeP();
 else if(d.sug)send(d.sug);
 else if(d.aisend!==undefined){const ta=$('#aiT');const v=ta.value;ta.value='';send(v)}
 else if(d.aiph!==undefined)pickImage(async f=>{const blob=await shrink(f);att={blob,url:URL.createObjectURL(blob)};showAtt()});
 else if(d.aidel!==undefined){att=null;showAtt()}
 else if(d.aiclear!==undefined){if(ctl)ctl.abort();msgs.length=0;busy=false;M.innerHTML='<div class="bub a">محادثة جديدة. قولي محتاج إيه.</div>';$('#aiS').style.display=''}
 else if(t.dataset.p||d.quote!==undefined||d.supply!==undefined){if(window.innerWidth<700)closeP()}});
$('#aiT').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();const v=e.target.value;e.target.value='';send(v)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pan.classList.contains('on')&&!document.querySelector('.dlg.on'))closeP()});
})();
