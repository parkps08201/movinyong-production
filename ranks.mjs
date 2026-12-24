// 순위 자료: 인기 영화는 TMDB, 예매율은 영화진흥위원회 KOBIS 공개 화면에서 10분에 한 번만 받아 옵니다.
const KOBIS='https://www.kobis.or.kr/kobis/business/stat/boxs/findRealTicketList.do'
const KEEP=600000
const plain=s=>s.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#0?39;/g,"'").replace(/&amp;/g,'&').trim()
const norm=s=>String(s).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
const movie=x=>({kind:'movie',id:x.id,title:x.title,year:x.release_date||'',genre:'영화',cat:'영화',about:x.overview||'아직 한국어 줄거리가 없습니다.',poster:x.poster_path,back:x.backdrop_path||x.poster_path})

async function popular(tm){
 const rows=(await tm('movie/popular',{region:'KR'})).filter(x=>!x.adult&&x.poster_path&&x.popularity>0)
  .sort((a,b)=>b.popularity-a.popularity).slice(0,10).map(x=>({title:x.title,value:x.popularity,movie:movie(x)}))
 if(!rows.length)throw Error()
 return {rows,at:new Date(Date.now()+32400000).toISOString().slice(0,16).replace('T',' ')}
}
export function parse(html){
 const body=html.slice(html.indexOf('<tbody'),html.indexOf('</tbody'))
 const rows=[]
 for(const [tr] of body.matchAll(/<tr[^>]*id="tr_"[\s\S]*?<\/tr>/g)){
  const td=[...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(x=>plain(x[1]))
  const title=plain(tr.match(/title="([^"]*)"/)?.[1]||td[1]||'')
  const value=parseFloat(td[3]),tickets=Number(td[6]?.replace(/,/g,''))
  if(title&&Number.isFinite(value)&&Number.isFinite(tickets))rows.push({title,value,tickets,date:td[2]?.match(/\d{4}-\d\d-\d\d/g)?.pop()||''})
 }
 return {rows:rows.slice(0,10),at:html.match(/조회일시\s*:\s*([\d/]+ [\d:]+)/)?.[1].replaceAll('/','-')||''}
}
async function booking(tm){
 const signal=AbortSignal.timeout(15000)
 const first=await fetch(KOBIS,{signal})
 const token=(await first.text()).match(/name="CSRFToken" value="([^"]+)"/)?.[1]
 if(!first.ok||!token)throw Error()
 const cookie=first.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ')
 const r=await fetch(KOBIS,{method:'POST',signal,headers:{cookie,referer:KOBIS},body:new URLSearchParams({CSRFToken:token,loadEnd:'0',repNationCd:'',areaCd:'',dmlMode:'search'})})
 const data=parse(await r.text())
 if(!r.ok||!data.rows.length)throw Error()
 // 제목과 개봉 연도가 모두 맞을 때만 포스터를 붙입니다. 다른 영화 포스터가 붙는 것을 막습니다.
 await Promise.all(data.rows.map(async o=>{
  try{
   const hit=(await tm('search/movie',{query:o.title,region:'KR'})).find(x=>!x.adult&&x.poster_path&&norm(x.title)===norm(o.title)&&Math.abs(parseInt(x.release_date)-parseInt(o.date))<=1)
   if(hit)o.movie={...movie(hit),year:o.date}
  }catch{}
 }))
 return data
}
// 롯데시네마 상영작 번호: 영화별 페이지로 바로 연결할 때 씁니다. (메가박스와 CGV는 자동 조회를 막아 두어 가져오지 않습니다.)
async function lotte(){
 const body=new FormData()
 body.set('paramList',JSON.stringify({MethodName:'GetMoviesToBe',channelType:'HO',osType:'Chrome',osVersion:'Mozilla/5.0',multiLanguageID:'KR',division:1,moviePlayYN:'Y',orderType:'1',blockSize:100,pageNo:1,memberOnNo:''}))
 const r=await fetch('https://www.lottecinema.co.kr/LCWS/Movie/MovieData.aspx',{method:'POST',body,signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error()
 const map={}
 for(const x of (await r.json()).Movies?.Items||[])if(/^\d+$/.test(x.RepresentationMovieCode)&&x.MovieNameKR)map[norm(x.MovieNameKR)]??=x.RepresentationMovieCode
 if(!Object.keys(map).length)throw Error()
 return {map}
}
const store={}
async function one(name,load){
 const s=store[name]??={}
 if(s.data&&Date.now()-s.time<KEEP)return s.data
 s.wait??=load().then(d=>{s.data=d;s.time=Date.now();return d}).finally(()=>s.wait=null)
 try{return await s.wait}catch{return s.data?{...s.data,stale:true}:null}
}
export async function ranks(tm){
 const [p,b,l]=await Promise.all([one('popular',()=>popular(tm)),one('booking',()=>booking(tm)),one('lotte',lotte)])
 return {popular:p,booking:b,lotte:l?.map||{}}
}
