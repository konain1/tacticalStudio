// Where pictures come from: a file the person opens, or the built-in sample match.
const BUNNY='https://cdn.jsdelivr.net/npm/mediabunny@1.66.7/dist/bundles/mediabunny.min.mjs';
let bunnyP;const bunny=()=>globalThis.Mediabunny?Promise.resolve(globalThis.Mediabunny):bunnyP||(bunnyP=import(BUNNY).catch(e=>{bunnyP=null;throw e}));

async function fileSource(file){const v=document.createElement('video');v.playsInline=true;v.preload='auto';v.src=URL.createObjectURL(file);
 await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=()=>no(new Error('This browser cannot play that file. Try an MP4 (H.264) clip.'))});
 if(!v.videoWidth)throw new Error('That file has no picture. Try an MP4 (H.264) clip.');
 let mb=null,sink=null,atrack=null,fps=25;try{mb=await bunny();const inp=new mb.Input({source:new mb.BlobSource(file),formats:mb.ALL_FORMATS}),tr=await inp.getPrimaryVideoTrack();fps=(await tr.computePacketStats(120)).averagePacketRate||25;if(await tr.canDecode())sink=new mb.VideoSampleSink(tr);atrack=await inp.getPrimaryAudioTrack();if(atrack&&!await atrack.canDecode())atrack=null}catch(e){console.warn('exact decoding unavailable',e)}
 fps=Math.min(60,Math.max(10,Math.round(fps*1000)/1000));
 let clock=null;const rv=()=>v.requestVideoFrameCallback?.((n,m)=>{clock=m.mediaTime;rv()});rv();v.addEventListener('seeking',()=>clock=null);
 return{name:file.name,key:file.name+'|'+file.size,w:v.videoWidth,h:v.videoHeight,dur:v.duration,fps,
  get t(){return v.paused||clock===null?v.currentTime:clock},get busy(){return v.seeking},get ended(){return v.ended},play:()=>v.play(),pause:()=>v.pause(),seek(t){v.currentTime=Math.min(t,v.duration-.001)},set volume(x){v.volume=x},set rate(r){v.playbackRate=r},onframe(f){v.addEventListener('seeked',f)},
  draw:(g,w,h)=>g.drawImage(v,0,0,w,h),
  async*frames(ks){if(sink){let i=0;for await(const s of sink.samplesAtTimestamps(ks.map(k=>(k+.5)/fps))){const k=ks[i++];if(!s)continue;try{yield{k,draw:(g,w,h)=>s.draw(g,0,0,w,h)}}finally{s.close()}}return}
   const q=document.createElement('video');q.muted=true;q.src=v.src;await new Promise(r=>q.onloadeddata=r);for(const k of ks){await new Promise(r=>{q.onseeked=r;q.currentTime=(k+.5)/fps});yield{k,draw:(g,w,h)=>g.drawImage(q,0,0,w,h)}}},
  audio:atrack?async function*(a,b){const s=new mb.AudioBufferSink(atrack);for await(const{buffer:B,timestamp:T}of s.buffers(a,b)){const r=B.sampleRate,i=Math.max(0,Math.round((a-T)*r)),j=Math.min(B.length,Math.round((b-T)*r));if(j<=i)continue;const o=new AudioBuffer({length:j-i,sampleRate:r,numberOfChannels:B.numberOfChannels});for(let c=0;c<B.numberOfChannels;c++)o.copyToChannel(B.getChannelData(c).subarray(i,j),c);yield o}}:null,
  close(){v.pause();v.removeAttribute('src');v.load()}}}

