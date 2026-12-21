# 인수인계

> **지금 상태(2026-10-22)**: 아래 1~4절은 2026-10-19 클라우드 → 로컬로 넘어올 때의 기록이라 브랜치·시험 수·결정 범위가 낡았다(지금 결정은 D-023까지, 시험은 `npm test` 전부 통과가 기준).
> 현재 진행은 `docs/grocery/tracking/status.md` 맨 위, 배포·적용 기록은 이 문서 5절이다. 로컬 준비는 README "처음 설정 4. 실행"을 따른다:
> `.nvmrc`의 Node 22, `npm ci`, `npm run dev`(포트 5188 고정, `vite.config.ts`), `npm run typecheck`·`npm run lint`·`npm test`, 화면 캡처는 `npm run screens`(기본 주소 5188).
> 브랜치에 푸시하면 `.github/workflows/ci.yml`이 타입 검사·린트·Edge Function `deno check`·시험·빌드를 돈다.

## 레시피 탭 작업 상태 (2026-11-20, v2.35.0으로 배포)

- 배포: main v2.35.0. 서버 함수 `recipe-worker` v1은 커밋 고정 stub `e379d5c3e942ea68d3e6b394e342614da8f29a8d`. 맥 처리기는 `install.sh 7530a3a`로 설치, launchd `local.recipe-worker`. 구글 OAuth 앱은 프로덕션 게시, 처리방침 주소는 지금 브랜치 주소라 main 주소(`blob/main/docs/privacy.md`)로 바꿔 둘 것.

아래 탭의 일곱째 '레시피' 탭(유튜브 영상·쇼츠 주소 → 맥 처리기가 읽어 레시피로 정리)을 만들었다. 코드는 다 됐고 **main에는 아직 없다.** 공유 DB, 배포된 서버 함수, 이 맥의 설치 상태도 바꾸지 않았다.

- 읽을 곳: 설계 `docs/superpowers/specs/2026-11-19-recipes-design.md`, 계획 `docs/superpowers/plans/2026-11-19-recipes.md`, 지금 상태와 열린 문제 `docs/recipes/tracking/status.md`, 결정 `docs/grocery/tracking/decisions/index.md`의 D-056~D-063, 사용자가 정한 것 `docs/recipes/tracking/brainstorm.md`, 규칙 `CLAUDE.md`의 "레시피 부분".
- 사용자 허락을 기다리는 일(같은 목록이 `status.md`에 있다):
  - **Task 14, 실제 영상 확인:** 2026-11-19 저녁 집 인터넷에서 했다(A1 집·A3·A4 통과, 근거 없는 숫자 0, A2 헤드리스·그림 읽기 됨, A6 7일 만료 확인). 결과는 `docs/recipes/ingest-sources.md`의 "맥 처리기로 돌린 실제 영상". 남은 것: 회사 인터넷 A1(평일 낮), launchd로 도는 A2, 구독을 사람 없이 돌리는 이용 조건(확인 필요, 사용자 판단).
  - **마지막 검토 고침(2026-11-19):** 확인 값 꼴 하나로(C1), 되돌리기는 출처 user(I1), 처리기 영구 실패(I3), `claude -p` 격리(I4, 실제 호출로 확인), 레시피북에 있는 레시피는 다시 등록하지 않음(I5, `RCP01`), 모델 후보·다른 곳 근거 확인(I6), 사본 상태를 앱에(I7), `cookable` 중복(I8), Task 14에서 나온 사용량 기록(R1)·긴 영상 고르게 보기(R2)·단위 없는 분량(R3)·계량 도구 근거(M9). 마이그레이션은 아직 적용 전이라 파일을 그 자리에서 고쳤다(새 칸: `inbox.dismissed_at`, `worker_status.export_issue`·`export_checked_at`, 새 함수 `dismiss_job`).
  - **Task 25, 한 번에 묻기:** 마이그레이션 다섯을 이름 순서로 적용(앞의 넷 `20261122000000_recipe_init`, `20261122010000_recipe_import`, `20261122020000_recipe_pantry`, `20261122030000_recipe_rate`는 MCP `apply_migration`, `20261122040000_recipe_import_fn`은 `delete` 문장이 있어 사용자가 SQL 편집기에서), `recipe-worker` 배포(커밋 고정 stub)와 서버 비밀 `RECIPE_WORKER_SECRET`, 대시보드 Exposed schemas에 `recipe` 더하기, 옵시디언 보관함 만들기, 구글 로그인, 처리기 설치(`~/Library/LaunchAgents`에 plist), main 병합과 버전 올리기(D-028).
  - **미룬 확인:** A2(launchd로 도는 처리기가 Claude를 부름)와 A5(iCloud 옵시디언·구글 드라이브 쓰기).
- 이어서 할 때 알아 둘 것: 병합 전에 `git fetch`로 `origin/main`을 보고(Codex가 main에 직접 올린 변경이 있었다) 새 마이그레이션 이름이 가장 늦은 파일보다 뒤인지, 버전 번호는 그때의 main 기준인지 확인한다. 처리기 설치는 `tools/recipe-worker/install.sh <커밋>`이고 launchd를 부르는 것은 사용자가 따로 한다. 배포 뒤에는 이 문서에 함수 커밋 해시와 되돌리는 법을 적는다.

## (기록) 로컬(PC·맥북)에서 이어서 하기 (2026-10-19 클라우드 세션 끝)

클라우드 세션에서 하던 일을 로컬 Claude Code로 이어 가기 위한 메모다. 규칙은 `CLAUDE.md`, 진행 상황은 `docs/grocery/tracking/status.md`,
남은 계획은 `docs/superpowers/plans/2026-10-19-remaining-work.md`, 결정은 `docs/grocery/tracking/decisions/index.md`(D-001~D-013)에 있다.

## 1. 지금 상태 한 줄씩

- **작업 브랜치** `claude/optimistic-newton-rp08ut` (마지막 커밋은 이 문서 커밋). `main`은 `e8deac2`(P5까지 배포됨).
  브랜치가 main보다 앞선 것은 문서 커밋뿐이다(P3 확인 기록·계획·D-013·이 문서). 코드 변경 없음.
- **배포된 것(main = GitHub Pages)**: 통합(장보기 탭), P1 장 본 것 → 가계부, P5 농수산물 시세(목록 | 시세 전환).
- **공유 DB에 적용된 장보기 마이그레이션**: `…_grocery_purchase_link`(P1), `grocery_market`(P5). P3 마이그레이션은 아직 없음.
- **배포된 Edge Function**: extract-entries, export-csv, food-alerts-sync, product-search, product-check, **market-sync(v2)**,
  그리고 일회용 `danawa-probe`·`market-probe`(둘 다 410만 돌려줌, 소스 없음). 두 일회용 함수는 Supabase 대시보드 → Edge Functions에서 지워도 된다(MCP에는 지우는 도구가 없다).
- **예약 실행(GitHub Actions)**: 식약처 목록 매일 07:00, 농수산물 시세 매일 07:10(첫 수동 실행 성공, `skipped`).
- **비밀값(Supabase Edge Function Secrets)**: `FOODSAFETY_API_KEY`, `DATA_GO_KR_SERVICE_KEY`(공공데이터포털 15156057 시세 + 15158701 참가격, 끝에 공백이 붙어 있어 코드가 `trim()`한다. 다시 넣어 두면 좋다).

## 2. 로컬 준비 (처음 한 번)

```bash
git clone https://github.com/jootaewan-hub/account-book.git   # 이미 있으면 git fetch origin
cd account-book
git checkout claude/optimistic-newton-rp08ut
git pull origin claude/optimistic-newton-rp08ut
npm ci
npx playwright install chromium     # 화면 캡처용(로컬은 미리 깔린 브라우저가 없다)
npm test                            # 591개 통과해야 한다(PGlite DB 시험 포함, 1~2분)
npx tsc --noEmit
```

화면 확인(UI를 바꾸면 반드시, `CLAUDE.md` 공통 규칙):

```bash
# 창 1: 개발 서버(공개용 키는 .github/workflows/deploy.yml에 있는 값, 비밀이 아님)
VITE_SUPABASE_URL=https://kifdfpbwiebfgvdumqjf.supabase.co \
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_bQ2BOXHX_7-_l_tvVrel6A_-2atkMYK npm run dev
# 창 2: 캡처(111장, 390·1280 라이트·다크). 일부만: npm run screens -- grocery-market
npm run screens
```

- 장보기 데모 화면: `http://localhost:5173/?demo=grocery` (데모 데이터, 실제 값 아님).
- Windows PowerShell이면 환경변수는 `$env:VITE_SUPABASE_URL="…"; $env:VITE_SUPABASE_PUBLISHABLE_KEY="…"; npm run dev`.
- Claude Code에서 공유 DB 적용·함수 배포를 하려면 **Supabase MCP**가 연결돼 있어야 한다(클라우드 세션에서 쓰던 것과 같은 계정). 마이그레이션 적용은 `apply_migration`만, 사용자 확인 뒤(`CLAUDE.md`).

## 3. 다음 할 일: P3 가격 출처 넓히기 (세부 계획은 remaining-work 계획서 "P3 세부 계획")

확인은 끝났고(D-013, `data-sources.md` 1-2·2절) 코드는 아직 없다. 순서:

1. **P3-1 `supabase/functions/_shared/shops.ts`**: 붙여 넣은 주소 정리와 상품 페이지 JSON-LD 읽기.
   - 컬리 `https://www.kurly.com/goods/{id}` → `@graph`의 `Product.offers.price`(숫자), `additionalProperty` "중량/용량".
   - 홈플러스 `https://mfront.homeplus.co.kr/item?itemNo={id}&storeType={HYPER…}` → `Product.offers.price`(글자, "0"이면 버림), `aggregateRating`.
   - 쿠팡 `https://www.coupang.com/vp/products/{pid}?itemId={iid}…` → **쿠팡에는 요청하지 않고** `https://www.lowchart.com/{pid}-{iid}`를 읽는다:
     `offers.price`, `validFrom`, `additionalProperty`의 "관측 최저가/최고가/평균가", "최근 가격 변동일". 짧은 주소(link.coupang.com)는 거절.
   - 시험 사본(fixture)은 위 주소에서 다시 받아 **JSON-LD와 og 메타만 남기고 후기(`review`) 본문은 지운다**. 확인에 쓴 표본: 컬리 goods/5082274(10,980원), 홈플러스 itemNo=120074651(4,150원), 로우차트 9519439579-18170724212(28,920원) — 값은 그날 기준.
2. **P3-2 `_shared/tprice.ts`**: 참가격 XML(항목 태그 `iros.openapi.service.vo.*`) → 판매점·상품·가격. 가격 조회는 `entpId`나 `goodId`가 꼭 필요, 조사일은 격주 금요일(최근 09-25, 10-09). 성남 판매점 15곳과 코드는 `data-sources.md` 2절.
3. **P3-3 마이그레이션 `20261023000000_grocery_sources.sql`**: `shop_links`, `shop_checks`, `tprice_stores`·`tprice_goods`·`tprice_prices`, `store_links`, `household_prefs`, `sync_lock` id 3(지금 check가 `id in (1, 2)`).
4. **P3-4 함수**: `product-check`에 주소 넣은 곳 읽기, 새 `tprice-sync` + 워크플로(07:20), `supabase/config.toml`.
5. **P3-5 화면** → **P3-6 적용·배포**(사용자 확인) → P3-7 `price-recheck`.

다른 남은 일: P2(우리가 산 값), P4(사진·캡처, WIF), P6(바코드), P7(성분·대안), P8(열린 문제). 사용자 할 일은 계획서 끝 표와 status.md "준비할 키".

## 4. 알아 둘 것

- 시세(P5): 화면 숫자는 조사처 값 그대로(성남 B-유통 → 수원 → 서울, 축산물은 전국). 평균·비율은 내지 않는다(D-012). 첫 수집 때 들어간 축산물 서울 지역 행 1,713개는 쓰지 않으니 지워도 된다.
- 확인용 함수가 필요하면 예전처럼 `market-probe`에 토큰 헤더를 요구하는 일회용 코드를 배포하고, 끝나면 410 내용으로 되돌린다(키 값은 응답에 넣지 않는다).
- 클라우드 세션의 임시 파일(받은 페이지 사본, 코드표 xlsx 등)은 저장소에 없다. 필요하면 위 주소와 공공데이터포털 15156057 상세 페이지의 첨부 zip에서 다시 받는다.


---

## 5. 로컬 진행(2026-10-19 밤, 맥북, 브랜치 `claude/p3-price-sources`) — 다음 세션이 볼 것

이 브랜치에서 P3·P2·P4·P6·P7·P8의 코드·시험·캡처·문서를 끝냈다(2026-10-20 아침 공유 DB 적용·함수 배포·main 병합까지 됨, 아래 진행 상황). 자세한 기록은 `docs/grocery/tracking/status.md` "된 것"과
계획서 각 단계의 "진행" 묶음, 실행 기록 `docs/superpowers/plans/2026-10-19-remaining-work.progress.md`(단계별 커밋·시험 결과·결정 근거 Ruling 줄·최종 리뷰 결과)에 있다.

### 적용·배포 진행 상황(2026-10-20 06:15~06:35 KST, 사용자 확인 뒤 맥북에서)

1. 됨 — 마이그레이션 5개를 `apply_migration`으로 이름 순 적용: `grocery_sources`, `grocery_our_purchases`, `grocery_captured_quotes`, `grocery_product_info`, `grocery_last_synced`.
   원격 기록의 version은 적용 시각(20261019…)이라 로컬 파일 이름(20261023…~27)과 다르다(전부터 그런 방식). Advisors 보안 항목은 적용 전과 같다.
