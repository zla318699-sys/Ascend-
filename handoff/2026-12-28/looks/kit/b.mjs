import {F,meas} from './kit.mjs';import {LES,TABS} from './a.mjs';import fs from 'fs';
const IM=n=>fs.existsSync(`/root/work/out/f/${n}.png`)?`/root/work/out/f/${n}.png`:`/root/work/out/${n}.png`;
const RAIL=[['اليوم','sun'],['ذاكر','book'],['المراجعة','back'],['المكتبة','lib'],['الخطة','cal'],['الامتحانات','exam'],['مستواك','bars'],['المزيد','more']];
const rail=(f,on,H=852)=>{const x=1312,w=104;f.glass(x,24,w,H,{rad:26});f.mark(x+36,46,32);RAIL.forEach(([s,k],i)=>{const y=108+i*82;if(i==on)f.rect(x+10,y,w-20,72,{c:'primary',rad:16});f.I(k,x+40,y+11,24,i==on?'on-primary':'text',1.6);f.T(s,{s:15,wt:i==on?700:500,c:i==on?'on-primary':'text',cx:x+52,y:y+39})});f.I('bell',x+40,H-74,24);f.I('search',x+40,H-22,24)};
const lead=(f,x1,y1,x2,y2)=>{f.path(`M${x1} ${y1}L${x2} ${y2}`,{st:'text',sw:1});f.rect(x1-3,y1-3,6,6,{c:'text',rad:3})};
const JN=[['٥:٣٠','مراجعة ١٣ بطاقة','١٠ دقايق',0,10],['٥:٤٠','درس: منع الحلقات: STP','١٥ دقيقة',10,25],['٥:٥٥','تدريب: Databases','١٥ دقيقة',25,40],['٦:٢٠','درس: المعالج بينفّذ التعليمة إزاي؟','١٥ دقيقة',50,65]];
const subj=[['Switching',36,'٣٦٪'],['Databases',21,'٢١٪'],['Processors',0],['شبكات ٢',0],['Computer Services',0]];
const dia=(f,x,y,z,c)=>f.path(`M${x} ${y-z}L${x+z} ${y}L${x} ${y+z}L${x-z} ${y}Z`,{c});
export function B1(){const f=new F('B1-today-desktop',1440,1060);f.img(IM('today'),0,0,1440,1060);rail(f,0,1012);
 f.T('صباح الخير يا زين',{s:20,r:1256,y:52});f.T('منع الحلقات: STP',{f:'d',s:80,lh:1.2,r:1256,y:84});f.T('وقفت عند الجزء ٣ من ٤ في Switching، ومكانك محفوظ.',{s:19,r:1256,y:194});const b=f.B('كمّل الدرس',1256,250,{h:62,pad:42,s:20});f.T('حوالي ١٥ دقيقة',{s:17,r:b.x-22,y:267});
 f.T('امتحان Switching بعد ٧ أيام',{s:18,wt:600,x:56,y:54});f.T('أقرب حاجة للنسيان: الهَب، شفته أمس',{s:17,x:56,y:86});f.T('هدف الأسبوع ٦ ساعات، لسه ما بدأتش',{s:17,x:56,y:116});
 // where the learner stopped, said on the object
 lead(f,525,402,525,330);f.T('SW1',{f:'l',wt:700,s:20,cx:525,y:270});f.T('الجذر',{s:17,wt:600,cx:525,y:298});
 // the day as a ruler
 const X0=1256,k=1200/65,y=806;f.glass(40,y,1248,230,{rad:26,op:.84});
 f.T('عندك ٢:٢٥ ساعة فاضية',{s:17,wt:600,r:X0,y:y+18});f.T('الخطة كلها',{s:16,wt:500,c:'primary-text',x:72,y:y+18});
 const W=1184,m=W/65;for(let i=0;i<=65;i+=1){const x=X0-i*m,L=i%5==0;f.rect(x-.5,y+62,1,L?14:7,{c:L?'text':'field-border',op:L?.8:.6})}
 JN.forEach(([h,s,c,a,e],i)=>{const r=X0-a*m,w=(e-a)*m;f.rect(r-w+3,y+82,w-6,8,{c:i==0?'accent':i==1?'primary':'plant-leaf',rad:4});f.T(h,{f:'d',s:21,r:r-2,y:y+96,lh:1.4});const z=meas(s,'u',600,16)[0]>w-10?15:16;f.T(s,{s:z,wt:600,r:r-2,y:y+124})});
 f.rect(72,y+164,W,1,{c:'border-strong'});subj.forEach(([s,p,l],i)=>{const r=X0-i*240,w=208;const t=f.T(s,{s:16,wt:600,r,y:y+174});if(p)f.T(l,{s:15,c:'text-muted',x:r-w,y:y+175});f.rect(r-w,y+206,w,3,{c:'border-strong',rad:1.5});if(p)f.rect(r-w*p/100,y+205,w*p/100,5,{c:'primary',rad:2.5})});return f}
