-- ============================================================================
-- AMIGEEK.colors — начальная схема БД
-- ============================================================================
-- Соглашения:
--  * id везде uuid default gen_random_uuid()
--  * created_at / updated_at timestamptz default now()
--  * статусы контента: 'draft' | 'published' | 'hidden'
--  * hue_group: 'yellow'|'orange'|'red'|'pink'|'violet'|'blue'|'green'|'brown'|'gray'|'black'|'other'
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- PROFILES (расширение auth.users, без персональных данных кроме email/ника)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text unique not null,
  avatar_url text,
  role text not null default 'user' check (role in ('user','admin')),
  theme text not null default 'system' check (theme in ('light','dark','system')),
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- APP SETTINGS (singleton-таблица глобальных настроек)
-- ---------------------------------------------------------------------------
create table public.app_settings (
  id int primary key default 1 check (id = 1),
  app_name text not null default 'AMIGEEK.colors',
  feedback_telegram_url text not null default 'https://t.me/amigeek_colors',
  watermark_text text not null default 'AMIGEEK.colors',
  seo_meta_title text not null default 'AMIGEEK.colors — цифровые ответы к раскраскам',
  logo_url text,
  updated_at timestamptz not null default now()
);
insert into public.app_settings (id) values (1);

-- ---------------------------------------------------------------------------
-- COLORING BOOKS
-- ---------------------------------------------------------------------------
create table public.coloring_books (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  cover_url text,
  status text not null default 'draft' check (status in ('draft','published','hidden')),
  is_new boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.coloring_book_purchase_links (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.coloring_books(id) on delete cascade,
  label text not null,
  url text not null,
  sort_order int not null default 0
);

-- ---------------------------------------------------------------------------
-- PAGES (страницы/ответы раскраски)
-- ---------------------------------------------------------------------------
create table public.pages (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.coloring_books(id) on delete cascade,
  page_number int not null,
  title text,
  thumbnail_path text, -- путь в storage (не публичный URL)
  preview_path text,
  full_path text,
  status text not null default 'draft' check (status in ('draft','published','hidden')),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (book_id, page_number)
);

-- ---------------------------------------------------------------------------
-- OFFICIAL PALETTE
-- ---------------------------------------------------------------------------
create table public.official_palette_colors (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  color_number int not null,
  code text not null,       -- напр. "R21" или название производителя раскраски
  hex text not null,
  hue_group text not null check (hue_group in
    ('yellow','orange','red','pink','violet','blue','green','brown','gray','black','other')),
  sort_order int not null default 0,
  unique (page_id, color_number)
);

-- ---------------------------------------------------------------------------
-- MARKER BRANDS & MARKERS
-- ---------------------------------------------------------------------------
create table public.marker_brands (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  sort_order int not null default 0
);

create table public.markers (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.marker_brands(id) on delete cascade,
  code text not null,
  name text,
  hex text not null,
  hue_group text not null check (hue_group in
    ('yellow','orange','red','pink','violet','blue','green','brown','gray','black','other')),
  sort_order int not null default 0,
  unique (brand_id, code)
);

-- ---------------------------------------------------------------------------
-- USER <-> BOOKS / PROGRESS / NOTES / MARKER SELECTIONS
-- ---------------------------------------------------------------------------
create table public.user_coloring_books (
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.coloring_books(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create table public.user_page_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  page_id uuid not null references public.pages(id) on delete cascade,
  status text not null default 'not_started' check (status in ('not_started','in_progress','completed')),
  updated_at timestamptz not null default now(),
  primary key (user_id, page_id)
);

create table public.user_page_notes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  page_id uuid not null references public.pages(id) on delete cascade,
  content text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, page_id)
);

create table public.user_marker_selections (
  user_id uuid not null references public.profiles(id) on delete cascade,
  official_color_id uuid not null references public.official_palette_colors(id) on delete cascade,
  marker_id uuid not null references public.markers(id) on delete cascade,
  updated_at timestamptz not null default now(),
  primary key (user_id, official_color_id)
);

