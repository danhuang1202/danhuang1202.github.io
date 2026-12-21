const $=s=>document.querySelector(s), main=$('main'), dialog=$('dialog'), ic=n=>icons[n]
let size=2,voice=false,voiceChosen=false,worker,animationId
$('.brand').innerHTML=logo+'方塊小學堂'
$('.help').innerHTML=ic('circle-question-mark')+'怎麼玩'
function soundIcon(){
 $('#sound').innerHTML=ic(voice?'volume-2':'volume-x')
 $('#sound').title=voice?'關閉語音':'開啟語音'
 $('#sound').setAttribute('aria-label',$('#sound').title)
 $('#sound').setAttribute('aria-pressed',voice)
}
soundIcon()
function say(t){
 if(!voice||!window.speechSynthesis)return
 speechSynthesis.cancel()
 let msg=new SpeechSynthesisUtterance(t)
 msg.lang='zh-TW';msg.rate=.85
 speechSynthesis.speak(msg)
}
function toggleVoice(){
 if(!window.speechSynthesis)return popup('語音暫時不可用','<p>請換用支援中文語音的瀏覽器。</p>')
 voiceChosen=true;voice=!voice;soundIcon();speechSynthesis.cancel()
 say($('.spoken')?.innerText||'一起來玩魔術方塊吧！')
}
function popup(title,content,action='知道了',fn=()=>{}){
 dialog.innerHTML=`<div class="between popupHead"><h2>${title}</h2><button aria-label="關閉" onclick="dialog.close()">${ic('x')}</button></div>${content}<button class="primary">${action}</button>`
 dialog.querySelector('.primary').onclick=()=>{dialog.close();fn()}
 dialog.showModal()
}
function help(){
 popup('怎麼玩？',`<p>① <b>第一次玩</b>　選「跟著練習」，拿一顆六面都拼好的方塊，跟著動畫把它轉亂，再學著轉回來。</p>
 <p>② <b>已經轉亂了</b>　選「拍照開始」再按「自動拍六面」，允許使用相機。讓方塊填滿白框，拿穩一下就會自動拍。打開小喇叭，照著動畫轉整顆。忘記方向時，按「我忘記方向了」，對照第一面再出發。用一般的白、黃、紅、橘、藍、綠方塊。照片只在這台裝置處理。</p>
 <p>③ <b>跟著箭頭轉</b>　拿穩方塊，每次只轉一層。看不清楚就按「再看一次」，也可以打開上方的小喇叭。</p>
 <p class="muted">語音需裝置支援中文朗讀。兄姊可以先挑戰 3×3，剛開始玩可以從 2×2 試試看。</p>`)
}
function stop(){
 closeLive()
 window.speechSynthesis?.cancel()
 cancelAnimationFrame(animationId)
 worker?.terminate();worker=null
}
function home(){
 photos=[];stickers=[];stop();window.scrollTo(0,0)
 $('#doodles').hidden=false
 main.className=''
 main.innerHTML=`<div class="intro"><h1>選一顆<span>魔術方塊${svg('0 0 224 15','<path stroke="#ffbf36" stroke-width="6" d="M4 11Q104 -2 219 10"/>')}</span>吧！</h1><p>拍下你的方塊，跟著動畫一步一步轉</p></div>
 <div class="cards">${[2,3].map(n=>`<section class="card ${n===3?'orange':''}">
 <span class="badge">${ic('star').repeat(n-1)}${n===2?'入門版':'進階版'}</span>
 ${mascot(n)}
 <h2><b>${n}×${n}</b> 魔術方塊</h2>
 <p>${n===2?'格子少少，小手也能輕鬆轉！':'多一點挑戰，變身方塊高手！'}</p>
 <button class="primary" onclick="scan(${n})">${ic('camera')}拍照開始</button>
 <button class="practice" onclick="practice(${n})">${ic('circle-play')}跟著練習${ic('chevron-right')}</button>
 </section>`).join('')}</div>`
}
function screen(n,title,content,back='home()'){
 stop();size=n;$('#doodles').hidden=true
 main.className=n===3?'orange':''
 main.innerHTML=`<div class="stepHead"><button class="back" aria-label="返回" onclick="${back}">${ic('arrow-left')}</button><h1>${n}×${n}　${title}</h1></div>${content}`
 window.scrollTo(0,0)
}
