-- UNVERIFIED until run. Disposable or demo database only. Apply migrations through
-- 20261215000012 first. Fictional fixtures; everything is rolled back.
begin;

insert into private.schools (id, name, status) values ('81000000-0000-0000-0000-000000000001', 'SD Fiktif Uji', 'verified');
insert into private.school_classes (id, school_id, level, name, academic_year)
  values ('82000000-0000-0000-0000-000000000001', '81000000-0000-0000-0000-000000000001', 'sd', '2A', '2026/2027');
insert into private.accounts (id, username) values
  ('83000000-0000-0000-0000-000000000001', 'ujialya'), ('83000000-0000-0000-0000-000000000002', 'ujiraka');
insert into private.school_students (school_id, local_code, account_id, nickname) values
  ('81000000-0000-0000-0000-000000000001', 'U1', '83000000-0000-0000-0000-000000000001', 'Alya'),
  ('81000000-0000-0000-0000-000000000001', 'U2', '83000000-0000-0000-0000-000000000002', 'Raka');
insert into private.student_memberships (account_id, school_id, class_id, level) values
  ('83000000-0000-0000-0000-000000000001', '81000000-0000-0000-0000-000000000001', '82000000-0000-0000-0000-000000000001', 'sd'),
  ('83000000-0000-0000-0000-000000000002', '81000000-0000-0000-0000-000000000001', '82000000-0000-0000-0000-000000000001', 'sd');
insert into private.consents (account_id, scope, version, status) values
  ('83000000-0000-0000-0000-000000000001', 'student_data', 'v1', 'granted'),
  ('83000000-0000-0000-0000-000000000002', 'student_data', 'v1', 'granted');
insert into private.invitations (account_id, school_id, purpose, code_hash, expires_at) values
  ('83000000-0000-0000-0000-000000000001', '81000000-0000-0000-0000-000000000001', 'activation', repeat('1', 64), now() + interval '1 day'),
  ('83000000-0000-0000-0000-000000000002', '81000000-0000-0000-0000-000000000001', 'activation', repeat('2', 64), now() + interval '1 day'),
  ('83000000-0000-0000-0000-000000000001', '81000000-0000-0000-0000-000000000001', 'device', repeat('3', 64), now() + interval '1 day'),
  ('83000000-0000-0000-0000-000000000001', '81000000-0000-0000-0000-000000000001', 'reset', repeat('4', 64), now() + interval '1 day');
insert into private.student_cards (account_id, token_hash) values ('83000000-0000-0000-0000-000000000001', repeat('c', 64));

grant select on private.devices, private.pin_credentials, private.invitations to service_role;
set local role authenticated;
do $$ begin
  begin
    perform public.svc_pin_login_target('ujialya', null, repeat('d', 64));
    raise exception 'authenticated unexpectedly allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

set local role service_role;
do $$
declare
  r jsonb;
  pin text := 'scrypt$32768$8$1$c2FsdA$aGFzaA';
  family text := repeat('d', 64);   -- one family phone
  other text := repeat('e', 64);    -- an unregistered phone
begin
  -- Code bound to another username behaves like a wrong code and is not consumed.
  r := public.svc_claim_sd_activation(repeat('1', 64), 'ujiraka', family, pin, 'HP keluarga');
  if r ->> 'reason' is distinct from 'invalid_code' then raise exception 'code accepted for other username: %', r; end if;
  r := public.svc_claim_sd_activation(repeat('1', 64), 'UjiAlya', family, pin, 'HP keluarga');
  if not (r ->> 'ok')::boolean then raise exception 'SD activation failed: %', r; end if;
  r := public.svc_claim_sd_activation(repeat('1', 64), 'ujialya', other, pin, 'HP lain');
  if (r ->> 'ok')::boolean then raise exception 'SD code reused'; end if;

  -- Sibling on the same family phone.
  r := public.svc_claim_sd_activation(repeat('2', 64), 'ujiraka', family, pin, 'HP keluarga');
  if not (r ->> 'ok')::boolean then raise exception 'shared family device refused: %', r; end if;

  -- Username + registered device: device_ok. Unregistered device or card only: not ok.
  r := public.svc_pin_login_target('ujialya', null, family);
  if not (r ->> 'device_ok')::boolean then raise exception 'registered device not recognized: %', r; end if;
  r := public.svc_pin_login_target('ujialya', null, other);
  if (r ->> 'device_ok')::boolean then raise exception 'unregistered device accepted'; end if;
  r := public.svc_pin_login_target(null, repeat('c', 64), other);
  if (r ->> 'device_ok')::boolean or r ->> 'account_id' <> '83000000-0000-0000-0000-000000000001' then
    raise exception 'card on new device should resolve but not be trusted: %', r;
  end if;
  r := public.svc_pin_login_target(null, repeat('f', 64), family);
  if (r ->> 'ok')::boolean then raise exception 'unknown card resolved'; end if;

  -- Five wrong PINs lock the account.
  for i in 1..5 loop perform public.svc_record_pin_result('83000000-0000-0000-0000-000000000001', false, family); end loop;
  r := public.svc_pin_login_target('ujialya', null, family);
  if r ->> 'reason' is distinct from 'locked' then raise exception 'lockout not applied: %', r; end if;

  -- New device with a device code, then reset PIN revokes all other devices.
  r := public.svc_register_device(repeat('3', 64), 'ujialya', other, 'HP baru');
  if not (r ->> 'ok')::boolean then raise exception 'device registration failed: %', r; end if;
  r := public.svc_register_device(repeat('3', 64), 'ujialya', repeat('9', 64), 'HP ketiga');
  if (r ->> 'ok')::boolean then raise exception 'device code reused'; end if;
  r := public.svc_reset_pin(repeat('4', 64), 'ujialya', pin, other, 'HP baru');
  if not (r ->> 'ok')::boolean then raise exception 'reset failed: %', r; end if;
  if exists (select 1 from private.devices where account_id = '83000000-0000-0000-0000-000000000001'
             and token_hash = family and revoked_at is null) then
    raise exception 'reset did not revoke old devices';
  end if;
  if (select locked_until from private.pin_credentials where account_id = '83000000-0000-0000-0000-000000000001') is not null then
    raise exception 'reset did not clear lockout';
  end if;
  -- Sibling stays registered on the family phone.
  r := public.svc_pin_login_target('ujiraka', null, family);
  if not (r ->> 'device_ok')::boolean then raise exception 'sibling lost family device'; end if;
  r := public.svc_reset_pin(repeat('4', 64), 'ujialya', pin, other, 'HP baru');
  if (r ->> 'ok')::boolean then raise exception 'reset code reused'; end if;
end $$;
reset role;

-- New-model SD account counts as an SD student for existing learning features.
do $$ begin
  if not private.is_sd_student('83000000-0000-0000-0000-000000000001') then raise exception 'bridge to SD features missing'; end if;
  update private.student_memberships set ends_on = current_date - 1, starts_on = current_date - 30
    where account_id = '83000000-0000-0000-0000-000000000001';
  if private.is_sd_student('83000000-0000-0000-0000-000000000001') then raise exception 'ended membership still SD student'; end if;
end $$;

select 'alternate_login: semua pemeriksaan lulus' as result;
rollback;
