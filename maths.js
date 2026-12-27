// Homographies (row-major 3x3), camera motion between frames, player tracking, grass mask, player finding.
const I3=[1,0,0,0,1,0,0,0,1];
const mul=(a,b)=>{const o=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++)o.push(a[r*3]*b[c]+a[r*3+1]*b[c+3]+a[r*3+2]*b[c+6]);return o};
const inv=m=>{const[a,b,c,d,e,f,g,h,i]=m,A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,D=a*A+b*B+c*C;return[A,c*h-b*i,b*f-c*e,B,a*i-c*g,c*d-a*f,C,b*g-a*h,a*e-b*d].map(v=>v/D)};
const app=(H,x,y)=>{const w=H[6]*x+H[7]*y+H[8];return[(H[0]*x+H[1]*y+H[2])/w,(H[3]*x+H[4]*y+H[5])/w,w]};
function solve(M,n){for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;if(Math.abs(M[p][c])<1e-12)return null;[M[c],M[p]]=[M[p],M[c]];for(let r=0;r<n;r++)if(r!==c){const f=M[r][c]/M[c][c];if(f)for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k]}}return M.map((r,i)=>r[n]/r[i])}
const norm=P=>{let x=0,y=0,s=0;for(const p of P){x+=p[0];y+=p[1]}x/=P.length;y/=P.length;for(const p of P)s+=Math.hypot(p[0]-x,p[1]-y);s=P.length/(s||1);return[s,0,-s*x,0,s,-s*y,0,0,1]};
function solveH(src,dst){const A=norm(src),B=norm(dst),M=Array.from({length:8},()=>Array(9).fill(0));
 for(let i=0;i<src.length;i++){const[x,y]=app(A,...src[i]),[u,v]=app(B,...dst[i]);for(const r of[[x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]])for(let a=0;a<8;a++)for(let b=0;b<9;b++)M[a][b]+=r[a]*r[b]}
 const s=solve(M,8);if(!s)return null;let H=mul(inv(B),mul([...s,1],A));const w=app(H,...src[0])[2];return H.map(v=>v/w)}
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const ctxOf=(c,r)=>c.getContext('2d',r?{willReadFrequently:true}:undefined);

/* ---- camera motion: corner points, pyramid Lucas-Kanade, RANSAC, homography ---- */
function pyramid(px,w,h){let g=new Float32Array(w*h);for(let i=0;i<g.length;i++)g[i]=.3*px[i*4]+.59*px[i*4+1]+.11*px[i*4+2];const L=[{g,w,h}];
 for(let l=1;l<4;l++){const a=L[l-1],W=a.w>>1,H=a.h>>1,o=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*2*a.w+x*2;o[y*W+x]=(a.g[i]+a.g[i+1]+a.g[i+a.w]+a.g[i+a.w+1])/4}L.push({g:o,w:W,h:H})}return L}
function corners(I){const{g,w,h}=I,out=[],cw=w/20,ch=h/12;for(let j=0;j<12;j++)for(let i=0;i<20;i++){let best=0,bx=0,by=0;
 for(let y=Math.max(8,j*ch|0);y<Math.min(h-8,(j+1)*ch);y+=2)for(let x=Math.max(8,i*cw|0);x<Math.min(w-8,(i+1)*cw);x+=2){let a=0,b=0,c=0;for(let v=-2;v<=2;v+=2)for(let u=-2;u<=2;u+=2){const k=(y+v)*w+x+u,dx=g[k+1]-g[k-1],dy=g[k+w]-g[k-w];a+=dx*dx;b+=dx*dy;c+=dy*dy}
 const e=(a+c)/2-Math.sqrt((a-c)**2/4+b*b);if(e>best){best=e;bx=x;by=y}}if(best>120)out.push([bx,by])}return out}
