(()=>{
 const get=id=>document.getElementById(id)
 async function request(mode,data={}){
  const r=await fetch('/api/'+mode,{method:'POST',headers:{'X-Movie':'1','Content-Type':'application/json'},body:JSON.stringify(data)})
  const result=await r.json()
  if(!r.ok)throw Error(result.error||'다시 시도해 주세요.')
 }
 const form=get('memberForm')
 if(form){
  form.onsubmit=async e=>{
   e.preventDefault()
   get('memberSubmit').disabled=true
   get('memberError').textContent=''
   try{
    await request(form.dataset.mode,Object.fromEntries(new FormData(form)))
    form.reset()
    sessionStorage.setItem('memberReturn','1')
    location.replace('/')
   }catch(err){get('memberError').textContent=err.message}
   finally{get('memberSubmit').disabled=false}
  }
  return
 }
 function display(user){
  get('login').hidden=get('join').hidden=!!user
  get('logout').hidden=!user
  get('logout').title=user?user+' 로그아웃':''
 }
 get('logout').onclick=async()=>{
  try{await request('logout');display('')}catch{alert('로그아웃하지 못했습니다.')}
 }
 window.addEventListener('pageshow',()=>fetch('/api/me').then(r=>r.json()).then(data=>display(data.user)).catch(()=>{}))
})()
