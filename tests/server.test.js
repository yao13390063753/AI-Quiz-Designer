import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from '../scripts/serve.mjs';

test('preview serves only the standalone page and exposes no repository or feedback API',async t=>{
  const server=createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base=`http://127.0.0.1:${server.address().port}`;
  const page=await fetch(base);
  assert.equal(page.status,200);
  assert.match(page.headers.get('content-type'),/text\/html/);
  assert.match(await page.text(),/午夜/);
  assert.equal((await fetch(`${base}/.git/config`)).status,404);
  assert.equal((await fetch(`${base}/examples/midnight/brief.json`)).status,404);
  assert.equal((await fetch(base,{method:'POST',body:'feedback'})).status,405);
});
