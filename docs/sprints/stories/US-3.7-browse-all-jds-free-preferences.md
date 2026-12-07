---
id: US-3.7
title: "Xem mọi JD của đợt và chọn nguyện vọng tự do"
epic: EPIC-3
status: review
priority: P0
points: 13
sprint: sprint-2026-W50
version_shipped: 0.43.0
prd_ref: [FR-15, FR-16, FR-14]
arch_ref: [AD-2, AD-4, AD-5]
depends_on: [US-3.3, US-3.4, US-3.2, US-1.5]
assignee: PDTnhah
commit: 4828e66
created: 2026-12-07
updated: 2026-12-07
---

## Goal

SV thấy mọi JD đang tuyển của đợt, nhóm theo doanh nghiệp, và mở được nội dung JD cùng file gốc (PDF/DOCX). SV chọn NV ở mọi JD, kể cả JD không đủ điều kiện cứng hoặc dưới θ_cv; hệ thống chỉ gợi ý và cảnh báo. Cặp được chọn mà chưa có S_cv được chấm bổ sung, để S_final và phân bổ vẫn chạy.

## Background

US-3.3 chỉ cho chọn trong shortlist (BR-04, CONTEXT D47 Q1). JD dưới ngưỡng và JD bị lọc top-M bị ẩn. SV không có quyền tải file JD (`JdService.fileOf` dùng `assertRecordAccess`). Lúc mới mở pha, mọi JD gợi ý đều ở mức cạnh tranh LOW, nên tab Gợi ý chỉ còn nhóm "Phù hợp – ít cạnh tranh".

Người dùng chốt ngày 2026-12-07 ([CONTEXT D73](../../CONTEXT.md)): chọn ở mọi JD, kể cả không đủ điều kiện cứng; BR-07 chỉ còn S_test ≥ θ_test; chi tiết JD gồm thông tin, mô tả, file gốc, cùng giải thích điểm ở tab riêng.

**Lessons applied**: §6 (migration bằng `db:generate`), §15, §21 (dừng compose trước `pnpm test`; chạy riêng file integration), §22 (file integration dùng chung DB, tác vụ quét chạy mọi đợt), §34 (chấm bổ sung nằm trong tác vụ quét, không chỉ trong listener chuyển pha), §33 (kết quả AI về trước khi API ghi `job_id`), §42 (tra JD theo phiên bản hiện hành), §46 (link giữ `?campaign=`), §47 (file CRLF), §48 (nới bất biến của `match_results`: rà mọi chỗ đọc `eligible`).

## Acceptance criteria