/* ---- sample match, drawn from a real camera model ---- */
const demo={W:1280,H:720,dur:12};
{const F=1500,C=[56,108,27],ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nz=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
 const cam=t=>{const x=50+32*ease(t/11),f=nz([x-C[0],30-C[1],-C[2]]),r=nz(cross([0,0,1],f)),u=cross(f,r);return{f,r,u}};
 const pr=(c,x,y,z)=>{const d=[x-C[0],y-C[1],z-C[2]],w=dot(d,c.f);return[640+F*dot(d,c.r)/w,360-F*dot(d,c.u)/w,w]};
 demo.H=720;demo.map=t=>{const c=cam(t),row=(k,o,s)=>[0,1].map(i=>o*c.f[i]+s*F*c[k][i]).concat(-(o*dot(C,c.f)+s*F*dot(C,c[k])));const m=[...row('r',640,1),...row('u',360,-1),c.f[0],c.f[1],-dot(C,c.f)],w=app(m,60,34)[2];return m.map(v=>v/w)};
 // team, number, then positions at 0, 4, 8, 12 s
 const M=[[0,4,30,24,38,24,46,25,52,26],[0,5,31,42,39,43,47,43,54,42],[0,3,40,60,50,60,62,58,72,56],[0,2,38,8,48,8,62,9,74,10],[0,6,42,34,50,33,58,33,66,34],[0,8,50,44,57,46,66,45,78,43],[0,10,52,24,60,25,70,24,82,25],[0,7,58,10,66,9,80,10,94,14],[0,9,64,34,70,33,79,31,95,32],[0,11,60,56,68,57,80,55,92,48],
 [1,9,38,32,45,34,52,35,60,35],[1,10,46,40,53,40,60,40,68,40],[1,8,50,30,56,30,64,29,74,30],[1,6,53,48,61,49,69,48,79,47],[1,4,62,25,69,25,79,26,90,28],[1,5,63,40,70,39,79.5,38,91,38],[1,2,60,12,67,13,78,14,90,17],[1,3,61,56,68,54,78,52,90,47],[1,7,48,14,55,15,63,16,72,17],[1,11,49,58,55,57,62,56,70,55],[1,1,100,34,100.5,34,102,33.5,103,33]];
 const B=[[0,42,34],[1.2,42.6,34],[2.4,52,42.6],[3.6,56.4,46.6],[4.6,58,46],[5.8,62.5,25.6],[8,70.8,24.6],[9.6,88,31],[11,104,31.5],[12,104.5,32]];
 const lerp=(K,t,n)=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const a=K[i],b=K[i+1],f=Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0])));return Array.from({length:n},(_,j)=>a[j+1]+(b[j+1]-a[j+1])*f)};
 const KS=M.map(m=>[0,4,8,12].map((t,i)=>[t,m[2+i*2],m[3+i*2]]));
 demo.pos=(i,t)=>{const p=lerp(KS[i],t,2);return[p[0]+.5*Math.sin(t*.9+i*2),p[1]+.4*Math.cos(t*.7+i)]};
 demo.at=(team,no,t)=>{const[x,y]=demo.pos(M.findIndex(m=>m[0]===team&&m[1]===no),t);return app(demo.map(t),x,y).slice(0,2)};
 let s=5;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,crowd=Array.from({length:4200},()=>[-20+rnd()*150,rnd(),['#c9c4bd','#7c2436','#e9e3da','#3a3f55','#a8683e','#5d6b86','#d6b25a','#8a2b2b'][rnd()*8|0]]);
 const L=[[[0,0],[105,0],[105,68],[0,68],[0,0]],[[52.5,0],[52.5,68]],...[0,1].flatMap(r=>[[[0,13.84],[16.5,13.84],[16.5,54.16],[0,54.16]],[[0,24.84],[5.5,24.84],[5.5,43.16],[0,43.16]]].map(p=>p.map(([x,y])=>[r?105-x:x,y]))),Array.from({length:41},(_,i)=>[52.5+9.15*Math.cos(i*Math.PI/20),34+9.15*Math.sin(i*Math.PI/20)])];
 demo.draw=(g,t,w,h)=>{const c=cam(t),P=(x,y,z=0)=>pr(c,x,y,z);g.save();g.scale(w/1280,h/720);g.fillStyle='#17131c';g.fillRect(0,0,1280,720);
  const poly=(pts,col)=>{g.beginPath();pts.forEach(p=>g.lineTo(p[0],p[1]));g.closePath();g.fillStyle=col;g.fill()};
  poly([P(-30,-9,1),P(140,-9,1),P(140,-46,30),P(-30,-46,30)],'#2a222e');for(const[x,r,col]of crowd){const p=P(x,-10-r*34,1.5+r*27);if(p[0]<-5||p[0]>1285||p[1]<-5)continue;g.fillStyle=col;g.fillRect(p[0],p[1],3.4,4.6)}
  poly([P(-30,-9),P(140,-9),P(140,76),P(-30,76)],'#3b7f35');for(let i=-2;i<22;i++)poly([P(i*5.25,0),P(i*5.25+5.25,0),P(i*5.25+5.25,68),P(i*5.25,68)],i&1?'#46913d':'#3e8637');
  for(let i=-3;i<16;i++){const x=i*8;poly([P(x,-5,0),P(x+8,-5,0),P(x+8,-5,1.3),P(x,-5,1.3)],['#8d1e38','#e8eef2','#14304a'][(i+3)%3]);const a=P(x+4,-5,.65),b=P(x+4,-5,1.3);g.fillStyle=i%3===0||(i+3)%3===2?'#fff':'#14304a';g.font='700 '+Math.abs(a[1]-b[1])*1.35+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('TACTICAL MIND',a[0],a[1])}
  g.strokeStyle='#eef5ea';g.lineWidth=2.4;g.lineJoin='round';for(const l of L){g.beginPath();l.forEach(p=>{const q=P(...p);g.lineTo(q[0],q[1])});g.stroke()}
  for(const x of[0,105]){const o=x?2:-2;g.lineWidth=1;g.strokeStyle='#ffffff66';for(let i=0;i<=8;i++){const y=30.34+i*.915;g.beginPath();for(const q of[P(x,y,2.44),P(x+o,y,0)])g.lineTo(q[0],q[1]);g.stroke()}g.lineWidth=3;g.strokeStyle='#fff';g.beginPath();for(const q of[P(x,30.34),P(x,30.34,2.44),P(x,37.66,2.44),P(x,37.66)])g.lineTo(q[0],q[1]);g.stroke()}
  const A=M.map((m,i)=>{const a=demo.pos(i,t),b=demo.pos(i,t+.05);return{m,x:a[0],y:a[1],v:Math.hypot(b[0]-a[0],b[1]-a[1])*20,d:b[0]>=a[0]?1:-1,i}}).sort((a,b)=>a.y-b.y);const[bx,by]=lerp(B,t,2);let ball=false;const drawBall=()=>{ball=true;const q=P(bx,by,.15);g.fillStyle='#0003';g.beginPath();g.ellipse(q[0]+3,q[1]+3,5,2,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(q[0],q[1],4,0,7);g.fill()};
  for(const p of A){if(!ball&&p.y>by)drawBall();const q=P(p.x,p.y),u=Math.abs(P(p.x,p.y,1)[1]-q[1])*1.12,ph=t*8+p.i,sw=Math.min(.42,.08+p.v*.09),gk=p.m[1]===1,[sh,st,so,sk]=gk?['#7d3fa8','#7d3fa8','#7d3fa8','#d9a27c']:p.m[0]?['#d2392b','#7e1a14','#d2392b',p.i%3?'#c98d66':'#6b432c']:['#f6f6f2','#1d3f8f','#f6f6f2',p.i%3?'#d9a27c':'#70472f'];
   g.fillStyle='#0b2a0c66';g.beginPath();g.ellipse(q[0]+u*.22,q[1],u*.42,u*.1,0,0,7);g.fill();g.lineCap='round';
   for(const k of[1,-1]){const a=Math.sin(ph)*sw*k*p.d;g.strokeStyle=sk;g.lineWidth=u*.13;g.beginPath();g.moveTo(q[0]+k*u*.05,q[1]-u*.8);g.lineTo(q[0]+a*u*.5+k*u*.05,q[1]-u*.42);g.lineTo(q[0]+a*u+k*u*.05,q[1]-u*.04);g.stroke();g.strokeStyle=so;g.lineWidth=u*.13;g.beginPath();g.moveTo(q[0]+a*u*.6+k*u*.05,q[1]-u*.36);g.lineTo(q[0]+a*u+k*u*.05,q[1]-u*.05);g.stroke()}
   g.fillStyle=st;g.fillRect(q[0]-u*.18,q[1]-u*.92,u*.36,u*.27);g.strokeStyle=sh;g.lineWidth=u*.11;for(const k of[1,-1]){g.beginPath();g.moveTo(q[0]+k*u*.17,q[1]-u*1.36);g.lineTo(q[0]+k*u*.27-Math.sin(ph)*sw*k*u*.6,q[1]-u*1.02);g.stroke()}
   g.fillStyle=sh;g.beginPath();g.roundRect(q[0]-u*.2,q[1]-u*1.46,u*.4,u*.58,u*.09);g.fill();g.fillStyle=p.m[0]?'#fff':'#1d3f8f';g.font='700 '+u*.34+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(p.m[1],q[0],q[1]-u*1.15);
   g.fillStyle=sk;g.beginPath();g.arc(q[0],q[1]-u*1.62,u*.135,0,7);g.fill();g.fillStyle='#2a1a12';g.beginPath();g.arc(q[0],q[1]-u*1.66,u*.135,Math.PI,0);g.fill()}
  if(!ball)drawBall();g.restore()}}
function demoSource(){let t=0,on=false,at=0,rate=1,cb=()=>{};const now=()=>performance.now()/1000,cur=()=>on?Math.min(demo.dur,t+(now()-at)*rate):t;
 return{name:'Sample clip',key:'sample',w:1280,h:720,dur:demo.dur,fps:30,busy:false,volume:1,get t(){return cur()},get ended(){return cur()>=demo.dur},play(){at=now();on=true},pause(){t=cur();on=false},seek(x){t=Math.min(demo.dur,Math.max(0,x));at=now();cb()},set rate(r){t=cur();at=now();rate=r},onframe(f){cb=f},
  draw(g,w,h){demo.draw(g,Math.floor(cur()*30+.001)/30,w,h)},async*frames(ks){for(const k of ks)yield{k,draw:(g,w,h)=>demo.draw(g,k/30,w,h)}},rel:k=>mul(demo.map((k+1)/30),inv(demo.map(k/30))),audio:null,close(){on=false}}}
