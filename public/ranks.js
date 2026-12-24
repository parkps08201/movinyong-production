// 순위 화면: 3D 막대그래프 두 개. 막대 높이는 항상 실제 값에 비례하고, 움직일 때도 높이는 바뀌지 않습니다.
const charts=[
 {key:'popular',name:'인기 영화 순위',note:'TMDB 인기 지수 상위 10개 · 전 세계 이용자 기준',show:o=>Math.round(o.value).toLocaleString('ko-KR'),sub:()=>'인기 지수'},
 {key:'booking',name:'예매 순위',note:'실시간 예매율 상위 10개 · 전국 극장 · 영화진흥위원회 KOBIS',show:o=>o.value.toFixed(1)+'%',sub:o=>o.tickets.toLocaleString('ko-KR')+'명 예매'}
]
let rankData=null,rankTime=0,rankBusy=false
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function poster(o){
 if(!o.movie)return null
 const img=el('img');img.alt='';img.src='https://image.tmdb.org/t/p/w185'+o.movie.poster;img.onerror=()=>img.remove();return img
}
function chart3d(c,data){
 const box=el('section','chart '+c.key),head=el('div','chartHead'),title=el('div')
 title.append(el('h2','',c.name),el('p','',c.note+(data?.at?' · '+data.at+' 기준':'')+(data?.stale?' · 이전 자료 표시 중':'')))
 head.append(title);box.append(head)
 if(!data){
  const p=el('p','','순위를 불러오지 못했습니다. '),b=el('button','retry','다시 시도')
  b.onclick=()=>loadRanks(true);p.append(b);box.append(p);return box
 }
 const pause=el('button','pause','움직임 멈추기')
 pause.onclick=()=>{pause.textContent=box.classList.toggle('still')?'다시 움직이기':'움직임 멈추기'}
 head.append(pause)
 const stage=el('div','stage'),scene=el('div','scene'),sway=el('div','sway'),items=el('ol','rankList')
 stage.setAttribute('aria-hidden','true')
 sway.append(el('div','floor'))
 if(c.key==='booking')for(const k of ['back','mid','front'])sway.append(el('div','sea '+k))
 const max=Math.max(...data.rows.map(o=>o.value))
 let moved=false
 data.rows.forEach((o,i)=>{
  const bar=el('div','bar')
  bar.style.setProperty('--i',i);bar.style.setProperty('--v',o.value/max)
  for(const f of ['front','left','right','top'])bar.append(el('i',f))
  const tag=el('div','tag'),img=poster(o)
  tag.append(el('b','',c.show(o)));if(img)tag.append(img)
  bar.append(tag,el('span','no',i+1));sway.append(bar)
  const li=el('li'),row=el('button','rankRow'),thumb=poster(o),text=el('span','name',o.title)
  row.append(el('em','',i+1),thumb||el('span','blank'),text)
  const val=el('span','val');val.append(el('b','',c.show(o)),el('small','',c.sub(o)));row.append(val)
  const on=x=>{bar.classList.toggle('on',x);row.classList.toggle('on',x)}
  for(const t of [bar,row]){t.addEventListener('pointerenter',()=>on(true));t.addEventListener('pointerleave',()=>on(false))}
  row.onclick=()=>openRow(o);bar.classList.add('link');bar.onclick=()=>{if(!moved)openRow(o)}
  li.append(row);items.append(li)
 })
 scene.append(sway);stage.append(scene)
 // 끌어서 돌려 보기
 let ry=-16,rx=-12,from=null
 stage.onpointerdown=e=>{from=[e.clientX,e.clientY,ry,rx];moved=false}
 stage.onpointermove=e=>{
  if(!from||!e.buttons)return
  const dx=e.clientX-from[0],dy=e.clientY-from[1]
  if(!moved&&Math.hypot(dx,dy)<6)return
  if(!moved){moved=true;stage.setPointerCapture(e.pointerId)}
  ry=Math.max(-50,Math.min(50,from[2]+dx*.25));rx=Math.max(-40,Math.min(0,from[3]-dy*.2))
  scene.style.setProperty('--ry',ry+'deg');scene.style.setProperty('--rx',rx+'deg')
 }
 stage.onpointerup=stage.onpointercancel=()=>{from=null}
 box.append(stage,el('p','hint','그래프를 끌면 돌려 볼 수 있어요.'),items)
 return box
}
function drawRanks(){
 if(tab!==5)return
 list.replaceChildren(el('h2','ranksTitle','순위'))
 if(!rankData){list.append(el('p','','순위를 불러오는 중…'));return}
 for(const c of charts)list.append(chart3d(c,rankData[c.key]))
}
async function loadRanks(force=false){
 if(rankBusy||(!force&&rankData&&Date.now()-rankTime<590000))return
 rankBusy=true
 const before=JSON.stringify(rankData)
 try{
  const r=await fetch('/api/ranks');if(!r.ok)throw Error()
  rankData=await r.json();rankTime=Date.now()
 }catch{rankData??={popular:null,booking:null}}finally{rankBusy=false}
 if(force||JSON.stringify(rankData)!==before){drawRanks();if(tab===0){feature();bookingList()}redrawDetail()}
}
function ranksPage(){drawRanks();loadRanks()}