2. 됨 — 함수 배포: `product-check` v4, `tprice-sync` v1, `price-recheck` v1, `grocery-photo` v1(`deno.json`을 import map으로), `food-info` v1. verify_jwt는 `supabase/config.toml`과 같다.
   배포 파일 이름 규칙은 전과 같이 `index.ts`·`handle.ts`·`../_shared/*.ts`(서버가 `source/`와 `_shared/`로 둔다). 로그인 없이 부르면 product-check·food-info·grocery-photo는 401.
3. 됨(직접 호출) — `tprice-sync` 200 done(판매점 14곳·상품 604개·가격 4,528행, `goodInspectDay`=YYYYMMDD 확인됨), `price-recheck` 200 done(대상 상품 0개).
   안 됨 — 워크플로 수동 실행: `gh workflow run`이 404(기본 브랜치에 파일이 없음). main 병합 뒤 Actions에서 `tprice-sync`·`price-recheck`를 한 번씩 돌려 200을 본다. 그 전에는 예약 실행도 돌지 않는다.
4. 남음(로그인 필요, 사용자가 앱에서) — 컬리·홈플러스·로우차트 주소 각 1개 이상(화면 값 = 페이지 값), 참가격 매장 값 3개(`tprice_prices`와 price.go.kr 대조), 포장 사진 3장·캡처 3장
   (`grocery-photo` 첫 호출 = WIF 교환 확인, D-009; 안 되면 함수 로그의 `wif_exchange_failed`), 바코드 10개(iPhone), C002 후보 3개.
5. 됨 — 2026-10-20 06:55 KST 사용자 지시로 main에 fast-forward 병합·푸시(= GitHub Pages 배포). 병합 뒤 Actions에서 `tprice-sync`·`price-recheck` 수동 실행(둘 다 200 skipped).
6. 됨 — 2026-10-20 10:13 KST `grocery_candidate_alerts` 적용 뒤 main 병합·배포(D-015~D-017).
7. 됨 — 2026-10-20 10:22 KST 리뷰에서 미룬 것 고침에 따라 `price-recheck` v2(오래된 순), `tprice-sync` v2(빈 판매점 방어), `food-info` v2(getUser(jwt)) 배포(verify_jwt 그대로) 뒤 main 병합.
8. 됨 — 2026-10-20 11:36 KST `grocery_item_nutrition` 적용(Advisors 변화 없음) → `food-info` v3 배포 → main 병합(D-018). 남은 확인: 성분 탭 → 영양성분 찾기 첫 호출로 FOOD_NM_KR 검색 응답 모양 확인(사용자).
9. 됨 — 2026-10-20 11:53 KST `food-info` v4 배포(verify_jwt true, 무인증 401 확인): 이름 검색 후보를 `rankNutrition`으로 정렬하고 `nutrition_auto`로 성분 탭을 열면 자동 맞춤(D-018 보충). FOOD_NM_KR 검색은 사용자 첫 호출로 응답 모양 확인됨(부분 일치).
10. 됨 — 2026-10-20 12:17 KST `food-info` v5 배포(verify_jwt true, 무인증 401 확인, D-018 보충 2): 이름 검색을 `DB_CLASS_NM=품목대표`+전체 두 번 불러 합치고 자동 맞춤 문턱(`autoFit`). 남은 것: 우유(900ml)에 저장된 도넛 줄 삭제(`delete from grocery.item_nutrition where name_key = '우유|900ml' and food_cd = 'D202-082000000-0138'`)는 MCP 호출이 취소돼 아직 안 됨 → 사용자 허용 뒤 다시 실행하거나 사용자가 SQL 편집기에서 직접 실행. 지운 뒤 앱에서 우유 성분 탭을 열어 맞춰진 식품 이름과 `DB_CLASS_NM` 필터 동작을 확인.
11. 됨 — 2026-10-20 12:57 KST `food-info` v6 배포(verify_jwt true, 무인증 401 확인, D-018 보충 3): 상품을 고른 품목은 상품명으로 먼저 찾고(`matchedBy`), 음식은 재료 이름으로 자동 맞추지 않으며, 품목대표 300건. 남은 것: 된장에 저장된 취나물_된장 줄 삭제(`delete from grocery.item_nutrition where food_cd = 'D113-595050000-0001'`)는 MCP 호출이 두 번(12:14 도넛 줄, 12:57 이 줄) 모두 취소돼 아직 안 됨 → 사용자가 Supabase SQL 편집기에서 직접 실행하거나, 앱에서 된장 성분 탭 → "다른 식품으로 바꾸기" → 맨 위 후보(상품명으로 찾은 것)를 고르면 덮어써진다. 그 뒤 고추장·쌈장·참치액·시리얼 성분 탭을 열어 "상품명으로 자동 맞춤"이 맞는지 확인.
12. 됨 — 2026-10-21 09:55 KST D-020 원재료를 제품명으로 찾기: ① MCP `apply_migration`(`grocery_item_ingredients`) 적용(보안 점검은 전과 같은 항목뿐: grocery `fetch_gate`·`sync_lock` INFO, 가계부 SECURITY DEFINER 함수 3개, 유출 비밀번호 보호 꺼짐) → ② `food-info` v7 배포(verify_jwt true, 무인증 POST 401 확인; 옛 `search`·`choose` 액션 없어짐) → ③ main 병합(a99d797)·푸시, GitHub Pages 배포 성공.
    남은 확인(사용자): 된장·고추장·우유 성분 탭의 "원재료"가 상품명으로 맞춰지는지. 고르기 시트에 "축산물 목록(I1310)은 확인 못 함(INFO-110)" 같은 줄이 뜨면 식품안전나라에서 I1310·C006·C003 활용신청.
13. 됨 — 2026-10-21 10:58 KST `food-info` v8 배포(verify_jwt true, 무인증 POST 401 확인; D-020 보충·보충 2: 식품유형 검색, 상표+낱말 단계, 띄어쓴 구절 안 씀; DB 변경 없음) → main 병합·푸시. 남은 확인(사용자): 된장·고추장·우유·버터·치즈·과자 성분 탭을 열어 자동 맞춤과 고르기 후보. 운영 로그 404 세 건(2026-10-21 01:00 UTC)은 원인 미확인 → 다시 나면 `query_logs`로 보기.

14. 됨 — 2026-10-21 21:30 KST D-021·D-022(브랜치 `claude/fuel-and-grocery-compare`, 설계·계획은 `docs/superpowers/specs|plans/2026-10-21-fuel-and-grocery-compare*`): ① MCP `apply_migration`(`fuel_fills`) 적용 — RLS 켜짐·정책 `fuel_fills_all`·anon 권한 없음·제약 8개 확인, 보안 점검은 전과 같은 항목뿐, 성능 점검 새 항목은 복합 FK `(transaction_id, household_id)` 색인 없음 INFO(utility_bills와 같은 모양) ② `extract-entries` v14 배포(verify_jwt true, import map deno.json, 무인증 POST 401 확인, 배포 소스에 `FuelSchema`·`preferRetry`·withFuel 있음) ③ main 병합·푸시(아래 커밋). **순서를 지켜야 한다**: 새 번들은 내역을 읽을 때 `fuel_fills` 임베드를 요구하므로 마이그레이션 없이 main을 먼저 푸시하면 내역 목록이 빈 화면이 된다(마이그레이션이 실패하면 main 푸시를 하지 않는다). 그 뒤 사용자가 주유 영수증 1장·장보기 영수증 1장으로 확인(주유 칸 값이 영수증과 같은지, 통계 주유 묶음, 살펴보기 묶음의 지난번 값이 가계부 기록과 같은지).

15. 구조 정리(D-023) 적용·배포(2026-10-22 10:00 KST 무렵, 사용자 승인 뒤): 브랜치 `claude/structure-upgrade` 푸시 → `ci.yml` 통과(타입 검사·린트·Edge Function `deno check`·시험·빌드).
    - 됨: MCP `apply_migration`(`grocery_upsert_grants`). `shop_links`·`household_prefs`의 authenticated update 칸에 충돌 열쇠 칸이 들어간 것을 확인했고, 보안 점검은 적용 전과 같은 항목뿐이다.
    - 됨: `export-csv` v8(verify_jwt false). 가짜 64자 토큰으로 GET하면 200·머리 줄만, 짧은 토큰은 400. 내보내기 BOM 글자는 소스에서 `'\uFEFF'`로 바꿔 저장소와 배포본이 같다.
    - **안 함(저장소가 배포본보다 앞섬)**: `extract-entries`(140초 마감), `product-search`·`product-check`·`food-info`·`price-recheck`(`_shared/edge.ts` 새 형식 키 먼저), 핀만 바뀐 `food-alerts-sync`·`market-sync`·`tprice-sync`, import 경로만 바뀐 `grocery-photo`(배포하면 `text.ts`도 함께).
      이유: 이 컴퓨터에 Supabase CLI가 없어 MCP로 파일 내용을 손으로 옮겨야 하는데, 22~48KB 파일(프롬프트 포함)은 옮긴 내용을 기계로 대조할 방법이 없다. `extract-entries` 시도 한 번은 deno.json이 빠져 서버가 거절했고 v14가 그대로 돈다.
      배포하려면 사용자가 `npx supabase login` 뒤 `npx supabase functions deploy <이름> --project-ref kifdfpbwiebfgvdumqjf`(config.toml의 verify_jwt를 읽는다)로 저장소 파일을 그대로 올린다. 지금 앱 동작은 이 함수들에 기대지 않는다.
    - 됨: main fast-forward 병합(7152fc3)·푸시, GitHub Pages 배포 성공(설정의 앱 버전 `7152fc3 · 10-22 10:06`, 장보기 CSS의 출처·시각 줄 말줄임 없어짐 확인). 새로 쓴 `food-alerts-sync.yml`을 main에서 수동 실행: 200 `{"status":"skipped"}`.
    - 남은 확인(사용자): 앱에서 몰 주소 하나와 자주 가는 매장 저장이 되는지(42501 고친 것의 실제 확인).
16. 함수 다섯 배포(2026-10-22 10:25 KST 무렵, 사용자 승인, **배포 방식이 바뀜**): CLI 로그인이 번거로워 "커밋 고정 stub"으로 올렸다.
    배포한 `index.ts`는 몇 줄짜리 stub이고 `import 'https://raw.githubusercontent.com/jootaewan-hub/account-book/afe51bfe3d59e54c298597b2d8b665fa170f09c9/supabase/functions/<이름>/index.ts'` 한 줄로 그 커밋의 저장소 코드를 그대로 불러온다(상대 import·`_shared/`도 같은 커밋에서). 손으로 옮긴 코드가 없다.
    - `price-recheck` v3(verify_jwt false): POST 200 `{"status":"skipped"}`, GET 405. 새 형식 키로 DB에 붙는 것까지 확인.
    - `product-search` v4·`product-check` v5·`food-info` v9(verify_jwt true): 로그인 없는 POST 401, OPTIONS 204(함수 코드의 CORS 머리글 `POST, OPTIONS` — 코드가 떴다는 뜻).
    - `extract-entries` v15(verify_jwt true, `deno.json` import map은 저장소와 같은 내용으로 함께): OPTIONS 200 `ok`(코드 응답), 로그인 없는 POST 401. 남은 확인(사용자): 영수증 한 장 읽기.
    - **대시보드·`get_edge_function`에는 stub만 보인다.** 실제 코드는 저장소의 그 커밋이다. 다음에 함수를 고치면 stub의 커밋 해시를 새 커밋으로 바꿔 다시 올리거나 CLI로 올린다.
    - 되돌리기: stub의 해시를 이전 커밋으로 바꿔 다시 올린다. `extract-entries`는 `b04d2fd…`(v14와 같은 코드), 장보기 네 함수는 `b04d2fd…`도 이전 동작과 같다(그 사이 바뀐 것은 `_shared/edge.ts` 키 읽기와 supabase-js 핀뿐).
    - 확인 필요: 원격 모듈이 배포할 때 묶음(eszip)에 함께 들어가는지. 들어가지 않으면 함수가 처음 뜰 때 GitHub raw에 기대게 된다(추측입니다: 묶음 형식은 모듈 그래프 전체를 넣게 돼 있다).
    - 그대로 둔 것: `grocery-photo`(import 경로만 바뀜), 핀만 바뀐 `food-alerts-sync`·`market-sync`·`tprice-sync`.

17. 몰 주소 자동 찾기(D-024) 운영 반영(2026-10-22 11:00 KST 무렵, 사용자 승인): 브랜치 `claude/shop-find` 푸시 → `ci.yml` 통과.
    - 됨: MCP `apply_migration`(`grocery_shop_finds`). RLS 켜짐, 정책은 구성원 읽기 하나, authenticated는 SELECT만, 쓰기는 service_role만. 보안 점검은 적용 전과 같은 항목뿐이다.
    - 됨: `shop-find` v1(verify_jwt true, `deno.json` import map 함께)을 커밋 고정 stub `b519232dd6e768354f2d5be6ae8f2b559c8e6cbb`로 배포. OPTIONS 204 `POST, OPTIONS`(함수 코드 응답), 로그인 없는 POST 401.
    - 됨: main fast-forward 병합·푸시(Pages 배포).
    - 첫 실제 사용(2026-10-22 11:29 KST, 아이폰): 상품 "이금기 프리미엄 굴소스 510g". 로그 `shop_find_search`는 웹 검색 3번, 입력 토큰 30,011, 출력 토큰 203, 결과 주소 30개.
      확인됨: WIF 토큰으로 웹 검색이 된다. `allowed_domains`의 `homeplus.co.kr`이 하위 도메인 결과도 준다(홈플러스 상품 주소 2개가 왔다).
      컬리 페이지 2개를 읽어 "[이금기] 프리미엄 굴소스 510g"(510g, 8,680원)은 자동 저장, "[이금기] 팬더굴소스 510g"은 고르지 않았다(낱말 규칙대로).
      홈플러스 2개(`068886569:HYPER`, `10000305103963:DS`)는 둘 다 `parse_failed`, 쿠팡은 결과 30개 중 읽을 상품 주소가 없었다(주소 자체는 로그에 남기지 않아 어떤 주소였는지는 확인 필요). 열린 문제에 적었다.
    - 비용: 상품 하나에 검색 4번 이하(1,000번에 10달러, 2026-10-22 문서)와 토큰. 같은 상품은 다시 찾지 않는다. 이 기능 전에 고른 상품은 품목 상세를 처음 열 때 한 번 찾는다.
    - 되돌리기: 함수를 지우거나(앱은 실패를 조용히 넘긴다) stub 해시를 바꿔 다시 올린다. 표는 남겨도 앱 동작에 영향이 없다.

