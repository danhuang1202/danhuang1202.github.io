// Lessons use yellow up and white down. Letters here are positions, not paint.
const schoolMap=[...'DLFURB']
const recipes={
 insert:"R U R' U'",
 right:"U R U' R' U' F' U F",
 left:"U' L' U L U F U' F'",
 cross:"F R U R' U' F'",
 sun:"R U R' U R U2 R'",
 swap:"R U R' U' R' F R2 U' R' U' R U R' F'",
 cycle:"R U' R U R U R U' R' U' R2"
}
const paths={
 2:['corner','hands','white','base','yellow','done'],
 3:['flower','cross','base','middle','plus','yellow','corners','done']
}
const sides='FRBL', upperIds=[0,1,2,3],lowerIds=[4,5,6,7],belt=[8,9,10,11]
const cornerHome=(c,i)=>c.cp[i]===i&&!c.co[i]
const edgeHome=(c,i)=>c.ep[i]===i&&!c.eo[i]
const petals=c=>upperIds.filter(i=>lowerIds.includes(c.ep[i])&&!c.eo[i])
const whiteFace=c=>lowerIds.every(i=>lowerIds.includes(c.cp[i])&&!c.co[i])
const whiteCross=c=>lowerIds.every(i=>edgeHome(c,i))
const baseDone=(c,n)=>lowerIds.every(i=>cornerHome(c,i))&&(n===2||whiteCross(c))
const midDone=c=>baseDone(c,3)&&belt.every(i=>edgeHome(c,i))
const yellowPlus=c=>midDone(c)&&upperIds.every(i=>!c.eo[i])
const yellowDone=(c,n)=>(n===2?baseDone(c,2):yellowPlus(c))&&upperIds.every(i=>!c.co[i])
const cornersDone=(c,n)=>yellowDone(c,n)&&upperIds.every(i=>cornerHome(c,i))
const goals={
 flower:c=>petals(c).length===4,cross:whiteCross,white:whiteFace,base:baseDone,
 middle:midDone,plus:yellowPlus,yellow:yellowDone,corners:cornersDone,
 done:(c,n)=>cornersDone(c,n)&&(n===2||upperIds.every(i=>edgeHome(c,i)))
}
// A 2x2 has no centres to distinguish whole-cube rotations.
function reachedGoal(c,n,id){
 if(n!==2||!['base','yellow','done'].includes(id))return goals[id](c,n)
 const s=c.asString()
 const uniform=(face,indices)=>new Set(indices.map(i=>s[9*face+i])).size===1
 if(id==='done')return [0,1,2,3,4,5].every(i=>uniform(i,[0,2,6,8]))
 return whiteFace(c)&&[1,2,4,5].every(i=>uniform(i,[6,8]))&&(id==='base'||uniform(0,[0,2,6,8]))
}
function quarterMoves(text){
 return text.split(' ').filter(Boolean).flatMap(m=>m.endsWith('2')?[m[0],m[0]]:[m])
}
function rotateRecipe(text,k){
 return text.replace(/[FRBL]/g,f=>sides[(sides.indexOf(f)+k)%4])
}
const topTurns=['U',"U'",'U2']
const around=(...texts)=>upperIds.flatMap(k=>texts.map(t=>rotateRecipe(t,k)))
const actions={
 flower:[...topTurns,...around('F',"F'",'F2'),'D',"D'",'D2'],
 base:[...topTurns,...around(recipes.insert,Cube.inverse(recipes.insert))],
 middle:[...topTurns,...around(recipes.right,recipes.left)],
 plus:around(recipes.cross),
 yellow:around(recipes.sun),
 corners:[...topTurns,...around(recipes.swap)],
 done:around(recipes.cycle,Cube.inverse(recipes.cycle))
}
// Search only for the next small objective using the moves taught in that chapter.
// Deduplicate by the relevant pieces, ignoring e.g. corner order in edge lessons.
function findSequence(start,options,key,ok){
 const seen=new Set([key(start)]),queue=[{c:start,seq:[]}]
 for(let head=0;head<queue.length&&head<12000;head++){
   const {c,seq}=queue[head]
   for(const formula of options){
     const next=c.clone().move(formula),id=key(next)
     if(seen.has(id))continue
     if(ok(next))return seq.concat(formula)
     seen.add(id)
     queue.push({c:next,seq:seq.concat(formula)})
   }
 }
 throw Error('找不到這個步驟，請重新確認顏色與方向。')
}
function nextChunk(c,n,goal){
 const count=(a,fn)=>a.filter(fn).length
 const keyEdges=(a,b)=>a.ep.map((v,i)=>b.includes(v)?(v*2+a.eo[i]):'-').join(',')
 const keyCorners=a=>a.cp.map((v,i)=>v*3+a.co[i]).join(',')
 let stage,seq,why
 if(goal==='flower'||(n===3&&!whiteCross(c))){
   const locks=goal==='flower'?[]:lowerIds.filter(i=>edgeHome(c,i))
   if(goal==='flower'||petals(c).length+locks.length<4){
     stage='flower'
     const target=petals(c).length+1
     seq=findSequence(c,actions.flower,a=>keyEdges(a,lowerIds),a=>petals(a).length>=target&&locks.every(i=>edgeHome(a,i)))
     why='找白色邊塊，先空出位置，再把白色送到黃心旁邊。'
   }else{
     stage='cross'
     const pos=petals(c)[0],dest=c.ep[pos]-4,side='RFLB'[dest]
     const setup=['','U','U2',"U'"][(dest-pos+4)%4]
     seq=[[setup,side+'2'].filter(Boolean).join(' ')]
     why='把白花瓣的側色對準同色中心，再把那面轉兩次，送到下面。'
   }
 }else if(!baseDone(c,n)){
   stage='base'
   const locked=lowerIds.filter(i=>cornerHome(c,i))
   seq=findSequence(c,actions.base,keyCorners,a=>locked.every(i=>cornerHome(a,i))&&count(lowerIds,i=>cornerHome(a,i))>locked.length)
   why='找有白色的角塊。另兩色告訴你，它要住在哪兩面之間。把角放在家上方再轉進去。'
 }else if(n===3&&!midDone(c)){
   stage='middle'
   const locked=belt.filter(i=>edgeHome(c,i))
   seq=findSequence(c,actions.middle,a=>keyEdges(a,belt),a=>locked.every(i=>edgeHome(a,i))&&count(belt,i=>edgeHome(a,i))>locked.length)
   why='找沒有黃色的頂層邊塊，對準側面中心，再看另一色要往左還是右。卡在中層時先把它換出來。'
 }else if(n===3&&!yellowPlus(c)){
   stage='plus'
   seq=findSequence(c,actions.plus,a=>a.eo.join(''),yellowPlus)
   why='只看黃色邊塊。每做完一組，再看一次是點、轉角、直線，還是十字。'
 }else if(!yellowDone(c,n)){
   stage='yellow'
   seq=findSequence(c,actions.yellow,a=>a.co.join(''),a=>yellowDone(a,n))
   why='觀察上面有幾個黃角。每做完一組小魚口訣，再找一次黃角。'
 }else if(!cornersDone(c,n)){
   stage='corners'
   seq=findSequence(c,actions.corners,a=>a.cp.join(''),a=>cornersDone(a,n))
   why='找側面同色的一對角。轉頂層對好位置，或交換相鄰的兩角。'
 }else{
   stage='done'
   seq=findSequence(c,actions.done,a=>a.ep.join(','),a=>goals.done(a,n))
   why='角已經在家了。讓頂層三個邊塊換位置，對準中心。'
 }
 return {stage,seq,why}
}
function lessonPlan(start,n,id){
 let c=start.clone(),steps=[]
 for(let i=0;i<32&&!goals[id](c,n);i++){
   const {stage,seq,why}=nextChunk(c,n,id)
   for(const formula of seq){
     for(const [offset,move] of quarterMoves(formula).entries()){
       steps.push({move,stage,formula,why,offset})
       c.move(move)
     }
     if(goals[id](c,n))break
   }
 }
 if(!goals[id](c,n))throw Error('請檢查顏色後再試一次。')
 return steps
}
