import {createCanvas,GlobalFonts,loadImage,Path2D} from '@napi-rs/canvas';import fs from 'fs';
for(const f of fs.readdirSync('fonts')){const m=f.match(/^(.*)-(arabic|latin)-(wght|\d+)-/);GlobalFonts.registerFromPath('fonts/'+f,m[1]+'-'+m[2])}
const FF=n=>`"${n}-arabic","${n}-latin"`;
export const DIR=process.env.SRC||'out';
export const TH={
 candy:{name:'حلوى',d:['lalezar',400,.36],b:['rubik',600,.35],ink:'#3A1E6D',mute:'#7A64A6',acc:'#FF3D8B',accD:'#C81E63',say:'#DB1F6E',go:'#FFC414',goD:'#E08C00',goT:'#3A1E6D',tagB:'#FFFFFF',tagT:'#3A1E6D',panel:'#FFFFFF',lip:'#F7B6D4',bg:'#5AD9E8',ok:'#6FD12E',okD:'#4AA312'},
 warm:{name:'دافي',d:['marhey',700,.34],b:['readex-pro',500,.35],ink:'#5A3128',mute:'#8F6455',acc:'#E4577E',accD:'#B93A5F',say:'#C43A62',go:'#EE7F52',goD:'#C95E35',goT:'#4A1F12',tagB:'#FFFBF2',tagT:'#5A3128',panel:'#FFFBF2',lip:'#EBD3B4',bg:'#F9E3C4',ok:'#7DAE6B',okD:'#5B8C4B'},
 night:{name:'ليل بينوّر',d:['baloo-bhaijaan-2',700,.34],b:['baloo-bhaijaan-2',600,.34],ink:'#FBF7FF',mute:'#C4BDEE',acc:'#FFC93A',accD:'#D79A12',go:'#FFD04A',goD:'#C98F10',goT:'#2B1D52',tagB:'#25215F',tagT:'#FBF7FF',panel:'#2A2566',lip:'#6C63B8',bg:'#1D1A52',ok:'#5FE3C0',okD:'#2FAE8E'}};
