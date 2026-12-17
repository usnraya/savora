-- The product owner removed SAVORA League (16 Dec 2026); the class rank (migration 22) replaces it.
-- Drops every league-only function and table from migrations 20-21. Kept because migration 22 uses
-- them: private.regions, region_code on schools/institutions, private.league_identity, private.league_require.
-- All league rows were fictional demo data.

drop function if exists
  public.league_me(),
  public.league_join(text, boolean),
  public.league_update_profile(text, boolean, boolean),
  public.league_leave(),
  public.league_find_match(text, text),
  public.league_match(uuid),
  public.league_submit(uuid, smallint[]),
  public.league_board(text, text, smallint, uuid, text),
  public.league_history(text),
  public.league_seasons(),
  public.league_tournaments(),
  public.league_collection(),
  public.league_practice(text),
  public.league_practice_check(uuid, smallint),
  public.league_close_season(text, date, date),
  private.league_settle(uuid),
  private.league_sweep(uuid),
  private.league_apply(private.ranked_matches, uuid, text, integer),
  private.league_refresh_boards(uuid, text, smallint, text),
  private.league_rating(uuid, uuid, text, text, smallint),
  private.league_pseudonym(),
  private.league_require_player(),
  private.league_active_season(),
  private.league_setting(text);

drop table if exists
  private.competitive_rewards,
  private.regional_titles,
  private.leaderboard_entries,
  private.rating_transactions,
  private.match_results,
  private.matchmaking_queue,
  private.match_participants,
  private.ranked_matches,
  private.tournaments,
  private.question_bank,
  private.competitive_ratings,
  private.competitive_profiles,
  private.seasons,
  private.league_subjects,
  private.league_settings,
  private.league_tiers;
