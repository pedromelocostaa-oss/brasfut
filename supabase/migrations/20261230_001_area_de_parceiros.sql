-- Área de parceiros: inscrição, aprovação, visitas pelo link, comissão por venda e repasses pagos.
-- Nenhuma tabela é lida direto pelo navegador: RLS ligado, sem política, e tudo passa pelas funções abaixo.
-- Regras: comissão de 30% sobre o valor pago; a venda só conta para pagamento 7 dias depois de aprovada
-- (prazo de arrependimento do comprador); o que foi liberado num mês é pago até o dia 10 do mês seguinte.

-- Quem pode aprovar parceiro e marcar repasse. É pela conta (id), nunca pelo e-mail:
-- o cadastro do jogo não confirma e-mail, então e-mail sozinho não prova quem é a pessoa.
create table if not exists public.gestores (
  user_id uuid primary key references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now()
);
alter table public.gestores enable row level security;

create table if not exists public.parceiros (
  id bigint generated always as identity primary key,
  user_id uuid unique references auth.users(id) on delete set null,
  email text not null,
  nome text not null,
  sobrenome text not null,
  instagram text,
  tiktok text,
  youtube text,
  ideia text,
  pix_tipo text check (pix_tipo in ('cpf','cnpj','email','telefone','aleatoria')),
  pix_chave text,
  pix_em timestamptz,
  cupom_pedido text not null check (cupom_pedido ~ '^[A-Z0-9]{3,20}$'),
  cupom text unique references public.cupons(codigo),
  status text not null default 'pendente' check (status in ('pendente','aprovado','recusado','pausado')),
  recado text,
  aceite_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  decidido_em timestamptz
);
alter table public.parceiros enable row level security;
-- Dois pedidos abertos não podem disputar o mesmo cupom.
create unique index if not exists parceiros_cupom_pedido_aberto on public.parceiros (cupom_pedido) where status <> 'recusado';

create table if not exists public.repasses_pagos (
  id bigint generated always as identity primary key,
  parceiro_id bigint not null references public.parceiros(id),
  valor int not null check (valor > 0),
  nota text,
  pago_em timestamptz not null default now(),
  por uuid
);
alter table public.repasses_pagos enable row level security;
create index if not exists repasses_pagos_parceiro on public.repasses_pagos (parceiro_id);

-- Contagem de visitas pelo link: só um número por cupom por dia, sem nada de quem visitou.
create table if not exists public.visitas_cupom (
  cupom text not null references public.cupons(codigo) on delete cascade,
  dia date not null,
  n int not null default 0,
  primary key (cupom, dia)
);
alter table public.visitas_cupom enable row level security;

revoke all on public.gestores, public.parceiros, public.repasses_pagos, public.visitas_cupom from anon, authenticated;

-- A comissão é gravada na venda na hora em que ela é aprovada. Mudar o percentual depois não mexe no passado.
alter table public.pagamentos add column if not exists aprovado_em timestamptz;
alter table public.pagamentos add column if not exists comissao int;
create index if not exists pagamentos_cupom on public.pagamentos (cupom);

create or replace function public.marca_comissao() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'approved' and new.aprovado_em is null then
    new.aprovado_em := now();
    if new.cupom is not null then
      select case when exists (select 1 from parceiros p where p.cupom = c.codigo and p.user_id = new.user_id)
                  then 0 else round(new.valor * c.comissao_pct / 100.0)::int end  -- compra do próprio parceiro não gera comissão
        into new.comissao from cupons c where c.codigo = new.cupom;
    end if;
  end if;
  return new;
exception when others then
  return new;  -- a conta do parceiro nunca pode impedir o registro de uma venda
end $$;
drop trigger if exists pagamentos_comissao on public.pagamentos;
create trigger pagamentos_comissao before insert or update on public.pagamentos
  for each row execute function public.marca_comissao();
update public.pagamentos set status = status where status = 'approved' and aprovado_em is null;

-- ---------- ajudantes internos ----------
create or replace function public.eh_gestor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from gestores where user_id = auth.uid());
$$;

create or replace function public.limpa_perfil(t text) returns text
language sql immutable set search_path = public as $$
  -- aceita @nome, nome ou o endereço do perfil; guarda só o nome
  select nullif(left(regexp_replace(
    regexp_replace(regexp_replace(trim(coalesce(t,'')), '^(https?://)?([a-z]+\.)?(instagram|tiktok|youtube)\.com/(c/|channel/|user/)?', '', 'i'), '[/?#].*$', ''),
    '[^A-Za-z0-9._-]', '', 'g'), 60), '');
