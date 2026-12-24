from pathlib import Path
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import re
from docx.enum.text import WD_ALIGN_PARAGRAPH
import json,subprocess
focus=json.loads(Path('content/focus.json').read_text(encoding='utf8'))
book=Document();sec=book.sections[0];sec.page_width=Cm(21);sec.page_height=Cm(29.7);sec.left_margin=sec.right_margin=Cm(2.2)
for key,size,color in [('Normal',11,'29203D'),('Heading 1',21,'432269'),('Heading 2',15,'633E96'),('Caption',9,'624D75')]:
 st=book.styles[key];st.font.name='Calibri';st._element.rPr.rFonts.set(qn('w:eastAsia'),'微软雅黑');st.font.size=Pt(size);st.font.color.rgb=RGBColor.from_string(color);st.paragraph_format.line_spacing=1.35
sec.header.paragraphs[0].text='神经科学导论   /   期末复习讲义                                          开卷查阅版'
sec.footer.paragraphs[0].text='课程资料整理  ·  2026 秋季学期    /    https://curnow1278.github.io/neuroscience-review/'
chapters=json.loads(Path('content/chapters.json').read_text(encoding='utf8'))
phys=json.loads(subprocess.check_output(['node','-e',"const s=require('fs').readFileSync('content/template.html','utf8');eval(s.slice(s.indexOf('const lessons='),s.indexOf('const $='))+'; console.log(JSON.stringify(lessons))')"]))
chapters['physiology']={'title':'大脑生理功能的基础','source':'金晨 · 导论三、四','sections':[[l['title'],l['ref'],l['body'],l['trap']] for l in phys]}
for n,key in enumerate(['structure','physiology','bci','disease'],1):
 if n>1:book.add_page_break()
 ch=chapters[key];book.add_heading(f"{n:02}   {ch['title']}",1);book.add_paragraph(ch['source'],'Caption')
 for i,(title,ref,body,*rest) in enumerate(ch['sections']):
  book.add_heading(f'{n}.{i+1}  '+(title.split('．')[-1] if key=='bci' else title),2);
  phrases=focus[key][i]
  for paragraph in body.split('\n\n'):
   para=book.add_paragraph()
   for part in re.split('('+'|'.join(map(re.escape,phrases))+')',paragraph):
    run=para.add_run(part)
    if part in phrases:
     run.bold=True;run.font.color.rgb=RGBColor.from_string('942640');shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'DCEEFE');run._r.get_or_add_rPr().append(shade)
  p=book.add_paragraph();r=p.add_run('辨析   '+rest[-1]);r.bold=True;r.font.color.rgb=RGBColor.from_string('982D48');book.add_paragraph('出处：'+ref,'Caption')
  if key=='bci' and i==1:
   t=book.add_table(rows=0,cols=3);t.style='Light Shading Accent 1'
   for row in ['频段|频率（赫兹）|状态与用途','δ|0.5–4|深睡、麻醉深度','θ|4–8|困倦、记忆编码','α|8–13|枕区闭眼放松','β|13–30|运动准备、运动想象','γ|>30|信息整合、40 赫兹研究']:
    for cell,v in zip(t.add_row().cells,row.split('|')):cell.text=v
  if key=='physiology':
   page=[63,76,71,104,95][i];book.add_picture(f'assets/textbook-{page}.jpg',width=Cm(11));book.paragraphs[-1].alignment=WD_ALIGN_PARAGRAPH.CENTER;book.add_paragraph(f'《神经生物学原理》电子版第 {page} 页 · 局部图','Caption')
book.save('neuroscience-review.docx')
