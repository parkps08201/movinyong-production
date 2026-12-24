import {readFileSync,mkdirSync} from 'node:fs'
import {homedir} from 'node:os'
import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {DatabaseSync} from 'node:sqlite'
import {ranks} from './ranks.mjs'
const dir=homedir()+'/Library/Application Support/Mova'
process.umask(0o077)
mkdirSync(dir,{recursive:true})
const db=new DatabaseSync(dir+'/movinyong.sqlite',{timeout:3000})
db.exec('CREATE TABLE IF NOT EXISTS members(name TEXT PRIMARY KEY,salt TEXT NOT NULL,digest BLOB NOT NULL)')
const sessions=new Map(), derive=promisify(scrypt),random=()=>randomBytes(32).toString('hex')
let attempts=[],cache,latest=0,pending
setInterval(()=>{for(const [id,s] of sessions)if(s.until<Date.now())sessions.delete(id)},600000).unref()
async function tm(route,params){return (await tmdb(route,params)).results}
async function tmdb(route,params={}){
 const key=readFileSync(dir+'/tmdb-key','utf8').trim()
 const url=new URL('https://api.themoviedb.org/3/'+route)
 url.search=new URLSearchParams({language:'ko-KR',...params})
 const headers={}
 if(key.length===32)url.searchParams.set('api_key',key)
 else headers.Authorization='Bearer '+key
 const r=await fetch(url,{headers,signal:AbortSignal.timeout(7500)})
 if(!r.ok)throw Error()
 return r.json()
}
const watchCache=new Map()
async function providers(kind,id){
 const key=kind+'/'+id
 const cached=watchCache.get(key)
 if(cached?.until>Date.now())return cached.data
 const kr=(await tm(key+'/watch/providers')).KR||{}
 const groups={}
 for(const type of ['flatrate','ads','free','rent','buy']){
  const names=(kr[type]||[]).map(x=>x.provider_name)
  if(names.length)groups[type]=[...new Set(names)]
 }
 const data={groups,link:kr.link?.startsWith('https://www.themoviedb.org/')?kr.link:null}
 if(watchCache.size>=500)watchCache.delete(watchCache.keys().next().value)
 watchCache.set(key,{data,until:Date.now()+1800000})
 return data
}
const detailCache=new Map()
async function detail(kind,id){
 const key=kind+'/'+id,old=detailCache.get(key)
 if(old?.until>Date.now())return old.data
 const x=await tmdb(key,{append_to_response:kind==='movie'?'credits,release_dates':'credits,content_ratings'})
 const kr=(x.release_dates||x.content_ratings)?.results?.find(r=>r.iso_3166_1==='KR')
 const grade=kr?.rating||kr?.release_dates?.map(r=>r.certification).find(Boolean)||''
 const date=x.release_date||x.first_air_date||''
 const data={
  item:{kind,id:x.id,title:x.title||x.name,year:date,genre:(x.genres||[]).map(g=>g.name).join(' · '),cat:kind==='tv'?'드라마':'영화',about:x.overview||'아직 한국어 줄거리가 없습니다.',poster:x.poster_path,back:x.backdrop_path||x.poster_path},
  genres:(x.genres||[]).map(g=>g.name),runtime:x.runtime||0,grade:/^\d+$/.test(grade)?grade+'세 이상':grade==='ALL'?'전체 관람가':'',tagline:x.tagline||'',
  director:(x.credits?.crew||[]).filter(c=>c.job==='Director').map(c=>c.name).slice(0,3),cast:(x.credits?.cast||[]).slice(0,6).map(c=>c.name),
  score:x.vote_average||0,votes:x.vote_count||0}
 if(detailCache.size>=300)detailCache.delete(detailCache.keys().next().value)
 detailCache.set(key,{data,until:Date.now()+1800000})
 return data
}
async function releases(){
 const day=n=>new Date(Date.now()+32400000+n*86400000).toISOString().slice(0,10)
 async function movies(a,b){
  const min=day(a),max=day(b)
  const data=await tm('discover/movie',{region:'KR',with_release_type:'3|2','release_date.gte':min,'release_date.lte':max,sort_by:'popularity.desc',include_adult:'false'})
  return data.filter(x=>!x.adult&&x.poster_path&&x.release_date>=min&&x.release_date<=max)
    .sort((x,y)=>(a>0?1:-1)*x.release_date.localeCompare(y.release_date))
    .map(x=>({kind:'movie',id:x.id,title:x.title,year:x.release_date,genre:a>0?'개봉 예정':'국내 개봉',cat:'영화',about:x.overview||'아직 한국어 줄거리가 없습니다.',poster:x.poster_path,back:x.backdrop_path||x.poster_path}))
 }
 const [now,soon]=await Promise.all([movies(-42,0),movies(1,90)])
 if(!now.length||!soon.length)throw Error()
 latest=Date.now();cache={now,soon,latest}
 return cache
}
export async function api(req,res,p,host){
 const send=(obj,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
 try{
 const watch=p.match(/^\/api\/watch\/(movie|tv)\/(\d{1,10})$/)
 if(watch&&req.method==='GET')return send(await providers(watch[1],watch[2]))
 const one=p.match(/^\/api\/detail\/(movie|tv)\/(\d{1,10})$/)
 if(one&&req.method==='GET')return send(await detail(one[1],one[2]))
 if(p==='/api/ranks'&&req.method==='GET')return send(await ranks(tm))
 if(p==='/api/releases'&&req.method==='GET'){
  if(cache&&Date.now()-latest<600000)return send(cache)
  pending??=releases().finally(()=>pending=null)
  try{return send(await pending)}catch{if(cache)return send({...cache,stale:true});throw Error()}
 }
 if(/^\/api\/video\/\d+$/.test(p)&&req.method==='GET'){
  const route='movie/'+p.split('/').pop()+'/videos'
  for(const language of ['ko-KR','en-US']){
   const a=(await tm(route,{language})).filter(x=>x.site==='YouTube'&&['Trailer','Teaser'].includes(x.type))
   if(a.length)return send({video:(a.find(x=>x.type==='Trailer'&&x.official)||a[0]).key})
  }
  return send({})
 }
 const name='movinyong'+host.split(':')[1]
 const sid=(req.headers.cookie||'').split('; ').find(x=>x.startsWith(name+'='))?.slice(name.length+1)
 const session=sessions.get(sid)
 if(req.method==='GET'&&p==='/api/me')return send({user:session?.until>Date.now()?session.user:''})
 if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['x-movie']!=='1')return send({},403)
 const cookie=(value,ttl)=>res.setHeader('Set-Cookie',name+'='+value+'; Path=/api; HttpOnly; SameSite=Strict; Max-Age='+ttl)
 if(p==='/api/logout'){sessions.delete(sid);cookie('',0);return send({})}
 if(!['/api/login','/api/join'].includes(p))return send({},404)
 attempts=attempts.filter(t=>Date.now()-t<60000)
 if(attempts.length>=12)return send({error:'잠시 후 다시 시도해 주세요.'},429)
 attempts.push(Date.now())
 let raw='';req.setEncoding('utf8');for await(const part of req){raw+=part;if(raw.length>2048)return send({},413)}
 const {user,password}=JSON.parse(raw)
 if(typeof user!=='string'||!/^[가-힣a-zA-Z0-9_]{3,20}$/.test(user)||typeof password!=='string'||password.length<8||password.length>128)return send({error:'아이디와 비밀번호 형식을 확인해 주세요.'},400)
 const row=db.prepare('SELECT * FROM members WHERE name=?').get(user)
 const salt=row?.salt||random(),digest=await derive(password,salt,64)
 if(p==='/api/join'){
  if(!db.prepare('INSERT OR IGNORE INTO members VALUES(?,?,?)').run(user,salt,digest).changes)return send({error:'이미 등록된 아이디입니다.'},409)
 }else if(!row||!timingSafeEqual(digest,row.digest))return send({error:'아이디 또는 비밀번호가 맞지 않습니다.'},401)
 sessions.delete(sid)
 const token=random();sessions.set(token,{user,until:Date.now()+86400000});cookie(token,86400);send({user})
 }catch{send({error:'현재 요청을 처리할 수 없습니다. 잠시 후 다시 시도해 주세요.'},503)}
}
