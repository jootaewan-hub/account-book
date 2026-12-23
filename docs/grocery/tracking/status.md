# 현재 상태

> **2026-12-24**: v2.45.0(D-069·D-069 보충) — 시세를 다시 받을 때 이미 받은 품목은 건너뜀(이어 받기, 12-22·23의 '미룸'으로 인한 207 대응), 최근 시세를 먼저. 시세 받기가 출처 응답 없음이면 바로 멈추고(503) 낮 13:10 실행이 다시 받음, 매일 가격 다시 확인에서 다나와를 끔(몰 주소만). PR로 올림(병합·함수 배포 전). 원인 조사: 12-19 `network_error ×20`(20초 시간 초과), 12-02 `04 HTTP_ERROR ×214`, 다나와 11-29부터 403.
> **2026-12-22**: v2.44.0(D-068) — 사진 읽기(영수증·쇼핑 캡처·고지서·장보기 사진)는 Sonnet 5.6 high, 일정·문자 붙여넣기·몰 주소 찾기는 Sonnet 5.6 medium으로. 함수 `extract-entries` 28·`grocery-photo` 5·`shop-find` 5로 배포함(628e5da stub). `docs/HANDOFF.md` 5절 62. 열린 문제: 실제 사진으로 읽는 시간과 정확도 확인 필요(고지서·`grocery-photo`는 low → high라 느려진다. `grocery-photo`에는 스스로 멈추는 마감이 없다).
> **2026-12-18**: v2.43.0 — 영수증 사진을 끝까지 읽고 합을 계산해 본 뒤 답하기(effort high), 합계가 안 맞으면 차이를 알려 주고 한 번 더 읽기(xhigh), 할인을 두 번 빼지 않기(JAJU 에누리). `docs/HANDOFF.md` 5절 61. 함수 `extract-entries` 버전 27(d676a6f)로 배포함. 열린 문제: JAJU 저장 내역 3건(11-14·11-29·12-17)의 할인 두 번 뺀 줄, 실제 영수증으로 다시 읽기 확인 필요.
> **2026-12-17**: v2.42.2 — 부가세 줄 검사에 1/11 상한(소계를 결제 금액으로 잘못 읽은 경우는 합계 다름으로 남김), 저장된 부가세 줄을 상품으로 보지 않음. main f431735, `docs/HANDOFF.md` 5절 60. 함수 `extract-entries` 배포 끝(버전 26, f431735 stub). 열린 문제: 실제 영수증 2장(부가세 별도·부가세 안내 줄 있는 마트)으로 읽기 확인 필요.
> **2026-12-17**: v2.42.1 — 부가세가 따로 붙는 영수증(품목 공급가 + 부가세 = 결제 금액) 읽기, 부가세가 든 영수증의 안내 줄을 품목으로 넣은 것 빼기, 상품별 나누기에서 부가세를 비율로 더함. 앱 반영 끝(main 26608e3 Pages 21:18, `docs/HANDOFF.md` 5절 59). 함수는 v2.42.2 줄 참고.
> **2026-12-05**: v2.41.1 — React Compiler(자동 메모이제이션)로 빌드. 화면·기능 그대로. 운영 반영 끝(main 115db3c Pages 21:30, `docs/HANDOFF.md` 5절 58). DB 변경 없음. 열린 문제: 화면 캡처 `shell-cal-anniv-row`·`shell-calendar-tasks` 장면이 지금 화면과 안 맞아 못 찍힘(컴파일러와 무관).
> **2026-12-05**: v2.41.0(D-065 보충 4) — 지출 분류에 '미용'(미용실·네일·피부미용 시술) 추가, 지출 비율·흐름에 가전·가구와 미용(미용·뷰티·화장품)을 생활비와 따로. 운영 반영 끝(main c4cb79f Pages 20:25, `docs/HANDOFF.md` 5절 57). DB 마이그레이션 `beauty_category` 적용.
> **2026-12-05**: v2.40.1(D-067) — 끊긴 문장 소제목을 이름으로(주별 지출·절약 제안·대상별 지출·구독 후보·가져오기·N월 수입·지출). 운영 반영 끝(main b418f86 Pages 06:13, `docs/HANDOFF.md` 5절 56). DB 변경 없음.

> **2026-12-04 (밤)**: v2.40.0(D-066·D-065 보충 3) — 달력 기간 일정은 한 줄 띠에 이름 한 번, 지출 비율은 달 전체·오늘까지 두 기간, 살펴보기는 한 줄씩. 운영 반영 끝(main 0f3386d Pages 22:33, `docs/HANDOFF.md` 5절 55). DB 변경 없음.

> **2026-12-04 (저녁 2)**: v2.39.0(D-065 보충 2) — 지출 비율 원형이 시계 방향으로 그려지고 목록이 차례로 나타나며, 빼고 보기 전환·항목 펼치기·흐름 선에 부드러운 움직임. 운영 반영 끝(main 800777d Pages 16:17, `docs/HANDOFF.md` 5절 54). DB 변경 없음.

> **2026-12-04 (저녁)**: v2.38.0(D-065 보충) — 통계 지출 비율의 항목을 누르면 안에 든 분류·큰 지출이 펼쳐지고, '모두 보기'로 내역 탭에서 그 항목만. 운영 반영 끝(main 0d4b411 Pages 16:00, `docs/HANDOFF.md` 5절 53). DB 변경 없음.

> **2026-12-04 (뒤)**: v2.37.0(D-065) — 통계에 지출 비율 원형 그래프(세금·대출이자 넣고/빼고 두 보기)와 항목별 지출 흐름(1일부터 쌓인 금액, 지난달 같은 날과 비교), 아래 탭 '고정'→'고정·할부', 통계 제목 '분류별 지출'·'구매처별 지출'. 운영 반영 끝(main c77a001 Pages 15:19, `docs/HANDOFF.md` 5절 52). DB 변경 없음.

> **2026-12-04**: v2.36.1(버그 수정) — 고정 탭 "구독 같아요"에서 주유 빼기, 다나와가 2026-11-29부터 접속을 거부(403)하는 것을 화면에 알리고 `product-check`는 그날 403을 받은 상품을 다시 부르지 않는다(v10, stub 2de3a5f). 운영 반영 끝(main 2de3a5f Pages 13:10, `docs/HANDOFF.md` 5절 51). DB 변경 없음. 다나와 대신 쓸 출처를 알아보는 것이 다음 일(사용자 선택).

> **2026-11-05 (뒤)**: v2.31.0(D-055) 달력 탭 정리 — 차례를 남은 돈·달력 → 고른 날 → 다가오는 일정·기념일 → 기억할 것으로, 일정·기념일은 줄 맞춘 목록(`AgendaRow`), 다가오는 것은 다섯 줄 접는 목록(`SoonList`, 흐르는 칩 없앰), 중요·꼭 효과는 이름에만, 달력 칸 금액은 아래쪽에. 일정의 먹색 면·선은 세이지로, 목록의 긴 이름은 두 줄까지(D-055 보충). 운영 반영 끝(main 2bf0e6b Pages 10:16, `docs/HANDOFF.md` 5절 50), 설계 `docs/superpowers/specs/2026-11-05-calendar-tidy-design.md`. DB·함수 변경 없음. 캡처 장면 `shell-cal-anniv-row-390-*`는 가짜 기념일이 있는 11월까지 달을 넘기게 고쳤다(2년마다 기념일이라 홀수 해에는 다시 안 찍힌다).

> **2026-11-05**: v2.30.0(D-054) 달력 일정 넣기 칸·기간 일정·중요도 효과 — 고른 날 아래 귀리 면 넣기 칸(이름만 적어 바로 넣기, 자세히 넣기, 캡처·문자로 넣기), `events.end_on`·`priority`·`effect`(마이그레이션 `20261115000000_event_range_priority.sql`, 2026-11-05 08:59 공유 DB 적용), 달력 칸의 이어진 띠와 효과 다섯 가지, 폼의 끝나는 날 검사·효과 미리보기. 운영 반영 끝(main 5fc5592 Pages 09:02, `docs/HANDOFF.md` 5절 49), 설계 `docs/superpowers/specs/2026-11-05-event-range-priority-design.md`. 서버 함수 변경 없음. 캡처 장면 `shell-cal-anniv-row-390-*`가 11월에 찍히지 않던 것은 D-055에서 고쳤다.

> **2026-11-05**: v2.29.0(D-053) 영수증 사진 보관과 다시 읽기 — 새 버킷 `receipt-images`, 저장 시 축소 JPEG 올리기, 수정 시트의 썸네일·크게 보기·사진 지우기·"영수증 다시 읽기", 삭제 시 정리. 운영 반영 끝(공유 DB `receipt_images` 적용, main deb7ccb Pages 08:38, `docs/HANDOFF.md` 5절 48). 서버 함수 변경 없음. 남은 확인(사용자): 아이폰에서 새 영수증으로 사진 저장·크게 보기·다시 읽기·지우기.

> **2026-11-03 (밤)**: v2.28.0(D-052) 영수증 품목 줄 고치기 — 확인 화면·수정 시트에서 이름·수량·금액 고치기, 줄 빼기·더하기, `saveTransactionItems`(전·후 차이만 반영). 운영 반영 끝(main 06e0642 Pages 20:33, `docs/HANDOFF.md` 5절 47). DB·함수 변경 없음.

> **2026-11-03 (저녁)**: v2.27.0(D-051) 영수증 상품별 할인·이름 읽기 — 품목 `discount` 칸, 서버가 할인을 상품 줄에 접음, 영수증 사진과 문자 붙여넣기(카드 승인 문자·알림톡) 모두 Sonnet 5.5(일정 캡처만 Haiku). 운영 반영 끝(`extract-entries` v22 stub c49bd4d, main c49bd4d Pages 20:04, `docs/HANDOFF.md` 5절 46). DB 변경 없음. 남은 확인(사용자): 같은 이마트 영수증을 다시 넣어 상품별 할인·개당 값·"추황배" 대조(영수증 사진은 저장되지 않아 이번 건은 줄마다 대조 못 함).

