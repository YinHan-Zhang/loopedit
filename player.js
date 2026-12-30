'use strict';
(()=>{
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=x=>clamp(x)**2*(3-2*clamp(x));
 const label=(node,value)=>{if(node.textContent!==value)node.textContent=value};
 const image=(node,url)=>{if(node.getAttribute('src')!==url)node.src=url};
 // Each panel owns its clock. An offscreen panel never consumes the visitor's viewing time.
 function clock(id,duration,render){
   const host=$(id),play=host.querySelector('.play,#motionPlay'),speed=host.querySelector('.speed,#speed');
   const panel=host.querySelector('.demoCard,.screen');
   let t=0,rate=1,running=true,visible=false,last=null,raf,ready=false,version=0,cache=[];
   function tick(now){
     if(last!==null)t=(t+Math.min(100,now-last)*rate)%duration;
     last=now;
     render(t);
     raf=requestAnimationFrame(tick);
   }
   function sync(){
     cancelAnimationFrame(raf);last=null;
     label(play,running?'Pause':'Play');
     if(ready&&visible&&running&&!document.hidden&&!$('dialog').open)raf=requestAnimationFrame(tick);
   }
   play.onclick=()=>{running=!running;sync()};
   speed.onclick=()=>{rate=rate===1?2:rate===2?.5:1;label(speed,'Speed ×'+rate)};
   new IntersectionObserver(([e])=>{
     visible=e.isIntersecting&&e.intersectionRatio>=.3;sync()
   },{threshold:[0,.3]}).observe(panel);
   document.addEventListener('visibilitychange',sync);
   new MutationObserver(sync).observe($('dialog'),{attributes:true,attributeFilter:['open']});
   let pending=null;
   const nearby=new IntersectionObserver(([e])=>{
     if(e.isIntersecting&&pending){const load=pending;pending=null;load()}
   },{rootMargin:'350px'});
   nearby.observe(panel);
   return paths=>{
     const ticket=++version;
     t=0;running=true;ready=false;sync();render(0);
     panel.setAttribute('aria-busy','true');
     const preload=async()=>{
       cache=paths.map(p=>pic(p,'',false));
     try{await Promise.all(cache.map(im=>im.decode()))}
     catch{
       if(ticket!==version)return;
       panel.removeAttribute('aria-busy');running=false;sync();
       panel.querySelector('p').textContent='Image unavailable. Select the example again to retry.';return
     }
     if(ticket!==version)return;
     panel.removeAttribute('aria-busy');ready=true;sync()
     };
     const rect=panel.getBoundingClientRect();
     pending=null;
     if(rect.height&&rect.top<innerHeight+350&&rect.bottom>-350)preload();
     else pending=preload;
   }
 }

 // Scope maps use the original 32² measurements. Only the color ramp is for display.
 const screen=$('#sampling .screen'),signal=$('#signal'),mask=$('#maskLayer'),detail=$('#detail');
 const byKey=k=>GALLERY.find(r=>r.key===k);
 const featured=['a04','a05','d09','c37','p9214'].map(byKey);
 const runs=[...featured,...['a24','a11','d32','c03','h08','q0037','rider','glider'].map(byKey)];
 const titles=r=>r.sample||{q0037:'Butterfly',p9214:'Ink wolf',rider:'Elephant',glider:'Paraglider'}[r.key];
 let run,previous='',size;
 function drawSignal(samples){
   const ctx=signal.getContext('2d'),frame=ctx.createImageData(32,32);
   samples.forEach((v,i)=>{
     const t=v/255;
     frame.data.set([10+245*ease((t-.5)*2.2),19+208*ease((t-.23)*1.5),45+183*ease(t*1.6)-144*ease((t-.55)*2.4),154+72*t],i*4);
   });
   ctx.putImageData(frame,0,0)
 }
 function zoom(on){
   screen.classList.toggle('detail',on);detail.setAttribute('aria-pressed',on);label(detail,on?'Full view':'Detail')
 }
 detail.onclick=()=>zoom(!screen.classList.contains('detail'));
 const startRun=clock('#sampling',12500,t=>{
   const global=run.branch==='global';
   const k=Math.min(50,Math.floor(Math.max(0,t-3300)/126));
   const stage=t<(global?1650:1100)?'S1':t<2200&&!global?'fusion':t<3300?'scope':k===50?'end':'sample';
   const probing=t<3300;
   if(previous===stage){
     if(stage==='sample'){label($('#cycle'),'Step '+k);image($('#step'),run.frames[k])}
     if(!signal.hidden)signal.style.opacity=.97*ease(t/320);
     if(!probing)progress((t-3300)/6300);
     return;
   }
   const readout={
     S1:['Probe','loop 1','First-loop difference','The brighter the patch, the more its hidden state changes with the prompt.'],
     fusion:['Fuse','S₁ + attn.','With word attention','Attention to the changed words sharpens the location.'],
     scope:global?['Global','full frame','Whole image','A style change applies to the whole image.']:
       ['Local',size+' tokens','Editable region','Outside the highlighted region, each loop restores the source tokens.'],
     sample:['Step '+k,'of 50','Edit in progress',run.hint||{
       q0037:'Watch the orange wings take shape against the leaf.',
       p9214:'Watch the fur around the eyes turn into pen strokes.',
       glider:'Follow the ridge as the canopy disappears.',
       rider:'Watch the rider take shape in the forest light.'
     }[run.key]],
     end:['Done','50 steps','Final edit',global?'Compare the texture across the whole image.':'Compare the edited subject with the surrounding detail.']
   }[stage];
   {
     if(stage==='S1'||stage==='fusion')drawSignal(LOOP_DATA.signals[run.key][stage]);
     signal.hidden=stage!=='S1'&&stage!=='fusion';
     mask.toggleAttribute('hidden',global||stage!=='scope');
     label($('#model'),probing?'Scope localization':'Frozen Looped-DiT');
     label($('#phaseNote'),probing?'CV '+run.cv.toFixed(3)+(global?' < ':' ≥ ')+'0.30':'4 loops per step');
     label($('#rightTitle'),readout[2]);label($('#motionNote'),readout[3]);
     label($('#phase'),readout[1]);previous=stage;
   }
   label($('#cycle'),readout[0]);image($('#step'),run.frames[k]);
   if(!signal.hidden)signal.style.opacity=.97*ease(t/320);
   progress(probing?0:(t-3300)/6300);
 });
 function progress(value){
   const amount=clamp(value);
   screen.style.setProperty('--progress',String(amount*100));
   screen.style.setProperty('--turn',amount+'turn');
 }
 function pickSample(i){
   run=runs[i];previous='';zoom(false);
   screen.dataset.sample=run.key;label($('#motionTitle'),run.title);image($('#source'),run.frames[0]);
   const region=run.spans.map(([x,y,w])=>'M'+x+' '+y+'h'+w+'v1h-'+w+'Z').join('');
   size=run.spans.reduce((s,r)=>s+r[2],0);
   mask.firstElementChild.setAttribute('d','M0 0H32V32H0Z'+region);
   mask.lastElementChild.setAttribute('d',region);
   screen.style.setProperty('--focus',run.focus?run.focus.map(n=>n/5.12+'%').join(' '):'');
   startRun(run.frames)
 }
 const extra=$('#moreSamples');
 runs.slice(featured.length).forEach((r,i)=>extra.add(new Option(titles(r),i+featured.length)));
 const sampleButtons=options('#samples',featured.map(titles),i=>{extra.value='';pickSample(i)});
 extra.onchange=()=>{
   if(!extra.value){sampleButtons[0].click();return}
   sampleButtons.forEach(b=>b.setAttribute('aria-pressed','false'));pickSample(+extra.value)
 };

 // All examples use the same loop clock, grid, metrics and plot.
 const wbCases=['c37','a11','a24','rider'].map(byKey);
 const stepPicker=$('#probeStep'),plot=$('#wbPlot'),toggle=$('#plotToggle');
 const chart=$('#trace'),colors=['#ffac83','#72ebcf'];
 let wbExample,wbData,loops,predictions,active,preferredStep=25,traceLines;
 const X=i=>52+150*i;
 function svg(tag,attrs={},text=''){
   const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
   for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
   node.textContent=text;chart.append(node);return node;
 }
 function prepareTrace(){
   const full=loops.map(m=>m.outside[0]);
   const series=[wbData.free,full];
   $('#freeSeries').hidden=!wbData.free;
   chart.replaceChildren();
   chart.setAttribute('aria-label','Mean background drift before writeback, loops 1 to 4. LoopEdit '+full.join(', ')+
     (wbData.free?'. Without writeback '+wbData.free.join(', '):''));
   const max=Math.max(...full,...(wbData.free||[]));
   const unit=Math.max(5,Math.ceil(max/25)*5);
   const Y=v=>185-164*v/(5*unit);
   for(let j=0;j<=5;j++){
     const y=Y(j*unit);
     svg('line',{x1:40,x2:518,y1:y,y2:y,stroke:'#303a50'});
     svg('text',{x:31,y:y+5,'text-anchor':'end'},j*unit);
   }
   const axis=full.map((_,i)=>svg('text',{x:X(i),y:212,'text-anchor':'middle'},'Loop '+(i+1)));
   const guide=svg('path',{stroke:'#8390ae','stroke-dasharray':'3 5'});
   const lines=series.map((values,i)=>values&&({
     values,readout:$(i?'#fullVal':'#freeVal'),
     line:svg('path',{stroke:colors[i],'stroke-width':3.8,fill:'none','stroke-dasharray':i?'none':'8 6'}),
     dots:values.map((y,j)=>svg('circle',{cx:X(j),cy:Y(y),r:5.4,fill:colors[i],stroke:'#0c1120','stroke-width':2}))
   })).filter(Boolean);
   return (n,u)=>{
     if(n!==active){
       axis.forEach((a,j)=>a.classList.toggle('current',j===n));
       guide.setAttribute('d','M'+X(n)+' 16V185');
       for(const {values,readout,dots} of lines){
         label(readout,values[n].toFixed(1));
         dots.forEach((node,j)=>node.setAttribute('visibility',j<=n?'visible':'hidden'));
       }
     }
     for(const {line,values:v} of lines){
       const points=v.slice(0,n+1).map((y,j)=>X(j)+' '+Y(y));
       if(u)points.push(X(n+u)+' '+Y(v[n]*(1-u)+v[n+1]*u));
       line.setAttribute('d','M'+points.join('L'))
     }
   };
 }
 const passMarks=Array.from({length:4},(_,i)=>{
   const m=el('span','Loop '+(i+1));$('.passMarks').append(m);return m
 });
 const contexts=all('.mapPair canvas').map(c=>c.getContext('2d'));
 const ramp=[[8,14,33],[48,40,104],[132,54,145],[235,96,95],[255,189,94],[255,249,190]];
 function paintTokens(ctx,values){
   const frame=ctx.createImageData(32,32);
   values.forEach((v,i)=>{
     const z=v*(ramp.length-1)/255,j=Math.min(ramp.length-2,Math.floor(z));
     for(let c=0;c<3;c++)frame.data[4*i+c]=ramp[j][c]+(z-j)*(ramp[j+1][c]-ramp[j][c]);
     frame.data[4*i+3]=v===0?65:165+85*v/255
   });
   ctx.putImageData(frame,0,0)
 }
 const startTrace=clock('#projection',8400,t=>{
   const n=Math.floor(t/2100);
   if(n!==active||!plot.hidden)traceLines(n,n===3?0:ease((t%2100-1580)/520));
   if(n===active)return;
   active=n;
   const m=loops[n];
   image($('#wbPrediction'),predictions[n]);
   contexts.forEach((ctx,j)=>paintTokens(ctx,j?m.post:m.pre));
   passMarks.forEach((mark,i)=>mark.classList.toggle('on',i===n));
   for(const area of ['outside','inside'])label($('#'+area),m[area].map(x=>x.toFixed(2)).join(' → '));
 });
 function setPlot(on){
   plot.hidden=!on;
   $('.wbGrid').classList.toggle('plot',on);
   $('.wbLegend').classList.toggle('plot',on);
   toggle.setAttribute('aria-expanded',on);
   label(toggle,on?'View maps':'View plot');
   const note=on?(wbData.free?'Both runs start at the same state. Only LoopEdit writes back after each loop.':
     'Each point measures the mean difference outside the edit just before writeback.'):
     (wbData.derivedPost?'The right map is computed by setting differences outside the edit to zero.':
     'Writeback clears differences outside the edit and preserves them inside.');
   label($('#projection .demoNote'),note);
 }
 toggle.onclick=()=>setPlot(plot.hidden);
 function chooseWriteback(i){
   wbExample=wbCases[i];
   wbData=LOOP_DATA.cases[wbExample.key];
   const available=Object.keys(wbData.steps);
   const step=wbData.steps[preferredStep]?preferredStep:wbExample.mid;
   for(const opt of stepPicker.options)opt.disabled=!available.includes(opt.value);
   stepPicker.disabled=available.length===1;
   stepPicker.value=String(step);
   loops=wbData.steps[step];
   predictions=wbData.predictions||wbExample.loops.map(path=>step===wbExample.mid?path:path.replace('/loops/','/loops_'+(step*2)+'/'));
   const source=wbExample.images.Input;
   all('.mapPair img').forEach(im=>image(im,source));
   label($('#writeTask'),wbExample.title);
   active=-1;
   traceLines=prepareTrace();
   setPlot(!plot.hidden);
   startTrace([source,...predictions])
 }
 options('#probeViews',wbCases.map(titles),chooseWriteback);
 stepPicker.onchange=()=>{
   preferredStep=Number(stepPicker.value);
   chooseWriteback(wbCases.indexOf(wbExample))
 };

 // Paired trajectories use image-space measurements, separate from the token-space plot above.
 const armChoice=$('#intervention'),measure=$('#measurement'),pairZoom=$('#pairZoom');
 const writebackRuns=['a11','a24','c37'].map(byKey);
 const lastChoice={no_anchor:0,no_late_cfg:0};
 let example,arm,base,late,points,lines,cursor,shown,detailView=true;
 function chartNode(type,attr,text=''){
   const node=document.createElementNS('http://www.w3.org/2000/svg',type);
   for(const [k,v] of Object.entries(attr))node.setAttribute(k,v);
   node.textContent=text;measure.append(node);return node;
 }
 const xCoord=n=>34+n*304/(base.values.length-1);
 function prepareChart(){
   const limit=Math.ceil(Math.max(...arm.values,...base.values));
   const yCoord=v=>99-90*v/limit;
   measure.replaceChildren();
   measure.setAttribute('aria-label',late?'Mean absolute RGB error over the PIE preservation mask, steps 45 to 50':
      'Mean absolute RGB error outside the writeback mask, steps 0 to 50');
   for(let n=0;n<=3;n++){
     const v=limit*n/3,y=yCoord(v);
     chartNode('path',{d:'M34 '+y+'H345',stroke:'#303e55'});
     chartNode('text',{x:26,y:y+4,'text-anchor':'end'},Number(v.toFixed(1)))
   }
   for(let n=0;n<=5;n++)chartNode('text',{x:xCoord(late?n:n*10),y:119,'text-anchor':'middle'},late?45+n:n*10);
   cursor=chartNode('path',{stroke:'#8895ae','stroke-dasharray':'2 4'});
   points=[arm,base].map(run=>run.values.map((v,k)=>[xCoord(k),yCoord(v)]));
   lines=colors.map((color,i)=>[
      chartNode('polyline',{stroke:color,fill:'none','stroke-width':2.6,'stroke-dasharray':i?'none':'5 3'}),
      chartNode('circle',{r:4,fill:color,stroke:'#101929'})
   ]);
 }
 const playPair=clock('#paired',10000,t=>{
   // For late damping, index 0 is the shared step 45, followed by five measured updates.
   const k=late?Math.min(5,Math.max(0,Math.floor((t-500)/1100))):Math.min(50,Math.floor(t/150));
   if(shown===k)return;
   shown=k;
   label($('#pairStep'),'Step '+(late?45+k:k)+' / 50');
   image($('#variantPic'),arm.paths[k]);image($('#fullPic'),base.paths[k]);
   label($('#armValue'),arm.values[k].toFixed(3));label($('#baseValue'),base.values[k].toFixed(3));
   cursor.setAttribute('d','M'+xCoord(k)+' 6V101');
   lines.forEach(([line,dot],i)=>{
     line.setAttribute('points',points[i].slice(0,k+1).map(p=>p.join(',')).join(' '));
     dot.setAttribute('cx',points[i][k][0]);dot.setAttribute('cy',points[i][k][1]);
   });
 });
 function pairView(){
   const group=$('#paired .triplet');
   pairZoom.hidden=!late;
   label(pairZoom,detailView?'Full view':'Detail');
   group.style.removeProperty('--crop');
   if(late&&detailView){
     const [x,y,w]=example.crop;
     group.style.setProperty('--crop','translate('+(-100*x/w)+'%,'+(-100*y/w)+'%) scale('+(512/w)+')');
   }
 }
 pairZoom.onclick=()=>{detailView=!detailView;pairView()};
 function pickPair(i){
   lastChoice[armChoice.value]=i;
   example=(late?LOOP_DATA.late:writebackRuns)[i];shown=-1;
   const arms=late?example.arms:LOOP_DATA.cases[example.key].arms;
   arm=late?arms.off:arms.no_anchor;base=arms.full;
   const source=late?example.input:base.paths[0];
   image($('#pairInput'),source);
   label($('#pairedTitle'),example.title);
   label($('#variantLabel'),late?'Without late damping':'Without writeback');
   label($('#metricName'),late?'No damping':'No writeback');
   label($('#paired .demoNote'),late?example.hint:
     {a11:'Watch the wall around the frame. Without writeback, the horizon spills beyond the painting.',
      a24:'Watch the roofs and the paving stones outside the lanterns.',
      c37:'Watch the sky beside the towers and the reflection below the island.'}[example.key]);
   label($('#pairMetric'),late?'RGB MAE vs. input · PIE preservation mask · Additional seed '+example.seed:
     'RGB MAE vs. input · Outside the writeback mask');
   pairView();prepareChart();
   playPair([...new Set([source,...arm.paths,...base.paths])]);
 }
 function chooseIntervention(){
   late=armChoice.value==='no_late_cfg';
   $('#pairedCases').replaceChildren();
   options('#pairedCases',(late?LOOP_DATA.late:writebackRuns).map(titles),pickPair,lastChoice[armChoice.value]);
 }
 armChoice.onchange=chooseIntervention;
 chooseIntervention();
 $('#compareFinal').onclick=()=>{
   const from=$('#variantLabel').textContent;
   const prompt=(late?'PIE-Bench '+example.id+' · additional seed ':'Custom prompt on PIE-Bench · seed ')+example.seed+' · final outputs';
   browse([{item:{title:example.title,prompt,images:{[from]:arm.paths.at(-1),LoopEdit:base.paths.at(-1)}},from}],0)
 };
 // Identical camera transforms on the three original files. No inferred ablation frames.
 const removals=[
   {title:'Remove the mint leaves',note:'Look beside the raspberry. Without source-residual correction, a purple trace remains.',
    region:[66,10,230],images:{Input:'assets/process/mint-Input.jpg','No correction':'assets/process/mint-NoCorrection.png',LoopEdit:'assets/process/mint-ARC.png'}},
   {title:'Remove the paraglider',note:'Without source-residual correction, the wing outline remains on the ridge.',
    region:[240,106,218],images:ARC.study.find(r=>r.n===2).images}
 ];
 const columns=['Input','No correction','LoopEdit'].map((k,i)=>{
   const fig=el('figure'),frame=el('div',null,'endFrame'),im=el('img'),focus=el('i');
   im.alt=k;frame.append(im,focus);
   fig.append(el('figcaption',k),frame);$('#correction .triplet').append(fig);
   return {k,im,focus}
 });
 let selected;
 const startCompare=clock('#correction',8500,t=>{
   const [x,y,w]=selected.region;
   const u=ease((t-1600)/1300)-ease((t-6500)/1300);
   const scale=1/(1-u*(1-w/512));
   const transform='translate('+(-100*x*u*scale/512)+'%,'+(-100*y*u*scale/512)+'%) scale('+scale+')';
   for(const {im,focus} of columns){
     im.style.transform=transform;
     focus.style.opacity=(1-ease(u*4))*ease(t/550)
   }
 });
 options('#removals',['Mint leaves','Paraglider'],i=>{
   selected=removals[i];
   label($('#taskName'),selected.title);label($('#compareNote'),selected.note);
   const [x,y,w]=selected.region;
   for(const {k,im,focus} of columns){
     image(im,selected.images[k]);
     Object.assign(focus.style,{top:y/5.12+'%',left:x/5.12+'%',width:w/5.12+'%'})
   }
   startCompare(columns.map(o=>selected.images[o.k]))
 });
 $('#inspectEnd').onclick=()=>browse([{item:{...selected,prompt:'Drag to compare the two final outputs.'},from:'No correction'}],0);
})();
