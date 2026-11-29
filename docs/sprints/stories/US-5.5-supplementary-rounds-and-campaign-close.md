---
id: US-5.5
title: "Vòng bổ sung và đóng đợt"
epic: EPIC-5
status: review
priority: P0
points: 8
sprint: sprint-2026-W47
version_shipped: 0.36.0
prd_ref:
  - FR-32
arch_ref:
  - AD-7
  - AD-8
depends_on:
  - US-5.4
assignee: PDTnhah
commit: ee30be2
created: 2026-10-07
updated: 2026-11-29
---

## Goal

SV chưa có nơi thực tập sau vòng chính được xét lại ở vòng bổ sung với các NV còn ở *Chờ vòng sau*, với sức chứa đúng bằng phần còn trống của từng JD. Vòng bổ sung lặp đến khi hết SV, hết suất hoặc đạt R_max vòng. Cuối cùng Trung tâm đóng đợt: dữ liệu bị khóa, NV còn mở đóng lại, SV còn lại được liệt kê để Trung tâm xử lý thủ công. Story này khép luồng GĐ7–GĐ10 (mốc M5 ở [sprints/README › Lộ trình](../README.md#lộ-trình)).

## Background

Story hiện thực GĐ10 (UC-07), phủ FR-32 trừ phần SV thêm NV mới và làm test ngắn, tách sang [US-5.7](US-5.7-supplementary-preferences-and-tests.md) ([CONTEXT D67](../../CONTEXT.md)). Khi HR của vòng gần nhất đã phản hồi xong (hoặc hết SLA), Trung tâm mở vòng bổ sung nếu còn SV trong hàng chờ và JD còn suất. Thuật toán chạy lại với SV trong hàng chờ, loại các cặp đã kết thúc, với sức chứa `C_j(r) = max(0, ⌈(chỉ tiêu_j − đã nhận_j) × k⌉ − đang trong quy trình_j)`. "Đang trong quy trình" gồm cả đề cử còn chờ HR (`NOMINATED`) ngoài *Mời phỏng vấn* / *Đạt* / *Dự bị* (D67). PRD › *Phạm vi MVP* yêu cầu tối thiểu 1 vòng bổ sung.

Quy tắc liên quan: BR-08, BR-09, BR-12, BR-16 (Q4, `offer_decline_policy` của [CONTEXT D66](../../CONTEXT.md)). Dùng lại `computeCapacity`, `arbAllocationInput` (US-5.1); luồng chạy / dự thảo / điều chỉnh / công bố (US-5.2); hạn HR và yêu cầu bổ sung (US-5.3); số đã nhận, đề cử `DECLINED` (US-5.4); `CANCELLED` là trạng thái cuối ([CONTEXT D56](../../CONTEXT.md)).

**Story refresh (2026-11-29)**: người dùng chốt bốn điểm (D67): tách AC-2, AC-3 cũ (thêm NV, test ngắn) sang US-5.7; `NOMINATED` tính vào "đang trong quy trình"; đóng đợt bị chặn khi còn hồ sơ đang chạy, đóng được từ *Phân bổ & HR duyệt* (cạnh mới `ALLOCATION_REVIEW → CLOSED`); các điểm còn lại theo đề xuất (unique BR-12 ở DB, JD có yêu cầu bổ sung chỉ được đánh dấu, thông báo mở vòng chỉ trong app). Đọc code thấy `allocation` không gọi được `review` (review phụ thuộc allocation): hạn HR và yêu cầu bổ sung đi qua registry do `review` đăng ký (D67). Điểm lên 8.

**Lessons applied**: §22 (test lọc thông báo theo loại và ID), §30 (bảng `core` mới: `core-schema`), §38 (điều kiện mở vòng / đóng đợt đọc dưới khóa dòng đợt), §44 (đẩy SSE sau commit), §48 (cạnh mới của đợt: rà chỗ lọc theo trạng thái), §2, §21, §47.

## Acceptance criteria

- [x] **AC-1** — **Given** vòng gần nhất đã `PUBLISHED`, mọi đề cử `NOMINATED` của vòng đó đã quá hạn HR (hoặc không còn), hàng chờ không rỗng, có JD trong NV của hàng chờ với C_j(r) > 0 và r ≤ R_max, **When** Trung tâm gọi `POST /api/campaigns/{id}/supplementary-rounds`, **Then** đợt chuyển *Vòng bổ sung* qua `transitionTo` + audit (nếu chưa ở đó), vòng r được ghi là đã mở **And** SV trong hàng chờ nhận thông báo `SUPPLEMENTARY_ROUND_OPENED` trong app. Thiếu điều kiện → `409 SUPPLEMENTARY_ROUND_NOT_READY` kèm mã lý do.
- [x] **AC-2** — `GET /api/campaigns/{id}/supplementary-rounds` trả số SV trong hàng chờ (kể cả hạ ưu tiên, bị loại theo Q4), JD có C_j(r) > 0 kèm các thành phần và cờ yêu cầu bổ sung, số vòng còn lại, lý do chưa mở được, điều kiện đóng đợt và danh sách SV chưa được phân bổ.
- [x] **AC-3** — **When** Trung tâm chạy vòng r qua `POST /api/campaigns/{id}/allocation-rounds` sau khi mở, **Then** `round_no = r`; sức chứa = `computeCapacity(chỉ tiêu, ACCEPTED, NOMINATED + INTERVIEW + PASSED + RESERVE, k)` đếm trên các vòng đã công bố; đầu vào chỉ gồm NV *Chờ vòng sau* của SV trong hàng chờ, qua BR-07 như US-5.2; SV có đề cử `DECLINED` mang `demoted` (`DEMOTE`) hoặc bị loại (`EXCLUDE`). `input_snapshot` ghi r, các thành phần C_j(r), cặp đã kết thúc và lý do hạ ưu tiên. Dự thảo, điều chỉnh, công bố dùng luồng US-5.2. Vòng r chưa mở → `409 SUPPLEMENTARY_ROUND_NOT_OPEN`.
- [x] **AC-4** — BR-12 ở DB: `unique(campaign_id, student_id, jd_id)` trên `nominations`. Chèn thẳng một đề cử trùng cặp → unique violation; `add` trong điều chỉnh tay cho cặp đã kết thúc → `409 NOMINATION_PAIR_ENDED`.
- [x] **AC-5** — Đợt đã có R_max vòng: mở vòng bổ sung hoặc chạy vòng mới → `409 R_MAX_REACHED`.
- [x] **AC-6** — Property test nhiều vòng (`arbAllocationInput`, kết quả HR / phỏng vấn / lời mời ngẫu nhiên): sau mọi vòng, mỗi SV tối đa 1 đề cử đang chạy (BR-08); số đề cử mới của JD ở vòng r ≤ C_j(r) (BR-09); không cặp nào được đề cử hai lần (BR-12); số đã nhận ≤ chỉ tiêu.
- [x] **AC-7** — **Given** đợt ở *Phân bổ & HR duyệt* hoặc *Vòng bổ sung*, có vòng đã công bố, không còn vòng dự thảo và không còn đề cử `NOMINATED` / `INTERVIEW` / `PASSED` / `RESERVE`, **When** Trung tâm gọi `POST /api/campaigns/{id}/close` với `rowVersion` của đợt, **Then** đợt chuyển *Đã đóng* qua `transitionTo` + audit; NV *Chờ vòng sau*, *Chờ làm test* chuyển *Đóng*; response liệt kê SV chưa được phân bổ **And** sau đó thao tác ghi của đợt trả `409`. Còn điều kiện chặn → `409 CAMPAIGN_CLOSE_BLOCKED` kèm danh sách.
- [x] **AC-8** — Phân quyền: ba route trên chỉ dành cho `CENTER` (`HR`, `STUDENT` → `403`). Đợt `CANCELLED` → `409`.
- [ ] **AC-9** — Giao diện: màn *Phân bổ* chọn được vòng (mặc định vòng mới nhất), có thẻ *Vòng bổ sung* (hàng chờ, JD còn suất kèm đánh dấu JD có yêu cầu bổ sung, số vòng còn lại, nút mở vòng / chạy vòng) và nút *Đóng đợt* có hộp thoại xác nhận liệt kê SV chưa được phân bổ. Chuỗi tiếng Việt.

## Tasks

- [x] **TASK-5.5.1** — Shared và DB (AC: 1–5, 7)
  - [x] 5.5.1.1 — `campaignMachine`: cạnh `ALLOCATION_REVIEW → CLOSED`. `schemas/allocation.ts`: mã lý do, `SupplementaryOverview`, `CloseCampaignRequest`/`Result`; mã lỗi mới; loại thông báo `SUPPLEMENTARY_ROUND_OPENED`.
  - [x] 5.5.1.2 — Migration `0050`: `nominations_campaign_student_jd_key`; bảng `campaign_supplementary_rounds` (module `campaign`); CHECK `notifications.type`.
- [x] **TASK-5.5.2** — Domain (AC: 3, 6)
  - [x] 5.5.2.1 — `allocation/domain/waiting-queue.ts`: hàng chờ, cờ hạ ưu tiên / loại theo Q4, số đã nhận và đang trong quy trình theo JD; `supplementaryBlockers`.
  - [x] 5.5.2.2 — Snapshot có khối `queue` cho vòng r ≥ 2.
- [x] **TASK-5.5.3** — Mở vòng bổ sung, chạy vòng r (AC: 1–5)
  - [x] 5.5.3.1 — `CampaignService`: mở vòng bổ sung (chuyển pha, ghi vòng đã mở, audit), đóng đợt, phát `campaign.phase_changed` sau commit.
  - [x] 5.5.3.2 — `ReviewGateRegistry` ở `allocation`, `review` đăng ký hạn HR và yêu cầu bổ sung.
  - [x] 5.5.3.3 — `SupplementaryRoundService` (`overview`, `open`); `AllocationRoundService.run` cho r ≥ 2; `adjust` chặn cặp đã kết thúc.
- [x] **TASK-5.5.4** — Đóng đợt (AC: 7): `CampaignCloseService` (`close`, `unplacedStudents` cho US-6.5); `PreferenceAllocationService.closeOpen`.
- [x] **TASK-5.5.5** — Route, phân quyền, thông báo (AC: 1, 2, 7, 8); `api:sync`.
- [ ] **TASK-5.5.6** — Giao diện (AC: 9): đọc `DESIGN.md`; chọn vòng, thẻ vòng bổ sung, hộp thoại đóng đợt; thông báo cho SV.
  - [x] 5.5.6.1 — Code: `features/center/allocation/` (`supplementary-card.tsx`, `parts.tsx`, `allocation-page.tsx`, `api.ts`), thông báo SV, câu lỗi.
  - [ ] 5.5.6.2 — Kiểm tay theo checklist ở *Implementation notes* (người dùng).
- [x] **TASK-5.5.7** — Kiểm thử (AC: 1–8): unit `waiting-queue.spec.ts`; `multi-round.property.spec.ts`; ca integration thêm vào `allocation-round.int-spec.ts`.

## Dev notes

### Architecture constraints

- AD-7: vòng bổ sung dùng đúng engine, `checkStability`, snapshot như vòng chính; không LLM.
- AD-8: chuyển pha đợt và NV qua `transitionTo` của module sở hữu, audit trong cùng giao dịch.
- Nguyên tắc 11: BR-12 có ràng buộc DB. Đúng vì `preferences` đã `unique(student_id, jd_id)` và một cặp kết thúc thì NV của nó cũng kết thúc; chạy lại dự thảo xóa dòng cũ trước.
- Nguyên tắc 13: `allocation` đọc NV qua `matching`, đổi pha đợt qua `campaign`, đọc hạn HR qua registry mà `review` đăng ký (review đã phụ thuộc allocation).
- Q3: k giữ là tham số `campaigns.config.k`. R_max đọc `campaigns.config.r_max`.

### Cross-story dependencies

- Builds on US-5.1…US-5.4, US-1.4, US-1.7, US-1.10.
- Required by [US-5.7](US-5.7-supplementary-preferences-and-tests.md) (cửa sổ thêm NV gắn vào vòng đã mở), [US-6.5](US-6.5-campaign-close-report-export.md) (đợt *Đã đóng*, `unplacedStudents`), [US-6.6](US-6.6-demo-data-e2e-load-test.md).

### Performance budget

- Tối đa R_max vòng mỗi đợt; mỗi lần chạy < 1 phút (NFR-8), cùng phép đo với US-5.2.

### What we explicitly did NOT do

- Không cho SV thêm NV mới, không mở test ngắn cho NV mới: US-5.7.
- Không tự mở vòng bổ sung hay tự đóng đợt; Trung tâm luôn bấm (PRD › Nguyên tắc cốt lõi 1).
- Không ưu tiên JD có yêu cầu bổ sung trong thuật toán; chỉ đánh dấu.
- Không quản lý việc xử lý thủ công SV còn lại; không xuất báo cáo (US-6.5); không xóa CV/PII khi đóng đợt.

### References

- PRD › GĐ10; *Thuật toán phân bổ › Cơ chế hỗ trợ JD ít hồ sơ*; *Vòng đời trạng thái*; BR-08, BR-09, BR-12, BR-16; Q3, Q4; FR-32.
- ARCH › *Các module*; *Quản lý trạng thái*; *Allocation Engine*; *API architecture*.
- [CONTEXT D64, D65, D66, D67](../../CONTEXT.md); [EPIC-5](../epics/EPIC-5.md).

## Verification commands

| AC | Command |
|---|---|
| AC-1–AC-5, AC-7, AC-8 | `pnpm --filter @srm/api exec jest --testPathPatterns 'test/integration/allocation-round' --selectProjects integration` › `GĐ10 …` |
| AC-3, AC-6 | `pnpm --filter @srm/api exec jest --testPathPatterns 'allocation/domain' --selectProjects unit` |
| AC-9 | Kiểm tay theo DESIGN.md và skill shadcn (desktop 1024 px, điện thoại 360 px) |

## Changelog entry

### Added
- Vòng bổ sung: Trung tâm mở vòng khi HR đã phản hồi hoặc hết hạn, SV trong hàng chờ được xét lại với NV còn lại, sức chứa C_j(r), loại cặp đã kết thúc, hạ ưu tiên hoặc loại SV từ chối lời mời (Q4); tối đa R_max vòng.
- Đóng đợt: khóa dữ liệu, đóng NV còn mở, liệt kê SV chưa được phân bổ.
- Ràng buộc DB chống đề cử lại một cặp (BR-12).

### Changed
- Màn *Phân bổ* chọn được vòng, có thẻ vòng bổ sung và nút đóng đợt.

**Commit**: `ee30be2`

## Implementation notes

**Design applied**: §1, §4, §6 (`card` + `CardAction`, `table` bọc cuộn ngang, `badge` `outline` "HR yêu cầu bổ sung hồ sơ", `alert-dialog` mở tới khi request xong, nút bị tắt có danh sách lý do ngay trên nút, hành động không hoàn tác của cả trang trong `Card` riêng cuối trang với nút xác nhận `destructive`), §7 (bốn trạng thái của thẻ), §9, §10.

- `CampaignService.openSupplementaryRound` (chuyển pha lần đầu, ghi `campaign_supplementary_rounds`, audit), `close`, `announcePhaseChange` (sau commit). `CampaignSettings` có thêm `rowVersion`.
- `AllocationRoundService.run`: `roundToRun` chọn vòng (vòng 1; dự thảo chạy lại theo `rowVersion`; vòng sau vòng đã công bố khi đã mở và ≤ R_max). Trang gửi `rowVersion` của một dự thảo đã công bố → `409 ALLOCATION_ROUND_PUBLISHED`, không thành lần chạy vòng kế tiếp. Vòng r ≥ 2 đọc hàng chờ sau khi khóa dòng đợt `FOR UPDATE` (HR, phỏng vấn, lời mời khóa `FOR SHARE`, LESSONS §38). `adjust`/`publish` kiểm pha theo số vòng.
- `input_snapshot.queue` (vòng ≥ 2): `policy`, `demoted`, `excluded`, `endedPairs`; `replayRound` không đổi (cờ `demoted` nằm trong rank key).
- Đóng đợt chặn khi chưa có vòng công bố, còn dự thảo hoặc còn đề cử BR-08 (lời mời chờ trả lời là `PASSED`). NV `WAITING_NEXT_ROUND`, `PENDING_TEST` → `CLOSED` (`PreferenceAllocationService.closeOpen`).
- Đổi hành vi cũ: `POST …/allocation-rounds` với `rowVersion: null` sau khi vòng 1 công bố nay là "chạy vòng 2" (`409 SUPPLEMENTARY_ROUND_NOT_OPEN` khi chưa mở); test US-5.2 sửa theo.
- Rà LESSONS §48 (cạnh mới `ALLOCATION_REVIEW → CLOSED`): các tác vụ quét GĐ8, GĐ9 liệt kê `ALLOCATION_REVIEW`/`SUPPLEMENTARY` nên bỏ qua đợt đóng; sửa yêu cầu JD sau TESTING không làm mất kết quả phù hợp vì `currentOfCvs` lấy phiên bản JD mới nhất đã chấm.
- Self-verify (2026-11-29): typecheck, lint, depcruise, build web, `pnpm test` (shared 417, API 1168) xanh.
- **Kiểm tay AC-9** (người dùng, 1024 px và 768 px): (1) sau khi công bố vòng 1, thẻ *Vòng bổ sung* hiện số SV trong hàng chờ, bảng JD còn suất (cờ "HR yêu cầu bổ sung hồ sơ"), nút "Mở vòng bổ sung 2" bị tắt kèm lý do khi HR chưa phản hồi; (2) mở vòng → hộp thoại, toast, nút đổi thành "Chạy vòng 2"; chạy → màn chuyển sang dự thảo vòng 2, ô chọn vòng có hai vòng; (3) thẻ *Đóng đợt* tắt kèm danh sách hồ sơ đang chạy; khi đủ điều kiện, hộp thoại liệt kê SV chưa được phân bổ, đóng xong thẻ đổi thành "Đợt đã đóng"; (4) SV trong hàng chờ thấy thông báo "Vòng bổ sung đã mở" dẫn tới *Kết quả*.

**Lessons**: none new — bẫy gặp phải (file CRLF trong working tree) đã có ở LESSONS §47; phần còn lại theo *Mẫu có sẵn* và D67.

## Files modified

- `packages/shared` (`states/campaign.ts`, `schemas/supplementary-round.ts` mới, mã lỗi, loại thông báo); migration `0050_supplementary_rounds`; `db/schema`; `common/errors`.
- `apps/api/src/modules/allocation/` (domain `waiting-queue.ts` + 2 spec, application mới: `supplementary-round.service.ts`, `campaign-close.service.ts`, `next-round.ts`, `review-gate.ts`, controller), `campaign/`, `matching/` (`closeOpen`, `listRows`), `review/` (`review-gate.registration.ts`), `notification/`; 2 file integration.
- `apps/web/src/features/center/allocation/` (`supplementary-card.tsx`, `parts.tsx` mới), thông báo, câu lỗi, `openapi.json`, `schema.d.ts`.
- Tài liệu: US-5.7 (mới), CONTEXT D67, PRD, ARCH, EPIC-5, W47, `sprints/README.md`, AGENTS, CHANGELOG, VERSION.

## Cross-references

- [PRD FR-32](../../PRD.md#functional-requirements) · [EPIC-5](../epics/EPIC-5.md) · [CONTEXT D67](../../CONTEXT.md) · [CHANGELOG](../../CHANGELOG.md)
- [US-5.2](US-5.2-allocation-round-draft-adjust-publish.md) · [US-5.4](US-5.4-interviews-reserve-and-offers.md) · [US-5.7](US-5.7-supplementary-preferences-and-tests.md) · [US-6.5](US-6.5-campaign-close-report-export.md)
