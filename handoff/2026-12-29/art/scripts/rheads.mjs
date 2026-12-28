// the lesson page in the seven subjects: the same places, another colour and a strip of its own world
import {R} from './rui.mjs';import {loadImage} from '@napi-rs/canvas';import fs from 'fs';
const PAL=[['Switching','منع الحلقات: STP','Root Bridge','#26225E','#443FB0','#F5F3FC','switching'],['Databases','المفاتيح والعلاقات','المفتاح الأساسي','#7A3420','#95482B','#FDF7F1','databases'],['Visual Basic','الأحداث Events','لما تدوس الزرار','#97145A','#A81A66','#FFF5FA','vb'],['Processors','دورة التعليمة','التعليمة بتروح فين','#0F513F','#1B6B52','#F1FAF5','processors'],['Windows','الملفات والمجلدات','الملف راح فين','#1F429F','#2B55C0','#F2F6FF','windows'],['Reports','كتابة التقرير الفني','التقرير بيبدأ بإيه','#6B4700','#7E5400','#FFFBF0','reports'],['Computer Services','أعطال التشغيل','الجهاز بيصفّر ليه','#26405F','#34547A','#F4F7FA','services']];
const k=1.7,G=26,CW=390,CH=250,W=CW*2+G*3,H=(CH+G)*4+G,p=new R(W,H,k,'n_page'),X=p.x,t=p.t;p.fill(p.rr(0,0,W,H,0),'#E9E5F4');
for(let i=0;i<8;i++){const c=i%2,r=Math.floor(i/2),x=W-G-CW-c*(CW+G),y=G+r*(CH+G);if(i==7){p.T('نفس الصفحة في السبع مواد',x+CW-10,y+70,25,{d:1});p.T('بيتغيّر اللون وشريط من عالم المادة بس.',x+CW-10,y+112,17,{c:t.mute});p.T('الأماكن والخطوات والزرار والخط ثابتين.',x+CW-10,y+142,17,{c:t.mute});break}
 const [en,les,part,bd,ac,pa,f]=PAL[i];p.sh('#2B235C30',18,0,7,()=>p.fill(p.rr(x,y,CW,CH,28),pa));X.save();X.clip(p.rr(x,y,CW,CH,28));p.fill(p.rr(x,y,CW,CH,0),pa);X.save();X.clip(p.rr(x,y-30,CW,136,26));p.fill(p.rr(x,y,CW,106,0),bd);
 if(i){const im=await loadImage(`out/w-${f}.png`),s=.80;X.drawImage(im,x-72,y-94*s+8,390*s,844*s)}else{p.fill(p.rr(x,y,CW,106,0),bd);X.save();X.translate(x,y);p.sky(106,26);X.restore();X.drawImage(await loadImage('out/r-band.png'),x,y-10,390,116)}
 p.fill(p.rr(x,y,CW,106,0),p.lg(x+(i?95:170),0,x+(i?215:300),0,[[0,bd+'00'],[.75,bd+'EE'],[1,bd]]));X.restore();
 p.T(en,x+CW-22,y+32,20,{d:1,c:'#FFFFFF'});p.T(les,x+CW-22,y+60,16,{c:'#FFFFFFE6'});
 ['جرّب','افهم','جاوب'].forEach((s,j)=>{const w=110,xx=x+CW-20-(j+1)*w-j*10;p.fill(p.rr(xx,y+120,w,6,3),j?'#00000018':'#FFC62B');p.T(s,xx+w,y+141,14.5,{d:!j,c:j?t.mute:t.ink})});
 p.T(part,x+CW-20,y+180,24,{d:1});p.btn('جاوب',x+20,y+186,112,46);p.T('جرّب الأول',x+CW-20,y+214,16,{d:1,c:ac});X.restore()}
fs.writeFileSync('ui/r-heads.jpg',p.c.toBuffer('image/jpeg',90));
