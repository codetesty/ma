let U,DEPTS=[],cur='dash';const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isAdmin=()=>U.role==='admin',dn=id=>(DEPTS.find(d=>d.id==id)||{}).department_name||'-';
const scope=l=>isAdmin()?l:l.filter(x=>x.department_id==U.department_id);
const today=()=>new Date().toISOString().slice(0,10),nm=(L,id,k)=>(L.find(x=>x.id==id)||{})[k]||'-';
const log=(a,t)=>DB.add('audit',{user:U.username,action:a,target:t,at:new Date().toLocaleString('ar')});
const E={employees:{t:'الموظفون',dep:1,f:[['full_name','الاسم الكامل','text',1],['national_id','الرقم الوطني','text'],['job_title','المسمى الوظيفي','text'],['phone','الهاتف','text'],['workplace','مكان العمل','text'],['hire_date','تاريخ التعيين','date'],['notes','ملاحظات','text']]},
assets:{t:'المواد والأجهزة',dep:1,f:[['item_name','الاسم','text',1],['item_type','النوع','select',['جهاز','مادة']],['serial_number','الرقم التسلسلي','text'],['model','الطراز','text'],['status','الحالة','select',['متاح','مُسلَّم','تالف']]]},
departments:{t:'الدوائر',f:[['department_name','اسم الدائرة','text',1],['description','الوصف','text']]},
users:{t:'المستخدمون',dep:1,f:[['username','اسم المستخدم','text',1],['password','كلمة المرور (اتركها فارغة للإبقاء)','password'],['full_name','الاسم الكامل','text'],['role','الدور','select',['supervisor','admin']],['is_active','فعّال (1) / معطّل (0)','select',['1','0']]]}};
const NAV=[['dash','لوحة التحكم'],['employees','الموظفون'],['assets','المواد والأجهزة'],['assign','سندات التسليم'],['reports','التقارير'],['departments','الدوائر',1],['users','المستخدمين',1],['backup','النسخ الاحتياطي والسجل',1]];
(async()=>{await DB.open();U=await DB.get('users',sessionStorage.getItem('uid')||0);if(!U||String(U.is_active)==='0')return location='index.html';
DEPTS=await DB.all('departments');$('#who').textContent=U.full_name||U.username;$('#role').textContent=isAdmin()?'مدير النظام':'مسؤول دائرة: '+dn(U.department_id);go('dash')})();
function logout(){sessionStorage.clear();location='index.html'}
function go(k){cur=k;$('#nav').innerHTML=NAV.filter(n=>!n[2]||isAdmin()).map(n=>`<a class="${n[0]==k?'on':''}" onclick="go('${n[0]}')">${n[1]}</a>`).join('');({dash,assign,reports,backup}[k]||(()=>list(k)))()}
async function dash(){const e=scope(await DB.all('employees')),a=scope(await DB.all('assets')),n=s=>a.filter(x=>x.status===s).length;
$('#main').innerHTML=`<h2>لوحة التحكم</h2><div class="cards">${[['الموظفون',e.length],['إجمالي المواد',a.length],['متاح',n('متاح')],['مُسلَّم',n('مُسلَّم')],['تالف',n('تالف')]].map(([l,v])=>`<div class="card"><b>${v}</b>${l}</div>`).join('')}</div>`}
async function list(name){const c=E[name];let rows=await DB.all(name);if(c.dep)rows=scope(rows);const f=c.f.filter(x=>x[2]!=='password').slice(0,5);
$('#main').innerHTML=`<div class="bar"><h2>${c.t}</h2><input placeholder="بحث..." onkeyup="flt(this.value)"><button onclick="openForm('${name}')">إضافة</button></div>
<div class="wrap"><table><tr>${f.map(x=>`<th>${x[1].split(' (')[0]}</th>`).join('')}${c.dep&&name!=='users'||name==='users'?'<th>الدائرة</th>':''}<th></th></tr>
${rows.map(r=>`<tr>${f.map(x=>`<td>${esc(r[x[0]])}</td>`).join('')}${c.dep?`<td>${dn(r.department_id)}</td>`:''}<td><button class="sec" onclick="openForm('${name}',${r.id})">تعديل</button>${name==='users'?'':`<button class="red" onclick="del('${name}',${r.id})">حذف</button>`}</td></tr>`).join('')||'<tr><td>لا توجد بيانات بعد. اضغط «إضافة».</td></tr>'}</table></div>`}
function flt(v){document.querySelectorAll('tr:not(:first-child)').forEach(r=>r.style.display=r.textContent.includes(v)?'':'none')}
async function openForm(name,id){const c=E[name],r=id?await DB.get(name,id):{};
let h=`<form onsubmit="save(event,'${name}',${id||0})"><h3>${id?'تعديل':'إضافة'} — ${c.t}</h3>`;
c.f.forEach(([k,l,t,o])=>{h+=`<label>${l}</label>`+(t==='select'?`<select name="${k}">${o.map(x=>`<option ${x==r[k]?'selected':''}>${x}</option>`).join('')}</select>`:`<input name="${k}" type="${t}" value="${t==='password'?'':esc(r[k])}" ${o===1?'required':''}>`)});
if(c.dep&&isAdmin())h+=`<label>الدائرة</label><select name="department_id">${name==='users'?'<option value="">— بدون —</option>':''}${DEPTS.map(d=>`<option value="${d.id}" ${d.id==r.department_id?'selected':''}>${esc(d.department_name)}</option>`).join('')}</select>`;
$('#dlg').innerHTML=h+`<div class="acts"><button>حفظ</button><button type="button" class="sec" onclick="dlg.close()">إلغاء</button></div></form>`;$('#dlg').showModal()}
async function save(ev,name,id){ev.preventDefault();const c=E[name],fd=Object.fromEntries(new FormData(ev.target));let r=id?await DB.get(name,id):{};
c.f.forEach(([k,,t])=>{if(t!=='password')r[k]=fd[k]});
if(c.dep)r.department_id=isAdmin()?(fd.department_id?+fd.department_id:null):U.department_id;
if(name==='employees'||name==='assets'){if(!r.department_id)return alert('اختر الدائرة (أنشئ دائرة أولاً من قائمة الدوائر)')}
if(name==='users'){if(!id&&!fd.password)return alert('أدخل كلمة المرور');if(!id&&(await DB.all('users')).some(u=>u.username===r.username))return alert('اسم المستخدم مستخدم مسبقاً');
if(r.role==='supervisor'&&!r.department_id)return alert('اختر دائرة للمسؤول');if(fd.password){r.salt=newSalt();r.password_hash=hashPw(r.salt,fd.password)}}
await DB.put(name,r);await log(id?'تعديل':'إضافة',c.t+': '+(r.full_name||r.item_name||r.department_name||r.username));
dlg.close();if(name==='departments')DEPTS=await DB.all('departments');go(cur)}
async function del(name,id){if(!confirm('تأكيد الحذف؟'))return;const a=await DB.all('assignments');
if(name==='employees'&&a.some(x=>x.employee_id==id&&!x.return_date))return alert('لدى الموظف عُهَد غير مُعادة');
if(name==='assets'&&a.some(x=>x.asset_id==id&&!x.return_date))return alert('المادة مُسلَّمة حالياً');
if(name==='departments'&&[...await DB.all('employees'),...await DB.all('assets'),...await DB.all('users')].some(x=>x.department_id==id))return alert('الدائرة مرتبطة ببيانات');
await DB.del(name,id);await log('حذف',E[name].t+' #'+id);if(name==='departments')DEPTS=await DB.all('departments');go(cur)}
async function assign(){const [as,em,it]=await Promise.all([DB.all('assignments'),DB.all('employees'),DB.all('assets')]);
$('#main').innerHTML=`<div class="bar"><h2>سندات التسليم</h2><input placeholder="بحث..." onkeyup="flt(this.value)"><button onclick="newAssign()">سند جديد</button></div><div class="wrap"><table><tr><th>الموظف</th><th>المادة</th><th>تاريخ التسليم</th><th>تاريخ الإرجاع</th><th>الحالة عند الاستلام</th><th></th></tr>
${scope(as).sort((a,b)=>b.id-a.id).map(a=>`<tr><td>${esc(nm(em,a.employee_id,'full_name'))}</td><td>${esc(nm(it,a.asset_id,'item_name'))}</td><td>${a.assigned_date}</td><td>${a.return_date||'—'}</td><td>${esc(a.condition_on_receipt)}</td><td><button class="sec" onclick="printA(${a.id})">طباعة</button>${a.return_date?'':`<button onclick="ret(${a.id})">إرجاع</button>`}</td></tr>`).join('')||'<tr><td>لا توجد سندات بعد.</td></tr>'}</table></div>`}
async function newAssign(){const em=scope(await DB.all('employees')),it=scope(await DB.all('assets')).filter(x=>x.status==='متاح');
if(!em.length||!it.length)return alert('يلزم وجود موظف ومادة بحالة «متاح» في الدائرة نفسها');
$('#dlg').innerHTML=`<form onsubmit="saveA(event)"><h3>سند تسليم جديد</h3><label>الموظف</label><select name="e">${em.map(x=>`<option value="${x.id}">${esc(x.full_name)} (${dn(x.department_id)})</option>`).join('')}</select>
<label>المادة</label><select name="a">${it.map(x=>`<option value="${x.id}">${esc(x.item_name)} ${esc(x.serial_number)} (${dn(x.department_id)})</option>`).join('')}</select>
<label>تاريخ التسليم</label><input type="date" name="d" value="${today()}" required><label>الحالة عند الاستلام</label><input name="c" value="جيدة"><label>ملاحظات</label><input name="n">
<div class="acts"><button>حفظ</button><button type="button" class="sec" onclick="dlg.close()">إلغاء</button></div></form>`;$('#dlg').showModal()}
async function saveA(ev){ev.preventDefault();const f=Object.fromEntries(new FormData(ev.target)),e=await DB.get('employees',f.e),a=await DB.get('assets',f.a);
if(e.department_id!=a.department_id)return alert('الموظف والمادة من دائرتين مختلفتين');a.status='مُسلَّم';await DB.put('assets',a);
await DB.add('assignments',{employee_id:e.id,asset_id:a.id,department_id:e.department_id,assigned_date:f.d,assigned_by:U.id,return_date:'',condition_on_receipt:f.c,notes:f.n});
await log('تسليم',a.item_name+' ← '+e.full_name);dlg.close();go('assign')}
async function ret(id){if(!confirm('تسجيل إرجاع المادة؟'))return;const a=await DB.get('assignments',id),s=await DB.get('assets',a.asset_id);a.return_date=today();s.status='متاح';
await DB.put('assignments',a);await DB.put('assets',s);await log('إرجاع',s.item_name);go('assign')}
async function printA(id){const a=await DB.get('assignments',id),e=await DB.get('employees',a.employee_id),s=await DB.get('assets',a.asset_id),by=await DB.get('users',a.assigned_by);
$('#print').innerHTML=`<h1 style="text-align:center">سند تسليم عهدة رقم ${a.id}</h1><table><tr><th>الموظف</th><td>${esc(e.full_name)}</td><th>الرقم الوطني</th><td>${esc(e.national_id)}</td></tr><tr><th>الدائرة</th><td>${dn(a.department_id)}</td><th>المسمى</th><td>${esc(e.job_title)}</td></tr>
<tr><th>المادة</th><td>${esc(s.item_name)}</td><th>الرقم التسلسلي</th><td>${esc(s.serial_number)}</td></tr><tr><th>تاريخ التسليم</th><td>${a.assigned_date}</td><th>الحالة</th><td>${esc(a.condition_on_receipt)}</td></tr><tr><th>ملاحظات</th><td colspan="3">${esc(a.notes)}</td></tr></table>
<p>أقرّ باستلام المادة أعلاه وبالمحافظة عليها وإعادتها عند الطلب.</p><p style="margin-top:3rem">توقيع المستلم: ____________ &nbsp;&nbsp;&nbsp; المسؤول: ${esc(by&&by.full_name)} ____________</p>`;print()}
async function reports(){const [em,it,as]=await Promise.all([DB.all('employees'),DB.all('assets'),DB.all('assignments')]),ds=isAdmin()?DEPTS:DEPTS.filter(d=>d.id==U.department_id);
const open=scope(as).filter(a=>!a.return_date);
$('#main').innerHTML=`<div class="bar"><h2>التقارير</h2><button onclick="print()">طباعة / حفظ PDF</button><button class="sec" onclick="csv()">تصدير الجرد CSV (Excel)</button></div>
<h3>جرد الدوائر</h3><div class="wrap"><table><tr><th>الدائرة</th><th>الموظفون</th><th>المواد</th><th>متاح</th><th>مُسلَّم</th><th>تالف</th></tr>${ds.map(d=>{const a=it.filter(x=>x.department_id==d.id);return`<tr><td>${esc(d.department_name)}</td><td>${em.filter(x=>x.department_id==d.id).length}</td><td>${a.length}</td><td>${a.filter(x=>x.status==='متاح').length}</td><td>${a.filter(x=>x.status==='مُسلَّم').length}</td><td>${a.filter(x=>x.status==='تالف').length}</td></tr>`}).join('')}</table></div>
<h3>العُهَد المسلَّمة حالياً</h3><div class="wrap"><table><tr><th>الدائرة</th><th>الموظف</th><th>المادة</th><th>الرقم التسلسلي</th><th>التاريخ</th></tr>${open.map(a=>`<tr><td>${dn(a.department_id)}</td><td>${esc(nm(em,a.employee_id,'full_name'))}</td><td>${esc(nm(it,a.asset_id,'item_name'))}</td><td>${esc(nm(it,a.asset_id,'serial_number'))}</td><td>${a.assigned_date}</td></tr>`).join('')||'<tr><td>لا توجد عُهَد مسلَّمة.</td></tr>'}</table></div>`;
window._rep=open.map(a=>[dn(a.department_id),nm(em,a.employee_id,'full_name'),nm(it,a.asset_id,'item_name'),nm(it,a.asset_id,'serial_number'),a.assigned_date])}
function csv(){const rows=[['الدائرة','الموظف','المادة','الرقم التسلسلي','تاريخ التسليم'],...window._rep];
dl('\ufeff'+rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n'),'inventory.csv','text/csv')}
function dl(txt,name,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=name;a.click()}
async function backup(){const lg=(await DB.all('audit')).reverse().slice(0,100);
$('#main').innerHTML=`<h2>النسخ الاحتياطي</h2><div class="bar"><button onclick="exp()">تصدير نسخة JSON</button><label style="margin:0">استعادة نسخة: <input type="file" accept=".json" onchange="imp(this)"></label></div>
<h3>سجل العمليات (آخر 100)</h3><div class="wrap"><table><tr><th>الوقت</th><th>المستخدم</th><th>العملية</th><th>التفاصيل</th></tr>${lg.map(l=>`<tr><td>${esc(l.at)}</td><td>${esc(l.user)}</td><td>${esc(l.action)}</td><td>${esc(l.target)}</td></tr>`).join('')}</table></div>`}
const STORES=['departments','users','employees','assets','assignments','audit'];
async function exp(){const o={};for(const s of STORES)o[s]=await DB.all(s);dl(JSON.stringify(o),'backup-'+today()+'.json','application/json')}
async function imp(i){const f=i.files[0];if(!f||!confirm('ستُستبدل كل البيانات الحالية. متابعة؟'))return;try{const o=JSON.parse(await f.text());
for(const s of STORES){await DB.clear(s);for(const r of o[s]||[])await DB.put(s,r)}alert('تمت الاستعادة');location.reload()}catch(x){alert('ملف غير صالح')}}
