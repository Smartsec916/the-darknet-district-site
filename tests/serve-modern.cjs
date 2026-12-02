/* Static local test host; account APIs are mocked by the browser suites. */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
let editorInstall;
http.createServer(async(req,res)=>{let file;try{file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(file===root)file=path.join(root,'index.html');}catch{res.writeHead(400);res.end();return;}if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}if(file.startsWith(path.join(root,'void-runner/vendor/phonemes')+path.sep)&&!fs.existsSync(file)){
 try{await (editorInstall??=require('../tools/audio/install-editor-phonemes.cjs').install(path.join(root,'void-runner/vendor/phonemes')));}
 catch{editorInstall=null;res.writeHead(503);res.end('Editor recognizer unavailable');return;}}
fs.readFile(file,(error,data)=>{if(error){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',/\.m?js$/.test(file)?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':file.endsWith('.svg')?'image/svg+xml':'application/octet-stream');res.end(data);});}).listen(5187,'127.0.0.1',()=>console.log('VOID test host: http://127.0.0.1:5187/void-runner.html'));