const bil=(I,x,y)=>{const{g,w,h}=I;if(x<0||y<0||x>=w-1||y>=h-1)return NaN;const i=x|0,j=y|0,a=x-i,b=y-j,k=j*w+i;return(g[k]*(1-a)+g[k+1]*a)*(1-b)+(g[k+w]*(1-a)+g[k+w+1]*a)*b};
function lk(A,B,p,to){let dx=(to[0]-p[0])/16,dy=(to[1]-p[1])/16;const R=4;for(let l=3;l>=0;l--){const a=A[l],b=B[l],s=1/(1<<l),x=p[0]*s,y=p[1]*s;let gx=[],gy=[],t=[],xx=0,xy=0,yy=0;
 for(let v=-R;v<=R;v++)for(let u=-R;u<=R;u++){const c=bil(a,x+u,y+v),X=(bil(a,x+u+1,y+v)-bil(a,x+u-1,y+v))/2,Y=(bil(a,x+u,y+v+1)-bil(a,x+u,y+v-1))/2;const ok=c===c&&X===X&&Y===Y;gx.push(ok?X:0);gy.push(ok?Y:0);t.push(ok?c:NaN);if(ok){xx+=X*X;xy+=X*Y;yy+=Y*Y}}
 const D=xx*yy-xy*xy;dx*=2;dy*=2;if(D<50)continue;
 for(let n=0;n<8;n++){let bx=0,by=0,i=0;for(let v=-R;v<=R;v++)for(let u=-R;u<=R;u++,i++){const q=bil(b,x+u+dx,y+v+dy);if(q!==q||t[i]!==t[i])continue;const e=t[i]-q;bx+=e*gx[i];by+=e*gy[i]}const mx=(yy*bx-xy*by)/D,my=(xx*by-xy*bx)/D;dx+=mx;dy+=my;if(mx*mx+my*my<4e-4)break}}
 const x=p[0]+dx,y=p[1]+dy;return x>2&&y>2&&x<A[0].w-3&&y<A[0].h-3?[x,y]:null}
// Every frame is compared with a key frame up to 15 frames back, not with its neighbour, so small errors do not pile up.
class CameraTracker{
 start(I){this.key=I;this.age=0;this.pts=corners(I[0]);this.Hs=LENS.map(()=>I3)}
 // homographies previous->this frame for each lens guess, or 0 at a cut
 step(I){const w=I[0].w,h=I[0].h,S=[],G=[],D=[],g=this.Hs[4];for(const p of this.pts){const t=app(g,...p),q=lk(this.key,I,p,t);if(q){S.push(p);G.push(t);D.push(q)}}const n=S.length;let best=[],seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  if(n>9)for(let it=0;it<120;it++){const id=[0,0,0].map(()=>rnd()*n|0);if(id[0]===id[1]||id[1]===id[2]||id[0]===id[2])continue;const m=c=>solve(id.map(i=>[G[i][0],G[i][1],1,D[i][c]]),3),a=m(0),b=m(1);if(!a||!b)continue;const inl=[];for(let i=0;i<n;i++){const[x,y]=G[i];if(Math.abs(a[0]*x+a[1]*y+a[2]-D[i][0])<1.2&&Math.abs(b[0]*x+b[1]*y+b[2]-D[i][1])<1.2)inl.push(i)}if(inl.length>best.length)best=inl}
  if(best.length<Math.max(8,n*.3)){if(this.age){this.start(this.prev);return this.step(I)}this.start(I);this.prev=I;return 0}
  const out=LENS.map((f,c)=>{const A=S.map(p=>app(this.Hs[c],...p)),F=ptzFit(A,D,best,f*w,w,h),H=mul(ptzH(F.p,f*w,w,h),this.Hs[c]),r=mul(H,inv(this.Hs[c]));this.Hs[c]=H.map(v=>v/H[8]);return{H:r.map(v=>v/r[8]),e:F.e}});
  this.prev=I;const c=app(this.Hs[4],w/2,h/2);if(++this.age>=15||Math.hypot(c[0]-w/2,c[1]-h/2)>w*.15||best.length<this.pts.length*.4)this.start(I);return out}}
// A match camera stands still and pans, tilts, zooms and rolls. Fitting only those four keeps far-apart parts of the pitch steady;
// the lens length f is chosen afterwards from the whole run, as one frame says little about it.
const LENS=[.6,.8,.95,1.15,1.4,1.7,2.1,2.7,3.5,5,8];
function ptzFit(S,D,idx,f,w,h){const M=Array.from({length:4},()=>Array(5).fill(0)),R=[],q=1/f/f;for(const i of idx){const x=S[i][0]-w/2,y=S[i][1]-h/2;R.push([1+x*x*q,x*y*q,x,-y,D[i][0]-S[i][0]],[x*y*q,1+y*y*q,y,x,D[i][1]-S[i][1]])}for(const r of R)for(let a=0;a<4;a++)for(let b=0;b<5;b++)M[a][b]+=r[a]*r[b];const p=solve(M,4)||[0,0,0,0];let e=0;for(const r of R)e+=(r[0]*p[0]+r[1]*p[1]+r[2]*p[2]+r[3]*p[3]-r[4])**2;return{p,e}}
function ptzH([tx,ty,z,r],f,w,h){const q=1/f/f,H=mul([1,0,w/2,0,1,h/2,0,0,1],mul([1+z,-r,tx,r,1+z,ty,-tx*q,-ty*q,1],[1,0,-w/2,0,1,-h/2,0,0,1]));return H.map(v=>v/H[8])}

