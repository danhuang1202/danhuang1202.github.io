const ink='#20223d'
function svg(view,body,cls=''){
 return `<svg class="${cls}" viewBox="${view}" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${body}</svg>`
}
function sparkle(x,y,r,fill='#fff'){
 return `<path transform="translate(${x} ${y}) scale(${r/15})" stroke-width="${40/r}" fill="${fill}" d="M0-17Q2-3 14 0Q2 2 0 17Q-2 3-14 0Q-2-3 0-17Z"/>`
}
const logo=svg('0 0 60 62',`<g transform="rotate(-10 30 30)"><path fill="#ffcf43" d="M5 16 31 5 55 16V45L30 57 5 45Z"/><path fill="#ff805a" d="M30 57V28L55 16V45Z"/><path fill="#fff6a4" d="M5 16 31 5 55 16 30 28Z"/><path d="M11 29v3m13 2v3m-11 1q4 7 8 3" stroke-width="3"/></g>`)
const palette={R:'#ff5254',B:'#469cf8',F:'#33d69b',D:'#ffd436',U:'#fffefa',L:'#ff893b'}
function mascot(n){
 const small=n===2
 const paint=small?['UDDF','RBUF','ULBR']:['DFURDDBUL','RUBBFDUFR','FLUURBLDF']
 // Project three tiled faces from local square coordinates.
 const faces=['matrix(.91 -.4 .99 .36 -3 44)','matrix(.99 .36 0 1 -3 44)','matrix(.91 -.4 0 1 96 80)']
 const layer=faces.map((m,i)=>{
 let tiles=''
 for(let j=0;j<n*n;j++){
 let c=palette[paint[i][j]],s=100/n,w=s-3
 tiles+=`<g transform="translate(${1.5+j%n*s} ${1.5+Math.floor(j/n)*s})"><rect width="${w}" height="${w}" rx="5" fill="${c}" stroke="none"/><rect width="${w}" height="${w}" rx="5" fill="${i===2?'#282351':'white'}" opacity="${i===2?.10:i===0?.12:0}" stroke="none"/><path stroke="white" opacity=".46" stroke-width="2.8" d="M3.5 9V7Q3.5 3.4 8 3.4H${w-6}"/><path stroke="#211943" opacity=".13" stroke-width="3" d="M4 ${w-4}H${w-8}Q${w-3} ${w-4} ${w-3} ${w-9}V8"/></g>`
 }
 return `<g transform="${m}"><rect x="-1" y="-1" width="102" height="102" rx="6" fill="${ink}" stroke-width="4"/>${tiles}</g>`
 }).join('')
 return svg('0 0 340 248',`<ellipse cx="170" cy="222" rx="94" ry="11" fill="${small?'#c7b6f6':'#f1bf74'}" stroke="none"/>
 <ellipse transform="rotate(-17 170 133)" cx="170" cy="133" rx="153" ry="50" stroke="white" stroke-dasharray="7 9" stroke-width="3"/>
 <g transform="translate(76 18) rotate(${small?-9:8} 92 90)">${layer}</g>
 ${sparkle(38,99,14,small?'#ffcf30':'#fff')}${sparkle(293,166,12,'white')}${sparkle(273,193,6,small?'#ffd747':'#ff8655')}
 <path d="M273 59l12-12m-3 26 18-5M261 48l3-12" stroke-width="5" stroke="${small?'#8862df':'#ff8537'}"/>`,'mascot')
}
const star=`<path d="M32 6Q36-2 40 6L48 22 66 24Q75 25 68 32L55 45 57 62Q58 71 50 67L34 58 17 65Q9 69 11 60L15 42 3 29Q-3 22 7 22L25 21Z" fill="#ffda4d"/><path d="M28 34v4m15-4v4m-12 6q4 5 8 0"/>`
document.querySelector('#doodles').innerHTML=svg('-4 -4 80 80',star,'star')+
svg('0 0 200 160','<path stroke-dasharray="6 9" stroke-width="2.6" d="M-2 148Q81 164 85 110C88 65 30 101 73 120Q109 134 140 72"/><g transform="rotate(8 145 50)"><path fill="#fff" d="M91 52 186 9 153 94 135 70 115 84 117 61Z"/><path fill="#9c85ff" d="M115 84 117 61 186 9 131 67Z"/><path d="M131 67 137 72"/></g>','plane')+
svg('0 0 112 72','<path stroke="#9d81f8" stroke-width="9" d="M8 49Q18 7 41 42T78 35Q80 19 101 19"/>','worm')+
svg('0 0 100 80',sparkle(33,28,20,'#82e0c4')+sparkle(68,54,11,'#ff9163'),'twinkle')