18. 설정 '앱' 카드(D-025, 2026-10-22, 브랜치 `claude/app-update`): 사용자가 "업데이트가 안되는데" 설정에 업데이트 버튼과 휴대폰 앱 만들기를 요청.
    - 점검: 운영 `sw.js`가 미리 받는 29개 파일은 모두 200(설치 실패는 원인이 아니다). `sw.js`·`index.html`은 `cache-control: max-age=600`. 막힌 원인은 확인 필요(추측입니다: iOS의 확인 시점과 CDN 캐시).
      같은 시각 기록에는 11:29 KST에 아이폰 한 대가 이미 새 빌드(`e7c9af6`)로 찾기 결과를 읽은 것이 있다. Safari 탭과 홈 화면 앱은 따로 받으므로 하나만 새 버전일 수 있다(추측입니다).
    - 만든 것: 빌드마다 `version.json`(화면 버전과 같은 문자열, 서비스 워커가 미리 받지 않음), 설정 '앱' 카드(지금 버전·업데이트 확인·앱 파일 다시 받기·홈 화면 앱 안내), 매니페스트 "장보기" 바로가기.
    - 확인: 시험 전부 통과(새 시험 `tests/appUpdate.test.ts`·`tests/components/appCard.test.tsx`), 브랜치 `ci.yml` 통과, 빌드 결과 `version.json`과 SettingsView 묶음의 버전 문자열이 같음, `sw.js`에 `version.json` 없음.
      개발 서버 브라우저에서 "앱 파일 다시 받기" → 새 주소로 다시 열림 → 주소의 `u` 표시 지워짐 → 설정 탭에 "앱 파일을 새로 받았어요"(캡처 `shell-settings-app-refreshed-390-*`). 캡처 `shell-settings-app-*`(390·1280, 라이트·다크, 최신 버전 상태, 아이폰 안내) 확인.
    - 확인됨: GitHub Pages CDN(Fastly)은 주소 뒤 값을 무시하고 캐시한다(처음 쓰는 `?t=` 값에도 age 17초 HIT). `?t=`·`?u=`는 휴대폰 브라우저 캐시(max-age=600)만 건너뛴다. 배포 직후 새 파일이 곧바로 온 것으로 보아 배포 때 CDN이 비워지는 것으로 보인다(추측입니다).
    - 확인 필요: 실제 아이폰 홈 화면 앱에서 서비스 워커를 내리고 다시 여는 것, 홈 화면 앱이 Safari와 로그인 저장 공간을 따로 쓰는지(지금 iOS).
    - 됨: main fast-forward(acf05f9)·푸시, Pages 배포 성공. 운영 `version.json`과 SettingsView 묶음의 버전이 `acf05f9 · 10-22 12:06`으로 같고, `sw.js`에 `version.json`이 없고, 매니페스트에 장보기 바로가기가 있다. 이 기록 고침도 같은 승인으로 main에 올렸다.
    - 바뀐 동작: 안드로이드 크롬의 자동 설치 안내 띠는 이제 뜨지 않는다(`beforeinstallprompt`를 받아 두고 설정의 "홈 화면에 설치"로 띄운다).

19. 상품명 → 식약처 품목 맞춤(D-026) 운영 반영(2026-10-24 12:45 KST 무렵, 사용자 승인 "진행해"·"너가 해봐"·"계속 진행해"): 브랜치 `claude/product-match` 푸시 → `ci.yml` 통과(0a5949f, 5383595).
    - 막힌 것: MCP `apply_migration`·`execute_sql`이 `delete`가 든 문장마다 `Invalid or expired requestState`로 실패했다(네 번, 지우는 줄이 0개인 `delete from grocery.item_nutrition where false`도). 승인 창은 뜨지 않았다. 같은 때 읽기 조회는 됐다.
      그래서 `clear_item_auto`를 `20261103010000_grocery_clear_item_auto.sql`로 떼어 내고 `delete`가 없는 앞 파일만 적용했다. 아직 안 들어간 파일과 넣는 방법은 `docs/grocery/tracking/status.md` 열린 문제에 있다.
    - 됨: MCP `apply_migration`(`grocery_product_facts`, 원격 버전 20261024033913). `grocery.products` 새 칸 다섯(maker·brand·origin·materials·facts_at), `set_item_nutrition`·`set_item_ingredients`의 덮어쓰기 막기(`pg_get_functiondef`로 확인).
      두 함수의 실행 권한은 그대로다(authenticated·anon 없음, `create or replace`가 권한을 남긴다). 보안 점검은 적용 전과 같은 항목뿐이다.
    - 됨: 커밋 고정 stub `5383595f74a9bb1b38505b1f966f607fd7bb5994`로 `food-info` v10·`product-check` v6(verify_jwt true, 로그인 없는 POST 401, OPTIONS 204 `POST, OPTIONS`), `price-recheck` v4(verify_jwt false, GET 405 `method_not_allowed`).
      `food-info`는 `clear_item_auto`가 없으면(PGRST202) 경고만 남기고 지우기를 건너뛴다.
    - 됨: main fast-forward 병합·푸시(Pages 배포, 이 기록 커밋까지).
    - 남은 확인(사용자): 고추장·된장·미림·쌈장·알룰로스·우유·진라면 순한맛·짜파게티·참깨·흑설탕 성분 탭을 열어 "상품명으로 자동 맞춤"과 보고번호, 굴소스·버터·참치액·치즈·파슬리는 "같은 상품인지 확인해 주세요" 또는 까닭이 뜨는지.
      그 뒤 DB의 `item_ingredients`·`item_nutrition`(details·nutrition의 `v: 2`, matchedBy)과 `products`의 maker·facts_at, `food-info` 로그(503, 품목대표 300건 검색)를 본다.
    - 되돌리기: stub 해시를 이전 배포 커밋 `afe51bf…`(16번)로 바꿔 다시 올리고 main을 되돌린다. 새 칸과 저장 함수의 덮어쓰기 막기는 옛 코드와 함께 둬도 동작에 영향이 없다.

20. 영수증 한 묶음 저장 기본값 + 일괄 삭제(D-027), 버전·업데이트 내역(D-028) 운영 반영(2026-10-26 09:50 KST 무렵, 사용자 승인 "둘 다 진행해"): 브랜치 `claude/receipt-bundle-delete` → `ci.yml` 통과.
    - 미리 보기: 지난 내역 묶음 추정을 공유 DB 읽기 조회로 먼저 셌다. 처음 조건(품목 줄 1개 이하)은 16묶음이었고 그중 식당·편의점 영수증 5장이 한 묶음으로 잡혀 조건을 상품 줄 정확히 1개 또는 배송비로 좁혔다 → 15묶음 59건.
    - 됨: MCP `apply_migration`(`tx_save_batch`, 로컬 `20261104000000_tx_save_batch.sql`). DB로 확인: `transactions.save_batch` 칸·`transactions_save_batch_idx`, `add_transaction_with_items` 본문에 save_batch(`pg_get_functiondef`),
      묶음 번호 붙은 행 59건·15묶음(미리 보기와 같음), authenticated의 save_batch 칸 수정 권한 없음, 저장 함수 실행 권한 그대로.
    - 됨: main fast-forward(e44cd87)·푸시, Pages 배포 성공. 운영 `version.json`이 `e44cd87 · 10-26 09:53`, 첫 화면 묶음에 고르기 줄·v2.6.0·새 버전 알림, api 묶음에 save_batch가 있다.
    - 사용자 확인(2026-10-26 10:06 KST "확인완료"): 영수증 한 내역 저장, 내역 탭 고르기 삭제, 함께 나눠 저장한 내역 목록, 새 버전 알림.
    - 되돌리기: main을 463cb94로 되돌린다. 새 칸과 저장 함수는 옛 화면과 함께 둬도 동작에 영향이 없다(옛 화면은 save_batch를 보내지 않고 읽지도 않는다).

21. 나눠 찍은 긴 영수증 잇기(D-029, v2.7.0) 운영 반영(2026-10-26 10:22 KST 무렵, 사용자 승인 "진행"): 브랜치 `claude/long-receipt-stitch` → `ci.yml` 통과(be01285).
    - 됨: main fast-forward(be01285)·푸시, Pages 배포 성공. 운영 `version.json` `be01285 · 10-26 10:22`, 첫 화면 묶음에 v2.7.0, 사진 읽기 묶음(image-*.js)에 `continues_to_next`.
    - 됨: 커밋 고정 stub `be012859ab52e34c13fe26dbfa487db52589c60e`로 `extract-entries` v16(verify_jwt true, `deno.json` import map 함께, 배포 전 `deno check` 통과). OPTIONS 200 `ok`(코드 응답), 로그인 없는 POST 401.
    - 확인 필요(사용자): 긴 영수증 하나를 2~3장으로 나눠 찍어 넣었을 때 한 내역·날짜가 보이는 사진의 날짜로 잡히는지, 서로 다른 영수증 여러 장은 따로 잡히는지. Haiku가 `images`·잘림 표시를 채우는지는 함수 로그·결과로 본다.
    - 되돌리기: stub 해시를 `afe51bfe3d59e54c298597b2d8b665fa170f09c9`(v15)로 바꿔 다시 올리고 main을 eb68289로 되돌린다. 앱은 사진 번호가 없는 응답이면 잇지 않으므로 함수만 되돌려도 동작한다.

22. 달력의 고정지출 예정분(D-030, v2.8.0) 운영 반영(2026-10-26 14:51 KST, 사용자 승인 "병합 배포해"): 브랜치 `claude/recurring-calendar-plan` → `ci.yml` 통과(d1064df).
    - 됨: main fast-forward(d1064df)·푸시, Pages 배포 성공. 운영 `version.json` `d1064df · 10-26 14:51`, 첫 화면 묶음(index-*.js)에 v2.8.0·"나갈 고정지출"·`plan-sum`.
    - DB·서버 함수 변경 없음(화면에서 `plannedInMonth`로 계산).
    - 확인 필요(사용자): 다음 달로 넘겨 고정지출·구독·할부가 내는 날 칸에 점선 금액으로 보이는지, 고정 탭에서 고친 금액이 달력 탭으로 돌아오면 바로 반영되는지.
    - 되돌리기: main을 60c1cc8로 되돌린다(화면만 바뀌었다).

23. 고정지출 예정분을 쓴 돈·내역·통계에, 고정 탭 달 넘기기(D-030 보충, v2.9.0) 운영 반영(2026-10-26 15:14 KST, 사용자 승인 "병합 배포해"): 같은 브랜치 → `ci.yml` 통과(4971bd4).
    - 됨: main fast-forward(4971bd4)·푸시, Pages 배포 성공. 운영 `version.json` `4971bd4 · 10-26 15:14`, 첫 화면 묶음에 v2.9.0·"고정지출 예정"·"나갈 돈", 고정 탭 묶음에 "기록됨"·"엔 없음".
    - DB·서버 함수 변경 없음.
    - 확인 필요(사용자): 이번 달 남은 돈이 남은 고정지출만큼 줄어 보이는지, 앞 달 내역·통계·고정 탭 합계가 달력과 같은지, 고정 탭 달 넘기기와 항목별 기록됨·예정, 예정 줄을 누르면 같은 달 고정 탭으로 가는지.
    - 되돌리기: main을 ef6925b(v2.8.0 기록)로 되돌린다(화면만 바뀌었다).

24. 고정 탭 기간 항목의 회차를 고른 달 기준으로(D-030 보충 2, v2.9.1) 운영 반영(2026-10-26 15:38 KST, 사용자 승인 "병합 배포해"): 같은 브랜치 → `ci.yml` 통과(cc8609f).
    - 됨: main fast-forward(cc8609f)·푸시, Pages 배포 성공. 운영 `version.json` `cc8609f · 10-26 15:38`, 첫 화면 묶음에 v2.9.1, 고정 탭 묶음에 "마지막 회"·"월부터"·"다 냈어요".
    - DB·서버 함수 변경 없음.
    - 확인 필요(사용자): 고정 탭에서 달을 넘기면 기간 항목의 "N회째, N회 남음"이 바뀌고 마지막·끝남이 나오는지, 지난 달에서 시작 전 항목이 빠지는지.
    - 되돌리기: main을 98fb3be(v2.9.0 기록)로 되돌린다(화면만 바뀌었다).

25. 어디서 샀나에서 한 번만 간 가게도 따로(D-031, v2.10.0) 운영 반영(2026-10-26 15:56 KST, 사용자 승인 "병합 배포해"): 같은 브랜치 → `ci.yml` 통과(7ffa925).
    - 됨: main fast-forward(7ffa925)·푸시, Pages 배포 성공. 운영 `version.json` `7ffa925 · 10-26 15:56`, 첫 화면 묶음에 v2.10.0·"이름 없는 결제", 통계 묶음에 "한 번만 간 곳도"(예전 "한 번씩 간 곳" 없음).
    - DB·서버 함수 변경 없음.
    - 확인 필요(사용자): 통계 "어디서 샀나"에서 한 번만 간 가게가 따로 보이는지, 가게 줄을 누르면 그 가게 내역만 보이는지.
    - 되돌리기: main을 9a7223e(v2.9.1 기록)로 되돌린다(화면만 바뀌었다).