/* ---- grass: the clip's own grass tone is measured, so night and dry pitches work ---- */
function grassTone(px){const h=new Uint32Array(1600);let n=0;const N=px.length;for(let i=N>>2&~3;i<N;i+=16){const r=px[i],g=px[i+1],b=px[i+2],s=r+g+b;if(s<70||g<b*1.04||g/s<.345)continue;h[(r/s*40|0)*40+(g/s*40|0)]++;n++}let k=0;for(let i=0;i<1600;i++)if(h[i]>h[k])k=i;return{r:((k/40|0)+.5)/40,g:(k%40+.5)/40,ok:n/((N-(N>>2))/16)>.22}}
function grassMask(px,w,h){const T=grassTone(px);if(!T.ok)return null;const n=w*h,raw=new Uint8Array(n);
 for(let i=0,j=0;i<n;i++,j+=4){const r=px[j],g=px[j+1],b=px[j+2],s=r+g+b+1;raw[i]=s>45&&Math.abs(r/s-T.r)<.055&&Math.abs(g/s-T.g)<.075&&g>=r*.98?0:1}
 const er=new Uint8Array(n),op=new Uint8Array(n);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;er[i]=raw[i]&raw[i-1]&raw[i+1]&raw[i-w]&raw[i+w]}
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(er[i])op[i]=op[i-1]=op[i+1]=op[i-w]=op[i+w]=1}
 return{w,h,raw,op,T}}
function findPlayers(m,k){// blobs of not-grass standing on grass -> [x,y,w,h] in clip pixels
 const{w,h,op}=m,seen=new Uint8Array(w*h),out=[],st=[];for(let s=0;s<w*h;s++)if(op[s]&&!seen[s]){let x0=w,x1=0,y0=h,y1=0,c=0;st.push(s);seen[s]=1;while(st.length){const i=st.pop(),x=i%w,y=i/w|0;c++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(const j of[i-1,i+1,i-w,i+w])if(j>=0&&j<w*h&&op[j]&&!seen[j]){seen[j]=1;st.push(j)}}
 const bw=x1-x0+1,bh=y1-y0+1;if(bh<7||bh>h*.45||bw<3||bw>bh*.95||bh>bw*3.2||c<bw*bh*.25||y1>h-3)continue;let g=0,t=0;for(let x=x0-3;x<=x1+3;x++)for(const y of[y1+2,y1+3])if(x>=0&&x<w&&y<h){t++;g+=!op[y*w+x]}if(g>t*.7)out.push([x0*k,y0*k,bw*k,bh*k])}
 return out}

