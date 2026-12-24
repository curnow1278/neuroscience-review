function add(parent,tag,text,cls){const el=document.createElement(tag);if(cls)el.className=cls;el.textContent=text;parent.append(el);return el}
export function review(root,reports,questions,id){
 const before=[...root.querySelectorAll('details[open]')].map(d=>d.dataset.key);root.replaceChildren();
 for(const [suffix,label] of [['','首次考试'],['-second','正式重考'],['-retry','最近自测']]){
  const r=reports.find(x=>x.exam===id+suffix);if(!r)continue;
  if(r.score==null){add(root,'p',label+' · 已交卷，等待批改。出分后自动更新，也可稍后重新打开本卷。');continue}
  const panel=add(root,'details','','review');panel.dataset.key=r.exam;panel.open=before.includes(r.exam)||reports.length===1;
  add(panel,'summary',`${label} · ${r.score} / 100　查看试卷反馈`);
  const summary=add(panel,'div','','breakdown');
  for(const [name,start,end,total] of [['单选',0,20,40],['填空',20,30,20],['问答',30,34,40]]){const group=r.items.slice(start,end);add(summary,'span',`${name} ${group.some(x=>x.points==null)?'—':group.reduce((sum,x)=>sum+x.points,0)} / ${total}`)}
  const missed=r.items.filter(x=>x.points!==x.max);const unanswered=r.items.filter(x=>!x.answer?.trim());
  add(panel,'p',`未得满分 ${missed.length} 题，其中未答 ${unanswered.length} 题。点题目可展开解析。`);
  const filter=add(panel,'button','只看失分题');filter.type='button';filter.disabled=!missed.length;
  const list=add(panel,'div','');filter.onclick=()=>{const on=list.classList.toggle('misses');filter.textContent=on?'显示全部题':'只看失分题';filter.setAttribute('aria-pressed',String(on))};
  r.items.forEach((item,i)=>{
   const full=item.points===item.max;const box=add(list,'details','',full?'full':'lost');box.dataset.key=r.exam+'-'+i;box.open=before.includes(box.dataset.key);
   const title=add(box,'summary',`${i+1}. ${questions[i].q} `);add(title,'span',`${item.points??'—'}/${item.max} 分`);
   add(box,'p','你的答案：'+(item.answer?.trim()||'未作答'));
   if(i<30)add(box,'p','参考答案：'+item.reference,'reference');else{add(box,'strong','参考得分点');const ul=add(box,'ul','');for(const point of item.reference.split('；'))add(ul,'li',point)}
   if(item.why)add(box,'p','解析：'+item.why);
   if(item.comment)add(box,'p','批改意见：'+item.comment,'comment');
  });
  add(panel,'small','填空和问答由模型辅助评分，可能出现误判，请结合得分点核对。');
 }
}
