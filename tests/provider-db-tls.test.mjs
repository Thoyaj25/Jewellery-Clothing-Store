import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source=readFileSync(new URL('../src/lib/db.ts',import.meta.url),'utf8');
const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}});
async function config(env){
 const captured=[]; let lookedUp;
 const dns={promises:{resolve4:async hostname=>{lookedUp=hostname;return ['192.0.2.17'];}}};
 class Pool{constructor(options){captured.push(JSON.parse(JSON.stringify(options)));} async query(){return {rows:[]};}}
 const module={exports:{}}; vm.runInNewContext(outputText,{module,exports:module.exports,URL,process:{env:{DATABASE_URL:'postgres://fixture:fixture@ep-private-stage.example.invalid:5432/fixture?sslmode=require',...env}},require:key=>key==='node:dns'?dns:key==='pg'?{Pool}:null});
 await module.exports.query('SELECT 1');assert.equal(lookedUp,'ep-private-stage.example.invalid');assert.equal(captured.length,1);return captured[0];
}
test('Netlify preserves IPv4 socket/endpoint while verifying certificate and hostname',async()=>{
 const c=await config({TRUSTED_IP_PROVIDER:'netlify'}); assert.equal(c.host,'192.0.2.17');assert.equal(c.options,'endpoint=ep-private-stage');assert.deepEqual(c.ssl,{rejectUnauthorized:true,servername:'ep-private-stage.example.invalid'});assert.equal(c.max,5);
});
test('Vercel/default DB TLS configuration is unchanged pending separate migration review',async()=>{
 for(const env of [{},{VERCEL:'1'},{VERCEL:'1',TRUSTED_IP_PROVIDER:'netlify'},{TRUSTED_IP_PROVIDER:'unknown'}])assert.deepEqual((await config(env)).ssl,{rejectUnauthorized:false});
});
test('locked pg socket TLS path preserves explicit DNS servername when connecting to an IP',()=>{
 const pg=readFileSync(new URL('../node_modules/pg/lib/connection.js',import.meta.url),'utf8');assert.match(pg,/Object\.assign\(options, self\.ssl\)/);assert.match(pg,/if \(net\.isIP && net\.isIP\(host\) === 0\) \{\s*options\.servername = host/);
});