> **2026-11-02**: v2.19.0(D-042) 담기 시트의 지난 기록(영수증·쇼핑 주문·가격 캡처에서 이름이 맞는 상품의 값·용량당 값, 같은 단위에서 가장 싼 줄). DB 변경 없음. 같은 날 가계부 쪽 v2.17.0(D-039 캡처로 일정 넣기)·v2.18.0(D-041 일정 장소 네이버 지도 길찾기)과 Claude Code용 대중교통 길찾기 스킬(D-040)을 넣었다(`docs/HANDOFF.md` 5절 35·36).

> **2026-10-29**: v2.16.0 배포(D-038 함께 기억할 것, `public.notes`)와 그 아래 v2.15.0(D-037 보관함·CSV 전체 조회)을 함께 운영 반영했다. 공유 DB에 `export_stable_order`·`grocery_purchase_wishes`·`household_notes` 적용, `export-csv` v9(8f51217 고정), main 8f51217 Pages 배포(`docs/HANDOFF.md` 5절 33). 남은 확인(사용자): 앱에서 메모 적기·배우자 기기 반영, 보관함 저장.

> **2026-10-28**: v2.14.1 배포(알아보기 함수는 로그인한 사용자만, 날씨 운영 확인, `docs/HANDOFF.md` 5절 32). 그 전 v2.14.0 배포(D-036 보충 오늘의집·번개장터·당근, `grocery_explore_finds` 적용, `explore-price` v3, `docs/HANDOFF.md` 5절 31). 그 전 v2.13.0 배포(D-036 가격 비교에 마켓컬리·다이소, robots 규칙 폐기, `grocery_explore_shop_searches` 적용, `explore-price` v2, `docs/HANDOFF.md` 5절 30). 그 전 v2.12.0 배포(D-035 알아보기 탭: 날씨·미세먼지와 다나와 가격 비교, `grocery.explore_searches` 적용, 함수 `explore-price`·`explore-weather` v1, `docs/HANDOFF.md` 5절 29). 날씨는 공공데이터포털 활용신청 뒤에 보인다(열린 문제).
> 같은 날 앞서: 앱은 v2.11.0 그대로, Claude Code용 k-skill 스킬 20개를 main에 넣었다(D-034·D-034 보충, `.claude/skills/K-SKILL-SOURCE.md`, 5절 28).
> **2026-10-26**: v2.11.0 배포(D-032 가게 이름 칸, D-033 기념일 반복·카테고리·PC 흐르는 칩, 공유 DB 마이그레이션 2개 적용, `docs/HANDOFF.md` 5절 27). 그 전 v2.10.1(D-031 보충, 5절 26), v2.10.0(D-031, 5절 25), v2.9.1(D-030 보충 2 고정 탭 회차, 5절 24), v2.9.0(D-030 보충 고정지출 예정분을 쓴 돈·내역·통계에, 고정 탭 달 넘기기, 5절 23), v2.8.0(D-030 달력 예정분, 5절 22), v2.7.0(D-029 나눠 찍은 긴 영수증 잇기, `extract-entries` v16, 5절 21), v2.6.0(D-027·D-028, 5절 20). 아래는 그 전 장보기 상태.
> **2026-10-24**: 상품명 → 식약처 품목 맞춤(D-026)까지 배포했다. 공유 DB에 `grocery_product_facts` 적용, `food-info` v10·`product-check` v6·`price-recheck` v4를 커밋 고정 stub으로 배포, main 병합은 사용자 승인으로 했다(`docs/HANDOFF.md` 5절 19). `clear_item_auto`는 아직 공유 DB에 없다(열린 문제). 남은 확인(사용자): 성분 탭 자동 맞춤.
> 배포·적용 기록은 `docs/HANDOFF.md` 5절, 결정은 `decisions/index.md`, 아래 "열린 문제"가 남은 일이다. 시험은 `npm test` 전부 통과가 기준이다(개수는 적지 않는다).

> 2026-10-19부터 장보기는 가계부 저장소(jootaewan-hub/account-book) 안의 '장보기' 탭이다(D-010). 이 문서는 장보기 저장소(jootaewan-hub/grocery-app)에서 옮겨 왔고,
> 아래 "된 것"의 경로(`docs/…`, `src/…`, `tests/…`)는 장보기 저장소 때 경로다. 지금 위치는 `docs/grocery/…`, `src/grocery/…`, `tests/grocery/…`이고
> 마이그레이션·Edge Function은 이름 그대로 `supabase/` 아래에 있다.

## 된 것 (2026-10-19, 통합 1단계)

- 나눠 찍은 긴 영수증 잇기(D-029, 2026-10-26, 브랜치 `claude/long-receipt-stitch`, v2.7.0): `extract-entries` 지시문·스키마(`images`·`continues_from_previous`·`continues_to_next`, 잘린 조각은 줄 금액 고치기·다시 읽기 안 함),
  앱 `stitchEntries`·`joinParts`(5장 묶음 경계 잇기, 옆 사진 날짜), 시험 `tests/stitch.test.ts`, 캡처 shell-smart-long(390·1280, 라이트·다크). 2026-10-26 사용자 승인으로 main 병합(be01285)·Pages 배포, `extract-entries` v16(커밋 고정 stub be01285). 기록 `docs/HANDOFF.md` 5절 21.
  확인 필요: Haiku가 실제 영수증에서 `images`와 잘림 표시를 채우는지(배포 뒤 긴 영수증 2~3장으로 확인). 표시가 비어도 '머리 없는 조각 잇기'와 '옆 사진 날짜'는 동작한다.

- 영수증 한 묶음 저장 기본값 + 일괄 삭제(D-027, 2026-10-26, 브랜치 `claude/receipt-bundle-delete`, 설계 `docs/superpowers/specs/2026-10-26-receipt-bundle-delete-design.md`):
  영수증·쇼핑 주문은 기본으로 내역 하나("상품 N개를 하나씩 따로 저장"을 켜면 나눔), 같은 상품 두 번 넣기 막기를 묶음 안 상품 줄까지(`markRepeats`), 내역 탭 고르기 삭제(`ListView`·`TxRow`·`deleteTransactions`),
  같은 영수증 묶음 삭제(수정 시트, `fetchSaveBatch`), 마이그레이션 `20261104000000_tx_save_batch.sql`(public: `save_batch` 칸·색인, `add_transaction_with_items`가 읽음, 지난 내역 추정 update; PGlite 시험 3개).
  화면 시험 `tests/components/listPick.test.tsx`. 캡처 shell-list-pick(-confirm)·shell-entry-batch·shell-smart-bundle·shell-smart-split(390·1280, 라이트·다크) 확인.
  2026-10-26 사용자 승인으로 공유 DB 적용(`tx_save_batch`, 15묶음 59건)·main 병합(e44cd87)·Pages 배포, v2.6.0(D-028 업데이트 내역 포함). 기록 `docs/HANDOFF.md` 5절 20.
  지난 내역 추정 미리 보기(공유 DB 읽기 조회, 2026-10-26): 처음 조건(품목 줄 1개 이하)은 16묶음이었고 그중 식당·편의점 영수증 5장이 한 묶음으로 잘못 잡혀, 조건을 상품 줄 정확히 1개 또는 배송비로 좁혔다 → 15묶음 59건.

- 상품명 → 식약처 품목 맞춤 다시 만들기(D-026, 2026-10-23, 브랜치 `claude/product-match`, 설계 `docs/superpowers/specs/2026-10-23-product-match-design.md`):
  다나와 상품 페이지의 제조사·상표·원산지·원재료명 읽기(`parseDanawaProduct().facts`, 사본 product-4497661·product-246993), 마이그레이션 `20261103000000_grocery_product_facts.sql`·`20261103010000_grocery_clear_item_auto.sql`
  (`products` 칸 다섯, `clear_item_auto`, 저장 함수 두 개는 자동 줄이 사람이 고른 줄을 덮지 않게, PGlite 시험 `productFactsDb.test.ts`), 순수 맞춤 `_shared/productMatch.ts`(시험 `productMatch.test.ts`),
  `food-info` 새 액션 `product_auto`(원재료·영양성분 한 번에, 같은 보고번호로 영양, 옛 버전 자동 줄 다시 맞춤·지움; 시험 `productAutoFn.test.ts`), 옛 `ingredients_auto`·`nutrition_auto`도 같은 기준,
  `ingredients_choose`는 고른 보고번호로 영양도 맞춤. 화면: 성분 탭이 상품 있는 품목에서 `product_auto` 하나를 부르고, 못 맞추면 까닭과 "같은 상품인지 확인해 주세요" 후보 3개.
  정답표 시험 `productMatch.golden.test.ts`(sample 응답에서 모은 실제 줄 `fixtures/foodsafety/match-rows.json`을 가짜 API가 걸러 줌).
  `shouldAutoSave`는 설계 기준대로 채웠다(업체 일치, cover ≥ 0.8, recall ≥ 0.5, 앞 2자 열쇠로만 업체가 맞으면 recall ≥ 0.75). 운영 반영은 `docs/HANDOFF.md` 5절 19(`clear_item_auto`는 아직 공유 DB에 없음, 아래 열린 문제).
  운영 키로 정답표 확인(선택): 키 파일 `~/.config/acout-book/food-keys.env`가 있으면 돌린다. 식품영양성분DB `ITEM_REPORT_NO` 검색이 운영에서 되는지는 확인 필요.
- 설정 '앱' 카드(D-025, 2026-10-22, 브랜치 `claude/app-update`): 업데이트 확인(`version.json`), 앱 파일 다시 받기, 홈 화면 앱 안내, 매니페스트 장보기 바로가기. 기록은 `docs/HANDOFF.md` 5절 18.
- 몰 주소 자동 찾기(D-024, 2026-10-22, 브랜치 `claude/shop-find`): Edge Function `shop-find`(verify_jwt true, Claude 웹 검색 → 결과 주소만 → 페이지 직접 읽기 → 이름·용량 견주기), `_shared/shopFind.ts`(시험 11개), `shop-find/handle.ts`(시험 13개),
  마이그레이션 `20261102000000_grocery_shop_finds.sql`(PGlite 시험 4개), 화면: 상품을 고르면 목록에서 부르고 품목 상세 가격 탭을 열 때도 한 번(찾는 중 4초마다 다시 읽기), "자동으로 찾음" 표시, "같은 상품인지 확인해 주세요" 후보와 "이 상품이에요".
  캡처 grocery-item-detail-find(-auto)(390·1280, 라이트·다크) 확인. 2026-10-22 사용자 승인 뒤 운영 반영: 공유 DB에 `grocery_shop_finds` 적용, `shop-find` v1을 커밋 고정 stub(`b519232`)으로 배포, main 병합(기록 `docs/HANDOFF.md` 5절 17). 첫 실제 호출로 확인할 것: WIF로 웹 검색이 되는지, 홈플러스 하위 도메인 결과가 오는지, 한국어 검색 품질.

