import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { minorUnits, csvCell } from '../lib/payments';
import { boldEvent, boldHeaders, verifyBoldSignature } from '../lib/bold-contract';
test('COP decimal pricing is converted exactly and bounded', () => {
 assert.equal(minorUnits('12345.67'),1234567);
 for(const value of ['1.001','-1','0','90071992547409.92','abc']) assert.throws(()=>minorUnits(value));
});
test('Bold authorization and webhook signature follow the official contract',()=>{
 assert.equal(boldHeaders('identity').Authorization,'x-api-key identity');
 const raw='{"id":"e4f8c1b9-3d02-4a7c-8e51-f672a9b3d0e4"}';
 const signature=createHmac('sha256','secret').update(Buffer.from(raw).toString('base64')).digest('hex');
 assert.equal(verifyBoldSignature(raw,signature,'secret'),true);
 assert.equal(verifyBoldSignature(raw,signature.toUpperCase(),'secret'),true);
 assert.equal(verifyBoldSignature(raw,'0'.repeat(signature.length),'secret'),false);
});
test('Bold CloudEvent validates reference, COP amount, subject and event type',()=>{
 const event={id:'e4f8c1b9-3d02-4a7c-8e51-f672a9b3d0e4',type:'SALE_APPROVED',subject:'TX-1',source:'/payments',spec_version:'1.0',time:1761060600000000000,data:{payment_id:'TX-1',amount:{currency:'COP',total:123400},metadata:{reference:'EP-1'}}};
 assert.deepEqual(boldEvent(event),{id:event.id,type:event.type,subject:event.subject,reference:'EP-1',amount:123400,currency:'COP',paymentId:'TX-1'});
 assert.throws(()=>boldEvent({...event,data:{...event.data,amount:{currency:'USD',total:123400}}}));
 assert.throws(()=>boldEvent({...event,type:'UNKNOWN'}));
 assert.throws(()=>boldEvent({...event,subject:'TX-2'}));
});
test('CSV protects spreadsheet formulas and quotes',()=>{
 assert.equal(csvCell('=cmd'), '"\'=cmd"'); assert.equal(csvCell('a"b'),'"a""b"');
});
