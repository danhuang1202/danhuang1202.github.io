const order='FRBLUD',letters='URFDLB',names='前右後左上下',colorNames='白紅綠黃橘藍'
const tips=['選一面朝自己，拍下來！','上一面在你的左邊。','上一面在你的左邊。','上一面在你的左邊。','第一面朝下。','第一面朝上。']
let stickers,page,brush,photos
function scan(n,forCheck=false){
 if(!forCheck)checking=false
 warmExamples=[]
 photos=Array(6).fill(null)
 stickers=Array.from({length:6},()=>Array(n*n).fill(''))
 if(!voiceChosen&&window.speechSynthesis){voice=true;soundIcon()}
 size=n;edit(0)
}
function tiles(arr,active=false){
 return `<div class="tiles" style="--n:${size}">${arr.map((c,i)=>{
 let style='background:'+(palette[c]||'#eeedf5')
 return active?`<button aria-label="第 ${i+1} 格 ${c?colorNames[letters.indexOf(c)]:'未填'}" style="${style}" onclick="fillTile(${i})">${c?'':'+'}</button>`:`<i style="${style}"></i>`
 }).join('')}</div>`
}
function strip(){
 return `<div class="strip">${stickers.map((a,i)=>`<button onclick="edit(${i})" class="${page===i?'current':!a.includes('')?'done':''}" ${page>=0&&i>page&&a.includes('')?'disabled':''}>${tiles(a)}${names[i]}面</button>`).join('')}</div>`
}
function edit(i){
 page=i;brush=''
 const anchor=i<4?i-1:0
 const single=checking==='single'
 screen(size,single?'檢查這一面':checking?'闖關驗收':'拍下六個面',`<div class="panel stack scanPanel"><div id="strip" ${single?'hidden':''}>${strip()}</div>
 <div class="pickHint">
 ${i?'<div class="reference">'+refFace(anchor)+'<small>'+(i<4?'上一面':'第一面')+'</small></div>':''}
 <div><h2> ${single?chapter(attempt.id)[0]:'第 '+(i+1)+' 面・'+names[i]+'面'}</h2><p class="spoken">${checking&&!i?holdText():tips[i]}${i?'拍正面。':''}</p>
 ${i?`<button class="rescue" onclick="rescue(${i})">${ic('circle-question-mark')}我忘記方向了</button>`:'<button class="rescue" onclick="hearTip()">'+ic('volume-2')+'聽語音提示</button>'}</div></div>
 <button class="autoStart" onclick="openLive()">${ic("scan-face")}自動拍六面 ${ic("chevron-right")}</button>
 <div class="scan">
 <div class="stack">
 <button class="primary" onclick="$('#take').click()">${ic('camera')}拍照</button>
 <button class="secondary" onclick="$('#pick').click()">${ic('images')}上傳照片</button>
 <input type="file" hidden accept="image/*" capture="environment" id="take">
 <input type="file" hidden accept="image/*" id="pick">
 <p class="muted">正對單面拍照，避開反光。<br>也可以直接填色。</p>
 </div><div id="face"></div>
 </div>
 <div><p class="muted" id="paintHelp">先選顏色，再點格子填色或修正</p>
 <div class="colors">${[...letters].map((c,j)=>`<button style="background:${palette[c]}" aria-pressed="false" onclick="choose(this,'${c}')">${colorNames[j]}</button>`).join('')}</div></div>
 <div class="bad" role="alert" id="warning"></div>
 <div class="row"><button class="secondary" onclick="rotateGrid()">${ic('rotate-cw')}轉圖片</button><button id="confirm" class="primary" onclick="confirmFace()"></button></div>
 </div>`,i?'edit('+(i-1)+')':checking?'overview()':'home()')
 if(single)$('.autoStart').remove()
 $('#take').onchange=$('#pick').onchange=e=>align(e.target)
 refresh();say((single?'':'第'+(i+1)+'面。')+$('.spoken').innerText)
}
function hearTip(){
 if(!voice)toggleVoice()
 else say($('.spoken').innerText)
}
function turnImage(a){
 return a.map((_,i)=>a[(size-1-i%size)*size+Math.floor(i/size)])
}
function duplicate(){
 let a=stickers[page]
 if(size===3){
   return a[4]?stickers.findIndex((b,i)=>i!==page&&b[4]===a[4]):-1
 }
 if(a.includes(''))return -1
 for(let t=0;t<4;t++){
   const other=stickers.findIndex((b,i)=>i!==page&&a.join('')===b.join(''))
   if(other>=0)return other
   a=turnImage(a)
 }
 return -1
}
function refresh(){
 $('#face').innerHTML=tiles(stickers[page],true)
 $('#strip').innerHTML=strip()
 const match=duplicate()
 const warning=match<0?'':size===3?'中心顏色和第 '+(match+1)+' 面一樣！請換一面拍，或改中心顏色。':'和第 '+(match+1)+' 面圖案相同，看看有沒有拍重複。'
 if(warning&&warning!==$('#warning').innerText)say(warning)
 $('#warning').innerText=warning
 $('#confirm').disabled=stickers[page].includes('')||(size===3&&match>=0)
 $('#confirm').innerHTML=(checking==='single'?'檢查答案':page===5?'確認，轉回去':stickers.every(a=>!a.includes(''))?'檢查六面':'確認，下一面')+ic('arrow-right')
}
function choose(b,c){
 brush=c
 document.querySelectorAll('.colors button').forEach(el=>el.setAttribute('aria-pressed',el===b))
 $('#paintHelp').innerText='已選'+b.innerText+'色，點格子就能填色'
}
function fillTile(i){
 if(!brush){
 const c=stickers[page][i]
 let index=(letters.indexOf(c)+1)%6
 stickers[page][i]=letters[index]
 $('#paintHelp').innerText='再點一下換顏色，也可以選下方的顏色'
 }else{
   const rgb=photos[page]?.rgb?.[i]
   if(rgb&&isWarm(brush)&&isWarm(stickers[page][i])&&brush!==stickers[page][i]){
     learnWarm(rgb,brush)
     $('#paintHelp').innerText='已記住這個色調，接下來拍照會參考它'
   }
   stickers[page][i]=brush
 }
 refresh()
}
function rotateGrid(){
 stickers[page]=turnImage(stickers[page])
 if(photos[page]){
   photos[page].rotation++
   if(photos[page].rgb)photos[page].rgb=turnImage(photos[page].rgb)
 }
 refresh()
}
function confirmFace(){
 if(checking==='single')return quickCheck()
 if(duplicate()>=0&&size===2)return popup('再檢查一下','<p>這個圖案之前看過了。兩面也可能剛好一樣，確認已經轉過再繼續。</p>','我有轉過',nextFace)
 nextFace()
}
function nextFace(){
 const next=stickers.findIndex(a=>a.includes(''))
 if(next<0)return page===5?turnGuide(6):review()
 if(next===page+1)return turnGuide(next)
 if(next>0)return rescue(next)
 edit(next)
}
function classify(r,g,b){
 const max=Math.max(r,g,b),delta=max-Math.min(r,g,b)
 if(delta<max*.23||delta<13)return 'U'
 let h=(max===r?(g-b)/delta:max===g?2+(b-r)/delta:4+(r-g)/delta)*60
 if(h<0)h+=360
 const boundary=r>=230&&b<r*.13?5.3:7.5
 return h<boundary||h>=320?'R':h<41?'L':h<78?'D':h<178?'F':'B'
}
async function align(input){
 const file=input.files[0];input.value=''
 if(!file)return
 let img
 try{img=await createImageBitmap(file,{imageOrientation:'from-image'})}
 catch{return popup('讀不到這張照片','<p>試試看 JPG 或 PNG，也可以直接點格子填色。</p>')}
 if(!input.isConnected){img.close();return}
 let x=0,y=0,angle=0,drag,picked,rgb,overrides={}
 const thumb=document.createElement('canvas')
 thumb.width=thumb.height=192
 popup('確認顏色',`<p id="alignStatus"></p><canvas id="crop" width="600" height="600"></canvas>
 <div class="row"><label for="zoom">縮放</label><input type="range" id="zoom" min="0.35" max="5" value="0.86" step=".005"></div>
 <div class="row adjust"><button class="secondary" id="autoFit">${ic('scan-face')}自動對齊</button><button id="resetFit">重設</button></div>
 <p class="muted">拖動照片可微調。點紅、橘色圈就能互換。</p>`,'使用這些顏色',()=>{
   stickers[page]=picked
   for(const i of Object.keys(overrides))learnWarm(rgb[i],picked[i])
   photos[page]={url:thumb.toDataURL('image/jpeg',.8),rotation:0,rgb}
   refresh()
   if(duplicate()<0)say('看看顏色對不對。對了就按確認。')
 })
 dialog.addEventListener('close',()=>img.close(),{once:true})
 const cv=$('#crop'),ctx=cv.getContext('2d',{willReadFrequently:true})
 const short=Math.min(img.width,img.height),unit=480/size
 function fit(auto){
   let box
   if(auto){
     const probe=document.createElement('canvas')
     probe.width=probe.height=240
     const c=probe.getContext('2d',{willReadFrequently:true})
     // First use a centred square. Also try the entire portrait or landscape shot.
     for(const side of [short,Math.max(img.width,img.height)]){
       const scale=240/side
       c.fillStyle='#ddd';c.fillRect(0,0,240,240)
       c.drawImage(img,120-img.width*scale/2,120-img.height*scale/2,img.width*scale,img.height*scale)
       const candidate=detectFace(c.getImageData(0,0,240,240).data,size)
       if(!candidate.valid)continue
       box=candidate
       angle=-(box.angle||0)
       $('#zoom').value=.8*240/box.width*short/side
       const ratio=600*$('#zoom').value/short/scale
       const dx=120-box.x-box.width/2,dy=120-box.y-box.width/2
       x=ratio*(dx*Math.cos(angle)-dy*Math.sin(angle))
       y=ratio*(dy*Math.cos(angle)+dx*Math.sin(angle))
       break
     }
   }
   if(!box){angle=x=y=0;$('#zoom').value=.86}
   overrides={}
   $('#alignStatus').innerText=box?'已找到方塊！看看每格的顏色對不對。':'讓每個圈圈對準一格的中間。'
   say($('#alignStatus').innerText)
   draw()
 }
 function draw(){
   const s=600*$('#zoom').value/short
   ctx.fillStyle='#35334b';ctx.fillRect(0,0,600,600)
   ctx.save();ctx.translate(300+x,300+y);ctx.rotate(angle)
   ctx.drawImage(img,-img.width*s/2,-img.height*s/2,img.width*s,img.height*s)
   ctx.restore()
   thumb.getContext('2d').drawImage(cv,60,60,480,480,0,0,192,192)
   const result=sampleGrid(ctx.getImageData(0,0,600,600).data,600,size,{x:60,y:60,width:480,valid:true})
   rgb=result.rgb;picked=result.colors
   for(let i=0;i<picked.length;i++){
     if(overrides[i])picked[i]=overrides[i]
     const a=60+unit*(i%size+.5),b=60+unit*(Math.floor(i/size)+.5)
     ctx.strokeStyle='white';ctx.lineWidth=3;ctx.strokeRect(a-unit/2,b-unit/2,unit,unit)
     ctx.beginPath();ctx.arc(a,b,33,0,2*Math.PI);ctx.lineWidth=12;ctx.strokeStyle=ink;ctx.stroke()
     ctx.lineWidth=8;ctx.strokeStyle=palette[picked[i]];ctx.stroke()
     if(isWarm(picked[i])){
       ctx.fillStyle=palette[picked[i]];ctx.fill()
       ctx.font='bold 32px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
       ctx.fillStyle=ink;ctx.fillText(picked[i]==='L'?'橘':'紅',a,b)
     }
   }
 }
 $('#autoFit').onclick=()=>fit(true)
 $('#resetFit').onclick=()=>fit(false)
 $('#zoom').oninput=()=>{overrides={};draw()}
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:x,top:y}}
 cv.onpointermove=e=>{
   if(drag?.id!==e.pointerId||!cv.hasPointerCapture(e.pointerId))return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(!drag.moved&&Math.hypot(dx,dy)<5)return
   drag.moved=true;overrides={}
   x=drag.left+dx*600/cv.clientWidth;y=drag.top+dy*600/cv.clientHeight;draw()
 }
 cv.onpointerup=e=>{
   if(drag?.id!==e.pointerId||drag.moved)return
   const rect=cv.getBoundingClientRect()
   const u=((e.clientX-rect.left)*600/rect.width-60)/unit,v=((e.clientY-rect.top)*600/rect.height-60)/unit
   if(u<0||v<0||u>=size||v>=size)return
   const i=Math.floor(u)+size*Math.floor(v)
   if(!isWarm(picked[i]))return
   overrides[i]=picked[i]==='R'?'L':'R'
   draw()
   $('#alignStatus').innerText='已換成'+(picked[i]==='L'?'橘':'紅')+'色。確認後會記住這個色調。'
 }
 fit(true)
}
function review(error=''){
 page=-1
 const data=[...letters].flatMap(c=>stickers[order.indexOf(c)])
 const counts=[...letters].map(c=>data.filter(x=>x===c).length)
 if(counts.some(v=>v!==size*size))error='每種顏色都要有 '+size*size+' 格，請點選要修改的面。'
 else if(size===3&&new Set(stickers.map(a=>a[4])).size<6)error='六個中心格的顏色要不同，請點選要修改的面。'
 screen(size,'檢查六面',`<div class="panel stack review"><h2>和手上的方塊一樣嗎？</h2><p>點一面就可以修改顏色或旋轉圖片。</p>${strip()}
 <div class="row counts">${counts.map((v,i)=>`<span class="${v!==size*size?'bad':''}">${colorNames[i]} ${v}</span>`).join('')}</div>
 <p class="bad" role="alert">${error}</p>
 <button class="rescue" onclick="rescue(6)">${ic('circle-question-mark')}我忘記方向了</button>
 <div class="row"><button class="secondary" onclick="edit(0)">重新檢查</button>
 <button class="primary" ${error?'disabled':''} onclick="solvePhotos()">${checking?'檢查這一關':'開始解題'} ${ic('arrow-right')}</button></div></div>`,'edit(5)')
 say(error||(checking?'檢查六面，顏色對了就按檢查這一關。':'檢查六面。顏色對了，就按開始解題。'))
}
function solvePhotos(){
 const data=[...letters].flatMap(c=>stickers[order.indexOf(c)])
 screen(size,checking?'闖關驗收':'正在解題',`<div class="panel stack">${mascot(size)}<h2>${checking?'正在檢查顏色…':'正在找轉法，等我一下！'}</h2><p>把第一面朝向自己，拿回一開始的方向。</p></div>`,'review()')
 try{worker=new Worker('solver.js')}catch{return review('無法啟動解題，請從網站網址開啟。')}
 worker.onerror=()=>review('計算中斷，請重新檢查後再試。')
 worker.onmessage=({data:r})=>{
 if(r.turns)return suggestTurns(r.turns,r.ambiguous)
 if(r.error)return review('這六面拼不起來。請檢查紅色和橘色，還有上、下面的拍攝方向。')
 if(checking)return gradePhotos(r.start,r.map)
 lesson(r.start,r.map,r.moves,null)
 }
 worker.postMessage({n:size,data,checkOnly:!!checking})
}

function suggestTurns(turns,ambiguous){
 review()
 const changes=[]
 const corrected=stickers.map((face,i)=>{
   const count=turns[letters.indexOf(order[i])]
   let a=face
   for(let t=0;t<count;t++)a=turnImage(a)
   if(count)changes.push(`<div class="row">第 ${i+1} 面 ${tiles(face)} ${ic('arrow-right')} ${tiles(a)}</div>`)
   return a
 })
 const message=ambiguous?'有幾種可能，請比對手上的方塊。':'有些照片可能拍歪了，看看右邊的方向對不對。'
 say(message+'只轉圖片，手上的方塊不要動。')
 popup('試試這個方向',`<p>${message}只轉圖片，手上的方塊不要動。</p><div class="corrections">${changes.join('')}</div>`,'方向對了，套用',()=>{
   stickers=corrected
   photos.forEach((p,i)=>{if(p){
     const k=turns[letters.indexOf(order[i])]
     p.rotation+=k
     for(let j=0;j<k&&p.rgb;j++)p.rgb=turnImage(p.rgb)
   }})
   review()
 })
}