- 앱 구조 정리(D-023, 2026-10-22, 브랜치 `claude/structure-upgrade`): 네 갈래 점검(프런트 구조·화면 접근성·백엔드·도구) 뒤 고친 것.
  장보기 쪽: 시트 8개의 Esc·Tab·스크롤 잠금·포커스 복귀를 `src/lib/dialog.ts` 하나로, 목록 이름을 버튼으로(키보드로 상세), 상세 탭 `aria-selected`, 실시간 알림 250ms 묶기,
  브라우저 번들에서 zod·모델 지시문 제거(`supabase/functions/grocery-photo/text.ts`), 목록 줄 출처·확인 시각이 말줄임으로 잘리던 것(12px·128px·말줄임 → 13px·줄바꿈), 12px 글자 13px로.
  DB: 몰 주소·자주 가는 매장 저장이 데이터 API upsert에서 42501로 거절되던 칸 권한(`20261101000000_grocery_upsert_grants.sql`, PostgREST 모양 시험 2개는 마이그레이션 없이 실패하는 것을 확인). 공유 DB의 `shop_links`·`household_prefs`는 0행이었다(저장이 한 번도 안 된 것과 맞음).

- 주유 영수증 분석과 이번 장보기 살펴보기(D-021·D-022, 2026-10-21 저녁, 브랜치 `claude/fuel-and-grocery-compare`, 설계 `docs/superpowers/specs/2026-10-21-fuel-and-grocery-compare-design.md`, 계획 `docs/superpowers/plans/2026-10-21-fuel-and-grocery-compare.md`):
  마이그레이션 `20261031000000_fuel_fills.sql`(public, PGlite 시험), `extract-entries`의 `fuel` 스키마·`checkFuel`·원단위 절사 규칙·`preferRetry`, `src/lib/fuel.ts`(지난번 대비·달별·간격·추이), `FuelCard`(통계)·확인 화면 주유 칸·내역 행 표시, `src/lib/shopCompare.ts`(이름 맞추기·용량당 값·최근 구매·장보기 묶음)와 `ShopCompareCard`.
  시험 64개 파일 865개 통과, 캡처 shell-smart-fuel·shell-stats-fuel·shell-smart-compare(390·1280, 라이트·다크) 확인. 공유 DB 적용(`fuel_fills`)·`extract-entries` v14 배포·main 병합은 2026-10-21 21:30 사용자 지시로 끝냈다(`docs/HANDOFF.md` 5절 14번). 남은 확인(사용자): 주유 영수증 1장·장보기 영수증 1장으로 실제 값 대조.
  오늘 장보기 기록 판단은 설계 1-2절: 구조·금액·연결은 맞고, 상품 이름 오독 10줄쯤(긴 영수증을 Haiku가 읽음)·가맹점 "뉴코아아탑점"(확인 필요)·10-14 영수증(식비, 상품별)과 10-21 영수증(장보기, 한 건)의 모양 차이·"쿠팡 3,080원"(품목 0줄, 확인 필요). 데이터는 고치지 않았다.

- 원재료를 제품명으로 찾기(D-020, 2026-10-21, 브랜치 `claude/ingredients-by-name`): 마이그레이션 `20261030000000_grocery_item_ingredients.sql`(표·`set_item_ingredients`(서비스 롤)·`item_ingredients_rows()`, PGlite 시험 `ingredientsDb.test.ts`),
  `_shared/foodInfo.ts`에 세 목록 파서(`parseReport`: C002·I1310·C006·C003, C006은 보고번호로 합침)·`ingredientTerms`·`rankIngredients`·`ingredientFit`, `food-info` 액션 `ingredients_search`·`ingredients_auto`·`ingredients_choose`(옛 `search`·`choose`는 뺌; 시험 13개).
  화면: 성분 탭 "원재료" 칸을 상품 유무와 상관없이(신선 제외) 보여 주고, 상품이 있으면 탭을 열 때 상품명으로 자동 맞춤, 없으면 "식약처 품목 찾기"(검색어 입력, 식품·축산물·건강기능식품 표시, 확인 못 한 목록 안내). 캡처 grocery-item-detail-ingredients·grocery-food-picker·grocery-ingredients-picker-noproduct.
  공유 DB 적용(`grocery_item_ingredients`)·`food-info` v7 배포·main 병합(a99d797) 2026-10-21 09:55 끝.
  보충(2026-10-21 10:01, 사용자: 버터에 화장품·쿠키가 뜸): 품목 이름·검색어는 식품유형(PRDLST_DCNM)으로도 찾아 식품유형이 맞는 것부터(D-020 보충, `reportTypeUrl`·`kindTier`, 시험 5개). `food-info` v8 배포·main 병합 2026-10-21 10:58 끝.
  보충 2(2026-10-21 10:40, 사용자: 다른 품목도 엉뚱한 것이 많이 뜸): 상품을 고른 품목은 상표+낱말(업체명 조건) → 상표+품목 식품유형 → 낱말 100건 순으로 찾고, 띄어쓴 구절은 쓰지 않는다(D-020 보충 2, `productSearchWords`·`brandVariants`·`reportBrandUrl`·`pruneUnrelated`, 시험 55개). 운영 로그의 404 세 건(01:00 UTC)은 원인 확인 필요. 남은 확인(사용자 첫 호출): 정식 키에 I1310·C006·C003 활용신청이 돼 있는지, 된장·고추장·우유에 "상품명으로 자동 맞춤"이 맞는지.
- 열량·영양성분 이름 검색(P9, D-018, 2026-10-20, 브랜치 `claude/nutrition-search`): 마이그레이션 `20261029000000_grocery_item_nutrition.sql`(표·`set_item_nutrition`(서비스 롤)·`item_nutrition_rows()`, PGlite 시험), `food-info` 액션 `nutrition_search`·`nutrition_choose`(품목 이름 또는 준 검색어로 FOOD_NM_KR, 같은 검색에서 식품코드를 다시 찾아 저장; 시험 3개), 파서 `parseNutritionRows`(식품코드·보고번호 포함).
  화면: 성분 탭을 신선 품목에도 열고 맨 위에 "열량·영양성분"(영양성분 찾기 → 식품 고르기 시트: 이름 다시 찾기, 이름·제조사·기준량·열량), 목록 줄에 "30kcal/100g". 캡처 grocery-item-detail-ingredients-fresh·grocery-nutrition-picker. 공유 DB 적용·`food-info` 배포는 사용자 확인 뒤.
  확인됨(2026-10-20 11:40, 사용자 첫 호출): FOOD_NM_KR 이름 검색이 응답한다(부분 일치라 "우유"에 우유식빵 등이 섞임). 같은 날 보충(D-018 보충, 브랜치 `claude/nutrition-auto`): 후보 순서 매기기(`rankNutrition`), 성분 탭을 열면 자동 맞춤(`nutrition_auto`, "이름으로 자동 맞춤" 표시), 50건 받아 20건.
  보충 2(2026-10-20 12:03, 사용자: "우유"에 도넛이 맞춰짐): `DB_CLASS_NM=품목대표`와 전체를 함께 불러 합치고, 자동 맞춤은 품목대표 단어 포함까지·상용제품은 이름 같음/시작만(`autoFit`), 밑줄 구분자(`nutritionTier`). 시험 7개 추가. v5 배포·main 병합 2026-10-20 12:17.
  보충 3(2026-10-20 12:39, 사용자: 된장에 취나물_된장, 상품명 그대로 찾을 수 없나): 상품을 고른 품목은 상품명(`productPhrases`·`rankByProduct`·`productFit`)으로 먼저 찾고 "상품명으로 자동 맞춤" 표시(`matchedBy`), 음식(`isDish`)은 재료 이름으로 자동 맞추지 않음, 품목대표 300건. 시험 8개 추가. `food-info` v6 배포·main 병합은 사용자 확인 뒤.
- 확정한 결정 만들기(D-015~D-017, 2026-10-20 아침, 브랜치 `claude/decisions`): ① 크기 규칙을 품목별 "완전 대용량 선" 표(BULK_LINES 60여 개)로 바꿈(규격 1.5배·표 없으면 2.5배·둘 다 없으면 3kg·3L·50개, 휴지 예외, 수량 줄은 담은 양의 2배). 시험 10개.
  ② 대안 탭 후보 대조: 마이그레이션 `20261028000000_grocery_candidate_alerts.sql`(`grocery.candidate_alerts(p_item)`, PGlite 시험 1개), 표시 "비슷한 제품 기록"과 출처별 건수, 뒤로 정렬(alternatives 시험). 공유 DB 적용은 병합 전 사용자 확인 뒤.
  ③ 빼기 되돌리기 묶음(`src/grocery/lib/undo.ts`, 시험 3개): "N개 뺐어요", 되돌리기는 마지막 묶음부터, 기다리던 빼기는 마지막 빼기 기준으로 다시 5초. 캡처 grocery-row-remove-two.
  I2715 알림은 세어 보니 0건이라 손대지 않음(D-015 보충).
