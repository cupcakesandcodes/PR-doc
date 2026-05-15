-- PRDoc Database Schema
-- Run this in the Supabase SQL editor

-- ── Organizations ──────────────────────────────────────────────────────────
create table if not exists organizations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  github_org  text unique not null,
  created_at  timestamptz default now()
);

-- ── Users ──────────────────────────────────────────────────────────────────
create table if not exists users (
  id              uuid primary key references auth.users on delete cascade,
  org_id          uuid references organizations(id),
  github_username text,
  email           text,
  created_at      timestamptz default now()
);

-- ── Repositories ────────────────────────────────────────────────────────────
create table if not exists repositories (
  id                    uuid primary key default gen_random_uuid(),
  org_id                uuid references organizations(id) on delete cascade,
  github_repo_id        bigint unique not null,
  code_repo_full_name   text not null,
  docs_repo_full_name   text not null,
  installation_id       bigint not null,
  created_at            timestamptz default now()
);

-- ── Drafts ──────────────────────────────────────────────────────────────────
create type draft_status as enum (
  'PROCESSING',
  'REVIEW_READY',
  'APPROVED',
  'REJECTED',
  'PR_OPENED',
  'SKIPPED_TOO_LARGE',
  'NO_CHANGE',
  'FAILED'
);

create table if not exists drafts (
  id                    uuid primary key default gen_random_uuid(),
  repo_id               uuid references repositories(id) on delete cascade,
  code_pr_url           text not null,
  code_pr_number        integer not null,
  doc_file_path         text not null,
  original_content      text not null default '',
  ai_generated_content  text not null default '',
  file_sha              text,
  status                draft_status not null default 'PROCESSING',
  rejection_reason      text,
  docs_pr_url           text,
  created_at            timestamptz default now()
);

-- Index for fast lookups by PR URL (idempotency check)
create index if not exists idx_drafts_code_pr_url on drafts(code_pr_url);
create index if not exists idx_drafts_repo_id_status on drafts(repo_id, status);

-- ── Row Level Security ───────────────────────────────────────────────────────
alter table organizations enable row level security;
alter table users enable row level security;
alter table repositories enable row level security;
alter table drafts enable row level security;

-- Users can only see their own org
create policy "org_isolation_organizations"
  on organizations for all
  using (
    id = (select org_id from users where id = auth.uid())
  );

create policy "org_isolation_users"
  on users for all
  using (org_id = (select org_id from users where id = auth.uid()));

create policy "org_isolation_repositories"
  on repositories for all
  using (org_id = (select org_id from users where id = auth.uid()));

create policy "org_isolation_drafts"
  on drafts for all
  using (
    repo_id in (
      select id from repositories
      where org_id = (select org_id from users where id = auth.uid())
    )
  );
