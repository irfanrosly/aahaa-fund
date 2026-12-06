-- ==========================================
-- 1. EXTENSIONS
-- ==========================================
create extension if not exists pg_cron;

-- ==========================================
-- 2. TABLES
-- ==========================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'member' check (role in ('admin', 'member')),
  monthly_commitment numeric(10, 2) not null default 100.00 check (monthly_commitment >= 0),
  opening_balance numeric(10, 2) not null default -500.00,
  joined_at date not null default (date_trunc('month', now() at time zone 'Asia/Kuala_Lumpur'))::date,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(10, 2) not null check (amount > 0),
  paid_at date not null default (now() at time zone 'Asia/Kuala_Lumpur')::date,
  receipt_url text,
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  notes text,
  rejection_reason text,
  verified_by uuid references public.profiles(id),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.monthly_dues (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  billing_month date not null,
  amount_due numeric(10, 2) not null check (amount_due >= 0),
  notes text,
  created_at timestamptz not null default now(),
  constraint unique_user_billing_month unique (user_id, billing_month),
  constraint billing_month_first_day check (extract(day from billing_month) = 1)
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  amount numeric(10, 2) not null check (amount > 0),
  spent_at date not null default (now() at time zone 'Asia/Kuala_Lumpur')::date,
  receipt_url text,
  notes text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create index idx_payments_user_status on public.payments(user_id, status);
create index idx_monthly_dues_user_month on public.monthly_dues(user_id, billing_month);
create index idx_expenses_spent_at on public.expenses(spent_at desc);

-- ==========================================
-- 3. AUTO-CREATE PROFILE ON AUTH USER SIGNUP
-- ==========================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ==========================================
-- 4. HELPER FUNCTIONS
-- ==========================================
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.get_pool_summary()
returns table (
  total_opening_balances numeric,
  total_verified_collected numeric,
  total_expenses_spent numeric,
  remaining_pool_cash numeric
)
language sql
security definer
set search_path = ''
stable
as $$
  with opening as (
    select coalesce(sum(opening_balance), 0) as amt from public.profiles where is_active = true
  ),
  collected as (
    select coalesce(sum(amount), 0) as amt from public.payments where status = 'verified'
  ),
  spent as (
    select coalesce(sum(amount), 0) as amt from public.expenses
  )
  select
    opening.amt as total_opening_balances,
    collected.amt as total_verified_collected,
    spent.amt as total_expenses_spent,
    (opening.amt + collected.amt - spent.amt) as remaining_pool_cash
  from opening, collected, spent;
$$;

-- ==========================================
-- 5. MEMBER BALANCES VIEW (WITH SECURITY INVOKER)
-- ==========================================
create or replace view public.member_balances
with (security_invoker = true) as
with paid_totals as (
  select
    user_id,
    coalesce(sum(amount) filter (where status = 'verified'), 0) as total_verified_paid,
    coalesce(sum(amount) filter (where status = 'pending'), 0) as total_pending_paid
  from public.payments
  group by user_id
),
dues_totals as (
  select
    user_id,
    coalesce(sum(amount_due), 0) as total_dues_to_date
  from public.monthly_dues
  where billing_month <= (date_trunc('month', now() at time zone 'Asia/Kuala_Lumpur'))::date
  group by user_id
)
select
  p.id as user_id,
  p.full_name,
  p.role,
  p.monthly_commitment,
  p.opening_balance,
  coalesce(pt.total_verified_paid, 0) as total_verified_paid,
  coalesce(pt.total_pending_paid, 0) as total_pending_paid,
  coalesce(dt.total_dues_to_date, 0) as total_dues_to_date,
  (p.opening_balance + coalesce(pt.total_verified_paid, 0) - coalesce(dt.total_dues_to_date, 0)) as net_balance,
  case
    when (p.opening_balance + coalesce(pt.total_verified_paid, 0) - coalesce(dt.total_dues_to_date, 0)) > 0 then 'advance'
    when (p.opening_balance + coalesce(pt.total_verified_paid, 0) - coalesce(dt.total_dues_to_date, 0)) < 0 then 'overdue'
    else 'settled'
  end as status,
  case
    when p.monthly_commitment > 0 then
      floor((p.opening_balance + coalesce(pt.total_verified_paid, 0) - coalesce(dt.total_dues_to_date, 0)) / p.monthly_commitment)::int
    else 0
  end as months_delta
from public.profiles p
left join paid_totals pt on pt.user_id = p.id
left join dues_totals dt on dt.user_id = p.id
where p.is_active = true;

-- ==========================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================
alter table public.profiles enable row level security;
alter table public.payments enable row level security;
alter table public.monthly_dues enable row level security;
alter table public.expenses enable row level security;

create policy "Members view own profile; admins view all"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

create policy "Members update own display name"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
    and monthly_commitment = (select monthly_commitment from public.profiles where id = auth.uid())
    and opening_balance = (select opening_balance from public.profiles where id = auth.uid())
  );

create policy "Admins manage all profiles"
  on public.profiles for all
  to authenticated
  using (public.is_admin());

create policy "Members view own payments; admins view all"
  on public.payments for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

create policy "Members insert own pending payments"
  on public.payments for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and status = 'pending'
    and verified_by is null
    and verified_at is null
    and rejection_reason is null
  );

create policy "Members edit own pending payments"
  on public.payments for update
  to authenticated
  using (auth.uid() = user_id and status = 'pending')
  with check (
    auth.uid() = user_id
    and status = 'pending'
    and verified_by is null
    and verified_at is null
    and rejection_reason is null
  );

create policy "Members delete own pending payments"
  on public.payments for delete
  to authenticated
  using (auth.uid() = user_id and status = 'pending');

create policy "Admins manage all payments"
  on public.payments for all
  to authenticated
  using (public.is_admin());

create policy "Members view own dues; admins view all"
  on public.monthly_dues for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

create policy "Admins manage all dues"
  on public.monthly_dues for all
  to authenticated
  using (public.is_admin());

create policy "All authenticated members view expenses"
  on public.expenses for select
  to authenticated
  using (true);

create policy "Admins manage expenses"
  on public.expenses for all
  to authenticated
  using (public.is_admin());

-- ==========================================
-- 7. STORAGE BUCKET & RLS FOR RECEIPTS
-- ==========================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'receipts',
  'receipts',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do nothing;

create policy "Upload receipts to own folder or as admin"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'receipts'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

create policy "View own receipts or as admin"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'receipts'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

create policy "Delete own receipts or as admin"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'receipts'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- ==========================================
-- 8. MONTHLY CRON JOB (MALAYSIA TIME UTC+8)
-- ==========================================
create or replace function public.generate_monthly_dues()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_my_month date := (date_trunc('month', now() at time zone 'Asia/Kuala_Lumpur'))::date;
begin
  insert into public.monthly_dues (user_id, billing_month, amount_due)
  select
    id,
    current_my_month,
    monthly_commitment
  from public.profiles
  where is_active = true
    and joined_at <= current_my_month
  on conflict (user_id, billing_month) do nothing;
end;
$$;

select cron.schedule(
  'generate-sibling-monthly-dues',
  '5 0 1 * *',
  $$select public.generate_monthly_dues();$$
);