export class P{
 constructor(w,h,k,t){this.c=createCanvas(Math.round(w*k),Math.round(h*k));this.x=this.c.getContext('2d');this.x.scale(k,k);this.w=w;this.h=h;this.k=k;this.t=TH[t];this.m=t}
 font(s,o={}){const [n,w]=o.d?this.t.d:this.t.b;this.x.font=`${o.w||w} ${s}px ${FF(n)}`;this.x.direction='rtl'}
 W(s,z,o={}){this.font(z,o);return this.x.measureText(s).width}
 T(s,x,y,z,o={}){const X=this.x;this.font(z,o);X.fillStyle=o.c||this.t.ink;const w=X.measureText(s).width,a=o.a||'r';X.textAlign='left';X.direction='rtl';const l=a=='r'?x-w:a=='c'?x-w/2:x;const dy=(o.d?this.t.d:this.t.b)[2];if(o.glow){X.save();X.shadowColor=o.glow;X.shadowBlur=(o.gb||14)*this.k;X.fillText(s,l,y+z*dy);X.restore()}X.fillText(s,l,y+z*dy);return w}
 rr(x,y,w,h,r){const p=new Path2D();p.roundRect(x,y,w,h,r);return p}
 // a hand-cut outline for the warm mood
 cut(x,y,w,h,r,seed=1){const p=new Path2D();const n=(i)=>Math.sin(i*12.9898*seed+seed*4.1)*1.6;const pts=[];const N=10;const per=(t)=>{const e=.72;const a=t*2*Math.PI;return 0};
  p.moveTo(x+r,y+n(1));p.quadraticCurveTo(x+w/2,y+n(2)*1.3,x+w-r,y+n(3));p.quadraticCurveTo(x+w+n(4),y+n(5),x+w+n(4)*.6,y+r);p.quadraticCurveTo(x+w+n(6)*1.2,y+h/2,x+w+n(7)*.6,y+h-r);p.quadraticCurveTo(x+w+n(8),y+h+n(9),x+w-r,y+h+n(10));p.quadraticCurveTo(x+w/2,y+h+n(11)*1.3,x+r,y+h+n(12));p.quadraticCurveTo(x+n(13),y+h+n(14),x+n(13)*.6,y+h-r);p.quadraticCurveTo(x+n(15)*1.2,y+h/2,x+n(16)*.6,y+r);p.quadraticCurveTo(x+n(17),y+n(18),x+r,y+n(1));p.closePath();return p}
 sh(c,b,dx,dy,f){const X=this.x;X.save();X.shadowColor=c;X.shadowBlur=b*this.k;X.shadowOffsetX=dx*this.k;X.shadowOffsetY=dy*this.k;f();X.restore()}
 fill(p,c){this.x.fillStyle=c;this.x.fill(p)}
 stroke(p,c,w){const X=this.x;X.strokeStyle=c;X.lineWidth=w;X.lineCap=X.lineJoin='round';X.stroke(p)}
 lg(x0,y0,x1,y1,st){const g=this.x.createLinearGradient(x0,y0,x1,y1);st.forEach(([p,c])=>g.addColorStop(p,c));return g}
 halo(x,y,r,c,a=1,mode='screen'){const X=this.x,g=X.createRadialGradient(x,y,0,x,y,r);const h=c;g.addColorStop(0,h+Math.round(a*255).toString(16).padStart(2,'0'));g.addColorStop(.45,h+Math.round(a*95).toString(16).padStart(2,'0'));g.addColorStop(1,h+'00');X.save();X.globalCompositeOperation=mode;X.fillStyle=g;X.fillRect(x-r,y-r,2*r,2*r);X.restore()}
 panel(x,y,w,h,r,o={}){const m=this.m,t=this.t;
  if(m=='candy'){this.sh('#0B5E7233',14,0,8,()=>this.fill(this.rr(x,y+5,w,h,r),t.lip));this.fill(this.rr(x,y,w,h,r),t.panel)}
  if(m=='warm'){this.sh('#8A4B3C40',16,0,8,()=>this.fill(this.cut(x,y,w,h,r,o.seed||1),t.panel));this.stroke(this.cut(x+3.5,y+3.5,w-7,h-7,r-3,(o.seed||1)),'#EBD3B4',1.2)}
  if(m=='night'){this.sh('#0B082ECC',22,0,10,()=>this.fill(this.rr(x,y,w,h,r),t.panel+'F2'));this.fill(this.rr(x,y,w,h,r),this.lg(0,y,0,y+h,[[0,'#FFFFFF1C'],[.5,'#FFFFFF05'],[1,'#FFFFFF00']]));this.stroke(this.rr(x+.6,y+.6,w-1.2,h-1.2,r),this.lg(0,y,0,y+h,[[0,'#C9C1FF99'],[1,'#C9C1FF22']]),1.2)}}
 button(s,x,y,w,h,o={}){const m=this.m,t=this.t,X=this.x,st=o.state||'up',z=o.z||22;let c=o.c||t.go,d=o.cd||t.goD,tc=o.tc||t.goT;
  if(m=='candy'){const L=7,y0=st=='down'?y+L-1:y;if(st=='off'){c='#E5F4F7';d='#C2E2E8';tc='#7FA9B2'}
   this.fill(this.rr(x,y+L,w,h,20),d);this.fill(this.rr(x,y0,w,h,20),c);X.save();X.clip(this.rr(x,y0,w,h,20));this.fill(this.rr(x+9,y0+5,w-18,h*.3,h*.15),st=='off'?'#FFFFFF80':'#FFFFFF73');this.fill(this.rr(x,y0+h-7,w,10,4),d+'44');X.restore();this.T(s,x+w/2,y0+h/2+2,z,{d:1,a:'c',c:tc});if(o.ic)o.ic(x+w/2,y0+h/2)}
  if(m=='warm'){const sd=o.seed||3;if(st=='off'){c='#E9DCCB';d='#D8C8B4';tc='#937F6E'}const y0=st=='down'?y+4:y;const p=this.cut(x,y0,w,h,h*.46,sd);
   if(st!='down')this.sh('#8A4B3C59',10,0,7,()=>this.fill(this.cut(x+1,y+4,w-2,h,h*.46,sd),d));else this.fill(p,d);this.fill(p,c);X.save();X.clip(p);X.shadowColor=st=='down'?'#7A2F1288':'#FFFFFF99';X.shadowBlur=9*this.k;X.shadowOffsetY=(st=='down'?5:4)*this.k;X.strokeStyle=st=='down'?d:'#FFFFFF00';this.stroke(this.cut(x-3,y0-3,w+6,h+6,h*.48,sd),st=='down'?d:'#FFE9DB',4);X.restore();
   if(this.tex){X.save();X.clip(p);X.globalAlpha=.35;X.globalCompositeOperation='soft-light';X.drawImage(this.tex,x-10,y0-10,w+20,w+20);X.restore()}
   this.T(s,x+w/2,y0+h/2,z,{d:1,a:'c',c:tc})}
  if(m=='night'){if(st=='off'){this.fill(this.rr(x,y,w,h,h/2),'#FFFFFF14');this.stroke(this.rr(x+.7,y+.7,w-1.4,h-1.4,h/2),'#A79FE066',1.4);this.T(s,x+w/2,y+h/2,z,{d:1,a:'c',c:'#B3ABE6'});return}
   const g=st=='down'?.45:1;this.halo(x+w/2,y+h/2,w*.9,c,.55*g);this.sh(c+(st=='down'?'66':'CC'),22,0,0,()=>this.fill(this.rr(x,y,w,h,h/2),c));this.fill(this.rr(x,y,w,h,h/2),this.lg(0,y,0,y+h,st=='down'?[[0,d],[1,c]]:[[0,'#FFF3C4'],[.55,c],[1,'#F5AE22']]));this.stroke(this.rr(x+1,y+1,w-2,h-2,h/2),'#FFF9DF',1.3);this.T(s,x+w/2,y+h/2,z,{d:1,a:'c',c:tc})}}
 tag(s,x,y,o={}){const z=o.z||14,m=this.m,t=this.t,w=(o.w0||this.W(s,z,{d:o.d}))+(o.ic?22:0)+22,h=o.h||z*2,X=this.x;const B=o.b||t.tagB,C=o.c||t.tagT;const l=x-w/2,tp=y-h/2;const p=m=='warm'?this.cut(l,tp,w,h,h*.36,o.seed||2):this.rr(l,tp,w,h,h/2);
  const tail=()=>{if(!o.tail)return;const q=new Path2D(),[tx,ty]=o.tail;const up=ty<y;const by=up?tp+3:tp+h-3;const bx=Math.max(l+16,Math.min(l+w-16,tx));q.moveTo(bx-8,by);q.quadraticCurveTo(bx,by+(ty-by)*.4,tx,ty);q.quadraticCurveTo(bx+2,by+(ty-by)*.4,bx+8,by);q.closePath();this.fill(q,B)};
  if(m=='night'){this.sh(o.glow||'#0B082E99',o.glow?16:10,0,o.glow?0:4,()=>{this.fill(p,B);tail()});if(!o.b)this.stroke(this.rr(l+.6,tp+.6,w-1.2,h-1.2,h/2),'#C9C1FF77',1.1)}
  else{this.sh(m=='warm'?'#8A4B3C4D':'#0B5E7240',9,0,4,()=>{this.fill(p,B);tail()});tail();this.fill(p,B)}
  if(o.ic)o.ic(l+w-19,y);this.T(s,l+w-(o.ic?33:11),y,z,{c:C,d:o.d});return{l,w,h}}
 ic(n,x,y,z,c,o={}){const X=this.x;X.save();X.translate(x-z/2,y-z/2);X.scale(z/24,z/24);X.lineCap=X.lineJoin='round';const sw=o.sw||(this.m=='candy'?3.4:this.m=='warm'?2.5:2.1);X.strokeStyle=X.fillStyle=c;X.lineWidth=sw;if(o.glow){X.shadowColor=o.glow;X.shadowBlur=12*this.k}
  const S=d=>X.stroke(new Path2D(d)),F=d=>X.fill(new Path2D(d));const circ=(a,b,r,f=1)=>{X.beginPath();X.arc(a,b,r,0,7);f?X.fill():X.stroke()};
  if(n=='road'){S('M6 20.500C1 15 23 15 18.500 9.500 16 6.500 10 9 11 4');circ(6.500,20.500,2.600);circ(11,3.600,2.600)}
  if(n=='lamp'){S('M9 17.500c0-2.500-3.500-4-3.500-8a6.500 6.500 0 0 1 13 0c0 4-3.500 5.500-3.500 8z');S('M10 21h4')}
  if(n=='books'){S('M4 20.500h16');S('M5.500 5.500v11M10.500 3.500v13M15 6l3 10.500')}
  if(n=='podium'){S('M9 20V6.500h6V20M9 12H3.500v8h17v-5H15')}
  if(n=='me'){circ(12,8,4,0);S('M4.500 20c1-4.500 4-6 7.500-6s6.500 1.500 7.500 6')}
  if(n=='check')S('M5 12.500 10 17.500 19 7');if(n=='again'){S('M19 12a7 7 0 1 1-2.500-5.400');S('M17.500 3v4h-4')}
  if(n=='down')S('M6 9l6 6 6-6');if(n=='moon')F('M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z');
  if(n=='beads'){for(const [a,b] of[[5,14],[12,9],[19,14]]){circ(a,b,3.600)}}
  X.restore()}
 beads(x,y,s,n,o={}){const X=this.x,t=this.t,m=this.m;const C=m=='candy'?['#FF3D8B','#FFC414','#8A5BFF','#6FD12E','#2F9BFF','#FF8A1F','#FF3D5E']:m=='warm'?['#E4577E','#F8C04E','#7DB5A2','#F08A5D','#B79AD0','#A3C98F','#F2A3AE']:['#FFD04A','#FF8FC8','#7BEBD8','#A98BFF','#FFD04A','#FF8FC8','#7BEBD8'];
  const g=o.g||s*1.55;const p=new Path2D();const pts=[...Array(n)].map((_,i)=>[x-i*g,y+(i%2?-1:1)*s*(o.wave??.35)]);p.moveTo(...pts[0]);for(let i=1;i<n;i++){const[a,b]=pts[i-1],[c,d]=pts[i];p.bezierCurveTo((a+c)/2,b,(a+c)/2,d,c,d)}this.stroke(p,m=='night'?'#C9C1FF':m=='warm'?'#B98A68':'#3A1E6D',s*.16);
  pts.forEach(([a,b],i)=>{const rest=o.rest===i,off=o.on!==undefined&&i>=o.on;const c=rest?(m=='night'?'#4C4694':m=='warm'?'#EFE0CC':'#E4F6F9'):off?(m=='night'?'#3A3480':m=='warm'?'#EFE0CC':'#E4F6F9'):C[i%7];if(m=='night'&&!rest&&!off)this.halo(a,b,s*1.7,c,.5);X.beginPath();X.arc(a,b,s*.62,0,7);X.fillStyle=c;X.fill();if(!off&&!rest){X.beginPath();X.ellipse(a-s*.18,b-s*.24,s*.2,s*.12,-.6,0,7);X.fillStyle='#FFFFFFB0';X.fill()}if(rest)this.ic('moon',a,b,s*.72,m=='night'?'#E6E0FF':t.mute)})}
}
export const N=[[288,612],[128,560],[236,462],[110,352],[268,300],[172,212]];
// the windows of a clay house, where the camera of the scene sees them
export function windows(p,{x,y,rot,s:S,u,e,W,H},lit){const X=p.x,E=e*Math.PI/180,a=rot*Math.PI/180,X0=(x-W/2)/u,Y0=((H/2-y)/u)/Math.sin(E),px=(lx,ly,lz)=>[(X0+S*(lx*Math.cos(a)-ly*Math.sin(a)))*u+W/2,H/2-((Y0+S*(lx*Math.sin(a)+ly*Math.cos(a)))*Math.sin(E)+S*lz*Math.cos(E))*u-1.1*S*u/50];
 const q=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([sx,sz])=>px(.27+sx*.21,-.55,.6+sz*.2)),[cx,cy]=px(0,-.69,1.36),r=.125*S*u,z=S*u/51,w=new Path2D(),R=3*z;for(let i=0;i<4;i++){const A=q[(i+3)%4],B=q[i],C=q[(i+1)%4],g=(P,Q)=>{const d=Math.hypot(Q[0]-P[0],Q[1]-P[1]);return[P[0]+(Q[0]-P[0])*R/d,P[1]+(Q[1]-P[1])*R/d]},s=g(B,A),n=g(B,C);i?w.lineTo(...s):w.moveTo(...s);w.quadraticCurveTo(...B,...n)}w.closePath();const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],mx=q.reduce((a,b)=>a+b[0],0)/4,my=q.reduce((a,b)=>a+b[1],0)/4;
 if(lit){p.halo(mx,my+6*z,46*z,'#FFC23A',.5,'multiply');p.sh('#FFB31E',9,0,0,()=>p.fill(w,'#FFC93A'))}p.fill(w,lit?'#FFD04A':'#B99A88');const c=new Path2D();c.moveTo(...mid(q[0],q[1]));c.lineTo(...mid(q[3],q[2]));c.moveTo(...mid(q[0],q[3]));c.lineTo(...mid(q[1],q[2]));p.stroke(c,lit?'#FFF6DC':'#DCC7B6',1.5*z);p.stroke(w,lit?'#FFF6DC':'#DCC7B6',1.7*z);
 X.beginPath();X.ellipse(cx,cy,r,r*.95,0,0,7);X.fillStyle=lit?'#FFD04A':'#B99A88';X.fill()}
