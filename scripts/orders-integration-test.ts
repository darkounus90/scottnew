import {loadEnvConfig} from '@next/env';
import {Pool} from 'pg';
import {randomUUID,randomBytes} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {tokenHash} from '../lib/password';
loadEnvConfig(process.cwd());
async function main(){
 const name=new URL(process.env.DATABASE_URL!).pathname.slice(1);if(!/^pedalazo_test_[a-f0-9]+$/.test(name))throw new Error('Disposable database required');
 const pool=new Pool({connectionString:process.env.DATABASE_URL});const base=process.env.TEST_BASE_URL!;const origin=new URL(base).origin;
 let checks=0;
 async function call(path:string,method='GET',data?:unknown,cookie='',expected=200,headers:Record<string,string>={}){const r=await fetch(base+path,{method,redirect:'manual',headers:{...(method!=='GET'?{Origin:origin}:{}),...(data?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{}),...headers},body:data?JSON.stringify(data):undefined});assert.equal(r.status,expected,`${method} ${path}: ${await r.clone().text()}`);checks++;return r;}
 const owner=randomUUID(),customer=randomUUID(),other=randomUUID(),viewer=randomUUID(),category=randomUUID(),product=randomUUID();
 const cookies:Record<string,string>={};for(const [role,id] of [['superadmin',owner],['customer',customer],['customer2',other],['viewer',viewer]]){await pool.query('INSERT INTO admins(id,email,name,password_hash,role)VALUES($1,$2,$3,$4,$5)',[id,`${id}@example.test`,'QA fixture','disabled',role==='customer2'?'customer':role]);const token=randomBytes(32).toString('hex');await pool.query("INSERT INTO sessions(token_hash,user_id,expires_at)VALUES($1,$2,now()+interval '1 hour')",[tokenHash(token),id]);cookies[role]=`pedalazo_session=${token}`;}
 const admin=cookies.superadmin,client=cookies.customer;
 await pool.query("INSERT INTO categories(id,name,status,created_by,updated_by)VALUES($1,$2,'active',$3,$3)",[category,`QA-${category}`,owner]);await pool.query("INSERT INTO products(id,title,description,price,stock,category_id,status,created_by,updated_by)VALUES($1,'Isolated QA product','Never published outside disposable database',12345.67,3,$2,'published',$3,$3)",[product,category,owner]);
 await call('/api/commerce/orders','GET',undefined,'',401);await call('/admin/orders','GET',undefined,'',307);await call('/api/admin/commerce/orders','GET',undefined,client,403);await call('/api/admin/commerce/settings','PATCH',{},cookies.viewer,403);await call('/api/admin/commerce/orders?export=csv','GET',undefined,cookies.viewer,403);
 const settings={bank:{enabled:true,bank:'Isolated test bank',holder:'QA fixture',type:'Test only',number:'TEST-NOT-A-REAL-ACCOUNT',instructions:'Disposable test fixture'},pickupEnabled:true};
 const payload={items:[{productId:product,quantity:2}],method:'bank',fulfillment:'pickup'};
 await call('/api/commerce/orders','POST',payload,client,400);const key=randomUUID();
 await call('/api/commerce/orders','POST',payload,client,503,{'Idempotency-Key':key});await call('/api/admin/commerce/settings','PATCH',settings,admin);await call('/api/admin/commerce/settings','PATCH',settings,admin,403,{Origin:'https://evil.example'});
 const r=await call('/api/commerce/orders','POST',payload,client,201,{'Idempotency-Key':key});const order=(await r.json()).id;
 const replay=await call('/api/commerce/orders','POST',payload,client,200,{'Idempotency-Key':key});assert.equal((await replay.json()).id,order);
 await call('/api/commerce/orders','POST',{...payload,items:[{productId:product,quantity:1}]},client,409,{'Idempotency-Key':key});
 await call(`/api/commerce/orders/${order}`,'GET',undefined,cookies.customer2,404);await call(`/api/admin/commerce/orders/${order}/fulfillment`,'POST',{status:'preparing'},admin,409);
 const detail=await(await call(`/api/commerce/orders/${order}`,'GET',undefined,client)).json();assert.equal(Number(detail.total_minor),2469134);assert.equal(detail.items[0].title,'Isolated QA product');
 await pool.query("UPDATE products SET price=999,title='Changed after order' WHERE id=$1",[product]);const snapshots=await(await call(`/api/commerce/orders/${order}`,'GET',undefined,client)).json();assert.equal(Number(snapshots.total_minor),2469134);assert.equal(snapshots.items[0].title,'Isolated QA product');
 await call(`/api/admin/products/${product}/stock`,'POST',{delta:-2,reason:'Attempt to consume reserved units'},admin,409);
 const publicProduct=(await(await call('/api/catalog/products')).json()).find((p:{id:string})=>p.id===product);assert.equal(publicProduct.stock,1);
 const concurrent=await Promise.all([randomUUID(),randomUUID()].map(k=>fetch(base+'/api/commerce/orders',{method:'POST',headers:{Origin:origin,Cookie:client,'Content-Type':'application/json','Idempotency-Key':k},body:JSON.stringify({...payload,items:[{productId:product,quantity:1}]})})));assert.deepEqual(concurrent.map(r=>r.status).sort(),[201,409]);checks+=2;
 async function upload(id:string,ref:string,cookie=client,customOrigin=origin,bytes=Buffer.from('%PDF-1.4\nQA fixture')){return fetch(`${base}/api/commerce/orders/${id}/proof`,{method:'POST',headers:{Cookie:cookie,Origin:customOrigin,'X-Bank-Reference':ref,'Content-Type':'application/pdf'},body:bytes});}
 assert.equal((await upload(order,'QA-FORGED',client,'https://evil.example')).status,403);assert.equal((await upload(order,'QA-OTHER',cookies.customer2)).status,404);assert.equal((await upload(order,'QA-HTML',client,origin,Buffer.from('<svg/>'))).status,415);assert.equal((await upload(order,'QA-BIG',client,origin,Buffer.alloc(5242881))).status,413);checks+=4;
 const bankref=`TEST-${randomUUID()}`;assert.equal((await upload(order,bankref)).status,201);checks++;
 const withProof=await(await call(`/api/commerce/orders/${order}`,'GET',undefined,client)).json();const proof=withProof.proofs[0].id;await call(`/api/commerce/orders/${order}/proof?id=${proof}`,'GET',undefined,cookies.customer2,404);const downloaded=await call(`/api/commerce/orders/${order}/proof?id=${proof}`,'GET',undefined,client);assert.equal(downloaded.headers.get('x-content-type-options'),'nosniff');assert.equal(await downloaded.text(),'%PDF-1.4\nQA fixture');
 const review={decision:'approve',reason:'Abono confirmado en banco de prueba',reference:bankref};await call(`/api/admin/commerce/orders/${order}/review`,'POST',review,cookies.viewer,403);
 const reviews=await Promise.all([1,2].map(()=>fetch(`${base}/api/admin/commerce/orders/${order}/review`,{method:'POST',headers:{Origin:origin,Cookie:admin,'Content-Type':'application/json'},body:JSON.stringify(review)})));assert.deepEqual(reviews.map(r=>r.status).sort(),[200,409]);checks+=2;
 const paid=await(await call(`/api/commerce/orders/${order}`,'GET',undefined,client)).json();assert.equal(paid.payment_status,'paid');assert.equal(paid.reservation_status,'consumed');const stock=(await pool.query('SELECT stock,reserved_stock FROM products WHERE id=$1',[product])).rows[0];assert.equal(stock.stock,1);assert.equal(stock.reserved_stock,1);assert.equal((await pool.query('SELECT count(*)::int AS n FROM inventory_movements WHERE product_id=$1',[product])).rows[0].n,1);
 for(const status of ['preparing','ready','completed'])await call(`/api/admin/commerce/orders/${order}/fulfillment`,'POST',{status},admin);
 const summary=await(await call('/api/admin/commerce/summary','GET',undefined,admin)).json();assert.equal(Number(summary.paid_minor),2469134);
 await pool.query("UPDATE orders SET expires_at=now()-interval '1 minute' WHERE reservation_status='active'");execFileSync(process.execPath,['--import','tsx','scripts/expire-reservations.ts'],{env:process.env,stdio:'pipe'});assert.equal((await pool.query('SELECT reserved_stock FROM products WHERE id=$1',[product])).rows[0].reserved_stock,0);execFileSync(process.execPath,['--import','tsx','scripts/expire-reservations.ts'],{env:process.env,stdio:'pipe'});
 await call(`/api/admin/commerce/orders/${order}/review`,'POST',{decision:'refund',reason:'Devolución realizada fuera del sistema de prueba',reference:'TEST-REFUND-'+randomUUID()},admin);await call(`/api/admin/commerce/orders/${order}/review`,'POST',{decision:'refund',reason:'No duplicar devoluciones',reference:'TEST-REFUND-'+randomUUID()},admin,409);
 await call('/api/payments/bold','POST',{},'',503);
 await call('/api/admin/commerce/orders?export=csv','GET',undefined,admin);
 await pool.end();console.log(`Orders HTTP/real PostgreSQL: ${checks} assertions passed (ownership, CSRF, snapshots, idempotency, concurrency, private proofs, dual approvers, fulfillment, accounting, refund and scheduled expiry).`);
}
main().catch(e=>{console.error(e instanceof Error?e.message:'Order integration failed');process.exitCode=1;});
