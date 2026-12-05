-- 지출 분류에 '미용'을 더한다(사용자 2026-12-05 "미용을 추가로 만들라니깐 피부미용진료 등등도 있을 수 있으니", D-065 보충 4).
-- 미용실·네일·왁싱·피부관리·피부미용 시술처럼 받는 서비스는 '미용', 화장품 같은 물건은 그대로 '뷰티·화장품'.
-- 자리는 뷰티·화장품(13) 바로 뒤 14이고, 그 뒤 분류는 한 칸씩 민다. 이미 '미용'이 있는 가구는 건드리지 않는다.
update public.categories c set sort = c.sort + 1
where c.type = 'expense' and c.sort >= 14
  and not exists (select 1 from public.categories m where m.household_id = c.household_id and m.type = 'expense' and m.name = '미용');

insert into public.categories (household_id, type, name, sort)
select h.id, 'expense', '미용', 14 from public.households h
on conflict (household_id, type, name) do nothing;

-- 새로 만드는 가구의 기본 분류도 같은 목록으로(20261015200000_detailed_categories.sql에서 '미용'만 더함)
create or replace function public.create_household(p_display_name text, p_spouse_role text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  hh uuid;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_spouse_role is null or p_spouse_role not in ('husband', 'wife') then
    raise exception 'invalid_role' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.members where user_id = uid) then
    raise exception 'already_in_household' using errcode = 'P0001';
  end if;

  insert into public.households default values returning id into hh;
  insert into public.members (household_id, user_id, display_name, role, spouse_role)
    values (hh, uid, btrim(p_display_name), 'owner', p_spouse_role);

  insert into public.categories (household_id, type, name, sort)
  select hh, 'expense', n, o::int
  from unnest(array['식비','외식','카페','배달','장보기',
                    '주방용품','욕실·청소','세제·소모품','수납·정리','가전·전자','가구·인테리어','생활용품',
                    '뷰티·화장품','미용','의류·잡화','쇼핑',
                    '교통','차량·주유','통신',
                    '관리비','월세·주거','대출이자','보험','세금·수수료',
                    '구독','의료','건강·운동','교육','자녀',
                    '문화','여행·숙박','선물·용돈','경조사','기타']) with ordinality as t(n, o);
  insert into public.categories (household_id, type, name, sort)
  select hh, 'income', n, o::int
  from unnest(array['월급','부수입','용돈','이자·배당','환급·캐시백','기타']) with ordinality as t(n, o);

  insert into public.payment_methods (household_id, name, kind, owner, sort) values
    (hh, '생활비 통장', 'account', 'shared', 1),
    (hh, '현금', 'cash', 'entered_by', 2);

  return hh;
end;
$$;