- 2~3인 가구 크기 거르기(D-014, 2026-10-20 아침, 브랜치 `claude/household-fit`): 후보 시트가 품목 기준(규격 × 개수, 없으면 기본 크기 표)의 1.5배를 넘는 큰 용량·묶음을 숨기고 "큰 용량·묶음 N개 보기" 버튼으로 보여 준다. 맞는 후보의 수량 줄도 기준 안의 것만, 대안 탭도 맞는 크기만. 공유 모듈 `_shared/fit.ts`(시험 8개), DB·함수 변경 없음. 캡처 grocery-candidate-sheet(-bulk).
  같은 날 분류 사전도 고침: 신선 분류 키워드에 가공 꼬리말(액·캔·즙·젓·가루·분말·소스·통조림)이 붙으면 가공으로(참치액이 수산으로 가 다나와 대신 시세로 갔던 것, 사용자 요청). 실제 품목 '참치액' 1건은 가공으로 고쳐 둠(2026-10-20 08:40).
- 가계부 저장소로 옮기기(브랜치 `claude/optimistic-newton-rp08ut`, main 병합됨): 장보기 main 2578f58의 화면·계산·테스트·마이그레이션 7개(내용 그대로)·
  Edge Function 3개·함수 설정(`supabase/config.toml`)·식약처 예약 워크플로·문서. 가계부 아래 탭에 '장보기'(설정은 톱니 버튼), `?tab=grocery`.
  장보기 DB 테스트는 가계부 사본 대신 실제 마이그레이션 전부 위에서 돈다. 공유 DB와 배포된 함수에는 아무것도 하지 않았다.
  계획: `docs/superpowers/plans/2026-10-19-grocery-integration-move.md`(저장소 맨 위 docs).
- 통합 2단계 일부(2026-10-19): 가계부 `main` f5eef3c로 병합(fast-forward)·배포 성공(Actions run 29). 배포된 페이지에서 커밋 f5eef3c,
  CSP의 `img.danuri.io`, 번들의 장보기 탭을 확인했다. 가계부 쪽 식약처 워크플로 수동 실행: HTTP 200 `{"status":"skipped"}`(20시간 안에 이미 받음).
  남은 것: 두 기기에서 장보기 탭 확인(사용자).
- 통합 3단계 준비(2026-10-19): 장보기 저장소 브랜치 `claude/optimistic-newton-rp08ut`(52a08d1)에 안내 페이지(5초 뒤 가계부 `?tab=grocery`로),
  서비스 워커 스스로 지우기(vite-plugin-pwa `selfDestroying`), 식약처 워크플로 삭제, 문서 맨 위 안내. 장보기 main 병합(=배포)은 두 기기 확인 뒤 사용자 지시로.
  저장소 보관(archive)은 GitHub 저장소 Settings에서 사용자가 한다.

## 된 것 (2026-10-16 ~ 10-19, 장보기 저장소 때)

- GitHub 저장소 생성(지금은 비공개, D-006에 따라 배포 때 공개 전환), 로컬 폴더 `D:\openai\grocery-app`(통합 전).
- 요구사항, 데이터 출처 조사, 구조 제안 문서.
- v0 아티팩트 시안 보관(`docs/prototype/`). 실행 대상 아님.
- 기반 결정 4가지 확정(D-003~D-006): 가계부와 Supabase 공유, 가계부 계정으로 이메일+비밀번호 로그인, 가계부 디자인 체계 + 장보기 확장, 저장소 공개 전환 후 GitHub Pages 배포.
- 데이터 출처 재조사: 네이버 쇼핑 API 종료 확인, 다나와·에누리·로우차트·참가격·식약처 추가 출처 정리(`docs/data-sources.md`).
- 화면 설계 승인: 목록, 품목 상세, 시세, 매대 앞 바로 확인(`docs/superpowers/specs/2026-10-16-screens-design.md`). 다음은 구현 계획.
- 계획 ① 기반과 목록 구현: 가계부 계정으로 로그인, 두 가지 보기를 가진 공유 실시간 장보기 목록, 글 파싱이 있는 담기 시트, `grocery` 스키마와 RLS(PGlite 테스트), 라이트·다크 디자인을 스크린샷으로 확인. 배포 워크플로(`.github/workflows/deploy.yml`) 작성.
- 공유 DB 적용(2026-10-17): Supabase MCP `apply_migration`(이름 `grocery_items`)으로 `grocery` 스키마를 적용했다. RLS 켜짐, 정책 4개, anon 스키마 접근 없음, 실시간 publication에 `grocery.items` 추가, 가계부 publication 목록은 그대로. 보안 점검(Advisors) 경고는 적용 전과 같은 4건(가계부 쪽 SECURITY DEFINER 함수 3개, 유출 비밀번호 보호 꺼짐)이고 `grocery` 관련 새 경고는 없다.
- 계획 ② 식약처 대조(2026-10-19, 2026-10-19 main 병합·배포(7d26b37)): `grocery.food_alerts`·`sync_runs`·`sync_lock`과 대조 함수 `item_alerts()`를 공유 DB에 적용(`grocery_food_alerts`, `grocery_sync_lock`). 보안 점검 새 항목은 `sync_lock`의 "RLS 켜짐·정책 없음" 안내(INFO) 하나로, 로그인한 사용자가 못 보게 한 의도된 상태다. Edge Function `food-alerts-sync` v3 배포(호출 비밀번호 없음, 20시간 1회·30분 잠금). 목록에 경고 배지·경고 시트·확인 상태 줄. 실제 호출: GET 405, 첫 POST 207(세 서비스 INFO-110 활용신청 없음), 바로 다시 POST 429. 키 교체 뒤 다시 호출(2026-10-19 03:00 UTC): I2715는 5,013건 전부 저장(total_count와 같음, 약 13초), I0490·I2620은 여전히 INFO-110(활용신청 승인 전). 승인 뒤 03:05 UTC부터 세 서비스 모두 성공. I2620 행이 줄어든 원인(검사 항목마다 한 줄)을 함수 로그 집계로 찾아 사유를 합치게 고치고 함수 v6 배포, 03:11 UTC 재수집: I0490 379, I2620 441개 제품(537줄), I2715 5,013. 확인을 위해 공유 DB의 `grocery.sync_lock`을 세 번 풀고 I2620 성공 기록 두 줄을 지웠다(다시 받게 하려고).

## 다음 할 일 (순서)

통합을 먼저 한다(2026-10-19 사용자, D-010). 옮기는 동안 장보기 저장소에는 새 기능을 넣지 않는다.

남은 작업 전체 계획: `docs/superpowers/plans/2026-10-19-remaining-work.md`(저장소 맨 위 docs). P0 통합 마무리 → P1 장 본 것 → 가계부 → P2 우리가 산 값 → P3~P8.

- P1 장 본 것 → 가계부(2026-10-19, 브랜치 `claude/optimistic-newton-rp08ut`, main 병합됨): 코드·시험·캡처 끝(P1-1~P1-4).
  공유 DB 적용(2026-10-19, 사용자 확인): MCP `apply_migration`(이름 `grocery_purchase_link`). 확인: `grocery.items.transaction_id`,
  제약 `items_transaction_fkey`·`items_linked_bought`, 트리거 `items_keep_purchase_link`, `link_purchase`·`record_purchase`는 authenticated만 실행(anon 불가),
  연결된 행 0. 보안 점검(Advisors)은 적용 전과 같은 항목뿐(grocery `fetch_gate`·`sync_lock` INFO, 가계부 SECURITY DEFINER 함수 3개, 유출 비밀번호 보호 꺼짐).
  이어서 main 병합·배포.

1. 통합 2단계(사용자 지시 필요): 가계부 `main` 병합·배포, 가계부 쪽 식약처 워크플로 수동 실행으로 200 확인, 두 기기에서 장보기 탭 확인
   (담기, 실시간 반영, 후보 고르기, 가격, 식약처 경고가 예전 앱과 같은지).
2. 통합 3단계(사용자 지시 필요): 예전 주소 https://jootaewan-hub.github.io/grocery-app/ 에 안내 페이지(가계부 `?tab=grocery`로 이동)를 마지막으로 배포 →
   장보기 저장소의 식약처 워크플로 끄기 → 장보기 저장소 보관(archive). 홈 화면의 장보기 아이콘은 직접 지운다.
3. 장 본 것 → 가계부(D-011, 통합 설계 6-1·6-3)와 우리가 산 값(6-2). 별도 계획.
4. 계획 ④ 나머지(에누리·컬리·홈플러스·CJ더마켓·로우차트·참가격, 어디서 살지, 하루 한 번 다시 확인, I2810, 사진으로 찾기·캡처로 가격 넣기).
   사용자 할 일: ~~참가격 API 키(공공데이터포털)~~ 2026-10-19 "한국소비자원_생필품 가격 정보_GW"(15158701) 활용 승인(사용자 말, 키는 같은 공공데이터포털 계정 키로 보임, 확인 필요), 식품안전나라 I2810 활용신청.
5. 계획 ③: 농수산물 시세(KAMIS 등) — 신선 품목의 가격. 장보기 탭 안 "목록 | 시세" 전환으로 둔다. 사용자 할 일: KAMIS 인증키·ID.
6. 사진·바코드 담기.

3과 4~6의 순서는 그때 정한다. 장보기 저장소 때의 나머지 할 일(두 기기 실시간 확인, 배포 주소에서 경고 확인, 식품 제품·건강기능식품 활용신청)은 통합 2단계 확인과 함께 한다.

- P5 농수산물 시세(2026-10-19): 공공데이터포털 15156057 실제 호출 확인(`data-sources.md` 3-1), 결정 D-012(성남 조사처 값 + 주변 범위,
  평년 대신 1년 전, 고정 목록 수집). 마이그레이션 `20261022000000_grocery_market.sql`(price_points, watch, market_board·market_trend·market_covered,
  sync_lock id 2), 수집 함수 `market-sync`(verify_jwt false, 매일 07:10 워크플로), 화면(목록 | 시세 전환, 시세 화면, 시세 상세, 신선 품목 줄·상세).
  캡처 111장 자동 확인 통과, 테스트 591개 통과.
  운영 반영(사용자 확인 2026-10-19): 마이그레이션 `grocery_market` 적용(RLS 켜짐, anon 실행·읽기 불가, market_covered는 서비스 롤만 확인),
  보안 점검은 적용 전과 같은 항목뿐. `market-sync` 배포(v2) 뒤 첫 수집 성공(33,137행), 다시 부르면 `skipped`, GET은 405.
  저장값과 직접 호출 응답 대조: 성남 7개 값 일치(`data-sources.md` 3-1).

