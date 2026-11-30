---
id: US-4.6
title: "Phúc khảo và báo lỗi câu hỏi"
epic: EPIC-4
status: review
priority: P1
points: 8
sprint: sprint-2026-W47
version_shipped: 0.38.0
prd_ref: [FR-24]
depends_on: [US-4.4, US-4.5]
assignee:
commit: d3342fb
created: 2026-10-07
updated: 2026-11-30
---

## Goal

Sinh viên không phải chấp nhận một điểm tự luận mà họ cho là sai. Trong 48 giờ sau khi có kết quả, họ phúc khảo được từng câu tự luận, và Cán bộ Trung tâm chấm lại. Sinh viên cũng báo được câu hỏi sai. Khi Trung tâm xác nhận lỗi, câu đó bị loại khỏi ngân hàng và mọi bài có câu đó được chấm lại. NV dưới ngưỡng θ_test chỉ chuyển sang *Không đạt ngưỡng* khi đã hết hạn phúc khảo và không còn phúc khảo hay báo lỗi nào đang mở.

## Background

FR-24: sinh viên xem điểm, phúc khảo phần tự luận trong 48 giờ và báo lỗi câu hỏi; câu sai bị loại và các bài liên quan được chấm lại (UC-15, UC-06). PRD › GĐ6 bước 5: Cán bộ Trung tâm hoặc giảng viên được phân công chấm lại. PRD › *Risks* đặt "sinh viên báo lỗi → loại câu và chấm lại" làm biện pháp cho rủi ro câu hỏi sai đáp án. PRD › *Thông báo*: sinh viên nhận kết quả phúc khảo.

ARCH › *Các bảng chính* có cột `exam_answers.appeal_status`. ARCH › *API architecture* có `POST /api/exam-answers/{id}/appeal`. ARCH › *Màn hình theo cổng* đặt "Kết quả, phúc khảo" ở cổng Sinh viên và "Phúc khảo, chấm tay" ở cổng Trung tâm. Thời hạn 48 giờ là ngân sách của epic (EPIC-4 › *Performance budgets*). Mốc bắt đầu tính là `results_published_at` mà [US-4.4](US-4.4-grading-stest-sfinal.md) ghi khi báo kết quả.

`BELOW_THRESHOLD` là trạng thái cuối, nên [US-4.4](US-4.4-grading-stest-sfinal.md) chỉ chuyển sau hạn phúc khảo; story này thêm: phiên còn phúc khảo hoặc báo lỗi đang mở thì chưa chuyển.

**Story refresh (2026-11-30)**: người dùng chốt bốn điểm theo đề xuất (D69): câu bị loại bỏ khỏi tử và mẫu của phần; phần không còn câu thì giữ phiên, Trung tâm bấm "Tính theo phần còn lại" (phần còn lại chiếm 100%); câu trắc nghiệm báo lỗi trong phòng thi, sau khi thi chỉ theo số câu (không hiện nội dung); phúc khảo được làm giảm điểm. Đọc code: `transitionTo` cần cột `status`, nên phúc khảo là bảng `exam_appeals` (một dòng mỗi câu trả lời) thay cho cột `exam_answers.appeal_status` của ARCH. Mọi câu `RETIRED` (cả US-4.9, US-4.11) đều bị bỏ khỏi điểm, lúc công bố và qua tác vụ chấm lại. Điểm lên 8.

**Lessons applied**: §12 (khóa `exam_answers` bằng câu không join), §22 (test lọc thông báo theo loại và ID), §30 (bảng `core` mới: `core-schema`), §38 (ngưỡng kiểm lại điểm giữ trong giao dịch đã khóa NV), §43 (mọi UPDATE `exam_answers`, `exam_sessions` tăng `row_version`), §44 (chấm lại sau commit: lỗi thành tác vụ quét), §2, §21, §47.

## Acceptance criteria