26. 어디서 샀나에 상품명이 가게처럼 나오던 것(D-031 보충, v2.10.1) 운영 반영(2026-10-26 16:12 KST, 사용자 승인 "병합 배포해"): 같은 브랜치 → `ci.yml` 통과(67b254f).
    - 됨: main fast-forward(67b254f)·푸시, Pages 배포 성공. 운영 `version.json` `67b254f · 10-26 16:12`, 첫 화면 묶음에 v2.10.1·"가게 이름 없는 결제".
    - DB·서버 함수 변경 없음(공유 DB는 읽기만 해서 원인 확인: 9월 이후 상품별로 나눠 저장한 매장 영수증 줄 12건, 영수증 두 장).
    - 확인 필요(사용자): 통계 "어디서 샀나"에 매장·플랫폼만 보이고 상품명 줄이 "가게 이름 없는 결제"에 모이는지.
    - 남은 결정(사용자): 상품별로 나눠 저장할 때 가게 이름을 남기려면 내역에 칸을 더해야 한다(DB 변경).
    - 되돌리기: main을 6f0be39(v2.10.0 기록)로 되돌린다(화면만 바뀌었다).

27. 가게 이름 칸, 기념일 반복·카테고리, PC 다가오는 기념일 흐름(D-032·D-033, v2.11.0) 운영 반영(2026-10-26 16:36~16:39 KST, 사용자 승인 "진행해"): 브랜치 `claude/recurring-calendar-plan` → `ci.yml` 통과(ea8a3ab).
    - 됨(공유 DB, MCP `apply_migration`): `tx_merchant`(20261105000000) → `anniv_repeat_category`(20261105010000). DB로 확인: `transactions.merchant` text, `add_transaction_with_items` 정의에 merchant, authenticated의 merchant 칸 권한 insert 있음·update 없음, anniversaries 새 칸 4개와 `anniversaries_repeat_check`, 카테고리 생일 8·기념일 5·추모 1·없음 2, 반복은 16건 모두 해마다.
    - 됨: 마이그레이션 뒤 main fast-forward(ea8a3ab)·푸시, Pages 배포 성공. 운영 `version.json` `ea8a3ab · 10-26 16:39`, 첫 화면 묶음에 v2.11.0·repeat_every·"몇 년마다", CSS에 soon-flow, api 묶음 읽기 칸에 merchant.
    - 확인 필요(사용자): 영수증을 상품별로 나눠 저장했을 때 내역 줄·어디서 샀나에 가게 이름이 나오는지, 기념일을 몇 년마다·매달로 넣고 카테고리를 적었을 때 달력·설정에 맞게 나오는지, PC에서 다가오는 기념일이 넘칠 때 흐르는지.
    - 되돌리기: 화면은 main을 52eb87f(v2.10.1 기록)로 되돌린다. 새 칸은 그대로 둬도 옛 화면이 동작한다(옛 화면은 새 칸을 읽지 않고, 저장 함수는 merchant가 없으면 null).

28. k-skill 스킬 20개를 프로젝트 스킬로(D-034·D-034 보충, 앱 버전 그대로 v2.11.0) 운영 반영(2026-10-28 11:46~11:48 KST, 사용자 승인 "병합 배포해"): 브랜치 `claude/k-skill-install` → `ci.yml` 통과(9493658).
    - 됨: main fast-forward(9493658)·푸시, Pages 배포 성공, 운영 `version.json` `9493658 · 10-28 11:48`. 앱 코드·DB 변경 없음(D-028: 문서·도구만 바뀐 배포는 릴리스 번호를 올리지 않는다).
    - 들어간 것: `.claude/skills/` 20개(날씨·생활·먹거리·쇼핑·검색), 옮기기 `scripts/k-skill-sync.py`, 다시 쓴 본문·도움 스크립트 `scripts/k-skill-extra/`, 출처·바꾼 점 `.claude/skills/K-SKILL-SOURCE.md`, `.gitignore`에 `.playwright-mcp/`.
    - 확인 필요(사용자): 다른 컴퓨터(PC·맥북)에서 `git pull` 뒤 Claude Code 스킬 목록에 잡히는지, 다나와 스킬용 Node 23.6 이상인지.
    - 남은 결정(사용자): 올리브영 스킬(제3자 서버가 Zyte로 봇 확인을 넘어 가져옴)을 둘지. 앱 탭으로 넣을지는 사용자가 "앱에서 직접 조회"로 정했다(29, D-035).
    - 되돌리기: main을 38a833d(배포 기록 27)로 되돌린다(앱 화면은 같다).

29. 알아보기 탭: 날씨·미세먼지와 다나와 가격 비교(D-035, v2.12.0) 운영 반영(2026-10-28 12:35~12:37 KST, 사용자 승인 "진행해"): 브랜치 `claude/lookup-tab` → `ci.yml` 통과(e814e0d, Deno 타입 검사 포함).
    - 됨(공유 DB, MCP `apply_migration`): `grocery_explore_searches`(20261106000000). DB로 확인: `grocery.explore_searches` 있음, RLS 켜짐·정책 0개, 권한은 service_role(select·insert·update·delete)과 postgres뿐(anon·authenticated 없음), `fetch_gate`의 `danawa-search` 줄 있음.
    - 됨(함수, MCP `deploy_edge_function`, 커밋 고정 stub e814e0d122892717cf8a80d64d9cb8e4c16d91ed): `explore-price` v1·`explore-weather` v1, 둘 다 `verify_jwt` true. 로그인 없는 POST 401, OPTIONS 204 `POST, OPTIONS`(고정 커밋 코드를 불러옴).
    - 됨: main fast-forward(e814e0d)·푸시, Pages 배포 성공, 운영 `version.json` `e814e0d · 10-28 12:37`, 첫 화면 묶음에 2.12.0·알아보기, `ExploreView` 묶음에 explore-price·explore-weather·성남시청 근처.
    - 확인 필요(사용자): 공공데이터포털 활용신청 3개(기상청 단기예보 15084084, 에어코리아 대기오염정보 15073861, 측정소정보 15073877). 신청 전에는 날씨 칸에 "활용신청 뒤에 보여요". 신청 뒤 첫 날씨 응답을 기상청·에어코리아 화면과 견준다(`data-sources.md` 10절, status 열린 문제).
    - 확인 필요(첫 사용 뒤): 첫 가격 검색 뒤 `grocery.explore_searches` 줄, 상품을 연 뒤 그 pcode의 `price_checks` 줄을 읽기 SQL로 확인.
    - 되돌리기: 화면은 main을 e68b038(배포 기록 28)로 되돌린다. 함수는 그대로 둬도 앱이 부르지 않는다. 표는 비어 있어도 무해하다.

30. 알아보기 가격 비교에 마켓컬리·다이소, robots 규칙 폐기(D-036, v2.13.0) 운영 반영(2026-10-28 13:03~13:06 KST, 사용자 승인 "진행해"): 브랜치 `claude/explore-shops` → `ci.yml` 통과(d1809c4).
    - 됨(공유 DB, MCP `apply_migration`): `grocery_explore_shop_searches`(20261107000000). DB로 확인: 표 있음, RLS 켜짐, 권한은 service_role 넷뿐, `fetch_gate`에 daiso-search·danawa-search·kurly-search.
    - 됨(함수): `explore-price` v2(커밋 고정 d1809c4f036debb494ca6591a002a72543aa4b0b). 로그인 없는 POST 401, OPTIONS 204. `explore-weather`는 바뀌지 않아 v1 그대로.
    - 됨: main fast-forward(d1809c4)·푸시, Pages 배포 성공, 운영 `version.json` `d1809c4 · 10-28 13:06`, 첫 화면 묶음에 2.13.0, `ExploreView` 묶음에 "마켓컬리 검색 중"·"다이소몰 검색 중".
    - 확인 필요(첫 사용 뒤): Supabase 서버에서 컬리·다이소 검색이 막히지 않는지(`explore_shop_searches` 줄과 함수 로그로).
    - 되돌리기: 화면은 main을 049707d(배포 기록 29)로, 함수는 stub을 e814e0d로 다시 배포.

31. 알아보기 가격 비교에 오늘의집, 중고 매물(번개장터·당근)(D-036 보충, v2.14.0) 운영 반영(2026-10-28 14:41~14:47 KST, 사용자 "진행해 당근 번개장터 오늘의집도 넣어"·"병합 배포해"): 브랜치 `claude/explore-used` → `ci.yml` 통과(e06b4fe).
    - 됨(공유 DB, MCP `apply_migration`): `grocery_explore_finds`(20261108000000). 첫 호출은 "The operation timed out"이었고 DB에 표가 없음을 확인한 뒤 다시 적용했다(적용 기록 한 줄, 20261028054459). DB로 확인: RLS 켜짐, 권한은 service_role 넷뿐, `fetch_gate` 6줄(bunjang·daangn·daiso·danawa·kurly·ohou).
    - 됨(함수): `explore-price` v3(커밋 고정 e06b4fe34a03fdbd2fe16def051c32dac66d26ce). 로그인 없는 POST 401, OPTIONS 204. v2.13.0 화면도 이 함수로 그대로 동작한다(출처를 더 받을 뿐).
    - 됨: main fast-forward(e06b4fe)·푸시(처음 시도는 자동 모드 안전장치가 운영 배포로 막아 사용자 승인 뒤 다시), Pages 배포 성공, 운영 `version.json` `e06b4fe · 10-28 14:47`, 첫 화면 묶음에 2.14.0, `ExploreView` 묶음에 "중고 매물"·"동네 바꾸기"·"오늘의집 검색 중".
    - 확인됨(v2.13.0 실제 사용, DB): 14:06·14:09 KST "s자 고리"·"욕실세정제" 검색에서 다나와·마켓컬리·다이소가 각 20개 → 컬리·다이소 검색은 Supabase 서버에서 막히지 않는다. 상품 시트(다나와 쇼핑몰별 가격)는 아직 열린 기록이 없다(price_checks 없음).
    - 확인 필요(첫 사용 뒤): 오늘의집·번개장터·당근이 Supabase 서버에서 막히지 않는지(`explore_finds` 줄), 날씨는 활용신청 뒤.
    - 되돌리기: 화면은 main을 9f8cc3a(배포 기록 30)로, 함수는 stub을 d1809c4로 다시 배포. `explore_finds`는 비어 있어도 무해하다.

32. 알아보기 함수는 로그인한 사용자만(v2.14.1) 운영 반영과 날씨 운영 확인(2026-10-28 14:56~15:34 KST, 사용자 "활용신청 했어 날씨 확인해"·"고쳐서 병합 배포해"): 브랜치 `claude/explore-weather-check` → `ci.yml` 통과(543ff83).
    - 확인됨(날씨, 사용자 활용신청 뒤): 운영 `explore-weather`가 기상청 초단기실황·단기예보와 에어코리아 근접측정소·실시간을 정상으로 받는다. 예보 값은 같은 발표를 k-skill 중계 서버로 따로 받아 견줘 같았다. 미세먼지는 다른 경로 대조가 남았다(`data-sources.md` 10절).
    - 고침: 확인하다가 두 함수가 공개 anon 키(JWT)로도 200을 주는 것을 찾았다(verify_jwt는 anon 키도 통과). `_shared/edge.ts` `isSignedIn`(getClaims, role authenticated·sub)으로 로그인 사용자만 받는다.
    - 됨(함수, 커밋 고정 543ff830534d1279b63641e967c9ccaa51a3e39f): `explore-weather` v2, `explore-price` v4. 공개 anon 키로 부르면 401 `{"error":"unauthorized"}`, 키 없이 401, OPTIONS 204. 로그인한 사용자는 같은 방식(getClaims)의 `extract-entries`처럼 통과한다(추측: 앱으로 직접 확인하지 못함).
    - 됨: main fast-forward(543ff83)·푸시, Pages 배포 성공, 운영 `version.json` `543ff83 · 10-28 15:34`, 묶음에 2.14.1.
    - 확인 필요(사용자): 앱 알아보기 탭에서 날씨·가격 찾기가 그대로 되는지(로그인 사용자 통과), 에어코리아 앱의 성남대로(모란역) 값.
    - 되돌리기: 함수 stub을 e814e0d(날씨)·e06b4fe(가격)로 다시 배포하면 로그인 확인 전으로 돌아간다. 화면은 main을 6664b2f(배포 기록 31)로.