- P3 가격 출처 넓히기(2026-10-19 밤, 로컬 Claude Code, 브랜치 `claude/p3-price-sources`, 2026-10-20 main 병합): 코드·시험·캡처 끝(P3-1~P3-5, P3-7). 공유 DB 적용·함수 배포(P3-6)는 2026-10-20 아침에 했다(아래 운영 반영).
  - P3-1 `_shared/shops.ts`: 붙여 넣은 주소 정리(컬리 `goods/{id}`, 홈플러스 `item?itemNo=&storeType=`, 쿠팡 `vp/products/{pid}?itemId=` → 로우차트 `{pid}-{itemId}`; 짧은 주소·다른 사이트 거절)와
    JSON-LD Product 읽기(이름·양의 정수 가격만·평점·후기 수·중량/용량·로우차트 관측 최저·최고·평균가·최근 변동일). 사본은 2026-10-19 실제 페이지에서 후기 본문을 지운 것.
  - P3-2 `_shared/tprice.ts`: 참가격 GW(15158701) 주소 만들기와 XML 읽기(판매점·상품·가격·기준정보), 성남 상세코드(020918000·020919000·020925000) 고르기, 최근 금요일.
    요청 `goodInspectDay`는 `YYYYMMDD`로 보낸다(첫 수집 2026-10-20에서 확인됨 — `data-sources.md` 2절).
  - P3-3 `20261023000000_grocery_sources.sql`(grocery만): `shop_links`(가구 RLS, 출처당 하나, 주소는 출처·id에서 만든 값과 같아야 함 — 보안 리뷰 반영), `shop_checks`(읽기만), `shop_prices()`,
    `tprice_stores`·`tprice_goods`·`tprice_prices`(공개 자료 읽기), `store_links`·`choose_store_good()`·`item_store_link()`, `household_prefs`(매장 10곳까지), `item_store_prices()`, `sync_lock` id 3·4. PGlite 시험 17개.
  - P3-4 `product-check`: 다나와 확인 뒤 그 상품에 넣은 주소를 출처마다 하루 한 번 읽어 `shop_checks`에 저장(저장된 url 대신 `shopUrl(출처, id)`로 다시 만듦). 공통 부분은 `_shared/priceCheck.ts`.
    `tprice-sync`(verify_jwt false, 잠금 id 3, 20시간 1회): 판매점(성남만)·상품 목록, 성남 판매점 × 최근 금요일 5개 중 없는 (판매점, 조사일)의 가격(최대 75회/일). 워크플로 매일 07:20.
  - P3-5 품목 상세 가격 탭: "주소를 넣은 곳"(출처 태그·상품 이름·확인 시각·로우차트 관측값·실패 문구·페이지 열기·빼기·주소 넣기·거절 문구, 가장 싼 값에는 넣지 않음)과
    "매장 가격(참가격)"(참가격 상품 고르기 시트·바꾸기·연결 풀기·매장별 마지막 조사값·할인/1+1·자주 가는 매장 시트). 데모·캡처 11장(390 라이트·다크, 1280) 확인.
  - P3-7 `price-recheck`(verify_jwt false, 잠금 id 4, 20시간 1회): 안 산 품목이 고른 상품마다 다나와(10초 간격)와 넣은 주소를 다시 읽는다. 워크플로 매일 07:30. 100초가 넘으면 미루고 207.
  - 운영 반영(사용자 확인 2026-10-20 06:15~06:35 KST, 맥북): 마이그레이션 5개(`grocery_sources`·`grocery_our_purchases`·`grocery_captured_quotes`·`grocery_product_info`·`grocery_last_synced`)를
    `apply_migration`으로 적용(표 10개·함수 9개·잠금 3·4 확인). 보안 점검은 적용 전과 같은 항목뿐(새 표는 모두 RLS). 성능 점검의 새 항목은 가구·구성원 FK 색인 없음 INFO(기존 표와 같은 방식)와 아직 안 쓴 색인뿐.
    함수 배포: `product-check` v4, `tprice-sync` v1, `price-recheck` v1, `grocery-photo` v1(import map `deno.json`), `food-info` v1. verify_jwt는 `config.toml`과 같고, 로그인 없이 부르면 product-check·food-info·grocery-photo는 401.
    첫 실행(워크플로와 같은 POST를 직접 보냄 — 워크플로 수동 실행은 파일이 main에 있어야 해서 병합 뒤에): `tprice-sync` 200 done — 판매점 14곳·상품 604개·가격 4,528행(09-25 2,082행 8곳, 10-09 2,446행 9곳), 호출 70회, 8.1초, 오류 없음.
    `price-recheck` 200 done — 안 산 품목이 고른 상품 0개(실제 데이터에 없어 다나와 호출 없음).
    아직 안 한 것: 몰 주소·사진·캡처·바코드·식약처 후보의 실제 대조와 `grocery-photo` 첫 호출(WIF 교환)은 로그인이 필요해 사용자가 앱에서 해 본다(`docs/HANDOFF.md` 5절).
- P2 가계부 기록 → "우리가 산 값"(2026-10-19 밤, 로컬, 브랜치 `claude/p3-price-sources`): 코드·시험·캡처 끝(P2-1·P2-2). 적용(P2-3)은 2026-10-20에 했다(P3 운영 반영 참고). 실제 가구 기록 확인은 남았다.
  - `20261024000000_grocery_our_purchases.sql`(grocery만): `purchase_verdicts`(가구 RLS, 가계부 줄 삭제 시 함께 삭제), `decide_purchase()`, `name_tokens()`(_alert_hits 규칙 복사),
    `our_purchases(p_item)`(linked: 연결 내역의 가장 잘 맞는 줄 또는 총액 한 줄, confirmed: "맞아요", similar: 최근 365일 단어 일치 20줄). PGlite 시험 7개.
  - 품목 상세 가격 탭 "우리가 산 값"(태그 `blush-soft`/`rose-ink`, 날짜·산 사람 점·곳, 개당 가격·100g당)과 "이름이 비슷한 우리 기록"(맞아요/아니에요). 가장 싼 값에는 들어가지 않는다(시험으로 고정).
    캡처 3장(390 라이트·다크, 1280) 확인.
- P4 사진으로 상품 찾기·캡처로 가격 넣기(2026-10-19 밤, 로컬, 브랜치 `claude/p3-price-sources`): 코드·시험·캡처 끝. 적용·배포는 2026-10-20에 했다(P3 운영 반영 참고). WIF 첫 호출 확인은 사용자가 앱에서 사진을 올려 본 뒤.
  - Edge Function `grocery-photo`(verify_jwt true, `supabase/functions/grocery-photo/`): `product`(포장 앞면 → 이름·브랜드·용량·검색어), `price`(캡처·가격표 → 판매처·상품명·가격·수량·용량·배송비).
    Claude 인증은 가계부와 같은 WIF(`_shared/anthropic-wif.ts`로 옮겨 적음, `extract-entries`는 안 건드림). 모델 `claude-sonnet-5-5`(가계부 쇼핑 캡처와 같음), 구조화 출력(zod), 읽히지 않는 글자는 null.
    순수 부분(`photo.ts`: 요청 검사·프롬프트·응답 다듬기)은 Vitest 시험 5개. **WIF 교환이 새 함수에서도 되는지는 배포 뒤 첫 호출로 확인한다(D-009). 안 되면 사용자에게 묻는다.**
  - `20261025000000_grocery_captured_quotes.sql`(grocery만): `captured_quotes`(가구 RLS, 올린 사람 본인), `item_prices()`를 다시 정의해 오늘 캡처한 같은 수량의 값을 "가장 싼 값" 후보에 넣음(source `capture`). PGlite 시험 5개.
  - 화면: 후보 시트 "사진으로 찾기" → 읽은 값(이름·브랜드·용량) 고친 뒤 그 이름으로 다나와 검색(읽은 값은 검색어로만). 가격 탭 "화면 캡처로 가격 넣기" → 읽은 값(판매처·가격·수량·배송비) 고친 뒤 저장 → 가격 줄에 "캡처(올린 사람), 시각"으로.
    진행 문구 "사진 읽는 중". 사진 줄이기는 가계부 `src/lib/image.ts`. 데모의 가짜 읽기 값으로 캡처 6장 확인.
  - 남은 것: **첫 호출로 WIF 교환 확인**(2026-10-20 `grocery-photo` v1 배포됨, 로그인 필요 — 안 되면 함수 로그의 `wif_exchange_failed`를 본다), 실제 포장 사진 3장·캡처 3장 대조.

- P6 사진·바코드로 담기, 매대 앞 바로 확인(2026-10-19 밤, 로컬): 코드·시험·캡처 끝. 실기기 확인은 사용자.
  - 바코드 읽기: 브라우저 `BarcodeDetector`가 소매 형식(ean_13·ean_8·upc_a·upc_e)을 지원하면 그것을, 아니면 `barcode-detector`(MIT, ZXing-C++ WebAssembly 포니필, zxing-wasm 3.1.3) — `.wasm` 약 1.1MB는
    번들 자산으로 이 사이트에서만 받고(외부 스크립트 금지), 읽을 때만 불러온다. CSP `script-src`에 `'wasm-unsafe-eval'` 추가(시험 기대값도 갱신), 서비스 워커가 `.wasm`도 캐시.
    **추측입니다: iPhone Safari는 `BarcodeDetector`가 없어 포니필로 간다.** 실기기(iPhone PWA)에서 카메라·읽기 성공률 확인은 사용자 할 일(상품 10개).
  - `src/grocery/lib/barcode.ts`: 숫자만 남기고 UPC-A는 앞에 0, GS1 검사 숫자 확인. 시험 6개.
  - 바코드 시트(목록 아래 "바코드로 상품 보기", 담기 시트 "바코드로 담기"): 카메라 → 못 열면 사진으로 읽기·숫자 직접 입력 → 먼저 `grocery.food_alerts.barcode`와 대조("회수 기록 있음" 배지·카드, 없으면 "확인한 범위에서 바코드가 같은 식약처 기록 없음" + 확인 범위)
    → 다나와에서 바코드로 검색(새 창) → 담기(포장 사진으로 이름 읽기 또는 직접 적기 → 담기 시트로).
  - 사진으로 담기: `grocery-photo`에 `list` 일(메모·냉장고·영수증 → 살 것 목록) 추가, 담기 시트 "사진으로 담기"가 글로 채운다(한 줄에 하나 "이름 규격 N개").
  - 캡처 8장(390 라이트·다크, 1280) 확인. 데모는 `?demo=grocery&barcode=…`로 결과 화면을 연다.
  - 남은 것: 실기기에서 카메라·바코드 10개 성공률 기록(사용자). 회수 목록 바코드 일치 시험은 메모리 저장소 시험으로 둠(실제 표 대조는 `food_alerts.barcode` eq 조회).

