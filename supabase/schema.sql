-- =====================================================================
--  GOUNASS VOYAGES : base de données pour SUPABASE (PostgreSQL)
--  Comment l'utiliser : Supabase > SQL Editor > New query > coller tout > Run.
--  Ce script remplace l'ancien script MySQL, qui ne marche pas sur Supabase.
-- =====================================================================

-- Sécurité : on refuse de continuer si des tables existent déjà.
do $$
begin
  if to_regclass('public.departs') is not null or to_regclass('public.reservations') is not null then
    raise exception 'Des tables existent déjà (departs ou reservations). Ouvre le guide, section « Si une erreur apparaît ».';
  end if;
end $$;

-- ---------- 1. LIGNES ----------
create table lignes (
  id bigint generated always as identity primary key,
  nom text not null unique,
  arrets text[] not null,
  created_at timestamptz not null default now()
);

-- ---------- 2. DÉPARTS ----------
create table departs (
  id bigint generated always as identity primary key,
  ligne_id bigint not null references lignes(id) on delete cascade,
  sens text not null,
  date_depart date not null,
  heure_depart time not null,
  prix integer not null check (prix >= 0),
  nb_places integer not null default 12 check (nb_places between 1 and 12),
  statut text not null default 'ouvert' check (statut in ('ouvert','annule','parti','arrive')),
  special_daaka boolean not null default false,
  position_actuelle text,
  position_maj timestamptz,
  created_at timestamptz not null default now()
);
create index departs_date_idx on departs (date_depart, heure_depart);

-- ---------- 3. RÉSERVATIONS ----------
create table reservations (
  id bigint generated always as identity primary key,
  depart_id bigint not null references departs(id) on delete cascade,
  nom_passager text not null default 'Client',
  telephone text,
  code_billet text not null unique,
  statut text not null default 'valide' check (statut in ('valide','annule','embarque')),
  montant integer not null,
  mode_paiement text not null default 'guichet' check (mode_paiement in ('guichet','wave','orange_money')),
  paye boolean not null default false,
  rappel boolean not null default false,
  places integer[] not null default '{}',
  remboursement text,
  created_at timestamptz not null default now()
);
create index reservations_depart_idx on reservations (depart_id);

-- ---------- 4. PLACES RÉSERVÉES (empêche la double réservation) ----------
create table places_reservees (
  id bigint generated always as identity primary key,
  depart_id bigint not null references departs(id) on delete cascade,
  reservation_id bigint not null references reservations(id) on delete cascade,
  numero_place integer not null check (numero_place between 1 and 12),
  created_at timestamptz not null default now(),
  constraint place_unique_par_depart unique (depart_id, numero_place)
);

-- ---------- 5. PAIEMENTS ----------
create table paiements (
  id bigint generated always as identity primary key,
  reservation_id bigint not null references reservations(id) on delete cascade,
  fournisseur text not null,
  reference_transaction text,
  montant integer not null,
  statut text not null default 'en_attente' check (statut in ('en_attente','confirme','echoue')),
  created_at timestamptz not null default now()
);

-- ---------- 6. LISTE D'ATTENTE ----------
create table liste_attente (
  id bigint generated always as identity primary key,
  depart_id bigint not null references departs(id) on delete cascade,
  nom_passager text not null,
  telephone text not null,
  nb_places_demandees integer not null default 1,
  created_at timestamptz not null default now()
);

-- ---------- 7. PERSONNEL (gérant, chauffeur) ----------
-- Pas de mot de passe ici : les mots de passe sont gardés par Supabase Authentication.
create table personnel (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nom text not null,
  role text not null check (role in ('gerant','chauffeur')),
  telephone text,
  created_at timestamptz not null default now()
);

-- ---------- Qui est gérant ? ----------
create or replace function est_gerant() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.personnel where user_id = auth.uid() and role = 'gerant');
$$;

-- ---------- PROTECTION DES DONNÉES (Row Level Security) ----------
alter table lignes enable row level security;
alter table departs enable row level security;
alter table reservations enable row level security;
alter table places_reservees enable row level security;
alter table paiements enable row level security;
alter table liste_attente enable row level security;
alter table personnel enable row level security;

-- Tout le monde peut voir les lignes, les départs et les places prises (aucune donnée personnelle).
create policy lignes_lecture on lignes for select to anon, authenticated using (true);
create policy departs_lecture on departs for select to anon, authenticated using (true);
create policy places_lecture on places_reservees for select to anon, authenticated using (true);
-- Seul le gérant peut tout modifier et voir les données des passagers.
create policy lignes_gerant on lignes for all to authenticated using (est_gerant()) with check (est_gerant());
create policy departs_gerant on departs for all to authenticated using (est_gerant()) with check (est_gerant());
create policy places_gerant on places_reservees for all to authenticated using (est_gerant()) with check (est_gerant());
create policy reservations_gerant on reservations for all to authenticated using (est_gerant()) with check (est_gerant());
create policy paiements_gerant on paiements for all to authenticated using (est_gerant()) with check (est_gerant());
create policy attente_gerant on liste_attente for all to authenticated using (est_gerant()) with check (est_gerant());
create policy personnel_soi on personnel for select to authenticated using (user_id = auth.uid() or est_gerant());