- [x] **AC-1** — **Given** sinh viên là chủ phiên và `results_published_at` cách hiện tại chưa quá `campaigns.config.appeal_window_hours` (đề xuất, mặc định 48), **When** gọi `POST /api/exam-answers/{id}/appeal` cho một câu tự luận kèm lý do, **Then** `appeal_status` thành `REQUESTED` (enum đề xuất) và có audit **And** câu trắc nghiệm trả `400` **And** quá hạn trả `409` mã `APPEAL_WINDOW_CLOSED` **And** phúc khảo lần hai cùng câu trả `409` **And** sinh viên khác nhận `404`, vai trò khác nhận `403`.
- [x] **AC-2** — **Given** người dùng `CENTER`, **When** xem hàng đợi phúc khảo (`GET /api/campaigns/{id}/appeals`, đề xuất) và gửi kết quả chấm lại (`POST /api/exam-answers/{id}/appeal/resolution`, đề xuất) với điểm từng tiêu chí và ghi chú, **Then** code cộng thành `final_score` mới, `appeal_status` thành đã xử lý, audit lưu điểm cũ và mới trong cùng giao dịch **And** màn hình không hiện danh tính sinh viên (BR-03) **And** lưu với `row_version` cũ trả `409`.
- [x] **AC-3** — **Given** một phúc khảo vừa xử lý xong, **When** giao dịch hoàn tất, **Then** S_test, `skill_scores` và S_final của phiên được tính lại bằng hàm thuần của US-4.4 **And** sinh viên nhận thông báo "Kết quả phúc khảo" kèm điểm cũ và mới.
- [x] **AC-4** — **Given** sinh viên là chủ phiên, **When** báo lỗi một câu thuộc đề của mình (trong lúc làm bài hoặc trong hạn phúc khảo) kèm lý do qua `POST /api/questions/{id}/reports` (đề xuất), **Then** một bản ghi `question_reports` (bảng đề xuất) được tạo ở trạng thái `OPEN` **And** mỗi sinh viên chỉ báo một lần cho mỗi câu **And** câu không thuộc phiên của sinh viên trả `404` **And** response không chứa đáp án hay rubric.
- [x] **AC-5** — **Given** `CENTER` xem một báo lỗi, **When** từ chối kèm ghi chú, **Then** báo lỗi đóng và người báo nhận thông báo **When** chấp nhận, **Then** trong cùng giao dịch câu bị loại qua `retireQuestion()` của [US-4.2](US-4.2-validator-and-question-bank-lock.md) (phiên bản ngân hàng tăng 1, có audit) và mọi báo lỗi mở của câu đó đóng lại.
- [x] **AC-6** — **Given** một câu vừa bị loại, **When** tác vụ chấm lại chạy, **Then** với mọi phiên có câu đó, câu bị bỏ khỏi cả tử số và mẫu số của phần chứa nó (đề xuất), rồi phần A/B, S_test, `skill_scores`, S_final được tính lại **And** chạy lại tác vụ không đổi kết quả (idempotent) **And** mỗi sinh viên bị ảnh hưởng nhận thông báo **And** nếu một phần không còn câu tính điểm nào thì phiên được đánh dấu cho Trung tâm xử lý tay, không tự tính.
- [x] **AC-7** — **Given** hạn phúc khảo của một phiên đã qua (theo `Clock`) nhưng phiên còn phúc khảo hoặc báo lỗi đang mở, **When** tác vụ chuyển `TEST_GRADED` → `BELOW_THRESHOLD` của [US-4.4](US-4.4-grading-stest-sfinal.md) chạy, **Then** NV của phiên đó chưa bị chuyển **And** sau khi mục cuối cùng được xử lý, lần chạy kế tiếp dùng S_test mới (số nguyên ×100) để quyết định.
- [ ] **AC-8** — **Given** sinh viên mở màn kết quả trên điện thoại, **Then** mỗi câu tự luận có nút "Phúc khảo" kèm thời gian còn lại (ẩn khi hết hạn), mỗi câu có nút "Báo lỗi câu hỏi", và trạng thái phúc khảo/báo lỗi hiện rõ; chuỗi tiếng Việt, không cuộn ngang ở 360 px.
- [ ] **AC-9** — **Given** Cán bộ Trung tâm mở màn phúc khảo, **Then** thấy hai hàng đợi (phúc khảo, báo lỗi câu hỏi). Form chấm lại dùng lại form chấm theo tiêu chí của [US-4.5](US-4.5-manual-essay-grading.md). Báo lỗi hiện số sinh viên cùng báo một câu.

## Tasks