- P7 성분·대안 탭(2026-10-19 밤, 로컬): 코드·시험·캡처 끝. 적용·배포는 2026-10-20에 했다(P3 운영 반영 참고). 영양성분DB는 키 활용신청·실제 호출 확인이 남았다.
  - 확인(`data-sources.md` 6절): C002는 `sample` 키 실제 응답으로 항목 이름 확인, 영양성분DB(15127578)는 명세로만 확인(items 모양·보고번호 검색은 실제 호출 뒤).
  - `_shared/foodInfo.ts`(C002·영양성분 주소·읽기, 찾을 말 고르기, 후보 순서), `food-info` 함수(verify_jwt true: search는 상품명의 구체적인 말로 C002 후보, choose는 고른 보고번호로 원재료·영양성분 저장).
  - `20261026000000_grocery_product_info.sql`: (가구, 상품)마다 고른 식약처 품목(원재료·영양성분 jsonb·못 받은 이유). **보안 리뷰 반영: 처음엔 상품마다 하나(공용)였으나 한 가구의 선택이 다른 가구 화면을 바꿀 수 있어 가구 단위로 바꿨다.**
  - 성분 탭: 식약처 품목 찾기(사람이 고름)·바꾸기, 원재료(C002)와 영양성분 표(기준량·출처·갱신일), "포장지 표시와 다를 수 있음" 안내, 값이 없으면 "확인 못 함".
  - 대안 탭: 같은 품목의 다나와 후보 중 같은 수량에서 더 싸거나(차액) 평점이 0.2 이상 높고 후기 100개 이상인 것만, 태그("더 쌈"·"평가가 좋음")와 숫자만. 요약 칸 "더 나은 상품"은 개수. 후보의 회수·부적합 대조는 아직 안 함(열린 문제).
  - 캡처 6장(390 라이트·다크, 1280) 확인. 시험: foodInfo 7, 함수 8, DB 2, 대안 5.
  - 남은 것: 실제 상품 3개로 C002 후보·영양성분 대조(식품영양성분DB 활용신청은 사용자가 2026-10-20에 마쳤다고 함. 같은 키로 통하는지는 첫 호출에서 확인).

- P8 열린 문제 정리(2026-10-19 밤, 로컬): 식약처 확인 상태를 서비스별 마지막 성공으로 읽는 `grocery.last_synced()`(20261027000000)로 바꿔 "최근 30건 밖으로 밀림" 문제를 없앴다.
  셸 캡처의 가짜 데이터에 상품 상세 응답을 더해 셸 안 상세도 내용이 보인다. 나머지(빼기 되돌리기 합치기, Realtime DELETE 두 기기 확인, I2715 알림 피로)는 사용자와 정할 일이라 아래 "확정할 결정"에 적었다.
  - 남은 것(P2-3, 적용은 2026-10-20에 됨): 실제 가구 기록에서 비슷한 기록이 얼마나 잡히는지 보고 잘못 붙는 예를 열린 문제에 적는다.
  - 남은 것(P3-6, 적용·배포·첫 실행은 2026-10-20에 됨, 워크플로 수동 실행은 main 병합 뒤):
    실제 상품 3개 이상 대조(컬리·홈플러스·로우차트 페이지 값과 화면 값, 로그인 필요). 보안 점검(Advisors)은 2026-10-20 적용 뒤 확인했다. `DATA_GO_KR_SERVICE_KEY`는 그대로 쓴다.

## 확정할 결정

- (없음, 2026-10-20) D-014의 숫자·I2715 알림·대안 대조·빼기 되돌리기는 사용자와 브레인스토밍으로 D-015~D-017에 확정했다. 표 값(`_shared/fit.ts` BULK_LINES)은 추측이라 잘못 숨기거나 못 숨긴 예가 보이면 한 줄씩 고친다.

## 준비할 키 (사용자)

- 네이버 개발자센터 애플리케이션 Client ID / Secret (검색 API)
- ~~KAMIS 인증키·ID~~ → 공공데이터포털 15156057 "일별 도,소매 가격정보" 키를 Supabase Secrets `DATA_GO_KR_SERVICE_KEY`에 넣었다(2026-10-19). 실제 호출로 응답 확인(`docs/grocery/data-sources.md` 3-1). 값 끝에 공백이 붙어 있어 다시 넣는 것이 좋다(코드는 다듬어 쓴다).
- 식품안전나라 Open API 인증키(있음, `FOODSAFETY_API_KEY`). `food-info`(C002)는 같은 키를 쓴다.
- ~~공공데이터포털 식품영양성분DB(15127578) 활용신청~~ 사용자가 2026-10-20에 마쳤다고 함. 키는 `DATA_GO_KR_SERVICE_KEY`와 같을 것으로 보이며(확인 필요) 성분 탭에서 품목을 고르는 첫 호출이 확인이다. 안 되면 `nutrition_error`에 코드가 남는다.
- Anthropic API 키 (확정할 결정 1에서 WIF를 고르면 필요 없음)
- Supabase 프로젝트: 가계부 프로젝트를 공유하므로 새로 만들지 않는다(D-003).

## 열린 문제

- (2026-12-04 관찰) 다나와가 검색·상품 페이지 모두 HTTP 403(Akamai "Access Denied")을 돌려준다. 2026-11-29부터 성공이 없고, Supabase 함수와 집 맥 모두 같다(`docs/grocery/data-sources.md` 다나와 항목). v2.36.1에서 화면은 "다나와가 막아" 못 불러왔다고 알리고 마지막 확인 값·시각을 보여 주며, `product-check`는 그날 403을 받은 상품을 다시 부르지 않는다. 매일 `price-recheck`(2개)가 풀렸는지 보는 구실을 했으나 D-069(v2.45.0)에서 다나와 자동 확인을 기본으로 껐다(함수 비밀값 `PRICE_RECHECK_DANAWA=on`으로 다시 켬). 풀렸는지는 사용자가 가격 확인을 누를 때 보인다. 대신 쓸 길(기다리기, 캡처·컬리 주소, 커넥트웨이브 다나와 MCP 문의, 다른 출처)은 사용자가 정한다. 같은 날 홈플러스 주소는 `parse_failed`, 로우차트는 `http_403`, 컬리는 성공(`shop_checks`).

- (2026-11-20 00:1x KST 관찰) `tests/grocery/store.test.ts`의 "데모 저장소: 후보·검색 상태·오늘 가격·상세를 돌려준다"가 `TypeError: Cannot read properties of undefined (reading 'source')`로 실패한다. origin/main `731b5c9`에서도 똑같이 실패한다(레시피 브랜치가 만든 것이 아님). 2026-11-19 22시쯤의 전체 실행에서는 통과했으므로 날짜에 따라 달라지는 것으로 보인다(추측입니다: 데모 시드의 '오늘' 가격이 날짜가 바뀌면 비는 경우). 원인은 확인 필요.

- (2026-11-07, v2.34.0 구매 기록 점검) 구매 기록의 '하루 평균 구매량' 분모가 품목의 첫 구매일이 아니라 가구 전체의 첫 구매일이다(`src/grocery/lib/history.ts:58-61`). 서울우유 첫 기록이 10.31인데 계산 기간이 10.29부터로 화면에 나온다. 전체 기간에서 어제 처음 산 품목은 실제보다 훨씬 작게 나온다.
- (2026-11-07, 같은 점검) 구매 기록 머리글은 "영수증과 주문 캡처"라고 쓰지만 조회(`src/grocery/lib/supabaseStore.ts:361-366`)는 품목이 있는 지출을 전부 읽어 직접 입력·문자·식당 영수증 줄까지 섞인다. 화면 숫자의 출처 설명이 실제와 다르다.
- (2026-11-07, 같은 점검) 구매 기록 목록 줄의 하루 구매량은 내용량을 아는 기록이 하나라도 있으면 모르는 기록을 말없이 뺀다(`PurchaseHistoryScreen.tsx:77-80`). 뺐다는 사실은 펼친 상세에만 나온다.
- (2026-11-07, 같은 점검) 보관함 목표가에서 "직접 정한 금액" 표시가 빠져 목표가가 출처 없이 '보관 당시' 가격 옆에 놓인다(`WishList.tsx:58-59`).
- (2026-11-07, 같은 점검) 영수증의 대문자 단위를 g·ml로 바꾸지 않는다. `parsePackText`가 kg·L만 소문자로 맞춰 `1000ML`이 `ml`과 다른 단위가 되고(`src/lib/units.ts:56`), 구매량과 가격 비교가 둘로 나뉜다.
- (2026-11-07) 화면 캡처 `shell-smart-compare`가 영수증 확인 화면에 '이번 장보기 살펴보기' 카드가 나오지 않아 시간 초과로 실패한다. v2.31.0(4e648c7)에서도 같아 v2.32 이후 변경 때문은 아니다. 원인은 확인 필요.
- (2026-10-28, D-035 알아보기 탭) 날씨는 활용신청 뒤 운영 호출로 확인했다(예보 값이 따로 받은 같은 발표와 같음, `data-sources.md` 10절). 미세먼지 값만 다른 경로와 아직 견주지 못했다(중계 서버 429).
- ~~(2026-10-28, D-035) `explore-weather`·`explore-price`가 공개 anon 키(JWT)로도 불렸다(14:56 실제로 200).~~ v2.14.1에서 고침: 두 함수가 `_shared/edge.ts` `isSignedIn`(getClaims로 role authenticated·sub 확인)으로 로그인 사용자만 받는다(`docs/HANDOFF.md` 5절 32).
- (2026-10-24, D-026 운영 반영) `grocery.clear_item_auto`(마이그레이션 `20261103010000_grocery_clear_item_auto.sql`)가 공유 DB에 없다. Supabase MCP의 `apply_migration`·`execute_sql`이 `delete`가 든 문장마다
  (지우는 줄이 0개인 `delete … where false`도) 사용자 확인 단계에서 `Invalid or expired requestState`로 실패해(2026-10-23~24, 네 번, 승인 창은 뜨지 않음) `delete`가 없는 `20261103000000_grocery_product_facts.sql`만 적용했다.
  - 그동안 `food-info`는 `PGRST202`(함수 없음)를 받으면 지우기를 건너뛴다. 새 맞춤이 덮어쓸 것을 찾지 못한 옛 자동 줄(`v` 없음)은 그대로 남고, 그 품목은 성분 탭을 열 때마다 `product_auto`를 다시 부른다.
  - 넣는 방법: MCP 확인 단계가 고쳐지면 `apply_migration`으로 그 파일을 적용한다. 또는 사용자가 Supabase SQL 편집기에서 그 파일 내용을 실행한다(적용 기록에 남지 않으니 `pg_proc`로 대조한다). 앱·함수 코드는 바꿀 것이 없다.

