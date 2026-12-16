-- ============================================================================
-- DIVERGENT · Initial schema
-- Supabase Postgres · Row Level Security · version 1.0.0
-- Apply with: supabase db push, or paste into the Supabase SQL editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Shared helpers
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- Profiles (+ settings) — one profile per authenticated user
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Learner' check (char_length(display_name) between 1 and 60),
  avatar_url text,
  preferred_language text not null default 'fa' check (preferred_language in ('fa', 'en')),
  learning_level text not null default 'B1' check (learning_level in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  daily_goal integer not null default 10 check (daily_goal between 1 and 100),
  pronunciation_accent text not null default 'us' check (pronunciation_accent in ('us', 'uk')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  speech_rate numeric(3, 2) not null default 1.0 check (speech_rate between 0.5 and 1.5),
  search_history_enabled boolean not null default true,
  notifications_enabled boolean not null default false,
  last_backup_at timestamptz,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Vocabulary
-- ----------------------------------------------------------------------------
create table if not exists public.vocabulary (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  word text not null check (char_length(word) between 1 and 120),
  normalized_word text not null check (char_length(normalized_word) between 1 and 120),
  phonetic text,
  meanings jsonb not null default '[]'::jsonb,
  translation text,
  personal_notes text,
  examples text[] not null default '{}',
  synonyms text[] not null default '{}',
  antonyms text[] not null default '{}',
  tags text[] not null default '{}',
  status text not null default 'new' check (status in ('new', 'learning', 'reviewing', 'familiar', 'mastered')),
  difficulty integer not null default 3 check (difficulty between 1 and 5),
  mastery_level integer not null default 0 check (mastery_level between 0 and 100),
  ease_factor numeric(4, 2) not null default 2.5 check (ease_factor between 1.3 and 5),
  interval_days integer not null default 0 check (interval_days >= 0),
  repetitions integer not null default 0 check (repetitions >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  next_review_at timestamptz,
  constraint vocabulary_user_word_unique unique (user_id, normalized_word),
  constraint vocabulary_id_user_unique unique (id, user_id)
);

create index if not exists vocabulary_user_created_idx on public.vocabulary (user_id, created_at desc);
create index if not exists vocabulary_user_status_idx on public.vocabulary (user_id, status);
create index if not exists vocabulary_user_next_review_idx on public.vocabulary (user_id, next_review_at);
create index if not exists vocabulary_tags_idx on public.vocabulary using gin (tags);

-- ----------------------------------------------------------------------------
-- Collections
-- ----------------------------------------------------------------------------
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  description text,
  icon text not null default 'book-open',
  color text not null default '#6558E8' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint collections_id_user_unique unique (id, user_id)
);

create unique index if not exists collections_user_title_unique on public.collections (user_id, lower(title));
create index if not exists collections_user_created_idx on public.collections (user_id, created_at desc);

create table if not exists public.collection_words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  collection_id uuid not null,
  vocabulary_id uuid not null,
  created_at timestamptz not null default now(),
  constraint collection_words_unique unique (user_id, collection_id, vocabulary_id),
  constraint collection_words_collection_fk foreign key (collection_id, user_id)
    references public.collections (id, user_id) on delete cascade,
  constraint collection_words_vocabulary_fk foreign key (vocabulary_id, user_id)
    references public.vocabulary (id, user_id) on delete cascade
);

create index if not exists collection_words_user_collection_idx on public.collection_words (user_id, collection_id);
create index if not exists collection_words_user_word_idx on public.collection_words (user_id, vocabulary_id);

-- ----------------------------------------------------------------------------
-- Flashcards
-- ----------------------------------------------------------------------------
create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  vocabulary_id uuid not null,
  card_type text not null check (card_type in ('en_fa', 'fa_en', 'word_definition', 'word_example', 'audio_word', 'fill_blank')),
  front text not null,
  back text not null,
  created_at timestamptz not null default now(),
  constraint flashcards_unique unique (user_id, vocabulary_id, card_type),
  constraint flashcards_vocabulary_fk foreign key (vocabulary_id, user_id)
    references public.vocabulary (id, user_id) on delete cascade
);

create index if not exists flashcards_user_idx on public.flashcards (user_id);

