-- FormCraft DimmCode - Schema Supabase/PostgreSQL
-- Execute este arquivo no SQL Editor do Supabase antes de rodar o app.

create extension if not exists "pgcrypto";

-- Tipos
do $$ begin
  create type public.user_role as enum ('creator', 'responder', 'super_admin');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.form_status as enum ('draft', 'published', 'closed', 'archived');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.question_type as enum ('short_answer', 'paragraph', 'multiple_choice', 'checkboxes', 'dropdown');
exception when duplicate_object then null;
end $$;

-- Perfis sincronizados com auth.users
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  email text unique,
  avatar_url text,
  provider text default 'google',
  role public.user_role not null default 'creator',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.forms (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 180),
  description text,
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  creator_id uuid not null references public.users(id) on delete cascade,
  status public.form_status not null default 'draft',
  theme_text text,
  theme_image_url text,
  allow_one_response_per_user boolean not null default true,
  require_login_to_respond boolean not null default true,
  constraint require_login_when_single_response check (not allow_one_response_per_user or require_login_to_respond),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.form_sessions (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.forms(id) on delete cascade,
  title text not null default 'Sessão',
  description text,
  order_index integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.forms(id) on delete cascade,
  session_id uuid not null references public.form_sessions(id) on delete cascade,
  type public.question_type not null default 'short_answer',
  text text not null,
  description text,
  required boolean not null default false,
  order_index integer not null default 0,
  validation_rules jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  label text not null,
  value text not null,
  order_index integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.responses (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.forms(id) on delete cascade,
  user_id uuid references public.users(id) on delete set null,
  respondent_name text,
  respondent_email text,
  submitted_at timestamptz not null default now(),
  consent_accepted boolean not null default false,
  consent_accepted_at timestamptz,
  ip_address text,
  user_agent text
);

create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  response_id uuid not null references public.responses(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  value_text text,
  value_json jsonb,
  created_at timestamptz not null default now(),
  unique(response_id, question_id)
);

-- Índices
create index if not exists idx_forms_creator on public.forms(creator_id);
create index if not exists idx_forms_slug on public.forms(slug);
create index if not exists idx_sessions_form_order on public.form_sessions(form_id, order_index);
create index if not exists idx_questions_form_session_order on public.questions(form_id, session_id, order_index);
create index if not exists idx_options_question_order on public.question_options(question_id, order_index);
create index if not exists idx_responses_form_submitted on public.responses(form_id, submitted_at desc);
create index if not exists idx_answers_response on public.answers(response_id);
create index if not exists idx_answers_question on public.answers(question_id);

-- updated_at automático
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_users_updated_at on public.users;
create trigger set_users_updated_at before update on public.users for each row execute function public.set_updated_at();

drop trigger if exists set_forms_updated_at on public.forms;
create trigger set_forms_updated_at before update on public.forms for each row execute function public.set_updated_at();

drop trigger if exists set_sessions_updated_at on public.form_sessions;
create trigger set_sessions_updated_at before update on public.form_sessions for each row execute function public.set_updated_at();

drop trigger if exists set_questions_updated_at on public.questions;
create trigger set_questions_updated_at before update on public.questions for each row execute function public.set_updated_at();

drop trigger if exists set_options_updated_at on public.question_options;
create trigger set_options_updated_at before update on public.question_options for each row execute function public.set_updated_at();

-- Cria perfil automaticamente após login OAuth
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, name, email, avatar_url, provider, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.email,
    new.raw_user_meta_data->>'avatar_url',
    coalesce(new.app_metadata->>'provider', 'google'),
    'creator'
  )
  on conflict (id) do update set
    name = excluded.name,
    email = excluded.email,
    avatar_url = excluded.avatar_url,
    updated_at = now();
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Segurança: impedir duplicidade quando formulário exige uma resposta por usuário
create or replace function public.prevent_duplicate_response()
returns trigger as $$
declare
  one_response boolean;
  already_exists boolean;
begin
  select allow_one_response_per_user into one_response from public.forms where id = new.form_id;
  if one_response and new.user_id is not null then
    select exists(
      select 1 from public.responses
      where form_id = new.form_id and user_id = new.user_id
    ) into already_exists;

    if already_exists then
      raise exception 'Este usuário já respondeu este formulário.';
    end if;
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists prevent_duplicate_response_trigger on public.responses;
create trigger prevent_duplicate_response_trigger
  before insert on public.responses
  for each row execute function public.prevent_duplicate_response();

-- Row Level Security
alter table public.users enable row level security;
alter table public.forms enable row level security;
alter table public.form_sessions enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.responses enable row level security;
alter table public.answers enable row level security;