- (2026-10-22, D-024 첫 실제 사용) 홈플러스 상품 페이지를 읽지 못했다. 11:29 KST "이금기 프리미엄 굴소스 510g" 찾기에서 웹 검색이 준 홈플러스 주소 2개(`068886569:HYPER`, `10000305103963:DS`)가 둘 다 `shop_checks.error = parse_failed`였다.
  서버(Supabase Edge)에서 받은 HTML에 `_shared/shops.ts` `parseShopProduct`가 찾는 값이 없었다는 뜻이다. 원인은 확인 필요(추측입니다: 판매 끝난 상품이거나, `DS`(입점 판매) 상품은 페이지 모양이 다르다).
  쿠팡은 결과 주소 30개 중 읽을 상품 주소(`itemId`가 있는 쿠팡 주소)가 없었다. 로그에 주소를 남기지 않아 어떤 주소였는지는 모른다. 다음에 고칠 때 결과 주소의 출처별 개수를 로그에 더한다.
- (2026-10-22, D-024 몰 주소 자동 찾기) 페이지를 하나도 못 읽어도 "찾음"으로 끝난다. `shop-find/handle.ts`는 검색 결과 주소가 하나도 몰 주소로 정리되지 않을 때(예: `homeplus.co.kr` 필터가 하위 도메인을 빼는 경우)나, 읽은 페이지가 모두 실패할 때(`http_403`·`http_503`·`parse_failed`, 예: Supabase 서버에서 몰이 막는 경우)도 `shop_finds`에 `done`과 빈 후보를 남긴다. `done`은 다시 찾지 않으므로 그 상품은 "찾지 못함"으로 굳는다.
  - 첫 실제 사용 뒤에는 `shop_finds` 행만 보지 말고 로그 `shop_find_search`의 결과 주소와 `shop_checks`의 실패 이유를 함께 본다.
  - 그 상품을 다시 찾게 하려면 `shop_finds`의 그 행을 지운다(운영 데이터 수정이라 사용자 확인 뒤).
  - 고칠 방향: 읽기를 하나 이상 시도했는데 모두 실패했으면 `failed`(예: `pages_unreadable`)로 남겨 한 시간 뒤 다시 하게 한다. 사용자가 고르면 한다.

- (2026-10-22, D-023 점검에서 미룬 것) 아래는 확인했지만 이번 브랜치에서 고치지 않았다. 조건과 고칠 방향을 함께 적는다.
  - RLS 정책이 행마다 `private.is_household_member(household_id)`(SECURITY DEFINER)를 부른다. 행의 칸을 넘기므로 한 번만 계산되지 않는다. 지금은 내역 70행이라 체감이 없다. 행이 수천을 넘어 목록·통계가 느려지면 `private.my_household_id()`(stable)로 `household_id = (select …)` 모양으로 바꾼다(public·grocery 정책 전부라 따로 계획).
  - 품목 상세를 열면 탭과 상관없이 16~25건을 읽는다(`ItemDetail.tsx`). product_id를 `supabaseStore.ts` 6곳에서 다시 읽고, 영양·원재료는 가구 전체 행을 받아 하나를 고른다. 상세가 느리다고 느껴지면 탭을 열 때만 읽게 나눈다.
  - Supabase 클라이언트에 DB 타입(Database)이 없어 `as unknown as`가 5곳 있다. MCP `generate_typescript_types`로 만들어 `createClient<Database>`로 바꾸면 칸 이름이 어긋날 때 컴파일러가 잡는다.
  - `public.fuel_fills`는 표 전체 update 권한이고 insert 정책에 `created_by = auth.uid()`가 없다(transactions와 다름). 가구 안 두 사람만 쓰므로 위험은 낮다. 다음 public 마이그레이션 때 칸 권한·정책을 transactions와 맞춘다.
  - `grocery.set_item_nutrition`·`set_item_ingredients`의 주석은 "RLS로 확인"이지만 서비스 롤로 불려 RLS가 걸리지 않는다. 실제 확인은 `food-info/handle.ts`의 `allowedItem` 하나다. 지금 다른 가구로 가는 길은 없다. 함수 안에서도 `p_user`의 가구 소속을 확인하게 바꾼다.
  - 공개 저장소는 60일 동안 활동이 없으면 GitHub이 예약 워크플로(식약처·시세·참가격·가격 다시 확인)를 끈다(GitHub 문서 기준, 이 저장소에서 겪지는 않음). 동기화가 멈추면 목록의 "확인 상태" 줄이 48시간 뒤 알린다. 그때 Actions에서 다시 켠다.
  - 구글 시트 내보내기(`export-csv`)는 이번에 1,000행 넘게 나눠 받게 고쳤지만, `export_rows_v2`의 정렬이 `occurred_on, created_at`뿐이라 같은 시각에 저장된 내역(상품별로 나눈 영수증)이 1,000행 경계에 걸리면 한 줄이 두 번 나오거나 빠질 수 있다. 지금 내역은 70행이라 해당 없다. 1,000행에 가까워지면 public 마이그레이션으로 정렬에 `t.id`를 더한다.
  - `grocery.price_quotes`에 기본키가 없다(성능 점검 INFO). 표가 커지면 식별 칸을 더한다. 외래키 색인 없음 INFO 22건은 상품을 지울 때만 영향이 있다.
  - 예전 형식 키(`SUPABASE_SERVICE_ROLE_KEY`·`SUPABASE_ANON_KEY`)만 읽는 함수: `_shared/edge.ts`는 이번에 새 형식(`SUPABASE_SECRET_KEYS`·`SUPABASE_PUBLISHABLE_KEYS`)을 먼저 읽게 고쳤고(다음 배포부터), 수집 함수 4개(`food-alerts-sync`·`market-sync`·`tprice-sync`·`price-recheck`의 index.ts)는 그대로다. 대시보드에서 예전 키를 끄면 이 넷이 깨질 수 있다(추측입니다). 끄기 전에 같은 방식으로 바꾼다.
  - 화면: 44px보다 작은 누르는 곳(오늘 버튼 32px, 칩 34px, 구분 버튼 36px, 사진 빼기 28px), 입력칸 테두리 대비 1.22:1, 달력 칸의 "123만"(10.5px 한글)은 그대로다. 글꼴 624KB를 미리 불러오지 않는다(서비스 워커가 캐시해 첫 방문에만 영향).

- (2026-10-21) 긴 종이 영수증(30줄 넘음)은 Haiku가 상품 이름을 많이 틀린다(뉴코아 영수증 32줄 중 10줄쯤: 복음자리→볼음자리, 동원→통원, 켈로그→첼로그, 자연별곡→지연빌곡 등). 합계가 안 맞을 때만 Sonnet으로 다시 읽고, 이제 둘 다 안 맞아도 Sonnet 결과를 쓴다(D-021). 그래도 틀리면 줄 수가 많은 영수증은 처음부터 Sonnet으로 읽을지 정한다(비용은 사진당 몇 배). 이름이 틀리면 "이번 장보기 살펴보기"가 같은 상품을 못 찾는다.
- (2026-10-21) 같은 종류의 장보기가 다른 분류·모양으로 들어간다: 10월 14일 영수증은 상품마다 내역(분류 식비), 10월 21일은 한 내역(분류 장보기). 가게 이름은 나눈 내역에 남지 않는다. 살펴보기는 created_at 묶음으로 둘 다 "한 번의 장보기"로 보지만, 통계의 분류별 지출은 식비·장보기로 갈린다. 영수증을 나눌 때 가게 이름을 메모나 플랫폼 칸에 남길지, 분류 제안을 '장보기'로 통일할지 정한다.
- (2026-10-21) `RESTOCK_DAYS`(src/lib/shopCompare.ts)의 종류별 날수는 추측값이다. "최근에 또 산 것"이 엉뚱하게 뜨거나 안 뜨면 그 품목의 줄을 고친다.
- (2026-10-21) 주유 기록은 저장 뒤 고칠 수 없다(내역을 지우고 다시 찍는다). 오독(352L 같은 값)이 자주 보이면 수정 시트에 세 칸을 두고 `fuel_fills`를 update한다.

