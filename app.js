const $=s=>document.querySelector(s), dialog=$('dialog'),article=$('article'),hero=$('#hero'),list=$('#list')
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const paths={play:'<path fill="currentColor" d="M6 3L21 12L6 21Z"/>',plus:'<path d="M12 4v16M4 12h16"/>',check:'<path d="M3 13l6 6L21 5"/>',info:'<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7v.1"/>',left:'<path d="M15 4l-8 8 8 8"/>',right:'<path d="M9 4l8 8-8 8"/>'}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[k]+'</svg>'
const tabs=['홈','영화','드라마','애니메이션','내가 찜한 목록','순위']
let items=[],saved=[],subs={},tab=0,slide=0
const id=o=>o.kind+o.id
// 직접 만든 추상 그림: 영화 장면·캐릭터·로고를 쓰지 않고 색과 도형만으로 그립니다.
const colors=[['#1d2b53','#ff7a59','#ffd9a0'],['#0f3d3e','#e2b93b','#f4f1de'],['#3b1c4a','#f25f8a','#ffd1dc'],['#12343b','#4fb0a5','#e1f2ef'],['#40200f','#f08a24','#ffe3b3'],['#1b2440','#6c8cff','#dbe4ff']]
function art(o,wide=false){
 const path=wide?o.back:o.poster
 if(/^\/[a-zA-Z0-9_-]+\.jpg$/.test(path))return 'https://image.tmdb.org/t/p/'+(wide?'w1280':'w500')+path
 return 'img/'+o.id+(wide?'b':'')+'.jpg'}