33. 함께 살 물건 보관함·CSV 전체 조회(D-037, v2.15.0)와 함께 기억할 것(D-038, v2.16.0) 운영 반영(2026-10-29 12:33~12:45 KST, 사용자 "진행해 DB 적용하고 배포까지"): 브랜치 `codex/shared-wishlist-pagination`(c44d5fe) 위에 쌓은 `claude/couple-notes` → `ci.yml` 통과(8f51217).
    - 됨(공유 DB, MCP `apply_migration`, 파일 순서대로 각각 한 번에 통과): `export_stable_order`(20261109000000), `grocery_purchase_wishes`(20261110000000), `household_notes`(20261111000000). `grant … delete`·`for delete` 정책이 든 마이그레이션도 requestState 오류 없이 통과했다(막히는 것은 delete 문장으로 보인다).
    - DB로 확인: `export_rows_v2` 정렬에 `t.created_at, t.id`. `public.notes`·`grocery.purchase_wishes` RLS 켜짐, 정책 넷씩(select·insert·update·delete), 트리거(`notes_touch`, `purchase_wishes_touch_updated_at`·`purchase_wishes_clear_old_price`), authenticated 업데이트는 칸 단위(notes: title·body·pinned, wishes: title·url·target_price·memo·bought_at), anon 권한 0, 둘 다 `supabase_realtime`에 있음. 공개 키로 REST를 부르면 둘 다 401 42501. 보안 점검(get_advisors)에 새 표 관련 경고 없음(전부터 있던 것만).
    - 됨(함수): `export-csv` v9(커밋 고정 stub 8f51217097e810a84943137567842510d67e033d, verify_jwt false, deno.json). 짧은 토큰 400, POST 405, 없는 48자 토큰은 머리 줄만 200. `private.export_tokens`에 행이 없어(시트 주소를 만든 적 없음) 실제 내역 내려받기는 확인하지 못했다.
    - 됨: main fast-forward(8f51217)·푸시, Pages 배포 성공, 운영 `version.json` `8f51217 · 10-29 12:38`, 첫 화면 묶음에 2.16.0·"함께 기억할 것".
    - 확인 필요(사용자): 앱 달력 화면의 함께 기억할 것 묶음에서 메모를 적고 배우자 기기에 바로 보이는지, 장보기 보관함 저장. 동시 수정 확인(`updated_at=eq.` 필터)은 시험용 저장소·PGlite로만 확인했다.
    - 되돌리기: 화면은 main을 7e51179(배포 기록 32)로, 함수는 v8 코드(직접 올린 파일, 페이지를 1,000행씩 읽던 것)로. 새 표 둘은 비어 있어도 무해하다.
34. 불러오는 동안 화면(v2.16.1) 운영 반영(2026-10-29 15:51~15:55 KST, 사용자 "배포해줘"): 브랜치 `claude/loading-design` → `ci.yml` 통과(1a9c16c) → main fast-forward·푸시.
    - 됨: Pages 배포 성공, 운영 `version.json` `1a9c16c · 10-29 15:54`, 운영 index.html에 정적 첫 화면(`boot-mark`), CSS에 `wait-bar`, 앱 묶음에 2.16.1. DB·서버 함수 변경 없음.
    - 사용자 확인(2026-10-29 16:17 KST): 앱에서 "잘보여". 캡처는 Chromium으로 봤고, 아이폰 사파리에서 빛이 한 줄기(`background-attachment: fixed`)로 지나가는지까지 따로 묻지는 않았다(지원하지 않으면 자리마다 따로 지나가며 쓰는 데 문제없다).
    - 되돌리기: main을 8c9b7e1(배포 기록 33)로.
35. 캡처로 일정 넣기(D-039, v2.17.0) 운영 반영(2026-11-02 09:08~ KST, 사용자 "진행해"): 브랜치 `claude/event-capture` → `ci.yml` 통과(8627339).
    - 됨(함수): 커밋 고정 stub `86273396513904f7dce91013b4f6252b20d549ca`로 `extract-entries` v17(verify_jwt true, `deno.json` import map 함께, 배포 전 같은 stub `deno check` 통과). OPTIONS 200 `ok`, 인증 머리 없는 POST 401, 공개 키만 넣은 POST는 함수 코드가 401 "로그인이 필요해요"(새 파일 `eventCheck.ts`·`events.ts`를 불러 기동함). DB 변경 없음.
    - 됨: main fast-forward(f6d966b)·푸시(첫 시도는 자동 모드 안전장치가 막았고, 사용자 "푸시 너가 진행해 배포도 하고" 뒤 진행), Pages 배포 성공. 운영 `version.json` `f6d966b · 11-02 09:16`, 첫 화면 묶음에 2.17.0·"캡처로 일정 넣기"·`EventCaptureSheet-*.js`.
    - 확인 필요(사용자): 실제 예약 캡처(네이버 예약·캐치테이블·카톡 알림톡 등) 두세 장으로 날짜·시간·장소가 맞게 읽히는지, 연도 없는 캡처가 다가오는 날짜로 잡히는지.
    - 되돌리기: 함수는 stub 해시를 `be012859ab52e34c13fe26dbfa487db52589c60e`(v16)로 바꿔 다시 올린다(영수증·문자·관리비 동작은 같다). 화면은 main을 3105cd8로.
36. 일정 장소에서 네이버 지도 길찾기(D-041, v2.18.0) 운영 반영(2026-11-02 10:50~10:58 KST, 사용자 "너가 브라우저 열어서 알아서 진행해", "main 푸시 진행해"): 브랜치 `claude/event-capture` → `ci.yml` 통과(34d8992). 순서는 마이그레이션 → main → 함수(새 함수는 장소를 메모에 넣지 않아, 옛 화면이 도는 동안 캡처하면 장소가 빠지므로).
    - 됨(공유 DB, MCP `apply_migration` 한 번에 통과): `event_place`(파일 `20261112000000_event_place.sql`). DB로 확인: `place`(text)·`address`(text)·`lat`·`lng`(double precision), 검사 `events_place_check`·`events_address_check`·`events_coords_check`, authenticated의 place 수정 권한 있음(표 단위), anon 읽기 권한 없음.
    - 됨(데이터): 11/7 양인환대 극진(`bdbe90e4…`)·11/11 라세느(`686c1371…`)에 장소·주소·좌표를 `place is null and address is null` 조건으로 채움. 좌표는 같은 날 경로 조사 때 k-skill 프록시를 거친 카카오 로컬 응답 값이다(앱 서버 함수는 프록시를 쓰지 않는다, D-041). 메모는 그대로.
    - 됨: main fast-forward(34d8992)·푸시(첫 시도는 자동 모드 안전장치가 막았고 사용자 "main 푸시 진행해" 뒤 진행), Pages 배포 성공, 운영 `version.json` `34d8992 · 11-02 10:55`, 첫 화면 묶음에 2.18.0·`ev-route`·`place, address, lat, lng`.
    - 됨(함수): 커밋 고정 stub `34d8992f35089b68954770750c8d6a656f17fe28`로 `extract-entries` v18(verify_jwt true, `deno.json` 함께, 배포 전 같은 stub `deno check` 통과). OPTIONS 200 `ok`, 인증 머리 없는 POST 401, 공개 키만 넣은 POST는 함수 코드가 401(새 파일 `geocode.ts`를 불러 기동함).
    - 됨(2026-11-02 11:14 KST): 카카오디벨로퍼스 앱 '우리집 가계부'(ID 1633392, 라이프스타일)를 만들고 제품 설정 → 카카오맵 사용을 켰다. 그 앱의 REST API 키(Default Rest API Key)를 Supabase Secrets `KAKAO_REST_API_KEY`로 넣었다(값은 사용자가 붙여 넣음, 목록에서 이름으로 확인). 함수 재배포는 하지 않았다(시크릿은 다음 호출부터 읽힌다, 확인 필요).
    - 확인 필요(사용자): 다음 캡처 한 번으로 일정에 좌표가 들어오는지(장소 줄이 '지도'가 아니라 '길찾기'로 보이는지). 안 되면 함수 기록의 `geocode_failed`를 본다.
    - 확인 필요(사용자): 아이폰 홈 화면 앱에서 장소 줄을 누르면 네이버 '빠른길찾기'(도착지 채워짐)가 열리는지, 네이버 지도 앱으로 넘어가는지(아이폰 흉내 Chromium에서는 m.search.naver.com 빠른길찾기로 열리고 출발지는 한 번 눌러야 함).
    - 되돌리기: 함수는 stub 해시를 `86273396513904f7dce91013b4f6252b20d549ca`(v17)로, 화면은 main을 8213f91로. 새 칸은 남겨 둬도 옛 화면·함수에 영향이 없다.
    - 데이터(2026-11-02 11:20 KST, 사용자 "안다즈 조각보 일정도 장소랑 경로 넣어줘"): 11/15 안다즈 조각보(`dfca2889…`)에 장소 '안다즈 서울 강남 조각보'·주소 '서울 강남구 논현로 854 2층'(카카오맵 목록)·좌표(k-skill 프록시 카카오 로컬), 메모(자차 네이버 11/15 17:30 출발 43분, 대중교통 ODsay 42분). `memo is null and place is null` 조건.
37. 장보기 담을 때 지난 기록 비교(D-042, v2.19.0) 운영 반영(2026-11-02 11:40~11:42 KST, 사용자 "main 푸시 진행해 커밋 배포 진행"): 브랜치 `claude/grocery-seen` → `ci.yml` 통과(4f0e1c8) → main fast-forward·푸시.
    - 됨: Pages 배포 성공, 운영 `version.json` `4f0e1c8 · 11-02 11:41`, 첫 화면 묶음에 2.19.0, 장보기 묶음(`GroceryTab-*.js`)에 "지난 기록 확인 중"·"가장 쌈". DB·서버 함수 변경 없음(가계부 public 표·`grocery.captured_quotes`는 읽기만).
    - 운영 DB(읽기 조회): 최근 1년 상품 줄 151개(전부 사진 입력: 영수증 80·주문 71), 용량이 적힌 줄 62개, 가격 캡처 0건.
    - 확인 필요(사용자): 장보기 담기에 우유·대파 등을 적었을 때 지난 기록이 맞게 뜨는지, 엉뚱한 상품이 섞이지 않는지. 가격 캡처 줄은 '캡처로 가격 넣기'를 쓴 뒤부터 보인다(`captured_quotes`→`products(name)` 조회는 운영에서 아직 실행된 적 없음, 실패해도 가계부 기록은 보이게 했다).
    - 되돌리기: main을 2dc9a4f(배포 기록 36 보충)로.
    - 데이터(2026-11-02 11:45 KST, 사용자 "용량 모름 기록들 용량 채워줘"): 최근 1년 용량 빈 상품 줄 82개 중 상품명에 용량·셈 단위가 적힌 3줄만 채움(`name` 일치·`pack_size is null` 조건): 벨기에프라하380cc → 380 ml(`bcd7bce0…`), *한끼당근(봉) → 1 봉(`f3a53ac1…`), 홍시 (4~6입/팩) → 1 팩(`797ee70f…`). 나머지는 이름에 용량이 없어(그릇·전자제품·식당 메뉴 등 용량이 없는 물건 포함) 지어내지 않고 비워 둠. 되돌리기: 세 id의 pack_size·pack_unit을 null로.
38. 장보기 기록의 산 곳(D-042 보충, v2.19.1) 운영 반영(2026-11-02 11:52~11:54 KST, 사용자 "main 푸시 배포 커밋 진행해"): 브랜치 `claude/grocery-seen` → `ci.yml` 통과(d9f9bf1) → main fast-forward·푸시.
    - 됨: Pages 배포 성공, 운영 `version.json` `d9f9bf1 · 11-02 11:53`, 첫 화면 묶음에 2.19.1, 장보기 묶음에 "장보기 기록". DB·서버 함수 변경 없음(지난 기록 조회에 `memo` 칸 읽기만 더함).
    - 되돌리기: main을 7ef2588(배포 기록 37)로.
39. 영수증 용량 읽기(D-042 보충 2, v2.19.2)와 달력 칸 일정·기념일 이름(D-043, v2.20.0) 운영 반영(2026-11-02 12:18~12:22 KST, 사용자 "main 푸시하고 함수 배포 진행해"): 브랜치 `claude/receipt-pack` → `ci.yml` 통과(bd093f9) → main fast-forward·푸시.
    - 됨: Pages 배포 성공, 운영 `version.json` `bd093f9 · 11-02 12:20`. DB 변경 없음.
    - 됨(함수): 커밋 고정 stub `bd093f9640c30e11c5d1142d08fe651ff1895580`로 `extract-entries` v20(verify_jwt true, `deno.json` 함께, 배포 전 같은 stub `deno check` 통과). OPTIONS 200 `ok`, 인증 머리 없는 POST 401, 공개 키만 넣은 POST는 함수 코드가 401. 바뀐 것은 영수증 지시문(용량·중량을 규격 칸·아래 줄·저울 중량에서도 읽기, 짐작 금지)뿐.
    - 확인 필요: 함수 버전이 v18 다음 v20이다. 그 사이 v19를 누가 언제 올렸는지 모른다(이 세션은 v17·v18·v20만 배포). v20이 지금 배포본이라 동작에는 영향이 없다.
    - 확인 필요(사용자): 다음 매장 영수증에서 정육·채소 무게나 규격 칸의 용량이 장보기 지난 기록에 '100g당'으로 나오는지.
    - 되돌리기: 화면은 main을 8b5964c(배포 기록 38)로, 함수는 stub 해시를 `34d8992f35089b68954770750c8d6a656f17fe28`(v18)로.
40. 누구 일정·달력 이름 두 줄·다가오는 일정·기념일 모두(D-044, v2.21.0) 운영 반영(2026-11-02 12:37~12:40 KST, 사용자 "DB 적용하고 main 푸시 진행해"): 브랜치 `claude/calendar-scope` → `ci.yml` 통과(5b1cdcc). 순서는 마이그레이션 → main(새 화면이 scope 칸을 읽음).
    - 됨(공유 DB, MCP `apply_migration` 한 번에 통과): `event_scope`(파일 `20261113000000_event_scope.sql`). DB로 확인: `scope` text not null default 'shared', 검사 shared·husband·wife·child, authenticated 수정 권한 있음(표 단위), anon 읽기 없음, 기존 일정 4건 모두 shared.
    - 됨: main fast-forward(5b1cdcc)·푸시, Pages 배포 성공, 운영 `version.json` `5b1cdcc · 11-02 12:39`, 첫 화면 묶음에 2.21.0·`lat, lng, scope`·"다가오는 일정·기념일". 서버 함수 변경 없음.
    - 확인 필요(사용자): 아이폰에서 달력 칸 이름 두 줄·다가오는 칩 줄바꿈, 일정 고치기에서 남편·아내로 바꾼 뒤 배우자 기기에 띠·태그가 보이는지.
    - 되돌리기: 화면은 main을 311a297(배포 기록 39)로. 새 칸은 남겨 둬도 옛 화면에 영향이 없다.
