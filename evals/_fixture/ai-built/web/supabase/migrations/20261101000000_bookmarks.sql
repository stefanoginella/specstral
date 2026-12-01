-- The synced bookmarks of each user.
create table public.bookmarks (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id),
  url text not null,
  title text,
  created_at timestamptz not null default now()
);

create index bookmarks_user_id on public.bookmarks (user_id);
