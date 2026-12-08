-- ============================================================================
-- J&J · Two minds. One workspace.
-- Complete schema, triggers, RPCs, RLS policies and storage setup.
--
-- Run this file in the Supabase SQL editor (or `supabase db push`) on a fresh
-- project. It is idempotent enough to be re-run while you are iterating.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Core identity
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text not null default 'Member',
  avatar_url text,
  title text,
  bio text,
  accent_color text not null default '#9B87F5',
  github_username text,
  last_seen_at timestamptz,
  preferences jsonb not null default jsonb_build_object(
    'notifications', jsonb_build_object(
      'messages', true,
      'projects', true,
      'tasks', true,
      'files', true,
      'github', true,
      'calendar', true
    ),
    'appearance', jsonb_build_object(
      'accent', 'purple',
      'density', 'comfortable',
      'reduceMotion', false
    )
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspaces (
  id text primary key default ('ws_' || replace(gen_random_uuid()::text, '-', '')),
  name text not null,
  tagline text not null default 'Two minds. One workspace.',
  owner_id uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  id text primary key default ('mem_' || replace(gen_random_uuid()::text, '-', '')),
  workspace_id text not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create table if not exists public.invitations (
  id text primary key default ('inv_' || replace(gen_random_uuid()::text, '-', '')),
  workspace_id text not null references public.workspaces (id) on delete cascade,
  email text not null,
  role text not null default 'member' check (role in ('owner', 'member')),
  token text not null unique,
  invited_by uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Work
-- ---------------------------------------------------------------------------

create table if not exists public.projects (
  id text primary key default ('prj_' || replace(gen_random_uuid()::text, '-', '')),
  workspace_id text not null references public.workspaces (id) on delete cascade,
  name text not null,
  description text not null default '',
  status text not null default 'planning' check (status in ('planning', 'in_progress', 'on_hold', 'completed')),
  repo_full_name text,
  color text not null default '#9B87F5',
  progress integer not null default 0 check (progress between 0 and 100),
  archived boolean not null default false,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.milestones (
  id text primary key default ('ms_' || replace(gen_random_uuid()::text, '-', '')),
  project_id text not null references public.projects (id) on delete cascade,
  workspace_id text not null references public.workspaces (id) on delete cascade,
  title text not null,
  due_date timestamptz,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id text primary key default ('task_' || replace(gen_random_uuid()::text, '-', '')),
  workspace_id text not null references public.workspaces (id) on delete cascade,
  project_id text references public.projects (id) on delete set null,
  title text not null,
  description text not null default '',
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'review', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  assignee_id uuid references public.profiles (id) on delete set null,
  due_date timestamptz,
  position double precision not null default 0,
  created_by uuid not null references public.profiles (id),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subtasks (
  id text primary key default ('sub_' || replace(gen_random_uuid()::text, '-', '')),
  task_id text not null references public.tasks (id) on delete cascade,
  -- Denormalised by trigger so realtime filters and member policies are simple.
  workspace_id text references public.workspaces (id) on delete cascade,
  title text not null,
  completed boolean not null default false,
  position double precision not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.folders (
  id text primary key default ('fld_' || replace(gen_random_uuid()::text, '-', '')),
  workspace_id text not null references public.workspaces (id) on delete cascade,
  name text not null,
  parent_id text references public.folders (id) on delete set null,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table if not exists public.shared_files (
  id text primary key default ('file_' || replace(gen_random_uuid()::text, '-', '')),
  workspace_id text not null references public.workspaces (id) on delete cascade,
  folder_id text references public.folders (id) on delete set null,
  project_id text references public.projects (id) on delete set null,
  name text not null,
  mime_type text not null default 'application/octet-stream',
  size bigint not null default 0,
  storage_path text not null,
  uploaded_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table if not exists public.code_snippets (
  id text primary key default ('snip_' || replace(gen_random_uuid()::text, '-', '')),
  workspace_id text not null references public.workspaces (id) on delete cascade,
  project_id text references public.projects (id) on delete set null,
  title text not null,
  description text not null default '',
  language text not null default 'typescript',
  code text not null default '',
  created_by uuid not null references public.profiles (id),
  updated_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.calendar_events (
  id text primary key default ('evt_' || replace(gen_random_uuid()::text, '-', '')),
  workspace_id text not null references public.workspaces (id) on delete cascade,
  project_id text references public.projects (id) on delete set null,
  title text not null,
  description text not null default '',
  start_at timestamptz not null,
  end_at timestamptz not null,
  all_day boolean not null default false,
  location text,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notes (
  id text primary key default ('note_' || replace(gen_random_uuid()::text, '-', '')),
  workspace_id text not null references public.workspaces (id) on delete cascade,
  project_id text references public.projects (id) on delete cascade,
  title text not null,
  body text not null default '',
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_comments (
  id text primary key default ('cmt_' || replace(gen_random_uuid()::text, '-', '')),
  workspace_id text not null references public.workspaces (id) on delete cascade,
  project_id text not null references public.projects (id) on delete cascade,
  author_id uuid not null references public.profiles (id),
  body text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Conversation
-- ---------------------------------------------------------------------------

create table if not exists public.conversations (
  id text primary key default ('conv_' || replace(gen_random_uuid()::text, '-', '')),
  workspace_id text not null references public.workspaces (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (workspace_id)
);

create table if not exists public.messages (
  id text primary key default ('msg_' || replace(gen_random_uuid()::text, '-', '')),
  conversation_id text not null references public.conversations (id) on delete cascade,
  workspace_id text not null references public.workspaces (id) on delete cascade,
  sender_id uuid not null references public.profiles (id),
  body text not null default '',
  reply_to_id text references public.messages (id) on delete set null,
  edited_at timestamptz,
  deleted_at timestamptz,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.message_attachments (
  id text primary key default ('att_' || replace(gen_random_uuid()::text, '-', '')),
  message_id text not null references public.messages (id) on delete cascade,
  workspace_id text not null references public.workspaces (id) on delete cascade,
  file_name text not null,
  file_size bigint not null default 0,
  mime_type text not null default 'application/octet-stream',
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Notifications & activity
-- ---------------------------------------------------------------------------

create table if not exists public.notifications (
  id text primary key default ('ntf_' || replace(gen_random_uuid()::text, '-', '')),
  workspace_id text not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  entity_type text,
  entity_id text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id text primary key default ('act_' || replace(gen_random_uuid()::text, '-', '')),
  workspace_id text not null references public.workspaces (id) on delete cascade,
  actor_id uuid not null references public.profiles (id),
  type text not null,
  entity_type text not null,
  entity_id text,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- GitHub
-- ---------------------------------------------------------------------------

create table if not exists public.repositories (
  id text primary key default ('repo_' || replace(gen_random_uuid()::text, '-', '')),
  workspace_id text not null references public.workspaces (id) on delete cascade,
  full_name text not null,
  name text not null,
  description text,
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  default_branch text not null default 'main',
  html_url text not null,
  language text,
  stars integer not null default 0,
  open_issues integer not null default 0,
  added_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (workspace_id, full_name)
);

create table if not exists public.github_connections (
  id text primary key default ('gh_' || replace(gen_random_uuid()::text, '-', '')),
  workspace_id text not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  github_username text not null,
  avatar_url text,
  scopes text[] not null default '{}',
  connected_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

-- Server-only token store. RLS is enabled with no policies: only the
-- service-role edge function can read or write this table.
create table if not exists public.github_tokens (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  access_token text not null,
  scopes text[] not null default '{}',
  github_username text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.github_tokens enable row level security;
revoke all on table public.github_tokens from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists idx_members_workspace on public.workspace_members (workspace_id);
create index if not exists idx_members_user on public.workspace_members (user_id);
create index if not exists idx_invitations_workspace on public.invitations (workspace_id);
create index if not exists idx_invitations_token on public.invitations (token) where status = 'pending';
create index if not exists idx_projects_workspace on public.projects (workspace_id, updated_at desc);
create index if not exists idx_milestones_project on public.milestones (project_id);
create index if not exists idx_tasks_workspace on public.tasks (workspace_id, status, position);
create index if not exists idx_tasks_project on public.tasks (project_id);
create index if not exists idx_subtasks_task on public.subtasks (task_id, position);
create index if not exists idx_subtasks_workspace on public.subtasks (workspace_id);
create index if not exists idx_folders_workspace on public.folders (workspace_id);
create index if not exists idx_files_workspace on public.shared_files (workspace_id, created_at desc);
create index if not exists idx_files_project on public.shared_files (project_id);
create index if not exists idx_snippets_workspace on public.code_snippets (workspace_id, updated_at desc);
create index if not exists idx_events_workspace on public.calendar_events (workspace_id, start_at);
create index if not exists idx_notes_project on public.notes (project_id);
create index if not exists idx_comments_project on public.project_comments (project_id, created_at);
create index if not exists idx_messages_conversation on public.messages (conversation_id, created_at);
create index if not exists idx_messages_workspace on public.messages (workspace_id, created_at desc);
create index if not exists idx_attachments_message on public.message_attachments (message_id);
create index if not exists idx_notifications_user on public.notifications (user_id, created_at desc);
create index if not exists idx_activity_workspace on public.activity_logs (workspace_id, created_at desc);
create index if not exists idx_repositories_workspace on public.repositories (workspace_id);
create index if not exists idx_github_connections_workspace on public.github_connections (workspace_id);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

drop trigger if exists trg_profiles_touch on public.profiles;
create trigger trg_profiles_touch before update on public.profiles
for each row execute function public.touch_updated_at();

drop trigger if exists trg_workspaces_touch on public.workspaces;
create trigger trg_workspaces_touch before update on public.workspaces
for each row execute function public.touch_updated_at();

drop trigger if exists trg_projects_touch on public.projects;
create trigger trg_projects_touch before update on public.projects
for each row execute function public.touch_updated_at();

drop trigger if exists trg_tasks_touch on public.tasks;
create trigger trg_tasks_touch before update on public.tasks
for each row execute function public.touch_updated_at();

drop trigger if exists trg_snippets_touch on public.code_snippets;
create trigger trg_snippets_touch before update on public.code_snippets
for each row execute function public.touch_updated_at();

drop trigger if exists trg_events_touch on public.calendar_events;
create trigger trg_events_touch before update on public.calendar_events
for each row execute function public.touch_updated_at();

drop trigger if exists trg_notes_touch on public.notes;
create trigger trg_notes_touch before update on public.notes
for each row execute function public.touch_updated_at();

create or replace function public.set_subtask_workspace()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.workspace_id is null then
    select workspace_id into new.workspace_id from public.tasks where id = new.task_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_subtasks_workspace on public.subtasks;
create trigger trg_subtasks_workspace before insert or update of task_id on public.subtasks
for each row execute function public.set_subtask_workspace();

-- The profile row is the bridge between auth.users and the workspace.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      split_part(coalesce(new.email, 'member'), '@', 1)
    )
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Ensure existing users (for example the owner created before this migration)
-- have profiles.
insert into public.profiles (id, email, display_name)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(nullif(u.raw_user_meta_data ->> 'display_name', ''), split_part(coalesce(u.email, 'member'), '@', 1))
from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Access helpers (security definer avoids recursive RLS evaluation)
-- ---------------------------------------------------------------------------

create or replace function public.is_workspace_member(p_workspace_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = p_workspace_id and user_id = auth.uid()
  );
$$;

create or replace function public.is_workspace_owner(p_workspace_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = p_workspace_id and user_id = auth.uid() and role = 'owner'
  );
$$;

create or replace function public.shares_workspace(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.workspace_members mine
    join public.workspace_members theirs on theirs.workspace_id = mine.workspace_id
    where mine.user_id = auth.uid() and theirs.user_id = p_user_id
  );
$$;

create or replace function public.is_message_member(p_message_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.messages m
    where m.id = p_message_id and public.is_workspace_member(m.workspace_id)
  );
$$;

-- ---------------------------------------------------------------------------
-- Invitation RPCs
-- ---------------------------------------------------------------------------

create or replace function public.invitation_preview(p_token text)
returns table (email text, workspace_name text)
language sql
stable
security definer
set search_path = public
as $$
  select i.email, w.name
  from public.invitations i
  join public.workspaces w on w.id = i.workspace_id
  where i.token = p_token and i.status = 'pending'
  limit 1;
$$;

grant execute on function public.invitation_preview(text) to anon, authenticated;

create or replace function public.accept_invitation(p_token text)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  invite record;
  member_count integer;
  current_uid uuid := auth.uid();
  current_email text;
begin
  if current_uid is null then
    return false;
  end if;

  select email into current_email from auth.users where id = current_uid;

  select * into invite
  from public.invitations
  where token = p_token and status = 'pending'
  for update;

  if not found then
    return false;
  end if;

  if lower(invite.email) <> lower(coalesce(current_email, '')) then
    return false;
  end if;

  select count(*) into member_count
  from public.workspace_members
  where workspace_id = invite.workspace_id;

  if member_count >= 2 then
    return false;
  end if;

  insert into public.profiles (id, email, display_name)
  values (
    current_uid,
    coalesce(current_email, invite.email),
    split_part(coalesce(current_email, invite.email), '@', 1)
  )
  on conflict (id) do nothing;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (invite.workspace_id, current_uid, invite.role)
  on conflict (workspace_id, user_id) do nothing;

  update public.invitations
  set status = 'accepted', accepted_at = now()
  where id = invite.id;

  insert into public.conversations (workspace_id)
  values (invite.workspace_id)
  on conflict (workspace_id) do nothing;

  return true;
end;
$$;

grant execute on function public.accept_invitation(text) to authenticated;

-- Run this once from the SQL editor after creating the owner's auth user.
-- It is intentionally not executable by anon or authenticated clients.
create or replace function public.bootstrap_workspace(
  p_owner_email text,
  p_name text default 'J&J Studio',
  p_tagline text default 'Two minds. One workspace.'
)
returns text
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  owner uuid;
  new_workspace text;
begin
  select id into owner from auth.users where lower(email) = lower(p_owner_email) limit 1;
  if owner is null then
    raise exception 'No auth user exists for %', p_owner_email;
  end if;

  insert into public.profiles (id, email, display_name)
  select u.id, coalesce(u.email, ''), coalesce(nullif(u.raw_user_meta_data ->> 'display_name', ''), split_part(u.email, '@', 1))
  from auth.users u where u.id = owner
  on conflict (id) do nothing;

  select wm.workspace_id into new_workspace
  from public.workspace_members wm
  where wm.user_id = owner
  limit 1;

  if new_workspace is null then
    insert into public.workspaces (name, tagline, owner_id)
    values (p_name, p_tagline, owner)
    returning id into new_workspace;

    insert into public.workspace_members (workspace_id, user_id, role)
    values (new_workspace, owner, 'owner');
  end if;

  insert into public.conversations (workspace_id)
  values (new_workspace)
  on conflict (workspace_id) do nothing;

  return new_workspace;
end;
$$;

revoke all on function public.bootstrap_workspace(text, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.invitations enable row level security;
alter table public.projects enable row level security;
alter table public.milestones enable row level security;
alter table public.tasks enable row level security;
alter table public.subtasks enable row level security;
alter table public.folders enable row level security;
alter table public.shared_files enable row level security;
alter table public.code_snippets enable row level security;
alter table public.calendar_events enable row level security;
alter table public.notes enable row level security;
alter table public.project_comments enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.message_attachments enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;
alter table public.repositories enable row level security;
alter table public.github_connections enable row level security;

-- Profiles ------------------------------------------------------------------
drop policy if exists "profiles: read shared workspace" on public.profiles;
create policy "profiles: read shared workspace" on public.profiles
for select to authenticated
using (id = auth.uid() or public.shares_workspace(id));

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles
for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

-- Workspaces ----------------------------------------------------------------
drop policy if exists "workspaces: members read" on public.workspaces;
create policy "workspaces: members read" on public.workspaces
for select to authenticated
using (public.is_workspace_member(id));

drop policy if exists "workspaces: members update" on public.workspaces;
create policy "workspaces: members update" on public.workspaces
for update to authenticated
using (public.is_workspace_member(id))
with check (public.is_workspace_member(id));

-- Members -------------------------------------------------------------------
drop policy if exists "members: read own workspace" on public.workspace_members;
create policy "members: read own workspace" on public.workspace_members
for select to authenticated
using (public.is_workspace_member(workspace_id) or user_id = auth.uid());

-- Invitations ---------------------------------------------------------------
drop policy if exists "invitations: members read" on public.invitations;
create policy "invitations: members read" on public.invitations
for select to authenticated
using (public.is_workspace_member(workspace_id));

drop policy if exists "invitations: members insert" on public.invitations;
create policy "invitations: members insert" on public.invitations
for insert to authenticated
with check (public.is_workspace_member(workspace_id) and invited_by = auth.uid());

drop policy if exists "invitations: members update" on public.invitations;
create policy "invitations: members update" on public.invitations
for update to authenticated
using (public.is_workspace_member(workspace_id))
with check (public.is_workspace_member(workspace_id));

drop policy if exists "invitations: members delete" on public.invitations;
create policy "invitations: members delete" on public.invitations
for delete to authenticated
using (public.is_workspace_member(workspace_id));

-- Standard workspace tables -------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'projects', 'milestones', 'tasks', 'folders', 'shared_files',
    'code_snippets', 'calendar_events', 'notes', 'project_comments',
    'conversations', 'messages', 'message_attachments', 'notifications',
    'activity_logs', 'repositories', 'github_connections'
  ]
  loop
    execute format('drop policy if exists "%s: members all" on public.%I', tbl, tbl);
    execute format(
      'create policy "%s: members all" on public.%I for all to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id))',
      tbl, tbl
    );
  end loop;
end;
$$;

-- Subtasks have no direct workspace_id in the client model; the trigger fills
-- it and access is derived from the parent task.
drop policy if exists "subtasks: members all" on public.subtasks;
create policy "subtasks: members all" on public.subtasks
for all to authenticated
using (
  public.is_workspace_member(workspace_id)
  or exists (
    select 1 from public.tasks t
    where t.id = subtasks.task_id and public.is_workspace_member(t.workspace_id)
  )
)
with check (
  public.is_workspace_member(workspace_id)
  or exists (
    select 1 from public.tasks t
    where t.id = subtasks.task_id and public.is_workspace_member(t.workspace_id)
  )
);

-- ---------------------------------------------------------------------------
-- Storage: private bucket for every shared file and message attachment
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'workspace-files',
  'workspace-files',
  false,
  26214400,
  null
)
on conflict (id) do update
  set public = false, file_size_limit = 26214400;

drop policy if exists "workspace-files: members read" on storage.objects;
create policy "workspace-files: members read" on storage.objects
for select to authenticated
using (
  bucket_id = 'workspace-files'
  and (storage.foldername(name))[1] in (
    select wm.workspace_id from public.workspace_members wm where wm.user_id = auth.uid()
  )
);

drop policy if exists "workspace-files: members insert" on storage.objects;
create policy "workspace-files: members insert" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'workspace-files'
  and (storage.foldername(name))[1] in (
    select wm.workspace_id from public.workspace_members wm where wm.user_id = auth.uid()
  )
);

drop policy if exists "workspace-files: members update" on storage.objects;
create policy "workspace-files: members update" on storage.objects
for update to authenticated
using (
  bucket_id = 'workspace-files'
  and (storage.foldername(name))[1] in (
    select wm.workspace_id from public.workspace_members wm where wm.user_id = auth.uid()
  )
)
with check (
  bucket_id = 'workspace-files'
  and (storage.foldername(name))[1] in (
    select wm.workspace_id from public.workspace_members wm where wm.user_id = auth.uid()
  )
);

drop policy if exists "workspace-files: members delete" on storage.objects;
create policy "workspace-files: members delete" on storage.objects
for delete to authenticated
using (
  bucket_id = 'workspace-files'
  and (storage.foldername(name))[1] in (
    select wm.workspace_id from public.workspace_members wm where wm.user_id = auth.uid()
  )
);

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles', 'workspaces', 'workspace_members', 'invitations',
    'projects', 'milestones', 'tasks', 'subtasks', 'folders', 'shared_files',
    'code_snippets', 'calendar_events', 'notes', 'project_comments',
    'conversations', 'messages', 'message_attachments', 'notifications',
    'activity_logs', 'repositories', 'github_connections'
  ]
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception
      when duplicate_object then null;
      when undefined_object then null;
    end;
  end loop;
end;
$$;

-- Realtime needs full row images so the client can refetch safely after
-- updates and deletes.
alter table public.messages replica identity full;
alter table public.notifications replica identity full;
