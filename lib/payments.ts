import { createHash, timingSafeEqual } from 'node:crypto';
export function minorUnits(value: string) {
 if(!/^\d+(\.\d{1,2})?$/.test(value)) throw new Error('Invalid price');
 const [whole, fraction='']=value.split('.'); const amount=BigInt(whole)*BigInt(100)+BigInt(fraction.padEnd(2,'0'));
 if(amount<=BigInt(0) || amount>BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Amount outside safe range');
 return Number(amount);
}
export const integritySignature=(reference:string,amount:number,expiry:string,secret:string)=>createHash('sha256').update(`${reference}${amount}COP${expiry}${secret}`).digest('hex');
export function verifyEvent(input:unknown,secret:string):boolean {
 try {
 const e=input as {data:unknown;timestamp:number;signature:{properties:string[];checksum:string}};
 if(!Number.isSafeInteger(e.timestamp)||!Array.isArray(e.signature.properties)||!e.signature.properties.length||e.signature.properties.length>30||!/^[a-f0-9]{64}$/i.test(e.signature.checksum)) return false;
 let text='';
 for(const path of e.signature.properties) {
 if(typeof path!=='string'||!/^transaction\.[a-z_]+$/.test(path)) return false;
 let value:unknown=e.data;
 for(const part of path.split('.')) { if(!value || typeof value!=='object'||!Object.hasOwn(value,part)) return false; value=(value as Record<string,unknown>)[part]; }
 if(typeof value!=='string'&&typeof value!=='number'&&typeof value!=='boolean') return false;
 text+=String(value);
 }
 const expected=createHash('sha256').update(text+e.timestamp+secret).digest();
 return timingSafeEqual(expected,Buffer.from(e.signature.checksum,'hex'));
 }catch{return false;}
}
export function csvCell(value:unknown){let s=String(value??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
