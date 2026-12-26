const levels=[
 {title:'右手轉一轉',desc:'只轉右邊，學會往上和往下。',moves:'R'},
 {title:'上面滑一滑',desc:'記住最後一步，先把它轉回去。',moves:'R U'},
 {title:'四步小口訣',desc:'右上、頂左、右下、頂右。',moves:"R U R' U'"},
 {title:'正面也來轉',desc:'練習看時鐘的方向，搭配右手口訣。',moves:"F R U R' U' F'"}
]
const standard=[...'URFDLB']
function practice(n){
 screen(n,'跟著練習',`<div class="panel stack courses"><h2>從一顆拼好的方塊開始</h2><p class="spoken">白色朝上，綠色朝自己。先跟著轉，再一起還原！</p>
 ${levels.map((l,i)=>`<button onclick="startLevel(${i})"><b>${i+1}</b><span>${l.title}<small>${l.desc}</small></span>${ic('chevron-right')}</button>`).join('')}
 <button class="secondary" onclick="scan(size)">${ic('camera')}方塊是亂的？拍照解題</button></div>`)
 say($('.spoken').innerText)
}
function startLevel(i){
 lesson(new Cube().asString(),standard,levels[i].moves.split(' '),i)
}
let session
function lesson(start,map,moves,level){
 const setup=moves.flatMap(m=>m.endsWith('2')?[m[0],m[0]]:[m])
 const sequence=level===null?setup:setup.concat(Cube.inverse(setup.join(' ')).split(' '))
 const cube=Cube.fromString(start),states=[start]
 sequence.forEach(m=>states.push(cube.move(m).asString()))
 session={map,states,sequence,level}
 if(sequence.length)showStep(0)
 else finish()
}
function colorState(s){
 return [...s].map(c=>session.map[letters.indexOf(c)])
}
function visibleFace(s,f){
 let a=colorState(s).slice(letters.indexOf(f)*9,letters.indexOf(f)*9+9)
 return size===3?a:[a[0],a[2],a[6],a[8]]
}
function checkFaces(s,f){
 return `<div class="checkFaces">${[...(f==='D'?'DFR':f==='L'?'UFL':'UFR')].map(face=>`<div>${tiles(visibleFace(s,face))}${'上右前下左後'[letters.indexOf(face)]}面</div>`).join('')}</div>`
}
const instructions={
 R:['右邊一層','往上推','往下拉'],L:['左邊一層','往下拉','往上推'],
 U:['最上面一層','往左轉','往右轉'],D:['最下面一層','往右轉','往左轉'],
 F:['正面一層','順時鐘轉','逆時鐘轉'],B:['背面一層','上緣往左轉','上緣往右轉']
}
function quiz(){
 const level=session.level
 startLevel(level)
 session.quiz=true
}
function guess(i){
 const {sequence,states,level}=session
 const m=sequence[i],opposite=Cube.inverse(m)
 const options=[m,opposite,m[0]==='U'?'R':'U'].sort(()=>Math.random()-.5)
 screen(size,'猜猜下一步',`<div class="panel stack courses"><h2>怎麼轉回去？</h2>
 <p>想想剛剛最後轉了哪裡。先選答案，再跟動畫做。</p>
 ${checkFaces(states[i])}
 ${options.map((choice,k)=>{
 const words=instructions[choice[0]]
 return `<button onclick="answer(${i},${choice===m},this)"><b>${k+1}</b>${words[0]}，${words[choice.length]}</button>`
 }).join('')}
 <p id="feedback" aria-live="polite"></p>
 <button class="secondary" onclick="showStep(${i})">看提示動畫</button></div>`,'practice(size)')
 say('怎麼轉回去？'+Array.from(document.querySelectorAll('.courses button:not(.secondary)')).map(el=>el.innerText).join('。'))
}
function answer(i,ok,button){
 if(ok){showStep(i);$('.tag').innerText='猜對了！跟著轉';return}
 button.disabled=true
 $('#feedback').innerText='再試一次！同一層，方向相反。'
 say($('#feedback').innerText)
}
function advance(i){
 if(session.quiz&&i>=session.sequence.length/2&&i<session.sequence.length)guess(i)
 else showStep(i)
}
function showStep(i){
 let {level,states,sequence}=session
 if(i===sequence.length)return finish()
 const m=sequence[i],f=m[0],words=instructions[f],dir=words[m.length]
 const demo=level!==null,half=sequence.length/2,prep=demo&&i<half
 const num=demo?i%half+1:i+1,count=demo?half:sequence.length
 const caption=prep?'先轉亂':demo?'轉回來':'一起還原'
 let hint=f==='F'?(m.length===1?'上緣往右，像時鐘指針一樣轉。':'上緣往左，和時鐘指針反方向。'):f==='B'?'正面別動，只撥最遠的那一層。':'固定其他格子，轉到格線對齊。'
 if(i===0)hint=demo?'白色朝上，綠色朝自己。':'拿回拍第一面時的方向，對照下方圖示。'
 else if(demo&&i===half)hint='現在反過來做，先撤銷最後一步。'
 if(f==='L'||f==='D')hint+='（圖中露出'+(f==='L'?'左面':'底面')+'，手上拿法不變。）'
 screen(size,demo?levels[level].title:'一步一步轉',`<div class="panel lesson">
 <div class="between"><span class="tag">${caption}</span><b>第 ${num} / ${count} 步</b></div>
 <progress max="${count}" value="${num}"></progress>
 <div class="teach"><div class="stage"><canvas width="800" height="690" aria-label="${words[0]}${dir}動畫" id="cube"></canvas><button class="secondary" onclick="replay()">${ic('rotate-ccw')}再看一次</button></div>
 <div class="stack guide"><h2 class="spoken">${words[0]}，<span>${dir}</span></h2><p>${hint}</p>
 <div><div class="muted">轉動前，先對對看</div>${checkFaces(states[i],f)}</div>
 <button class="compare" onclick="compareStep()">轉完長什麼樣？${ic('chevron-right')}</button>
 </div></div>
 <div class="row controls"><button class="secondary" ${i?'':'disabled'} onclick="showStep(${i-1})">${ic('chevron-left')}上一步</button>
 <button class="primary" onclick="advance(${i+1})">${i===sequence.length-1?'轉好了！':prep&&num===count?'開始還原':'下一步'}${ic('arrow-right')}</button></div></div>`,demo?'practice(size)':'review()')
 session.index=i;session.text=caption+'。'+hint+words[0]+'，'+dir+'，轉四分之一圈。'
 replay()
}
function compareStep(){
 popup('轉完這一步',`<p>保持拿法不變，看看這三面。</p>${checkFaces(session.states[session.index+1],session.sequence[session.index][0])}<p class="muted">顏色對不上時，先把剛才那一步轉回去，再看一次動畫。</p>`)
}
function replay(){
 cancelAnimationFrame(animationId);say(session.text)
 const start=performance.now(),i=session.index
 function tick(t){
 const progress=Math.min(1,Math.max(0,(t-start-1050)/1550))
 drawCube(session.states[i],session.sequence[i],(1-Math.cos(progress*Math.PI))/2)
 if(progress<1)animationId=requestAnimationFrame(tick)
 }
 tick(start)
}
function finish(){
 const {sequence,states,level}=session
 const done=sequence.length?'六面都拼好了嗎？':'已經是六面同色囉！'
 screen(size,'完成挑戰',`<div class="panel stack win">${ic('trophy')}<h2>${done}</h2>
 ${checkFaces(states.at(-1))}<p>${level===null?'每一面只有一種顏色，就成功了！':'記住，從最後一步開始，往相反方向轉，就能轉回來！'}</p>
 ${level===null?'':'<button class="compare" onclick="quiz()">再玩一次，自己猜下一步 '+ic('circle-play')+'</button>'}
 <div class="row"><button class="secondary" onclick="home()">回首頁</button><button class="primary" onclick="${level!==null&&level<levels.length-1?'startLevel('+(level+1)+')':'practice(size)'}">${level!==null&&level<levels.length-1?'挑戰下一關':'跟著練習'}</button></div></div>`,sequence.length?'showStep(session.sequence.length-1)':'review()')
 say(done)
}
// Coordinates point right, down and towards the viewer. Each tile is projected
// after turning its layer in 3D, then rotating the entire view for readability.
function rotate(p,axis,angle){
 let q=p.slice(),a=(axis+1)%3,b=(axis+2)%3,c=Math.cos(angle),s=Math.sin(angle)
 q[a]=p[a]*c-p[b]*s;q[b]=p[a]*s+p[b]*c;return q
}
const frames=[
 [[0,-1,0],[1,0,0],[0,0,1]],[[1,0,0],[0,0,-1],[0,1,0]],
 [[0,0,1],[1,0,0],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],
 [[-1,0,0],[0,0,1],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]
]
function drawCube(state,m,t,hideArrow=false,focusCorner=false){
 const ctx=$('#cube').getContext('2d'),f=m?.[0]||'R',idx=letters.indexOf(f),normal=frames[idx][0]
 const axis=normal.findIndex(v=>v!==0),sign=normal[axis],direction=!m?0:m.length===1?sign:-sign
 // In an isometric view all three axes have equal projected lengths.
 // Mirror the view for left and bottom turns without changing the tilt.
 const yaw=(f==='L'?1:-1)*Math.PI/4
 const pitch=(f==='D'?1:-1)*Math.asin(1/Math.sqrt(3))
 const view=p=>rotate(rotate(p,1,yaw),0,pitch)
 const project=p=>[400+p[0]*188,345+p[1]*188]
 const transform=(p,moving)=>view(moving?rotate(p,axis,direction*t*Math.PI/2):p)
 const shapes=[],r=1/size
 ctx.clearRect(0,0,800,690)
 for(let x=0;x<size;x++)for(let y=0;y<size;y++)for(let z=0;z<size;z++){
 const center=[x,y,z].map(i=>(2*i+1)*r-1),moving=center[axis]*sign>1-2*r
 frames.forEach(([n,u,v],j)=>{
 const facing=transform(n,moving)
 if(facing[2]<.001)return
 let dot=q=>q.reduce((s,a,k)=>s+a*center[k],0)
 let outer=dot(n)>.99-r
 let col=Math.round((dot(u)+1-r)/2/r),row=Math.round((dot(v)+1-r)/2/r)
 let color=outer?palette[visibleFace(state,letters[j])[row*size+col]]:null
 let points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>transform(center.map((c,k)=>c+r*(n[k]+a*u[k]+b*v[k])),moving))
 // A soft light over the front face helps distinguish the side and bottom.
 const dimCorner=focusCorner&&(x!==size-1||y!==0||z!==size-1)
 const shade=dimCorner ? .5 : .13*Math.max(0,facing[0]*-Math.sign(yaw)+.75*facing[1])
 shapes.push({points:points.map(project),color,moving,shade,depth:transform(center,moving)[2]})
 })
 }
 // The slice plane separates the two groups even during a turn.
 const frontSlice=view(normal)[2]>0
 shapes.sort((a,b)=>a.moving===b.moving?a.depth-b.depth:a.moving===frontSlice?1:-1)
 for(const {points,color,moving,shade} of shapes){
   const [a,b,,d]=points
   ctx.beginPath();points.forEach(p=>ctx.lineTo(...p));ctx.closePath()
   ctx.lineJoin='round';ctx.lineWidth=7;ctx.strokeStyle=ctx.fillStyle=ink
   ctx.stroke();ctx.fill()
   if(!color)continue
   // Draw a square sticker in its face's own coordinate system.
   ctx.save()
   ctx.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1])
   const gap=.016*size
   ctx.beginPath()
   if(ctx.roundRect)ctx.roundRect(gap,gap,1-2*gap,1-2*gap,.085)
   else ctx.rect(gap,gap,1-2*gap,1-2*gap)
   ctx.fillStyle=color;ctx.fill()
   ctx.globalAlpha=shade+(moving?0:.23*Math.min(1,(1-t)*8))
   ctx.fillStyle=ink;ctx.fill()
   ctx.restore()
 }
 if(t>.2||hideArrow||!m)return
 // Draw the motion on the front strip, or the top rear edge for B.
 let pos=sign*(1-r),path=[]
 for(let i=0;i<=24;i++){
 let d=direction*(i/12-1)*.72
 let p=axis===0?[pos,-d,1]:axis===1?[d,pos,1]:f==='F'?[Math.sin(d)*.81,-Math.cos(d)*.81,1]:[d,-1,pos]
 path.push(project(view(p)))
 }
 let [a,b]=path.at(-1),[c,d]=path.at(-3),ang=Math.atan2(b-d,a-c)
 ctx.lineCap='round'
 for(let [width,color] of [[31,ink],[16,'#fff']]){
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();path.forEach(p=>ctx.lineTo(...p));ctx.stroke()
 ctx.beginPath()
 for(let off of [-.65,.65]){
 ctx.moveTo(a,b);ctx.lineTo(a-49*Math.cos(ang+off),b-49*Math.sin(ang+off))
 }
 ctx.stroke()
 }
}
