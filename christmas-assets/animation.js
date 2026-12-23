(function(root){
'use strict';
const PERIOD=4;
const stars={
 star:[[.14,.065],[.32,.06],[.65,.045],[.86,.066],[.64,.285],[.08,.42],[.93,.42],[.89,.63]],
 gift:[[.19,.07],[.32,.035],[.64,.055],[.76,.11],[.87,.24],[.1,.38],[.92,.43]],
 pink:[[.14,.12],[.23,.05],[.69,.105],[.81,.065],[.91,.16],[.20,.36],[.89,.74]]
};
function random(n){const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);}
function paint(ctx,w,h,t,key){
 const u=(t%PERIOD+PERIOD)%PERIOD/ PERIOD;
 ctx.save();ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
 for(let i=0;i<42;i++){const x=((random(i+3)+.032*Math.sin(2*Math.PI*(u+random(i+99)))+1)%1)*w,y=((random(i+73)+u*(i%3===0?2:1))%1)*h;
 const fade=Math.min(1,y/(h*.08),(h-y)/(h*.08));const radius=w*(.0018+.0034*random(i+39));ctx.globalAlpha=(.45+.42*random(i+20))*fade;
 ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fillStyle='#fffdf7';ctx.fill();ctx.strokeStyle=key==='pink'?'#f9e7ff':'#c9b5cd';ctx.lineWidth=Math.max(.35,w*.0008);ctx.stroke();
 }
 (stars[key]||stars.star).forEach(([x,y],i)=>{
 const phase=(u+random(i+302))%1;const pulse=Math.pow(Math.max(0,Math.sin(phase*Math.PI*2)),3);
 if(pulse<.025)return;const r=w*(.009+.008*random(i+98))*(.6+.4*pulse);x*=w;y*=h;
 ctx.globalAlpha=pulse*.78;const halo=ctx.createRadialGradient(x,y,0,x,y,r*2.2);halo.addColorStop(0,'#fff8ba');halo.addColorStop(.4,'#ffdf73');halo.addColorStop(1,'#ffdf7300');ctx.fillStyle=halo;ctx.beginPath();ctx.arc(x,y,r*2.2,0,Math.PI*2);ctx.fill();
 ctx.globalAlpha=.9*pulse;ctx.fillStyle='#fffdf4';ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.20,y-r*.20);ctx.lineTo(x+r,y);ctx.lineTo(x+r*.20,y+r*.20);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.20,y+r*.20);ctx.lineTo(x-r,y);ctx.lineTo(x-r*.20,y-r*.20);ctx.closePath();ctx.fill();
 });ctx.restore();
}
// Build a palette from the actual crayon artwork to retain its distinctive hues.
function makePalette(rgba){
 const hist=new Uint32Array(32768);
 for(let i=0;i<rgba.length;i+=4)hist[((rgba[i]>>3)<<10)|((rgba[i+1]>>3)<<5)|(rgba[i+2]>>3)]++;
 const colors=[];for(let i=0;i<hist.length;i++)if(hist[i])colors.push([((i>>10)&31)*8+4,((i>>5)&31)*8+4,(i&31)*8+4,hist[i]]);
 function box(a){let min=[255,255,255],max=[0,0,0],total=0;for(const p of a){total+=p[3];for(let j=0;j<3;j++){min[j]=Math.min(min[j],p[j]);max[j]=Math.max(max[j],p[j]);}}const ranges=max.map((v,j)=>v-min[j]),axis=ranges.indexOf(Math.max(...ranges));return {a,axis,total,score:a.length>1?ranges[axis]*Math.sqrt(total):0};}
 const boxes=[box(colors)];while(boxes.length<251){boxes.sort((a,b)=>b.score-a.score);const b=boxes.shift();if(!b||!b.score){if(b)boxes.unshift(b);break;}b.a.sort((a,c)=>a[b.axis]-c[b.axis]);let sum=0,cut=0;while(cut<b.a.length-1&&sum<b.total/2){sum+=b.a[cut][3];cut++;}cut=Math.max(1,Math.min(b.a.length-1,cut));boxes.push(box(b.a.slice(0,cut)),box(b.a.slice(cut)));}
 const p=boxes.map(b=>{let sums=[0,0,0];for(let c of b.a)for(let i=0;i<3;i++)sums[i]+=c[i]*c[3];return sums.map(x=>Math.round(x/b.total));});
 while(p.length<251)p.push([255,255,255]);p.push([255,255,255],[255,250,235],[255,223,115],[255,246,186],[0,0,0]);return p;
}
function mapper(palette){const cache=new Int16Array(32768);cache.fill(-1);return function(data){const result=new Uint8Array(data.length/4);for(let i=0,j=0;i<data.length;i+=4,j++){const r=data[i],g=data[i+1],b=data[i+2],key=((r>>3)<<10)|((g>>3)<<5)|(b>>3);let k=cache[key];if(k<0){let best=Infinity;const rr=(r&248)+4,gg=(g&248)+4,bb=(b&248)+4;for(let n=0;n<255;n++){const c=palette[n],d=(rr-c[0])**2+(gg-c[1])**2+(bb-c[2])**2;if(d<best){best=d;k=n;}}cache[key]=k;}result[j]=k;}return result;};}
// Fixed nine-bit LZW dictionary, reset before the GIF code-width boundary.
function compress(pixels){let bytes=[],buf=0,bits=0,next=258,dict=new Map();function code(n){buf|=n<<bits;bits+=9;while(bits>=8){bytes.push(buf&255);buf>>>=8;bits-=8;}}code(256);let prev=pixels[0];for(let i=1;i<pixels.length;i++){const v=pixels[i],key=(prev<<8)|v,found=dict.get(key);if(found!==undefined){prev=found;continue;}code(prev);if(next<511)dict.set(key,next++);else{code(256);dict.clear();next=258;}prev=v;}code(prev);code(257);if(bits)bytes.push(buf&255);return Uint8Array.from(bytes);}
function encoder(w,h,palette){const parts=[];const put=(...v)=>parts.push(Uint8Array.from(v));const word=v=>[v&255,(v>>>8)&255];const str=s=>Array.from(s,c=>c.charCodeAt(0));put(...str('GIF89a'),...word(w),...word(h),0xf7,0,0);put(...palette.flat());put(0x21,0xff,11,...str('NETSCAPE2.0'),3,1,0,0,0);
 let previous=null;
 return {frame(pixels,delay){let x0=0,y0=0,x1=w-1,y1=h-1,data=pixels;if(previous){x0=w;y0=h;x1=-1;y1=-1;for(let i=0;i<pixels.length;i++)if(pixels[i]!==previous[i]){const x=i%w,y=Math.floor(i/w);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}if(x1<0){x0=y0=x1=y1=0;}const dw=x1-x0+1,dh=y1-y0+1;data=new Uint8Array(dw*dh);data.fill(255);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*w+x;if(pixels[i]!==previous[i])data[(y-y0)*dw+x-x0]=pixels[i];}}put(0x21,0xf9,4,previous?5:4,...word(delay),255,0);put(0x2c,...word(x0),...word(y0),...word(x1-x0+1),...word(y1-y0+1),0);put(8);const compressed=compress(data);for(let i=0;i<compressed.length;i+=255){const block=compressed.subarray(i,i+255);put(block.length);parts.push(block);}put(0);previous=pixels;},finish(){put(0x3b);return new Blob(parts,{type:'image/gif'});}};
}
root.ChristmasAnimation={PERIOD,paint,makePalette,mapper,encoder};
})(typeof window!=='undefined'?window:globalThis);
