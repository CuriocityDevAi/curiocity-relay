// 내 자리(바깥 연결 없음)에서 Wing 빌드 확인용 · 글꼴만 가짜
const face=(f,s,w)=>`/* latin */\n@font-face {\n  font-family: '${f}';\n  font-style: ${s};\n  font-weight: ${w};\n  font-display: swap;\n  src: url(https://fonts.gstatic.com/s/x/${w}${s}.woff2) format('woff2');\n  unicode-range: U+0000-00FF;\n}\n`;
module.exports=new Proxy({}, {get(_,url){ if(typeof url!=='string'||!url.startsWith('http')) return undefined; const f=decodeURIComponent(/family=([^:&]+)/.exec(url)[1]).replace(/\+/g,' '); return face(f,'normal',400)+face(f,'normal',500)+face(f,'normal',600)+face(f,'italic',500)+face(f,'italic',600)}});
