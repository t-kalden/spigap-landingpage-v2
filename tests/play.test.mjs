import assert from "node:assert/strict";
import test from "node:test";
import waitlist from "../api/waitlist.js";
import fs from 'node:fs';
import vm from 'node:vm';

const fields = { email: "  Demo@Example.test  ", role: "Publisher", priority: "Reconciling reports", website: "" };
async function post(t, { method="POST", host="www.spigap.com", origin="https://"+host, env="production", headers={}, body=fields, upstream=async()=>Response.json({ok:true}) }={}) {
  const prev = process.env.VERCEL_ENV;
  process.env.VERCEL_ENV = env;
  const calls = [];
  const mock = t.mock.method(globalThis, "fetch", (...args)=>{ calls.push(args); return upstream(...args); });
  const req = { method, body, headers: { host, origin, "content-type":"application/json; charset=utf-8", cookie:"none", authorization:"no", ...headers } };
  const res = { headers:{}, setHeader(k,v){this.headers[k]=v;}, status(code){this.code=code;return this;}, json(payload){this.payload=payload;} };
  try { await waitlist(req, res); } finally {
    mock.mock.restore();
    if(prev === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = prev;
  }
  assert.equal(res.headers["Cache-Control"],"no-store");
  return {...res,calls};
}
test("Only valid signup fields go to the fixed upstream without caller cookies or origin", async t=>{
  for(const [host,body] of [["spigap.com", {...fields,action:"join",url:"https://discard.test"}],["www.spigap.com",JSON.stringify(fields)],["spigap.com",Buffer.from(JSON.stringify(fields))]]){
    const r = await post(t,{host,body});
    assert.equal(r.code,200);assert.deepEqual(r.payload,{ok:true});assert.equal(r.calls.length,1);
    const [url,opt] = r.calls[0];
    assert.equal(url,"https://spigap-spot-the-gap.upbeat-poppy-3850.chatgpt.site/api/game");
    assert.equal(opt.method,"POST");assert.equal(opt.redirect,"error");assert.ok(opt.signal);
    assert.deepEqual(opt.headers,{"Content-Type":"application/json", Accept:"application/json"});
    assert.deepEqual(JSON.parse(opt.body),{email:"demo@example.test",role:fields.role,priority:fields.priority,action:"join"});
  }
});
test("previews, noncanonical hosts, absent and mismatched origins never forward", async t=>{
  for(const opts of [{env:"preview"},{env:"development"},{env:""},{host:"preview.vercel.app"},{origin:""},{origin:"https://spigap.com"},{origin:"http://www.spigap.com"}]){
    const r=await post(t,opts);assert.equal(r.code,403);assert.equal(r.calls.length,0);
  }
});
test("method, input, size and honeypot checks prevent upstream requests",async t=>{
  for(const [opts,code] of [[{method:"GET"},405],[{headers:{"content-type":"text/plain"}},415],[{headers:{"content-length":"2000"}},413],[{body:{...fields,oversize:"👋".repeat(500)}},413],[{body:null},400],[{body:"{"},400],[{body:{...fields,email:"no"}},400],[{body:{...fields,role:"Other2"}},400],[{body:{...fields,priority:"other"}},400],[{body:{...fields,action:"post"}},400],[{body:{...fields,website:"bot"}},200]]){
    const r=await post(t,opts);assert.equal(r.code,code);assert.equal(r.calls.length,0);
    if(code===405)assert.equal(r.headers.Allow,"POST");
    if(code===200)assert.deepEqual(r.payload,{ok:true});
  }
});
test("No false success or private details on upstream failures", async t=>{
  for(const upstream of [async()=>{throw Error("private")},async()=>new Response("private"),async()=>Response.json({ok:false,error:"private"}),async()=>Response.json({ok:true},{status:500})]){
    const r=await post(t,{upstream});assert.equal(r.code,503);assert.ok(!JSON.stringify(r.payload).includes("private"));assert.equal(r.calls.length,1);
  }
  assert.equal((await post(t,{upstream:async()=>Response.json({error:"private"},{status:400})})).code,400);
});

const {weekOf,make} = vm.runInNewContext(fs.readFileSync(new URL('../public/spot-the-gap/puzzle.js',import.meta.url),'utf8')+';Puzzle');
test('New York Monday changes, in winter and summer',()=>{
 for(const [timestamp,date] of Object.entries({
 '2026-12-28T04:59:59Z':'2026-12-21','2026-12-28T05:00:00Z':'2026-12-28',
 '2027-01-04T04:59:59Z':'2026-12-28','2027-01-04T05:00:00Z':'2027-01-04',
 '2027-06-07T03:59:59Z':'2027-05-31','2027-06-07T04:00:00Z':'2027-06-07'
 }))assert.equal(weekOf(new Date(timestamp)),date)
});
test('Five complete, deterministic boards with one mismatch each and distinct consecutive weeks',()=>{
 let previous;
 for(let w=0;w<520;w++){
 const date=new Date(Date.UTC(2026,11,28+7*w)).toISOString().slice(0,10),boards=make(date);
 assert.equal(boards.length,5);
 assert.deepEqual(boards,make(date));
 assert.notDeepEqual(boards,previous);
 for(const [i,b] of boards.entries()){
 assert.equal(b.rows.length,4);
 assert.equal(b.rows.filter(r=>r.bad).length,1);
 assert.equal(new Set(b.rows.map(r=>r.label)).size,4);
 assert.ok(b.rows.every(r=>r.label&&r.right&&r.left&&r.reason));
 if(previous)assert.notDeepEqual(b.rows.find(r=>r.bad),previous[i].rows.find(r=>r.bad));
 }
 previous=boards
 }
});

test("Waitlist keeps an organization for prize review and rejects malformed names", async t => {
  const result = await post(t, { body: { ...fields, organization: "  Example Media  " } });
  assert.equal(JSON.parse(result.calls[0][1].body).organization, "Example Media");
  for (const organization of ["  ", "!" , "one\ntwo", "x".repeat(101), 5]) {
    const r = await post(t, { body: { ...fields, organization } });
    assert.equal(r.code, 400);
    assert.equal(r.calls.length, 0);
  }
});
