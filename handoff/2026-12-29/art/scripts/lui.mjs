// the lesson: the same bar, question, clue, hint, gold button and answer sheet in all seven worlds
import {TH,DIR} from './ui.mjs';import {Q,page} from './wui.mjs';import {loadImage,Path2D} from '@napi-rs/canvas';import fs from 'fs';
const GO='#FFC62B',GD='#DE9100',GI='#3B2300',img=n=>loadImage(`${DIR}/${n}.png`);
const TRI=[[195,380],[98,542],[292,542]],NUM=['32768','20480','28672'];
const SH={ok:{dark:['#155450','#0A2F3A','#EFFFFA','#BDF3E5'],light:['#DDF5EA','#A9DEC4','#0B4F3E','#2C6A58']},miss:{dark:['#51397E','#2A1C52','#FFF6EA','#F6D9BD'],light:['#FFEBD8','#F0C9A4','#6B3110','#8A5330']}};
export class L extends Q{
 bg(im){this.x.imageSmoothingQuality='high';this.x.drawImage(im,0,0,390,844)}
 status(){const X=this.x,sc=this.t.ink;this.T('٩:٤١',372,20,14,{c:sc});X.fillStyle=sc;X.beginPath();X.roundRect(18,14.5,22,11,3.5);X.globalAlpha=.35;X.fill();X.globalAlpha=1;X.beginPath();X.roundRect(18,14.5,16,11,3.5);X.fill();for(let j=0;j<4;j++){X.beginPath();X.roundRect(48+j*4.6,25.5-3-j*2.6,3,3+j*2.6,1.2);X.fill()}}
 bar(f){const t=this.t,X=this.x;const q=new Path2D('M346 47l13 13M359 47l-13 13');this.stroke(q,t.dark?'#CBC4F2':t.ink,3.6);const x=22,w=304,y=46,h=15;this.fill(this.rr(x,y,w,h,h/2),t.dark?'#FFFFFF26':'#5A312826');const W=Math.max(h*1.4,w*f);if(t.dark)this.halo(x+w-W,y+h/2,34,GO,.5);this.fill(this.rr(x+w-W,y,W,h,h/2),GO);this.fill(this.rr(x+w-W+7,y+3.4,W-14,3.6,1.8),'#FFFFFF8C')}
 title(s,y=99,z=30){while(this.W(s,z,{d:1})>350)z-=.5;this.T(s,370,y,z,{d:1})}
 clue(im,h,label,on){const X=this.x,t=this.t,x=14,y=126,r=24;if(on){this.sh(GO,26,0,0,()=>this.fill(this.rr(x,y,362,h,r),GO))}else this.sh(t.dark?'#07052499':'#8A4B3C3D',14,0,6,()=>this.fill(this.rr(x,y,362,h,r),t.lip));X.save();X.clip(this.rr(x,y,362,h,r));X.drawImage(im,x,y,362,h);X.restore();this.stroke(this.rr(x+1,y+1,360,h-2,r-1),on?GO:t.dark?'#8F88DA':'#FFFFFF',on?4:2);if(label)this.tag(label,370-this.W(label,14)/2-14,y+19,{z:14,h:27})}
 num(s,x,y,o={}){this.tag(s,x,y,{z:o.z||21,d:1,h:o.h||31,b:o.b,c:o.c})}
 hint(s){this.T(s,195,734,17,{a:'c',c:this.t.dark?'#DAD4FA':this.t.ink})}
 go(s,st){this.button(s,26,764,338,52,{state:st,z:26})}
 slot(x,y,s,w=50,h=56){const X=this.x,c=this.t.dark?'#D9D2FF':this.t.ink;this.sh('#00000030',8,0,3,()=>this.fill(this.rr(x-w/2,y-h/2,w,h,23),this.t.dark?'#2A2566':'#FFFFFF'));X.save();X.setLineDash([5,5]);this.stroke(this.rr(x-w/2,y-h/2,w,h,23),c,2);X.restore();this.T('؟',x,y,25,{d:1,a:'c',c})}
 sheet(k,ti,li,bt){const [b,lip,c,m]=SH[k][this.t.dark?'dark':'light'];const p=this.rr(-4,646,398,220,30);this.sh('#00000055',22,0,-4,()=>this.fill(p,lip));this.fill(p,b);if(this.t.dark)this.stroke(this.rr(-4,646.6,398,220,30),'#FFFFFF2E',1.4);
  if(k=='ok')this.sign('lit',346,681,16);else{this.sh('#00000040',5,0,2,()=>this.fill(this.rr(330,665,32,32,16),'#FFD9AE'));this.ic('again',346,681,21,'#5A2F0C',{sw:3.2})}
  this.T(ti,318,681,27,{d:1,c});let z=18.5;while(this.W(li,z)>334)z-=.5;this.T(li,362,724,z,{c:m});this.slot(50,658);this.nh=1;this.go(bt);this.nh=0}
 finger(x,y){const X=this.x;X.beginPath();X.arc(x,y,25,0,7);X.fillStyle='#FFFFFF4D';X.fill();X.lineWidth=2.4;X.strokeStyle='#FFFFFFE6';X.stroke();X.beginPath();X.arc(x,y,33,0,7);X.lineWidth=1.4;X.strokeStyle='#FFFFFF66';X.stroke()}
}
const night=async(k,s)=>{const p=new L(390,844,k,'w_switching');p.bg(await img('l-'+s));p.status();return p};
async function example(p,on){const X=p.x;p.clue(await img('l-ex'),132,'شبكة تانية',on);X.save();X.clip(p.rr(14,126,362,132,24));p.halo(228,190,80,'#FFB84A',.4);X.restore();p.num('32768',74,241,{z:17,h:25});p.num('24576',228,241,{z:17,h:25});p.tag('ده الجذر',321,196,{z:17,d:1,h:31,b:GO,c:GI});{const q=new Path2D('M288 189l-13 7 13 7z');p.fill(q,GO)}}
const nums=(p,hot,out)=>TRI.forEach(([x,y],i)=>p.num(NUM[i],x,y+50,i==hot?{b:GO,c:GI}:i===out?{b:'#1B1850',c:'#A49DDB'}:{}));
export const S={
 async try(k){const p=await night(k,'try');p.bar(.08);p.title('مين هيبقى الجذر؟');await example(p);p.tag('وهنا؟',333,296,{z:18,d:1,h:34});nums(p);p.hint('المس واحد من التلاتة');p.go('شوف','off');return p},
 async sel(k){const p=await night(k,'sel');p.halo(195,345,120,'#C9A9FF',.34);p.bar(.08);p.title('مين هيبقى الجذر؟');await example(p);p.tag('وهنا؟',333,296,{z:18,d:1,h:34});nums(p);p.finger(212,342);p.hint('اخترت 32768');p.go('شوف');return p},
 async miss(k){const p=await night(k,'miss');p.bar(.08);p.title('مين هيبقى الجذر؟');await example(p,1);nums(p,-1,0);p.sheet('miss','مش ده، ولا يهمك','بص فوق: رقم الجذر كان الأكبر ولا الأقل؟','جرّب تاني');return p},
 async root(k){const p=await night(k,'root');p.halo(98,492,150,'#FFB84A',.42);p.halo(292,490,95,'#FF7FC4',.26);p.halo(195,320,95,'#5FE3E8',.24);p.bar(.3);p.title('مين هيبقى الجذر؟');await example(p);nums(p,1);p.tag('الجذر',98,400,{z:19,d:1,h:34,b:GO,c:GI,tail:[98,427]});p.sheet('ok','صح!','20480 هو أقل رقم في التلاتة.','كمّل');return p},
 async why(k){const p=await night(k,'why');p.halo(195,250,190,'#FFB84A',.42);p.bar(.36);p.num('28672',334,362);p.num('32768',56,362);p.num('20480',195,440,{z:25,h:38,b:GO,c:GI});
  p.panel(14,500,362,226,30);p.tag('السويتش الجذر',362-14-p.W('السويتش الجذر',16)/2,534,{z:16,h:31,b:'#FFFFFF1F'});p.T('Root Bridge',34,534,17,{a:'l',c:p.t.mute});p.T('الأقل هو اللي بيحكم',356,586,30,{d:1,c:'#FFDB6E'});p.T('كل سويتش معاه رقم اسمه الأولوية،',356,637,20.5);p.T('وصاحب أقل رقم يبقى الجذر.',356,671,20.5);p.go('فهمت');return p},
 async end(k){const p=await page(0,k,{scene:'l-end',end:1});return p},
 async db(k){const p=new L(390,844,k,'w_databases');p.bg(await img('l-db'));p.status();p.bar(.08);p.title('تكتب إيه يوصّل الجواب لدور واحد؟');p.clue(await img('l-dbx'),196,'');const cx=[1.7,.06,-1.55].map(v=>195+50*v),yy=f=>126+169-f*45.3;['الرقم','الاسم','المدينة'].forEach((s,i)=>p.T(s,cx[i],126+42,18,{d:1,a:'c',c:'#FFFFFF'}));[['101','منى','طنطا'],['102','منى','أسوان'],['103','علي','طنطا']].forEach((r,f)=>r.forEach((s,i)=>p.T(s,cx[i],yy(f),20,{d:1,a:'c'})));
  [['منى',320,520,1.06],['102',195,552,1.24],['طنطا',70,520,1.06]].forEach(([s,x,y,q])=>p.T(s,x+9*q,y-(.78+(q>1.1?.16:0))*q*50*.766-5*q,25*q,{d:1,a:'c'}));p.finger(238,552);p.hint('اخترت 102');p.go('شوف');return p}
};
export async function board(k){const G=30,W0=390,CH=844,HD=112,W=W0*3+G*4,H=(CH+HD)*2+G*2.5,p=new L(W,H,k,'w_windows'),X=p.x;p.fill(p.rr(0,0,W,H,0),'#F4F2FB');const D='١٢٣٤٥٦';
 const C=[['try','تجرّب','السؤال بيتحل من الصورة'],['sel','تختار','لمسة، والزرار بينوّر'],['miss','تغلط','تلميح، ومحاولة تانية'],['root','تصيب','الشبكة كلها بتنوّر'],['why','تفهم','الشرح بعد التجربة، في سطرين'],['end','المحطة تنوّر','بعد تجربتين كمان زي دي']];
 for(let i=0;i<6;i++){const q=await S[C[i][0]](k),c=i%3,r=Math.floor(i/3),x=W-G-(c+1)*W0-c*G,y=G*.5+r*(CH+HD+G*.6)+HD;p.T(`${D[i]}. ${C[i][1]}`,x+W0-8,y-72,38,{d:1,c:'#2A2350'});p.T(C[i][2],x+W0-8,y-29,22,{c:'#6A6390'});p.sh('#2B235C40',26,0,10,()=>p.fill(p.rr(x,y,W0,CH,40),'#fff'));X.save();X.clip(p.rr(x,y,W0,CH,40));X.drawImage(q.c,x,y,W0,CH);X.restore()}return p}
if(process.argv[1].endsWith('/lui.mjs')){const k=+process.argv[2]||2,w=(process.argv[3]||'all').split(',');fs.mkdirSync('ui',{recursive:true});for(const n of Object.keys(S))if(w[0]=='all'||w.includes(n))fs.writeFileSync(`ui/l-${n}.png`,(await S[n](k)).c.toBuffer('image/png'));if(w.includes('board'))fs.writeFileSync('ui/l-board.png',(await board(k)).c.toBuffer('image/png'))}
