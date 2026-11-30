-- Diagnóstico de Governança — Polímata
-- Banco dedicado (projeto polimata-diagnostico, sa-east-1).
-- Princípio: nada é legível ou gravável pelo público. Só a Edge Function
-- "enviar" (service role) grava; só administradores com MFA (aal2) leem.

create extension if not exists pgcrypto;

-- Quem pode ver as respostas (área restrita)
create table public.administradores (
  email text primary key check (email = lower(email)),
  criado_em timestamptz not null default now()
);

-- Respostas do diagnóstico
create table public.diagnosticos (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  versao text not null,
  perfil jsonb not null,
  respostas jsonb not null,
  resultado_cliente jsonb not null,
  relatorio_interno jsonb not null,
  consentimento_em timestamptz not null,
  status text not null default 'novo'
    check (status in ('novo','contatado','devolutiva','proposta','cliente','descartado')),
  anotacoes text,
  -- LGPD: contatos que não viram cliente são apagados após 12 meses
  apagar_apos date not null default (current_date + interval '12 months')
);
create index diagnosticos_criado_em_idx on public.diagnosticos (criado_em desc);

-- Controle de envios por origem (anti-abuso). Guarda só hash, nunca o IP.
create table public.envios_controle (
  id bigint generated always as identity primary key,
  origem_hash text not null,
  criado_em timestamptz not null default now()
);
create index envios_controle_idx on public.envios_controle (origem_hash, criado_em desc);

-- RLS em tudo
alter table public.administradores enable row level security;
alter table public.diagnosticos enable row level security;
alter table public.envios_controle enable row level security;

-- Público (anon) e usuários comuns não têm nenhum privilégio direto
revoke all on public.administradores from anon, authenticated;
revoke all on public.diagnosticos from anon, authenticated;
revoke all on public.envios_controle from anon, authenticated;

-- Função auxiliar: o usuário logado é administrador E passou pelo 2º fator?
create or replace function public.eh_admin_com_mfa()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'aal') = 'aal2', false)
     and exists (
       select 1 from public.administradores a
       where a.email = lower(auth.jwt() ->> 'email')
     );
$$;
revoke all on function public.eh_admin_com_mfa() from public, anon;
grant execute on function public.eh_admin_com_mfa() to authenticated;

-- Administrador pode ler, atualizar status/anotações e apagar (pedido do titular)
grant select, delete on public.diagnosticos to authenticated;
grant update (status, anotacoes) on public.diagnosticos to authenticated;

create policy "admin le" on public.diagnosticos
  for select to authenticated using (public.eh_admin_com_mfa());
create policy "admin atualiza" on public.diagnosticos
  for update to authenticated using (public.eh_admin_com_mfa()) with check (public.eh_admin_com_mfa());
create policy "admin apaga" on public.diagnosticos
  for delete to authenticated using (public.eh_admin_com_mfa());

-- Retenção: apaga vencidos que não viraram cliente, e o controle anti-abuso após 2 dias
create or replace function public.aplicar_retencao()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.diagnosticos where apagar_apos < current_date and status <> 'cliente';
  delete from public.envios_controle where criado_em < now() - interval '2 days';
$$;
revoke all on function public.aplicar_retencao() from public, anon, authenticated;

insert into public.administradores (email) values ('juliana@polimatagrc.com.br');