- 영양성분 자동 맞춤(2026-10-20 12:03·12:39): "우유"에 "도넛_제주말차 우유 도넛", v5 뒤에도 "된장"에 "취나물_된장"이 자동으로 맞춰졌다. D-018 보충 2·3으로 고쳤다(품목대표 따로, 상품명 우선, 음식 제외, 300건). 우유는 사용자가 "우유"(R113)를 직접 골라 해결. 확인 필요(v6 배포 뒤): 된장 성분 탭이 "국산콩백일된장"으로 맞춰지는지, `numOfRows=300`이 먹는지. 된장에 저장된 취나물_된장 줄(`grocery.item_nutrition`, 된장|)은 지워야 다시 자동 맞춤된다(12:14 삭제 호출은 취소됨, 사용자 허용 필요).
- 배포된 Edge Function 중 두 저장소 어디에도 소스가 없는 `danawa-probe`가 있다(verify_jwt false, 2026-10-19 생성, Supabase `list_edge_functions`로 2026-10-19 확인). 다나와 접근 확인용 임시 함수로 보인다(추측입니다). 지울지는 사용자가 정한다.
- 첫 수집 때 축산물 서울 지역 행 1,713개가 함께 저장됐다(그 뒤 함수 v2는 전국 행만 저장). 화면은 축산물 범위·띠를 쓰지 않아 영향이 없다. 지워도 된다.
- 시세 API 확인용 일회용 함수 `market-probe`를 2026-10-19 배포했다가, 확인 뒤 410만 돌려주는 내용(v4)으로 바꿨다. Supabase MCP에는 함수를 지우는 도구가 없어 남아 있다. 대시보드(Edge Functions → market-probe → Delete)에서 지우면 된다. 소스는 저장소에 넣지 않았다.

- 담기 자동 나누기는 분류 사전에 있는 단어에 기댄다(2026-10-17). 사전에 없는 단어가 이어지면 한 품목으로 남는다(예: "닭 가슴살 계란" → 한 품목, "우유 요거트" → 한 품목). 미리보기에서 보이므로 쉼표로 나누면 된다. 실제로 자주 틀리는 단어가 보이면 사전(`src/lib/categories.ts`, `src/lib/parse.ts`의 MODIFIERS·FORM_SUFFIXES·COMPOUNDS)에 더한다.
- 기본 수량(`src/lib/staples.ts`)은 두 사람·일주일 저녁 4~5번 기준으로 정한 제안값이다. 실제 장보기와 다르면 표를 고친다.

- (해결, 2026-10-19 통합) 네이버 쇼핑 검색 API 종료(2026-07-31)로 CLAUDE.md의 "네이버 검색 API는 하루 25,000회" 규칙이 맞지 않았다. 통합 때 저장소 맨 위 CLAUDE.md에서 "다나와 검색은 10초에 한 번, 같은 상품·같은 날은 캐시"로 고쳤다.
- (해결, 2026-10-19 통합) 비밀번호 재설정 메일 링크: 장보기가 가계부 안으로 들어와 로그인·재설정을 가계부가 한다. 공유 프로젝트의 Site URL이 가계부 주소라 그대로 맞는다.
- Realtime DELETE 이벤트가 `grocery.items`(RLS)에서 실제로 오는지 확인 필요. 목록 화면은 화면 복귀 때도 다시 읽으므로 늦게라도 맞춰진다.
- 가격이 붙는 계획 ④에서 0원·음수 가격은 출처 값이 아니므로 버린다(목록 계산은 이미 0 이하를 없는 값으로 취급).
- 빼기 되돌리기: 두 번째 품목을 빼면 첫 번째 품목의 되돌리기 알림이 사라진다(첫 번째는 그대로 빠짐).
- 식약처 예약 실행: 저장소에 60일 동안 활동이 없으면 GitHub가 예약 워크플로를 멈춘다. 멈추면 Actions에서 다시 켠다. 목록 화면은 마지막 성공이 48시간을 넘으면 확인 상태 줄로 알린다.
- 식약처 첫 동기화 소요 시간이 Edge Function 시간 한도 안인지 확인 필요(I2715 5,013건 = 6번 호출, 한 번 20초 제한). 첫 실제 동기화 때 본다.
- 계획 ④-1 가격 확인(2026-10-19, 장보기 main 2578f58에 들어 있음. `feat/foundation-list`(843b119)는 main보다 뒤다): 다나와 후보 찾기·목록에서 고르기·가구 기억·다나와 가격(수량별 최저가, 쇼핑몰별 최저가)·평점·품목 상세(가격·안전·평가 탭, 바로가기). 공유 DB에 `grocery_products`, `grocery_prices` 적용(보안 점검 새 항목은 의도한 `fetch_gate` INFO 하나). Edge Function `product-search`·`product-check` 배포(로그인 필수, 로그인 없이 부르면 401 확인). 실제 흐름 확인(사용자 로그인, 개발 서버): 담으면 다나와 후보를 10초 간격으로 차례로 찾고(8개 중 7개 완료, 1개는 차례가 1분을 넘어 busy), 상품을 고르면 가격 확인이 이어져 목록에 "10,380원, 최저가, 다나와, 오늘 14:22"가 뜨고 품목 상세의 값이 다나와 페이지와 같았다. 다나와에 실제로 이상한 값(미니당근 300g 133,830원)도 있어 원본과 대조해 확인했다. 시험 품목은 지웠고 가구 기억 1건(비비고 왕교자 1.05kg → CJ 1.05kg 1개)이 남았다.
- 신선 품목은 다나와 대신 농수산물 시세로(2026-10-19 사용자 결정): 정육·수산·채소·과일은 다나와 검색을 하지 않고 "농수산물 시세로 확인(준비 중)"을 쓴다. 시세는 계획 ③. 분류 사전에 잎채소·나물(고수, 쑥갓 등)을 더했다. 이미 '기타'로 담긴 '고수'는 다시 담아야 채소로 바뀐다.
- 목록 경고 조정(2026-10-19, 사용자 결정): 검사부적합(I2620) 중 농가 단위 농산물(생산자 이름 일부 가림 `*`, 생산자 미상·불가·불명)은 목록 대조에서 뺀다. 공유 DB에 `grocery_alerts_skip_farm_lots`, `grocery_alerts_unknown_producer` 적용(보안 점검 변화 없음). 실제 목록 9개 중 경고는 당근(회수 '당근무침')·만두(회수 '냉동만두피') 2개. 단어가 다른 제품명 안에 들어 있어도 맞추므로(당근→당근무침) 이런 경고는 남는다. 농가 단위 기록은 품목 상세에서 보여 줄 예정.
- I2715 해외직구 차단 기록은 차단 종료일 전까지 계속 대조해서 "비슷한 기록"이 많이 뜰 수 있다(알림 피로). 실제 수집분 5,013건 중 5,004건이 아직 차단 중(종료일 대부분 먼 미래)이라 대상이 거의 전부다. 실제 목록에서 얼마나 뜨는지 확인한다.
- (해결, 2026-10-19 P8) 확인 상태는 `grocery.last_synced()`(서비스별 max(ran_at))로 읽는다. 전에는 최근 30건만 봐서 오래 실패한 서비스가 범위에서 빠질 수 있었다(마이그레이션 20261027000000 적용 뒤부터).
- 식약처 "기록 있음"(바코드 일치)은 상품·바코드가 붙는 계획 ⑥에서 한다. 지금은 모두 "비슷한 기록"(제품명·업체명 단어 일치)이다.
- (P3, 2026-10-19) 참가격 조사는 격주라 조사가 없는 금요일은 행이 안 생겨 `tprice-sync`가 매일 다시 묻는다(최근 금요일 5개 × 성남 판매점 14곳 = 최대 70회/일, 개발계정 한도 2,000). 쓸데없는 호출이 많으면 "확인한 (판매점, 조사일)" 기록을 두는 것으로 줄인다.
- (P3, 2026-10-19) `shop_links`는 (가구, 상품, 출처)마다 주소 하나다. 같은 몰의 다른 상품(예: 컬리 1kg과 2kg)을 둘 다 넣고 싶으면 열쇠를 넓혀야 한다.
- (P3, 2026-10-20 첫 수집) 참가격 성남 판매점 14곳 중 롯데슈퍼 5곳(분당·분당구미·분당이매·야탑·판교)은 09-25·10-09 조사일 모두 값이 없다(출처에 없음, 분당서현점만 있음). 화면에는 "확인 못 함"으로 나온다. 몇 주 더 보고 계속 없으면 매장 고르기 기본값에서 뺄지 정한다.
- (해결, 2026-10-20) 워크플로 `tprice-sync`·`price-recheck`는 main 병합 뒤 Actions 수동 실행으로 둘 다 200(skipped) 확인. 내일 07:20·07:30부터 예약 실행.
- (2026-10-20) I2715 해외직구 알림 피로: 안 산 품목 12개 중 0건(회수 1·검사부적합 2). 뜨기 시작하면 어떤 기록이 붙는지 보고 기준을 정한다(D-015 보충).
- (리뷰에서 미룬 것, 2026-10-19 밤 → 2026-10-20 ①②③④⑥⑦⑧ 고침, ⑤는 목록 줄 공간 때문에 "캡처"로 두고 상세에서 이름을 보임) ① `price-recheck`는 한 실행에 상품 9개쯤(10초 간격·100초)이라 안 산 상품이 18개를 넘으면 뒤쪽이 매일 미뤄진다 → 마지막 확인이 오래된 순으로 정렬.
  ② `food-info/index.ts`의 `user.auth.getUser()`에 jwt를 안 넘겨 운영에서 `chosen_by`가 null일 수 있다(getUser(jwt)로). ③ `barcode.ts`가 UPC-E 8자리를 EAN-8 검사 숫자로 검사해 실제 UPC-E를 거부할 수 있다(국내는 880 EAN-13 위주).
  ④ 상세의 "다나와 가격을 지금 불러오지 못했어요" 뒤 시각이 캡처 줄 시각일 수 있다. ⑤ 목록 줄은 "캡처", 상세는 "캡처(이름)". ⑥ `tprice-sync`에서 성남 판매점이 0개면 `.in('entp_id', [])`로 500이 날 수 있다.
  ⑦ "우리가 산 값"의 산 사람을 모르면 "누군가". ⑧ 겹쳐 연 시트가 닫힌 뒤 포커스가 트리거 버튼으로 돌아오지 않는다.
- (P3, 2026-10-19) 품목 상세의 가격 줄 출처 글자(`.price-src`)는 12px다(장보기 DESIGN의 "12px 이하 한글 글자는 쓰지 않는다"와 어긋남, P3 이전부터). 새로 더한 줄은 13px(`.src-line`)로 두었다. 기존 줄도 13px로 맞출지 정한다.