-- ----------------------------------------------------------------------------
-- Reviews
-- ----------------------------------------------------------------------------
create table if not exists public.review_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  vocabulary_id uuid not null,
  quality integer not null check (quality between 0 and 5),
  reviewed_at timestamptz not null default now(),
  next_review_at timestamptz not null,
  interval_days integer not null check (interval_days >= 0),
  ease_factor numeric(4, 2) not null check (ease_factor between 1.3 and 5),
  repetitions integer not null check (repetitions >= 0),
  created_at timestamptz not null default now(),
  constraint review_records_vocabulary_fk foreign key (vocabulary_id, user_id)
    references public.vocabulary (id, user_id) on delete cascade
);

create index if not exists review_records_user_date_idx on public.review_records (user_id, reviewed_at desc);
create index if not exists review_records_user_word_idx on public.review_records (user_id, vocabulary_id);

-- ----------------------------------------------------------------------------
-- Quizzes
-- ----------------------------------------------------------------------------
create table if not exists public.quiz_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  quiz_type text not null default 'mixed',
  config jsonb not null default '{}'::jsonb,
  question_count integer not null default 0 check (question_count >= 0),
  correct_count integer not null default 0 check (correct_count >= 0),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint quiz_sessions_id_user_unique unique (id, user_id)
);

create index if not exists quiz_sessions_user_date_idx on public.quiz_sessions (user_id, completed_at desc);

create table if not exists public.quiz_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  session_id uuid not null,
  vocabulary_id uuid,
  question_type text not null,
  prompt text not null,
  user_answer text not null default '',
  correct_answer text not null default '',
  is_correct boolean not null default false,
  created_at timestamptz not null default now(),
  constraint quiz_answers_session_fk foreign key (session_id, user_id)
    references public.quiz_sessions (id, user_id) on delete cascade
);

create index if not exists quiz_answers_user_session_idx on public.quiz_answers (user_id, session_id);

-- ----------------------------------------------------------------------------
-- Learning activity & daily goals
-- ----------------------------------------------------------------------------
create table if not exists public.learning_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  activity_type text not null check (activity_type in ('word_added', 'review', 'quiz', 'flashcard', 'reading', 'writing', 'study')),
  activity_date date not null default current_date,
  count integer not null default 1 check (count >= 0),
  study_seconds integer not null default 0 check (study_seconds >= 0),
  created_at timestamptz not null default now()
);

create index if not exists learning_activity_user_date_idx on public.learning_activity (user_id, activity_date desc);

create table if not exists public.daily_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  goal_date date not null default current_date,
  goal_words integer not null default 10 check (goal_words between 1 and 100),
  new_words integer not null default 0 check (new_words >= 0),
  reviewed_words integer not null default 0 check (reviewed_words >= 0),
  study_seconds integer not null default 0 check (study_seconds >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_goals_user_date_unique unique (user_id, goal_date)
);

-- ----------------------------------------------------------------------------
-- Reading & writing documents
-- ----------------------------------------------------------------------------
create table if not exists public.reading_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null default 'Untitled text',
  content text not null,
  word_count integer not null default 0 check (word_count >= 0),
  unique_word_count integer not null default 0 check (unique_word_count >= 0),
  unknown_word_count integer not null default 0 check (unknown_word_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reading_documents_user_idx on public.reading_documents (user_id, updated_at desc);

create table if not exists public.writing_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null default 'Untitled document',
  content text not null default '',
  word_count integer not null default 0 check (word_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists writing_documents_user_idx on public.writing_documents (user_id, updated_at desc);

-- ----------------------------------------------------------------------------
-- updated_at triggers
-- ----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'user_settings', 'vocabulary', 'collections', 'daily_goals',
    'reading_documents', 'writing_documents'
  ]
  loop
    execute format(
      'drop trigger if exists set_updated_at on public.%I;
       create trigger set_updated_at before update on public.%I
       for each row execute function public.set_updated_at()',
      t, t
    );
  end loop;
end;
$$;

-- ----------------------------------------------------------------------------
-- New-user bootstrap: profile + settings
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  fallback_name text;
begin
  fallback_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Learner'
  );

  insert into public.profiles (id, display_name, preferred_language)
  values (new.id, left(fallback_name, 60), 'fa')
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill for users created before the trigger existed.
insert into public.profiles (id, display_name)
select u.id, left(coalesce(nullif(split_part(coalesce(u.email, ''), '@', 1), ''), 'Learner'), 60)
from auth.users u
on conflict (id) do nothing;