/* ---- player tracker: colour template, moved by the camera first, then searched ---- */
function cut(px,W,H,x,y,tw,th){const o=new Float32Array(tw*th*3),x0=Math.round(x-tw/2),y0=Math.round(y-th);let k=0;for(let j=0;j<th;j++)for(let i=0;i<tw;i++){const X=Math.min(W-1,Math.max(0,x0+i)),Y=Math.min(H-1,Math.max(0,y0+j)),q=(Y*W+X)*4;o[k++]=px[q];o[k++]=px[q+1];o[k++]=px[q+2]}return o}
function weigh(t,T){const w=new Float32Array(t.length/3);for(let i=0;i<w.length;i++){const s=t[i*3]+t[i*3+1]+t[i*3+2]+1;w[i]=T&&Math.abs(t[i*3]/s-T.r)<.05&&Math.abs(t[i*3+1]/s-T.g)<.06?.12:1}return w}
function score(px,W,H,t,wt,x,y,tw,th){let s=0,n=0,k=0;const x0=Math.round(x-tw/2),y0=Math.round(y-th);for(let j=0;j<th;j++)for(let i=0;i<tw;i++,k++){const X=x0+i,Y=y0+j,w=wt[k];n+=w;if(X<0||Y<0||X>=W||Y>=H){s+=w*150;continue}const q=(Y*W+X)*4;s+=w*(Math.abs(px[q]-t[k*3])+Math.abs(px[q+1]-t[k*3+1])+Math.abs(px[q+2]-t[k*3+2]))/3}return s/n}
function newTrack(px,W,H,x,y,ph){const T=grassTone(px),tw=Math.max(7,Math.round(ph*.55)),th=Math.max(10,Math.round(ph));const t=cut(px,W,H,x,y,tw,th);return{x,y,vx:0,vy:0,tw,th,t,first:t.slice(),wt:weigh(t,T.ok?T:null),T:T.ok?T:null,bad:0,lost:false}}
function stepTrack(K,px,W,H,G){const c=G?app(G,K.x,K.y):[K.x,K.y],px0=c[0]+K.vx,py0=c[1]+K.vy,R=Math.max(5,Math.round(K.th*.3));let b=1e9,bx=px0,by=py0;
 for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const d=Math.hypot(i,j),x=px0+i,y=py0+j,s=.6*score(px,W,H,K.t,K.wt,x,y,K.tw,K.th)+.4*score(px,W,H,K.first,K.wt,x,y,K.tw,K.th)+d*18/R;if(s<b){b=s;bx=x;by=y}}
 if(b>62){if(++K.bad>5)K.lost=true;K.x=px0;K.y=py0;return}K.bad=0;K.vx=.6*K.vx+.4*(bx-c[0]);K.vy=.6*K.vy+.4*(by-c[1]);K.x=bx;K.y=by;const n=cut(px,W,H,bx,by,K.tw,K.th);for(let i=0;i<n.length;i++)K.t[i]=.88*K.t[i]+.12*n[i]}

/* ---- finding the pitch without help ----
 White line pixels are found on the grass, then thousands of believable stand cameras are tried; the one whose
 pitch lines lie on the white pixels (and explain most of them) wins and is polished. */
function whiteLines(px,w,h){const T=grassTone(px),n=w*h,L=new Float32Array(n),gr=new Uint8Array(n);if(!T.ok)return null;for(let i=0,j=0;i<n;i++,j+=4){const r=px[j],g=px[j+1],b=px[j+2],s=r+g+b+1;L[i]=.3*r+.59*g+.11*b;gr[i]=s>45&&Math.abs(r/s-T.r)<.05&&Math.abs(g/s-T.g)<.06?1:0}
 const pts=[],on=new Uint8Array(n);for(let y=5;y<h-5;y++)for(let x=5;x<w-5;x++){const i=y*w+x;for(const d of[4,4*w,4*w+4,4*w-4])if(gr[i-d]&&gr[i+d]&&L[i]-Math.max(L[i-d],L[i+d])>14){on[i]=1;break}}
 // leave out lonely specks and fat blobs (players)
 for(let y=6;y<h-6;y++)for(let x=6;x<w-6;x++){const i=y*w+x;if(!on[i])continue;let c=0;for(let v=-5;v<=5;v++)for(let u=-5;u<=5;u++)c+=on[i+v*w+u];if(c>7&&c<62)pts.push([x,y])}
 const D=new Float32Array(n).fill(20);for(const[x,y]of pts)D[y*w+x]=0;const e=1.41;for(let y=1;y<h;y++)for(let x=1;x<w-1;x++){const i=y*w+x;D[i]=Math.min(D[i],D[i-1]+1,D[i-w]+1,D[i-w-1]+e,D[i-w+1]+e)}for(let y=h-2;y>=0;y--)for(let x=w-2;x>0;x--){const i=y*w+x;D[i]=Math.min(D[i],D[i+1]+1,D[i+w]+1,D[i+w+1]+e,D[i+w-1]+e)}
 return{w,h,pts,D,gr}}
