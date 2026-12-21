const order='FRBLUD',letters='URFDLB',names='前右後左上下',colorNames='白紅綠黃橘藍'
const tips=['選一面朝自己，拍下來！','上一面在你的左邊。','上一面在你的左邊。','上一面在你的左邊。','第一面朝下。','第一面朝上。']
let stickers,page,brush,photos
function scan(n){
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
 screen(size,'拍下六個面',`<div class="panel stack scanPanel"><div id="strip">${strip()}</div>
 <div class="pickHint">
 ${i?'<div class="reference">'+refFace(anchor)+'<small>'+(i<4?'上一面':'第一面')+'</small></div>':''}
 <div><h2>第 ${i+1} 面・${names[i]}面</h2><p class="spoken">${tips[i]}${i?'拍正面。':''}</p>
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
 </div>`,i?'edit('+(i-1)+')':'home()')
 $('#take').onchange=$('#pick').onchange=e=>align(e.target)
 refresh();say('第'+(i+1)+'面。'+$('.spoken').innerText)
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
 $('#confirm').innerHTML=(page===5?'確認，轉回去':stickers.every(a=>!a.includes(''))?'檢查六面':'確認，下一面')+ic('arrow-right')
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
 }else stickers[page][i]=brush
 refresh()
}
function rotateGrid(){
 stickers[page]=turnImage(stickers[page])
 if(photos[page])photos[page].rotation++
 refresh()
}
function confirmFace(){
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
 // Red-orange stickers can measure 9–13 degrees under phone cameras.
 return h<7.5||h>=320?'R':h<41?'L':h<78?'D':h<178?'F':'B'
}
async function align(input){
 const file=input.files[0];input.value=''
 if(!file)return
 let img
 try{img=await createImageBitmap(file,{imageOrientation:'from-image'})}
 catch{return popup('讀不到這張照片','<p>試試看 JPG 或 PNG，也可以直接點格子填色。</p>')}
 if(!input.isConnected){img.close();return}
 let x=0,y=0,drag,picked
 const thumb=document.createElement('canvas')
 thumb.width=thumb.height=192
 say('把每個圈圈，對準一格的中間。')
 popup('對準每一格',`<p>拖動和縮放照片，讓每個取色圈落在一格的中央。確認圓圈的顏色和照片一樣。</p><canvas id="crop" width="600" height="600"></canvas><div class="row">縮放<input aria-label="縮放照片" type="range" id="zoom" min="0.35" max="5" value="0.86" step=".01"></div>`,'使用這些顏色',()=>{
   stickers[page]=picked
   photos[page]={url:thumb.toDataURL('image/jpeg',.8),rotation:0}
   refresh()
   if(duplicate()<0)say('看看顏色對不對。對了就按確認。')
 })
 dialog.addEventListener('close',()=>img.close(),{once:true})
 const cv=$('#crop'),ctx=cv.getContext('2d',{willReadFrequently:true})
 function draw(){
 const s=600*$('#zoom').value/Math.min(img.width,img.height)
 ctx.fillStyle='#35334b';ctx.fillRect(0,0,600,600)
 ctx.drawImage(img,300-img.width*s/2+x,300-img.height*s/2+y,img.width*s,img.height*s)
 // Keep only the aligned face in memory, before painting any sampling marks.
 thumb.getContext('2d').drawImage(cv,60,60,480,480,0,0,192,192)
 picked=[]
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
 const a=60+480*(i+.5)/size,b=60+480*(j+.5)/size
 let data=ctx.getImageData(a-14,b-14,28,28).data
 let rgb=[0,1,2].map(k=>{
 let ch=[];for(;k<data.length;k+=4)ch.push(data[k])
 return ch.sort((a,b)=>a-b)[392]
 })
 const c=classify(...rgb)
 picked.push(c)
 ctx.strokeStyle='white';ctx.lineWidth=3;ctx.strokeRect(60+i*480/size,60+j*480/size,480/size,480/size)
 ctx.beginPath();ctx.arc(a,b,25,0,2*Math.PI);ctx.lineWidth=13;ctx.strokeStyle=ink;ctx.stroke()
 ctx.lineWidth=8;ctx.strokeStyle=palette[c];ctx.stroke()
 }
 }
 $('#zoom').oninput=draw
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,x,y]}
 cv.onpointermove=e=>{if(!cv.hasPointerCapture(e.pointerId))return
 x=drag[2]+(e.clientX-drag[0])*600/cv.clientWidth;y=drag[3]+(e.clientY-drag[1])*600/cv.clientHeight;draw()}
 draw()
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
 <button class="primary" ${error?'disabled':''} onclick="solvePhotos()">開始解題 ${ic('arrow-right')}</button></div></div>`,'edit(5)')
 say(error||'檢查六面。顏色對了，就按開始解題。')
}
function solvePhotos(){
 const data=[...letters].flatMap(c=>stickers[order.indexOf(c)])
 screen(size,'正在解題',`<div class="panel stack">${mascot(size)}<h2>正在找轉法，等我一下！</h2><p>把第一面朝向自己，拿回一開始的方向。</p></div>`,'review()')
 try{worker=new Worker('solver.js')}catch{return review('無法啟動解題，請從網站網址開啟。')}
 worker.onerror=()=>review('計算中斷，請重新檢查後再試。')
 worker.onmessage=({data:r})=>{
 if(r.turns)return suggestTurns(r.turns,r.ambiguous)
 if(r.error)return review('這六面拼不起來。請檢查紅色和橘色，還有上、下面的拍攝方向。')
 lesson(r.start,r.map,r.moves,null)
 }
 worker.postMessage({n:size,data})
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
   photos.forEach((p,i)=>{if(p)p.rotation+=turns[letters.indexOf(order[i])]})
   review()
 })
}
