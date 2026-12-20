// Each entry is one whole-cube quarter turn. Face indices use the scan order.
const turnPaths=[
 [],[[0,1,'left']],[[1,2,'left']],[[2,3,'left']],
 [[3,0,'left'],[0,4,'down']],[[4,0,'up'],[0,5,'up']],[[5,0,'down']]
]
const turnWords={
 left:['往左轉','讓右邊那一面朝向你。'],
 down:['往下翻','讓上面那一面朝向你。'],
 up:['往上翻','讓下面那一面朝向你。']
}
function refFace(i){
 const photo=photos[i]
 return photo?`<img src="${photo.url}" style="transform:rotate(${photo.rotation*90}deg)" alt="第 ${i+1} 面照片">`:tiles(stickers[i])
}
function turnGuide(target,step=0,fromStart=false){
 const path=fromStart?(target<=3?turnPaths.slice(1,target+1).flat():[turnPaths[target].at(-1)]):turnPaths[target]
 const [from,to,dir]=path[step],last=step===path.length-1
 const [verb,detail]=turnWords[dir]
 const label=target===6?'回到第一面':'準備拍第 '+(target+1)+' 面'
 const back=step?'turnGuide('+[target,step-1,fromStart].join(',')+')':'edit('+(fromStart?target:target-1)+')'
 const action=last?(target===6?'review()':'edit('+target+')'):'turnGuide('+[target,step+1,fromStart].join(',')+')'
 const goal=to===0?'對照第一面，格子要一樣。':detail
 screen(size,label,`<div class="panel stack turnPanel">
 <div class="between"><span class="tag">${path.length===1?'轉整顆':'動作 '+(step+1)+' / '+path.length}</span>
 <button class="rescue" onclick="rescue(${target})">${ic('circle-question-mark')}我忘記方向了</button></div>
 <div class="spoken"><h2>整顆${verb}一次</h2><p>${detail}${to===0?'找回第一面。':''}</p></div>
 <div class="turnScene"><div class="reference">${refFace(from)}<small>轉之前</small></div>
 <canvas width="560" height="510" id="turnCube" aria-label="整顆${verb}的示範"></canvas>
 <div class="reference">${to===0?refFace(0):'<strong class="arrow-'+dir+'">'+ic('arrow-left')+'</strong>'}<small>${to===0?'第一面':verb}</small></div></div>
 <p class="muted">${to===0?goal:'灰色是還沒拍的格子。雙手拿好，不要扭單層。'}</p>
 <div class="row"><button class="secondary" id="replayTurn">${ic('rotate-ccw')}再看一次</button>
 <button class="primary" id="turnNext" onclick="${action}">${last?(target===6?'檢查六面':'轉好了，拍照'):'轉好了'}${ic('arrow-right')}</button></div></div>`,back)
 $('#replayTurn').onclick=()=>animateTurn(from,dir)
 animateTurn(from,dir)
}
function animateTurn(from,dir){
 cancelAnimationFrame(animationId)
 say('雙手拿好。'+$('.spoken').innerText)
 const ctx=$('#turnCube').getContext('2d'),start=performance.now()
 const axis=dir==='left'?1:0,sign=dir==='up'?1:-1
 const data=[...letters].map(c=>stickers[order.indexOf(c)])
 // Show the physical face that the child just photographed straight on.
 function frame(now){
 const t=Math.min(1,Math.max(0,(now-start-800)/1850))
 const angle=sign*(1-Math.cos(t*Math.PI))*Math.PI/4
 function view(p){
   if(from<4)p=rotate(p,1,-from*Math.PI/2)
   else p=rotate(p,0,from===4?-Math.PI/2:Math.PI/2)
   p=rotate(p,axis,angle)
   // Tilt slightly toward the incoming face while the cube turns.
   return rotate(p,axis===1?0:1,-.22*Math.sin(Math.PI*t))
 }
 ctx.clearRect(0,0,560,510)
 frames.forEach(([normal,u,v],j)=>{
   if(view(normal)[2]<.00001)return
   data[j].forEach((c,k)=>{
     ctx.beginPath()
     for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
       const x=2*(k%size+a)/size-1,y=2*(Math.floor(k/size)+b)/size-1
       const p=view(normal.map((q,i)=>q+x*u[i]+y*v[i]))
       ctx.lineTo(280+168*p[0],254+168*p[1])
     }
     ctx.closePath();ctx.fillStyle=palette[c]||'#f1f0f8';ctx.fill()
     ctx.lineJoin='round';ctx.lineWidth=10;ctx.strokeStyle=ink;ctx.stroke()
   })
 })
 if(t===1&&data.some((face,i)=>view(frames[i][0])[2]>.99&&face.includes(''))){
   ctx.fillStyle=ink
   ctx.beginPath();ctx.arc(280,254,58,0,Math.PI*2);ctx.fill()
   ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 84px sans-serif'
   ctx.fillText('?',280,283)
 }
 if(t<1)animationId=requestAnimationFrame(frame)
 }
 frame(start)
}
function rescue(target){
 const back=target===6?'review()':'edit('+target+')'
 const action=target===0||target===6?back:'turnGuide('+target+',0,true)'
 screen(size,'找回第一面',`<div class="panel stack turnPanel">
 <h2>找找這個圖案</h2>
 <p class="spoken">把第一面朝向自己，轉整顆，讓每一格的位置都一樣。</p>
 <div class="row rescueRefs"><div class="reference">${refFace(0)}<small>${photos[0]?'第一張照片':'第一面'}</small></div>
 ${!stickers[1].includes('')?'<div class="reference">'+refFace(1)+'<small>你的右邊</small></div>':''}</div>
 <p class="muted">${stickers[1].includes('')?'先比對最上面一排，格子要按一樣的順序排列。':'先比對最上面一排。若圖案對稱，請再對照右邊。'}</p>
 <div class="row"><button class="secondary" onclick="${back}">先返回</button>
 <button class="primary" id="found" onclick="${action}">找到了 ${ic('arrow-right')}</button></div></div>`,back)
 say($('.spoken').innerText)
}