- [x] **TASK-4.6.1** — Trạng thái và bảng (AC: 1, 4, 5)
  - [x] Subtask 4.6.1.1 — `packages/shared/states/appeal.ts`, `question-report.ts` + `__tests__/appeal.spec.ts`; schema API ở `schemas/appeal.ts`, phần của SV ở `schemas/exam-result.ts`.
  - [x] Subtask 4.6.1.2 — Migration `0051_appeals_question_reports`: `exam_appeals` (unique `answer_id`), `question_reports` (unique `(student_id, question_id)`), cột `exam_sessions.excluded_question_ids`, `empty_part`, `empty_part_resolved_at`, CHECK `notifications.type`.
- [x] **TASK-4.6.2** — Endpoint cho sinh viên (AC: 1, 4): `api/appeal.controller.ts`; hạn bằng `Clock` (`domain/appeal-window.ts`).
- [x] **TASK-4.6.3** — Xử lý ở cổng Trung tâm (AC: 2, 3, 5)
  - [x] Subtask 4.6.3.1 — `application/appeal.service.ts`: chấm lại theo tiêu chí, audit cũ/mới, `row_version`, tính lại trong cùng giao dịch.
  - [x] Subtask 4.6.3.2 — `application/question-report.service.ts`: từ chối (ghi chú bắt buộc) hoặc chấp nhận, gọi `retireQuestion()`.
- [x] **TASK-4.6.4** — Chấm lại khi loại câu (AC: 3, 6)
  - [x] Subtask 4.6.4.1 — `domain/regrade.ts` (`scoreSession`) + `computeSinglePart` ở `scoring.ts`; unit test `regrade.spec.ts`.
  - [x] Subtask 4.6.4.2 — `application/regrade.service.ts` (`rescoreInTx`, `regradeQuestion`, `scoreRemainingPart`) + `regrade.scheduler.ts` (khóa 4601); `finalizeIfReady` bỏ câu `RETIRED` lúc công bố.
- [x] **TASK-4.6.5** — Chặn chốt ngưỡng khi còn mục đang mở (AC: 7): `AppealHolds` thay `NO_THRESHOLD_HOLDS`; bộ quét ngưỡng khóa phiên rồi NV, đọc lại S_test và điều kiện giữ trong giao dịch.
- [ ] **TASK-4.6.6** — Giao diện (AC: 8, 9)
  - [x] Subtask 4.6.6.1 — Đọc `DESIGN.md` trước khi code (xem *Design applied*).
  - [x] Subtask 4.6.6.2 — `apps/web/src/features/exam/` (màn kết quả có sẵn ở đây, không phải `student/exam-result/`): `result-appeals.tsx`, `reason-dialog.tsx`, nút báo lỗi trong phòng thi.
  - [x] Subtask 4.6.6.3 — `apps/web/src/features/center/appeals/`: hai hàng đợi; `CriteriaGradeForm` tách từ form chấm tay của US-4.5.
  - [ ] Subtask 4.6.6.4 — Người dùng kiểm tay AC-8, AC-9 theo checklist ở *Implementation notes*.
- [x] **TASK-4.6.7** — Test (AC: 1–7): thêm ca vào `manual-grading.int-spec.ts` và `threshold.int-spec.ts` (AGENTS › Kiểm thử: dùng file sẵn có của module).

## Dev notes

### Architecture constraints

