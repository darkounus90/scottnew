import { createHmac, timingSafeEqual } from 'node:crypto';

export type BoldEventType = 'SALE_APPROVED' | 'SALE_REJECTED' | 'VOID_APPROVED' | 'VOID_REJECTED';

export function boldHeaders(identityKey: string) {
  return { Authorization: `x-api-key ${identityKey}`, 'Content-Type': 'application/json', Accept: 'application/json' };
}

export function verifyBoldSignature(rawBody: string | Uint8Array, received: string | null, secret: string) {
  if (!received) return false;
  const encoded = Buffer.from(rawBody).toString('base64');
  const expected = createHmac('sha256', secret).update(encoded).digest('hex');
  const actual = Buffer.from(received.trim().toLowerCase(), 'utf8');
  const expectedBytes = Buffer.from(expected, 'utf8');
  return actual.length === expectedBytes.length && timingSafeEqual(actual, expectedBytes);
}

export function boldEvent(input: unknown) {
  if (!input || typeof input !== 'object') throw new Error('Invalid Bold event');
  const event = input as Record<string, unknown>;
  if (typeof event.id !== 'string' || !/^[0-9a-f-]{20,}$/i.test(event.id)) throw new Error('Invalid Bold event id');
  if (!['SALE_APPROVED', 'SALE_REJECTED', 'VOID_APPROVED', 'VOID_REJECTED'].includes(String(event.type))) throw new Error('Invalid Bold event type');
  if (typeof event.subject !== 'string' || !event.subject) throw new Error('Invalid Bold subject');
  if (event.spec_version !== '1.0' || typeof event.source !== 'string' || typeof event.data !== 'object' || !event.data) throw new Error('Invalid CloudEvent');
  const data = event.data as Record<string, unknown>;
  const amount = data.amount as Record<string, unknown> | undefined;
  const metadata = data.metadata as Record<string, unknown> | undefined;
  if (!amount || amount.currency !== 'COP' || !Number.isSafeInteger(amount.total) || Number(amount.total) <= 0) throw new Error('Invalid Bold amount');
  if (!metadata || typeof metadata.reference !== 'string' || !metadata.reference) throw new Error('Invalid Bold reference');
  if (data.payment_id !== event.subject) throw new Error('Bold subject mismatch');
  return { id: event.id, type: event.type as BoldEventType, subject: event.subject, reference: metadata.reference, amount: Number(amount.total), currency: 'COP', paymentId: String(data.payment_id) };
}
