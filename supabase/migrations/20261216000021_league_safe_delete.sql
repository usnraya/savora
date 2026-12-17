-- Fix for 20261216000020: Supabase enables pg-safeupdate for API requests, which rejects
-- "DELETE without WHERE". league_refresh_boards cleared its temp table that way, so league_join
-- and match settlement failed when called through the API. Same function, explicit WHERE.
create or replace function private.league_refresh_boards(p_season uuid, p_level text, p_grade smallint, p_subject text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  create temporary table if not exists league_board_tmp (
    subject text, scope text, region text, user_id uuid, rank integer, cr integer, tier text
  ) on commit drop;
  delete from pg_temp.league_board_tmp where true;

  with players as (
    select r.user_id, r.subject, r.cr, r.tier, r.wins,
           case when r.answered > 0 then r.correct::numeric / r.answered else 0 end as acc,
           p.pseudonym, i.city, i.province
    from private.competitive_ratings r
    join private.competitive_profiles p on p.user_id = r.user_id and p.opted_in and p.public_ranking
    cross join lateral private.league_identity(r.user_id) i
    where r.season_id = p_season and r.level = p_level and r.grade = p_grade and r.matches > 0
      and r.subject = p_subject and i.level = p_level and i.grade = p_grade
    union all
    select r.user_id, 'semua', round(avg(r.cr))::integer,
           (select t.id from private.league_tiers t where t.min_cr <= round(avg(r.cr)) order by t.min_cr desc limit 1),
           sum(r.wins)::integer,
           case when sum(r.answered) > 0 then sum(r.correct)::numeric / sum(r.answered) else 0 end,
           min(p.pseudonym), min(i.city), min(i.province)
    from private.competitive_ratings r
    join private.competitive_profiles p on p.user_id = r.user_id and p.opted_in and p.public_ranking
    cross join lateral private.league_identity(r.user_id) i
    where r.season_id = p_season and r.level = p_level and r.grade = p_grade and r.matches > 0
      and i.level = p_level and i.grade = p_grade
    group by r.user_id
  ), scoped as (
    select subject, 'nasional' as scope, 'ID' as region, user_id, cr, tier, wins, acc, pseudonym from players
    union all select subject, 'provinsi', province, user_id, cr, tier, wins, acc, pseudonym from players where province is not null
    union all select subject, 'kota', city, user_id, cr, tier, wins, acc, pseudonym from players where city is not null
  )
  insert into pg_temp.league_board_tmp
  select subject, scope, region, user_id,
         row_number() over (partition by subject, scope, region order by cr desc, acc desc, wins desc, pseudonym asc)::integer,
         cr, tier
  from scoped where subject in (p_subject, 'semua');

  delete from private.leaderboard_entries e
  where e.season_id = p_season and e.level = p_level and e.grade = p_grade and e.subject in (p_subject, 'semua')
    and not exists (select 1 from pg_temp.league_board_tmp t where t.subject = e.subject and t.scope = e.scope
                    and t.region = e.region and t.user_id = e.user_id);

  insert into private.leaderboard_entries as e (season_id, level, grade, subject, scope, region, user_id, rank, prev_rank, cr, tier, updated_at)
  select p_season, p_level, p_grade, t.subject, t.scope, t.region, t.user_id, t.rank, null, t.cr, t.tier, now()
  from pg_temp.league_board_tmp t
  on conflict (season_id, level, grade, subject, scope, region, user_id) do update
    set prev_rank = case when e.rank <> excluded.rank or e.cr <> excluded.cr then e.rank else e.prev_rank end,
        rank = excluded.rank, cr = excluded.cr, tier = excluded.tier,
        updated_at = case when e.rank <> excluded.rank or e.cr <> excluded.cr then now() else e.updated_at end;

  -- Best national rank per subject this season (historical best rank).
  update private.competitive_ratings r set best_rank = least(coalesce(r.best_rank, t.rank), t.rank)
  from pg_temp.league_board_tmp t
  where t.scope = 'nasional' and t.subject = r.subject and t.user_id = r.user_id and r.season_id = p_season;
end $$;

revoke all on function private.league_refresh_boards(uuid, text, smallint, text) from public, anon, authenticated;