export function B2(){const f=new F('B2-lesson-desktop',1440,900);f.img(IM('studio'),0,0,1440,900);
 f.T('شجرة الامتداد',{f:'d',s:30,x:48,y:30,lh:1.4});let x=250;for(const [s,k] of[['كبّر','full'],['ملاحظة','note'],['اسأل','ask']]){f.I(k,x,40,21);const t=f.T(s,{s:16,wt:500,x:x+29,y:37});x+=t.width+62}
 // labels on thin lines
 lead(f,510,200,510,128);f.T('SW1',{f:'l',wt:700,s:24,r:500,y:98});f.T('32768:0A',{f:'m',s:17,r:500,y:128});f.tag('الجذر',566,132,'accent','on-accent',{sh:null});
 lead(f,840,392,840,318);f.T('SW2',{f:'l',wt:700,s:24,r:828,y:288});f.T('32768:0B',{f:'m',s:17,r:828,y:318});
 lead(f,150,392,150,318);f.T('SW3',{f:'l',wt:700,s:24,x:162,y:288});f.T('32768:0C',{f:'m',s:17,x:162,y:318});
 f.T('Root Port',{s:15,wt:700,cx:829,y:500});f.T('Root Port',{s:15,wt:700,cx:284,y:498});
 f.rect(81,545,34,34,{c:'error',rad:17,sh:[[4,10,-2,.4]]});f.I('x',88,552,20,'on-error',3);f.T('متوقف',{s:18,wt:700,c:'text',x:126,y:547});

 // the priority of the chosen switch
 // the dock
 f.glass(40,692,944,176,{rad:28,op:.86});f.T('وصلة SW2-SW3 زيادة، فالمنفذ عند SW3 وقف. كده مفيش حلقة، والوصلة احتياطي.',{s:18,wt:500,r:948,y:712});f.T('المس كابل عشان تقطعه',{s:16,c:'text-muted',x:76,y:713});
 f.rect(76,756,872,1,{c:'border-strong'});f.rect(76,782,58,58,{c:'primary',rad:29});f.I('play',93,799,24,'on-primary',2);f.I('back',154,799,24);
 const st=[['الجذر',0],['Root Port',1],['المنفذ المتوقف',2]],sx=[480,370,238];f.rect(238,793,242,3,{c:'primary',rad:1.5});st.forEach(([s,i])=>{if(i==2){f.rect(sx[i]-11,783,22,22,{c:'accent',rad:11});f.rect(sx[i]-5,789,10,10,{c:'surface',rad:5})}else f.rect(sx[i]-7,787,14,14,{c:'primary',rad:7});f.T(s,{s:15,wt:i==2?700:500,cx:sx[i],y:812})});
 f.T('أولوية SW3',{s:17,wt:600,r:948,y:796});f.rect(646,784,196,54,{c:'field',st:'field-border',rad:27});f.I('minus',664,800,22,'text',2);f.I('plus',802,800,22,'text',2);f.T('32768',{f:'l',wt:700,s:21,cx:744,y:794});
 // the panel
 f.glass(1016,24,400,852,{rad:30,op:.88});f.I('x',1364,46,26);for(let i=0;i<4;i++)f.rect(1290-i*50,57,44,4,{c:i<2?'primary':i==2?'accent':'border-strong',rad:2});f.T('٣ من ٤',{s:15,c:'text-muted',x:1048,y:47});
 f.T('Root Bridge',{f:'d',s:48,lh:1.2,r:1384,y:104});let y=184;LES.forEach((s,i)=>{const t=f.T(s,{f:'r',s:20,lh:1.75,w:336,r:1384,y});y+=t.height+12});
 f.rect(1048,y+8,336,1,{c:'border-strong'});f.T('مثال',{s:17,wt:600,r:1384,y:y+24});f.I('down',1048,y+27,22);y+=70;f.rect(1048,y,336,1,{c:'border-strong'});const q=f.T('في STP الأقل هو اللي بيحكم.',{f:'d',s:27,c:'accent-text',w:336,r:1384,y:y+22,lh:1.5});
 f.T('شرح تمهيدي كتبه فريق ASCEND، مش من ملفاتك.',{s:15,c:'text-muted',r:1384,y:724,lh:1.5});f.B('فهمت، اسألني',1384,760,{w:336,h:60,s:19});f.T('اشرحها بطريقة تانية',{s:16,wt:500,c:'primary-text',cx:1216,y:832});return f}