export async function phone(m,k){const p=new P(390,844,k,m),t=p.t,X=p.x;
 X.imageSmoothingQuality='high';X.drawImage(await loadImage(`${DIR}/path-${m}.png`),0,0,390,844);
 const toys=await loadImage(`${DIR}/toys-${m}.png`),tk=toys.width/980;
 // light
 if(m=='night'){p.halo(236,440,170,'#FFB84A',.42);p.halo(288,600,120,'#FF7FC4',.36);p.halo(172,142,210,'#FFE3A0',.38);p.halo(328,522,46,'#5FE3E8',.4);p.halo(128,548,60,'#E0A070',.12)}
 if(m=='warm')N.slice(0,3).forEach(([x,y],i)=>windows(p,{x,y:y+10,rot:[-14,12,-6][i],s:[1.02,1.02,1.3][i],u:50,e:44,W:390,H:844},i!=1));
 if(m=='candy'){for(const[a,b,r,c]of[[288,600,60,'#FF3D8B']]){for(let i=0;i<12;i++){const q=i/12*6.283+.2,r1=r,r2=r+(i%2?8:13);if(Math.sin(q)>.35)continue;const l=new Path2D();l.moveTo(a+Math.cos(q)*r1*1.08,b+Math.sin(q)*r1*.86);l.lineTo(a+Math.cos(q)*r2*1.08,b+Math.sin(q)*r2*.86);p.stroke(l,'#FFFFFF',3.2)}}}
 // status bar
 const sc=m=='night'?'#FBF7FF':t.ink;p.T('٩:٤١',372,20,14,{c:sc});X.fillStyle=sc;X.beginPath();X.roundRect(18,14.5,22,11,3.5);X.globalAlpha=.35;X.fill();X.globalAlpha=1;X.beginPath();X.roundRect(18,14.5,16,11,3.5);X.fill();for(let i=0;i<4;i++){X.beginPath();X.roundRect(48+i*4.6,25.5-3-i*2.6,3,3+i*2.6,1.2);X.fill()}
 // subject and streak
 p.panel(170,38,206,54,m=='night'?27:m=='warm'?20:20,{seed:5});X.drawImage(toys,(910-62)*tk,0,124*tk,150*tk,322,38,46,55.6);
 p.T('Switching',318,54,12.5,{c:t.mute});p.T('منع الحلقات STP',318,74,m=='candy'?18:m=='warm'?15:16.5,{d:1});p.ic('down',m=='warm'?186:188,65,17,t.mute);
 p.panel(14,38,80,54,m=='night'?27:20,{seed:7});p.beads(72,54,9.5,3,{wave:.28,g:17});p.T('٣ أيام',54,77,m=='candy'?18:16,{d:1,a:'c'});
 // tags
 const ex={candy:[134,281],warm:[172,270],night:[166,226]}[m];p.tag('امتحان بعد ٧ أيام',...ex,{z:13,seed:4});
 const dim={candy:[122,610],warm:[118,601],night:[116,613]}[m];p.tag('نوره بيخفت، راجعه',...dim,{z:13.5,seed:6,b:m=='candy'?'#FFE3F0':m=='warm'?'#FFF1D0':undefined,c:m=='candy'?'#A01658':m=='warm'?'#7A3E12':'#FFD9B8',ic:(a,b)=>p.ic('lamp',a,b,16,m=='candy'?'#D42A78':m=='warm'?'#C9681E':'#FFB97A',{sw:2.4})});
 const he={candy:[236,366,236,392],warm:[322,372,284,392],night:[236,364,236,388]}[m];p.tag('إنت هنا',he[0],he[1],{z:17,d:1,h:36,b:m=='night'?'#FFD04A':t.say,c:m=='night'?'#2B1D52':'#FFFFFF',tail:[he[2],he[3]],glow:m=='night'?'#FFC93A':0,seed:8});
 // the place of the character
 {const x=76,y={candy:458,warm:457,night:452}[m];X.save();X.setLineDash([5,5]);const q=new Path2D();q.roundRect(x-27,y-62,54,60,24);p.stroke(q,m=='night'?'#C9C1FFAA':m=='warm'?'#8F645599':'#B0558A',2.2);X.restore();p.T('؟',x,y-32,28,{d:1,a:'c',c:m=='night'?'#C9C1FF':m=='warm'?'#8F6455':'#B0558A'});p.tag('مكان الشخصية',x-6,{candy:494,warm:501,night:501}[m],{z:12,h:22,seed:9})}
 // next step
 p.panel(14,662,362,86,m=='night'?30:26,{seed:3});p.T('المحطة ٣، حوالي ٤ دقايق',356,686,13,{c:t.mute});p.T('مين السويتش الجذر؟',356,717,m=='candy'?25:22,{d:1});p.button('جرّب',30,m=='candy'?675:678,112,m=='candy'?52:54,{z:m=='candy'?26:23});
 // places
 const names=[['road','الطريق'],['lamp','المراجعة'],['books','موادي'],['podium','المنافسة'],['me','أنا']];
 if(m=='candy'){p.fill(p.rr(-10,766,410,100,28),t.lip);p.fill(p.rr(-10,770,410,100,28),'#fff')}
 if(m=='warm'){const q=new Path2D();q.moveTo(-5,775);q.bezierCurveTo(70,762,130,776,195,769);q.bezierCurveTo(260,762,330,777,395,767);q.lineTo(395,850);q.lineTo(-5,850);q.closePath();p.sh('#8A4B3C33',14,0,-3,()=>p.fill(q,t.panel))}
 if(m=='night'){p.panel(14,768,362,64,32)}
 names.forEach(([i,s],j)=>{const x=(m=='night'?345:351)-j*(m=='night'?75:78),y=m=='night'?791:794,on=j==0;
  if(on&&m=='candy'){p.fill(p.rr(x-24,775,48,38,14),t.accD);p.fill(p.rr(x-24,772,48,37,14),t.acc);p.fill(p.rr(x-17,775,34,8,4),'#FFFFFF66');p.ic(i,x,792,23,'#fff')}
  else if(on&&m=='warm'){p.fill(p.cut(x-25,775,50,37,16,4),'#FBD9C4');p.ic(i,x,794,24,'#B9472A',{sw:2.9})}
  else if(on){p.halo(x,y,40,'#FFC93A',.6);p.ic(i,x,y,25,'#FFE28A',{glow:'#FFC93A',sw:2.4})}
  else p.ic(i,x,y,23,t.mute);
  if(j==1){X.beginPath();X.arc(x-12,y-10,8.5,0,7);X.fillStyle=m=='night'?'#FF8FC8':t.accD;X.fill();p.T('١',x-12,y-10,12,{a:'c',c:m=='night'?'#2B1D52':'#fff'})}
  p.T(s,x,m=='night'?817:825,12.5,{a:'c',c:on?(m=='night'?'#FFE28A':m=='warm'?'#A53F24':t.accD):t.mute})});
 return p}
if(process.argv[1].endsWith('/ui.mjs')){const k=+process.argv[2]||2;fs.mkdirSync('ui',{recursive:true});for(const m of(process.argv[3]||'candy,warm,night').split(',')){const p=await phone(m,k);fs.writeFileSync(`ui/${m}.png`,p.c.toBuffer('image/png'))}}
