const moveLabels={
 R:['右上','右下'],L:['左下','左上'],U:['頂左','頂右'],D:['底右','底左'],
 F:['前順','前逆'],B:['背左','背右']
}
const shortMove=m=>moveLabels[m[0]][m.length-1]
const longMove=m=>instructions[m[0]][0]+'，'+instructions[m[0]][m.length]
const moveList=[...'RULDFB'].flatMap(f=>[f,f+"'"])
function setupFor(id,n){
 if(id==='flower')return new Cube().move('R2 B2 L2 F')
 if(id==='cross')return new Cube().move('F2 R2 B2 L2')
 if(id==='hands')return new Cube()
 const algo={white:recipes.insert,base:n===3?recipes.insert:recipes.swap.replace(/[UDFB]/g,f=>'DUBF'['UDFB'.indexOf(f)]),
 middle:recipes.right,plus:recipes.cross,yellow:recipes.sun,corners:recipes.swap,done:n===2?recipes.swap:recipes.cycle}[id]
 return new Cube().move(Cube.inverse(algo))
}
function trainingPlan(c,n,id){
 if(id==='hands')return quarterMoves(recipes.insert).map((move,offset)=>({move,offset,formula:recipes.insert,why:chapters.hands[2]}))
 return lessonPlan(c,n,id)
}
function exampleDemo(){
 demoStart(setupFor(attempt.id,size),schoolMap,'example')
}
function demoStart(c,map,source,steps=trainingPlan(c,size,attempt.id)){
 if(!steps.length)return
 assist(2)
 const states=[c.asString()]
 for(const step of steps)states.push(c.move(step.move).asString())
 session={map,states,steps,source,index:0,sequence:steps.map(s=>s.move)}
 demoStep(0)
}
function leaveDemo(){
 if(session.source==='real')return checkedResult()
 if(session.source==='play')return virtualBoard()
 overview()
}
function demoStep(i){
 const {steps,source}=session
 if(i===steps.length){
   if(source==='real')return startCheck(false)
   if(attempt.id==='hands')return quizStart()
   if(source==='play')return virtualBoard()
   return virtualStart()
 }
 const {move,formula,why,stage,offset}=steps[i]
 session.index=i;session.text=longMove(move)+'，轉四分之一圈。'
 const title=stage&&!(attempt.id==='white'&&stage==='base')?chapter(stage)[0]:chapter(attempt.id)[0]
 const hint=move[0]==='D'?'圖中露出底面，拿法不變。':move[0]==='L'?'圖中露出左面，拿法不變。':''
 const last=i===steps.length-1
 screen(size,title,`<div class="panel stack academy demo">
 <div class="between"><span class="tag">${source==='real'?'我的方塊':source==='play'?'從這裡開始':'範例示範'}</span>第 ${i+1} / ${steps.length} 步</div>
 <div class="stage"><canvas id="cube" width="800" height="690" aria-label="${longMove(move)}"></canvas>
 <button class="secondary" onclick="replay()">${ic('rotate-ccw')}再看一次</button></div>
 <h2 class="spoken">${longMove(move)}</h2>
 <div class="formula">${quarterMoves(formula).map((m,j)=>'<span '+(j===offset?'aria-current="step"':'')+'>'+shortMove(m)+'</span>').join('')}</div>
 <p class="coachNote">${hint}${why}</p>
 <div class="row"><button class="secondary" onclick="demoStep(${i-1})" ${i?'':'disabled'}>上一步</button>
 <button class="primary" onclick="demoStep(${i+1})">${last?(source==='real'?'重新驗收':'換我試試'):'下一步'}${ic('arrow-right')}</button></div>
 <button class="compare" onclick="memoryStart()">${ic('sparkles')}記住這一組</button></div>`,i?'demoStep('+(i-1)+')':'leaveDemo()')
 replay()
}
function memoryStart(){
 const {steps,index}=session
 const seq=quarterMoves(steps[index].formula)
 const at=steps[index].offset||0
 const skip=Math.max(0,at-index)
 quizStart(seq.slice(skip),session.states[Math.max(0,index-at)],session)
}
function quizStart(seq=quarterMoves(recipes.insert),start=new Cube().asString(),resume=null){
 const a=attempt
 a.question=0;a.resume=resume;a.seq=seq;a.initial=start
 if(a.id==='corner'){
   const pick=options=>options[Math.floor(Math.random()*options.length)]
   const rot=new Cube().move(pick(['x','z','x2',"x'","z'",'y'])+' '+pick(['y','y2',"y'"]))
   a.quizMap=rot.center.map(i=>standard[i])
   a.answers=[a.quizMap[0],a.quizMap[2],a.quizMap[1]]
   a.initial=new Cube().asString()
 }
 askQuestion()
}
function askQuestion(){
 const a=attempt,i=a.question,corner=a.id==='corner'
 const total=corner?3:a.seq.length
 if(i===total){
   if(!a.resume)return award()
   session=a.resume;a.resume=null
   demoStep(session.index)
   popup('記住了！','<p>這一組都答對了。現在把它用在方塊上。</p>','回到示範',replay)
   return
 }
 session={map:corner?a.quizMap:a.resume?.map||schoolMap}
 const state=corner?a.initial:Cube.fromString(a.initial).move(a.seq.slice(0,i).join(' ')).asString()
 const answer=corner?a.answers[i]:a.seq[i]
 const choices=(corner?[...letters]:[answer,Cube.inverse(answer),answer[0]==='R'?'U':'R']).sort(()=>Math.random()-.5)
 const prompt=corner?'亮起來的角，'+['上面','前面（圖的左邊）','右面'][i]+'是哪一色？':'第 '+(i+1)+' 步，手要怎麼動？'
 screen(size,corner?'找找顏色':'記憶挑戰',`<div class="panel stack academy">
 <div class="between"><span class="tag">${corner?'認識角塊':'猜下一步'}</span>${i+1} / ${total}</div>
 <div class="stage"><canvas id="cube" width="800" height="690" aria-label="方塊題目"></canvas></div>
 <h2 class="spoken">${prompt}</h2>
 <div class="choices">${choices.map(c=>'<button class="secondary" '+(corner?'style="background:'+palette[c]+'"':'')+'>'+(corner?colorNames[letters.indexOf(c)]:shortMove(c))+'</button>').join('')}</div>
 <p id="response" role="status"></p>
 <button class="compare" id="clue">${ic('lightbulb')}給我提示</button></div>`,a.resume?'resumeDemo()':'overview()')
 drawCube(state,null,1,true,corner)
 say(prompt)
 const buttons=[...document.querySelectorAll('.choices button')]
 function clue(){
   assist(1)
   const msg=corner?'看清楚，是'+colorNames[letters.indexOf(answer)]+'色。':longMove(answer)
   $('#response').innerText=msg;say(msg)
   if(!corner)drawCube(state,answer,0)
 }
 $('#clue').onclick=clue
 buttons.forEach((b,k)=>b.onclick=()=>{
   if(choices[k]!==answer){
     assist(1);b.disabled=true;$('#response').innerText='再想一想，試試別的答案。';say($('#response').innerText);return
   }
   buttons.forEach(el=>el.disabled=true);$('#clue').disabled=true
   $('#response').innerText='答對了！'
   a.question++
   if(corner)askQuestion()
   else animateChoice(state,answer,askQuestion)
 })
}
function resumeDemo(){
 session=attempt.resume;attempt.resume=null;demoStep(session.index)
}
function animateChoice(state,move,done){
 const start=performance.now()
 function frame(now){
   const t=Math.min(1,(now-start)/510)
   drawCube(state,move,(1-Math.cos(Math.PI*t))/2)
   if(t<1)animationId=requestAnimationFrame(frame)
   else done()
 }
 frame(start)
}
function graduate(){
 beginChapter(paths[size].length-1,true)
 attempt.graduation=true
 attempt.scramble=Cube.random()
 virtualStart()
}
function virtualStart(){
 const a=attempt
 a.history=[];a.hint=0;a.plan=null;a.cube=a.scramble?.clone()||setupFor(a.id,size)
 virtualBoard()
}
function virtualBoard(){
 const a=attempt
 session={map:schoolMap}
 const [title,goal]=chapter(a.id)
 screen(size,a.graduation?'畢業挑戰':title,`<div class="panel stack academy desk">
 <div class="between"><span class="tag">螢幕練習</span>
 <button class="compare" onclick="undoMove()" id="undo">${ic('rotate-ccw')}退一步</button></div>
 <p class="spoken">${goal}</p>
 <div class="stage"><canvas id="cube" width="800" height="690" aria-label="可轉動的練習方塊"></canvas></div>
 <div id="miniFaces"></div>
 <div class="keys">${moveList.map(m=>'<button class="secondary" aria-label="'+longMove(m)+'">'+shortMove(m)+'</button>').join('')}</div>
 <p id="response" role="status"></p>
 <div class="between"><button class="compare" id="clue" onclick="moreHint()">${ic('lightbulb')}給我提示</button>
 <button onclick="virtualStart()">重新練習</button></div></div>`,a.graduation?'book(size,true)':'overview()')
 document.querySelectorAll('.keys button').forEach((b,i)=>b.onclick=()=>tryMove(moveList[i]))
 paintDesk();say(goal)
}
function paintDesk(){
 const a=attempt,s=a.cube.asString()
 drawCube(s,null,1)
 $('#undo').disabled=!a.history.length
 $('#miniFaces').innerHTML=[...'UFRDLB'].map(f=>'<div>'+tiles(visibleFace(s,f))+'上前右下左後'['UFRDLB'.indexOf(f)]+'</div>').join('')
 const current=a.id==='flower'?'花瓣 '+petals(a.cube).length+' / 4・':''
 $('#response').innerText=current+(a.history.length?'已轉 '+a.history.length+' 步':'點按鈕轉一層，試試看。')
 document.querySelectorAll('.keys button').forEach(b=>b.classList.remove('suggested'))
 if(a.hint)showHint();else $('#clue').innerHTML=ic('lightbulb')+'給我提示'
}
function tryMove(m){
 const a=attempt,s=a.cube.asString()
 a.history.push(s);a.cube.move(m)
 if(a.plan?.[0]?.move===m)a.plan.shift()
 else a.plan=null
 a.hint=0
 const keys=document.querySelectorAll('.desk button')
 keys.forEach(b=>b.disabled=true)
 say(longMove(m))
 animateChoice(s,m,()=>{
   keys.forEach(b=>b.disabled=false)
   if(reachedGoal(a.cube,size,a.id))return award()
   paintDesk()
 })
}
function undoMove(){
 const a=attempt
 if(!a.history.length)return
 a.cube=Cube.fromString(a.history.pop());a.plan=null;a.hint=0
 paintDesk()
}
function moreHint(){
 const a=attempt
 if(a.hint>=3){
   return demoStart(a.cube.clone(),schoolMap,'play',a.plan)
 }
 assist(1);a.hint++
 showHint()
}
function showHint(){
 const a=attempt
 if(!a.plan?.length)a.plan=lessonPlan(a.cube,size,a.id)
 paintAdvice(a.cube,a.hint,a.plan[0])
}
function paintAdvice(cube,hint,{move,why}){
 const text=[why,'看亮起來的'+instructions[move[0]][0]+'。',longMove(move)][hint-1]
 document.querySelectorAll('.keys button').forEach((b,i)=>b.classList.toggle('suggested',hint===2?moveList[i][0]===move[0]:hint===3&&moveList[i]===move))
 if(hint>1)drawCube(cube.asString(),move,0,hint===2)
 $('#response').innerText=text;say(text)
 $('#clue').innerHTML=ic('lightbulb')+(hint===3?'看完整示範':'再給我提示')
}