export function B3(){const f=new F('B3-review-desktop',1440,900);f.img(IM('dial'),0,0,1440,900);rail(f,2);
 f.T('مراجعة النهارده',{f:'d',s:28,x:48,y:34,lh:1.4});f.T('حوالي ١٠ دقايق',{s:16,x:48,y:74});f.T('١ من ١٣',{f:'d',s:24,r:1260,y:44,lh:1.4});
 const cx=680;f.T('اشرح «الهَب» بكلامك',{f:'d',s:84,lh:1.25,cx,y:402});f.T('Switching، أول مراجعة ليها',{s:17,cx,y:522,wt:500});
 f.glass(260,584,840,92,{rad:46,op:.9});f.T('اكتب اللي فاكره',{f:'r',s:23,c:'text-muted',r:1052,y:612});f.rect(1062,611,2,38,{c:'primary'});
 f.B('قلتها في سري، ورّيني',cx+192,720,{h:62,pad:40,s:19});f.B('مش فاكر',cx-57,720,{h:62,pad:34,s:19,c:'surface-raised',tc:'primary-text',sh:[[1,2,0,.1],[12,22,-12,.28]]});return f}
const bar=(f,on)=>{const y=f.h-92;f.glass(14,y,362,78,{rad:26,op:.9});TABS.forEach(([s,k],i)=>{const cx=376-36-i*72.4;if(i==on)f.rect(cx-33,y+7,66,64,{c:'primary',rad:18});f.I(k,cx-12,y+12,24,i==on?'on-primary':'text',1.7);f.T(s,{s:15,wt:i==on?700:500,c:i==on?'on-primary':'text',cx,y:y+39})})};
export function B1p(){const f=new F('B1-today-phone',390,1596);f.img(IM('todaym'),0,0,390,760);f.mark(338,50,30);f.I('bell',24,53,24);f.I('search',66,53,24);
 f.T('صباح الخير يا زين',{s:17,r:366,y:98});f.T('منع الحلقات: STP',{f:'d',s:45,lh:1.2,r:366,y:124});f.T('وقفت عند الجزء ٣ من ٤ في Switching، ومكانك محفوظ.',{s:17,w:270,r:366,y:186,lh:1.65});
 f.rect(0,690,390,880,{c:'bg'});f.rect(0,620,390,70,{g:[[0,'bg',0],[1,'bg',1]],dir:'v'});f.B('كمّل الدرس',366,612,{w:342,h:60,s:19});
 // the day as an upright ruler
 const y0=770,m=6.1;f.T('عندك ٢:٢٥ ساعة فاضية',{s:18,wt:600,r:366,y:702});f.T('الخطة كلها',{s:16,wt:500,c:'primary-text',x:24,y:703});
 for(let i=0;i<=65;i++){const L=i%5==0;f.rect(366-(L?14:7),y0+i*m,L?14:7,1,{c:L?'text':'field-border',op:L?.8:.6})}
 JN.forEach(([h,s,c,a,e],i)=>{const y=y0+a*m,H=(e-a)*m;f.rect(336,y+3,8,H-6,{c:i==0?'accent':i==1?'primary':'plant-leaf',rad:4});f.T(h,{f:'d',s:22,r:322,y:y-4,lh:1.4});f.T(s,{s:16,wt:600,r:258,y:y});f.T(c,{s:15,c:'text-muted',r:258,y:y+26,lh:1.5})});
 f.rect(24,1186,342,1,{c:'border-strong'});f.T('امتحان Switching بعد ٧ أيام',{s:17,wt:600,r:366,y:1196});f.T('أقرب حاجة للنسيان: الهَب',{s:16,c:'text-muted',r:366,y:1222});f.T('هدف الأسبوع ٦ ساعات، لسه ما بدأتش',{s:16,c:'text-muted',r:366,y:1248});f.rect(24,1288,342,1,{c:'border-strong'});subj.forEach(([s,p,l],i)=>{const yy=1304+Math.floor(i/2)*58,r=366-(i%2)*178,w=164;f.T(s,{s:16,wt:600,r,y:yy});if(p)f.T(l,{s:15,c:'text-muted',x:r-w,y:yy+1});f.rect(r-w,yy+34,w,3,{c:'border-strong',rad:1.5});if(p)f.rect(r-w*p/100,yy+33,w*p/100,5,{c:'primary',rad:2.5})});bar(f,0);return f}
