import {readFileSync as read,writeFileSync as write} from 'node:fs';
const text=f=>read(f,'utf8');const source=text('content/template.html');const chapters=JSON.parse(text('content/chapters.json'));
const terms={'树突':'神经元伸出的分支，像接收消息的天线。','髓鞘':'包住部分轴突的绝缘层，让信号传得更快。','胶质':'帮助神经元生存、维持环境的细胞。','突触可塑性':'两个神经元之间传话的效率可以随着活动改变。','神经元':'能接收、处理、传出信号的神经细胞。','内稳态':'身体让体温等指标保持相对稳定的状态。','光遗传学':'让选定细胞对光敏感，再用光改变它们的活动。','脑机接口':'把脑活动中的信息翻译成机器可以使用的指令。','解码':'从测量到的信号推断使用者想执行什么操作。','EEG':'用头皮上的电极记录许多神经元活动形成的电压变化。','谐波':'频率是原来频率整数倍的成分。','闭环':'把操作结果送回来，帮助调整下一步。','血氧':'血液中氧与血红蛋白结合的情况。','神经退行性疾病':'某些神经细胞逐渐受损、功能慢慢变差的一类疾病。','生物标志物':'能测出来、帮助我们判断身体状况的生物指标。','多巴胺':'一种细胞间传递消息的化学物质，参与运动调节等过程。','磷酸化':'给蛋白质等分子接上磷酸基团，可改变其工作方式。','示踪剂':'用来追踪某个过程或物质分布的可检测标记。'};
const hints={rest:['比较膜内外浓度差。','留意实际膜能通过几种离子。'],ap:['分清上升相和下降相。','关注去掉外液钠前后的变化。'],axon:['先统一长度和时间单位。','找出两次共有的延迟。'],release:['回想促使囊泡融合的信号。','注意响应为什么是整数份。'],post:['思考局部反应能不能分级。','直接刺激绕开了哪些环节？']};
const rows=name=>text('content/'+name+'.txt').trim().split(/\r?\n/).map(l=>l.split('|'));
const extra=rows('extra'),stems=rows('stems');let cursor=0;
for(const id of ['structure','physiology','bci','disease']){
 const c=chapters[id];let s=source.replace(/<header>.*?<nav/,`<header><a href="index.html" style="color:white">← 复习主页</a><h1>${c?.title||'大脑生理功能的基础'}</h1></header><main><nav`).replace(/<small>范围说明.*?<\/small>/,'').replaceAll('neuro-review-v1',c?'neuro-'+id:'neuro-review-v1');
 if(c){const lessons=c.sections.map(([title,p,body,q,a,b,d,trap],j)=>{const choices=[a,b,d];const k=(j*2+1)%3;choices.unshift(...choices.splice(3-k));const key=id+j;hints[key]=['回想「'+title+'」中各概念的区别，先排除不属于这一类的选项。'];return {id:key,title,body,ref:c.source+' · '+p,trap,qs:[[q,choices,k,trap]]}});
 s=s.slice(0,s.indexOf('const lessons='))+`const lessons=${JSON.stringify(lessons)};\n`+s.slice(s.indexOf('const $='));
 s=s.slice(0,s.indexOf('const groups='))+`const groups=[['${c.title}',0,lessons.length,'${c.source}']];\n`+s.slice(s.indexOf('notes.innerHTML='));s=s.replace(/<div class="handout-intro">.*?<\/div><\/div>/,'').replace('${bookFigure(i)}',id==='structure'?'${i<4?`<figure><img loading="lazy" style="display:block;max-width:100%;max-height:260px;margin:auto" src="assets/course-${[7,10,14,13][i]}.jpg" alt="${l.title}"><figcaption>课程汇总 · 第 ${[7,10,14,13][i]} 页</figcaption></figure>`:""}':id==='bci'?'${i<2?`<figure><a href="raw/BCI${i+1}.jpg"><img style="width:100%" loading="lazy" alt="课堂照片 ${i+1}" src="raw/BCI${i+1}.jpg"></a></figure>`:""}':'');
 }
 const focus=JSON.parse(text('content/focus.json'))[id];
 s=s.replace('<p>${highlight(l.body,figures[i][0])}</p>','${paragraphs(l.body,i)}');
 s=s.slice(0,s.indexOf('function highlight('))+`const focus=${JSON.stringify(focus)};
 function paragraphs(body,i){
  for(const phrase of focus[i]){if(!body.includes(phrase))throw Error('Missing focus: '+phrase);body=body.replace(phrase,'<mark>'+phrase+'</mark>')}
  return body.split('\\n\\n').map(p=>{const split=p.indexOf('｜');return '<p>'+(split<0?p:'<strong>'+p.slice(0,split)+'</strong>　'+p.slice(split+1))+'</p>'}).join('')
 }
 `+s.slice(s.indexOf('function bookFigure('));
 const lessonIds=c?c.sections.map((_,j)=>id+j):['rest','ap','axon','release','post'];
 const additions={};for(const key of lessonIds){additions[key]=Array.from({length:c?1:2},()=>{const [q,a,b,d,h,why]=extra[cursor++],k=cursor%3,opts=[b,d];opts.splice(k,0,a);hints[key].push(h);return [q,opts,k,why]})}
 const limits={structure:[10,16,22,37,40],physiology:[5,13,17,23,30],bci:[4,16,19,24,27,30,36],disease:[10,22,34,42]}[id];
 const clues={structure:['想想接收、传导和细胞之间传信的分工。','比较不同物种的共同原理与功能差异。','以脑和脊髓为参照，判断信息的方向或所属部位。','先分清皮层各叶、间脑、脑干和小脑的职责。','区分观察组织与调控细胞活动。'],physiology:['分别考虑电场、浓度差和膜通透性。','联系动作电位的上升、下降和恢复三个阶段。','把共同延迟和沿轴突传播的时间分开考虑。','回想从钙进入末梢到囊泡回收的顺序。','从受体结合一路推到放电和肌肉收缩。'],bci:['区分记录、控制与反馈。','先判断是信号处理步骤，还是频率与状态的配对。','比较植入位置、风险与长期使用需求。','从同意、隐私、自主权和证据强度考虑。','先想传感器实际测到了什么。','区分内在思考、任务控制、检测显著信息和统计联系。','分别关注刺激时间、周期频率或节律功率。'],disease:['比较起病表现、主要受损系统与疾病谱。','把异常蛋白、受损细胞和病变位置联系起来。','想想每项检查究竟测的是功能、结构还是分子证据。','区分药物作用靶点、症状改善和病程变化。']}[id];
 const bank=text('content/'+(['structure','physiology'].includes(id)?'more':'more2')+'.txt').split('['+id+']')[1].split('[')[0].trim().split(/\r?\n/);
 if(bank.length!==limits.at(-1))throw Error('Invalid question count: '+id);
 let seed=701;const seen=new Set();
 bank.forEach((line,j)=>{
  const [q,answer,b,d,why]=line.split('|');if(!why||new Set([answer,b,d]).size!==3||seen.has(q))throw Error(line);seen.add(q);
  const group=limits.findIndex(end=>j<end),key=lessonIds[group];seed=seed*16807%2147483647;const correct=seed%3,opts=[b,d];opts.splice(correct,0,answer);
  additions[key].push([q,opts,correct,why]);hints[key].push(clues[group]);
 });
 s=s.replace('const $=',`const additions=${JSON.stringify(additions)};for(const lesson of lessons)lesson.qs.push(...additions[lesson.id]);const $=`);
 s=s.replace('const termRE=',`Object.assign(glossary,${JSON.stringify(terms)});const hints=${JSON.stringify(hints)};const termRE=`);s=s.replace('src="${src}"','src="${src.replace(".jpg",".webp")}"').replace('src="raw/BCI${i+1}.jpg"','src="assets/BCI${i+1}.webp" decoding="async"').replace('[7,10,14,13][i]}.jpg','[7,10,14,13][i]}.webp');write(id+'.html',s.replace('</style>','</style><link rel="stylesheet" href="studio.css">'));
}
const dict={AD:'阿尔茨海默病',PD:'帕金森病',ALS:'肌萎缩侧索硬化',LATE:'边缘系统为主型年龄相关性脑病',EEG:'脑电图',MEG:'脑磁图',EMG:'肌电图',fNIRS:'功能性近红外光谱',SSVEP:'稳态视觉诱发电位',P300:'约三百毫秒的正向事件相关电位',PET:'正电子发射断层显像',MRI:'磁共振成像',UPDRS:'统一帕金森病评定量表',MoCA:'蒙特利尔认知评估',SNARE:'可溶性膜融合因子附着蛋白受体',ACh:'乙酰胆碱',APOE:'载脂蛋白E',Tau:'微管相关蛋白', 'TDP-43':'反式激活反应元件结合蛋白43', 'Aβ':'β-淀粉样蛋白',Hz:'赫兹',mV:'毫伏',ms:'毫秒',cm:'厘米','m/s':'米每秒'};
const translate=t=>t.replace(new RegExp(Object.keys(dict).join('|'),'g'),v=>v+'（'+dict[v]+'）');
const [mc,...parts]=text('content/papers.txt').trim().split(/\r?\n---\r?\n/).map(x=>x.split(/\r?\n/).map(l=>l.split('|')));const short=parts.pop();const keys={};
for(const [j,id] of [...'abc'].entries()){
 const questions=mc.map((row,i)=>{const opts=row.slice(0,3);opts.push(['胞体','颞叶','海马','脑桥','脑电记录','Cl⁻','静息状态','影像学检查','髓鞘碱性蛋白','静息膜电位','EMG','肌电控制','听觉网络','δ','去伪迹','LATE','肌动蛋白','脑电图','认知测验','体格检查'][i]);const n=(i*7+2*j+Math.floor(i/4)+1)%4;opts.push(...opts.splice(0,n));return {q:translate(stems[i][j]),opts:opts.map(translate),key:opts.indexOf(row[j])}});for(const [q,...rubric] of [...parts[j],...short.slice(j*4,j*4+4)])questions.push({q:translate(q),rubric});if(questions.length!==34)throw Error('paper length');keys[id]=questions;write('content/'+id+'.json',JSON.stringify(questions.map(({q,opts})=>({q,opts}))));
}write('backend/keys.json',JSON.stringify(keys));
