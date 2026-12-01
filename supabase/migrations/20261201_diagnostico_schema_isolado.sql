-- Diagnóstico de Governança (produto comercial da Polímata)
--
-- Vive num schema próprio, "diagnostico", separado de tudo que é financeiro.
-- O schema NÃO é exposto pela API do Supabase: nem anon nem authenticated têm
-- qualquer acesso. Só as Edge Functions diagnostico-publico e diagnostico-admin
-- chegam aqui, por conexão direta ao banco, e cada uma valida o que pode fazer:
--   - publico: abre um convite válido e grava UMA resposta por convite;
--   - admin:   exige login, e-mail de administrador e 2º fator (aal2).
-- RLS ligado em todas as tabelas, sem políticas: defesa extra caso o schema
-- algum dia seja exposto por engano.

create schema if not exists diagnostico;
revoke all on schema diagnostico from public, anon, authenticated;

create table diagnostico.administradores (
  email text primary key check (email = lower(email)),
  criado_em timestamptz not null default now()
);

-- Convite: o link só funciona para quem a Polímata enviou.
-- Guarda-se apenas o hash do código; o código em si só existe no link.
create table diagnostico.convites (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  criado_em timestamptz not null default now(),
  criado_por text not null,
  expira_em timestamptz not null,
  usado_em timestamptz,
  cancelado_em timestamptz,
  contato_nome text,
  contato_email text,
  empresa text,
  observacao text
);

create table diagnostico.respostas (
  id uuid primary key default gen_random_uuid(),
  convite_id uuid not null unique references diagnostico.convites(id) on delete cascade,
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
  -- LGPD: quem não vira cliente é apagado após 12 meses
  apagar_apos date not null default (current_date + interval '12 months')
);
create index respostas_criado_em_idx on diagnostico.respostas (criado_em desc);

-- Anti-abuso: só o hash da origem, nunca o IP. Apagado após 2 dias.
create table diagnostico.envios_controle (
  id bigint generated always as identity primary key,
  origem_hash text not null,
  criado_em timestamptz not null default now()
);
create index envios_controle_idx on diagnostico.envios_controle (origem_hash, criado_em desc);

alter table diagnostico.administradores enable row level security;
alter table diagnostico.convites enable row level security;
alter table diagnostico.respostas enable row level security;
alter table diagnostico.envios_controle enable row level security;

revoke all on all tables in schema diagnostico from public, anon, authenticated;
revoke all on all sequences in schema diagnostico from public, anon, authenticated;
alter default privileges in schema diagnostico revoke all on tables from public, anon, authenticated;

-- Retenção LGPD, chamada pela função admin a cada consulta
create or replace function diagnostico.aplicar_retencao()
returns void
language sql
set search_path = ''
as $$
  delete from diagnostico.respostas
   where apagar_apos < current_date and status <> 'cliente';
  -- convites nunca usados e vencidos há mais de 30 dias
  delete from diagnostico.convites c
   where c.usado_em is null and c.expira_em < now() - interval '30 days';
  delete from diagnostico.envios_controle
   where criado_em < now() - interval '2 days';
$$;
revoke all on function diagnostico.aplicar_retencao() from public, anon, authenticated;

insert into diagnostico.administradores (email) values ('juliana@polimatagrc.com.br');
