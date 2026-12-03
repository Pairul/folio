import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server/app.js';

test('CRUD, validation, safe text, and persistence across database reopen', async () => {
  const directory=mkdtempSync(join(tmpdir(),'folio-'));
  const path=join(directory,'notes.sqlite');
  const {app,db}=createApp(path);
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  const base=`http://127.0.0.1:${server.address().port}/api/notes`;
  const request=(route='', method='GET', body)=>fetch(base+route,{method,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  try {
    assert.deepEqual(await (await request()).json(),[]);
    for(const body of [{title:' ',content:'text'},{title:'Title',content:''},{title:3,content:'text'},{title:'a'.repeat(121),content:'text'},{title:'title',content:'a'.repeat(20001)}]) assert.equal((await request('','POST',body)).status,400);
    const created=await request('','POST',{title:'  First note  ',content:'<script>alert(1)</script>\nA thought'});
    assert.equal(created.status,201);
    const note=await created.json();
    assert.equal(note.title,'First note');
    assert.equal((await (await request(`/${note.id}`)).json()).content,'<script>alert(1)</script>\nA thought');
    const updated=await request(`/${note.id}`,'PUT',{title:'Revised',content:'Updated content'});
    assert.equal(updated.status,200);
    assert.equal((await updated.json()).title,'Revised');
    assert.equal((await (await request()).json()).length,1);
    assert.equal((await request('/abc')).status,400);
    assert.equal((await request('/9999')).status,404);
    assert.equal((await fetch(base,{method:'POST',headers:{'Content-Type':'application/json'},body:'{broken'})).status,400);
    const reopened=createApp(path);
    assert.equal(reopened.db.prepare('SELECT title FROM notes').get().title,'Revised');
    reopened.db.close();
    assert.equal((await request(`/${note.id}`,'DELETE')).status,204);
    assert.equal((await request(`/${note.id}`)).status,404);
    assert.deepEqual(await (await request()).json(),[]);
  } finally {
    await new Promise(resolve=>server.close(resolve)); db.close(); rmSync(directory,{recursive:true,force:true});
  }
});
