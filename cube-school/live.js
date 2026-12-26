// The video never leaves this page. Only the six aligned thumbnails survive a scan.
let live=null
function closeLive(){
 const s=live
 live=null
 if(!s)return
 clearInterval(s.timer)
 s.stream?.getTracks().forEach(t=>t.stop())
 s.video.srcObject=null
}
function leaveLive(){
 if(!live)return
 const target=live.target
 if(target===6)review()
 else edit(target)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)leaveLive()})
window.addEventListener('pagehide',leaveLive)

function liveError(s,error){
 if(s!==live)return
 leaveLive()
 const denied=error?.name==='NotAllowedError'
 popup('相機暫時不能用',`<p>${denied?'請在瀏覽器的網站設定允許相機，再試一次。':'請確認相機沒有被其他 App 使用，並用 Safari 或 Chrome 開啟網站。'}也可以直接拍照、上傳照片或填色。已拍的格子都還在。</p>`)
}
async function openLive(target=page,facing='environment',step=-1){
 screen(size,'自動拍六面',`<div class="panel livePanel">
 <div class="between"><span class="tag" id="liveCount"></span>
 <button class="rescue" id="lost" onclick="rescue(live.target)">${ic('circle-question-mark')}我忘記方向了</button></div>
 <div class="liveCue"><div id="liveRef"></div><div class="spoken"></div>
 <canvas id="turnCube" width="560" height="510"></canvas></div>
 <div class="viewfinder"><video muted autoplay playsinline aria-label="相機預覽"></video>
 <canvas width="360" height="360" id="sights"></canvas>
 <button id="flip" onclick="switchLive()" aria-label="切換鏡頭">${ic('refresh-cw')}</button></div>
 <div class="magnify"><button type="button" onclick="zoomLive(1)" aria-pressed="true">1×</button><button type="button" onclick="zoomLive(1.5)" aria-pressed="false">1.5×</button><button type="button" onclick="zoomLive(2)" aria-pressed="false">2×</button></div>
 <div class="meter"><div></div></div><p id="liveMessage" role="status">正在開啟相機…</p>
 <div class="row"><button class="secondary" onclick="leaveLive()">回手動模式</button>
 <button class="primary" id="snap" disabled onclick="manualSnap()">${ic('camera')}手動拍</button></div>
 <p class="muted">鏡頭只在這一頁開啟，照片留在裝置上。</p></div>`,'leaveLive()')
 const video=$('.viewfinder video')
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=240
 const s=live={zoom:1,target,step,facing,video,ctx:canvas.getContext('2d',{willReadFrequently:true}),overlay:$('#sights').getContext('2d')}
 video.muted=true
 liveCue(s)
 try{
   const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:1280},height:{ideal:960}},audio:false})
   if(live!==s){stream.getTracks().forEach(t=>t.stop());return}
   s.stream=stream
   const track=stream.getVideoTracks()[0]
   track.onended=()=>liveError(s)
   if(track.getCapabilities?.().focusMode?.includes('continuous')){
     track.applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(()=>{})
   }
   video.srcObject=stream
   await video.play()
   if(live!==s)return
   s.lastFrame=performance.now()
   s.timer=setInterval(()=>readLive(s),125)
 }catch(e){liveError(s,e)}
}
function zoomLive(z){
 const s=live
 s.zoom=z;s.stable=null;s.sample=null;s.started=performance.now()
 $('#snap').disabled=true
 s.video.style.transform='scale('+z+')'
 document.querySelectorAll('.magnify button').forEach(b=>b.setAttribute('aria-pressed',parseFloat(b.innerText)===z))
 liveStatus(s,'往後退，讓鏡頭看清楚整面')
}
function switchLive(){
 openLive(live.target,live.facing==='environment'?'user':'environment',live.step)
}
function liveCue(s){
 const move=turnPaths[s.target][s.step]
 s.returning=move?.[1]===0
 s.started=performance.now()
 s.stable=null;s.lastTime=-1
 $('#liveCount').innerText='已拍 '+stickers.filter(a=>!a.includes('')).length+' / 6'
 $('#lost').disabled=!s.target
 $('#snap').innerHTML=s.returning?'已對回第一面':ic('camera')+'手動拍'
 const ref=s.returning?0:move?move[0]:s.target===0?-1:s.target<4?s.target-1:0
 $('#liveRef').innerHTML=ref<0?ic('scan-face'):`<div class="reference">${refFace(ref)}<small>${s.returning?'第一面':move?'上一面':'參考面'}</small></div>`
 const title=move?'整顆'+turnWords[move[2]][0]+'一次':'拍第 '+(s.target+1)+' 面'
 const detail=s.returning?'找回第一面，圖案要一樣。':move?turnWords[move[2]][1]:tips[s.target]
 $('.liveCue .spoken').innerHTML=`<h2>${title}</h2><p>${detail}</p>`
 $('#turnCube').style.visibility=move?'visible':'hidden'
 if(move)animateTurn(move[0],move[2])
 else say(title+'。'+detail+'對準框框，拿穩就會自動拍。')
 liveStatus(s,'把方塊放進框框裡')
}
function liveStatus(s,msg,progress=0){
 if(s.message!==msg){$('#liveMessage').innerText=msg;s.message=msg}
 $('.meter div').style.width=Math.round(progress*100)+'%'
 if(!progress)s.stable=null
}
function manualSnap(){
 const s=live
 if(s.returning)return advanceLive(s)
 if(!s.sample)return
 saveLive(s)
 edit(s.target)
}
function saveLive(s){
 const {x,y,width,colors,angle=0,rgb}=s.sample,thumb=document.createElement('canvas')
 thumb.width=thumb.height=192
 const context=thumb.getContext('2d')
 context.translate(96,96);context.rotate(-angle);context.scale(192/width,192/width)
 context.drawImage(s.ctx.canvas,-x-width/2,-y-width/2)
 photos[s.target]={url:thumb.toDataURL('image/jpeg',.84),rotation:0,rgb}
 stickers[s.target]=colors
}
function advanceLive(s){
 if(s.returning){
   if(s.target===6)return review()
   s.step++
 }else{
   saveLive(s)
   const remaining=stickers.findIndex(a=>a.includes(''))
   if(remaining<0&&s.target!==5)return review()
   if(remaining>=0&&remaining!==s.target+1)return rescue(remaining)
   s.target++;s.step=0
 }
 liveCue(s)
}
function readLive(s){
 if(live!==s)return
 const v=s.video,w=v.videoWidth,h=v.videoHeight,d=Math.min(w,h)/s.zoom
 if(dialog.open){s.stable=null;s.lastFrame=performance.now();return}
 if(v.readyState<2||!d||v.currentTime===s.lastTime){
   if(performance.now()-s.lastFrame>450){s.stable=null;$('#snap').disabled=true}
   if(performance.now()-s.lastFrame>5000)liveError(s)
   return
 }
 s.lastFrame=performance.now()
 s.lastTime=v.currentTime
 s.ctx.drawImage(v,(w-d)/2,(h-d)/2,d,d,0,0,240,240)
 const sample=s.sample=detectFace(s.ctx.getImageData(0,0,240,240).data,size)
 $('#snap').disabled=false
 const now=performance.now(),key=sample.colors.join('')
 const keys=[key]
 if(size===2){
   let other=sample.colors
   for(let i=0;i<3;i++){other=turnImage(other);keys.push(other.join(''))}
 }
 const match=stickers.findIndex((a,i)=>i!==s.target&&(size===3?a[4]===sample.colors[4]:keys.includes(a.join(''))))
 const returning=s.returning&&key!==stickers[0].join('')
 const duplicate=!s.returning&&match>=0
 const waiting=now-s.started<(s.step===-1?400:2300)
 const ready=sample.valid&&!returning&&!duplicate&&!waiting
 drawSights(s.overlay,sample,ready)
 if(waiting)return liveStatus(s,s.step===-1?'對準框框，拿穩方塊':'跟著動畫轉整顆')
 if(!sample.valid)return liveStatus(s,sample.dark?'太暗了，移到亮一點的地方':'退遠一點拍清楚，太小可按 2×')
 if(returning)return liveStatus(s,'請對照第一面，確認上下方向')
 if(duplicate)return liveStatus(s,size===3?'中心色拍過了，換下一面喔':'圖案拍過了，若一樣可按手動拍')
 const a=s.stable
 if(!a||a.key!==key||Math.abs(a.x-sample.x)>9||Math.abs(a.y-sample.y)>9||Math.abs(a.width-sample.width)>15||now-a.last>450){
   s.stable={key,x:sample.x,y:sample.y,width:sample.width,start:now,last:now}
   return liveStatus(s,'對準了！拿穩一下',.01)
 }
 a.last=now
 const progress=(now-a.start)/1150
 if(progress>=1)return advanceLive(s)
 liveStatus(s,'對準了！拿穩一下',progress)
}
function drawSights(ctx,s,ready){
 const {x,y,width,colors}=s
 ctx.clearRect(0,0,360,360)
 ctx.save();ctx.scale(1.5,1.5)
 ctx.translate(x+width/2,y+width/2);ctx.rotate(s.angle||0);ctx.translate(-x-width/2,-y-width/2)
 ctx.strokeStyle=ready?'#49ffab':'white';ctx.shadowColor='#19152a';ctx.shadowBlur=4
 ctx.lineWidth=2;ctx.strokeRect(x,y,width,width)
 const unit=width/size
 ctx.lineWidth=1
 for(let i=1;i<size;i++){
   ctx.beginPath();ctx.moveTo(x+unit*i,y);ctx.lineTo(x+unit*i,y+width)
   ctx.moveTo(x,y+unit*i);ctx.lineTo(x+width,y+unit*i);ctx.stroke()
 }
 colors.forEach((c,i)=>{
   ctx.beginPath();ctx.arc(x+(i%size+.5)*unit,y+(Math.floor(i/size)+.5)*unit,8,0,Math.PI*2)
   ctx.lineWidth=4;ctx.strokeStyle=ink;ctx.stroke()
   ctx.lineWidth=2.5;ctx.strokeStyle=palette[c];ctx.stroke()
 })
 ctx.restore()
}

