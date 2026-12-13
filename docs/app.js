const R=['C','N','NR','R','RR','RRR','SR','SSR','UR'],W=[30.25,23,17,13,8,5,2.5,1,.25];
const MIN=[0,1000,5000,10000,50000,100000,250000,500000,1500000];
const rankOf=p=>MIN.reduce((a,m,i)=>p>=m?i:a,0);
const $=id=>document.getElementById(id),KEY='chimei-v3';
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
  const [city,town,pop,cc,id,year]=c;return [[p.name,city,town,pop,cc,p.code,id,year],k];
}
function give([c,r]){const id=c.slice(0,3).join('|'),fresh=!S.own[id];
  S.own[id]??={c,n:{}};S.own[id].c=c;S.own[id].n[r]=(S.own[id].n[r]||0)+1;S.p+=fresh?5:1}
function text(cls,s){const e=document.createElement('p');e.className=cls;e.textContent=s;return e}
const jc={},load=u=>jc[u]??=json(u).catch(e=>{delete jc[u];throw e});
const tile=u=>new Promise(res=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>res(i);i.onerror=()=>res(null);i.src=u});
const RAMP=[[46,112,84],[126,164,86],[216,196,112],[166,112,70],[238,232,224]];
async function terrain(cv){
  const [,,town,,cities,pc,id]=cv.c,note=cv.nextSibling;
  try{let rs;
    if(!cities)rs=await load(`data/shapes/${pc}/pref.json`);
    else{const fs=await Promise.all(cities.split(',').map(c=>load(`data/shapes/${pc}/${c}.json`)));rs=town?fs[0][id]:fs.flatMap(f=>Object.values(f).flat())}
    const P=rs.map(r=>r.map(([lon,lat])=>[(lon+180)/360,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2]));
    let x0=1,y0=1,x1=0,y1=0;for(const r of P)for(const [x,y] of r){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
    const W0=480,H0=360,k=Math.min(440/(x1-x0),320/(y1-y0)),ox=(W0-(x1-x0)*k)/2,oy=(H0-(y1-y0)*k)/2;
    const z=Math.max(5,Math.min(14,Math.ceil(Math.log2(k/256)))),n=256*2**z;
    const tx=Math.floor(x0*n/256),ty=Math.floor(y0*n/256),w=(Math.floor(x1*n/256)-tx+1)*256,h=(Math.floor(y1*n/256)-ty+1)*256;
    const off=document.createElement('canvas');off.width=w;off.height=h;const o=off.getContext('2d',{willReadFrequently:true});
    const jobs=[];for(let i=0;i<w/256;i++)for(let j=0;j<h/256;j++)jobs.push(tile(`https://cyberjapandata.gsi.go.jp/xyz/dem_png/${z}/${tx+i}/${ty+j}.png`).then(im=>im&&o.drawImage(im,i*256,j*256)));
    await Promise.all(jobs);
    const img=o.getImageData(0,0,w,h),d=img.data,E=new Float32Array(w*h);
    for(let i=0;i<E.length;i++){const v=d[i*4]*65536+d[i*4+1]*256+d[i*4+2];E[i]=!d[i*4+3]||v===8388608?NaN:(v<8388608?v:v-16777216)/100}
    const path=new Path2D();for(const r of P){r.forEach(([x,y],i)=>path[i?'lineTo':'moveTo'](ox+(x-x0)*k,oy+(y-y0)*k));path.closePath()}
    const g=cv.getContext('2d');cv.width=W0;cv.height=H0;
    const m=document.createElement('canvas');m.width=W0;m.height=H0;const mg=m.getContext('2d',{willReadFrequently:true});mg.fill(path,'evenodd');
    const mask=mg.getImageData(0,0,W0,H0).data;let lo=1e9,hi=-1e9;
    for(let y=0;y<H0;y++)for(let x=0;x<W0;x++)if(mask[(y*W0+x)*4+3]){const e=E[Math.floor((y0+(y-oy)/k)*n-ty*256)*w+Math.floor((x0+(x-ox)/k)*n-tx*256)];if(e===e){lo=Math.min(lo,e);hi=Math.max(hi,e)}}
    const span=Math.max(hi-lo,5),relief=8*2**(14-z)/Math.max(1,span/100);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,e=E[i];let c=[150,170,172];
      if(e===e){const t=Math.max(0,Math.min(3.999,(e-lo)/span*4)),j=t|0,a=E[i-w-1],b=E[i+w+1];
        const sh=a===a&&b===b?Math.max(.55,Math.min(1.4,1+(b-a)*relief/400*(14/z))):1;
        c=RAMP[j].map((v,q)=>(v+(RAMP[j+1][q]-v)*(t-j))*sh)}
      d.set([...c,255],i*4)}
    o.putImageData(img,0,0);
    g.fillStyle='rgba(0,0,0,.35)';g.translate(6,10);g.fill(path,'evenodd');g.translate(-6,-10);
    g.save();g.clip(path,'evenodd');g.drawImage(off,ox-(x0*n-tx*256)*k/n,oy-(y0*n-ty*256)*k/n,w*k/n,h*k/n);g.restore();
    if(town){g.strokeStyle='#263b38';g.lineWidth=2;g.stroke(path)}
    note.textContent=hi<lo?'標高データなし':`標高 ${Math.round(lo)}〜${Math.round(hi)}m`;
  }catch(e){console.error(e);note.textContent='地形を表示できません'}
}
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){seen.unobserve(e.target);terrain(e.target)}}));
function card(c,r,count){const [pref,city,town,pop,,,,year]=c,d=document.createElement('div');d.className='card '+R[r];
  const m=document.createElement('canvas');m.className='shape';m.c=c;m.width=480;m.height=360;m.setAttribute('role','img');m.setAttribute('aria-label',(town||city||pref)+'の地形');seen.observe(m);
  d.append(m,text('sub',''),text('rank',R[r]+(count?`　${count}枚`:'')),text('name',town||city||pref),text('sub',town?`${pref}・${city}`:city?pref:''),text('pop',`人口 ${pop.toLocaleString()}人（${year}年）`));return d}
function status(){$('status').textContent=`所持ポイント ${S.p}p　／　町丁・字等 ${index.towns.toLocaleString()}件を収録`;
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