-- ---------- FONCTIONS UTILISÉES PAR L'APP ----------

-- Réserver des places (une seule opération : aucune place ne peut être vendue deux fois)
create or replace function reserver_places(p_depart bigint, p_places integer[], p_nom text, p_tel text, p_mode text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  d departs%rowtype;
  v_places integer[];
  v_n integer;
  v_code text;
  v_id bigint;
  v_mode text;
  v_tel text;
begin
  select * into d from departs where id = p_depart for update;
  if not found then raise exception 'Départ introuvable'; end if;
  if d.statut <> 'ouvert' then raise exception 'Ce départ n''est plus ouvert aux réservations'; end if;
  if (d.date_depart + d.heure_depart) < (now() at time zone 'Africa/Dakar') then
    raise exception 'Ce départ est déjà passé';
  end if;

  select coalesce(array_agg(distinct t.x order by t.x), '{}') into v_places from unnest(p_places) as t(x);
  v_n := coalesce(cardinality(v_places), 0);
  if v_n < 1 or v_n > 12 then raise exception 'Choisis entre 1 et 12 places'; end if;
  if exists (select 1 from unnest(v_places) as t(x) where t.x < 1 or t.x > d.nb_places) then
    raise exception 'Numéro de place invalide';
  end if;
  if exists (select 1 from places_reservees where depart_id = p_depart and numero_place = any(v_places)) then
    raise exception 'Une des places choisies vient d''être prise. Choisis-en une autre.';
  end if;

  v_mode := case when p_mode in ('wave','orange_money','guichet') then p_mode else 'guichet' end;
  v_tel := left(nullif(trim(coalesce(p_tel,'')), ''), 30);

  loop
    v_code := 'GX-' || (select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '')
                        from generate_series(1, 6));
    exit when not exists (select 1 from reservations where code_billet = v_code);
  end loop;

  insert into reservations (depart_id, nom_passager, telephone, code_billet, montant, mode_paiement, rappel, places)
  values (p_depart, left(coalesce(nullif(trim(coalesce(p_nom,'')), ''), 'Client'), 100), v_tel, v_code,
          d.prix * v_n, v_mode, v_tel is not null, v_places)
  returning id into v_id;

  insert into places_reservees (depart_id, reservation_id, numero_place)
  select p_depart, v_id, t.x from unnest(v_places) as t(x);

  return jsonb_build_object('code', v_code, 'montant', d.prix * v_n, 'places', to_jsonb(v_places));
end $$;

