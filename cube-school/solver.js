importScripts('cube.js','solve.js')
const faces='URFDLB', solved=new Cube().asString(), corners=[0,2,6,8]
const total=a=>a.reduce((s,v)=>s+v,0)
function parse(data,n){
 const colors=[...faces]
 if(colors.some(c=>data.filter(x=>x===c).length!==n*n))return
 // Without centres, the back-left-bottom corner establishes three reference faces.
 let maps
 if(n===3)maps=[colors.map((_,i)=>data[9*i+4])]
 else{
   const [d,l,b]=[14,18,23].map(i=>data[i])
   const rest=colors.filter(c=>![d,l,b].includes(c))
   maps=rest.flatMap(u=>rest.flatMap(r=>rest.map(f=>[u,r,f,d,l,b])))
 }
 for(const map of maps){
   if(new Set(map).size!==6)continue
   let s=[...solved]
   data.forEach((c,i)=>{
     const j=n===2?Math.floor(i/4)*9+corners[i%4]:i
     s[j]=faces[map.indexOf(c)]
   })
   const cube=Cube.fromString(s.join(''))
   if(cube.asString()!==s.join('')||new Set(cube.cp).size!==8||total(cube.co)%3)continue
   if(n===3&&(new Set(cube.ep).size!==12||total(cube.eo)%2||cube.edgeParity()!==cube.cornerParity()))continue
   return {cube,map}
 }
}
const all=[...faces].flatMap(f=>[f,f+"'",f+'2'])
// Breadth-first distances for corner permutation and twist, used as lower bounds.
function distances(key){
 const queue=[new Cube()],dist=new Map([[queue[0][key].join(''),0]])
 for(let c of queue){
   let depth=dist.get(c[key].join(''))+1
   for(let m of all.slice(0,9)){
     let next=c.clone().move(m),id=next[key].join('')
     if(!dist.has(id)){queue.push(next);dist.set(id,depth)}
   }
 }
 return dist
}
// Meet in the middle so beginners with short scrambles avoid long solutions.
function shortSolution(start){
 const tails=new Map()
 function walk(c,depth,visit,path=[]){
   if(visit(c.asString(),path))return true
   if(!depth)return false
   for(const m of all){
     if(path.at(-1)?.[0]===m[0])continue
     if(walk(c.clone().move(m),depth-1,visit,path.concat(m)))return true
   }
   return false
 }
 walk(new Cube(),3,(s,p)=>{
   if(!tails.has(s)||tails.get(s).length>p.length)tails.set(s,p)
 })
 let result
 for(let d=0;d<=4;d++){
   walk(start,d,(s,p)=>{
     if(!tails.has(s))return false
     const suffix=tails.get(s).slice().reverse().map(m=>Cube.inverse(m))
     if(!result||p.length+suffix.length<result.length)result=p.concat(suffix)
     return result.length===0
   })
   if(result)return result
 }
}
let perm,twist,ready=false
function solveCube(c,n){
 if(n===3){
   const short=shortSolution(c)
   if(short)return short
   if(!ready){Cube.initSolver();ready=true}
   return c.solve().trim().split(/ +/)
 }
 if(!perm){perm=distances('cp');twist=distances('co')}
 const moves=all.slice(0,9),path=[]
 function search(left,last){
   const bound=Math.max(perm.get(c.cp.join('')),twist.get(c.co.join('')))
   if(!bound)return true
   if(bound>left)return false
   for(const m of moves){
     if(m[0]===last)continue
     c.move(m);path.push(m)
     if(search(left-1,m[0]))return true
     path.pop();c.move(Cube.inverse(m))
   }
   return false
 }
 for(let d=0;d<=11;d++)if(search(d,''))return path
 throw Error('Invalid corner state')
}
// Search distinct in-plane rotations only. Prefer changing fewer photos.
// A candidate must pass the same cubie, orientation and parity checks as a solve.
function recoverOrientation(data,n){
 const options=[...faces].map((_,i)=>{
   let a=data.slice(i*n*n,(i+1)*n*n),choices=[]
   for(let turns=0;turns<4;turns++){
     if(choices.some(o=>o.a.join('')===a.join('')))break
     choices.push({a,turns})
     a=a.map((_,k)=>a[(n-1-k%n)*n+Math.floor(k/n)])
   }
   return choices
 })
 const path=[],trial=[]
 let turns,ambiguous=false
 function visit(i,left){
   if(left<0||left>6-i||ambiguous)return
   if(i===6){
     if(parse(trial,n)){
       if(turns)ambiguous=true
       else turns=path.slice()
     }
     return
   }
   for(const o of options[i]){
     path[i]=o.turns
     for(let k=0;k<n*n;k++)trial[i*n*n+k]=o.a[k]
     visit(i+1,left-Number(o.turns!==0))
   }
 }
 for(let changes=1;changes<=6&&!turns;changes++)visit(0,changes)
 return turns?{turns,ambiguous}:{error:true}
}
self.onmessage=({data:{data,n,checkOnly}})=>{
 const parsed=parse(data,n)
 if(!parsed)return postMessage(recoverOrientation(data,n))
 const {cube,map}=parsed,start=cube.asString()
 if(checkOnly)return postMessage({start,map})
 const moves=solveCube(cube,n)
 const end=Cube.fromString(start).move(moves.join(' ')).asString()
 if([...end].some((x,i)=>x!==solved[i]&&(n===3||corners.includes(i%9))))throw Error('Verification failed')
 postMessage({start,map,moves})
}
