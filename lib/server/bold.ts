import 'server-only';
import { boldHeaders } from '../bold-contract';
export { boldEvent, boldHeaders, verifyBoldSignature } from '../bold-contract';

export const BOLD_BASE_URL = 'https://api.online.payments.bold.co';
export type BoldMode = 'test' | 'prod';

export function boldConfig() {
  const mode = process.env.BOLD_MODE;
  const validMode = mode === 'test' || mode === 'prod' ? mode : '';
  return {
    mode: validMode as BoldMode | '',
    enabled: Boolean(validMode && process.env.BOLD_IDENTITY_KEY),
    identityKey: process.env.BOLD_IDENTITY_KEY || '',
    webhookSecret: process.env.BOLD_WEBHOOK_SECRET || '',
  };
}

export async function boldRequest(path: string, init: RequestInit = {}) {
  const config = boldConfig();
  if (!config.enabled) throw new Error('Bold is not configured');
  const response = await fetch(`${BOLD_BASE_URL}${path}`, {
    ...init,
    headers: { ...boldHeaders(config.identityKey), ...(init.headers || {}) },
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });
  const text = await response.text();
  let payload: unknown = null;
  try { payload = text ? JSON.parse(text) : null; } catch { payload = { raw: text.slice(0, 500) }; }
  if (!response.ok) throw new Error(`Bold request failed (${response.status})`);
  return payload;
}

export function safeBoldResponse(input: unknown) {
  if (!input || typeof input !== 'object') return {};
  const value = input as Record<string, unknown>;
  const payload = value.payload && typeof value.payload === 'object' ? value.payload as Record<string, unknown> : value;
  const actions = payload.next_actions && typeof payload.next_actions === 'object' ? payload.next_actions as Record<string, unknown> : undefined;
  return {
    reference_id: typeof payload.reference_id === 'string' ? payload.reference_id : undefined,
    transaction_id: typeof payload.transaction_id === 'string' ? payload.transaction_id : undefined,
    status: typeof payload.status === 'string' ? payload.status : undefined,
    next_actions: actions && {
      redirect_url: typeof actions.redirect_url === 'string' ? actions.redirect_url : undefined,
      redirect_method: actions.redirect_method === 'GET' || actions.redirect_method === 'POST' ? actions.redirect_method : undefined,
    },
    payment_link: typeof payload.url === 'string' ? payload.url : typeof payload.payment_link === 'string' ? payload.payment_link : undefined,
  };
}