function fallback(o,wide){
 const n=items.findIndex(x=>id(x)===id(o)),[bg,a,b]=colors[Math.abs(n)%6],w=wide?1280:400,h=wide?560:600,cx=wide?900:200,cy=wide?270:215,k=Math.abs(n*5+Math.floor(n/6))%6
 const rep=(c,f)=>Array.from({length:c},(_,i)=>f(i)).join('')
 const shape=[
 ()=>rep(6,i=>'<circle cx="'+cx+'" cy="'+cy+'" r="'+(170-i*28)+'" fill="'+(i%2?bg:a)+'"/>'),
 ()=>rep(7,i=>'<rect x="'+(cx-168+i*50)+'" y="'+(cy-40-(i*67)%120)+'" width="34" height="'+(80+(i*67)%120*1.4)+'" rx="17" fill="'+(i%3?a:b)+'"/>'),
 ()=>rep(25,i=>'<circle cx="'+(cx-140+i%5*70)+'" cy="'+(cy-140+Math.floor(i/5)*70)+'" r="'+(8+(i*7+n)%5*5)+'" fill="'+((i+n)%4?a:b)+'"/>'),
 ()=>rep(6,i=>'<path d="M'+(cx-170)+' '+(cy-120+i*48)+'q85 -60 170 0t170 0" fill="none" stroke="'+(i%2?b:a)+'" stroke-width="16" stroke-linecap="round"/>'),
 ()=>rep(16,i=>'<path d="M'+(cx-150+i%4*75)+' '+(cy-150+Math.floor(i/4)*75)+((i*3+n)%2?'h75v75z':'v75h75z')+'" fill="'+((i+n)%3?a:b)+'"/>'),
 ()=>rep(5,i=>'<rect x="'+(cx-150+i*30)+'" y="'+(cy-150+i*30)+'" width="'+(300-i*60)+'" height="'+(300-i*60)+'" fill="'+(i%2?b:a)+'" transform="rotate('+i*12+' '+cx+' '+cy+')"/>')
 ][k]()
 const lines=o.title.split(' ').reduce((r,x)=>{const l=r.length-1;if(l>=0&&(r[l]+' '+x).length<=8)r[l]+=' '+x;else r.push(x);return r},[])
 const text=wide?'':'<rect y="410" width="400" height="190" fill="'+bg+'"/>'+lines.map((l,i)=>'<text x="28" y="'+(570-(lines.length-1-i)*46)+'" fill="#fff" font-size="40" font-weight="800" font-family="-apple-system,Apple SD Gothic Neo,Malgun Gothic,sans-serif">'+esc(l)+'</text>').join('')
 return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'"><rect width="100%" height="100%" fill="'+bg+'"/>'+shape+text+'</svg>')
}
function meta(o){return '<div class="meta"><b>'+esc(o.cat)+'</b>'+esc(o.year)+'　'+esc(o.genre)+'</div>'}
function actions(root,o,detail=false){
 const el=root.querySelector('.actions'),liked=saved.some(x=>id(x)===id(o))
 el.innerHTML='<button class="btn primary">'+icon('play')+'예고편 보기</button>'+(detail?'':'<button class="btn more">'+icon('info')+'상세 정보</button>')+'<button class="btn round" aria-label="'+(liked?'찜 해제':'찜하기')+'" aria-pressed="'+liked+'">'+icon(liked?'check':'plus')+'</button>'
 el.firstChild.onclick=()=>trailer(o)
 if(!detail)el.querySelector('.more').onclick=()=>show(o)
 el.lastChild.onclick=()=>{
 saved=liked?saved.filter(x=>id(x)!==id(o)):[o,...saved];localStorage.mova=JSON.stringify(saved.map(x=>x.poster?x:id(x)))
 actions(root,o,detail)
 if(tab===0)feature()
 if(tab===4)grid(saved,'내가 찜한 목록')
 }
}
function popup(html){article.innerHTML=html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
$('.close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
// 자동으로 찾은 예고편이 사이트 안에서 재생되지 않는 영화는 여기 적은 영상으로 바꿉니다. (영화 번호: 유튜브 번호)
const replaced={878608:'oRvr-5KRFGo'} // 광야시대
async function trailer(o,muted=false){
 if(o.kind==='movie'&&replaced[o.id])o.video=replaced[o.id]
 if(!o.video){
  popup('<div class="inner"><h2>'+esc(o.title)+' 예고편</h2><button class="btn primary"></button></div>')
  const button=article.querySelector('.primary')
  button.textContent='예고편 찾는 중…';button.disabled=true
  try{o.video=(await (await fetch('/api/video/'+o.id)).json()).video}catch{}
  if(!button.isConnected||!dialog.open)return
  if(!o.video){
   const link=document.createElement('a')
   link.className='btn primary';link.textContent='YouTube 예고편 검색 ↗'
   link.href='https://www.youtube.com/results?search_query='+encodeURIComponent(o.title+' 예고편')
   link.target='_blank';link.rel='noopener';button.replaceWith(link);return
  }
 }
 const video=encodeURIComponent(o.video)
 popup('<div class="cinema"><h2>'+esc(o.title)+' 예고편</h2><div class="screen"></div>'+(subs[o.video]?'<p class="sub" lang="ko"></p>':'')+'<div class="controls"><button>작품 정보</button><a href="https://www.youtube.com/watch?v='+video+'" target="_blank" rel="noopener noreferrer">YouTube에서 보기 ↗</a></div></div>')
 const player=document.createElement('iframe')
 player.title=o.title+' 예고편'
 player.allow='autoplay; encrypted-media; fullscreen; picture-in-picture'
 player.allowFullscreen=true
 player.referrerPolicy='strict-origin-when-cross-origin'
 player.src='https://www.youtube-nocookie.com/embed/'+video+'?autoplay=1&playsinline=1&rel=0'+(muted?'&mute=1':'')+(subs[o.video]?'&enablejsapi=1&cc_load_policy=0&origin='+encodeURIComponent(location.origin):'')
 // 재생 위치를 알려 달라고 플레이어에 요청합니다. 받은 시간에 맞는 자막을 영상 아래에 보여 줍니다.
 if(subs[o.video])player.onload=()=>player.contentWindow.postMessage('{"event":"listening","id":1}','https://www.youtube-nocookie.com')
 article.querySelector('.screen').append(player)
 article.querySelector('.controls button').onclick=()=>show(o)
 $('.close').focus()
}
addEventListener('message',e=>{
 const player=article.querySelector('.screen iframe'),line=article.querySelector('.sub')
 if(!line||e.origin!=='https://www.youtube-nocookie.com'||e.source!==player?.contentWindow)return
 let time
 try{time=JSON.parse(e.data).info?.currentTime}catch{}
 if(typeof time!=='number')return
 const text=subs[player.src.match(/embed\/([\w-]+)/)[1]].find(x=>time>=x[0]&&time<x[1])?.[2]||''
 if(line.textContent!==text)line.textContent=text
})
dialog.addEventListener('close',()=>{if(!dialog.open)article.replaceChildren()})

function cards(a,row){
 const box=document.createElement('div');box.className=row?'row':'grid'
 for(const o of a){
 const b=document.createElement('button');b.className='card'
 b.innerHTML='<img alt="" src="'+art(o)+'"><strong>'+esc(o.title)+'</strong><small>'+esc(o.year)+' · '+esc(o.cat)+'</small>'
 b.querySelector('img').onerror=function(){this.onerror=null;this.src=fallback(o,false)}
 b.onclick=()=>show(o);box.append(b)
 }
 return box
}
function rail(title,a,target=list){
 const h=document.createElement('div');h.className='heading'
 h.innerHTML='<h2>'+title+'</h2><div><button class="arrow" aria-label="이전 작품">'+icon('left')+'</button><button class="arrow" aria-label="다음 작품">'+icon('right')+'</button></div>'
 const box=cards(a,true)
 h.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
 const end=box.scrollWidth-box.clientWidth
 box.scrollTo({left:i?(box.scrollLeft>=end-2?0:box.scrollLeft+box.clientWidth):(box.scrollLeft<=2?end:box.scrollLeft-box.clientWidth),behavior:'smooth'})
 })
 target.append(h,box)
}
function grid(a,title){list.innerHTML='<h2>'+esc(title)+'</h2>';list.append(cards(a));if(!a.length)list.insertAdjacentHTML('beforeend','<p>'+(tab===4?'작품의 + 버튼을 누르면 여기에 저장됩니다.':'조건에 맞는 작품이 없습니다.')+'</p>')}
const matches=(x,i)=>x.cat===tabs[i]||(i===2&&x.cat==='시리즈')
function drawNav(){
 $('nav').replaceChildren(...[0,1,2,3,5,4].map(j=>{const b=document.createElement('button');b.textContent=tabs[j];if(j===tab)b.className='active';b.dataset.n='0'+[0,1,2,3,5,4].indexOf(j);b.onclick=()=>home(j);return b}))
}
function home(i=0){
 if(location.hash)history.pushState(null,'',location.pathname)
 tab=homeTab=i;homeScroll=0;window.scrollTo(0,0);drawNav();document.title='무비뇽 프로덕션 — 무료 영화 정보와 예고편'
 hero.hidden=!!i;list.className=i?'page':'';list.replaceChildren()
 if(!i){
 feature();premieres();bookingList();loadRanks();rail('지금 주목할 작품',items.slice(0,12))
 for(const k of [1,2,3])rail(['','추천 영화','정주행할 드라마와 시리즈','애니메이션 컬렉션'][k],items.filter(x=>matches(x,k)))
 }else if(i===5)ranksPage()
 else if(i===6){
 list.innerHTML='<input type="search" aria-label="작품 검색" placeholder="제목이나 장르로 검색하세요"><label class="filter"><input type="checkbox"> 영화만 보기</label><section></section>'
 const input=list.querySelector('input'),movieOnly=list.querySelector('[type=checkbox]'),out=list.querySelector('section');input.focus()
 movieOnly.onchange=input.oninput=()=>{
 const q=input.value.replaceAll(' ','').toLowerCase(),a=allItems().filter(o=>(!movieOnly.checked||o.kind==='movie')&&(o.title+o.genre+o.cat).replaceAll(' ','').toLowerCase().includes(q))
 out.replaceChildren(cards(a));if(!a.length)out.textContent='검색 결과가 없습니다.'
 };input.oninput()
 }else if(i===1){grid(items.filter(o=>matches(o,1)),'추천 영화');premieres()}else grid(i===4?saved:items.filter(o=>matches(o,i)),tabs[i])
}
$('#find').onclick=()=>home(6)
$('.logo').onclick=()=>home()
$('#notice').onclick=()=>popup('<div class="inner"><h2>저작권·개인정보 안내</h2><p>무비뇽 프로덕션은 작품을 소개하는 사이트이며, 영화사·방송사·스트리밍 서비스와 제휴하거나 후원받지 않았습니다. 작품 제목과 상표의 권리는 각 권리자에게 있습니다.</p><p>포스터와 배경 이미지는 TMDB에서 제공하며 권리는 각 권리자에게 있습니다. 최신 영화와 개봉 예정작은 TMDB의 국내 극장 개봉일 기준이며 일정은 변경될 수 있습니다.</p><p>홈페이지에 들어오거나 예고편 버튼을 누르면 페이지 안에 YouTube 플레이어가 열립니다. 영상은 무비뇽 프로덕션에 저장하지 않으며, 재생 시 YouTube의 약관과 개인정보 정책이 적용됩니다.</p><p>이 사이트의 화면은 이름이나 연락처를 묻지 않고, 광고·방문 분석 도구도 쓰지 않습니다. 이 사이트에서는 회원 기능을 제공하지 않아 아이디와 비밀번호를 받지 않습니다. 찜한 작품 정보는 사용 중인 브라우저에 저장되며, 찜을 해제하거나 브라우저의 사이트 데이터를 지우면 삭제됩니다.</p></div>')
let releases=null,loading=false,failed=false
function allItems(){
 const a=[...items,...(releases?.now||[]),...(releases?.soon||[])]
 return a.filter((o,i)=>a.findIndex(x=>id(x)===id(o))===i)
}
function premieres(){
 const section=document.createElement('section')
 section.id='premieres'
 const info=document.createElement('div');info.id='releaseTime'
 section.append(info)
 if(releases){
  const time=new Date(releases.latest).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'})
  info.textContent='한국 극장 기준 · '+time+' 업데이트'+(failed?' · 이전 데이터 표시 중':'')
  rail('최신 영화',releases.now,section)
  rail('개봉 예정작',releases.soon,section)
 }else info.textContent=failed?'개봉 정보를 불러오지 못했습니다.':'개봉 정보를 불러오는 중…'
 if(failed){const b=document.createElement('button');b.textContent='　다시 시도';b.onclick=refresh;info.append(b)}
 const prev=$('#premieres')
 const top=$('#bookingList')
 if(prev)prev.replaceWith(section);else if(top)top.after(section);else list.prepend(section)
}
async function refresh(){
 if(loading)return
 loading=true
 try{
  const r=await fetch('/api/releases')
  if(!r.ok)throw Error()
  const next=await r.json()
  if(next.latest===releases?.latest&&failed===!!next.stale)return
  releases=next;failed=!!next.stale
 }catch{failed=true}finally{loading=false}
 if(tab===0||tab===1)premieres()
 redrawDetail()
}
// 홈페이지에 들어오면 처음 나오는 예고편. 브라우저가 소리 나는 자동재생을 막아서 음소거로 시작합니다.
const intro={kind:'movie',id:771,title:'나 홀로 집에',year:'1990',genre:'코미디 · 가족',cat:'영화',video:'jEDaVHmw7r4',poster:'/vqe3WPiHAgCiAHXGVHSJPDG9OgO.jpg',back:'/ih2xVgeMS8R5WUetYE8Mr9hVTlB.jpg',about:'크리스마스 휴가를 떠난 가족이 깜빡 두고 간 여덟 살 케빈. 혼자 남은 집을 노리는 두 도둑에 맞서 기발한 함정을 준비합니다.'}
async function start(){
 try{subs=await (await fetch('subs.json')).json()}catch{}
 const r=await fetch('catalog.json');if(!r.ok)throw Error();items=await r.json()
 try{saved=JSON.parse(localStorage.mova||'[]').map(x=>items.find(o=>id(o)===(typeof x==='string'?x:id(x)))||(x?.poster&&Number.isInteger(x.id)?x:null)).filter(Boolean)}catch{}
 if(parseRoute())route();else home()
 refresh()
 // 예고편은 하루에 한 번만 자동으로 나옵니다.
 const today=new Date().toLocaleDateString('sv')
 if(tab===0&&!dialog.open&&localStorage.movaIntro!==today){localStorage.movaIntro=today;trailer(intro,true)}
 setInterval(()=>{if(!document.hidden){refresh();if(tab===5||tab===0)loadRanks()}},600000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
}
start().catch(()=>{list.textContent='작품 목록을 불러오지 못했습니다. 새로고침해 주세요.'})

async function loadWatch(box,o){
 const labels={flatrate:'구독',ads:'광고 포함 무료',free:'무료',rent:'대여',buy:'구매'}
 const names={netflix:'넷플릭스','netflix standard with ads':'넷플릭스 광고형',tving:'티빙',wavve:'웨이브',watcha:'왓챠','disney plus':'디즈니+','apple tv store':'애플 TV 스토어','amazon prime video':'프라임 비디오','coupang play':'쿠팡플레이'}
 try{
  const r=await fetch('/api/watch/'+o.kind+'/'+o.id)
  if(!r.ok)throw Error()
  const {groups,link}=await r.json()
  box.replaceChildren()
  for(const [type,providers] of Object.entries(groups)){
   const line=document.createElement('div')
   line.className='service'
   const label=document.createElement('b')
   label.textContent=labels[type];line.append(label)
   for(const name of providers){
    const tag=document.createElement('span')
    tag.textContent=names[name.toLowerCase()]||name
    line.append(tag)
   }
   box.append(line)
  }
  if(!box.children.length)box.textContent='등록된 국내 시청 정보가 없습니다.'
  const credit=document.createElement('small')
  credit.textContent='시청 정보 제공 · JustWatch'
  box.append(credit)
  if(link){
   const a=document.createElement('a')
   a.href=link;a.target='_blank';a.rel='noopener noreferrer';a.textContent='TMDB에서 시청처 확인 ↗'
   box.append(a)
  }
 }catch{
  box.textContent='시청 정보를 불러오지 못했습니다. '
  const retry=document.createElement('button');retry.textContent='다시 시도';retry.onclick=()=>loadWatch(box,o);box.append(retry)
 }
}