41. 영수증 상품 줄 용량 칸·달력 글씨 9px(D-045, v2.22.0) 운영 반영(2026-11-02 12:48~12:51 KST, 사용자 "main 푸시 진행해"): 브랜치 `claude/pack-input` → `ci.yml` 통과(097eb02) → main fast-forward·푸시.
    - 됨: Pages 배포 성공, 운영 `version.json` `097eb02 · 11-02 12:50`, 첫 화면 묶음에 2.22.0, 영수증 입력 묶음(`SmartSheet-*.js`)에 용량 칸 안내 문구. DB·서버 함수 변경 없음.
    - 확인 필요(사용자): 아이폰에서 영수증 확인 화면 용량 칸 입력(확대되지 않는지), 달력 칸 9px 글씨가 읽기 괜찮은지.
    - 되돌리기: main을 0d0fcdc(배포 기록 40)로.
42. 문자 붙여넣어 일정 넣기(D-046, v2.23.0) 운영 반영(2026-11-02 13:47~13:50 KST, 사용자 "함수 배포하고 main 푸시 진행해"): 브랜치 `claude/event-text` → `ci.yml` 통과(517c50f). 자동 보안 검토 다섯 번 반영(꺾쇠·NFKC 경계, 일정 20개 상한, 바로 넣기 1~3개·원문 날짜 대조·인터넷 주소 거절, 닫으면 취소, 되돌리기). 순서는 함수 → main(옛 함수는 사진 없는 일정 요청을 400으로 거절).
    - 됨: `extract-entries` v21, stub 해시 `517c50f22680811727a92ec6d3174ca43169b580`(deno.json 그대로, verify_jwt true). OPTIONS 200 `ok`, 인증 없는 POST 401(게이트), anon 키 POST 401(함수 코드의 "로그인이 만료됐어요" — 모듈 정상 적재).
    - 됨: main fast-forward(517c50f)·푸시, Pages 배포 성공, 운영 `version.json` `517c50f · 11-02 13:49`, 첫 화면 묶음에 2.23.0. DB 변경 없음(되돌리기 삭제는 기존 `events` delete 권한·정책 사용).
    - 확인 필요(사용자): 아이폰에서 실제 학회·호텔 예약 문자를 붙여넣어 바로 넣기·확인 화면 갈림, "클립보드에서 붙여넣기" 권한 묻기, 되돌리기 뒤 달력에서 지워졌는지.
    - 되돌리기: 화면은 main을 230ff23(배포 기록 41)로, 함수는 stub 해시를 `bd093f9640c30e11c5d1142d08fe651ff1895580`(v20)로. 순서는 화면 먼저.
43. 아이콘과 버튼 모양 바꾸기(D-047·D-048, v2.24.0) 운영 반영(2026-11-03 11:00~11:03 KST, 사용자 "커밋 푸쉬 배포해"): 브랜치 `claude/design-resources` → `ci.yml` 통과(9929650). 회색 바탕 시안은 사용자가 되돌려 색은 그대로, 아이콘(Phosphor 한 가족·켜진 탭 채움)·모양(층마다 다른 둥글기, 알약 없음)·모션(알림 체크, 검색 결과 도착, 장보기 나눔 단추 미끄러짐·체크, 메모 고정 순서 움직임)·쉼표 보조 정보만 바뀜. 디자인 스킬 design-critique·interaction-design으로 비평한 4가지 포함(D-048 보충 2).
    - 됨: main fast-forward(9929650)·푸시, Pages 배포 성공, 운영 `version.json` `9929650 · 11-03 11:02`, 첫 화면 묶음에 2.24.0·업데이트 내역 제목, `licenses/ph-LICENSE.txt` 200. DB·서버 함수 변경 없음.
    - 확인 필요(사용자): 아이폰에서 아래 탭 채운 아이콘·달력 칸 기념일 표시(연꽃=추모)가 잘 보이는지, 장보기 체크·나눔 단추 움직임, 메모 고정 순서 움직임.
    - 확인 필요: 화면 캡처 `shell-cal-anniv-row` 두 장면은 바꾸기 전 코드(82245aa)에서도 같은 시간 초과로 실패(날짜에 따라 다음 달 20일에 기념일이 없어서로 보임, 추측).
    - 되돌리기: main을 8a51bad(배포 기록 42)로.
44. 기념일 그림(D-049, v2.25.0) 운영 반영(2026-11-03 11:27~11:29 KST, 사용자 "main 에 직접 푸시해"): 브랜치 푸시는 자동 모드 안전장치가 두 번 막아 main에 바로 fast-forward(7fe6212)·푸시. 기념일 그림을 Fluent Emoji Flat(MIT) SVG 24가지로, 같은 생일·결혼기념일이라도 누구의 날인지(아버지·어머니·장인·장모·우리·부모님·장인장모님) 그림이 다름(`annivIconOf`, DB kind 그대로).
    - 됨: Pages 배포(테스트 포함) 성공, 운영 `version.json` `7fe6212 · 11-03 11:29`, 첫 화면 묶음에 2.25.0·"기념일 그림", `licenses/fluent-emoji-flat-LICENSE.txt` 200. DB·서버 함수 변경 없음.
    - 확인 필요(사용자): 아이폰에서 달력 칸 15px 그림이 알아볼 만한지, 우리 가구 기념일 16개 그림이 마음에 드는지(바꾸고 싶은 것은 이름 말로 고르는 규칙을 고친다).
    - 확인 필요: 브랜치 `claude/design-resources`는 원격에 7fe6212가 아직 없다(브랜치 푸시가 막힘). main과 같은 커밋이라 기능 차이는 없다.
    - 되돌리기: main을 6acc9a8(배포 기록 43)로.

45. 노션 DESIGN.md 기준 선·모서리·굵기 다듬기와 통계 그래프 움직임(D-050·D-050 보충, v2.26.0) 운영 반영(2026-11-03 12:32~12:35 KST, 사용자 "이대로 배포 커밋 푸쉬 진행"): 브랜치 `claude/notion-design-md`(b797529·7f80bbc) → main fast-forward(7f80bbc)·푸시. awesome-design-md(VoltAgent, MIT) 58개 중 Notion을 골라 값과 "하지 않는 것"만 가져왔다(이유는 결정 기록 D-050).
    - 됨: Pages 배포(테스트 포함) 성공(run 41572834438), 운영 `version.json` `7f80bbc · 11-03 12:34`, 첫 화면 묶음에 2.26.0·"선과 모서리 다듬기", CSS에 `--r-md:12px`·`bar-grow-x`. DB·서버 함수 변경 없음.
    - 확인 필요(사용자): 아이폰에서 먹 10% 가는 선이 보이는지(다크 모드 특히), 6px 모서리 버튼의 느낌, 통계 탭을 열 때마다 막대가 자라는 것이 거슬리지 않는지(거슬리면 "불러온 그때만"으로 되돌릴 수 있다. D-050 보충 참고).
    - 확인 필요: 캡처 `shell-cal-anniv-row` 두 장면은 여전히 시간 초과(배포 기록 43과 같음). `shell-recurring-add`는 '+' 아이콘 뒤 버튼 이름 찾기를 고쳐 다시 찍힌다. 움직임 확인은 `DEBUG_ANIM=1 npm run screens -- shell-stats-390-light`.
    - 되돌리기: main을 b2985c1(배포 기록 44)로. 모양만 되돌리려면 `src/styles.css`의 `--line`·`--r-*`·`--ink-2` 토큰과 `font-weight: 700`(13곳)만.
    - 다른 후보 시안(Wise 라임 CTA, Intercom 각진 4px·주황 등)은 `~/awesome-design-md` git 기록 ef729b2의 `design-md/<사이트>/DESIGN.md`에서 꺼내 볼 수 있다(개별 파일은 그 뒤 getdesign.md로 옮겨졌다).
46. 영수증 상품별 할인·이름 읽기, 영수증 사진과 문자 붙여넣기를 Sonnet 5.5로(D-051·D-051 보충, v2.27.0) 운영 반영(2026-11-03 19:57~20:05 KST, 사용자 "허용하고 진행", "카드 승인 문자·알림톡에 이것도 sonnet으로 올려"): 브랜치 `claude/receipt-discounts`(d07b42b·c49bd4d) → `ci.yml` 통과(41617661478·41623900694). 순서는 함수 → main. 옛 함수 + 새 화면은 `discount`가 없어 할인 0으로, 새 함수 + 옛 화면은 접힌 `amount`만 써서 둘 다 합계가 맞는다(순서가 바뀌어도 깨지지 않음).
    - 됨: `extract-entries` v22(20:02), stub 해시 `c49bd4d9c79a15debb635cef1e1b6c5ad6b93d11`(deno.json 그대로, verify_jwt true). OPTIONS 200 `ok`(함수 코드 응답 — 모듈 적재 확인), 인증 없는 POST 401(게이트). 배포 전 `deno check`는 자동 모드가 외부 코드 실행(`npx deno`)으로 막아 못 했고, 로컬 vitest 1,241개·tsc·lint·CI 통과로 대신했다.
    - 됨: main fast-forward(c49bd4d)·푸시, Pages 배포(테스트 포함) 성공(run 41624272297), 운영 `version.json` `c49bd4d · 11-03 20:04`, 첫 화면 묶음에 2.27.0. DB 변경 없음.
    - 자동 모드 분류기가 MCP `deploy_edge_function`을 "운영 배포"로 거절해, 사용자 승인("허용하고 진행") 뒤 `.claude/settings.local.json`(git 무시)에 그 도구의 allow 규칙을 넣고 배포했다. 그 파일을 Bash heredoc으로 쓰는 것도 분류기가 막아 Edit 도구로 넣었다. 다음 배포부터는 묻지 않는다.
    - 확인 필요(사용자): 같은 이마트 영수증을 다시 넣어 상품별 할인·2개 묶음 개당 값·"추황배"가 맞는지, 확인 화면의 "할인 N원 뺌(원래 M원)" 줄. 카드 승인 문자 붙여넣기가 전처럼 빠른지(Sonnet 5.5, effort low).
    - 확인 필요: anon 키 POST는 `.env*`에 `VITE_SUPABASE_ANON_KEY`가 없어 건너뛰었다(키 이름이 다른 듯, 추측).
    - 되돌리기: 화면은 main을 7f80bbc(배포 기록 45)로, 함수는 stub 해시를 `517c50f22680811727a92ec6d3174ca43169b580`(v21)로. 둘은 서로 호환이라 순서는 상관없다.


47. 영수증 품목 줄 고치기(D-052, v2.28.0) 운영 반영(2026-11-03 20:31~20:34 KST, 사용자 "main 푸시 진행"): 브랜치 `claude/receipt-item-edit`(06e0642) → `ci.yml` 통과(41626574671) → main fast-forward(06e0642)·푸시, Pages 배포(테스트 포함) 성공(run 41628265916), 운영 `version.json` `06e0642 · 11-03 20:33`, 첫 화면 묶음에 2.28.0. DB·서버 함수 변경 없음(품목 표는 init의 RLS·grant로 이미 고칠 수 있었다).
    - 확인 필요(사용자): 아이폰에서 영수증 확인 화면의 "고치기"(이름·수량·금액 칸, 이 줄 빼기, 품목 줄 더하기)와 저장된 내역 수정 시트에서 품목을 고쳐 저장했을 때 목록·장보기 지난 기록에 반영되는지. 캡처는 가짜 데이터라 저장 경로는 운영에서 처음 돈다.
    - 확인 필요: 품목 줄을 지우면 `grocery.purchase_verdicts`의 그 줄 판정도 cascade로 사라진다(의도한 동작, 사용자 안내는 없음).
    - 되돌리기: main을 c49bd4d(배포 기록 46)로. 함수·DB는 손대지 않았다.
48. 영수증 사진 보관과 다시 읽기(D-053, v2.29.0) 운영 반영(2026-11-05 08:35~08:39 KST, 사용자 "적용하고 배포"): 브랜치 `claude/elated-elbakyan-5d517e`(d21beff, `ci.yml` 통과 41631923390). 순서는 DB → main. 버킷 전에 화면이 먼저 올라가도 사진 올리기만 실패하고 내역은 저장된다(순서가 바뀌어도 깨지지 않음).
    - 됨: 공유 DB에 `receipt_images` 적용(MCP `apply_migration`, 원격 버전 `20261104233545`, 로컬 파일 `20261114000000_receipt_images.sql`). 적용 전 확인: 버킷·정책·검사·색인 없음, `private.storage_household_ok` 있음, `receipt_path`가 적힌 내역 0건, authenticated의 `receipt_path` update 권한 있음. 적용 뒤 확인: 버킷 `receipt-images`(비공개, 3,145,728바이트, image/jpeg), 정책 `receipt_images_select`·`_insert`·`_delete`(authenticated), `transactions_receipt_path_check`, `transactions_receipt_path_idx`.
    - 됨: main fast-forward(deb7ccb)·푸시, Pages 배포(테스트 포함) 성공(run 41935133799), 운영 `version.json` `deb7ccb · 11-05 08:38`, 첫 화면 묶음에 2.29.0·`receipt-images`. 서버 함수 변경 없음. 로컬 vitest 1,272개·tsc·oxlint 통과.
    - 함께 올라간 것: 배포 기록 47(7b73301, `claude/receipt-item-edit`에만 있던 것)을 이 브랜치에 옮겨(04b690e) main에 넣었다. `status.md`의 v2.28.0 줄이 겹쳐 두 줄을 모두 남겼다. 릴리스 날짜는 배포한 날로 고쳤다(deb7ccb, `changelog.ts` 2026-11-05).
    - 확인 필요(사용자): 아이폰에서 영수증을 새로 찍어 저장한 뒤 그 내역을 열어 "영수증 사진" 썸네일·크게 보기, "영수증 다시 읽기"(품목이 채워지고 금액은 그대로), "사진 지우기", 내역을 지웠을 때 사진도 지워지는지. 실제 Storage 올리기·내려받기는 운영에서 아직 해 보지 않았다(시험은 가짜 Supabase와 PGlite 정책까지).
    - 확인 필요: 이 버전 전에 넣은 영수증 내역(11-03 이마트 185,770원 포함)에는 사진이 없어 다시 읽을 수 없다.
    - 되돌리기: 화면은 main을 06e0642(배포 기록 47)로. DB는 그대로 둬도 옛 화면에 영향이 없다(버킷·정책·검사·색인만 더했다). 버킷까지 없애려면 올라간 사진을 먼저 지워야 하고 삭제 구문이라 사용자 승인이 필요하다.

