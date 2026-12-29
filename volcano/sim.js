// 簡化的風場與火山灰模型。純計算，不碰畫面，可在 Node 測試。
const SIM=(()=>{
const LV=[0,760,1500,3100,5800,9500,12200,16400],LAT0=25.17,KX=111320*Math.cos(LAT0*Math.PI/180),KY=110800;
// 剖面：a=[u,v]x8 層（公尺/秒，風吹往的方向）；z=各層高度
const prof=(a,z=LV)=>{const u=[],v=[];for(let i=0;i<8;i++){u.push(a[2*i]);v.push(a[2*i+1])}
 const wind=h=>{if(h<=z[0])return[u[0],v[0]];for(let i=1;i<8;i++)if(h<=z[i]){const f=(h-z[i-1])/(z[i]-z[i-1]);return[u[i-1]+f*(u[i]-u[i-1]),v[i-1]+f*(v[i]-v[i-1])]}return[u[7],v[7]]};
 const D=[[0,0]];for(let i=1;i<=200;i++){const w=wind(i*100-50);D.push([D[i-1][0]+w[0]*100,D[i-1][1]+w[1]*100])}
 const cum=h=>{const q=Math.max(0,Math.min(199.99,h/100)),i=q|0,f=q-i;return[D[i][0]+f*(D[i+1][0]-D[i][0]),D[i][1]+f*(D[i+1][1]-D[i][1])]};
 return{wind,cum}};
const uniform=(dirFrom,sp)=>{const r=dirFrom*Math.PI/180,a=[];for(let i=0;i<8;i++){const s=sp*(i?1:.6);a.push(-Math.sin(r)*s,-Math.cos(r)*s)}return prof(a)};
const mean=S=>S[0].map((_,i)=>S.reduce((n,x)=>n+x[i],0)/S.length);
const dirFrom=(u,v)=>(Math.atan2(-u,-v)*180/Math.PI+360)%360;
// 近地面風：以地形調整成質量守恆（風繞過山、在稜線加速）
const ground=(p,dem)=>{const nx=dem.w>>1,ny=dem.h>>1,[W,S,E,N]=dem.b,dx=(E-W)*KX/nx,dy=(N-S)*KY/ny,n=nx*ny,h=new Float32Array(n),H=new Float32Array(n),u=new Float32Array(n),v=new Float32Array(n),f=new Float32Array(n),b=new Float32Array(n);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i,q=2*j*dem.w+2*i;h[k]=(dem.z[q]+dem.z[q+1]+dem.z[q+dem.w]+dem.z[q+dem.w+1])/4;H[k]=Math.max(350,1900-h[k]);const w=p.wind(h[k]+40);u[k]=w[0];v[k]=w[1]}
 const fx=(k,q)=>(H[k]+H[q])/2;
 for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i;b[k]=(H[k+1]*u[k+1]-H[k-1]*u[k-1])/(2*dx)-(H[k+nx]*v[k+nx]-H[k-nx]*v[k-nx])/(2*dy)}
 for(let t=0;t<160;t++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i,e=fx(k,k+1)/dx/dx,w=fx(k,k-1)/dx/dx,s=fx(k,k+nx)/dy/dy,m=fx(k,k-nx)/dy/dy;f[k]+=1.7*((e*f[k+1]+w*f[k-1]+s*f[k+nx]+m*f[k-nx]+b[k])/(e+w+s+m)-f[k])}
 for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i;u[k]+=(f[k+1]-f[k-1])/(2*dx);v[k]-=(f[k+nx]-f[k-nx])/(2*dy)}
 return(lo,la)=>{const x=(lo-W)/(E-W)*nx-.5,y=(N-la)/(N-S)*ny-.5;if(x<1||y<1||x>nx-2||y>ny-2)return p.wind(40);const i=x|0,j=y|0,a=x-i,c=y-j,k=j*nx+i,g=A=>(A[k]*(1-a)+A[k+1]*a)*(1-c)+(A[k+nx]*(1-a)+A[k+nx+1]*a)*c;return[g(u),g(v)]}};
// 規模：堆積體積（立方公尺）、噴發柱高（公尺）、持續（小時）
const SIZE=[{v:1e6,h:3000,d:1},{v:1e7,h:9000,d:2},{v:1e8,h:16000,d:3}];
const VT=[10,7.5,5.5,3.5,1.9,.9,.35,.1],MF=VT.map((_,i)=>Math.exp(-(((i-2)-1.5)**2)/(2*1.7**2))),MS=MF.reduce((a,b)=>a+b);
const ash=(p,vent,size)=>{const s=SIZE[size],o=[];let ws=0;const zs=[];for(let i=0;i<14;i++){const q=(i+1)/14,w=q**3*(1.15-q);zs.push([q*s.h,w]);ws+=w}
 for(const[z,w]of zs){const c=p.cum(vent.z+z),c0=p.cum(vent.z*.3);VT.forEach((vt,g)=>{const tf=z/vt,sg=(400+.12*z)**2+2*1500*tf;o.push({x:(c[0]-c0[0])/vt,y:(c[1]-c0[1])/vt,s:sg,t:tf/3600,q:s.v*w/ws*MF[g]/MS/(2*Math.PI*sg)*100})})}
 // 回傳：某地在噴發後 t 小時的積灰厚度（公分）
 const at=(lo,la,t=48)=>{const X=(lo-vent.p[0])*KX,Y=(la-vent.p[1])*KY;let c=0;for(const a of o){const r=((X-a.x)**2+(Y-a.y)**2)/(2*a.s);if(r<12){const f=(t-a.t)/s.d;if(f>0)c+=a.q*Math.exp(-r)*Math.min(1,f)}}return c};
 return{at,d:s.d,h:s.h}};
const often=(S,vent,size,lo,la,cm)=>S.filter(a=>ash(prof(a),vent,size).at(lo,la)>=cm).length/S.length;
return{prof,uniform,mean,dirFrom,ground,ash,often,SIZE,VT,MF,MS,LV,KX,KY}})();
if(typeof module!='undefined')module.exports=SIM;
