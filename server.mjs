import {api} from './mova-api.mjs'
import http from 'node:http'
import fs from 'node:fs'
const port=Number(process.env.PORT)||4291,host='127.0.0.1:'+port
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',json:'application/json',jpg:'image/jpeg',svg:'image/svg+xml',woff:'font/woff'}
http.createServer((req,res)=>{
 const fail=status=>{res.writeHead(status);res.end()}
 if(req.headers.host!==host)return fail(403)

 const p=req.url.split('?')[0]
 if(!['/api/status','/api/releases','/api/ranks','/api/me','/api/join','/api/login','/api/logout'].includes(p)&&p.startsWith('/api/')&&!/^\/api\/watch\/(movie|tv)\/\d{1,10}$/.test(p)&&!/^\/api\/detail\/(movie|tv)\/\d{1,10}$/.test(p)&&!/^\/api\/video\/\d+$/.test(p))return fail(404)
 if(p.startsWith('/api/')&&p!=='/api/status')return api(req,res,p,host)
 if(req.method!=='GET')return fail(405)
 // 실행 파일이 서버가 켜져 있는지 확인할 때 씁니다.
 if(p==='/api/status'){res.setHeader('Content-Type','application/json');return res.end('false')}
 const name=p==='/'?'index.html':p.slice(1)
 if(!/^(?:img\/\d+b?\.jpg|tmdb\.svg)$/.test(name)&&!/^[\w-]+\.(html|js|css|json|woff)$/.test(name))return fail(404)
 let data
 try{data=fs.readFileSync(new URL('./public/'+name,import.meta.url))}catch{return fail(404)}
 res.setHeader('Content-Type',types[name.split('.').pop()])
 res.setHeader('Referrer-Policy','strict-origin-when-cross-origin')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data: https://image.tmdb.org; frame-src https://www.youtube-nocookie.com")
 res.end(data)
}).listen(port,'127.0.0.1')
