-- Cupons de parceiro, checkouts antes do pagamento, ping de atividade e view de repasses.

create table if not exists public.cupons (
  codigo text primary key check (codigo = upper(codigo) and codigo ~ '^[A-Z0-9]{3,20}$'),
  parceiro text not null,
  comissao_pct int not null default 30 check (comissao_pct between 0 and 100),
  ativo boolean not null default true,
  contato text,
  criado_em timestamptz not null default now()
);
alter table public.cupons enable row level security;
-- O jogo so precisa saber se o cupom existe e de quem e. Contato e comissao nao saem.
create or replace function public.validar_cupom(c text)
returns table (codigo text, parceiro text)
language sql security definer stable set search_path = public as $$
  select codigo, parceiro from public.cupons
  where ativo and codigo = upper(regexp_replace(coalesce(c,''), '[^A-Za-z0-9]', '', 'g'))
  limit 1;
$$;
grant execute on function public.validar_cupom(text) to anon, authenticated;

-- Checkout aberto: grava o cupom ANTES de ir ao Mercado Pago, para a atribuicao nao depender do webhook.
create table if not exists public.checkouts (
  pref_id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  cupom text,
  valor int not null,
  criado_em timestamptz not null default now()
);
alter table public.checkouts enable row level security;

alter table public.pagamentos add column if not exists pref_id text;
alter table public.pagamentos add column if not exists criado_em timestamptz not null default now();

-- Ping diario: so prova que alguem bateu no banco (contra a pausa do plano gratuito).
create table if not exists public.sistema (
  chave text primary key,
  valor text,
  atualizado_em timestamptz not null default now()
);
alter table public.sistema enable row level security;
create or replace function public.registrar_ping()
returns timestamptz language sql security definer volatile set search_path = public as $$
  insert into public.sistema (chave, valor) values ('ping', 'vercel-cron')
  on conflict (chave) do update set atualizado_em = now()
  returning atualizado_em;
$$;
grant execute on function public.registrar_ping() to anon, authenticated;

-- Relatorio de repasse por parceiro (so pelo painel/SQL; sem acesso pelo jogo).
create or replace view public.repasses as
  select c.codigo, c.parceiro, c.comissao_pct,
    count(p.id) filter (where p.status = 'approved') as vendas,
    coalesce(sum(p.valor) filter (where p.status = 'approved'), 0) as bruto_centavos,
    round(coalesce(sum(p.valor) filter (where p.status = 'approved'), 0) * c.comissao_pct / 100.0) as repasse_centavos,
    (select count(*) from public.checkouts k where k.cupom = c.codigo) as checkouts_abertos
  from public.cupons c
  left join public.pagamentos p on p.cupom = c.codigo
  group by c.codigo, c.parceiro, c.comissao_pct;
revoke all on public.repasses from anon, authenticated;
