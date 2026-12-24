const board=(db,exam)=>db.prepare(`SELECT a.nickname, MAX(a.score,COALESCE(b.score,0)) AS score FROM attempts a LEFT JOIN attempts b ON b.device=a.device AND b.exam=a.exam||'-second' WHERE a.exam=? AND a.score IS NOT NULL ORDER BY score DESC,a.submitted_at,a.rowid LIMIT 50`).bind(exam);
import {report} from './review.mjs';
const exams = new Set(['a','b','c']);
const validDevice = x => typeof x === 'string' && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(x);
export default {async fetch(req, env) {
 const origin=req.headers.get('Origin');
 const headers={'Cache-Control':'no-store','Vary':'Origin'};
 if(origin===env.SITE_ORIGIN) Object.assign(headers, {'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, X-Device','Access-Control-Max-Age':'7200'});
 const reply=(body,status=200)=>Response.json(body,{status,headers});
 if(origin && origin!==env.SITE_ORIGIN) return reply({error:'Origin not allowed'},403);
 if(req.method==='OPTIONS') return new Response(null,{status:204,headers});
 const path=new URL(req.url).pathname;
 try {
  const json=async()=>{const reader=req.body?.getReader();if(!reader)throw new Error('invalid body');const decoder=new TextDecoder();let text='',size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>48000){await reader.cancel();throw new Error('invalid body')}text+=decoder.decode(value,{stream:true})}return JSON.parse(text+decoder.decode())};
  if(path.startsWith('/grader/')){
   if(!env.GRADER_TOKEN || req.headers.get('Authorization')!==`Bearer ${env.GRADER_TOKEN}`) return reply({error:'Unauthorized'},401);
   if(req.method!=='POST') return reply({error:'Method not allowed'},405);
   if(path==='/grader/claim'){
    const lease=crypto.randomUUID();
    const row=await env.DB.prepare(`UPDATE attempts SET lease=?,lease_until=unixepoch()+600 WHERE rowid=(SELECT rowid FROM attempts WHERE score IS NULL AND (lease_until IS NULL OR lease_until<unixepoch()) ORDER BY submitted_at,rowid LIMIT 1) RETURNING exam,answers,lease`).bind(lease).first();
    return reply({job:row ? {...row,answers:JSON.parse(row.answers)} : null});
   }
   if(path==='/grader/finish'){
    const {lease,score,feedback}=await json();
    if(!validDevice(lease)||!Number.isInteger(score)||score<0||score>100||typeof feedback!=='string'||feedback.length>8000)return reply({error:'Invalid result'},400);
    const row=await env.DB.prepare('UPDATE attempts SET score=?,feedback=?,lease=NULL,lease_until=NULL WHERE lease=? AND lease_until>=unixepoch() AND score IS NULL RETURNING score').bind(score,feedback,lease).first();
    return row?reply(row):reply({error:'Lease expired or not found'},409);
   }
  }
  if(path==='/overview' && req.method==='GET'){
   const device=req.headers.get('X-Device');if(!validDevice(device))return reply({error:'Invalid device ID'},400);
   const results=await env.DB.batch([...Array.from(exams,exam=>board(env.DB,exam)),env.DB.prepare("SELECT a.exam,CASE WHEN a.score IS NULL THEN NULL ELSE MAX(a.score,COALESCE(b.score,0)) END AS score FROM attempts a LEFT JOIN attempts b ON b.device=a.device AND b.exam=a.exam||'-second' WHERE a.device=? AND a.exam IN ('a','b','c')").bind(device)]);
   return reply({boards:Object.fromEntries(Array.from(exams,(key,i)=>[key,results[i].results])),mine:results[3].results});
  }
  const [,route,requested]=path.split('/');
  const retry=route==='practice';
  const second=route==='retake';const exam=retry?requested+'-retry':second?requested+'-second':requested;
  if(!exams.has(requested)&&!(route==='attempt'&&req.method==='GET'&&/^[abc]-retry$/.test(requested)))return reply({error:'Not found'},404);
  if(route==='rankings'&&req.method==='GET'){
   const {results}=await board(env.DB,exam).all();return reply({results});
  }
  const device=req.headers.get('X-Device');if(!validDevice(device))return reply({error:'Invalid device ID'},400);
  if(route==='report'&&req.method==='GET'){
   const {results}=await env.DB.prepare('SELECT exam,score,answers,feedback FROM attempts WHERE device=? AND exam IN (?,?,?)').bind(device,exam,exam+'-second',exam+'-retry').all();
   return reply({reports:results.map(row=>row.score==null?{exam:row.exam,score:null}:report(row))});
  }
  const status=()=>env.DB.prepare('SELECT submitted_at,score,feedback FROM attempts WHERE exam=? AND device=?').bind(exam,device).first();
  if(route==='attempt'&&req.method==='GET'){const attempt=await status();const retake=attempt&&exams.has(requested)?await env.DB.prepare('SELECT submitted_at,score,feedback FROM attempts WHERE exam=? AND device=?').bind(exam+'-second',device).first():null;return reply({attempt,retake})}
  if((route==='attempt'||retry||second)&&req.method==='POST'){
   const {nickname,answers}=await json();
   if(typeof nickname!=='string'||nickname.length>30||!Array.isArray(answers)||answers.length!==34||!answers.every((v,i)=>typeof v==='string'&&v.length<=(i<20?1:i<30?180:2500)&&(i>=20||/^[0-3]?$/.test(v))))return reply({error:'Invalid submission'},400);
   if(second && !await env.DB.prepare('SELECT 1 FROM attempts WHERE exam=? AND device=? AND score IS NOT NULL').bind(requested,device).first())return reply({error:'First score required'},409);
   if(retry && !await env.DB.prepare('SELECT 1 FROM attempts WHERE exam=? AND device=?').bind(requested,device).first())return reply({error:'First attempt required'},409);
   const conflict=retry?'DO UPDATE SET answers=excluded.answers,score=NULL,feedback=NULL,submitted_at=unixepoch(),lease=NULL,lease_until=NULL WHERE attempts.score IS NOT NULL':'DO NOTHING';
   const saved=await env.DB.prepare('INSERT INTO attempts(exam,device,nickname,answers) VALUES(?,?,?,?) ON CONFLICT(exam,device) '+conflict).bind(exam,device,nickname.trim()||'匿名',JSON.stringify(answers)).run();
   if((retry||second)&&!saved.meta.changes&&((await env.DB.prepare('SELECT answers FROM attempts WHERE exam=? AND device=?').bind(exam,device).first())?.answers!==JSON.stringify(answers)))return reply({error:'Previous practice pending'},409);
   return reply({attempt:await status()});
  }
  return reply({error:'Not found'},404);
 } catch (e) {return e instanceof SyntaxError||e.message==='invalid body'?reply({error:'Invalid submission'},400):reply({error:'Request failed'},500)}
}};