- [x] **AC-1** — **Given** SV có CV `active` đã xác nhận ở đợt X đang ở `PREFERENCE_SELECTION` trở đi, **When** gọi `GET /api/me/shortlist`, **Then** `jds[]` có mọi JD hiện hành (APPROVED/RECRUITING) của X. Mỗi JD có `fit` ∈ `SUGGESTED` | `BELOW_THRESHOLD` | `INELIGIBLE` | `NOT_SCORED` | `PENDING`, cùng `sCv`, `ineligibleReasons`, `match` (giải thích khi đã chấm), `competition`, `preferenceRank`. Thứ tự: `SUGGESTED` theo S_cv giảm dần trước, các JD còn lại theo tên doanh nghiệp rồi tên JD. Phân loại do một hàm thuần làm, dùng chung với Q6 và nhắc hạn.
- [x] **AC-2** — `GET /api/me/jds/:id` trả tiêu đề, doanh nghiệp, chỉ tiêu, địa điểm, hình thức, thời gian thực tập, phụ cấp, mô tả và `file: { name } | null` của một JD thuộc AC-1; không trả yêu cầu chuẩn hóa hay cờ chữ ẩn. `GET /api/files/student-jd:{id}/url` trả URL tạm của file gốc. JD không thuộc đợt của SV (đợt khác, chưa duyệt, đã đóng) hoặc người gọi không phải STUDENT: `404` (Nguyên tắc 7).
- [x] **AC-3** — `PUT /api/me/preferences` nhận mọi JD của AC-1, kể cả `INELIGIBLE`, `BELOW_THRESHOLD`, `NOT_SCORED`. JD ngoài danh sách đó: `422 PREFERENCE_JD_NOT_OPEN`, thông điệp tiếng Việt. Khi `require_full_preferences` bật, số NV bắt buộc là min(N_NV, số JD của AC-1). Q6 vẫn gán JD đầu shortlist.
- [x] **AC-4** — Code tính verdict, gaps, `skill_fit` cho mọi cặp, kể cả cặp trượt điều kiện cứng; `eligible` và `ineligible_reasons` giữ nghĩa cũ. CHECK của `match_results` cho phép dòng không đủ điều kiện có `criteria`, kết quả LLM và S_cv (migration).
- [x] **AC-5** — **Given** NV có cặp chưa có S_cv ở prompt ghim của đợt (ngoài top-M hoặc trượt điều kiện cứng), **When** tác vụ quét `preference-scoring` chạy (10 phút, đợt ở `PREFERENCE_SELECTION` hoặc `TESTING`, không có lượt `RUNNING`), **Then** một lượt matching phạm vi `REQUESTED` gửi đúng các cặp đó cho Matching Agent. Kết quả về thì cặp có S_cv. `GradingService` công bố S_final ở lần quét sau (`NO_SCV` hiện có). Chạy lại không gửi trùng cặp đã chấm hay đang chờ.
- [x] **AC-6** — BR-07: Allocation Engine chỉ loại cặp chưa làm test hoặc S_test < θ_test. Ba tính chất (ổn định, không vượt sức chứa, tất định) và ví dụ PRD vẫn xanh.
- [x] **AC-7** — Web, màn Nguyện vọng: tab "JD của đợt (n)" có ô tìm theo tên JD/doanh nghiệp, bộ lọc Tất cả / Gợi ý cho bạn / Ít cạnh tranh, danh sách nhóm theo doanh nghiệp. Thẻ JD hiện theo `fit` (nhãn "Gợi ý" và S_cv; S_cv "dưới ngưỡng gợi ý"; lý do không đủ điều kiện; "Chưa có điểm phù hợp"). "Chọn" có ở mọi JD khi còn hạn. Chọn JD không phải `SUGGESTED` thì `AlertDialog` nêu cảnh báo tương ứng. Không còn chia nhóm "Phù hợp – ít cạnh tranh / JD gợi ý khác"; "ít cạnh tranh" là nhãn và bộ lọc.
- [x] **AC-8** — Web: "Xem chi tiết" mở `Sheet` hai tab: **Thông tin JD** (các trường của AC-2, mô tả giữ xuống dòng, nút "Xem file JD gốc" mở URL tạm ở tab mới, ẩn khi JD không có file) và **Độ phù hợp** (các section giải thích hiện có; chưa chấm thì nói rõ). Danh sách NV đánh dấu NV ngoài gợi ý. Dùng tốt ở 360 px. Story ghi `Design applied:`.

## Tasks

