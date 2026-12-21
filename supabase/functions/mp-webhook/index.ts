import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Webhook do Mercado Pago. Recebe a notificacao, confere o pagamento na API do
// MP e, se aprovado, marca o passe do jogador. Sem JWT: quem chama e o MP.
const MP_TOKEN = Deno.env.get("MP_ACCESS_TOKEN");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const ok = () => new Response("ok", { status: 200 });
const svc = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "Content-Type": "application/json" };

Deno.serve(async (req) => {
  try {
    if (!MP_TOKEN) return ok();
    const url = new URL(req.url);
    let topic = url.searchParams.get("type") || url.searchParams.get("topic") || "";
    let id = url.searchParams.get("data.id") || url.searchParams.get("id") || "";
    if (req.method === "POST") {
      const b = await req.json().catch(() => ({} as any));
      topic = topic || b.type || b.action || "";
      id = id || (b.data && b.data.id) || b.id || "";
    }
    if (!id) return ok();
    if (topic && !String(topic).includes("payment")) return ok();

    const pr = await fetch(`https://api.mercadopago.com/v1/payments/${id}`, {
      headers: { Authorization: `Bearer ${MP_TOKEN}` },
    });
    if (!pr.ok) return ok();
    const pay = await pr.json();

    let uid: string | null = null;
    let cupom: string | null = null;
    try {
      const ref = JSON.parse(pay.external_reference || "{}");
      uid = ref.uid || null;
      cupom = ref.cupom || null;
    } catch (_) {
      uid = pay.external_reference || null;
    }
    // O checkout gravado antes do pagamento e a fonte da atribuicao; a referencia do MP so completa.
    const prefId = (pay.metadata && pay.metadata.preference_id) || pay.preference_id || null;
    if (prefId) {
      const kr = await fetch(`${SUPABASE_URL}/rest/v1/checkouts?select=user_id,cupom&pref_id=eq.${encodeURIComponent(String(prefId))}`, { headers: svc });
      const k = kr.ok ? (await kr.json().catch(() => []))[0] : null;
      if (k) { uid = uid || k.user_id || null; cupom = k.cupom || cupom; }
    }

    await fetch(`${SUPABASE_URL}/rest/v1/pagamentos?on_conflict=mp_payment_id`, {
      method: "POST",
      headers: { ...svc, Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        user_id: uid,
        mp_payment_id: String(id),
        status: pay.status,
        valor: Math.round((pay.transaction_amount || 0) * 100),
        cupom,
        pref_id: prefId ? String(prefId) : null,
      }),
    });

    if (pay.status === "approved" && uid) {
      await fetch(`${SUPABASE_URL}/rest/v1/profiles?on_conflict=user_id`, {
        method: "POST",
        headers: { ...svc, Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ user_id: uid, passe: true, passe_em: new Date().toISOString() }),
      });
    }
    return ok();
  } catch (_e) {
    return ok();
  }
});