-- ---------------------------------------------------------------------------
-- USER PALETTES (свои / сообщество)
-- ---------------------------------------------------------------------------
create table public.user_palettes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  page_id uuid not null references public.pages(id) on delete cascade,
  name text not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_palette_colors (
  id uuid primary key default gen_random_uuid(),
  palette_id uuid not null references public.user_palettes(id) on delete cascade,
  official_color_id uuid not null references public.official_palette_colors(id) on delete cascade,
  marker_id uuid not null references public.markers(id) on delete cascade,
  unique (palette_id, official_color_id)
);

create table public.palette_likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  palette_id uuid not null references public.user_palettes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, palette_id)
);

create table public.palette_reports (
  id uuid primary key default gen_random_uuid(),
  palette_id uuid not null references public.user_palettes(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now(),
  resolved boolean not null default false
);

-- ---------------------------------------------------------------------------
-- FAVORITES / RECENTLY VIEWED
-- ---------------------------------------------------------------------------
create table public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  entity_type text not null check (entity_type in ('book','page')),
  entity_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, entity_type, entity_id)
);

create table public.recently_viewed (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  page_id uuid not null references public.pages(id) on delete cascade,
  viewed_at timestamptz not null default now()
);
create index recently_viewed_user_idx on public.recently_viewed(user_id, viewed_at desc);

-- ---------------------------------------------------------------------------
-- ACHIEVEMENTS
-- ---------------------------------------------------------------------------
create table public.achievements_definitions (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  title text not null,
  description text,
  icon text,
  condition_type text not null, -- напр. 'books_added','pages_completed','palettes_created', etc.
  threshold int not null default 1,
  is_hidden boolean not null default false,
  sort_order int not null default 0
);

create table public.user_achievements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id uuid not null references public.achievements_definitions(id) on delete cascade,
  progress int not null default 0,
  unlocked_at timestamptz,
  primary key (user_id, achievement_id)
);

-- ---------------------------------------------------------------------------
-- NEWS
-- ---------------------------------------------------------------------------
create table public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  cover_url text,
  content_md text not null default '',
  status text not null default 'draft' check (status in ('draft','published','hidden')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- ФУНКЦИЯ: авто-создание profile при регистрации
-- ============================================================================
create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, nickname)
  values (new.id, 'user_' || substr(new.id::text, 1, 8));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================================
-- RLS
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.coloring_books enable row level security;
alter table public.coloring_book_purchase_links enable row level security;
alter table public.pages enable row level security;
alter table public.official_palette_colors enable row level security;
alter table public.marker_brands enable row level security;
alter table public.markers enable row level security;
alter table public.user_coloring_books enable row level security;
alter table public.user_page_progress enable row level security;
alter table public.user_page_notes enable row level security;
alter table public.user_marker_selections enable row level security;
alter table public.user_palettes enable row level security;
alter table public.user_palette_colors enable row level security;
alter table public.palette_likes enable row level security;
alter table public.palette_reports enable row level security;
alter table public.favorites enable row level security;
alter table public.recently_viewed enable row level security;
alter table public.achievements_definitions enable row level security;
alter table public.user_achievements enable row level security;
alter table public.news enable row level security;
alter table public.app_settings enable row level security;

-- helper: is admin
create function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$ language sql security definer stable;

-- profiles: пользователь видит/редактирует свой профиль; ники публичны для чтения (для авторства палитр)
create policy "profiles_select_public" on public.profiles for select using (true);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);
create policy "profiles_admin_all" on public.profiles for all using (public.is_admin());

-- coloring_books: published видны всем, остальное — только админу
create policy "books_select_published" on public.coloring_books for select
  using (status = 'published' or public.is_admin());
create policy "books_admin_write" on public.coloring_books for insert with check (public.is_admin());
create policy "books_admin_update" on public.coloring_books for update using (public.is_admin());
create policy "books_admin_delete" on public.coloring_books for delete using (public.is_admin());

create policy "purchase_links_select" on public.coloring_book_purchase_links for select using (true);
create policy "purchase_links_admin" on public.coloring_book_purchase_links for all using (public.is_admin());

