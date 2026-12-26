function startCheck(single){
 checking=single?'single':'full'
 scan(size,true)
}
function holdText(){
 if(checking==='single')return size===2?'只拍想拼成白色的那一面。':'只拍黃色中心的那一面。'
 return size===3?'黃色中心朝上，選一個側面朝自己。':'白色要拼在下面，選一個側面朝自己。'
}
function quickCheck(){
 const face=stickers[0]
 const good=size===2?face.filter(c=>c==='U').length:
   [1,3,5,7].filter(i=>face[i]==='U').length
 if(size===3&&face[4]!=='D')return popup('找找黃心','<p>把黃色中心那面朝向鏡頭，再拍一張。</p>')
 if(good===4)return award(true)
 const msg=size===3?'有 '+good+' 片白花瓣，還差 '+(4-good)+' 片。':'有 '+good+' 格白色，還差 '+(4-good)+' 格。'
 say(msg)
 popup('再試一次',`<p>${msg}</p><button class="compare" id="quickTip">給我提示</button><div id="quickAdvice"></div>
 <button class="secondary" id="fullScan">拍六面找下一步</button>`,'再拍這一面',()=>startCheck(true))
 $('#quickTip').onclick=()=>{
   assist(1)
   $('#quickAdvice').innerText=chapter(attempt.id)[2]
   say($('#quickAdvice').innerText)
 }
 $('#fullScan').onclick=()=>{dialog.close();startCheck(false)}
}
// 2x2 has no centres. Rotate the colour reference, keeping the actual photo
// positions fixed, and favour an already completed white layer.
function orientCheck(start,map,n){
 if(n===3){
   if(map[0]!=='D'||map[3]!=='U')return null
   return {cube:Cube.fromString(start),map}
 }
 let best
 for(const turn of ['','x','x2',"x'",'z',"z'"])for(const spin of ['','y','y2',"y'"]){
   const ref=new Cube().move([turn,spin].filter(Boolean).join(' ')).center.map(i=>map[i])
   if(ref[3]!=='U'||ref[0]!=='D')continue
   const state=[...start].map((f,i)=>[0,2,6,8].includes(i%9)?letters[ref.indexOf(map[letters.indexOf(f)])]:f).join('')
   const cube=Cube.fromString(state)
   const fit=lowerIds.filter(i=>cornerHome(cube,i)).length
   if(!best||fit>best.fit)best={fit,cube,map:ref}
 }
 return best
}
function gradePhotos(start,map){
 if(attempt.id==='done'&&stickers.every(face=>new Set(face).size===1))return award(true)
 const ref=orientCheck(start,map,size)
 if(!ref)return review('請確認黃白兩色相對，黃心朝上，白心朝下，再拍六面。')
 if(reachedGoal(ref.cube,size,attempt.id))return award(true)
 attempt.reference=ref
 attempt.photoHint=0
 attempt.solution=null
 checkedResult()
}
function checkedResult(){
 const a=attempt,{cube,map}=a.reference
 session={map}
 const failed=paths[size].filter(id=>goals[id]&&id!=='flower').find(id=>!goals[id](cube,size))
 const id=a.id==='flower'?'flower':failed
 let msg=chapter(id)[1]
 if(id==='flower')msg='已經有 '+petals(cube).length+' / 4 片白花瓣。'
 if(id==='base'&&whiteFace(cube))msg='白面完成了！再看四邊的底排，還有顏色沒對齊。'
 screen(size,'檢查結果',`<div class="panel stack academy demo">
 <h2>再看看「${chapter(id)[0]}」</h2><p class="spoken">${msg}</p>
 <div class="stage"><canvas id="cube" width="800" height="690" aria-label="拍下的方塊"></canvas></div>
 <p class="muted">第一面朝自己，手上拿法不變。</p>
 <p id="response" role="status"></p>
 <button id="clue" class="secondary" onclick="photoTip()">${ic('lightbulb')}給我提示</button>
 <button class="primary" onclick="startCheck(false)">${ic('camera')}轉好再拍一次</button>
 <div class="row"><button class="compare" onclick="review()">改照片</button><button class="compare" onclick="overview()">回到這一關</button></div></div>`,'review()')
 drawCube(cube.asString(),null,1)
 say(msg)
 if(a.photoHint)paintPhotoHint()
}
function photoTip(){
 const a=attempt
 if(a.photoHint>=3)return demoStart(a.reference.cube.clone(),a.reference.map,'real',a.solution)
 if(!a.solution)a.solution=lessonPlan(a.reference.cube,size,a.id)
 assist(1);a.photoHint++
 paintPhotoHint()
}
function paintPhotoHint(){
 const {reference,photoHint,solution}=attempt
 paintAdvice(reference.cube,photoHint,solution[0])
}