-- USERS
drop policy if exists "Usuário pode ler próprio perfil" on public.users;
create policy "Usuário pode ler próprio perfil" on public.users for select using (auth.uid() = id);
drop policy if exists "Usuário pode atualizar próprio perfil" on public.users;
create policy "Usuário pode atualizar próprio perfil" on public.users for update using (auth.uid() = id) with check (auth.uid() = id);

-- FORMS
drop policy if exists "Criador pode gerenciar próprios formulários" on public.forms;
create policy "Criador pode gerenciar próprios formulários" on public.forms for all using (auth.uid() = creator_id) with check (auth.uid() = creator_id);
drop policy if exists "Público pode ler formulários publicados" on public.forms;
create policy "Público pode ler formulários publicados" on public.forms for select using (status = 'published');

-- SESSIONS
drop policy if exists "Criador pode gerenciar sessões" on public.form_sessions;
create policy "Criador pode gerenciar sessões" on public.form_sessions for all using (
  exists(select 1 from public.forms f where f.id = form_id and f.creator_id = auth.uid())
) with check (
  exists(select 1 from public.forms f where f.id = form_id and f.creator_id = auth.uid())
);
drop policy if exists "Público pode ler sessões publicadas" on public.form_sessions;
create policy "Público pode ler sessões publicadas" on public.form_sessions for select using (
  exists(select 1 from public.forms f where f.id = form_id and f.status = 'published')
);

-- QUESTIONS
drop policy if exists "Criador pode gerenciar perguntas" on public.questions;
create policy "Criador pode gerenciar perguntas" on public.questions for all using (
  exists(select 1 from public.forms f where f.id = form_id and f.creator_id = auth.uid())
) with check (
  exists(select 1 from public.forms f where f.id = form_id and f.creator_id = auth.uid())
);
drop policy if exists "Público pode ler perguntas publicadas" on public.questions;
create policy "Público pode ler perguntas publicadas" on public.questions for select using (
  exists(select 1 from public.forms f where f.id = form_id and f.status = 'published')
);

-- OPTIONS
drop policy if exists "Criador pode gerenciar opções" on public.question_options;
create policy "Criador pode gerenciar opções" on public.question_options for all using (
  exists(
    select 1 from public.questions q
    join public.forms f on f.id = q.form_id
    where q.id = question_id and f.creator_id = auth.uid()
  )
) with check (
  exists(
    select 1 from public.questions q
    join public.forms f on f.id = q.form_id
    where q.id = question_id and f.creator_id = auth.uid()
  )
);
drop policy if exists "Público pode ler opções publicadas" on public.question_options;
create policy "Público pode ler opções publicadas" on public.question_options for select using (
  exists(
    select 1 from public.questions q
    join public.forms f on f.id = q.form_id
    where q.id = question_id and f.status = 'published'
  )
);

-- RESPONSES
drop policy if exists "Criador pode ler respostas dos próprios formulários" on public.responses;
create policy "Criador pode ler respostas dos próprios formulários" on public.responses for select using (
  exists(select 1 from public.forms f where f.id = form_id and f.creator_id = auth.uid())
);
drop policy if exists "Usuário autenticado pode inserir resposta em formulário publicado" on public.responses;
create policy "Usuário autenticado pode inserir resposta em formulário publicado" on public.responses for insert with check (
  exists(select 1 from public.forms f where f.id = form_id and f.status = 'published')
  and (user_id = auth.uid() or user_id is null)
  and consent_accepted = true
);

-- ANSWERS
drop policy if exists "Criador pode ler answers dos próprios formulários" on public.answers;
create policy "Criador pode ler answers dos próprios formulários" on public.answers for select using (
  exists(
    select 1 from public.responses r
    join public.forms f on f.id = r.form_id
    where r.id = response_id and f.creator_id = auth.uid()
  )
);
drop policy if exists "Usuário pode inserir answers da própria resposta" on public.answers;
create policy "Usuário pode inserir answers da própria resposta" on public.answers for insert with check (
  exists(
    select 1 from public.responses r
    where r.id = response_id and (r.user_id = auth.uid() or r.user_id is null)
  )
);

-- Observação:
-- As rotas server-side usam SUPABASE_SERVICE_ROLE_KEY para ações sensíveis.
-- Nunca exponha a SERVICE_ROLE_KEY no navegador.

-- Grants para API Supabase/PostgREST
-- As permissões reais continuam sendo controladas pelas policies RLS acima.
grant usage on schema public to anon, authenticated;
grant select on public.forms, public.form_sessions, public.questions, public.question_options to anon, authenticated;
grant select, insert, update, delete on public.users, public.forms, public.form_sessions, public.questions, public.question_options, public.responses, public.answers to authenticated;
grant insert on public.responses, public.answers to anon;
