// GitHub Pages 배포판에는 서버가 없어서 회원 기능을 끕니다. 비밀번호를 받지 않습니다.
(()=>{
 const form=document.getElementById('memberForm')
 if(!form)return
 const title=form.querySelector('h1'),text=document.createElement('p')
 text.textContent='이 사이트에서는 회원 기능을 제공하지 않습니다. 영화 정보와 예고편은 회원가입 없이 볼 수 있어요.'
 form.onsubmit=e=>e.preventDefault()
 form.replaceChildren(title,text)
})()
