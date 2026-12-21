import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Cria a cobranca do Passe no Mercado Pago (Checkout Pro) e devolve o link.
// Requer usuario logado: valida o token da conta antes de cobrar.
const MP_TOKEN = Deno.env.get("MP_ACCESS_TOKEN");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const svc = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "Content-Type": "application/json" };
// Cupom so vale se existir e estiver ativo na tabela. Texto solto nao e atribuido a ninguem.
const normaliza = (c: unknown) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
async function cupomValido(c: string): Promise<{ codigo: string; parceiro: string } | null> {
  if (!c) return null;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/cupons?select=codigo,parceiro&ativo=is.true&codigo=eq.${encodeURIComponent(c)}`, { headers: svc });
  if (!r.ok) return null;
  const arr = await r.json().catch(() => []);
  return arr && arr[0] ? arr[0] : null;
}
const SITE = "https://prancheta-fc-one.vercel.app";
const PRECO = 59.0; // R$ 59,00

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (!MP_TOKEN) return json({ erro: "pagamento_nao_configurado" }, 503);

  const auth = req.headers.get("Authorization") || "";
  const uRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { Authorization: auth, apikey: ANON } });
  if (!uRes.ok) return json({ erro: "nao_logado" }, 401);
  const user = await uRes.json();
  const uid = user.id as string;
  const email = user.email as string | undefined;
  if (!uid) return json({ erro: "nao_logado" }, 401);

  const body = await req.json().catch(() => ({}));
  const pedido = normaliza(body.cupom);
  const valido = await cupomValido(pedido);
  if (pedido && !valido) return json({ erro: "cupom_invalido" }, 400);
  const cupom = valido ? valido.codigo : null;

  const pref = {
    items: [{ title: "Passe de Tecnico - Prancheta FC", quantity: 1, unit_price: PRECO, currency_id: "BRL" }],
    external_reference: JSON.stringify({ uid, cupom }),
    payer: email ? { email } : undefined,
    back_urls: {
      success: `${SITE}/jogar/?pago=1`,
      pending: `${SITE}/jogar/?pago=pendente`,
      failure: `${SITE}/jogar/?pago=falhou`,
    },
    auto_return: "approved",
    notification_url: `${SUPABASE_URL}/functions/v1/mp-webhook`,
    statement_descriptor: "PRANCHETA FC",
    metadata: { uid, cupom },
  };

  const mp = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: { Authorization: `Bearer ${MP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(pref),
  });
  const data = await mp.json().catch(() => ({}));
  if (!mp.ok) return json({ erro: "mercado_pago", detalhe: data }, 502);

  // Atribuicao gravada antes de sair para o pagamento: nao depende do webhook chegar.
  await fetch(`${SUPABASE_URL}/rest/v1/checkouts?on_conflict=pref_id`, {
    method: "POST",
    headers: { ...svc, Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ pref_id: String(data.id), user_id: uid, cupom, valor: Math.round(PRECO * 100) }),
  }).catch(() => {});

  return json({ ok: true, init_point: data.init_point, sandbox_init_point: data.sandbox_init_point, id: data.id, cupom, parceiro: valido ? valido.parceiro : null });
});