- [x] **TASK-3.7.1** — `packages/shared`: `StudentJdItem` (`fit`, `sCv`, `ineligibleReasons`, `match: NominationMatch | null`, `competition`, `lowCompetitionSuggestion`, `preferenceRank`), `ShortlistResponse.jds` thay `items` / `ineligible`; `StudentJdDetail`; mã `PREFERENCE_JD_NOT_OPEN` thay `PREFERENCE_NOT_IN_SHORTLIST`; bỏ `HARD_FILTER`, `BELOW_THETA_CV` khỏi `ALLOCATION_EXCLUSION_REASONS` (AC: 1, 2, 3, 6)
- [x] **TASK-3.7.2** — `matching/domain/shortlist-view.ts`: bucket giữ JD (`belowThreshold`, `notScored`, `pending` thành mảng); hàm thứ tự `jds[]`; `shortlistSummary` không đổi. `preference-list.ts`: `choosableJdIds`. Unit test (AC: 1, 3)
- [x] **TASK-3.7.3** — `company`: `listShortlistCards` thêm `quota`, `internshipPeriod`, `allowance`, `hasFile`, tên doanh nghiệp; `JdService.getPublished(id)`, `fileOfPublished(id)` chỉ cho JD APPROVED/RECRUITING (AC: 1, 2)
- [x] **TASK-3.7.4** — `matching`: `ShortlistService.forStudent` trả `jds[]`; `CompetitionService.counts` cho mọi JD; controller `GET /api/me/jds/:id`; resolver `student-jd` vào `FileAccessRegistry` (mẫu `nomination` của `review`); `PreferencesService.replace` dùng `choosableJdIds` (AC: 1, 2, 3)
- [x] **TASK-3.7.5** — `judgePair` luôn tính `criteria`, `skillFitX100`; `upsertCodePart` lưu cả khi không đủ điều kiện; sửa CHECK `match_results_eligible_check`, `_llm_sent_check`, `_needs_review_check`; `db:generate` (AC: 4)
- [x] **TASK-3.7.6** — `planCvPairs` nhận `requested`; `RunMatchingService.start(…, { scope: 'ALL' | 'REQUESTED' })`, `REQUESTED` cho `PREFERENCE_SELECTION`, `TESTING`; repository đọc cặp NV thiếu S_cv; `latestScv`, `match-results.handler.ts`, `recompute-scv.ts`, `listShortlistKeys`, `currentOfCvs` bỏ giả định "có S_cv ⇒ eligible" (AC: 4, 5)
- [x] **TASK-3.7.7** — Tác vụ quét `preference-scoring` (mẫu `preference-auto-assign.scheduler.ts`, khóa advisory mới trong `ADVISORY_LOCK_KEYS`) (AC: 5)
- [x] **TASK-3.7.8** — `allocation/domain/eligibility.ts` theo BR-07 mới; sửa unit, property test và chỗ dựng `hardFilter`; rà `simulation/allocsim`, `ai-service/evals/domain_bridge.py`, nhãn lý do loại ở web và báo cáo (AC: 6)
- [x] **TASK-3.7.9** — Integration test, thêm vào file sẵn có: lưu NV ngoài shortlist (thành công) và JD đợt khác (`422`); `/api/me/jds/:id` và `student-jd:{id}` của SV đợt khác (`404`); dòng không đủ điều kiện có S_cv ghi được; lượt `REQUESTED` gửi đúng cặp (AC: 2, 3, 4, 5)
- [x] **TASK-3.7.10** — Web `features/student/preferences/`: `jd-card.tsx` (thay `shortlist-card.tsx`), `jd-detail-sheet.tsx` (tab Thông tin JD + Độ phù hợp, dùng lại section của `jd-explanation-sheet.tsx`), lọc và nhóm trong `preferences-page.tsx`, bỏ `ineligible-list.tsx`, `preference-list.tsx` dùng `fit`; `useStudentJd`; mở file qua hook URL file sẵn có. `pnpm api:sync`. Đọc `DESIGN.md` §5, §6, §12 trước (AC: 7, 8)
- [x] **TASK-3.7.11** — Tài liệu: ARCH (bảng `match_results`, API của SV, tác vụ định kỳ, khóa advisory); EPIC-3 *FR Coverage*; VERSION 0.43.0 + CHANGELOG (phiên 3)
- [ ] **TASK-3.7.12** — Kiểm tay (người dùng, trên compose): xem mọi JD, mở file PDF/DOCX, chọn JD không đủ điều kiện rồi lưu, chờ tác vụ quét (fixture LLM) thấy S_cv; 360 / 768 / 1024 px

## Dev notes

