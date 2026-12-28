// the balance: the world stays on the path, the lesson is a calm page in the colour of its subject
import {TH,DIR} from './ui.mjs';import {L} from './lui.mjs';import {loadImage,Path2D} from '@napi-rs/canvas';import fs from 'fs';
const GO='#FFC62B',GD='#DE9100',GI='#3B2300',H7=['baloo-bhaijaan-2',700,.34],V5=['vazir',500,.36],img=n=>loadImage(`${DIR}/${n}.png`);
Object.assign(TH,{n_path:{d:H7,b:V5,ink:'#FBF8FF',mute:'#CFC9F0',panel:'#2B2866',lip:'#1B1848',tagB:'#25215F',tagT:'#FBF7FF',go:GO,goD:GD,goT:GI,dark:1},
 n_page:{d:H7,b:V5,ink:'#292250',mute:'#5D5688',acc:'#443FB0',soft:'#EAE7FA',line:'#DDD8F1',panel:'#FFFFFF',lip:'#DDD8F1',tagB:'#FFFFFF',tagT:'#292250',go:GO,goD:GD,goT:GI}});
const ROWS=[[84,382],[106,464],[80,550],[108,638],[82,715]];
export class C extends L{
 // quieter: flat, a thin edge, no shine
 btn(s,x,y,w,h,o={}){const t=this.t,off=o.off,g=o.ghost;if(g){this.stroke(this.rr(x+.8,y+.8,w-1.6,h-1.6,14),t.dark?'#9C95DA':'#B8B1E2',1.6)}else{this.fill(this.rr(x,y+3,w,h,15),off?(t.dark?'#3A3672':'#D3CEE6'):GD);this.fill(this.rr(x,y,w,h,15),off?(t.dark?'#4A4588':'#E4E0F2'):GO)}this.T(s,x+w/2,y+h/2+1,o.z||19,{d:1,a:'c',c:g?t.ink:off?(t.dark?'#CDC7F4':'#645E86'):GI})}
 card(x,y,w,h,r=20,c){const t=this.t;if(t.dark){this.fill(this.rr(x,y,w,h,r),c||t.panel+'F0');this.stroke(this.rr(x+.6,y+.6,w-1.2,h-1.2,r),'#8E87D64D',1.2)}else{this.sh('#3A2F7A1C',12,0,4,()=>this.fill(this.rr(x,y,w,h,r),c||'#FFFFFF'));this.fill(this.rr(x,y,w,h,r),c||'#FFFFFF')}}
 pic(im,x,y,w,h,r=20){const X=this.x;this.sh('#3A2F7A1C',12,0,4,()=>this.fill(this.rr(x,y,w,h,r),'#F4F2FC'));X.save();X.clip(this.rr(x,y,w,h,r));X.imageSmoothingQuality='high';X.drawImage(im,x,y,w,h);X.restore();this.stroke(this.rr(x+.5,y+.5,w-1,h-1,r),'#DDD8F1',1)}
 wrap(s,x,y,z,w,lh,o={}){let l='',n=0;for(const k of s.split(' ')){const q=l?l+' '+k:k;if(this.W(q,z,o)>w){this.T(l,x,y+n*lh,z,o);n++;l=k}else l=q}this.T(l,x,y+n*lh,z,o);return y+(n+1)*lh}
 snd(x,y,c){const X=this.x;X.save();X.translate(x-11,y-11);X.scale(22/24,22/24);const q=new Path2D('M4 9.5v5h3.500l4.500 4V5.500l-4.500 4z');this.x.fillStyle=c;X.fill(q);X.strokeStyle=c;X.lineWidth=2;X.lineCap='round';X.stroke(new Path2D('M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11'));X.restore()}
 // the head of a lesson: where I am, in the colour of the subject, with one small lamp from its world
 async head(n){const X=this.x,t=this.t;this.fill(this.rr(0,0,390,844,0),'#F5F3FC');const g=this.lg(0,0,0,104,[[0,'#26225E'],[1,'#343081']]);this.fill(this.rr(-30,-40,450,146,30),g);const k=this.t;const ink=t.ink;t.ink='#FBF8FF';this.status();t.ink=ink;
  this.stroke(new Path2D('M347 50l12 12M359 50l-12 12'),'#DCD6FA',3);this.T('منع الحلقات: STP',330,49,17,{d:1,c:'#FBF8FF'});this.T('الجزء ٣ من ٤',330,69,13.5,{c:'#CFC9F0'});
  ['جرّب','افهم','جاوب'].forEach((s,j)=>{const w=110,x=370-(j+1)*w-j*10,on=j<n,cur=j==n;this.fill(this.rr(x,86,w,5,2.5),on||cur?GO:'#FFFFFF33')});
  X.drawImage(await img('b-mush'),24,37,49,45)}
 step(s){this.T(s,370,127,14.5,{c:this.t.acc,d:1})}
 lab(x,y,n,v,o={}){this.T(n,x,y-10,o.z||15,{d:1,a:'c',c:'#FFFFFF'});this.T(v,x,y+9,(o.z||15)+2,{a:'c',c:'#FFFFFF',w:700})}
}
const Y=v=>v; const T3=[[181,64],[82,176],[280,176]],N3=[['SW1','32768'],['SW2','20480'],['SW3','28672']];
const lids=(p,y0,h=238)=>T3.forEach(([x,y],i)=>p.lab(14+x,y0+y-14,...N3[i]));
async function example(p,y,hot){p.T('مثال: في الشبكة دي، SW-B هو الجذر',370,y,15.5,{c:p.t.mute});p.pic(await img('b-ex'),14,y+15,362,104);if(hot)p.stroke(p.rr(15,y+16,360,102,19),p.t.acc,2.6);p.lab(110,y+15+54-12,'SW-A','32768',{z:13.5});p.lab(276,y+15+54-12,'SW-B','24576',{z:13.5});p.tag('الجذر',193,y+15+26,{z:14,d:1,h:25,b:GO,c:GI})}
export const S={
 async path(k,lit){const p=new C(390,844,k,'n_path'),t=p.t,X=p.x;p.bg(await img(lit?'b-lit':'b-path'));p.fill(p.rr(0,0,390,844,0),p.lg(150,0,390,0,[[0,'#1D1A4C00'],[.35,'#1D1A4C66'],[1,'#1D1A4C99']]));p.fill(p.rr(0,0,390,330,0),p.lg(0,0,0,330,[[0,'#1D1A4CCC'],[.8,'#1D1A4C80'],[1,'#1D1A4C00']]));p.status();if(lit)p.halo(80,530,105,'#FFC85A',.42);
  p.T('Switching',370,57,17,{d:1});p.ic('down',370-p.W('Switching',17,{d:1})-14,58,15,t.mute,{sw:2.6});
  {p.m='night';p.beads(80,50,8,lit?4:3,{wave:.25,g:lit?13:15});p.m='n_path';p.T(lit?'٤ أيام':'٣ أيام',62,68,13,{a:'c'});p.snd(122,57,t.mute)}
  p.T('منع الحلقات: STP',370,98,29,{d:1});p.T(lit?'الدرس ٣ من ٣. خلّصت ٣ أجزاء من ٤':'الدرس ٣ من ٣. خلّصت جزئين من ٤',370,126,15,{c:t.mute});
  p.fill(p.rr(20,143,350,6,3),'#FFFFFF2B');{const w=350*(lit?.75:.5);p.fill(p.rr(370-w,143,w,6,3),GO)}
  p.card(14,164,362,lit?86:142);
  if(lit){p.T('خلّصت Root Bridge',356,194,21,{d:1});p.T('أول مراجعة ليه بكرة',356,221,15,{c:t.mute});p.btn('كمّل',30,184,92,44)}
  else{p.T('اللي عليه الدور',356,184,13.5,{c:t.mute});p.T('Root Bridge',356,207,21,{d:1});p.T('حوالي ٤ دقايق',356,230,14.5,{c:t.mute});p.btn('ابدأ',30,184,92,44);p.fill(p.rr(30,250,330,1,.5),'#8E87D64D');p.sign('dim',345,279,10.5);p.T('راجع شجرة الامتداد',325,279,16.5,{d:1});p.T('٣ بطاقات',30,279,14.5,{a:'l',c:t.mute})}
  const R=[['عاصفة البث','فهمته. مراجعته بعد ٤ أيام','lit'],['شجرة الامتداد','نوره بيخفت. راجعه النهارده','dim'],['Root Bridge',lit?'فهمته. مراجعته بكرة':'إنت هنا',lit?'lit':'here'],['أدوار المنافذ',lit?'اللي عليه الدور':'لسه','no'],['الامتحان','بعد ٧ أيام','ex']];
  R.forEach(([a,b,s],i)=>{const y=ROWS[i][1]-8;const cur=s=='here'||(lit&&i==3);p.T(a,340,y-9,cur?22:19,{d:1,c:s=='no'&&!cur?'#D6D1F2':t.ink});if(s=='here')p.T(b,340,y+15,15,{c:'#FFDB6E'});else p.T(b,340,y+14,14.5,{c:cur?'#FFDB6E':t.mute});
   if(s=='here'||cur){X.beginPath();X.arc(358,y-9,6.5,0,7);X.fillStyle=GO;X.fill()}else if(s=='ex'){X.beginPath();X.arc(358,y-9,6.5,0,7);X.fillStyle='#FFF1C2';X.fill()}else p.sign(s,358,y-9,8.5)});
  p.fill(p.rr(-10,765,410,100,24),t.lip);p.fill(p.rr(-10,767,410,100,24),t.panel);
  [['road','الطريق'],['lamp','المراجعة'],['books','موادي'],['podium','المنافسة'],['me','أنا']].forEach(([n,s],j)=>{const x=351-j*78,on=j==0;if(on)p.fill(p.rr(x-24,775,48,33,13),GO);p.ic(n,x,791.5,22,on?GI:t.mute,{sw:2.5});if(j==1&&!lit){X.beginPath();X.arc(x-13,782,8,0,7);X.fillStyle='#FF8FC8';X.fill();p.T('٣',x-13,782,11.5,{a:'c',c:'#2B1D52'})}p.T(s,x,825,13,{a:'c',c:on?t.ink:t.mute})});return p},
 async lit(k){return S.path(k,1)},
 async try(k,st='try'){const p=new C(390,844,k,'n_page'),t=p.t;await p.head(0);p.step('جرّب الأول');p.T('مين هيبقى الجذر في الشبكة التانية؟',370,156,23,{d:1});await example(p,192,st=='miss');p.T(st=='miss'?'دورك تاني':'دورك',370,336,15.5,{c:t.mute});p.pic(await img('b-'+st),14,351,362,238);lids(p,351);
  if(st=='miss'){const y=626;p.card(14,y-14,362,116,20,'#FFF0E0');p.fill(p.rr(328,y+4,30,30,15),'#FFD9AE');p.ic('again',343,y+19,19,'#5A2F0C',{sw:3});p.T('مش SW1، ولا يهمك',318,y+19,20,{d:1,c:'#5E2C0E'});p.wrap('بص على المثال: الجذر كان صاحب الرقم الأكبر ولا الأقل؟',356,y+52,16,276,25,{c:'#7A4522'});p.slot(48,y+40,'',46,52);p.btn('جرّب تاني',14,764,362,52)}
  else{p.T(st=='sel'?'اخترت SW1':'المس السويتش اللي تختاره',195,618,16,{a:'c',c:t.mute});p.btn('جاوب',14,764,362,52,{off:st!='sel'})}return p},
 async sel(k){return S.try(k,'sel')},async miss(k){return S.try(k,'miss')},
 async why(k){const p=new C(390,844,k,'n_page'),t=p.t;await p.head(1);p.sign('lit',357,129,10.5);p.T('إجابتك صح، SW2 هو الجذر',338,130,16.5,{d:1,c:'#0A5F4A'});p.T('Root Bridge',370,170,28,{d:1});p.T('السويتش الجذر',20,171,16,{a:'l',c:t.mute});
  p.pic(await img('b-root'),14,196,362,238);lids(p,196);p.tag('الجذر',96,196+128,{z:14.5,d:1,h:26,b:GO,c:GI});
  {const s='الجذر هو صاحب أقل Bridge ID.',z=21,w=p.W(s,z,{d:1});p.fill(p.rr(370-w-6,466,w+12,14,4),'#FFE39A');p.T(s,370,467,z,{d:1})}
  let y=p.wrap('الـBridge ID هو الأولوية، وبعدها عنوان MAC. لو الأولوية اتساوت، صاحب أقل MAC بيكسب.',370,503,17,350,29);
  p.card(14,y+2,362,62,18,t.soft);p.T('جملة تفتكر بيها',354,y+20,13.5,{c:t.acc,d:1});p.T('في STP، الأقل هو اللي بيحكم.',354,y+44,17,{});p.slot(46,y+30,'',44,50);
  p.ic('books',360,y+92,18,t.mute,{sw:2.2});p.T('شرح تمهيدي كتبه فريق ASCEND، مش من ملفاتك',343,y+92,14,{c:t.mute});p.btn('فهمت، اسألني',14,764,362,52);return p}
};
if(process.argv[1].endsWith('/bui.mjs')){const k=+process.argv[2]||2,w=(process.argv[3]||'all').split(',');for(const n of Object.keys(S))if(w[0]=='all'||w.includes(n))fs.writeFileSync(`ui/b-${n}.png`,(await S[n](k)).c.toBuffer('image/png'))}
