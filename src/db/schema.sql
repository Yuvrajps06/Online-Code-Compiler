create table if not exists submissions (
  id text primary key,
  language text not null,
  source_code text not null,
  stdin text not null default '',
  time_limit_ms integer not null,
  memory_limit_mb integer not null,
  status text not null check (status in ('queued', 'running', 'completed', 'error')),
  stdout text,
  stderr text,
  exit_code integer,
  execution_time_ms integer,
  memory_used_kb integer,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists submissions_status_idx on submissions(status);
create index if not exists submissions_created_at_idx on submissions(created_at);