// Search around the alignment guide. Score internal seams in both directions,
// and prefer squares whose outer edges also line up with the image.
function detectFace(data,n){
 const fitted=stickerGrid(data,n)
 if(fitted)return sampleGrid(data,240,n,fitted)
 function offset(x,y){return 4*(Math.round(y)*240+Math.round(x))}
 function distance(i,j){
   return Math.max(Math.abs(data[i]-data[j]),Math.abs(data[i+1]-data[j+1]),Math.abs(data[i+2]-data[j+2]))
 }
 function seam(x,y,dx,dy){
   const left=offset(x-8*dx,y-8*dy),right=offset(x+8*dx,y+8*dy)
   let best=distance(left,right)
   // Dark plastic seams separate tiles even on a single-colour face.
   for(let k=-4;k<=4;k+=2){
     const mid=offset(x+k*dx,y+k*dy)
     best=Math.max(best,Math.min(distance(mid,left),distance(mid,right)))
   }
   return Math.min(1,best/74)
 }
 let best=-1,box
 for(let width of [192,180,204,168,216,156]){
   const unit=width/n,margin=(240-width)/2
   for(let x=margin%8+8;x+width<=231;x+=8)for(let y=margin%8+8;y+width<=231;y+=8){
     let vertical=0,horizontal=0,border=0
     for(let i=0;i<=n;i++){
       for(let j=0;j<n;j++){
         for(const f of [.31,.69]){
           const a=seam(x+i*unit,y+(j+f)*unit,1,0)
           const b=seam(x+(j+f)*unit,y+i*unit,0,1)
           if(i===0||i===n)border+=a+b
           else {vertical+=a;horizontal+=b}
         }
       }
     }
     const count=2*n*(n-1)
     const score=(vertical+horizontal)/count+border/(8*n)*.65-(Math.abs(x-margin)+Math.abs(y-margin)+Math.abs(width-192)*.4)*.003
     if(score>best){
       best=score
       box={x,y,width,valid:Math.min(vertical,horizontal)/count>.56&&border/(8*n)>.32}
     }
   }
 }
 if(!box.valid)Object.assign(box,{x:24,y:24,width:192})
 return sampleGrid(data,240,n,box)
}