$$;

-- Números de um parceiro, em centavos. Usada pelo painel dele e pelo do gestor.
create or replace function public.parceiro_numeros(pid bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  cod text; hoje timestamp := now() at time zone 'America/Sao_Paulo';
  ini date := date_trunc('month', hoje)::date;
  pago bigint; fechado bigint; liberado bigint; espera bigint; prox bigint; dia date; r jsonb;
begin
  select cupom into cod from parceiros where id = pid;
  select coalesce(sum(valor),0) into pago from repasses_pagos where parceiro_id = pid;
  select coalesce(sum(comissao) filter (where lib < ini),0), coalesce(sum(comissao) filter (where lib <= hoje),0),
         coalesce(sum(comissao) filter (where lib > hoje),0)
    into fechado, liberado, espera
    from (select comissao, (aprovado_em at time zone 'America/Sao_Paulo') + interval '7 days' lib
          from pagamentos where cupom = cod and status = 'approved') v;
  -- mês fechado ainda não pago vence no dia 10 deste mês; se já foi pago, o próximo é o que liberou neste mês
  if fechado - pago > 0 then prox := fechado - pago; dia := ini + 9;
  else prox := greatest(liberado - pago, 0); dia := (ini + interval '1 month')::date + 9; end if;
  select jsonb_build_object(
    'visitas', (select coalesce(sum(n),0) from visitas_cupom where cupom = cod),
    'visitas_mes', (select coalesce(sum(n),0) from visitas_cupom where cupom = cod and visitas_cupom.dia >= ini),
    'abriram', (select count(distinct coalesce(user_id::text, pref_id)) from checkouts where cupom = cod),
    'vendas', count(*) filter (where status = 'approved'),
    'vendas_mes', count(*) filter (where status = 'approved' and ap >= ini),
    'comissao_mes', coalesce(sum(comissao) filter (where status = 'approved' and ap >= ini),0),
    'devolvidas', count(*) filter (where status in ('refunded','charged_back')),
    'comissao_total', liberado + espera, 'em_espera', espera, 'saldo', liberado - pago,
    'proximo', prox, 'proximo_dia', dia, 'fechado', greatest(fechado - pago, 0), 'pago', pago,
    'meses', (select coalesce(jsonb_agg(m order by m->>'mes' desc),'[]') from (
        select jsonb_build_object('mes', to_char(aprovado_em at time zone 'America/Sao_Paulo','YYYY-MM'),
          'vendas', count(*), 'comissao', coalesce(sum(comissao),0)) m
        from pagamentos where cupom = cod and status = 'approved'
        group by to_char(aprovado_em at time zone 'America/Sao_Paulo','YYYY-MM')) x),
    'pagos', (select coalesce(jsonb_agg(jsonb_build_object('valor', valor, 'em', pago_em, 'nota', nota) order by pago_em desc),'[]')
        from repasses_pagos where parceiro_id = pid)
  ) into r from (select *, aprovado_em at time zone 'America/Sao_Paulo' ap from pagamentos where cupom = cod) p;
  return r;
end $$;

-- ---------- o que o site chama sem conta ----------
create or replace function public.cupom_livre(c text) returns boolean
language sql stable security definer set search_path = public as $$
  select c ~ '^[A-Z0-9]{3,20}$'
    and not exists (select 1 from cupons where codigo = c)
    and not exists (select 1 from parceiros where cupom_pedido = c and status <> 'recusado');
$$;

create or replace function public.registrar_visita(c text) returns void
language sql volatile security definer set search_path = public as $$
  insert into visitas_cupom (cupom, dia, n)
  select codigo, (now() at time zone 'America/Sao_Paulo')::date, 1 from cupons
  where ativo and codigo = upper(regexp_replace(coalesce(c,''), '[^A-Za-z0-9]', '', 'g'))
  on conflict (cupom, dia) do update set n = visitas_cupom.n + 1;
$$;

-- ---------- o que o parceiro chama ----------
create or replace function public.parceiro_inscrever(d jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  u uuid := auth.uid(); atual parceiros; cod text := upper(regexp_replace(coalesce(d->>'cupom',''), '[^A-Za-z0-9]', '', 'g'));
  ig text := limpa_perfil(d->>'instagram'); tt text := limpa_perfil(d->>'tiktok'); yt text := limpa_perfil(d->>'youtube');
  nom text := left(trim(coalesce(d->>'nome','')),60); sob text := left(trim(coalesce(d->>'sobrenome','')),80);
  chave text := left(trim(coalesce(d->>'pix_chave','')),140); tipo text := d->>'pix_tipo'; mail text;
begin
  if u is null then return '{"erro":"nao_logado"}'; end if;
  if nom = '' or sob = '' then return '{"erro":"nome"}'; end if;
  if ig is null and tt is null and yt is null then return '{"erro":"rede"}'; end if;
  if not pix_valido(tipo, chave) then return '{"erro":"pix"}'; end if;
  if cod !~ '^[A-Z0-9]{3,20}$' then return '{"erro":"cupom"}'; end if;
  if coalesce((d->>'aceite')::boolean, false) is not true then return '{"erro":"aceite"}'; end if;
  select * into atual from parceiros where user_id = u;
  if atual.status in ('aprovado','pausado') then return '{"erro":"ja_parceiro"}'; end if;
  if not cupom_livre(cod) and not (atual.id is not null and atual.status = 'pendente' and atual.cupom_pedido = cod) then return '{"erro":"cupom_em_uso"}'; end if;
  select email into mail from auth.users where id = u;
  insert into parceiros (user_id, email, nome, sobrenome, instagram, tiktok, youtube, ideia, pix_tipo, pix_chave, pix_em, cupom_pedido)
  values (u, coalesce(mail,''), nom, sob, ig, tt, yt, nullif(left(trim(coalesce(d->>'ideia','')),600),''), tipo, chave, now(), cod)
  on conflict (user_id) do update set email = excluded.email, nome = excluded.nome, sobrenome = excluded.sobrenome,
    instagram = excluded.instagram, tiktok = excluded.tiktok, youtube = excluded.youtube, ideia = excluded.ideia,
    pix_tipo = excluded.pix_tipo, pix_chave = excluded.pix_chave, pix_em = now(), cupom_pedido = excluded.cupom_pedido,
    status = 'pendente', recado = null, decidido_em = null, aceite_em = now(), criado_em = now();
  return '{"ok":true}';
exception when unique_violation then return '{"erro":"cupom_em_uso"}';
end $$;

create or replace function public.pix_valido(tipo text, chave text) returns boolean
language sql immutable set search_path = public as $$
  select coalesce(case tipo
    when 'cpf' then regexp_replace(chave,'\D','','g') ~ '^\d{11}$'
    when 'cnpj' then regexp_replace(chave,'\D','','g') ~ '^\d{14}$'
    when 'telefone' then regexp_replace(chave,'\D','','g') ~ '^(55)?\d{10,11}$'
    when 'email' then chave ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    when 'aleatoria' then chave ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' end, false);
$$;

create or replace function public.parceiro_meu() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare p parceiros;
begin
  if auth.uid() is null then return '{"erro":"nao_logado"}'; end if;
  select * into p from parceiros where user_id = auth.uid();
  if p.id is null then return jsonb_build_object('status', null, 'gestor', eh_gestor()); end if;
  return jsonb_build_object('status', p.status, 'gestor', eh_gestor(), 'nome', p.nome, 'cupom', p.cupom, 'cupom_pedido', p.cupom_pedido,
    'recado', p.recado, 'pix_tipo', p.pix_tipo, 'pix_chave', p.pix_chave, 'criado_em', p.criado_em,
    'pct', (select comissao_pct from cupons where codigo = p.cupom),
    'n', case when p.cupom is not null then parceiro_numeros(p.id) end);
end $$;

create or replace function public.parceiro_pix(tipo text, chave text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
begin
  if auth.uid() is null then return '{"erro":"nao_logado"}'; end if;
  if not pix_valido(tipo, trim(coalesce(chave,''))) then return '{"erro":"pix"}'; end if;
  update parceiros set pix_tipo = tipo, pix_chave = left(trim(chave),140), pix_em = now() where user_id = auth.uid() and status <> 'recusado';
  if not found then return '{"erro":"nao_encontrado"}'; end if;
  return '{"ok":true}';
end $$;

-- ---------- o que só o gestor chama ----------
create or replace function public.gestao_parceiros() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not eh_gestor() then return '{"erro":"sem_acesso"}'; end if;
  return jsonb_build_object('parceiros', (select coalesce(jsonb_agg(to_jsonb(p) - 'user_id' || jsonb_build_object(
      'sem_conta', p.user_id is null,
      'pct', (select comissao_pct from cupons where codigo = p.cupom),
      'pix_trocado', p.decidido_em is not null and p.pix_em > p.decidido_em,
      'n', case when p.cupom is not null then parceiro_numeros(p.id) end) order by p.criado_em desc),'[]') from parceiros p));
end $$;

create or replace function public.gestao_decidir(pid bigint, acao text, cod text default null, texto text default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare p parceiros; c text;
begin
  if not eh_gestor() then return '{"erro":"sem_acesso"}'; end if;
  select * into p from parceiros where id = pid for update;
  if p.id is null then return '{"erro":"nao_encontrado"}'; end if;
  if acao = 'aprovar' and p.status = 'pendente' then
    c := upper(regexp_replace(coalesce(nullif(cod,''), p.cupom_pedido), '[^A-Za-z0-9]', '', 'g'));
    if c !~ '^[A-Z0-9]{3,20}$' then return '{"erro":"cupom"}'; end if;
    if c <> p.cupom_pedido and not cupom_livre(c) then return '{"erro":"cupom_em_uso"}'; end if;
    insert into cupons (codigo, parceiro, contato) values (c, p.nome || ' ' || p.sobrenome, coalesce('@' || coalesce(p.instagram, p.tiktok, p.youtube), p.email));
    update parceiros set status = 'aprovado', cupom = c, cupom_pedido = c, decidido_em = now(), recado = null where id = pid;
  elsif acao = 'recusar' and p.status = 'pendente' then
    -- quem não entrou não precisa ter Pix guardado aqui
    update parceiros set status = 'recusado', recado = nullif(left(trim(coalesce(texto,'')),300),''), decidido_em = now(), pix_tipo = null, pix_chave = null, pix_em = null where id = pid;
  elsif acao = 'pausar' and p.status = 'aprovado' then
    update cupons set ativo = false where codigo = p.cupom; update parceiros set status = 'pausado' where id = pid;
  elsif acao = 'reativar' and p.status = 'pausado' then
    update cupons set ativo = true where codigo = p.cupom; update parceiros set status = 'aprovado' where id = pid;
  else return '{"erro":"acao_invalida"}'; end if;
  return '{"ok":true}';
exception when unique_violation then return '{"erro":"cupom_em_uso"}';
end $$;

-- Só registra: o Pix é feito pelo Pedro no banco dele. Não deixa marcar mais do que o saldo liberado,
-- então tocar duas vezes não registra dois pagamentos.
create or replace function public.gestao_pagar(pid bigint, centavos int, texto text default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare saldo bigint;
begin
  if not eh_gestor() then return '{"erro":"sem_acesso"}'; end if;
  perform 1 from parceiros where id = pid for update;
  if not found then return '{"erro":"nao_encontrado"}'; end if;
  saldo := (parceiro_numeros(pid)->>'saldo')::bigint;
  if centavos is null or centavos <= 0 or centavos > saldo then return jsonb_build_object('erro', 'saldo', 'saldo', saldo); end if;
  insert into repasses_pagos (parceiro_id, valor, nota, por) values (pid, centavos, nullif(left(trim(coalesce(texto,'')),200),''), auth.uid());
  return '{"ok":true}';
end $$;

-- ---------- quem pode chamar o quê ----------
revoke execute on function public.marca_comissao(), public.eh_gestor(), public.limpa_perfil(text), public.pix_valido(text,text), public.parceiro_numeros(bigint),
  public.cupom_livre(text), public.registrar_visita(text), public.parceiro_inscrever(jsonb), public.parceiro_meu(), public.parceiro_pix(text,text),
  public.gestao_parceiros(), public.gestao_decidir(bigint,text,text,text), public.gestao_pagar(bigint,int,text) from public, anon, authenticated;
grant execute on function public.cupom_livre(text), public.registrar_visita(text) to anon, authenticated;
grant execute on function public.parceiro_inscrever(jsonb), public.parceiro_meu(), public.parceiro_pix(text,text),
  public.gestao_parceiros(), public.gestao_decidir(bigint,text,text,text), public.gestao_pagar(bigint,int,text) to authenticated;
