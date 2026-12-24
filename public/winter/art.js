const portraits = {}
if(typeof Image !== 'undefined')for(const name of ['santa','elf','deer']){
  const img = portraits[name]=new Image()
  img.src='/assets/portraits/'+name+'.png'
}
export function head(c,avatar,x,y,size){
  const img=portraits[avatar]
  if(img?.naturalWidth)c.drawImage(img,Math.round(x-size/2),Math.round(y-size/2),size,size)
}

export function label(c,text,x,y,color='#fff',size=16,align='center'){
  c.save()
  c.font='bold '+size+'px Arial, Helvetica, sans-serif'
  c.textAlign=align
  c.textBaseline='middle'
  c.lineJoin='round'
  c.lineWidth=Math.max(2,size*.18)
  c.strokeStyle='#07162b'
  c.strokeText(text,Math.round(x),Math.round(y))
  c.fillStyle=color
  c.fillText(text,Math.round(x),Math.round(y))
  c.restore()
}

function rect(c,col,x,y,w,h){
  c.fillStyle=col
  c.fillRect(x,y,w,h)
}

export function glow(c,x,y,r,color='#ffb53799'){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color)
  g.addColorStop(1,'#ffb13400')
  rect(c,g,x-r,y-r,r*2,r*2)
}
export function sky(c,w,h){
  c.save()
  c.beginPath()
  c.rect(0,0,w,h)
  c.clip()
  const g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#13234b')
  g.addColorStop(.52,'#6468aa')
  g.addColorStop(.86,'#fc9e99')
  g.addColorStop(1,'#ffdf9e')
  rect(c,g,0,0,w,h)
  for(let i=0;i<w/9;i++){
    const x=(i*179+19)%w,y=(i*i*31+2)%Math.ceil(h*.62)
    rect(c,i%3?'#dacfff':'#fff',x,y,i%3?1:2,1)
  }
  const r=Math.ceil(h*.116),mx=Math.round(w*.73),my=Math.round(h*.32)
  glow(c,mx,my,r*3,'#ffce87bf')
  for(let y=-r;y<=r;y++){
    const a=Math.round(Math.sqrt(r*r-y*y))
    rect(c,'#fff5cf',mx-a,my+y,2*a,1)
  }
  for(let layer=0;layer<2;layer++){
    const step=h*(layer?.62:.87)
    for(let i=-1;i<w/step+1;i++){
      const left=Math.round(i*step), peak=Math.round(left+step*.5)
      const height=h*(.25+.22*Math.sin(37*i+layer)**2-layer*.09)
      for(let x=left;x<left+step;x+=2){
        const a=Math.abs(x-peak)/step
        const y=Math.round((h-height+height*a*1.52+2*Math.sin(x*.45))/2)*2
        rect(c,x<peak?['#887ca5','#565b89'][layer]:['#686695','#374b74'][layer],x,y,2,h-y)
        if(a<.29)rect(c,x<peak?['#ffdbc7','#d6c6d9'][layer]:'#a097bf',x,y,2,Math.max(1,Math.floor(height*(.22-a*.75)+3*Math.sin(x*.27))))
      }
    }
  }
  c.restore()
}

// Cache the repeated landscape props at native pixel sizes.
function sprite(width,height,paint){
  const cache=new Map()
  return (c,x,y,size)=>{
    size=Math.max(1,Math.round(size))
    if(!cache.has(size)){
      const img=document.createElement('canvas')
      const scale=size/height
      img.width=Math.ceil(width*scale)
      img.height=size
      const p=img.getContext('2d')
      p.translate(img.width/2,size)
      p.scale(scale,scale)
      paint(p)
      if(cache.size>120)cache.clear()
      cache.set(size,img)
    }
    const img=cache.get(size)
    c.drawImage(img,Math.round(x-img.width/2),Math.round(y-size))
  }
}
export const pine=sprite(34,48,c=>{
  rect(c,'#392b3a',-3,-13,6,13)
  rect(c,'#94564b',-3,-10,2,10)
  for(let i=0;i<4;i++){
    const r=16-i*3
    for(let d=0;d<r;d+=2){
      const w=r-d,y=-6-i*8-d*1.3
      rect(c,'#072d42',-w,y-4,w*2,5)
      rect(c,'#14605d',-w,y-4,w,4)
      rect(c,'#267e7c',-w,y-4,3,3)
      rect(c,'#77adcb',-w,y-5,w*2,3)
      rect(c,'#d7f4ff',-w,y-5,w+2,3)
      rect(c,'#fff',-w,y-5,4,2)
    }
  }
})
const hut=sprite(64,46,c=>{
  rect(c,'#4c2633',-27,-25,54,25)
  rect(c,'#8e483b',-27,-25,34,25)
  for(let i=0;i<5;i++)rect(c,'#492537',-27,-3-i*4,54,1)
  rect(c,'#603548',14,-42,7,17)
  rect(c,'#c7e9ff',12,-44,11,3)
  for(let i=0;i<10;i++){
    const x=-32+i*2,y=-21-i*2
    rect(c,'#542c3c',x,y,64-4*i,4)
    rect(c,'#9ccbea',x,y-3,64-4*i,4)
    rect(c,'#f8fafc',x,y-3,34-2*i,4)
  }
  for(const x of [-21,-7,14]){
    glow(c,x+4,-11,15)
    rect(c,'#ff8b23',x,-17,9,10)
    rect(c,'#ffeb8a',x+1,-16,7,8)
    rect(c,'#9a4826',x+4,-17,1,10)
    rect(c,'#9a4826',x,-13,9,1)
    rect(c,'#dbf5ff',x-1,-7,11,2)
  }
})
export function cabin(c,x,y,w){hut(c,x,y,w*.72)}
export const lamp=sprite(48,40,c=>{
  rect(c,'#182443',-2,-30,4,30)
  rect(c,'#80504c',-2,-30,1,30)
  glow(c,0,-28,20,'#ffa331bb')
  rect(c,'#472e3e',-5,-35,10,12)
  rect(c,'#ffc64b',-4,-34,8,9)
  rect(c,'#fff8c6',-3,-34,5,7)
  rect(c,'#cce8ff',-7,-37,14,3)
})