function standCam(p,w,h){const[cx,cy,cz,tx,ty,lf]=p,F=Math.exp(lf)*w;let f=[tx-cx,ty-cy,-cz],l=Math.hypot(...f);f=f.map(v=>v/l);const q=Math.hypot(f[0],f[1]),r=[-f[1]/q,f[0]/q,0],u=[-f[2]*r[1],f[2]*r[0],f[0]*r[1]-f[1]*r[0]].map(v=>v);if(u[2]<0)for(let i=0;i<3;i++)u[i]=-u[i];const C=[cx,cy,cz],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],R=(o,s,k)=>[o*f[0]+s*F*k[0],o*f[1]+s*F*k[1],-(o*dt(C,f)+s*F*dt(C,k))];return[...R(w/2,1,r),...R(h/2,-1,u),f[0],f[1],-dt(C,f)]}
function pitchScorer(px,w,h,lines){const W=whiteLines(px,w,h);if(!W||W.pts.length<120)return null;const M=[];for(const l of lines)for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d<.2)continue;const n=Math.max(1,Math.round(d/1.5));for(let k=0;k<n;k++)M.push(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n)}
 const wp=W.pts.length>500?Array.from({length:500},(_,i)=>W.pts[Math.floor(i*W.pts.length/500)]):W.pts,cell=6,cw=Math.ceil(w/cell),ch=Math.ceil(h/cell),grid=new Int32Array(cw*ch);let stamp=0;
 const score=(p,t,full)=>{const H=standCam(p,w,h);let n=0,s=0;stamp++;for(let i=0;i<M.length;i+=2){const X=M[i],Y=M[i+1],z=H[6]*X+H[7]*Y+H[8];if(z<1)continue;const x=(H[0]*X+H[1]*Y+H[2])/z|0,y=(H[3]*X+H[4]*Y+H[5])/z|0;if(x<3||y<3||x>=w-3||y>=h-3)continue;n++;const d=W.D[y*w+x];if(d<t)s+=1-d/t;if(full)grid[(y/cell|0)*cw+(x/cell|0)]=stamp}if(n<22)return 0;const pr=s/(n+6);if(!full)return pr;let c=0;for(const[x,y]of wp){const a=x/cell|0,b=y/cell|0;let hit=0;for(let v=-1;v<2&&!hit;v++)for(let u=-1;u<2;u++){const A=a+u,B=b+v;if(A>=0&&B>=0&&A<cw&&B<ch&&grid[B*cw+A]===stamp){hit=1;break}}c+=hit}const rc=c/wp.length;return 2*pr*rc/(pr+rc+1e-6)};
 let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,S=[3,8,4,3,3,.12],climb=(b,n,t,k0,k1)=>{b=[score(b[1],t,1),b[1]];for(let i=0;i<n;i++){const k=k0*(k1/k0)**(i/n),p=b[1].map((v,j)=>rnd()<.6?v+(rnd()+rnd()-1)*S[j]*k:v);p[2]=Math.max(4,p[2]);const s=score(p,t,1);if(s>b[0])b=[s,p]}return b};
 // from a map that is roughly right to one that sits on the white lines
 const snap=p=>{const a=[0,1,2].map(()=>climb([0,p],450,12,1,.12)).sort((x,y)=>y[0]-x[0])[0];return climb(climb(a,600,6,.4,.03),500,3,.1,.006)};
 return{score,climb,snap,rnd,W}}
async function findPitch(Q,w,h,breathe){const{score,climb,rnd}=Q,U=(a,b)=>a+(b-a)*rnd();let top=[];
 for(let it=0;it<150000;it++){const p=[U(44,61),U(80,140),U(9,38),U(4,101),U(8,58),U(-.35,1.35)],s=score(p,11);if(s>.3&&(top.length<400||s>top[top.length-1][0])){top.push([s,p]);if(top.length>800){top.sort((a,b)=>b[0]-a[0]);top.length=400}}if(it%10000===0)await breathe(it/300000,'Looking for the pitch lines')}
 top=top.map(([,p])=>[score(p,11,1),p]).sort((a,b)=>b[0]-a[0]);const pick=[];for(const t of top){if(pick.every(q=>Math.abs(q[1][3]-t[1][3])+Math.abs(q[1][4]-t[1][4])+20*Math.abs(q[1][5]-t[1][5])>5))pick.push(t);if(pick.length>=24)break}
 let best=[];for(let i=0;i<pick.length;i++){best.push(climb(pick[i],500,9,1,.1));await breathe(.5+i/pick.length*.4,'Trying camera positions')}best.sort((a,b)=>b[0]-a[0]);best=best.slice(0,3).map(b=>climb(climb(b,900,5,.4,.03),900,3,.1,.006)).sort((a,b)=>b[0]-a[0]);if(!best.length)return null;return{score:best[0][0],p:best[0][1]}}