-- Retrouver son billet avec son code (ne renvoie ni téléphone ni données privées)
create or replace function get_billet(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('code', r.code_billet, 'statut', r.statut, 'nom', r.nom_passager,
         'montant', r.montant, 'mode', r.mode_paiement, 'depart_id', r.depart_id,
         'remboursement', r.remboursement, 'places', to_jsonb(r.places))
  from reservations r where r.code_billet = upper(trim(p_code));
$$;

-- Annuler son billet (remboursement complet si plus de 6 h avant le départ)
create or replace function annuler_reservation(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r reservations%rowtype; d departs%rowtype; v_rem text;
begin
  select * into r from reservations where code_billet = upper(trim(p_code)) for update;
  if not found then raise exception 'Billet introuvable'; end if;
  if r.statut <> 'valide' then raise exception 'Ce billet ne peut plus être annulé'; end if;
  select * into d from departs where id = r.depart_id;
  if d.statut in ('parti','arrive') then raise exception 'Ce départ est déjà parti'; end if;
  v_rem := case
    when r.mode_paiement = 'guichet' then 'aucun_a_rembourser'
    when (d.date_depart + d.heure_depart) - interval '6 hours' > (now() at time zone 'Africa/Dakar') then 'complet'
    else 'aucun' end;
  update reservations set statut = 'annule', remboursement = v_rem where id = r.id;
  delete from places_reservees where reservation_id = r.id;
  return jsonb_build_object('remboursement', v_rem);
end $$;

-- Liste d'attente
create or replace function rejoindre_attente(p_depart bigint, p_nom text, p_tel text, p_nb integer default 1)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_id bigint;
begin
  if not exists (select 1 from departs where id = p_depart and statut = 'ouvert') then
    raise exception 'Départ introuvable ou fermé';
  end if;
  insert into liste_attente (depart_id, nom_passager, telephone, nb_places_demandees)
  values (p_depart, left(coalesce(nullif(trim(coalesce(p_nom,'')), ''), 'Client'), 100),
          left(coalesce(nullif(trim(coalesce(p_tel,'')), ''), 'non donné'), 30),
          greatest(1, least(coalesce(p_nb, 1), 12)))
  returning id into v_id;
  return v_id;
end $$;

create or replace function quitter_attente(p_id bigint, p_tel text) returns void
language sql security definer set search_path = public as $$
  delete from liste_attente
  where id = p_id and telephone = left(coalesce(nullif(trim(coalesce(p_tel,'')), ''), 'non donné'), 30);
$$;

-- ----- Fonctions réservées au gérant (elles vérifient qu'il est connecté) -----
create or replace function gerant_annuler_depart(p_depart bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not est_gerant() then raise exception 'Réservé au gérant'; end if;
  update departs set statut = 'annule' where id = p_depart;
  update reservations
     set statut = 'annule',
         remboursement = case when mode_paiement = 'guichet' then 'aucun_a_rembourser' else 'complet' end
   where depart_id = p_depart and statut = 'valide';
  delete from places_reservees where depart_id = p_depart;
end $$;

create or replace function gerant_position(p_depart bigint, p_arret text) returns void
language plpgsql security definer set search_path = public as $$
declare d departs%rowtype; v_arrets text[]; v_fin text; v_statut text;
begin
  if not est_gerant() then raise exception 'Réservé au gérant'; end if;
  select * into d from departs where id = p_depart;
  if not found then raise exception 'Départ introuvable'; end if;
  select arrets into v_arrets from lignes where id = d.ligne_id;
  if p_arret is not null and not (p_arret = any(v_arrets)) then raise exception 'Arrêt inconnu'; end if;
  v_fin := case when d.sens like 'Gounass%' then v_arrets[array_length(v_arrets, 1)] else v_arrets[1] end;
  v_statut := case when p_arret is null then 'ouvert' when p_arret = v_fin then 'arrive' else 'parti' end;
  update departs
     set position_actuelle = p_arret, position_maj = now(),
         statut = case when statut = 'annule' then statut else v_statut end
   where id = p_depart;
end $$;

create or replace function gerant_reserver_guichet(p_depart bigint, p_nb integer, p_nom text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d departs%rowtype; v_libres integer[]; v_choix integer[]; v_res jsonb;
begin
  if not est_gerant() then raise exception 'Réservé au gérant'; end if;
  select * into d from departs where id = p_depart;
  if not found then raise exception 'Départ introuvable'; end if;
  select coalesce(array_agg(n order by n), '{}') into v_libres
    from generate_series(1, d.nb_places) as n
   where n not in (select numero_place from places_reservees where depart_id = p_depart);
  if coalesce(p_nb, 0) < 1 or coalesce(cardinality(v_libres), 0) < p_nb then
    raise exception 'Pas assez de places libres (il en reste %)', coalesce(cardinality(v_libres), 0);
  end if;
  v_choix := v_libres[1:p_nb];
  v_res := reserver_places(p_depart, v_choix, p_nom, null, 'guichet');
  update reservations set paye = true where code_billet = v_res ->> 'code';
  return v_res;
end $$;

-- ---------- DROITS D'ACCÈS ----------
grant usage on schema public to anon, authenticated;
grant select on lignes, departs, places_reservees to anon, authenticated;
grant select, insert, update, delete on lignes, departs, places_reservees, reservations, paiements, liste_attente, personnel to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function reserver_places(bigint, integer[], text, text, text) to anon, authenticated;
grant execute on function get_billet(text) to anon, authenticated;
grant execute on function annuler_reservation(text) to anon, authenticated;
grant execute on function rejoindre_attente(bigint, text, text, integer) to anon, authenticated;
grant execute on function quitter_attente(bigint, text) to anon, authenticated;
grant execute on function gerant_annuler_depart(bigint) to authenticated;
grant execute on function gerant_position(bigint, text) to authenticated;
grant execute on function gerant_reserver_guichet(bigint, integer, text) to authenticated;
grant execute on function est_gerant() to anon, authenticated;

-- ---------- DONNÉES DE DÉPART (exemples à modifier) ----------
insert into lignes (nom, arrets) values
  ('Dakar', array['Médina Gounass','Tambacounda','Kaffrine','Kaolack','Thiès','Dakar']),
  ('Fouta', array['Médina Gounass','Tambacounda','Bakel','Matam','Ourossogui']);

insert into departs (ligne_id, sens, date_depart, heure_depart, prix, special_daaka)
select id, 'Gounass → Dakar', current_date + 3, '08:00', 15000, false from lignes where nom = 'Dakar';
insert into departs (ligne_id, sens, date_depart, heure_depart, prix, special_daaka)
select id, 'Gounass → Fouta', current_date + 3, '08:00', 5000, false from lignes where nom = 'Fouta';
insert into departs (ligne_id, sens, date_depart, heure_depart, prix, special_daaka)
select id, 'Gounass → Dakar', current_date + 6, '07:00', 15000, false from lignes where nom = 'Dakar';
insert into departs (ligne_id, sens, date_depart, heure_depart, prix, special_daaka)
select id, 'Dakar → Gounass', current_date + 5, '06:00', 15000, true from lignes where nom = 'Dakar';

-- =====================================================================
--  ÉTAPE SUIVANTE (à faire à la main, une seule fois) : créer le compte du gérant
--  1. Supabase > Authentication > Users > Add user > Create new user
--     (e-mail + mot de passe, coche « Auto Confirm User »).
--  2. Puis lance cette requête en remplaçant l'e-mail et le nom :
--
--  insert into personnel (user_id, nom, role)
--  select id, 'Nom du gérant', 'gerant' from auth.users where email = 'email-du-gerant@exemple.com';
-- =====================================================================
