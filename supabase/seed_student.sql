create table if not exists public.seed_student (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  full_name text not null check (length(trim(full_name)) between 3 and 120),
  email text not null,
  nss text not null unique check (nss ~ '^[0-9]{11}$'),
  curp text not null unique check (curp = upper(curp) and curp ~ '^[A-Z0-9]{18}$'),
  blood_type text not null check (blood_type in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'No lo sé')),
  career_id uuid not null references public.careers(id),
  group_id uuid not null references public.school_groups(id),
  photo_path text not null,
  signature_path text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists seed_student_group_id_idx on public.seed_student(group_id);

create or replace function public.seed_student_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  );
$$;

revoke all on function public.seed_student_is_admin() from public;
grant execute on function public.seed_student_is_admin() to authenticated;

create or replace function public.seed_student_catalog_options()
returns table (
  career_id uuid,
  career_name text,
  group_id uuid,
  group_name text,
  school_year text
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.name, g.id, g.name, g.school_year
    from public.careers c
    left join public.school_groups g on g.career_id = c.id
   where c.is_active = true
   order by c.name, g.school_year, g.name;
$$;

revoke all on function public.seed_student_catalog_options() from public;
grant execute on function public.seed_student_catalog_options() to authenticated;

create or replace function public.seed_student_prepare_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_email text;
  group_career_id uuid;
  career_active boolean;
  admin_user boolean := public.seed_student_is_admin();
begin
  select p.email
    into profile_email
    from public.profiles p
   where p.id = new.profile_id;

  if profile_email is null then
    raise exception 'No existe un perfil escolar para esta solicitud.';
  end if;

  select c.is_active
    into career_active
    from public.careers c
   where c.id = new.career_id;

  if career_active is distinct from true then
    raise exception 'La carrera seleccionada no está activa.';
  end if;

  select g.career_id
    into group_career_id
    from public.school_groups g
   where g.id = new.group_id;

  if group_career_id is null or group_career_id <> new.career_id then
    raise exception 'La carrera no corresponde al grupo seleccionado.';
  end if;

  if split_part(new.photo_path, '/', 1) <> new.profile_id::text
     or split_part(new.signature_path, '/', 1) <> new.profile_id::text then
    raise exception 'Las imágenes deben pertenecer a la carpeta privada del estudiante.';
  end if;

  new.email := profile_email;

  if tg_op = 'INSERT' then
    if not admin_user and new.status <> 'pending' then
      raise exception 'La solicitud del estudiante debe iniciar pendiente.';
    end if;
    if not admin_user and (
      new.admin_note is not null or new.reviewed_by is not null or new.reviewed_at is not null
    ) then
      raise exception 'Solo un administrador puede registrar la revisión.';
    end if;
    new.created_at := now();
  elsif not admin_user then
    if new.profile_id is distinct from old.profile_id
       or new.status is distinct from old.status
       or new.admin_note is distinct from old.admin_note
       or new.reviewed_by is distinct from old.reviewed_by
       or new.reviewed_at is distinct from old.reviewed_at then
      raise exception 'Solo un administrador puede cambiar el estado o los datos de revisión.';
    end if;

    if old.status = 'rejected' then
      new.status := 'pending';
      new.admin_note := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.seed_student_prepare_row() from public;

drop trigger if exists seed_student_prepare_row on public.seed_student;
create trigger seed_student_prepare_row
before insert or update on public.seed_student
for each row execute function public.seed_student_prepare_row();

alter table public.seed_student enable row level security;

grant select, insert, update on public.seed_student to authenticated;

drop policy if exists seed_student_select_own_or_admin on public.seed_student;
create policy seed_student_select_own_or_admin
on public.seed_student
for select
to authenticated
using (profile_id = (select auth.uid()) or (select public.seed_student_is_admin()));

drop policy if exists seed_student_insert_own on public.seed_student;
create policy seed_student_insert_own
on public.seed_student
for insert
to authenticated
with check (
  profile_id = (select auth.uid())
  and status = 'pending'
  and admin_note is null
  and reviewed_by is null
  and reviewed_at is null
);

drop policy if exists seed_student_update_own_or_admin on public.seed_student;
create policy seed_student_update_own_or_admin
on public.seed_student
for update
to authenticated
using (
  (profile_id = (select auth.uid()) and status in ('pending', 'rejected'))
  or (select public.seed_student_is_admin())
)
with check (
  (profile_id = (select auth.uid()) and status in ('pending', 'rejected'))
  or (select public.seed_student_is_admin())
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'seed-student-documents',
  'seed-student-documents',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists seed_student_storage_read_own_or_admin on storage.objects;
create policy seed_student_storage_read_own_or_admin
on storage.objects
for select
to authenticated
using (
  bucket_id = 'seed-student-documents'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (select public.seed_student_is_admin())
  )
);

drop policy if exists seed_student_storage_insert_own on storage.objects;
create policy seed_student_storage_insert_own
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'seed-student-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists seed_student_storage_delete_own_or_admin on storage.objects;
create policy seed_student_storage_delete_own_or_admin
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'seed-student-documents'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (select public.seed_student_is_admin())
  )
);
