// Banco de mentira (PGlite) com as migrações de verdade, para testar as regras dos parceiros sem tocar no Supabase.
// Precisa do pacote @electric-sql/pglite no NODE_PATH. Sozinho: node testes/ferramentas/banco-parceiros.cjs
const { PGlite } = require('@electric-sql/pglite'), fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '../..');
async function banco() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key default gen_random_uuid(), email text unique);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true),'')::uuid $$;
    grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated;
    create table profiles (user_id uuid primary key references auth.users(id) on delete cascade, passe boolean default false, passe_em timestamptz, criado_em timestamptz default now());
    create table pagamentos (id bigint generated always as identity primary key, user_id uuid references auth.users(id) on delete set null, mp_payment_id text unique, status text, valor int, cupom text);
    alter table profiles enable row level security; alter table pagamentos enable row level security;`);
  for (const f of fs.readdirSync(R + '/supabase/migrations').sort()) await db.exec(fs.readFileSync(R + '/supabase/migrations/' + f, 'utf8'));
  // roda como o site roda: papel anon ou authenticated, com a conta no lugar certo
  const como = async (uid, sql, par = []) => db.transaction(async t => {
    await t.query("select set_config('app.uid', $1, true)", [uid || '']); await t.exec(`set local role ${uid ? 'authenticated' : 'anon'}`);
    return (await t.query(sql, par)).rows;
  });
  const rpc = async (uid, nome, a = {}) => { const k = Object.keys(a); return (await como(uid, `select ${nome}(${k.map((x, i) => `${x} => $${i + 1}`).join(',')}) r`, k.map(x => a[x])))[0].r; };
  const conta = async email => (await db.query('insert into auth.users (email) values ($1) returning id', [email])).rows[0].id;
  let n = 0;
  // venda como o webhook grava (upsert por mp_payment_id); dias = há quantos dias foi aprovada
  const venda = async (cupom, { status = 'approved', dias = 0, uid = null, id = 'mp' + (++n), valor = 5900 } = {}) => {
    await db.query(`insert into pagamentos (user_id, mp_payment_id, status, valor, cupom) values ($1,$2,$3,$4,$5) on conflict (mp_payment_id) do update set status = excluded.status, valor = excluded.valor, cupom = excluded.cupom`, [uid, id, status, valor, cupom]);
    if (dias) await db.query(`update pagamentos set aprovado_em = now() - ($2 || ' days')::interval where mp_payment_id = $1`, [id, String(dias)]); return id;
  };
  return { db, como, rpc, conta, venda };
}
module.exports = { banco };
const FICHA = { nome: 'João', sobrenome: 'Silva', instagram: 'https://www.instagram.com/joaofc/?hl=pt', tiktok: '@joao.fc', pix_tipo: 'email', pix_chave: 'joao@teste.test', cupom: 'joaofc', aceite: true };
module.exports.FICHA = FICHA;
if (require.main === module) (async () => {
  let f = 0, t = 0; const ok = (n, c, x) => { t++; if (!c) { f++; console.log('FALHOU', n, JSON.stringify(x)); } else console.log('ok    ', n); };
  const { db, como, rpc, conta, venda } = await banco();
  const chefe = await conta('chefe@teste.test'), joao = await conta('joao@teste.test'), ana = await conta('ana@teste.test'), fa = await conta('fa@teste.test');
  await db.query('insert into gestores (user_id) values ($1)', [chefe]);
  const nega = async (n, p) => { let e = null; try { await p; } catch (x) { e = x; } ok(n, e && /permission denied/.test(e.message), e && e.message); };
  for (const tab of ['parceiros', 'gestores', 'repasses_pagos', 'visitas_cupom']) { await nega(`visitante não lê ${tab}`, como(null, `select * from ${tab}`)); await nega(`conta comum não lê ${tab}`, como(joao, `select * from ${tab}`)); await nega(`conta comum não escreve em ${tab}`, como(joao, `delete from ${tab}`)); }
  for (const fn of ['parceiro_meu()', "parceiro_inscrever('{}')", 'gestao_parceiros()', "gestao_pagar(1,1)"]) await nega(`visitante não chama ${fn}`, como(null, `select ${fn}`));
  await nega('conta comum não chama números de outro', como(joao, 'select parceiro_numeros(1)')); await nega('conta comum não chama eh_gestor', como(joao, 'select eh_gestor()'));
  for (const [k, v, e] of [['nome', '', 'nome'], ['pix_chave', 'x', 'pix'], ['pix_tipo', 'cartao', 'pix'], ['cupom', 'a!', 'cupom'], ['aceite', false, 'aceite']]) { const r = await rpc(joao, 'parceiro_inscrever', { d: { ...FICHA, [k]: v } }); ok(`inscrição recusa ${k} ruim`, r.erro === e, r); }
  ok('inscrição pede uma rede', (await rpc(joao, 'parceiro_inscrever', { d: { ...FICHA, instagram: '', tiktok: ' ' } })).erro === 'rede');
  ok('inscrição entra', (await rpc(joao, 'parceiro_inscrever', { d: FICHA })).ok);
  ok('cupom pedido fica reservado', await rpc(null, 'cupom_livre', { c: 'JOAOFC' }) === false && await rpc(null, 'cupom_livre', { c: 'OUTRO' }) === true);
  ok('outro não pega o mesmo cupom', (await rpc(ana, 'parceiro_inscrever', { d: { ...FICHA, nome: 'Ana' } })).erro === 'cupom_em_uso');
  ok('pode corrigir a própria inscrição', (await rpc(joao, 'parceiro_inscrever', { d: { ...FICHA, sobrenome: 'Souza' } })).ok);
  ok('pendente não tem números', (await rpc(joao, 'parceiro_meu')).status === 'pendente');
  ok('cupom pendente não vale na compra', (await como(null, "select * from validar_cupom('JOAOFC')")).length === 0);
  ok('conta comum não aprova', (await rpc(joao, 'gestao_decidir', { pid: 1, acao: 'aprovar' })).erro === 'sem_acesso'); ok('conta comum não vê a gestão', (await rpc(joao, 'gestao_parceiros')).erro === 'sem_acesso');
  let g = (await rpc(chefe, 'gestao_parceiros')).parceiros; ok('gestor vê a ficha com perfil limpo', g.length === 1 && g[0].instagram === 'joaofc' && g[0].tiktok === 'joao.fc' && g[0].sobrenome === 'Souza', g);
  const pid = g[0].id; ok('gestor aprova', (await rpc(chefe, 'gestao_decidir', { pid, acao: 'aprovar' })).ok); ok('aprovar duas vezes não faz nada', (await rpc(chefe, 'gestao_decidir', { pid, acao: 'aprovar' })).erro === 'acao_invalida');
  ok('cupom passa a valer', (await como(null, "select * from validar_cupom('joaofc')"))[0].codigo === 'JOAOFC');
  await rpc(null, 'registrar_visita', { c: 'JOAOFC' }); await rpc(null, 'registrar_visita', { c: 'JOAOFC' }); await rpc(null, 'registrar_visita', { c: 'NAOEXISTE' });
  await venda('JOAOFC', { dias: 40, uid: fa }); const dev = await venda('JOAOFC', { dias: 40 }); const nova = await venda('JOAOFC'); await venda('JOAOFC', { status: 'pending' }); await venda('JOAOFC', { uid: joao, dias: 40 }); await venda(null, { dias: 40 });
  let n = (await rpc(joao, 'parceiro_meu')).n; ok('números: visitas, vendas e valores', n.visitas === 2 && n.vendas === 4 && n.saldo === 3540 && n.em_espera === 1770 && n.fechado === 3540 && n.proximo === 3540 && n.comissao_total === 5310, n);
  ok('parceiro não recebe dado de comprador', !/fa@teste|user_id|mp\d/.test(JSON.stringify(await rpc(joao, 'parceiro_meu'))));
  await venda('JOAOFC', { id: dev, status: 'refunded' }); n = (await rpc(joao, 'parceiro_meu')).n; ok('venda devolvida sai da conta', n.saldo === 1770 && n.devolvidas === 1, n);
  await db.query("update cupons set comissao_pct = 10 where codigo = 'JOAOFC'"); n = (await rpc(joao, 'parceiro_meu')).n; ok('mudar o percentual não mexe no passado', n.saldo === 1770, n); await db.query("update cupons set comissao_pct = 30");
  ok('não marca mais do que o saldo', (await rpc(chefe, 'gestao_pagar', { pid, centavos: 1771 })).erro === 'saldo'); ok('conta comum não marca pagamento', (await rpc(joao, 'gestao_pagar', { pid, centavos: 1 })).erro === 'sem_acesso');
  ok('marca como pago', (await rpc(chefe, 'gestao_pagar', { pid, centavos: 1770, texto: 'Pix de teste' })).ok); ok('segundo toque não registra de novo', (await rpc(chefe, 'gestao_pagar', { pid, centavos: 1770 })).erro === 'saldo');
  n = (await rpc(joao, 'parceiro_meu')).n; ok('pago aparece para o parceiro', n.pago === 1770 && n.saldo === 0 && n.proximo === 0 && n.pagos.length === 1 && n.em_espera === 1770, n);
  await db.query("update pagamentos set status = 'refunded' where cupom = 'JOAOFC' and status = 'approved' and comissao > 0 and mp_payment_id <> $1", [nova]); n = (await rpc(joao, 'parceiro_meu')).n; ok('devolução depois de paga desconta do próximo', n.saldo === -1770 && n.proximo === 0, n);
  await rpc(chefe, 'gestao_decidir', { pid, acao: 'pausar' }); ok('pausado: cupom para de valer', (await como(null, "select * from validar_cupom('JOAOFC')")).length === 0); await rpc(chefe, 'gestao_decidir', { pid, acao: 'reativar' }); ok('reativado: cupom volta', (await como(null, "select * from validar_cupom('JOAOFC')")).length === 1);
  await rpc(joao, 'parceiro_pix', { tipo: 'cpf', chave: '123.456.789-09' }); ok('gestor é avisado de Pix trocado', (await rpc(chefe, 'gestao_parceiros')).parceiros[0].pix_trocado === true);
  await rpc(ana, 'parceiro_inscrever', { d: { ...FICHA, nome: 'Ana', cupom: 'ANAFC' } }); const pa = (await rpc(chefe, 'gestao_parceiros')).parceiros.find(x => x.nome === 'Ana').id; await rpc(chefe, 'gestao_decidir', { pid: pa, acao: 'recusar', texto: 'Perfil fechado' });
  const an = await rpc(ana, 'parceiro_meu'); ok('recusado: Pix apagado e recado aparece', an.status === 'recusado' && an.pix_chave === null && an.recado === 'Perfil fechado', an); ok('recusado pode tentar de novo', (await rpc(ana, 'parceiro_inscrever', { d: { ...FICHA, nome: 'Ana', cupom: 'ANAFC' } })).ok);
  await db.query('delete from auth.users where id = $1', [joao]); ok('conta apagada não apaga o histórico', (await rpc(chefe, 'gestao_parceiros')).parceiros.some(x => x.cupom === 'JOAOFC' && x.sem_conta));
  console.log(`${f} falhas em ${t}`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
