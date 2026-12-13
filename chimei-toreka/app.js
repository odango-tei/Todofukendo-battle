const R=['C','N','NR','R','RR','RRR','SR','SSR','UR'],W=[30.25,23,17,13,8,5,2.5,1,.25];
const MIN=[0,1000,5000,10000,50000,100000,250000,500000,1500000];
const rankOf=p=>MIN.reduce((a,m,i)=>p>=m?i:a,0);
const $=id=>document.getElementById(id),KEY='chimei-v2';
let index,S={p:0,own:{}},busy=false;const files={};
try{S=JSON.parse(localStorage.getItem(KEY))||S}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{alert('保存できません。ブラウザの設定を確認してください。')}};
const json=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);return r.json()};
const total=r=>index.prefs.reduce((s,p)=>s+p.n[r],0);
async function draw(){
  let v=Math.random()*100,r=8;while(r>0&&(v-=W[r])>=0)r--;
  let k=r;while(k>=0&&!total(k))k--;if(k<0){k=r;while(!total(k))k++}
  let t=Math.random()*total(k);const p=index.prefs.find(p=>(t-=p.n[k])<0);
  files[p.code]??=await json(`data/${p.code}.json`);
  const a=files[p.code].filter(c=>rankOf(c[2])===k),c=a[Math.random()*a.length|0];
  return [[p.name,...c],k];
}
function give([c,r]){const id=c.slice(0,3).join('|'),fresh=!S.own[id];
  S.own[id]??={c,n:{}};S.own[id].c=c;S.own[id].n[r]=(S.own[id].n[r]||0)+1;S.p+=fresh?5:1}
function text(cls,s){const e=document.createElement('p');e.className=cls;e.textContent=s;return e}
const geo={};
async function terrain(box){
  const [pref,city,town]=box.c;
  try{const q=pref+city+town;
    geo[q]??=(await json('https://msearch.gsi.go.jp/address-search/AddressSearch?q='+encodeURIComponent(q)))[0].geometry.coordinates;
    const [lon,lat]=geo[q],z=town?14:city?11:8,n=2**z,x=(lon+180)/360*n,y=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*n;
    for(const [layer,cls] of [['relief',''],['hillshademap','s']])for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
      const im=new Image(),tx=Math.floor(x)+i,ty=Math.floor(y)+j;im.className=cls;im.alt='';im.onerror=()=>im.remove();
      im.style.transform=`translate(${(tx-x)*256}px,${(ty-y)*256}px)`;im.src=`https://cyberjapandata.gsi.go.jp/xyz/${layer}/${z}/${tx}/${ty}.png`;box.append(im)}
  }catch{box.textContent='地形図を取得できません'}
}
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){seen.unobserve(e.target);terrain(e.target)}}));
function card(c,r,count){const [pref,city,town,pop]=c,d=document.createElement('div');d.className='card '+R[r];
  const m=document.createElement('div');m.className='map';m.c=c;seen.observe(m);
  d.append(m,text('rank',R[r]+(count?`　${count}枚`:'')),text('name',town||city||pref),text('sub',town?`${pref}・${city}`:city?pref:''),text('pop',`人口 ${pop.toLocaleString()}人`));return d}
function status(){$('status').textContent=`所持ポイント ${S.p}p　／　収録 ${R.reduce((s,_,i)=>s+total(i),0).toLocaleString()}件`;
  $('b1').disabled=busy;$('b10').disabled=busy||S.p<200}
function pack(n){$('list').replaceChildren();$('tools').hidden=true;
  const b=document.createElement('button');b.className='pack';b.textContent='地名パック';$('stage').replaceChildren(b);b.focus();
  b.onclick=async()=>{if(busy||(n>1&&S.p<200))return;busy=true;status();b.classList.add('open');
    try{const got=[];for(let i=0;i<n;i++)got.push(await draw());
      if(n>1)S.p-=200;got.forEach(give);save();await new Promise(f=>setTimeout(f,500));
      const g=document.createElement('div');g.className=n>1?'grid':'one';got.forEach(([c,r])=>g.append(card(c,r)));$('stage').replaceChildren(g);
    }catch{b.classList.remove('open');alert('データを読み込めません。通信を確認してもう一度開封してください。')}
    busy=false;status()}}
function collection(){if(busy)return;$('stage').replaceChildren();$('tools').hidden=false;const L=$('list'),f=$('filter').value;L.replaceChildren();
  Object.values(S.own).flatMap(o=>Object.keys(o.n).filter(r=>o.n[r]>0&&(f===''||f===r)).map(r=>[o,+r])).sort((a,b)=>b[1]-a[1]||b[0].c[3]-a[0].c[3]).forEach(([o,r])=>{
    const w=document.createElement('div');w.append(card(o.c,r,o.n[r]));
    if(r<8&&o.n[r]>1){const b=document.createElement('button');b.textContent=`融合して${R[r+1]}にする`;b.style.width='100%';
      b.onclick=()=>{o.n[r]-=2;o.n[r+1]=(o.n[r+1]||0)+1;save();collection()};w.append(b)}
    L.append(w)});
  if(!L.children.length)L.textContent='該当するカードがありません。'}
$('filter').append(new Option('すべてのランク',''),...R.map((n,i)=>new Option(n,i)).reverse());
$('filter').onchange=collection;$('bc').onclick=collection;$('b1').onclick=()=>pack(1);$('b10').onclick=()=>pack(10);
$('exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='chimei-backup.json';a.click()};
$('imp').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(typeof d.p!=='number'||!d.own)throw 0;S=d;save();status();collection()}catch{alert('バックアップのファイルではありません。')}e.target.value=''};
json('data/index.json').then(i=>{index=i;$('source').textContent='人口：'+i.source;status();pack(1)}).catch(()=>{$('status').textContent='データがありません。GitHub Actionsの実行結果を確認してください。'});
