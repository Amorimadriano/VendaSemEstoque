import assert from 'node:assert/strict';
import test from 'node:test';
import { notifyPaidPartnerOrder } from '../services/purchaseEmail';
import { partnerOrderSchema } from '../lib/partner';

test('only sends pending paid sale alerts, retries provider failures with the same key', async (t) => {
  const order = partnerOrderSchema.parse({
    id: 'adee6d0f-1ea7-4a46-822d-8be8cb663d58', product_id: '7190bc02-8230-4bdf-af68-e954ed313503',
    partner_id: '58a9eb87-3556-44e1-9791-5a7196295c29', receipt_token: '978ba0d0-908a-4ad0-859b-2e6d03a5461f',
    product_name: 'Caneca', total_cents: 8990, commission_bps: 1000, commission_cents: 899,
    buyer: { name: 'Cliente Teste', email: 'cliente@example.com', phone: '11999999999', address: 'Rua de Teste, 123',
      postal_code: '01001000', city: 'São Paulo', state: 'SP' }, status: 'PENDING', fulfillment_status: 'UNFULFILLED',
    tracking_code: null, preference_id: null, checkout_url: null, paid_cents: 0, refunded_cents: 0, earned_commission_cents: 0,
    created_at: '2026-11-24T15:00:00Z', expires_at: '2026-11-24T15:30:00Z',
  });
  const env = { RESEND_API_KEY: 'test', PURCHASE_EMAIL_FROM: 'loja@example.com',
    SUPABASE_URL: 'https://email-test.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'test' };
  const previous = { ...process.env };
  Object.assign(process.env, env);
  t.after(() => Object.keys(env).forEach(k => { if (previous[k] === undefined) delete process.env[k]; else process.env[k] = previous[k]; }));
  let pending = true, paid = false;
  const keys: (string | null)[] = [];
  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init), url = new URL(req.url);
    if (url.hostname === 'email-test.supabase.co') {
      if (req.method === 'GET') {
        assert.equal(url.searchParams.get('status'), 'eq.PAID');
        assert.equal(url.searchParams.get('purchase_email_pending'), 'eq.true');
        return Response.json(pending && paid ? [{ id: order.id }] : []);
      }
      assert.deepEqual(await req.json(), { purchase_email_pending: false });
      pending = false;
      return new Response(null, { status: 204 });
    }
    assert.equal(req.url, 'https://api.resend.com/emails');
    const body = await req.json();
    assert.deepEqual(body.to, ['amorim.adriano83@gmail.com']);
    assert.match(body.text, /Cliente Teste[\s\S]+Caneca[\s\S]+89,90/);
    assert.ok(!body.text.includes(order.buyer.email));
    keys.push(req.headers.get('Idempotency-Key'));
    return keys.length === 1 ? new Response(null, { status: 503 }) : Response.json({ id: 'mail-id' });
  });
  await notifyPaidPartnerOrder(order);
  assert.equal(keys.length, 0);
  paid = true;
  await assert.rejects(notifyPaidPartnerOrder(order), /HTTP 503/);
  assert.ok(pending);
  await notifyPaidPartnerOrder(order);
  await notifyPaidPartnerOrder(order);
  assert.deepEqual(keys, [`purchase/${order.id}`, `purchase/${order.id}`]);
});
