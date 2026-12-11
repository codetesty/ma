const DB={d:null,
open(){return new Promise((ok,no)=>{const r=indexedDB.open('custody_db',1);
r.onupgradeneeded=e=>['departments','users','employees','assets','assignments','audit'].forEach(n=>e.target.result.createObjectStore(n,{keyPath:'id',autoIncrement:true}));
r.onsuccess=e=>{this.d=e.target.result;ok()};r.onerror=()=>no(r.error)})},
tx(n,m,f){return new Promise((ok,no)=>{const t=this.d.transaction(n,m),q=f(t.objectStore(n));t.oncomplete=()=>ok(q.result);t.onerror=()=>no(t.error)})},
all(n){return this.tx(n,'readonly',s=>s.getAll())},get(n,id){return this.tx(n,'readonly',s=>s.get(+id))},
put(n,o){return this.tx(n,'readwrite',s=>s.put(o))},del(n,id){return this.tx(n,'readwrite',s=>s.delete(+id))},
clear(n){return this.tx(n,'readwrite',s=>s.clear())},add(n,o){return this.tx(n,'readwrite',s=>s.add(o))}};
function sha256(ascii){function rr(v,a){return(v>>>a)|(v<<(32-a))}
var mp=Math.pow,mw=mp(2,32),i,j,result='',words=[],abl=ascii.length*8,hash=[],k=[],pc=0,ic={};
for(var c=2;pc<64;c++){if(!ic[c]){for(i=0;i<313;i+=c)ic[i]=c;hash[pc]=(mp(c,.5)*mw)|0;k[pc++]=(mp(c,1/3)*mw)|0}}
ascii+='\x80';while(ascii.length%64-56)ascii+='\x00';
for(i=0;i<ascii.length;i++){j=ascii.charCodeAt(i);words[i>>2]|=j<<((3-i)%4)*8}
words[words.length]=((abl/mw)|0);words[words.length]=abl;
for(j=0;j<words.length;){var w=words.slice(j,j+=16),oh=hash;hash=hash.slice(0,8);
for(i=0;i<64;i++){var w15=w[i-15],w2=w[i-2],a=hash[0],e=hash[4];
var t1=hash[7]+(rr(e,6)^rr(e,11)^rr(e,25))+((e&hash[5])^((~e)&hash[6]))+k[i]+(w[i]=(i<16)?w[i]:(w[i-16]+(rr(w15,7)^rr(w15,18)^(w15>>>3))+w[i-7]+(rr(w2,17)^rr(w2,19)^(w2>>>10)))|0);
var t2=(rr(a,2)^rr(a,13)^rr(a,22))+((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));
hash=[(t1+t2)|0].concat(hash);hash[4]=(hash[4]+t1)|0}
for(i=0;i<8;i++)hash[i]=(hash[i]+oh[i])|0}
for(i=0;i<8;i++)for(j=3;j+1;j--){var b=(hash[i]>>(j*8))&255;result+=((b<16)?0:'')+b.toString(16)}return result}
const hashPw=(salt,pw)=>sha256(unescape(encodeURIComponent(salt+pw)));
const newSalt=()=>Array.from(crypto.getRandomValues(new Uint8Array(8))).join('');
async function seed(){if(!(await DB.all('users')).length){const s=newSalt();
await DB.add('users',{username:'admin',salt:s,password_hash:hashPw(s,'admin123'),full_name:'مدير النظام',role:'admin',department_id:null,is_active:'1'})}}
