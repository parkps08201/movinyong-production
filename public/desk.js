// 첫 화면(팝업북)과 영화 상세 페이지
const inks=['#4b8a5c','#c1872c','#4a7fbb','#c8463b','#7a68b3']
const ink=i=>inks[(i%inks.length+inks.length)%inks.length]
const cinemas=[['CGV','https://www.cgv.co.kr/'],['메가박스','https://www.megabox.co.kr/booking'],['롯데시네마','https://www.lottecinema.co.kr/NLCHS/Ticketing']]
const known=new Map()
let homeTab=0,homeScroll=0,visit=0
history.scrollRestoration='manual'
const bookRows=()=>rankData?.booking?.rows||[]
function openRow(o){
 if(o.movie)return show(o.movie)
 homeScroll=scrollY;location.hash='#/title/'+encodeURIComponent(o.title)
}
function show(o){
 known.set(id(o),o)
 if(tab>=0)homeScroll=scrollY
 if(dialog.open)dialog.close()
 const to='#/'+o.kind+'/'+o.id
 if(location.hash!==to)location.hash=to
}
function pic(o,size='w342'){
 const img=el('img');img.alt=''
 const m=o.movie
 img.src=m?(m.poster?'https://image.tmdb.org/t/p/'+size+m.poster:art(m)):paperPoster(o.title)
 img.onerror=()=>{img.onerror=null;img.src=paperPoster(o.title)};return img
}
function paperPoster(t){
 const lines=t.split(' ').reduce((r,x)=>{const l=r.length-1;if(l>=0&&(r[l]+' '+x).length<=8)r[l]+=' '+x;else r.push(x);return r},[]).slice(0,6)
 return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600"><rect width="400" height="600" fill="#d9d1c0"/><path d="M150 90l120 65-120 65z" fill="#d8392f"/>'+lines.map((l,i)=>'<text x="30" y="'+(330+i*50)+'" font-size="38" font-weight="800" fill="#1a1d27" font-family="Apple SD Gothic Neo,Malgun Gothic,sans-serif">'+esc(l)+'</text>').join('')+'</svg>')
}
// 첫 화면 영화는 6초마다 다음 순위로 넘어갑니다. 마우스를 올리거나 누르는 중에는 멈춥니다.
let autoAt=0,autoOn=localStorage.movaAuto?localStorage.movaAuto==='on':!matchMedia('(prefers-reduced-motion:reduce)').matches
setInterval(()=>{
 if(!autoOn||tab!==0||document.hidden||dialog.open||scrollY>innerHeight*.6||!hero.querySelector('.stand'))return
 if(hero.matches(':hover')||hero.querySelector(':focus-visible')){autoAt=Date.now();return}
 if(Date.now()-autoAt>=6000){slide++;feature()}
},500)
function feature(){
 const ranked=bookRows().length>0
 const rows=ranked?bookRows():items.slice(0,10).map(m=>({title:m.title,movie:m,date:m.year}))
 if(!rows.length)return
 slide=(slide%rows.length+rows.length)%rows.length
 const o=rows[slide],n=rows.length,go=i=>{slide=i;feature()}
 hero.style.setProperty('--ac',ink(slide))
 const copy=el('div','copy')
 copy.innerHTML='<h1>오늘은<br> 어떤 영화를<br> <span class="red">펼쳐 볼까요?</span></h1>'
 copy.append(el('p','',ranked?'전국 극장 실시간 예매 순위 10편을 한 장씩 넘겨 보세요.':rankData?'예매 순위를 불러오지 못해 추천 작품을 보여 드려요.':'예매 순위를 불러오는 중이에요.'))
 const scene=el('div','scene3'),moon=el('div','moon'),sheet=el('div','sheet'),stand=el('div','stand')
 if(o.movie)moon.style.backgroundImage='url("'+art(o.movie,true)+'")'
 stand.append(pic(o,'w500'));sheet.append(stand,...['a','b','c'].map(k=>el('div','seats '+k)))
 const side=(k,i)=>{const b=el('button','lying '+k);b.tabIndex=-1;b.ariaHidden='true';b.style.setProperty('--ac',ink(i));b.append(pic(rows[(i+n)%n]));b.onclick=()=>go(i);return b}
 const turn=(k,i,label)=>{const b=el('button','turn '+k);b.ariaLabel=label;b.innerHTML=icon(k==='prev'?'left':'right');b.onclick=()=>{go(i);hero.querySelector('.turn.'+k).focus({preventScroll:true})};return b}
 scene.append(moon,side('prev',slide-1),side('next',slide+1),sheet,turn('prev',slide-1,'이전 영화'),turn('next',slide+1,'다음 영화'))
 const info=el('div','info'),name=el('button','titleLink',o.title),acts=el('div','actions'),more=el('button','btn primary','상세 보기')
 name.onclick=more.onclick=()=>openRow(o);acts.append(more)
 info.append(el('span','pill',ranked?'예매 '+(slide+1)+'위':'추천 작품'),el('p','mono',o.date?o.date+(o.date.length>4?' 개봉':''):''),name)
 if(ranked){
  const big=el('div','big',o.value.toFixed(1)+'%');big.append(el('small','',o.tickets.toLocaleString('ko-KR')+'명 예매'));info.append(big)
  const book=el('button','btn cream','예매하기');book.onclick=()=>bookPopup(o.title);acts.append(book)
 }
 if(o.movie)info.append(el('p','about',o.movie.about))
 info.append(acts)
 const spines=el('div','spines'),max=Math.max(...rows.map(x=>x.value||0))||1
 rows.forEach((x,i)=>{const b=el('button',i===slide?'active':'');b.ariaLabel=(i+1)+'위 '+x.title;b.title=x.title;b.style.setProperty('--ac',ink(i));b.style.setProperty('--v',ranked?x.value/max:.6);b.style.setProperty('--i',i);b.append(el('i'));b.onclick=()=>go(i);spines.append(b)})
 const auto=el('button','auto',autoOn?'자동 넘김 멈추기':'자동 넘김 켜기');auto.onclick=()=>{autoOn=!autoOn;localStorage.movaAuto=autoOn?'on':'off';auto.textContent=autoOn?'자동 넘김 멈추기':'자동 넘김 켜기';autoAt=Date.now()}
 autoAt=Date.now()
 info.append(spines,auto);hero.replaceChildren(copy,scene,info)
}
function bookingList(){
 const old=$('#bookingList'),rows=bookRows()
 if(!rows.length){old?.remove();return}
 const box=el('section','sheetList'),head=el('div','sheetHead'),t=el('div'),ol=el('ol'),max=Math.max(...rows.map(x=>x.value))
 box.id='bookingList';t.append(el('h2','','예매 순위'),el('p','','영화진흥위원회 KOBIS 실시간 예매율 · '+rankData.booking.at+' 기준'+(rankData.booking.stale?' · 이전 자료':'')))
 const g=el('button','','3D 그래프로 보기');g.onclick=()=>home(5);head.append(t,g)
 rows.forEach((o,i)=>{
  const li=el('li'),b=el('button','tick'),mid=el('span'),rate=el('span','rate')
  rate.append(el('i'));b.style.setProperty('--v',o.value/max);b.style.setProperty('--ac',ink(i))
  mid.append(el('strong','',o.title),rate);b.append(el('em','',i+1),pic(o,'w185'),mid,el('b','',o.value.toFixed(1)+'%'))
  b.onclick=()=>openRow(o);li.append(b);ol.append(li)
 })
 box.append(head,ol);if(old)old.replaceWith(box);else list.prepend(box)
}
const norm=s=>String(s).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
function cinemaLinks(title){
 const box=el('div','book')
 const note=el('p','copied');note.setAttribute('role','status')
 const code=rankData?.lotte?.[norm(title)]
 for(const [name,url] of cinemas){
  const direct=name==='롯데시네마'&&code,a=el('a','',name+' 예매 ↗')
  a.append(el('small','',direct?'이 영화로 바로 이동':'제목 복사 후 이동'))
  a.href=direct?'https://www.lottecinema.co.kr/NLCHS/Movie/MovieDetailView?movie='+code:url
  a.target='_blank';a.rel='noopener noreferrer'
  if(!direct)a.onclick=()=>{navigator.clipboard?.writeText(title).then(()=>note.textContent='영화 제목을 복사했어요. '+name+'에서 검색할 때 붙여넣으세요.',()=>{})}
  box.append(a)
 }
 box.append(note);return box
}
const bookNote='누르면 극장 공식 사이트가 새 창으로 열려요.'
function bookPopup(title){
 popup('<div class="inner"><h2></h2><p></p></div>')
 const box=article.querySelector('.inner');box.querySelector('h2').textContent=title+' 예매하기';box.querySelector('p').textContent=bookNote;box.append(cinemaLinks(title))
}
const parseRoute=()=>{const m=location.hash.match(/^#\/(movie|tv|title)\/(.+)$/);if(!m)return null;if(m[1]!=='title')return /^\d{1,10}$/.test(m[2])?m:null;try{return ['',m[1],decodeURIComponent(m[2])]}catch{return null}}
function route(){
 const r=parseRoute()
 if(dialog.open)dialog.close()
 if(r)return detailPage(r[1],r[2])
 const y=homeScroll;home(homeTab);scrollTo(0,y)
}
addEventListener('hashchange',route)
async function detailPage(kind,key){
 const mine=++visit;drawn=null
 tab=-1;drawNav();hero.hidden=true;list.className='page';scrollTo(0,0)
 loadRanks()
 let o=kind==='title'?{title:key}:known.get(kind+key)||allItems().find(x=>id(x)===kind+key)||[...bookRows(),...(rankData?.popular?.rows||[])].find(x=>x.movie&&id(x.movie)===kind+key)?.movie
 if(o)drawDetail(o,null);else list.replaceChildren(el('p','','영화 정보를 불러오는 중…'))
 if(kind==='title')return
 try{
  const r=await fetch('/api/detail/'+kind+'/'+key);if(!r.ok)throw Error()
  const d=await r.json();if(mine!==visit||tab!==-1)return
  // 직접 쓴 소개와 예고편 정보가 있으면 그대로 씁니다.
  o=o?{...d.item,...o}:d.item;known.set(id(o),o);drawDetail(o,d)
 }catch{if(mine===visit&&tab===-1&&!o)list.replaceChildren(el('p','','영화 정보를 불러오지 못했습니다. 새로고침해 주세요.'))}
}
let drawn=null
// 예매 순위나 개봉 정보가 늦게 도착하면 상세 페이지를 다시 그립니다.
function redrawDetail(){if(tab===-1&&drawn)drawDetail(...drawn)}
function drawDetail(o,d){
 drawn=[o,d]
 const rows=bookRows(),n=rows.findIndex(x=>o.id?x.movie&&id(x.movie)===id(o):x.title===o.title),rank=rows[n]
 const inCinema=!!rank||(releases?.now||[]).some(x=>id(x)===id(o)),soon=(releases?.soon||[]).some(x=>id(x)===id(o))
 list.style.setProperty('--ac',ink(n<0?2:n))
 const parts=[]
 if(o.id){const bg=el('div','backdrop');bg.style.backgroundImage='url("'+art(o,true)+'")';parts.push(bg)}
 const back=el('button','back');back.innerHTML=icon('left')+'목록으로';back.onclick=()=>{history.pushState(null,'',location.pathname);route()}
 const wrap=el('div','detail'),frame=el('div','frame'),main=el('div')
 frame.append(pic({title:o.title,movie:o.id?o:null},'w500'),el('div','seats'))
 if(rank)main.append(el('span','ribbon','예매 '+(n+1)+'위'))
 main.append(el('h1','',o.title))
 const line=[d?.date||rank?.date||o.year,d?.genres?.join(' · ')||o.genre,d?.runtime?d.runtime+'분':'',d?.grade].filter(Boolean),meta=el('div','meta')
 meta.append(el('b','',o.cat||'영화'),...line.map(x=>el('span','',x)));main.append(meta)
 if(d?.tagline)main.append(el('p','tagline',d.tagline))
 main.append(el('p','story',o.about||'아직 등록된 줄거리가 없습니다.'))
 if(o.id){const a=el('div','actions');main.append(a);const h=el('div');h.append(a);actions(h,o,true);main.append(h)}
 if(inCinema||soon){
  const t=el('section','ticket');t.append(el('h2','','극장에서 예매하기'))
  if(rank){const s=el('div','stats');for(const [a,b] of [['예매 순위',(n+1)+'위'],['예매율',rank.value.toFixed(1)+'%'],['예매 인원',rank.tickets.toLocaleString('ko-KR')+'명']]){const x=el('div','',a);x.prepend(el('b','',b));s.append(x)}t.append(s)}
  t.append(el('p','',bookNote+(soon&&!rank?' 개봉 전이라 아직 예매가 열리지 않았을 수 있어요.':'')),cinemaLinks(o.title));main.append(t)
 }
 const facts=[['감독',d?.director?.join(', ')],['출연',d?.cast?.join(', ')],['TMDB 평점',d?.votes>=10?d.score.toFixed(1)+'점 ('+d.votes.toLocaleString('ko-KR')+'명)':'']].filter(x=>x[1])
 if(facts.length){const dl=el('dl','facts');for(const [a,b] of facts)dl.append(el('dt','',a),el('dd','',b));main.append(dl)}
 if(o.id&&d){const w=el('section','watch');w.innerHTML='<h3>집에서 볼 수 있는 곳</h3><div aria-live="polite">시청 정보 확인 중…</div>';main.append(w);loadWatch(w.lastChild,o)}
 wrap.append(frame,main);list.replaceChildren(...parts,back,wrap)
 document.title=o.title+' | 무비뇽 프로덕션'
}
