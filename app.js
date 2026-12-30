'use strict';
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
function el(tag,txt,cls){
 const node=document.createElement(tag);
 if(txt)node.textContent=txt;
 if(cls)node.className=cls;
 return node;
}
function pic(src,alt,lazy=true){
 const img=el('img');img.alt=alt;if(lazy)img.loading='lazy';img.src=src;return img;
}
function button(label,fn,group){
 const b=el('button',label);b.onclick=fn;group.append(b);return b;
}
function options(target,items,action,init=0){
 const group=$(target);
 const buttons=items.map((item,i)=>button(item,()=>choose(i),group));
 function choose(index){buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===index));action(index)}
 choose(init);
 return buttons;
}
const root=document.documentElement,theme=$('#theme');
function themeIcon(){
 const dark=root.dataset.theme!=='light';
 theme.innerHTML='<svg viewBox="0 0 24 24">'+(dark?'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>':'<path d="M20 16A10 10 0 0 1 8 4a9.5 9.5 0 1 0 12 12Z"/>')+'</svg>';
 theme.title=dark?'Light theme':'Dark theme';theme.setAttribute('aria-label',theme.title)
}
themeIcon();theme.onclick=()=>{root.dataset.theme=root.dataset.theme==='light'?'dark':'light';try{localStorage.loopEditTheme=root.dataset.theme}catch{}themeIcon()};
function menu(open){$('#links').classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',open)}
$('#menu').onclick=()=>menu(!$('#links').classList.contains('open'));
$('nav').addEventListener('click',e=>{if(e.target.closest('a'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
const links=all('#links a');
function current(){
 let index=links.findLastIndex(a=>$(a.hash).getBoundingClientRect().top<130);
 if(innerHeight+scrollY>=root.scrollHeight-3)index=links.length-1;
 links.forEach((a,i)=>a.classList.toggle('active',index===i));
}
addEventListener('scroll',current,{passive:true});current();
function split(item,from='Input',to='LoopEdit',position=50){
 const box=el('div',null,'split'),left=pic(item.images[from],from,false),right=pic(item.images[to],to,false);
 left.className='left';const divider=el('div',null,'line');
 divider.innerHTML='<svg viewBox="0 0 36 36"><path d="m14 13-5 5 5 5m8-10 5 5-5 5" fill="none" stroke="#111824" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const range=el('input');range.type='range';range.value=position;range.setAttribute('aria-label',item.title+' — drag to compare '+from+' and '+to);
 const a=el('span',from,'before'),b=el('span',to,'after');
 function update(){
 box.style.setProperty('--cut',range.value+'%');
 a.hidden=range.value<(from.length>8?36:22);b.hidden=range.value>74;
 }
 range.oninput=update;update();box.append(right,left,divider,a,b,range);return box;
}
for(const [item,start,end,pos] of [
 [GALLERY.find(x=>x.key==='b007'),'pink heart','ruby heart',45],
 [ARC.show.find(x=>x.n===12),'white wolf','pen and ink',50],
 [GALLERY.find(x=>x.key==='d03'),'mountain valley','hot air balloons',47]
]){
 const fig=el('figure'),cap=el('figcaption');cap.append(start+'  →  ',el('strong',end));
 fig.append(split(item,'Input','LoopEdit',pos),cap);$('#hero').append(fig)
}
const hero=$('#hero'),slides=all('#hero figure');
const dots=slides.map((fig,i)=>{
 const dot=button('',()=>hero.scrollTo({left:fig.offsetLeft-slides[0].offsetLeft}),$('#dots'));
 dot.setAttribute('aria-label',fig.textContent);dot.setAttribute('aria-pressed',i===0);return dot
});
hero.onscroll=()=>dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',Math.round(hero.scrollLeft/(slides[1].offsetLeft-slides[0].offsetLeft))===i));
const video=$('video');
function playAt(t){video.currentTime=t;video.play().catch(()=>video.focus())}
$('#watch').onclick=()=>{$('#video').scrollIntoView();playAt(0)};
for(const [t,label] of [[0,'Edits'],[5,'Butterfly'],[11.3,'Four loops'],[27,'Localization'],[34,'Drift'],[41,'Scatter'],[48,'Comparison'],[53,'Speed']]){
 button('0:'+String(Math.floor(t)).padStart(2,'0')+'  '+label,()=>playAt(t),$('#chapters'))
}
const modal=$('dialog'),view=$('#view');
function launch(label,content,desc,large=false){
 $('dialog h3').textContent=label;view.replaceChildren(content);$('#description').textContent=desc;
 $('#browse').hidden=large;modal.classList.toggle('large',large);if(!modal.open)modal.showModal()
}
$('#framework').onclick=()=>{
 const im=pic('assets/method.png','Framework overview',false);im.onclick=()=>im.classList.toggle('zoom');
 launch('LoopEdit framework',im,'Click the figure to zoom.',true)
};
let list=[],index=0;
function browse(collection,i){
 list=collection;index=(i+list.length)%list.length;
 const {item,from='Input',to='LoopEdit'}=list[index];
 launch(item.title,split(item,from,to),item.id==null?item.prompt:[item.prompt+(item.custom?' · Custom prompt':''),setName(item.dataset||'PIE-Bench')+' '+item.id+(item.turn?' · turn '+item.turn:''),'LoopEdit seed '+item.seed].join(' · '));
 $('#browse').hidden=list.length===1;
 $('#browse span').textContent=(index+1)+' / '+list.length;
}
$('#prev').onclick=()=>browse(list,index-1);$('#next').onclick=()=>browse(list,index+1);
$('#close').onclick=()=>modal.close();modal.onclick=e=>{
 if(e.target!==modal)return;
 const r=modal.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
};
modal.onkeydown=e=>{if(e.target.tagName==='INPUT'||$('#browse').hidden)return;
 if(e.key==='ArrowLeft')$('#prev').click();if(e.key==='ArrowRight')$('#next').click()};
const setName=s=>({'PIE-custom':'PIE custom','EmuEdit':'Emu Edit'}[s]||s);
const dataset=$('#dataset'),cats=['All','Add','Remove','Replace','Color','Material','Style','Scene','Expression'];
for(const name of [...new Set(GALLERY.map(r=>r.dataset))].sort())dataset.add(new Option(setName(name),name));
const pinned=['a05','d48','d32','a04','c13','e17','c37','d09','h08','d21','c03','m020','a24','a11','d03','q0077','m013','show52','h031','p9240','clown','show22','lamp','b011','p8241','q0151','p9128','q0144','q0037'];
const rank=item=>pinned.includes(item.key)?pinned.indexOf(item.key):(item.priority||100)+20;
const ordered=GALLERY.filter(r=>!r.motionOnly).sort((a,b)=>rank(a)-rank(b));
let selected=[],limit=12,category=0;
function renderGallery(reset=true){
 const target=$('#tiles');
 if(reset){
   target.replaceChildren();limit=0;
   const group=ordered.filter(r=>!dataset.value||r.dataset===dataset.value);
   all('#filters button').forEach((b,i)=>{b.disabled=i!==0&&!group.some(r=>r.category===cats[i])});
   selected=group.filter(r=>!category||r.category===cats[category]).map(item=>({item}));
 }
 const next=Math.min(limit+12,selected.length);
 selected.slice(limit,next).forEach(({item},i)=>{
   const n=limit+i,b=button('',()=>browse(selected,n),target);
   b.append(pic(item.images.LoopEdit,''),pic(item.images.Input,''),el('span',item.title));
   b.title='Open comparison · '+setName(item.dataset)
 });
 limit=next;$('#more').hidden=limit>=selected.length;
 $('#count').textContent=limit+' / '+selected.length+' edits';
}
const filterButtons=options('#filters',cats,i=>{category=i;renderGallery()});
dataset.onchange=()=>filterButtons[0].click();
$('#more').onclick=()=>renderGallery(false);

// The red window is an inspection tool. Every crop uses the same source coordinates.
function inspected(host,item,keys,region){
 host.scrollLeft=0;
 const [x,y,w]=region;
 host.replaceChildren();
 function position(l,t){
   host.style.setProperty('--x',Math.max(0,Math.min(512-w,l))/512*100+'%');
   host.style.setProperty('--y',Math.max(0,Math.min(512-w,t))/512*100+'%')
 }
 position(x,y);host.style.setProperty('--size',w/512*100+'%');
 host.style.setProperty('--mag',512/w);
 const series=keys.map(k=>({item,from:k==='LoopEdit'?'Input':k}));
 keys.forEach((k,i)=>{
   const panel=el('figure',null,k==='LoopEdit'?'ours':'');
   const label=el('figcaption',k),full=el('div',null,'focus'),crop=el('button',null,'crop');
   crop.setAttribute('aria-label','Compare '+k+' with '+(k==='LoopEdit'?'input':'LoopEdit'));
   crop.onclick=()=>browse(series,i);
   crop.append(pic(item.images[k],''));full.append(pic(item.images[k],k),el('i'));
   function move(e){
     const box=full.getBoundingClientRect();
     position(512*(e.clientX-box.left)/box.width-w/2,512*(e.clientY-box.top)/box.height-w/2)
   }
   full.onpointerdown=e=>{full.setPointerCapture(e.pointerId);move(e)};
   full.onpointermove=e=>{if(full.hasPointerCapture(e.pointerId))move(e)};
   full.ondblclick=()=>position(x,y);
   panel.append(label,full,crop);host.append(panel)
 })
}
const regions={silver:[208,120,165],clown:[114,85,177],compare17:[120,105,228],compare6:[282,180,210],laugh:[239,64,162],moon:[230,91,201],bunny:[148,100,186],lamp:[155,55,194],astronaut:[119,0,205],umbrella:[78,0,202],tie:[190,365,141]};
const compare=GALLERY.filter(r=>Object.keys(r.images).length>2).map(r=>{
 const other=r.dataset==='PIE-Bench'&&ARC.compare.find(a=>a.id===r.id&&a.seed===r.seed);
 return {...r,images:{...other?.images,...r.images}};
});
compare.push({...ARC.compare[0],key:'tie',title:'Give the tie black and yellow stripes'});
compare.sort((a,b)=>Object.keys(regions).indexOf(a.key)-Object.keys(regions).indexOf(b.key));
let method='FlowEdit';
function compareCase(i){
 const item=compare[i],grid=$('#methods'),keys=Object.keys(item.images);
 $('#compare h3').textContent=item.title;grid.replaceChildren();
 function focus(k){
   if(k==='LoopEdit')return browse([{item}],0);
   method=k;
   all('#methods button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===k));
   inspected($('#pair'),item,[k,'LoopEdit'],regions[item.key]||[156,156,200])
 }
 grid.style.setProperty('--columns',keys.length);
 keys.forEach(k=>{
   const b=button('',()=>focus(k),grid);b.append(pic(item.images[k],''),el('span',k));b.classList.toggle('ours',k==='LoopEdit')
 });
 focus(keys.includes(method)?method:'FlowEdit')
}
const thumbs=options('#compare .thumbs',compare.map(r=>r.title),compareCase);
thumbs.forEach((b,i)=>{b.title=b.textContent;b.replaceChildren(pic(compare[i].images.Input,b.title))});
const studies=[
 [10,'Wallpaper','Per-loop writeback',[90,193,249],'Watch the chair as the wall changes.'],
 [2,'Paraglider','Residual correction and noise reuse',[256,125,178],'Look for the canopy outline on the ridge.'],
 [37,'Ink wolf','Global sampling',[95,113,250],'Compare the ink strokes around the eyes.'],
 [4,'Crystal ball','Localization and writeback',[254,283,194],'Inspect the fingers around the crystal.'],
 [1,'Butterfly','Writeback and output fusion',[58,46,246],'Compare the hairline and the face.']
];
options('#studyCases',studies.map(v=>v[1]),i=>{
 const [n,,title,region,note]=studies[i],item=ARC.study.find(x=>x.n===n);
 $('#study h3').textContent=title;$('#studyNote').textContent=note;
 const variant=$('#variant'),keys=Object.keys(item.images);
 variant.replaceChildren(...keys.slice(0,-1).map(k=>new Option(k,k)));
 variant.value=['No writeback','No correction','Forced local','Last loop only','Neither component'][i];
 inspected($('#ablGrid'),item,keys,region);
 variant.onchange=()=>all('#ablGrid figure').forEach((fig,j)=>fig.classList.toggle('chosen',keys[j]===variant.value));
 variant.onchange()
});
const drift=$('#driftTime'),anchor=$('#anchorPlay');
let interval;
function drawDrift(){
 const i=+drift.value,t=['≈0.3','≈0.5','≈0.7','1.0'][i];
 $('#timeLabel').textContent=t;
 const frame=j=>'assets/fig6/f-'+String(12+2*i+j).padStart(3,'0')+'.png';
 const item={title:'Add a rider to the elephant',prompt:'Flow time '+t,images:{'No anchor':frame(0),LoopEdit:frame(1)}};
 const row=$('.snapshots');row.replaceChildren();
 for(const k of Object.keys(item.images)){
   const b=button('',()=>browse([{item,from:'No anchor'}],0),row);
   b.append(pic(item.images[k],''),el('span',k));
 }
}
function stopDrift(){clearInterval(interval);interval=null;anchor.textContent='Play'}
drift.oninput=()=>{stopDrift();drawDrift()};
anchor.onclick=()=>{
 if(interval)return stopDrift();
 anchor.textContent='Pause';drift.value=0;drawDrift();
 interval=setInterval(()=>{drift.value=+drift.value+1;drawDrift();if(+drift.value===3)stopDrift()},1150)
};
drawDrift();
const table=$('table'),headers=[['Method','Structure ↓','BG PSNR ↑','BG LPIPS ↓','BG MSE ↓','BG SSIM ↑','CLIP Whole ↑','CLIP Edited ↑'],['Method','Latency (s) ↓','TFLOPs/edit ↓','VRAM (GiB) ↓']];
function showTable(mode,sort=-1,dir=1){
 const rows=[...(mode?ARC.cost:ARC.quality)],cols=headers[mode];
 const asc=i=>cols[i].includes('↑')?-1:1;
 const rank=cols.map((_,i)=>[...new Set(rows.map(r=>r[i]))].sort((a,b)=>(a-b)*asc(i)));
 if(sort>=0)rows.sort((a,b)=>dir*(sort?a[sort]-b[sort]:a[0].localeCompare(b[0])));
 table.replaceChildren();const head=table.createTHead().insertRow();
 cols.forEach((name,i)=>{
 const th=el('th');th.scope='col';
 if(i===sort)th.setAttribute('aria-sort',dir===1?'ascending':'descending');
 button(name+(i===sort?(dir===1?' ▴':' ▾'):''),()=>showTable(mode,i,sort===i?-dir:asc(i)),th);head.append(th)
 });
 const body=table.createTBody();
 rows.forEach(r=>{const tr=body.insertRow();if(r[0].startsWith('LoopEdit'))tr.className='highlight';
 r.forEach((v,i)=>{const td=tr.insertCell();td.textContent=i?v.toFixed(mode&&i>1?1:2):v;
 if(i&&rank[i].indexOf(v)<2)td.className=rank[i][0]===v?'best':'second'
 })});
 $('#protocol').textContent='Click a heading to sort. Bold marks the best value and underlining the next distinct value. '+(mode?'RTX PRO 6000 Blackwell Server Edition, 512 × 512. Median latency on 20 requests after three warm-ups. Peak allocated GPU memory over those requests. Compute measured on one fixed request. The fast schedule is 2.5× faster than FlowEdit and uses 1/65.1 of Stable Flow’s compute.':'LoopEdit averages three seeds for each of 700 prompts. Background scores use the 556 prompts with nonempty backgrounds. External scores come from published results. Structure distance and LPIPS × 10³, MSE × 10⁴, SSIM × 10², PSNR in dB.')
}
options('#tables',['Quality · 10 baselines','Efficiency · 5 timed baselines'],i=>showTable(i));
$('#copy').onclick=async()=>{
 const pre=$('pre');try{await navigator.clipboard.writeText(pre.textContent);$('#copy').textContent='Copied'}
 catch{const selection=getSelection();selection.selectAllChildren(pre);$('#copy').textContent=document.execCommand('copy')?'Copied':'Text selected'}
 setTimeout(()=>$('#copy').textContent='Copy',1700)
};
options('#metric',['Latency','Compute','Peak memory'],i=>{
 const plot=$('#plot');plot.replaceChildren();
 const rows=ARC.cost.filter(r=>!r[0].startsWith('LoopEdit')||['LoopEdit 50×4','LoopEdit 20×2'].includes(r[0])).sort((a,b)=>a[i+1]-b[i+1]);
 const max=rows.at(-1)[i+1];
 for(const r of rows){
 const row=el('div',null,'bar'+(r[0].startsWith('LoopEdit')?' lead':'')),bar=el('div'),fill=el('i');
 fill.style.width=(r[i+1]*100/max)+'%';bar.append(fill);
 row.append(el('span',r[0]),bar,el('output',r[i+1].toFixed(i?1:2)+[' s',' TFLOPs',' GiB'][i]));
 plot.append(row)
 }
});