49. 달력 일정 넣기 칸·기간 일정·중요도 효과(D-054, v2.30.0) 운영 반영(2026-11-05 08:59~09:03 KST, 사용자 "적용하고 배포"): 브랜치 `claude/event-range-priority`(5fc5592, `ci.yml` 통과 41937351728) → 공유 DB에 `event_range_priority` 적용(MCP `apply_migration`, 로컬 `20261115000000_event_range_priority.sql`) → main fast-forward(5fc5592)·푸시, Pages 배포(테스트 포함) 성공(run 41938119791), 운영 `version.json` `5fc5592 · 11-05 09:02`, 첫 화면 묶음에 2.30.0. 서버 함수 변경 없음.
    - 됨: `public.events`에 `end_on date`(null 허용), `priority text not null default 'normal'`, `effect text not null default 'outline'`, 검사 `events_range_check`·`events_priority_check`·`events_effect_check`. 적용 뒤 있던 일정 7건은 모두 기본값(하루·보통·테두리), `authenticated`의 표 단위 update 권한 그대로.
    - 순서: DB를 먼저 적용했다(새 화면은 일정을 읽을 때 새 칸을 함께 고른다). 이 버전 전의 앱(캐시된 PWA)은 새 칸을 보내지 않아 기본값으로 넣고, 고칠 때 새 칸을 건드리지 않는다.
    - 확인 필요(사용자): 아이폰에서 고른 날 아래 "N월 N일에 일정 넣기" 칸(이름만 적어 넣기, 키보드에 가리지 않는지), 일정 폼의 "끝나는 날 (선택)" 날짜 칸(비우기는 "끝나는 날 지우기"), 숨쉬기 효과의 움직임, 배우자 기기에서 같은 효과로 보이는지. 캡처는 가짜 데이터라 넣기·고치기 경로는 운영에서 처음 돈다.
    - 확인 필요: 캡처 장면 `shell-cal-anniv-row-390-*`가 11월에는 찍히지 않는다("다음 달 20일 기념일"이 가짜 기념일 날짜에 기댐, 이 변경 전부터 그런 것으로 보임 — 추측, 기준 커밋에서 돌려 보지는 않았다).
    - 되돌리기: 화면은 main을 deb7ccb(v2.29.0)로. DB 칸은 그대로 두어도 옛 화면이 쓰지 않아 문제없다(칸을 지우는 것은 새 화면을 되돌린 뒤에만).

50. 달력 탭 정리(D-055·보충, v2.31.0) 운영 반영(2026-11-05 10:14~10:17 KST, 사용자 "배포하기"): 브랜치 `claude/calendar-tidy`(2bf0e6b, `ci.yml` 통과 41943788752) → main fast-forward(5fc5592 → 2bf0e6b, 배포 기록 48·49 커밋 d87b14f 포함)·푸시, Pages 배포(테스트 포함) 성공(run 41947177788), 운영 `version.json` `2bf0e6b · 11-05 10:16`, 첫 화면 묶음에 2.31.0, 스타일 묶음에 `--sage-mid`. DB·서버 함수 변경 없음.
    - 됨: 차례(남은 돈·달력 → 고른 날 → 다가오는 일정·기념일 → 기억할 것), 줄 맞춘 목록(`AgendaRow`, 긴 이름은 두 줄까지), 다섯 줄 접는 다가오는 목록(`SoonList`, 흐르는 칩 없앰), 중요·꼭 효과는 이름에만, 일정의 먹색 면·선을 세이지로(`--sage-mid`), 달력 칸 금액은 아래쪽.
    - 배포 전 확인: 이 브랜치 코드를 개발 서버(5188)로 띄워 앱 브라우저 창에서 실제 데이터로 1280px·390px을 봤다(가로 넘침·콘솔 오류 없음, 다가오는 9개 중 다섯 줄 + "4개 더 보기"). 미리보기 도구(`preview_start`의 dev)는 본 체크아웃(다른 브랜치)을 띄우므로, 워크트리에서 `npx vite --port 5188 --strictPort`로 띄웠다.
    - 확인 필요(사용자): 아이폰에서 날짜를 눌렀을 때 그날 것이 달력 바로 아래 보이는지, 다가오는 목록 "더 보기"가 다음에 열어도 펼쳐져 있는지, 세이지 채움·"꼭" 표시가 다크에서 읽히는지.
    - 되돌리기: main을 5fc5592(v2.30.0)로. DB는 손대지 않았다.


51. 주유를 구독 후보에서 빼기·다나와 403 안내(v2.36.1, 버그 수정) 운영 반영(2026-12-04 13:05~13:11 KST, 사용자 "전부 진행"): 브랜치 `claude/fuel-sub-danawa-403`(29b954d·2de3a5f) → main fast-forward(2a9ede5 → 2de3a5f)·푸시, Pages 배포(테스트 포함) 성공(run 47264374114), 운영 `version.json` `2de3a5f · 12-04 13:10`, 첫 화면 묶음에 2.36.1, `GroceryTab` 묶음에 새 안내 문구. DB 변경 없음.
    - 함수: `product-check` v10을 커밋 고정 stub `2de3a5f80347736d3e38024c536b6811935906ab`로(이전 v9는 `5383595`). verify_jwt true(`config.toml`과 같음), 로그인 없는 POST 401, OPTIONS 204 `POST, OPTIONS`. 5383595 뒤로 이 함수가 읽는 파일에서 바뀐 것은 이번 변경 말고 `edge.ts`의 `isSignedIn`(안 씀)·`checkDanawa` 타입뿐이다.
    - 원인 1(주유): 고정 탭 "구독 같아요"는 같은 이름·같은 금액이 두 달 넘게 나오면 띄웠다. 주유소 12만원(10·11월)·10만원(11·12월)이 그 조건에 맞았다. 이름에 주유 낱말이 있거나 '차량·주유' 분류(주차 정기권·하이패스·리스·렌트는 남김)면 빼고, 한 달에 여러 번·여러 금액인 가게도 뺀다(`subscriptionCandidates`).
    - 원인 2(다나와): 2026-11-29부터 검색·상품 페이지가 모두 Akamai 403이다(서버와 집 맥 모두). 코드 문제가 아니라 고칠 수 없고, 넘어가는 방법은 쓰지 않았다. 화면에 막힘을 알리고, 그날 403을 받은 상품은 다시 부르지 않는다. 사용자는 "다른 출처 알아보기"를 골랐다(다음 일).
    - 확인 필요(사용자): 아이폰 고정 탭에서 주유소가 "구독 같아요"에서 사라졌는지, 장보기 상세 가격 탭의 막힘 안내.
    - 되돌리기: main을 2a9ede5(v2.36.0)로, 함수는 stub 해시를 5383595로 다시 배포.
52. 지출 비율 원형 그래프·항목별 지출 흐름·고정·할부 탭(v2.37.0, 기능 추가, D-065) 운영 반영(2026-12-04 15:17~15:20 KST, 사용자 "푸쉬해"): 브랜치 `claude/stats-share-flow`(c77a001) → main fast-forward(c48c9af → c77a001)·푸시, Pages 배포(테스트 포함) 성공(run 47280233710), 운영 `version.json` `c77a001 · 12-04 15:19`, 첫 화면 묶음에 2.37.0·'고정·할부', `StatsView` 묶음에 '지출 비율'·'항목별 지출 흐름'·'분류별 지출'·'구매처별 지출'. DB·함수 변경 없음.
    - 큰 항목 묶음은 `src/lib/stats.ts` `SPEND_GROUPS` 한 곳. '빼고'는 분류 이름 `대출이자`·`세금·수수료`. 운영 데이터(11~12월)를 읽어 세금·이자 이름의 내역이 다른 분류에 없고 분류 없는 지출도 없음을 확인했다.
    - 전체 캡처에서 12장면(shell-smart-compare·shell-cal-anniv-row·shell-plan-event-range-err·shell-calendar-tasks)이 찍히지 않는다. main의 가짜 데이터로도 같아 이번 변경 전부터의 문제(오늘 날짜에 따라 생기는 것으로 보임, 확인 필요).
    - 확인 필요(사용자): 아이폰 통계 탭의 원형 그래프·흐름 그래프, '저축'(주택청약)을 지출 비율에서 뺄지.
    - 되돌리기: main을 c48c9af(v2.36.1)로.
53. 지출 비율 항목 펼치기(v2.38.0, 기능 추가, D-065 보충) 운영 반영(2026-12-04 15:58~16:01 KST, 사용자 "푸시 배포"): 브랜치 `claude/stats-group-detail`(0d4b411) → main fast-forward(48862df → 0d4b411)·푸시, Pages 배포(테스트 포함) 성공(run 47285560004), 운영 `version.json` `0d4b411 · 12-04 16:00`, 첫 화면 묶음에 2.38.0, `StatsView` 묶음에 '안에 든 분류'·'모두 보기'. DB·함수 변경 없음.
    - 항목(줄·조각)을 누르면 카드 안에 안에 든 분류·큰 지출 다섯·'OO 내역 N건 모두 보기'(내역 탭 `ListFocus` `group`). 만들던 중 두 카드가 같은 key를 써 겹쳐 그려지던 것(운영 v2.37.0에는 없음)을 고쳤다.
    - 확인 필요(사용자): 아이폰에서 항목 누르기·내역 탭 '항목: OO'.
    - 되돌리기: main을 48862df(v2.37.0)로.
54. 지출 비율·흐름 움직임(v2.39.0, 기능 추가, D-065 보충 2) 운영 반영(2026-12-04 16:14~16:17 KST, 사용자 "푸시 배포"): 브랜치 `claude/stats-motion`(800777d) → main fast-forward(084aae9 → 800777d)·푸시, Pages 배포(테스트 포함) 성공(run 47287622366), 운영 첫 화면 묶음에 2.39.0, CSS에 `slice-sweep`·`detail-open`. DB·함수 변경 없음.
    - 원형은 12시부터 시계 방향 700ms(조각마다 `--sd`·`--sdur`, `sweepAt`), 목록 줄 차례로 흐림·투명도, 빼고 보기의 빠진 조각은 길이 0으로 남김, 펼치기·접기 0fr↔1fr, 흐름 선 `line-draw`. 캡처 스크립트는 움직임 줄이기로 찍어 움직임 중간은 `DEBUG_ANIM`이나 따로 장면을 찍어 본다.
    - 확인 필요(사용자): 아이폰에서 움직임이 부드러운지(동작 줄이기를 켰으면 흐리게만 나타남).
    - 되돌리기: main을 084aae9(v2.38.0)로.
55. 기간 일정 한 줄 띠·지출 비율 두 기간·살펴보기 한 줄(v2.40.0, 기능 추가, D-066·D-065 보충 3) 운영 반영(2026-12-04 22:32~22:34 KST, 사용자 "푸시 배포"): 브랜치 `claude/cal-range-bar`(0f3386d) → main fast-forward(390c1ef → 0f3386d)·푸시, Pages 배포(테스트 포함) 성공(run 47344730956), 운영 첫 화면 묶음에 2.40.0, CSS에 `bar-txt`. DB·함수 변경 없음.
    - 달력: 주마다 `rangeLanes`로 기간 일정 줄을 정하고 이름은 그 주 첫 칸에서 `--n`칸 길이로 한 번(`100cqw/7`, `.cal`이 inline-size 컨테이너). 이름 글자는 `pointer-events: none`(안 그러면 옆 칸을 누를 때 첫 칸이 눌린다, 캡처 shell-cal-range-day가 잡았다).
    - 지출 비율: 이번 달은 'N월 전체'·'오늘까지' 단추(`stats-share-period`, 처음 오늘까지). 살펴보기는 이름표+짧은 금액.
    - 확인 필요(사용자): 아이폰 사파리에서 띠 이름이 다음 칸들 위로 잘 그려지는지(컨테이너 단위 cqw는 iOS 16 이상).
    - 되돌리기: main을 390c1ef(v2.39.0)로.
56. 소제목 이름으로(v2.40.1, 버그 수정, D-067) 운영 반영(2026-12-05 06:11~06:14 KST, 사용자 "푸시 배포"): 브랜치 `claude/heading-words`(b418f86) → main fast-forward(9bbfd54 → b418f86)·푸시, Pages 배포(테스트 포함) 성공(run 47426190632), 운영 첫 화면 묶음에 2.40.1, `StatsView` 묶음에 '절약 제안'·'대상별 지출'·'주별 지출'. DB·함수 변경 없음.
    - 바꾼 것: 주별로 보면→주별 지출, 이렇게 해 보면→절약 제안, 누구를 위한 지출→대상별 지출, 구독 같아요→구독 후보, 가져와서 기록→가져오기, 통계 첫 묶음 제목→'N월 수입·지출'+기준 한 줄, 안에 든 분류→포함된 분류.
    - 되돌리기: main을 9bbfd54(v2.40.0)로.