- [AD-2](../../ARCHITECTURE.md#architecture-decisions): chấm lại khi phúc khảo là việc của người. Code cộng điểm tiêu chí và tính lại S_test, S_final. Không gọi Grader lại.
- [AD-8](../../ARCHITECTURE.md#architecture-decisions): phúc khảo, báo lỗi và loại câu đều đi qua `transitionTo` + audit + `row_version`.
- AGENTS › Nguyên tắc 8: màn kết quả và báo lỗi không gửi đáp án hay rubric xuống client.
- AGENTS › Nguyên tắc 9: điểm tính lại và so với θ_test bằng số nguyên ×100, dùng hàm của US-4.4.
- AGENTS › Nguyên tắc 13: chuyển trạng thái NV qua service đã export của `matching`.
- **Điểm đã chốt ([CONTEXT D69](../../CONTEXT.md), 2026-11-30):**
  - `TEST_GRADED` → `BELOW_THRESHOLD` giữ như US-4.4 (sau hạn phúc khảo); phiên bị giữ (`THRESHOLD_HOLDS`, cũng chặn phân bổ của US-5.2) khi có phúc khảo `REQUESTED`, báo lỗi `OPEN` cho một câu bất kỳ của đề (của ai cũng vậy), câu `RETIRED` chưa được chấm lại, hoặc phần rỗng chờ Trung tâm.
  - Loại câu: bỏ khỏi tử và mẫu của phần. Phần rỗng (có tỷ trọng): giữ điểm cũ, Trung tâm bấm "Tính theo phần còn lại". Phần tỷ trọng 0 rỗng: tự bỏ.
  - Phúc khảo được làm giảm điểm. Chỉ `CENTER` chấm lại. `appeal_window_hours` đã có từ US-4.4.
  - Câu trắc nghiệm không hiện lại sau khi thi: báo lỗi trong phòng thi, hoặc ở màn kết quả theo số câu.
  - Thông báo phúc khảo, báo lỗi, chấm lại chỉ trong app (như D64–D67).

### Cross-story dependencies

- Dùng [US-4.4](US-4.4-grading-stest-sfinal.md) (`results_published_at`, `appeal_window_hours`, hàm điểm ×100, bộ quét ngưỡng, màn kết quả), [US-4.5](US-4.5-manual-essay-grading.md) (form theo tiêu chí), [US-4.2](US-4.2-validator-and-question-bank-lock.md) (`retireQuestion()`), [US-4.3](US-4.3-exam-room.md) (phòng thi), [US-1.7](US-1.7-notifications-sse-email-reminders.md) (thông báo).
- [US-4.9](US-4.9-question-bank-sample-review.md), [US-4.11](US-4.11-question-bank-browser-and-rejection.md): câu họ loại sau khi đã có bài cũng được tác vụ chấm lại xử lý. [US-5.2](US-5.2-allocation-round-draft-adjust-publish.md): vòng phân bổ chờ các phiên bị giữ (`heldSessionIds`).

### Performance budget

- Hạn phúc khảo 48 giờ từ `results_published_at` (EPIC-4): kiểm ở 47:59 và 48:01 bằng `FakeClock`.

### References

- PRD › GĐ6 bước 5, *Vòng đời trạng thái*, FR-24, *Risks*, *Thông báo*; ARCH › *Các bảng chính*, *API architecture*, *Tác vụ định kỳ*; [CONTEXT D53, D69](../../CONTEXT.md); [EPIC-4](../epics/EPIC-4.md).

## Verification commands

| AC | Command |
|---|---|
| AC-1–AC-6 | `pnpm --filter @srm/api exec jest --testPathPatterns 'test/integration/manual-grading' --selectProjects integration` › `US-4.6 appeals and question reports` (5 ca) |
| AC-6 (domain) | `pnpm --filter @srm/api exec jest --selectProjects unit --testPathPatterns 'domain/__tests__/regrade'` |
| AC-7 | `pnpm --filter @srm/api exec jest --testPathPatterns 'test/integration/threshold' --selectProjects integration` › `GĐ6 open appeal or question report blocks BELOW_THRESHOLD; next run uses regraded S_test` |
| AC-8, AC-9 | Kiểm tay (repo chưa có test FE) |

## Changelog entry

### Added
- Sinh viên phúc khảo từng câu tự luận trong 48 giờ sau khi có kết quả; Cán bộ Trung tâm chấm lại theo tiêu chí, hệ thống tính lại S_test, S_final và báo kết quả phúc khảo.
- Sinh viên báo lỗi câu hỏi; Trung tâm xác nhận thì câu bị loại khỏi ngân hàng (tăng phiên bản) và mọi bài có câu đó được chấm lại.
- NV có phúc khảo hoặc báo lỗi đang mở chưa bị chuyển sang *Không đạt ngưỡng* cho đến khi mục đó được xử lý.

**Commit**: `d3342fb`

## Implementation notes

**Design applied**: DESIGN §6 `sheet` (chấm lại: `side="right"` `md:max-w-2xl`, phần đọc + form trong một vùng cuộn, như chấm tay), §8 *Form chấm theo tiêu chí*, `alert-dialog` (gửi `rowVersion` của lúc mở, 409 thì đóng + toast), `ConfirmActionDialog` ở cổng SV (Sheet dưới `md`), `badge` qua `IconBadge`, `table` (cột thao tác `sr-only`), `tabs` (`?tab=`, `forceMount`), §7 bốn trạng thái, §5 checklist 360 px.

- Phúc khảo là bảng `exam_appeals` thay cột `exam_answers.appeal_status` của ARCH vì `transitionTo` cần cột `status` (D69). Điểm chấm lại ghi vào `exam_answers.final_score`; `manual_grading` của US-4.5 giữ nguyên (CHECK chỉ cho phép với `needs_human`).
- `rescoreInTx` (khóa phiên → NV, như công bố) là đường duy nhất tính lại điểm phiên đã công bố: sau phúc khảo, khi loại câu, khi Trung tâm tính theo phần còn lại. Không đổi gì thì không ghi (chạy lại idempotent). S_final dùng `preferences.s_cv` đã lưu; NV không còn `TEST_GRADED` thì chỉ đổi điểm phiên.
- Báo lỗi `OPEN` giữ mọi phiên có câu đó, không chỉ phiên người báo. SV báo lỗi được từ lúc làm bài tới hết hạn phúc khảo (kể cả lúc đang chấm).
- Thông báo `APPEAL_RESOLVED`, `QUESTION_REPORT_RESOLVED`, `EXAM_REGRADED` chỉ trong app.

**Giới hạn đã biết**: NV đã `BELOW_THRESHOLD` (hay đã phân bổ) khi một câu bị loại muộn (US-4.11 sau hạn) chỉ đổi điểm phiên, không quay lại `TEST_GRADED` (PRD không có cạnh này). Đề mà cả hai phần đều hết câu: điểm giữ nguyên, không giữ NV (`scoreSession` → `NOTHING_LEFT`), màn kết quả vẫn ghi từng câu "Đã loại". Hạn phúc khảo ở phía SV hiện theo `appealOpen` của server; đồng hồ máy chỉ để hiện "còn …". Lý do của SV không có bộ lọc chữ ẩn (chỉ cán bộ đọc, không vào LLM).

**Checklist kiểm tay** (sau `db:migrate` `0051`):

- AC-8 (360 px, giả lập cảm ứng): màn kết quả có dòng hạn phúc khảo "còn …"; mỗi câu tự luận có nút "Phúc khảo (còn …)", gửi lý do → badge "Đang chờ chấm lại"; khối "Báo lỗi câu hỏi" liệt kê mọi câu theo số, câu trắc nghiệm không hiện đề; sau hạn các nút ẩn; không cuộn ngang. Phòng thi: nút "Báo lỗi câu hỏi" dưới câu A/B, không có ở phần C.
- AC-9: menu "Phúc khảo" của CENTER; tab "Phúc khảo (n)" mở sheet chấm lại bằng form tiêu chí, lưu → toast điểm test mới; tab "Báo lỗi câu hỏi (n)" hiện "n sinh viên báo", "Từ chối" cần ghi chú, "Xác nhận lỗi, loại câu" → câu "Ngừng dùng"; khi một phần hết câu, thẻ "Bài cần Trung tâm tính lại" có nút "Tính theo phần còn lại".

Lessons: none new — các bẫy gặp (cột mới trong response của test cũ, thứ tự `auditEntries`) đã có test, không lặp lại ở story khác.

## Files modified

- `packages/shared/states/` (appeal, question-report), `schemas/` (appeal, exam-result, exam-session, errors, notification)
- `apps/api/drizzle/0051_*`, `src/db/` (schema, lifecycles), `src/common/` (lỗi, khóa 4601)
- `apps/api/src/modules/assessment/` (controller, appeal/report/regrade service + scheduler, holds, domain regrade + appeal-window, repository), `matching` (`updateSFinal`), `notification` (3 loại)
- `apps/api/test/` (helper `addStudentForJd`; ca mới ở `manual-grading`, `threshold`; cập nhật `grading`, `exam-result`, `core-schema`)
- `apps/web/src/features/exam/`, `features/center/appeals/`, `features/center/grading/` (form, sheet dùng chung), `app/` (route, menu), `shared/` (thông báo, lỗi, `api:sync`)

## Cross-references

- [PRD FR-24](../../PRD.md#functional-requirements)
- [Epic EPIC-4](../epics/EPIC-4.md)
- [CHANGELOG](../../CHANGELOG.md)
- [CONTEXT D2, D8](../../CONTEXT.md)
- [US-4.4 Chấm bài, S_test và S_final](US-4.4-grading-stest-sfinal.md)
- [US-4.5 Chấm tay câu tự luận](US-4.5-manual-essay-grading.md)
