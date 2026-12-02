import { z } from 'zod';
import { formatBRL, PartnerError, type PartnerOrder } from '@/lib/partner';
import { getSupabase } from '@/lib/supabase';

export async function notifyPaidPartnerOrder(order: PartnerOrder) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.PURCHASE_EMAIL_FROM;
  if (!key && !from) {
    console.warn('[PurchaseEmail] Envio desativado: Resend não configurado.');
    return;
  }
  if (!key || !z.string().email().safeParse(from).success) {
    throw new PartnerError('Configure a chave do Resend e o e-mail remetente.', 503);
  }
  const db = getSupabase();
  const { data: pending, error } = await db.from('partner_orders').select('id')
    .eq('id', order.id).eq('status', 'PAID').eq('purchase_email_pending', true).maybeSingle();
  if (error) throw error;
  if (!pending) return;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `purchase/${order.id}` },
    body: JSON.stringify({
      from, to: ['amorim.adriano83@gmail.com'], subject: 'Compra confirmada — Venda sem estoque',
      text: `Comprador: ${order.buyer.name}\nProduto: ${order.product_name}\nValor: ${formatBRL(order.total_cents)}\nPedido: ${order.id}`,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new PartnerError(`Resend não aceitou o aviso de compra (HTTP ${response.status}).`, 502);
  z.object({ id: z.string().min(1) }).parse(await response.json());
  const { error: updateError } = await db.from('partner_orders').update({ purchase_email_pending: false }).eq('id', order.id);
  if (updateError) throw updateError;
}
