// Toque diario no banco para o Supabase nao pausar o projeto por inatividade.
// Chamado pelo cron do Vercel (vercel.json). Grava a hora em public.sistema via RPC.
const URL = 'https://jyncmnjhcfznznggcxef.supabase.co/rest/v1/rpc/registrar_ping';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp5bmNtbmpoY2Z6bnpuZ2djeGVmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2NTUzNzYsImV4cCI6MjExMTIzMTM3Nn0.s2roaFeUBbKxdatLoI8-ZD3DezGP851W1MouSzHv9xk';

module.exports = async (req, res) => {
  try {
    const r = await fetch(URL, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: '{}' });
    const corpo = await r.text();
    res.status(r.ok ? 200 : 502).json({ ok: r.ok, status: r.status, em: corpo });
  } catch (e) {
    res.status(502).json({ ok: false, erro: String(e && e.message || e) });
  }
};