insert into public.user_settings (user_id)
select p.id from public.profiles p
on conflict (user_id) do nothing;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.vocabulary enable row level security;
alter table public.collections enable row level security;
alter table public.collection_words enable row level security;
alter table public.flashcards enable row level security;
alter table public.review_records enable row level security;
alter table public.quiz_sessions enable row level security;
alter table public.quiz_answers enable row level security;
alter table public.learning_activity enable row level security;
alter table public.daily_goals enable row level security;
alter table public.reading_documents enable row level security;
alter table public.writing_documents enable row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

do $$
declare
  t text;
begin
  foreach t in array array[
    'user_settings', 'vocabulary', 'collections', 'collection_words', 'flashcards',
    'review_records', 'quiz_sessions', 'quiz_answers', 'learning_activity',
    'daily_goals', 'reading_documents', 'writing_documents'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', t || '_select_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_insert_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_update_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_delete_own', t);

    execute format(
      'create policy %I on public.%I for select to authenticated using (auth.uid() = user_id)',
      t || '_select_own', t
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (auth.uid() = user_id)',
      t || '_insert_own', t
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      t || '_update_own', t
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using (auth.uid() = user_id)',
      t || '_delete_own', t
    );
  end loop;
end;
$$;

-- Table privileges (RLS still filters every row).
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;

-- ----------------------------------------------------------------------------
-- Account deletion (run as the signed-in user, removes the auth user → cascade)
-- ----------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ----------------------------------------------------------------------------
-- Atomic reset used by "replace" restores. Settings are updated separately.
-- ----------------------------------------------------------------------------
create or replace function public.reset_my_learning_data()
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  delete from public.quiz_answers where user_id = uid;
  delete from public.quiz_sessions where user_id = uid;
  delete from public.collection_words where user_id = uid;
  delete from public.flashcards where user_id = uid;
  delete from public.review_records where user_id = uid;
  delete from public.learning_activity where user_id = uid;
  delete from public.daily_goals where user_id = uid;
  delete from public.reading_documents where user_id = uid;
  delete from public.writing_documents where user_id = uid;
  delete from public.collections where user_id = uid;
  delete from public.vocabulary where user_id = uid;
end;
$$;

revoke all on function public.reset_my_learning_data() from public, anon;
grant execute on function public.reset_my_learning_data() to authenticated;

-- ----------------------------------------------------------------------------
-- Atomic, owner-forced backup import.
-- user_id values in the payload are always replaced with auth.uid().
-- mode: 'merge' (skip duplicates) or 'replace' (reset learning data first).
-- ----------------------------------------------------------------------------
create or replace function public.import_backup(payload jsonb, mode text default 'merge')
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  counts jsonb := '{}'::jsonb;
  n integer := 0;
begin
  if uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  if mode not in ('merge', 'replace') then
    raise exception 'Invalid import mode';
  end if;

  if jsonb_typeof(payload) <> 'object' then
    raise exception 'Invalid backup payload';
  end if;

  if mode = 'replace' then
    perform public.reset_my_learning_data();
  end if;

  insert into public.vocabulary
  select (jsonb_populate_record(null::public.vocabulary,
      rec || jsonb_build_object('user_id', uid))).*
  from jsonb_array_elements(coalesce(payload -> 'vocabulary', '[]'::jsonb)) as rec
  on conflict do nothing;
  get diagnostics n = row_count; counts := counts || jsonb_build_object('vocabulary', n);

  insert into public.collections
  select (jsonb_populate_record(null::public.collections,
      rec || jsonb_build_object('user_id', uid))).*
  from jsonb_array_elements(coalesce(payload -> 'collections', '[]'::jsonb)) as rec
  on conflict do nothing;
  get diagnostics n = row_count; counts := counts || jsonb_build_object('collections', n);

  insert into public.collection_words
  select (jsonb_populate_record(null::public.collection_words,
      rec || jsonb_build_object('user_id', uid))).*
  from jsonb_array_elements(coalesce(payload -> 'collectionWords', '[]'::jsonb)) as rec
  on conflict do nothing;
  get diagnostics n = row_count; counts := counts || jsonb_build_object('collectionWords', n);

  insert into public.flashcards
  select (jsonb_populate_record(null::public.flashcards,
      rec || jsonb_build_object('user_id', uid))).*
  from jsonb_array_elements(coalesce(payload -> 'flashcards', '[]'::jsonb)) as rec
  on conflict do nothing;
  get diagnostics n = row_count; counts := counts || jsonb_build_object('flashcards', n);

  insert into public.review_records
  select (jsonb_populate_record(null::public.review_records,
      rec || jsonb_build_object('user_id', uid))).*
  from jsonb_array_elements(coalesce(payload -> 'reviewRecords', '[]'::jsonb)) as rec
  on conflict do nothing;
  get diagnostics n = row_count; counts := counts || jsonb_build_object('reviewRecords', n);

  insert into public.quiz_sessions
  select (jsonb_populate_record(null::public.quiz_sessions,
      rec || jsonb_build_object('user_id', uid))).*
  from jsonb_array_elements(coalesce(payload -> 'quizSessions', '[]'::jsonb)) as rec
  on conflict do nothing;
  get diagnostics n = row_count; counts := counts || jsonb_build_object('quizSessions', n);

  insert into public.quiz_answers
  select (jsonb_populate_record(null::public.quiz_answers,
      rec || jsonb_build_object('user_id', uid))).*
  from jsonb_array_elements(coalesce(payload -> 'quizAnswers', '[]'::jsonb)) as rec
  on conflict do nothing;
  get diagnostics n = row_count; counts := counts || jsonb_build_object('quizAnswers', n);

  insert into public.learning_activity
  select (jsonb_populate_record(null::public.learning_activity,
      rec || jsonb_build_object('user_id', uid))).*
  from jsonb_array_elements(coalesce(payload -> 'learningActivity', '[]'::jsonb)) as rec
  on conflict do nothing;
  get diagnostics n = row_count; counts := counts || jsonb_build_object('learningActivity', n);

  insert into public.reading_documents
  select (jsonb_populate_record(null::public.reading_documents,
      rec || jsonb_build_object('user_id', uid))).*
  from jsonb_array_elements(coalesce(payload -> 'readingDocuments', '[]'::jsonb)) as rec
  on conflict do nothing;
  get diagnostics n = row_count; counts := counts || jsonb_build_object('readingDocuments', n);

  insert into public.writing_documents
  select (jsonb_populate_record(null::public.writing_documents,
      rec || jsonb_build_object('user_id', uid))).*
  from jsonb_array_elements(coalesce(payload -> 'writingDocuments', '[]'::jsonb)) as rec
  on conflict do nothing;
  get diagnostics n = row_count; counts := counts || jsonb_build_object('writingDocuments', n);

  if payload ? 'settings' and jsonb_typeof(payload -> 'settings') = 'object' then
    insert into public.user_settings
    select (jsonb_populate_record(null::public.user_settings,
        (payload -> 'settings') || jsonb_build_object('user_id', uid))).*
    on conflict (user_id) do update set
      theme = excluded.theme,
      speech_rate = excluded.speech_rate,
      search_history_enabled = excluded.search_history_enabled,
      notifications_enabled = excluded.notifications_enabled,
      last_backup_at = excluded.last_backup_at,
      updated_at = now();
  end if;

  if mode = 'replace' and jsonb_typeof(payload -> 'profile') = 'object' then
    update public.profiles set
      preferred_language = coalesce(payload -> 'profile' ->> 'preferred_language', preferred_language),
      learning_level = coalesce(payload -> 'profile' ->> 'learning_level', learning_level),
      daily_goal = coalesce((payload -> 'profile' ->> 'daily_goal')::integer, daily_goal),
      pronunciation_accent = coalesce(payload -> 'profile' ->> 'pronunciation_accent', pronunciation_accent)
    where id = uid;
  end if;

  return counts;
end;
$$;

revoke all on function public.import_backup(jsonb, text) from public, anon;
grant execute on function public.import_backup(jsonb, text) to authenticated;

-- ----------------------------------------------------------------------------
-- Storage: avatars bucket and owner-scoped policies
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects
  for select using (bucket_id = 'avatars');

drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