export function B2p(){const f=new F('B2-lesson-phone',390,844);f.img(IM('studiom'),0,0,390,844);f.I('x',342,46,26);for(let i=0;i<4;i++)f.rect(272-i*50,57,44,4,{c:i<2?'primary':i==2?'accent':'border-strong',rad:2});f.T('٣ من ٤',{s:15,x:24,y:47});
 f.T('SW1',{f:'l',wt:700,s:19,x:276,y:98});f.T('32768:0A',{f:'m',s:15,x:276,y:122});f.tag('الجذر',94,122,'accent','on-accent',{s:15,p:22,sh:null});
 f.T('SW2',{f:'l',wt:700,s:18,c:'on-feature',cx:297,y:250});f.T('SW3',{f:'l',wt:700,s:18,c:'on-feature',cx:94,y:250});
 f.rect(57,322,24,24,{c:'error',rad:12});f.I('x',62,327,14,'on-error',3.4);f.T('متوقف',{s:15,wt:700,c:'text',r:52,y:322});
 f.glass(0,436,390,440,{rad:28,op:.90});f.rect(171,447,48,4,{c:'field-border',rad:2});f.T('Root Bridge',{f:'d',s:32,lh:1.2,r:366,y:464});f.T('المس كابل عشان تقطعه',{s:15,c:'text-muted',x:24,y:472});
 const t=f.T(LES[0],{f:'r',s:19,lh:1.7,w:342,r:366,y:510});f.T('وصلة SW2-SW3 زيادة، فالمنفذ عند SW3 وقف.',{s:16,wt:500,c:'text',r:366,y:580});
 f.rect(24,618,342,1,{c:'border-strong'});f.T('أولوية SW3',{s:17,wt:600,r:366,y:638});f.rect(24,628,196,48,{c:'field',st:'field-border',rad:24});f.I('minus',40,641,22,'text',2);f.I('plus',182,641,22,'text',2);f.T('32768',{f:'l',wt:700,s:20,cx:122,y:636});
 const sx=[344,250,152];f.rect(152,707,192,3,{c:'primary'});['الجذر','Root Port','المتوقف'].forEach((s,i)=>{if(i==2){f.rect(sx[i]-10,698,20,20,{c:'accent',rad:10});f.rect(sx[i]-4.5,703.5,9,9,{c:'surface',rad:4.5})}else f.rect(sx[i]-6,702,12,12,{c:'primary',rad:6});f.T(s,{s:15,wt:i==2?700:500,cx:sx[i],y:720,lh:1.5})});f.rect(24,692,48,48,{c:'primary',rad:24});f.I('play',37,705,22,'on-primary',2);
 f.B('فهمت، اسألني',366,764,{w:342,h:58,s:19});return f}
export function B3p(){const f=new F('B3-review-phone',390,844);f.img(IM('dialm'),0,0,390,844);f.I('x',342,46,26);f.T('حوالي ١٠ دقايق',{s:15,x:24,y:47});f.T('١ من ١٣',{f:'d',s:23,cx:195,y:44,lh:1.4});
 f.T('اشرح «الهَب» بكلامك',{f:'d',s:46,lh:1.3,w:300,cx:195,a:'C',y:302});f.T('Switching، أول مراجعة ليها',{s:16,cx:195,y:432});f.glass(24,486,342,120,{rad:26,op:.92});f.T('اكتب اللي فاكره',{f:'r',s:20,c:'text-muted',r:338,y:500});f.rect(345,503,2,30,{c:'primary'});
 f.B('قلتها في سري، ورّيني',366,660,{w:342,h:60,s:19});f.B('مش فاكر',366,734,{w:342,h:56,s:18,c:'surface-raised',tc:'primary-text',sh:[[1,2,0,.1],[10,20,-12,.28]]});return f}