-- pages: published видны всем аутентифицированным (доступ к full/preview картинкам — через API-роут, не напрямую)
create policy "pages_select" on public.pages for select
  using (status = 'published' or public.is_admin());
create policy "pages_admin_write" on public.pages for insert with check (public.is_admin());
create policy "pages_admin_update" on public.pages for update using (public.is_admin());
create policy "pages_admin_delete" on public.pages for delete using (public.is_admin());

create policy "official_colors_select" on public.official_palette_colors for select using (true);
create policy "official_colors_admin" on public.official_palette_colors for all using (public.is_admin());

create policy "marker_brands_select" on public.marker_brands for select using (true);
create policy "marker_brands_admin" on public.marker_brands for all using (public.is_admin());
create policy "markers_select" on public.markers for select using (true);
create policy "markers_admin" on public.markers for all using (public.is_admin());

-- user_* таблицы: доступ только владельцу + админу
create policy "ucb_own" on public.user_coloring_books for all using (auth.uid() = user_id);
create policy "upp_own" on public.user_page_progress for all using (auth.uid() = user_id);
create policy "upn_own" on public.user_page_notes for all using (auth.uid() = user_id);
create policy "ums_own" on public.user_marker_selections for all using (auth.uid() = user_id);
create policy "favorites_own" on public.favorites for all using (auth.uid() = user_id);
create policy "recent_own" on public.recently_viewed for all using (auth.uid() = user_id);
create policy "user_achievements_own" on public.user_achievements for all using (auth.uid() = user_id);

-- user_palettes: владелец видит всё своё; остальные видят только публичные
create policy "palettes_select" on public.user_palettes for select
  using (is_public = true or auth.uid() = user_id or public.is_admin());
create policy "palettes_insert_own" on public.user_palettes for insert with check (auth.uid() = user_id);
create policy "palettes_update_own" on public.user_palettes for update using (auth.uid() = user_id or public.is_admin());
create policy "palettes_delete_own" on public.user_palettes for delete using (auth.uid() = user_id or public.is_admin());

create policy "palette_colors_select" on public.user_palette_colors for select
  using (exists (select 1 from public.user_palettes p where p.id = palette_id
    and (p.is_public or p.user_id = auth.uid() or public.is_admin())));
create policy "palette_colors_write_own" on public.user_palette_colors for insert
  with check (exists (select 1 from public.user_palettes p where p.id = palette_id and p.user_id = auth.uid()));
create policy "palette_colors_update_own" on public.user_palette_colors for update
  using (exists (select 1 from public.user_palettes p where p.id = palette_id and p.user_id = auth.uid()));
create policy "palette_colors_delete_own" on public.user_palette_colors for delete
  using (exists (select 1 from public.user_palettes p where p.id = palette_id and p.user_id = auth.uid()));

-- likes: 1 юзер = 1 лайк за счёт primary key(user_id, palette_id)
create policy "likes_select" on public.palette_likes for select using (true);
create policy "likes_insert_own" on public.palette_likes for insert with check (auth.uid() = user_id);
create policy "likes_delete_own" on public.palette_likes for delete using (auth.uid() = user_id);

create policy "reports_insert_own" on public.palette_reports for insert with check (auth.uid() = reporter_id);
create policy "reports_admin_select" on public.palette_reports for select using (public.is_admin());
create policy "reports_admin_update" on public.palette_reports for update using (public.is_admin());

-- achievements: определения видны всем (кроме скрытых не-разблокированных — фильтруется в приложении)
create policy "achievements_defs_select" on public.achievements_definitions for select using (true);
create policy "achievements_defs_admin" on public.achievements_definitions for all using (public.is_admin());

-- news
create policy "news_select_published" on public.news for select
  using (status = 'published' or public.is_admin());
create policy "news_admin" on public.news for all using (public.is_admin());

-- app_settings: читают все, пишет только админ
create policy "settings_select" on public.app_settings for select using (true);
create policy "settings_admin_update" on public.app_settings for update using (public.is_admin());