- **Chia phiên 2** theo nhóm: (a) TASK-3.7.1–3.7.4 (xem JD, lưu NV); (b) TASK-3.7.5–3.7.9 (chấm bổ sung, BR-07, integration); (c) TASK-3.7.10 (web).
- **Nguyên tắc 13:** quyền xem JD của SV do `matching` kiểm (biết đợt của CV qua `CvService`), nội dung và file lấy qua hàm export của `company`. `company` không đọc bảng `cvs`.
- **Lượt `REQUESTED`** không ghi lại phần code của cặp khác (không `upsertCodePart` cho cặp ngoài NV), để pha `TESTING` không đổi shortlist đang dùng cho Q6. Một đợt chỉ có một lượt `RUNNING` (index sẵn có); tác vụ quét bỏ qua đợt đang có lượt chạy.
- **Cặp `needs_review`** (LLM từ chối hai lần) vẫn không gửi lại; SV thấy "Chưa có điểm phù hợp", S_final chờ Trung tâm xử lý như hiện nay.
- **Không đổi** hợp đồng `ai.match.run` (payload chỉ ID, Nguyên tắc 15): Matching Agent không biết cặp có đủ điều kiện hay không.
- **FR-38** (CV phù hợp theo JD) vẫn lọc `eligible` và S_cv ≥ θ_cv; dòng không đủ điều kiện nay có S_cv nên câu truy vấn phải lọc `eligible` rõ ràng.

## Verification commands

```bash
pnpm typecheck && pnpm lint && pnpm depcruise
pnpm --filter @srm/api test:unit
pnpm --filter @srm/api exec jest --testPathPatterns 'test/integration/(preferences|shortlist|matching|allocation)' --selectProjects integration
cd simulation && .venv/Scripts/pytest
```

## Changelog entry

### Changed
- Sinh viên xem mọi JD đang tuyển của đợt, nhóm theo doanh nghiệp, mở được nội dung và file JD gốc, và chọn nguyện vọng ở mọi JD; danh sách gợi ý chỉ còn là nhãn. Đề cử chỉ còn xét S_test ≥ θ_test. Cặp được chọn mà chưa có điểm phù hợp được chấm bổ sung (US-3.7, [CONTEXT D73](CONTEXT.md)).

## Implementation notes

**Phiên 1 (2026-12-07): Plan.** Người dùng chọn phạm vi rộng nhất (mọi JD, kể cả không đủ điều kiện cứng) và chi tiết JD gồm thông tin, mô tả, file gốc. Sprint W49 đã qua ngày kết thúc nên mở W50 cho story (như US-1.11 với W47). Chưa tạo nhánh.

**Phiên 2 (2026-12-07): Execute + Self-verify.** Xong TASK-3.7.1–3.7.10 và phần ARCH của TASK-3.7.11; còn VERSION/CHANGELOG (phiên 3) và kiểm tay TASK-3.7.12.

- `ShortlistResponse` giữ route `GET /api/me/shortlist`, đổi thân thành `jds[]` (`StudentJdItem`: `fit`, `match: JdMatch | null`, `ineligibleReasons`); `JdMatch` là phần giải thích chung, `NominationMatchSchema` của HR = `JdMatch.pick(...)`. Thứ tự: `SUGGESTED` theo S_cv, rồi các JD khác theo doanh nghiệp, tên JD.
- Trạng thái `SCORING` chỉ bật khi chính CV còn cặp chờ (`view.pending`) và đợt có lượt chạy (hoặc chưa chấm xong): lượt `REQUESTED` của SV khác không làm màn của mình hiện "đang chấm".
- Migration `0053_chosen_pairs_scored`: ba CHECK mới và `core.v_ai_match_pairs` lọc `criteria is not null` thay `eligible` (viết tay ở cuối file, LESSONS §6). Dòng cũ không đạt (`criteria` null) vẫn hợp lệ.
- `PreferenceReviewService.isScored` (giải thích S_cv trong hồ sơ đề cử của HR) bỏ điều kiện `eligible`; `latestScv` của chấm bài cũng vậy. Q6 vẫn chỉ gán JD gợi ý (`shortlistSummary`). Review: nhắc hạn `preference-selection` nay gửi mọi SV có CV đã xác nhận mà chưa có NV khi đợt còn JD đang tuyển (`ShortlistService.studentsWithOpenJds`), vì SV không có JD gợi ý vẫn tự chọn được và Q6 không gán gì cho họ; sửa US-3.3 AC-18 và ARCH. Còn hở (chưa sửa): cặp NV bị LLM từ chối hai lần (`needs_review`) không có S_cv, chấm bài chờ `NO_SCV` mãi; chưa có màn cho cán bộ xử lý.
- Lý do loại `HARD_FILTER`, `BELOW_THETA_CV` giữ trong enum để snapshot vòng cũ còn đọc được; `exclusionReasons` không còn sinh ra.
- Web: bộ lọc dùng `Select` (đã có trong §6) thay `ToggleGroup` để không thêm primitive. `jd-explanation-sheet.tsx` đổi thành `match-explanation.tsx` (`MatchExplanation` + các section HR dùng lại).
- Integration thêm ca vào `shortlist`, `preferences`, `matching-run`, `ai-service-role`; 8 file liên quan xanh (70 ca), unit 765 ca xanh.