// the level stand camera that makes a list of misses (in pixels) smallest; it can only pan, tilt, zoom and stand elsewhere
function fitCam(miss,w,h,starts,pull=.02){const step=[.3,.5,.3,.3,.3,.01],low=[-20,72,3,-45,-45,-1.2],high=[125,220,80,150,80,2.6],err=p=>[...miss(standCam(p,w,h)),(p[0]-52.5)*pull,(p[1]-105)*pull,(p[2]-20)*pull],sq=r=>r.reduce((s,v)=>s+v*v,0);let best=null;
 for(const s0 of starts){if(!s0)continue;let p=[...s0],r=err(p),e=sq(r),L=1;for(let it=0;it<60;it++){const J=step.map((d,j)=>{const q=[...p];q[j]+=d;return err(q).map((v,i)=>(v-r[i])/d)}),A=J.map((a,i)=>[...J.map((b,k)=>a.reduce((s,v,n)=>s+v*b[n],0)*(i===k?1+L:1)),-a.reduce((s,v,n)=>s+v*r[n],0)]),d=solve(A,6);if(!d){L*=5;if(L>1e8)break;continue}const q=p.map((v,j)=>Math.min(high[j],Math.max(low[j],v+d[j]))),R=err(q),E=sq(R);if(E<e){const g=e-E;p=q;r=R;e=E;L=Math.max(1e-5,L/4);if(g<1e-4)break}else{L*=4;if(L>1e8)break}}if(!best||e<best.e)best={e,p}}return best}
const STARTS=[[52.5,105,20,52,34,.3],[52.5,105,20,15,34,.5],[52.5,105,20,90,34,.5],[52.5,100,14,75,30,.3],[52.5,100,14,30,30,.3]];
const fitPose=(src,dst,w,h,start)=>fitCam(H=>src.flatMap((q,i)=>{const a=app(H,...q);return a[2]>1?[a[0]-dst[i][0],a[1]-dst[i][1]]:[900,900]}),w,h,[start,...STARTS]).p;
// lines the person has traced: every traced point should fall on the pitch line they named
const NAMED={far:['Far touchline',[0,0],[105,0]],near:['Near touchline',[0,68],[105,68]],half:['Halfway line',[52.5,0],[52.5,68]],circle:['Centre circle'],...Object.fromEntries([['l','Left',x=>x],['r','Right',x=>105-x]].flatMap(([k,n,f])=>[[k+'g',[n+' goal line',[f(0),0],[f(0),68]]],[k+'b',[n+' box, front',[f(16.5),13.84],[f(16.5),54.16]]],[k+'t',[n+' box, far side',[f(0),13.84],[f(16.5),13.84]]],[k+'n',[n+' box, near side',[f(0),54.16],[f(16.5),54.16]]],[k+'s',[n+' 6-yard, front',[f(5.5),24.84],[f(5.5),43.16]]]]))};
function traceMiss(T){return H=>T.flatMap(t=>{const L=NAMED[t.id];if(!L[1]){const J=inv(H);return t.p.map(p=>{const q=app(J,...p),w=app(H,q[0],q[1])[2];if(!(w>1))return 300;const d=Math.hypot(q[0]-52.5,q[1]-34)||.01,e=app(H,52.5+(q[0]-52.5)/d*9.15,34+(q[1]-34)/d*9.15);return Math.max(-300,Math.min(300,Math.hypot(e[0]-p[0],e[1]-p[1])*Math.sign(d-9.15)))})}
 const h=q=>[H[0]*q[0]+H[1]*q[1]+H[2],H[3]*q[0]+H[4]*q[1]+H[5],H[6]*q[0]+H[7]*q[1]+H[8]],a=h(L[1]),b=h(L[2]),l=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],n=Math.hypot(l[0],l[1])||1e-9,out=t.p.map(p=>Math.max(-300,Math.min(300,(l[0]*p[0]+l[1]*p[1]+l[2])/n)));
 // and it should be the stretch of line that exists, not its far extension
 const mid=t.p[t.p.length>>1],J=inv(H),q=app(J,...mid),v=[L[2][0]-L[1][0],L[2][1]-L[1][1]],len=Math.hypot(...v),u=((q[0]-L[1][0])*v[0]+(q[1]-L[1][1])*v[1])/len;out.push(Math.min(300,Math.max(0,-u,u-len)*4));return out})}
