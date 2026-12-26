// A profile contains scores only. Pictures and in-progress positions stay in RAM.
const pupils=['小兔','小獅'],storeKey='cube-school-students-v1'
let ledger={active:0,books:[{},{}]},canSave=true,attempt=null,checking=false
try{
 const saved=JSON.parse(localStorage.getItem(storeKey))
 if(saved&&[0,1].includes(saved.active)&&saved.books?.[0]&&saved.books?.[1])ledger=saved
}catch{canSave=false}
function saveBook(){
 try{localStorage.setItem(storeKey,JSON.stringify(ledger))}catch{canSave=false}
}
const chapters={
 corner:['認識角塊','找出同一個角的三種顏色。','每個小角有三張貼紙。看看屋頂、前面和右面碰在一起的地方。'],
 hands:['右手小口訣','記住四個動作，按順序選出來。','右上、頂左、右下、頂右。只有右邊和最上面會動。'],
 flower:['小白花','在黃色中心旁，集滿四片白花瓣。','找只有兩種顏色的白色邊塊。花瓣的位置被占了？先轉動頂層讓出空位，再把白色送上來。四個角可以是任何顏色。'],
 cross:['白色十字','白色十字朝下，四個側色都對準中心。','轉頂層，讓白花瓣旁邊的顏色跟中心一樣。把這一面轉兩下，白色就會到下面。每片花瓣都這樣做。'],
 white:['拼出白色面','把四個白色小角放在底面。','先放好一個白角。接著找也有白色的角，讓相同的側色靠在一起。試著用右手口訣把角送下去。'],
 base:['白色第一層','白色朝下，四個側面的底排也要各自同色。','看白角另外兩個顏色，把它放在這兩色中間的家上方。家在右前方時，重複右手口訣，直到白色朝下。放錯的角先轉上來。'],
 middle:['中間層','保留白色底層，拼好四面中間一排。','頂層找沒有黃色的邊塊。先讓前面的色塊對準中心，看上面那個顏色的家在左邊還是右邊。先往反方向推，再送進去。'],
 plus:['黃色十字','頂面拼出黃十字，下面兩層保持完整。','只看黃色邊塊。直線要橫放，轉角要放在左上方。做一次口訣，再觀察變化。只有黃點時，先做一次。'],
 yellow:['拼出黃色面','讓上面全黃，下面拼好的部分要保留。','只有一個黃角朝上時，把它放在左前角。看看右前角的黃色是不是朝前。照示範做完一整組，再數一數黃角。'],
 corners:['角塊回家','黃色朝上，四面的頂層角塊都要對準中心。','找側面像眼睛的同色角對。轉頂層讓它們對準中心。還有兩角要交換？把它們放在右邊，再做換角口訣。'],
 done:['六面還原','讓每一面都只有一種顏色。','只剩三個邊要換？把完成的一面放在後面，看看前面那格要往哪邊走。沒有完成的側面時，先做一組再看。']
}
function chapter(id,n=size){
 if(id==='done'&&n===2)return ['交換最後的角','四個側面也要各自同色，完成六面。','先轉最上面試著對齊。找側面兩個同色的上角，放在左邊，再交換右側兩角。找不到同色的一對，就先換一次。']
 if(id==='base'&&n===3)return [chapters.base[0],'白色十字的四個角也拼好，側面底排對準中心。',chapters.base[2]]
 return chapters[id]
}
function score(n,id){
 return ledger.books[ledger.active][n+id]||{best:0,streak:0,count:0}
}
function stars(num){
 return '<span class="rating" aria-label="'+num+' 顆星">'+[1,2,3].map(i=>'<span class="'+(i<=num?'gold':'')+'">'+ic('star')+'</span>').join('')+'</span>'
}
function pupilBadge(i){
 return '<span aria-hidden="true">'+(i?'🦁':'🐰')+'</span>'+pupils[i]
}
function profiles(){
 return '<div class="pupils">'+pupils.map((name,i)=>'<button aria-pressed="'+(i===ledger.active)+'" onclick="selectPupil('+i+')">'+pupilBadge(i)+'</button>').join('')+'</div>'
}
function selectPupil(i){
 ledger.active=i;saveBook()
 if($('#records'))records(size)
 else home()
}
function switchSize(n,fn){
 return '<div class="pupils">'+[2,3].map(k=>'<button aria-pressed="'+(k===n)+'" onclick="'+fn+'('+k+')">'+k+'×'+k+'</button>').join('')+'</div>'
}
function records(n){
 const items=paths[n].map(id=>score(n,id))
 screen(n,'我的成就',`<div id="records" class="panel stack academy">
 <div class="between badges">${profiles()}${switchSize(n,'records')}</div>
 <div class="summary">${ic('trophy')}<div><h2>${items.reduce((a,r)=>a+r.best,0)} / ${items.length*3} 顆星</h2>通過 ${items.filter(s=>s.best).length} 關・熟練 ${items.filter(s=>s.medal).length} 關</div></div>
 <p class="muted">學習拿兩星，看示範拿一星。自己挑戰不看提示拿三星，連續三次獨立過關獲得熟練章。</p>
 ${paths[n].map((id,i)=>{
 const r=items[i]
 return `<button class="chapter" onclick="beginChapter(${i},true)"><span class="num">${i+1}</span><span>${chapter(id,n)[0]}<small>${r.graduate?'🎓 已畢業・':''}${r.medal?'🏅 已熟練':'連續獨立 '+r.streak+' / 3'}・實體通過 ${r.real||0} 次${r.time?'・最快 '+r.time+' 秒':''}</small></span>${stars(r.best)}</button>`
 }).join('')}
 <p class="muted">${canSave?'紀錄存在這個瀏覽器，清除網站資料會一起刪除。':'瀏覽器不允許儲存，本次關閉後會失去紀錄。'}</p></div>`)
}
function totalStars(n){return paths[n].reduce((sum,id)=>sum+score(n,id).best,0)}
function book(n,challenge=false){
 attempt=null;checking=false;photos=[];stickers=[]
 const list=paths[n],next=list.findIndex(id=>score(n,id).best<(challenge?3:1))
 screen(n,challenge?'自己挑戰':'我要學會',`<div class="panel stack academy">
 <div class="between"><span class="tag">${pupilBadge(ledger.active)}</span><button class="recordLink" onclick="records(size)">${ic('star')}${totalStars(n)} / ${list.length*3} 顆星</button></div>
 <p class="spoken">${challenge?'先自己試試看。卡住時，隨時可以拿提示。':'從第一關開始，或選一關加強練習。'}</p>
 <div class="chapters">${list.map((id,i)=>`<button class="chapter ${next===i?'recommended':''}" onclick="beginChapter(${i},${challenge})">
 <span class="num">${i+1}</span><span>${chapter(id,n)[0]}${score(n,id).medal?' 🏅':''}${next===i?'<small>從這裡繼續</small>':''}</span>${stars(score(n,id).best)}${ic('chevron-right')}</button>`).join('')}</div>
 ${challenge?'<button class="primary" onclick="graduate()">'+ic('trophy')+'畢業挑戰・從打亂開始</button>':''}
 <button class="secondary" onclick="practice(size)">${ic('circle-play')}口訣練習與記憶遊戲</button>
 <button class="compare" onclick="book(size,${!challenge})">${challenge?'回去學一學':'自己挑戰'}${ic('arrow-right')}</button></div>`)
}
function beginChapter(i,challenge=false){
 const id=paths[size][i]
 attempt={i,id,challenge,assist:challenge?0:1,hint:0,started:Date.now(),history:[],done:false}
 if(!voiceChosen&&window.speechSynthesis){voice=true;soundIcon()}
 overview()
}
function targetFace(id){
 const a=Array(size*size).fill(''),last=a.length-1
 let label='上面'
 if(['white','base','middle','cross'].includes(id)){
   label='底面';a.fill('U')
   if(id==='cross')for(const k of [0,2,6,8])a[k]=''
 }else if(id==='flower'||id==='plus'){
   a[4]='D'
   for(const k of [1,3,5,7])a[k]=id==='flower'?'U':'D'
 }else if(id==='corner'||id==='hands'){
   return mascot(2)
 }else a.fill('D')
 const faces=[[a,label]]
 if(['base','middle','cross','corners','done'].includes(id)){
   const face=Array(size*size).fill('')
   if(size===3)face[4]='F'
   for(let k=0;k<=last;k++){
     if(id==='done'||id==='middle'&&k>=size||id==='base'&&k>=a.length-size||id==='cross'&&k===7||id==='corners'&&k!==1)face[k]='F'
   }
   faces.push([face,'側面例子'])
 }
 return faces.map(([v,l])=>'<div>'+tiles(v).replaceAll('background:#eeedf5','background:#989bb2')+'<small>'+l+'</small></div>').join('')
}
function overview(){
 checking=false;photos=[];stickers=[]
 const {i,id,challenge}=attempt,[title,goal,tip]=chapter(id)
 const quizOnly=!goals[id],cross=id==='cross'
 const single=id==='white'||id==='flower'
 const orient=size===3?'黃心朝上，白心朝下。':id==='white'?'把白色拼在底面。':'白色放在下面，拼好的那層別弄亂。'
 const check=`<button class="primary" onclick="startCheck(${single})">${ic('camera')}檢查我的方塊</button>`
 const play=`<button class="${challenge?'secondary':'primary'}" onclick="virtualStart()">${ic('hand')}${challenge?'在螢幕上挑戰':'換我轉轉看'}</button>`
 screen(size,'第 '+(i+1)+' 關',`<div class="panel stack academy overview">
 <div class="between"><span class="tag">${challenge?'自己挑戰':'我要學會'}</span>${stars(score(size,id).best)}</div>
 <h2>${title}</h2><div class="targets">${targetFace(id)}</div>
 ${!quizOnly&&!['white','yellow','done'].includes(id)?'<small class="muted">灰格可以是任何顏色</small>':''}
 <p class="spoken">${goal}${quizOnly?'':(single?'':' '+orient)}</p>
 ${!challenge?'<div class="coachNote">'+tip+'</div>':''}
 ${quizOnly?`<button class="primary" onclick="quizStart()">${ic('play')}開始挑戰</button>${id==='hands'&&!challenge?'<button class="secondary" onclick="exampleDemo()">看四步動畫</button>':''}`:
 challenge?check+play:`<div class="row"><button class="secondary" onclick="exampleDemo()">${ic('circle-play')}看示範</button>${play}</div><button class="compare" onclick="startCheck(${single})">${ic('camera')}檢查我的方塊</button>`}
 ${!quizOnly?`<p class="muted">${single?'只需拍一面或填色。':'拍六面或填色，檢查前面拼好的部分。'}${cross?'十字的側色也要正確。':''}</p>${single?'<button class="rescue" onclick="startCheck(false)">拍六面，找我的下一步</button>':''}`:''}
 </div>`,'book(size,'+challenge+')')
 say(title+'。'+$('.spoken').innerText+(challenge?'':tip))
}
function assist(level){
 attempt.assist=Math.max(attempt.assist,level)
}
function award(real=false){
 const a=attempt
 if(a.done)return
 a.done=true
 const grade=a.assist===2?1:a.assist===1?2:3,r=score(size,a.id)
 r.count++;r.best=Math.max(r.best,grade)
 r.streak=grade===3?Math.min(3,r.streak+1):0
 if(r.streak>=3)r.medal=true
 if(real)r.real=(r.real||0)+1
 const seconds=Math.max(1,Math.round((Date.now()-a.started)/1000))
 if(a.graduation&&grade===3)r.graduate=true
 if(a.challenge&&grade===3&&!real&&!a.graduation)r.time=Math.min(r.time||Infinity,seconds)
 ledger.books[ledger.active][size+a.id]=r;saveBook()
 checking=false;stickers=[];photos=[]
 const next=a.i+1<paths[size].length
 const text=a.graduation&&grade===3?'恭喜畢業！自己拼完六面了！':grade===3?'自己完成了！':grade===2?'練習成功！':'跟著示範完成了！'
 screen(size,'過關了',`<div class="panel stack academy result">
 ${ic('trophy')}<h2 class="spoken">${text}</h2>${stars(grade)}
 <p>${chapter(a.id)[0]}・${real?'實體驗收':!goals[a.id]?'小測驗':'螢幕練習'}${a.challenge?'・'+seconds+' 秒':''}</p>
 <p class="coachNote">${r.medal?'🏅 拿到熟練章！':'連續獨立完成 '+r.streak+' / 3 次'}${grade<3?'　下次試試不看提示。':''}</p>
 ${next?`<button class="primary" onclick="beginChapter(${a.i+1},${a.challenge})">下一關・${chapter(paths[size][a.i+1])[0]}${ic('arrow-right')}</button>`:'<button class="primary" onclick="records(size)">看看我的成就</button>'}
 <button class="secondary" onclick="${a.graduation?'graduate()':'beginChapter('+a.i+',true)'}">再挑戰一次</button>
 ${!next&&!a.graduation?'<button class="secondary" onclick="graduate()">畢業挑戰・從打亂開始</button>':''}
 <button class="compare" onclick="book(size,${a.challenge})">回到關卡</button></div>`,'book(size,'+a.challenge+')')
 say(text+(r.streak===3?'拿到熟練章了！':''))
}