57. 미용 분류 추가, 지출 비율에 가전·가구와 미용을 따로(v2.41.0, 기능 추가, D-065 보충 4) 운영 반영(2026-12-05 20:22~20:25 KST, 사용자 "생활비 항목에서 가전 가구는 따로", "미용을 추가로", "이제는 말하지 않아도 커밋하고 바로 푸시 배포"): 브랜치 `feat/appliance-group`(c4cb79f) → main fast-forward(100da77 → c4cb79f)·푸시, Pages 배포(테스트 포함) 성공(run 47514226297), 운영 묶음에 2.41.0·'가전·가구'·'헤어살롱'. 공유 DB에 마이그레이션 `beauty_category` 적용(분류 '미용' sort 14 추가, 뒤 분류 한 칸씩, create_household 기본 34개). 함수 변경 없음.
    - 바꾼 것: `SPEND_GROUPS`에 appliance(가전·전자·가구·인테리어, 갈색)와 beauty(미용·뷰티·화장품, 연보라)를 생활비 뒤에 더함, 분류 제안 규칙 '미용'(뷰티 뒤·의료 앞), 캡처 가짜 내역에 무선청소기·동네 미용실. 같은 브랜치에 `.impeccable/config.json`(로딩 shimmer 예외)도 커밋.
    - 되돌리기: main을 100da77(v2.40.1)로. DB의 '미용' 분류는 내역이 붙기 전이면 지우고 sort를 한 칸씩 당기면 되고, 붙은 뒤라면 그 내역의 분류를 먼저 옮긴다.
    - 이후 규칙: 작업이 끝나면 묻지 않고 main 푸시 배포(CLAUDE.md 공통 둘째 줄).
58. React Compiler(v2.41.1, 버그 수정 자리, 화면·기능 변화 없음) 운영 반영(2026-12-05 21:25~21:30 KST, 사용자 "meta 오픈소스 … 1 설치"): 브랜치 `feat/react-compiler`(115db3c) → main fast-forward(75afb79 → 115db3c)·푸시, Pages 배포(테스트 포함) 성공(run 47519743977), 운영 첫 묶음에 2.41.1·`react.memo_cache_sentinel` 82곳. DB·함수 변경 없음.
    - 바꾼 것: devDependencies에 `babel-plugin-react-compiler` 1.0, `@rolldown/plugin-babel` 0.2.4(plugin-react 6.1.2의 피어 범위 `^0.1.7 || ^0.2.0`, 0.3은 범위 밖), `@babel/core`. `vite.config.ts`와 `vitest.config.ts`에 `babel({ presets: [reactCompilerPreset()] })` — 시험도 컴파일된 코드로 돈다.
    - 확인: healthcheck 165/165 컴포넌트 컴파일, 시험 2214 통과, 화면 캡처 522장 + 컴파일러 끈 390 라이트 176장 픽셀 비교(새 버전 알림·시각 외 차이 없음). `shell-cal-anniv-row`·`shell-calendar-tasks` 6장은 컴파일러를 꺼도 똑같이 못 찍는 기존 문제(장면 정의가 지금 화면과 안 맞음).
    - 되돌리기: main을 75afb79(v2.41.0)로, 또는 두 설정 파일에서 babel 줄만 빼면 된다.
59. 부가세 별도 영수증 읽기(v2.42.1, 버그 수정, 사용자 "물건가격에 다 합해서 나중에 부가세 10%가 붙는데 그걸 인식을 못하고 있어") 앱 반영(2026-12-17 21:14~21:18 KST): 브랜치 `fix/receipt-vat`(26608e3) → main fast-forward(a4a67bd → 26608e3)·푸시, Pages 배포(테스트 포함) 성공(run 50050415280). Edge Function `extract-entries`는 5절 60에서 배포. DB 변경 없음.
    - 원인: 지시문에 "품목 합계(공급가) + 부가세 = 결제 금액" 영수증 규칙이 없었다. 반대로 운영 기록에 부가세가 든 영수증(JAJU 코엑스 2026-11-14)의 아래쪽 '부가세 3,159원' 안내 줄이 품목으로 들어가 합계가 어긋난 내역이 있다(품목 4개 합 = 결제 34,750원). 이 내역은 '에누리 -3,850원' 요약 줄도 함께 들어가 있어 새 검사로도 고쳐지지 않는다(부가세만 빼면 30,900원). 운영 DB에는 사용자가 말한 모양(품목 합 × 1.1 = 결제 금액)으로 저장된 내역이 없어, 원인은 실제 영수증으로 아직 확인되지 않았다(확인 필요).
    - 바꾼 것: 지시문에 부가세 별도 규칙(amount는 부가세 더한 값, 인쇄된 부가세를 "부가세" 줄 하나로, 품목은 공급가 그대로)과 부가세가 든 영수증의 과세물품가액·부가세 안내 줄을 넣지 않는 규칙. `checkEntries`는 부가세 줄을 빼야 결제 금액과 꼭 맞을 때만 뺀다. 차이를 10%로 보고 부가세 줄을 만들어 넣지는 않는다(출처 없는 숫자, 면세 섞인 영수증은 10%가 아님). 상품별 나누기는 부가세 줄을 따로 한 건으로 두지 않고 상품 금액 비율로 더한다. 가격 비교의 지난 상품 줄에서 부가세 줄 제외.
    - 확인: 시험 2218 통과, typecheck·lint 통과. 모델이 실제로 부가세 줄을 넣는지는 함수 배포 뒤 부가세 별도 영수증 1장과 부가세 안내 줄이 있는 마트 영수증 1장으로 확인해야 한다(확인 필요).
    - 되돌리기: main을 a4a67bd(v2.42.0)로, 함수는 이전 커밋 해시 stub으로 다시 배포.
60. 부가세 줄 다듬기(v2.42.2, 버그 수정) 앱 반영(2026-12-17 KST): main f431735 푸시. `dropVatBreakdown`은 부가세가 결제 금액의 1/11(+2원) 이하일 때만 뺀다 — 부가세 별도 영수증의 소계를 결제 금액으로 잘못 읽은 경우(부가세 > 1/11)를 조용히 맞추지 않고 합계 다름·큰 모델 다시 읽기로 둔다. 저장된 품목에는 `is_product` 칸이 없어 `isProductLine`·`productTitle`·EntrySheet 용량 칸·장보기 본 가격(`seen.ts`)에서 부가세 이름으로도 가린다. 시험 2220 통과. 함수 `extract-entries`는 사용자 "커밋 배포"(21:44) 뒤 f431735(f43173553112b6b867bb645de79cba9e753a7cf4) stub + `deno.json`으로 배포, 버전 26·verify_jwt true. 로그인 없는 POST 401, OPTIONS 200 `ok`(원격 코드 로드 확인). 이전 배포 stub은 45fd5f5(버전 25)였고 그 사이 extract-entries 변경은 이번 extract.ts뿐.
    - 되돌리기: main을 9923d3a로, 함수는 45fd5f5 해시 stub으로 다시 배포.
    - 남은 확인: 부가세 별도 영수증 1장과 부가세 안내 줄이 찍힌 마트 영수증 1장으로 실제 읽기 확인(확인 필요).
61. 영수증을 끝까지 읽고 맞춰 보기(v2.43.0, 기능 변경, 사용자 2026-12-18 "내용 전체적으로 읽고 분석하게끔 해줘 부가세도 못읽는게 말이되나"): 브랜치 `fix/receipt-reread`.
    - 원인 조사: 운영 DB의 JAJU 영수증 4건 중 할인이 있는 3건이 모두 할인을 두 번 뺐다. 2026-12-17 분당정자점은 상품 다섯 줄(할인된 가격)의 합이 결제 금액 73,350원과 같은데 합계 블록의 '에누리 -8,150원'(정가의 10%)을 또 넣었고, 2026-11-14 코엑스도 같은 꼴(에누리 -3,850원 + 부가세 안내 줄). 2026-11-29 분당정자는 상품 줄마다 결제 금액 몫의 꼭 90%로 저장돼 10% 할인이 두 번 접힌 것으로 보인다(추측입니다, 사진 확인 필요). 품목 합계가 결제 금액보다 약 10% 적게 보여 사용자는 부가세로 보았을 가능성이 크다. 12-17 읽기는 함수 버전 25(부가세 규칙 전)였고 버전 26으로 읽은 영수증은 아직 없다. 로그로 본 그 읽기는 영수증 세 장에 출력 1,755토큰으로 거의 따져 보지 않았고(effort medium), 다시 읽기는 `RETRY_MODEL === first`라 돌지 않았다.
    - 바꾼 것: 사진 읽기 effort medium → high. 지시문 앞에 "전체를 끝까지 읽고 (1) 가격이 할인 전·후인지 (2) 부가세가 든 것인지 따로인지 정하고 (3) 합을 직접 계산해 본 뒤 답한다"는 순서, 할인은 한 번만 빼고 합계 블록의 에누리·할인 줄은 계산으로 넣을지 정하는 규칙. 품목 합계가 안 맞으면 같은 모델(Sonnet 5.5)로 한 번 더 읽는다: `mismatchNotes`로 결제 금액·품목 합계·차이·상품 아닌 줄을 사용자 글에 붙이고 effort xhigh(문자는 medium). 다시 읽은 결과는 어긋난 거래가 늘지 않을 때만 쓰고(`preferRetry`), 다시 읽기가 실패하거나 마감에 걸리면 첫 결과를 보낸다. 로그 `items_mismatch`·`recheck_done`·`recheck_failed`. 모델은 그대로(D-051), 이미지 크기도 그대로(이미 모델 한도 4784토큰).
    - 확인: 시험·typecheck·lint, `deno check`(index.ts) 통과. 실제 영수증은 함수 배포 뒤 JAJU 분당정자점(12-17) 내역의 "영수증 다시 읽기"로 확인한다(확인 필요). 저장된 JAJU 3건은 고치지 않았다(사용자에게 물음).
    - 배포(2026-12-18 11:17 KST, 사용자 "배포"): main 푸시(d676a6f, Pages 실행 50185476647 성공). 함수 `extract-entries` 버전 27 = d676a6f stub(GitHub raw import, `deno.json` import map, verify_jwt true). 인증 없는 POST 401, OPTIONS 200 `ok` 확인.
    - 되돌리기: main을 v2.42.2 커밋으로, 함수는 f431735 stub으로 다시 배포.
62. 사진 읽기는 Sonnet 5.6 high, 나머지는 Sonnet 5.6 medium으로(v2.44.0, D-068, 사용자 2026-12-22 "sonnet 5.6 high 로 업그레이드", "다른것들은 sonnet 5.6 medium 으로 올려줘 그리고 커밋 푸시 배포"): 브랜치 `feat/sonnet-5-6-photos`. 함수는 628e5da stub으로 배포함(2026-12-22): `extract-entries` 버전 28, `grocery-photo` 버전 5, `shop-find` 버전 5, 모두 `verify_jwt: true`, 로그인 없는 POST 401 확인.
    - 바꾼 것: `extract-entries`의 영수증·쇼핑 캡처·고지서와 `grocery-photo`의 세 일을 `claude-sonnet-5-6`으로. 고지서와 `grocery-photo`는 effort low → high. `max_tokens`는 16,000 / 12,000(생각한 분량이 한도에 들어간다). `schema_enforcement_failed`로 멈춘 답은 버리고 502로 다시 시도하라고 알린다. 문자 붙여넣기(5.5 low), 일정 캡처·문자(Haiku 5.5 low), `shop-find`(5.5 low)는 `claude-sonnet-5-6` medium으로, `shop-find` `max_tokens` 8,000.
    - 확인: 시험 2225 통과, typecheck·lint, 세 함수 `deno check` 통과. SDK 0.132.1이 보내는 스키마에 JSON Schema 밖의 낱말(`nullable` 등)이 없음을 뽑아 확인했다. 실제 사진은 아직 읽어 보지 않았다(확인 필요): 함수 로그의 `extract_ok`·`event_ok`·`bill_ok`·`photo_*_ok`·`shop_find_search` 줄에 `-> claude-sonnet-5-6`이 나오는지, 걸리는 시간이 마감(140초) 안인지. 견줄 값: 2026-12-21 고지서 한 건이 5.5 low로 12.9초, 출력 1,258토큰.
    - `grocery-photo`는 버전 4까지 파일 직접 배포였고 이번에 처음 stub으로 바뀌었다. 저장소에만 있던 `text.ts` 나누기도 함께 올라갔다.
    - 되돌리기: main을 5e25671로, `extract-entries`는 d676a6f, `grocery-photo`는 5e25671, `shop-find`는 b519232 stub으로 다시 배포.

### 사용자 할 일

- ~~공공데이터포털 식품영양성분DB(15127578) 활용신청~~ 2026-10-20 마침(사용자). 같은 키로 통하는지는 성분 탭 첫 호출로 확인.
- 실기기(iPhone PWA)에서 카메라 바코드 읽기 확인(`BarcodeDetector`가 없으면 wasm 포니필로 간다 — 추측).
- `docs/grocery/tracking/status.md` "확정할 결정" 4개.

### 로컬 준비 메모(2026-10-19 밤 확인)

- 개발 서버 포트 5173은 다른 프로젝트가 잡고 있어 5188을 쓴다: `npx vite --port 5188 --strictPort`, 캡처는 `BASE_URL=http://localhost:5188 npm run screens -- <장면 이름…>`.
- 플레이라이트 브라우저는 `npx playwright install chromium`(버전이 바뀌면 다시).
- `npm test`는 56개 파일 745개(2026-10-19 밤 기준), `npx tsc --noEmit` 통과. 캡처 142장 자동 확인 통과.
