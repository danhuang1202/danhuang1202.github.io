// Fit a square lattice to sticker centres. The dark plastic between stickers
// separates components even when all stickers on the face are the same colour.
function stickerGrid(data,n){
 const side=240,seen=new Uint8Array(side*side),queue=new Int32Array(side*side)
 for(const cutoff of [72,110]){
   for(let k=0;k<seen.length;k++){
     const i=k*4
     seen[k]=Math.max(data[i],data[i+1],data[i+2])<cutoff?1:0
   }
   const points=[]
   for(let p=0;p<seen.length;p++){
     if(seen[p])continue
     let lo=side,hi=0,top=side,bottom=0,sx=0,sy=0,end=1
     queue[0]=p;seen[p]=1
     function add(i){if(!seen[i]){seen[i]=1;queue[end++]=i}}
     for(let head=0;head<end;head++){
       const i=queue[head],x=i%side,y=(i/side)|0
       lo=Math.min(lo,x);hi=Math.max(hi,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
       sx+=x;sy+=y
       if(x)add(i-1)
       if(y)add(i-side)
       if(x<side-1)add(i+1)
       if(y<side-1)add(i+side)
     }
     const w=hi-lo+1,h=bottom-top+1
     if(lo<1||top<1||hi>238||bottom>238||end<180||w>240/n+10||h>240/n+10)continue
     if(w/h<.6||w/h>1.65||end<w*h*.43)continue
     points.push({x:sx/end,y:sy/end,d:Math.sqrt(end)})
   }
   if(points.length<(n===3?8:4)||points.length>25)continue
   let best=null
   for(const p of points)for(const q of points){
     const ax=q.x-p.x,ay=q.y-p.y
     if(ax<84/n||ax>235/n||Math.abs(ay)>ax*.38)continue
     const pitch=Math.hypot(ax,ay)
     if(p.d<pitch*.48||p.d>pitch*1.1)continue
     for(let i=0;i<n*(n-1);i++){
       const col=i%(n-1),row=Math.floor(i/(n-1))
       const pairs=[]
       for(let j=0;j<n*n;j++){
         const u=j%n-col,v=Math.floor(j/n)-row
         const x=p.x+u*ax-v*ay,y=p.y+u*ay+v*ax
         let found,err=(pitch*.32)**2
         for(const t of points){
           if(t.d<pitch*.45||t.d>pitch*1.1)continue
           const d=(t.x-x)**2+(t.y-y)**2
           if(d<err){found=t;err=d}
         }
         if(found)pairs.push({u:j%n-(n-1)/2,v:Math.floor(j/n)-(n-1)/2,...found})
       }
       const count=pairs.length
       if(count<(n===3?8:4))continue
       const avg=k=>pairs.reduce((s,a)=>s+a[k],0)/count
       const x=avg('x'),y=avg('y'),u=avg('u'),v=avg('v')
       let dot=0,cross=0,norm=0
       for(const t of pairs){
         const du=t.u-u,dv=t.v-v
         dot+=du*(t.x-x)+dv*(t.y-y)
         cross+=du*(t.y-y)-dv*(t.x-x)
         norm+=du*du+dv*dv
       }
       const a=dot/norm,b=cross/norm,cx=x-a*u+b*v,cy=y-b*u-a*v
       const width=n*Math.hypot(a,b)
       const residual=pairs.reduce((s,t)=>s+Math.hypot(t.x-cx-a*t.u+b*t.v,t.y-cy-b*t.u-a*t.v),0)/count
       if(width<83||width>246||residual>width/n*.13)continue
       const score=count-residual/(width/n)
       if(!best||score>best.score)best={x:cx-width/2,y:cy-width/2,width,angle:Math.atan2(b,a),valid:true,score}
     }
   }
   if(best)return best
 }
}

// Share patch sampling between the camera and still photos. Avoid specular
// highlights, black borders and small printed logos by taking channel medians.
function sampleGrid(data,side,n,box){
 const {width,angle=0}=box,unit=width/n,cos=Math.cos(angle),sin=Math.sin(angle)
 const rgb=[],agreement=[]
 let dark=0
 for(let i=0;i<n*n;i++){
   const channels=[[],[],[]],votes=[]
   for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
     const u=(i%n+.5+j*.07)*unit-width/2,v=(Math.floor(i/n)+.5+k*.07)*unit-width/2
     const x=Math.round(box.x+width/2+u*cos-v*sin),y=Math.round(box.y+width/2+u*sin+v*cos)
     if(x<0||x>=side||y<0||y>=side)continue
     const pos=4*(y*side+x)
     if(Math.max(data[pos],data[pos+1],data[pos+2])<44)continue
     for(let c=0;c<3;c++)channels[c].push(data[pos+c])
     votes.push(classify(data[pos],data[pos+1],data[pos+2]))
   }
   const tile=channels.map(c=>c.sort((a,b)=>a-b)[c.length>>1]||0)
   rgb.push(tile)
   if(votes.length<26||Math.max(...tile)<(classify(...tile)==='U'?95:60))dark++
   agreement.push(votes)
 }
 const colors=faceColors(rgb)
 const consistent=colors.every((c,i)=>agreement[i].filter(v=>v===c||isWarm(v)&&isWarm(c)).length>=26)
 return {...box,rgb,colors,dark:dark>n*n/2,valid:box.valid&&consistent&&!dark}
}
function isWarm(c){return c==='R'||c==='L'}
function faceColors(rgb){
 const colors=rgb.map(p=>classify(...p))
 const warm=rgb.map(([r,g,b],i)=>({i,r,g,b,h:60*(g-b)/Math.max(1,r-b)})).filter(c=>isWarm(colors[c.i]))
 // Clipped, vivid oranges on phone cameras can lie very close to red.
 // Compare with deeper reds in the same exposure before deciding.
 for(const c of warm){
   const ref=warm.some(a=>a.h<=3&&c.h-a.h>=4&&c.r-a.r>=18&&c.g-a.g>=14)
   if(c.h>=4&&ref&&c.b<c.r*.13)colors[c.i]='L'
   if(c.h>=-4&&c.h<19){
     let nearest=1
     for(const anchor of warmExamples){
       const dist=((anchor.h-c.h)/2.8)**2+((anchor.r-c.r)/47)**2+((anchor.b-c.b)/32)**2
       if(dist<nearest){nearest=dist;colors[c.i]=anchor.color}
     }
   }
 }
 return colors
}
let warmExamples=[]
function learnWarm(rgb,color){
 if(!rgb||!isWarm(color)||!isWarm(classify(...rgb)))return
 const [r,g,b]=rgb
 warmExamples.unshift({r,b,h:60*(g-b)/Math.max(1,r-b),color})
 warmExamples.length=Math.min(warmExamples.length,12)
}