Design applied: §4 (hai cột từ `lg`), §5 (Checklist 360 px: nút `w-full sm:w-auto`, `break-words`/`truncate`), §6 (`sheet` hai tab `line`, `badge` mức phù hợp qua `IconBadge`, `select` bộ lọc có `aria-label`, `input` trong `Field`, nhóm theo doanh nghiệp là tiêu đề ngang hàng thẻ, `ConfirmActionDialog`), §7 (bốn trạng thái của sheet chi tiết và danh sách lọc rỗng), §11 (badge luôn có chữ và icon). DESIGN.md §6 cập nhật cùng commit.

**Phiên 3 (2026-12-07): Review + Doc gate + Commit.** Review sửa nhắc hạn (ghi ở trên), chữ trên thẻ JD đã lưu mà chưa có điểm và cảnh báo thời gian chấm, một lỗi lint trong unit test. VERSION 0.43.0, CHANGELOG. Còn TASK-3.7.12 (kiểm tay sau `db:migrate`).

Lessons: none new — bẫy CRLF khi sửa file bằng script trên Windows đã có ở LESSONS §47.

## Files modified

Phiên 1: story, sprint W50, CONTEXT (D73), PRD (Q1, GĐ3, GĐ4, điều kiện phân bổ, BR-04, BR-07, FR-15, FR-16, thuật ngữ, bảng story), EPIC-3, `docs/sprints/README.md`, AGENTS.md (số story), `CLAUDE.md` (`active_sprint`).

Phiên 2: `packages/shared/schemas` (matching, review, errors, files, allocation); `apps/api` module `matching` (domain, application, infrastructure, api, scheduler mới), `company` (JD đã công bố), `allocation/domain/eligibility.ts`, `common/scheduling`, `db/schema/matching.ts` + `drizzle/0053_*`, test helpers và integration; `apps/web/src/features/student/preferences/` (thẻ, sheet chi tiết, trang), `features/hr/nominations` (import), `shared/api` (lỗi, OpenAPI sinh lại); `ai-service/evals/domain_bridge.py` (docstring); ARCHITECTURE, DESIGN.md.

Phiên 3: nhắc hạn `preference-selection` + test, thẻ JD, nhãn; US-3.3 (AC-18), ARCHITECTURE; VERSION, `package.json`, CHANGELOG, sprint W50, STATUS.

## Cross-references

- [PRD BR-04, BR-07, GĐ4](../../PRD.md) · [EPIC-3](../epics/EPIC-3.md) · [CONTEXT D46, D47, D48, D53, D73](../../CONTEXT.md)
- [US-3.3 Shortlist và chọn nguyện vọng](US-3.3-shortlist-and-preferences.md) · [US-3.4 Mức cạnh tranh](US-3.4-competition-level-and-suggestions.md) · [US-3.2 Matching Agent](US-3.2-batch-matching-agent.md)
- [Sprint W50](../sprint-2026-W50.md)
