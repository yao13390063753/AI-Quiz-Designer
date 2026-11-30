import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const dist = fileURLToPath(new URL('../dist/',import.meta.url));
export function createServer() {
  return http.createServer(async (req,res)=>{
    if (!['GET','HEAD'].includes(req.method)) {res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
    // Only the one self-contained page is served. No repository or participant files are exposed.
    let pathname;
    try {pathname=new URL(req.url,'http://localhost').pathname;} catch {res.writeHead(400);res.end();return;}
    if (!['/','/index.html'].includes(pathname)) {res.writeHead(404);res.end('Not found');return;}
    try {
      const page = await readFile(path.join(dist,'index.html'));
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end(req.method==='HEAD'?undefined:page);
    } catch {res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8'});res.end('Run npm run build first.');}
  });
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const port=Number(process.env.PORT || 4173);
  if(!Number.isInteger(port)||port<1||port>65535) throw new Error('PORT must be an integer from 1 to 65535.');
  const server=createServer();
  server.on('error',error=>{console.error(error.message);process.exitCode=1;});
  server.listen(port,'127.0.0.1',()=>console.log(`Local: http://127.0.0.1:${port} — Ctrl+C to stop. Feedback stays in your browser.`));
}
