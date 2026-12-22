// Favicon: one of the pixel creatures from the home page, picked at random and swapped every few seconds.
// The twelve figures are the same as in index.html (two per species).
(function(){
  "use strict";
  const COL=["#6fdc2c","#e8246f","#a21fe0","#2a8cff","#ff5a1f","#ffe14a"],N=12,EVERY=3000;
  function shape(c,id){
    const circ=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,7);c.fill()};
    const line=(a,w,l)=>{c.save();c.rotate(a);c.fillRect(-l,-w/2,2*l,w);c.restore()};
    const cut=f=>{c.globalCompositeOperation="destination-out";f();c.globalCompositeOperation="source-over"};
    const poly=q=>{c.beginPath();q.forEach(t=>c.lineTo(t[0],t[1]));c.fill()};
    const spark=[[0,-1],[.24,-.24],[1,0],[.24,.24],[0,1],[-.24,.24],[-1,0],[-.24,-.24]];
    if(id===0){for(const[x,y]of[[.42,0],[-.42,0],[0,.42],[0,-.42]])circ(x,y,.44);cut(()=>circ(0,0,.17))}
    if(id===1){for(const[x,y]of[[.4,.4],[-.4,.4],[.4,-.4],[-.4,-.4]])circ(x,y,.42);line(0,.2,.5);line(1.571,.2,.5)}
    if(id===2){for(let i=0;i<4;i++)line(i*Math.PI/4,.26,.92)}
    if(id===3){line(0,.5,.95);line(1.571,.5,.95);cut(()=>circ(0,0,.2))}
    if(id===4){line(Math.PI/4,.44,1);line(-Math.PI/4,.44,1)}
    if(id===5){poly([[0,-1],[1,0],[0,1],[-1,0]]);cut(()=>poly([[0,-.45],[.45,0],[0,.45],[-.45,0]]))}
    if(id===6){for(let i=0;i<6;i++)circ(Math.cos(i*1.047)*.62,Math.sin(i*1.047)*.62,.27)}
    if(id===7){for(let i=0;i<6;i++)circ(Math.cos(i*1.047)*.68,Math.sin(i*1.047)*.68,.24);circ(0,0,.3)}
    if(id===8){poly(spark)}
    if(id===9){poly(spark);c.rotate(Math.PI/4);c.scale(.7,.7);poly(spark)}
    if(id===10){circ(0,0,.86);cut(()=>circ(0,0,.42))}
    if(id===11){circ(0,0,.5);for(let i=0;i<8;i++)circ(Math.cos(i*.785)*.82,Math.sin(i*.785)*.82,.17)}
  }
  function icon(id){
    const s=document.createElement("canvas");s.width=s.height=N;const c=s.getContext("2d");
    c.translate(N/2,N/2);c.scale(N/2*.9,N/2*.9);c.fillStyle=COL[id>>1];shape(c,id);
    const d=c.getImageData(0,0,N,N),h=parseInt(COL[id>>1].slice(1),16);          // hard pixel edges
    for(let i=0;i<d.data.length;i+=4){const on=d.data[i+3]>110;d.data[i]=h>>16;d.data[i+1]=h>>8&255;d.data[i+2]=h&255;d.data[i+3]=on?255:0}
    c.putImageData(d,0,0);
    const o=document.createElement("canvas");o.width=o.height=64;const k=o.getContext("2d");
    k.fillStyle="#0b0b0d";k.beginPath();k.roundRect(0,0,64,64,12);k.fill();
    k.imageSmoothingEnabled=false;k.drawImage(s,8,8,48,48);
    return o.toDataURL();
  }
  let link=document.querySelector('link[rel="icon"]');
  if(!link){link=document.createElement("link");link.rel="icon";link.type="image/png";document.head.appendChild(link)}
  const cache={};let cur=-1;
  function swap(){let id;do{id=Math.floor(Math.random()*12)}while(id===cur);cur=id;link.href=cache[id]||(cache[id]=icon(id))}
  swap();setInterval(swap,EVERY);
})();
