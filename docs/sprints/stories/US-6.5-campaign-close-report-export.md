---
id: US-6.5
title: "Xuất báo cáo đóng đợt"
epic: EPIC-6
status: review
priority: P1
points: 3
sprint: sprint-2026-W47
version_shipped: 0.41.0
prd_ref: [FR-34]
depends_on: [US-5.5]
assignee: PDTnhah
commit: 90fca2f
created: 2026-10-07
updated: 2026-12-03
---

## Goal

Khi đợt đã đóng, Cán bộ Trung tâm xuất được báo cáo Excel và PDF (UC-08) gồm kết quả cuối của đợt và các chỉ số đo được từ dữ liệu đợt. Trung tâm có tài liệu nộp nhà trường mà không phải tự tổng hợp; đồ án có số liệu "toàn hệ thống" của một đợt chạy trọn. Báo cáo là bản chốt: dữ liệu đợt đã khóa, xuất lại bao nhiêu lần cũng ra cùng số liệu.

## Background

FR-34 (P1), UC-08, bước 5 của PRD GĐ10. [US-5.5](US-5.5-supplementary-rounds-and-campaign-close.md) đóng đợt và khóa dữ liệu; story này chỉ đọc. Báo cáo lấy các chỉ số đo được từ dữ liệu của chính đợt (PRD › *Chỉ số đánh giá hệ thống*, hàng *Phân bổ* và *Toàn hệ thống*). Chỉ số chất lượng AI thuộc [US-6.3](US-6.3-labeled-dataset-and-ai-evals.md). Chỗ duy nhất dùng LLM là đoạn tổng hợp lý do HR từ chối (ARCH › *Bản đồ sử dụng LLM*, GĐ10, effort `low`). Số đếm theo lý do do code tính (PRD › *Vòng phản hồi*).

**Lessons applied**: §9 (gói chỉ có ESM: chọn `pdfmake` 0.2, CommonJS), §21 (chạy integration theo file), §30 (view mới: thêm vào `ai-service-role.int-spec.ts`), §31 (khóa fixture LLM), §33 (`job_id` tạo trước khi gửi), §34 (job gửi một lần khi đóng đợt: gửi lại khi xuất mà chưa có bản tổng hợp), §36 (listener `async: true`), §44 (bước sau khi lưu file không làm hỏng response), §47 (kiểm CRLF trước khi stage).

**Story refresh (2026-12-02, [CONTEXT D71](../../CONTEXT.md))**: người dùng chốt các điểm mở theo đề xuất. Job tổng hợp lý do từ chối đặt ở module `review` thay vì `reporting` (luật depcruise `reporting-no-ai-no-tables` của D68); `reporting` đọc bản tổng hợp qua `RejectionSummaryService` của `review`. Chỉ đợt `CLOSED` xuất được. `pdfmake` 0.2.23.

## Acceptance criteria

- [x] **AC-1** — **Given** đợt đã đóng, **When** Cán bộ Trung tâm yêu cầu xuất báo cáo định dạng `xlsx` hoặc `pdf`, **Then** file được tạo, lưu vào bucket `reports` với key theo đợt **And** `GET /api/campaigns/{id}/reports` liệt kê các báo cáo đã xuất (định dạng, người xuất, thời điểm) **And** tải file qua URL tạm có hạn 5 phút.
- [x] **AC-2** — File Excel có các sheet: *Tổng quan* (tên đợt, mốc thời gian, tham số `N_NV`, θ_cv, θ_test, α, β, k, R_max, T_test, SLA_HR, T_offer, số vòng phân bổ, `model` và `prompt_version` đã dùng theo snapshot của các vòng — BR-17); *Chỉ số*; *Theo JD* (công ty, vị trí, chỉ tiêu, số NV, số đề cử, số mời phỏng vấn, số đạt, số đã nhận, tỷ lệ lấp đầy); *Theo sinh viên* (MSSV, họ tên, ngành, kết quả cuối "Đã có nơi thực tập" / "Chưa được phân bổ", JD đã nhận và thứ tự NV của JD đó); *Lý do từ chối* (số lượt theo `reason_code`, theo JD, và đoạn tổng hợp).
- [x] **AC-3** — Sheet *Chỉ số* có: tỷ lệ lấp đầy = Σ đã nhận / Σ chỉ tiêu; tỷ lệ SV có đề cử = số SV có ít nhất một đề cử / số SV đã chọn NV; tỷ lệ vào NV1 và top-3 trên số SV đã nhận thực tập; độ lệch chuẩn giữa các JD của (số NV / chỉ tiêu) và của (số đề cử / chỉ tiêu); số cặp bất ổn định của kết quả đã công bố mỗi vòng (sau điều chỉnh tay), tính lại từ `input_snapshot` bằng hàm kiểm tra ổn định của US-5.1; thời gian xử lý đợt và từng giai đoạn theo thời điểm chuyển trạng thái của đợt; chi phí LLM trên mỗi SV **And** định nghĩa từng chỉ số in ngay cạnh số liệu. PRD không nêu mẫu số của các tỷ lệ này; mẫu số ở trên là đề xuất, chốt với người dùng khi bắt đầu story.
- [x] **AC-4** — Số liệu chung với dashboard (tỷ lệ lấp đầy, số theo JD) được tính bằng chính các hàm trong `apps/api/src/modules/reporting/domain/` của US-6.1; với cùng một đợt, số trong file bằng số trên dashboard.
- [x] **AC-5** — File PDF gồm *Tổng quan*, *Chỉ số*, *Theo JD* và *Lý do từ chối* (danh sách từng sinh viên chỉ có trong Excel — đề xuất) **And** chữ tiếng Việt có dấu hiển thị đúng (font nhúng hỗ trợ tiếng Việt), kiểm bằng một chuỗi mẫu có đủ dấu.
- [x] **AC-6** — **Given** đợt chưa đóng, **When** yêu cầu xuất, **Then** nhận `409` và không có file nào được tạo **And** vai trò `HR`, `STUDENT`, `ADMIN` nhận `403`; không có token nhận `401`; đợt không tồn tại nhận `404`.
- [x] **AC-7** — **Given** đợt đã đóng và dữ liệu không đổi, **When** xuất hai lần, **Then** mọi giá trị trong sheet *Chỉ số*, *Theo JD*, *Theo sinh viên* giống nhau; chỉ thời điểm xuất khác.
- [x] **AC-8** — Số lượt từ chối theo `reason_code` do code đếm. Đoạn tổng hợp do LLM viết qua một job bất đồng bộ: payload chỉ chứa `job_id` và `campaign_id`; AI Service đọc lý do và ghi chú qua view đã che PII, không có mã hay tên sinh viên; mọi lượt gọi qua `LLMClient` với effort `low`, structured output theo schema; ghi chú của HR được đặt trong phần dữ liệu của prompt, không phải chỉ dẫn **And** kết quả lưu kèm `model` và `prompt_version`, hai giá trị này in trong báo cáo cạnh đoạn tổng hợp **And** schema đầu ra không có trường số đếm nào.
- [x] **AC-9** — **Given** job tổng hợp chưa xong, lỗi, hoặc LLM trả `stop_reason == "refusal"`, **When** xuất báo cáo, **Then** báo cáo vẫn được tạo với đủ số đếm theo lý do, phần tổng hợp ghi "Chưa có bản tổng hợp tự động".
- [x] **AC-10** — Test của story dùng fixture cho LLM, không gọi API thật.

## Tasks

- [x] **TASK-6.5.1** — Hàm thuần tính số liệu báo cáo (AC: 2, 3, 4, 7)
  - [x] Subtask 6.5.1.1 — `reporting/domain/close-report.ts` (`buildCloseReport`), dùng `computeFillRates`, `placementsByJd`, `sortDashboardJds` của US-6.1.
  - [x] Subtask 6.5.1.2 — `allocation/domain/round-report.ts` (`countBlockingPairs` gọi `checkStability`), qua `AllocationViewService.publishedRoundFacts`.
  - [x] Subtask 6.5.1.3 — Số liệu qua service export của `student`, `matching`, `allocation`, `review`, `interview`, `campaign` (`phaseHistory` đọc audit `TRANSITION`).
- [x] **TASK-6.5.2** — Dựng file Excel và PDF (AC: 2, 5)
  - [x] Subtask 6.5.2.1 — `reporting/infrastructure/excel-report.builder.ts` (`exceljs`).
  - [x] Subtask 6.5.2.2 — `reporting/infrastructure/pdf-report.builder.ts` (`pdfmake` 0.2.23, Roboto của `vfs_fonts`).
- [x] **TASK-6.5.3** — Endpoint, lưu file, tải về (AC: 1, 6)
  - [x] Subtask 6.5.3.1 — `reporting/api/reports.controller.ts`: `POST`, `GET /api/campaigns/:id/reports`, `GET …/reports/:reportId/url`; `@Roles('CENTER')`, `@RateLimit` 10/phút cho xuất.
  - [x] Subtask 6.5.3.2 — Key `campaigns/{id}/report-{yyyyMMddTHHmmssSSSZ}-u{userId}.{xlsx|pdf}`, liệt kê theo prefix, không thêm bảng; URL tạm 5 phút.
- [x] **TASK-6.5.4** — Job tổng hợp lý do từ chối (AC: 8, 10). Không sửa adapter nào trong `app/llm/`, nên không cần skill `claude-api` (AGENTS › Gọi LLM); agent gọi `LLMClient`.
  - [x] Subtask 6.5.4.1 — `packages/shared/contracts/rejection-summary.ts`, hàng đợi `ai.report.summarize`; `pnpm contracts:gen`.
  - [x] Subtask 6.5.4.2 — View `core.v_ai_hr_rejections` (migration `0052`).
  - [x] Subtask 6.5.4.3 — `ai-service/app/agents/rejection_summary/`, prompt `rejection_summary/v1`; đăng ký ở `build_handlers`, `JOB_KINDS`, `worker.py`.
  - [x] Subtask 6.5.4.4 — Fixture `ai-service/tests/fixtures/llm/rejection_summary/` (một ca tóm tắt rỗng rồi hợp lệ, một ca refusal).
- [x] **TASK-6.5.5** — Phát job khi đợt đóng, nhận và lưu kết quả (AC: 8, 9)
  - [x] Subtask 6.5.5.1 — Đặt ở module `review` (D71): `RejectionSummaryService.onPhaseChanged` gửi job khi đợt sang `CLOSED`; khi xuất mà chưa có kết quả và không có yêu cầu trong 1 giờ qua thì gửi lại (LESSONS §34).
  - [x] Subtask 6.5.5.2 — Kết quả (hoặc mã lỗi) lưu ở `campaigns/{id}/rejection-summary.json` trong bucket `reports`.
- [x] **TASK-6.5.6** — Test (AC: 1–10)
  - [x] Subtask 6.5.6.1 — Unit `close-report.spec.ts`, `round-report.spec.ts`; integration `close-report.int-spec.ts`, thêm ca vào `ai-service-role.int-spec.ts`; `ai-service/tests/agents/test_rejection_summary.py`.
- [x] **TASK-6.5.7** — Giao diện (AC: 1), người dùng yêu cầu thêm ngày 2026-12-03: thẻ *Báo cáo đóng đợt* trên trang *Tổng quan đợt* khi đợt đã đóng, có nút xuất Excel, PDF và danh sách file đã xuất để tải về.

## Dev notes

### Architecture constraints

- AGENTS › Nguyên tắc 1, 2, 13 và invariant của EPIC-6: số liệu do code tính, lấy qua service export như US-6.1. LLM chỉ viết đoạn văn; schema đầu ra không có trường số. AD-4, AD-5, AD-6, AD-10, AD-12 cho job AI.
- **Đã chốt (2026-12-02, [CONTEXT D71](../../CONTEXT.md))**: mẫu số theo AC-3. View thay họ tên và MSSV của SV được đề cử trong ghi chú bằng `[SV]`. Bucket `reports` dùng SSE-S3, không tự xóa. Chỉ đợt `CLOSED` xuất được, đợt `CANCELLED` nhận `409`. Job đặt ở `review`. Dùng `pdfmake` 0.2.23.
- Chi phí LLM trên mỗi SV ghi "Chưa có số liệu" cho đến khi [US-6.2](US-6.2-llm-cost-tracking.md) đọc được `ai.llm_calls`. Không có chuyển trạng thái nghiệp vụ, không thêm AD mới.

### Cross-story dependencies

- Builds on [US-5.5](US-5.5-supplementary-rounds-and-campaign-close.md) (đóng đợt), [US-6.1](US-6.1-campaign-dashboard.md) (`reporting/domain/`, hàm đếm), [US-5.1](US-5.1-allocation-engine-property-tests.md) và [US-5.2](US-5.2-allocation-round-draft-adjust-publish.md) (`checkStability`, snapshot), [US-5.3](US-5.3-hr-nomination-review.md) (`hr_reviews`), [US-2.1](US-2.1-ai-job-pipeline-message-contracts.md) và [US-2.2](US-2.2-llm-client-versioned-prompts.md) (job AI, `LLMClient`), [US-1.6](US-1.6-data-consent-and-cv-upload.md) (MinIO, URL tạm).
- Required by [US-6.6](US-6.6-demo-data-e2e-load-test.md): đợt demo phải xuất được báo cáo khi đóng.

### What we explicitly did NOT do

- Không đưa chỉ số chất lượng AI (P/R/F1, Spearman, MAE…) vào báo cáo đợt. Các chỉ số này đo trên tập gán nhãn ở [US-6.3](US-6.3-labeled-dataset-and-ai-evals.md).
- Không có biểu đồ trong file. Báo cáo dạng bảng; biểu đồ xem trên dashboard. Mở lại nếu Trung tâm cần biểu đồ trong bản in.
- Không gửi báo cáo qua email.

### References

- [PRD › FR-34, Success Criteria, GĐ10](../../PRD.md) · [ARCHITECTURE › Các module, Thư viện chính, LLM usage, Lưu trữ file](../../ARCHITECTURE.md) · [EPIC-6](../epics/EPIC-6.md)

## Verification commands

API: `pnpm --filter @srm/api exec jest --testPathPatterns '(close-report|round-report|rejection-summary|ai-service-role)'`. AI Service: `ai-service/.venv/Scripts/pytest ai-service/tests/agents/test_rejection_summary.py`. Test integration đặt ở `test/integration/` như các module khác, không ở `test/reporting/`.

| AC | Test |
|---|---|
| AC-1, 2, 4, 7 | `close-report.int-spec.ts` › `GĐ10 export stores file in reports bucket and lists it; …` |
| AC-3 | `close-report.spec.ts` › `GĐ10 metrics follow PRD definitions`; `round-report.spec.ts` › `BR-10 manual adjustment can create blocking pairs and is counted` |
| AC-5, AC-9 | `close-report.int-spec.ts` › `GĐ10 pdf renders Vietnamese diacritics sample; …` (văn bản đọc lại bằng `test/helpers/pdf.ts`, không glyph `.notdef`); `review/domain/__tests__/rejection-summary.spec.ts` (khi nào gửi lại job) |
| AC-6 | `close-report.int-spec.ts` › `GĐ10 export rejected with 409 before campaign is closed; NFR-1 …` |
| AC-8 | `test_rejection_summary.py` › `test_br03_input_has_no_student_identity`, `test_output_schema_has_no_counts`, `test_result_has_model_and_prompt_version`; `ai-service-role.int-spec.ts` › `US-6.5 v_ai_hr_rejections masks …` |
| AC-10 | `test_rejection_summary.py` chạy với fixture |

## Changelog entry

### Added
- Xuất báo cáo đóng đợt dạng Excel và PDF (FR-34): tổng quan và tham số đợt, chỉ số phân bổ theo PRD, số liệu theo JD và theo sinh viên, lý do HR từ chối; file lưu ở bucket `reports`, tải qua URL tạm.
- Job tổng hợp lý do từ chối bằng LLM (effort `low`), chỉ viết đoạn văn; số đếm theo lý do do code tính. Báo cáo vẫn xuất được khi chưa có bản tổng hợp.
- Thẻ *Báo cáo đóng đợt* trên trang *Tổng quan đợt* của Trung tâm: xuất Excel, PDF và tải lại các file đã xuất.

**Commit**: `90fca2f`

## Implementation notes

- **Đọc số liệu**: REPEATABLE READ chỉ đọc như dashboard. `assertPhase` và `getSettings` gọi ngoài giao dịch, vì không lấy được `FOR SHARE` trong giao dịch chỉ đọc.
- **Không có bảng**: thời điểm xuất và người xuất nằm trong tên file (`report-key.ts`), nên danh sách báo cáo là danh sách theo prefix.
- **Bản tổng hợp** (`rejection-summary.json`): kết quả `SUCCEEDED` không bị ghi đè. Một lần `FAILED` có `needs_human` (refusal) là kết cục: các lần xuất sau không gửi lại. Lỗi mà thử lại có thể hết thì được gửi lại sau 1 giờ, giống yêu cầu không có trả lời (`summaryRequestDue`).
- **Review** (`/code-review` medium, 7 điểm nhỏ): đã sửa 5 điểm. Không sửa: tổng theo lý do lệch tổng theo JD (không xảy ra). Chấp nhận: xuất ngay lúc đóng đợt có thể gửi job hai lần (tốn thêm một lượt gọi; `SUCCEEDED` không bị ghi đè).
- **Giao diện**: PDF mở ở tab mới; Excel tải ngay và trang giữ nguyên, vì header `inline` của URL tạm không cho trình duyệt hiện file Excel. Chưa kiểm trên trình duyệt thật (Docker không chạy lúc làm).

Design applied: §1, §6 (`card`, `button`, `table`, `empty`, `skeleton`, `sonner`), §7 bốn trạng thái của danh sách, §9, §10, §11 (nút có `aria-label` nêu định dạng và thời điểm).

Lessons: none new — bẫy duy nhất (pdfmake 0.3 kéo fontkit chỉ có ESM) đúng loại LESSONS §9 đã ghi; cách xử lý đã ghi ở D71.

## Files modified

- `packages/shared/contracts/` (hợp đồng `REJECTION_SUMMARIZE`, hàng đợi), `packages/shared/schemas/reporting.ts`; output sinh ở `contracts/json-schema/`, `ai-service/app/contracts/`.
- `apps/api/drizzle/0052_hr_rejections_summary.sql` (CHECK job type, view `core.v_ai_hr_rejections`).
- `apps/api/src/modules/reporting/` (domain, infrastructure, application, api); `review/` (`RejectionSummaryService`, `domain/rejection-summary.ts`, `rejectionsAmong`); service export mới ở `allocation`, `campaign`, `audit`, `student`, `matching`; `aigateway/domain/events.ts`; `common/storage` (bucket `reports`, `get`, `list`).
- `apps/api/test/` (`close-report.int-spec.ts`, `helpers/pdf.ts`, ca mới ở `ai-service-role.int-spec.ts`).
- `ai-service/app/agents/rejection_summary/`, `app/prompts/rejection_summary/v1.md`, handler, kinds, worker; `ai-service/tests/` (agent test, fixture, danh sách job type).
- `deploy/` (nginx `/reports/`, comment bucket); `apps/api/package.json` (`pdfmake` 0.2.23, `@types/pdfmake`).
- `apps/web/src/features/center/dashboard/` (`close-report-card.tsx`, hook ở `api.ts`, `LoadError` tách ra `load-error.tsx`); `apps/web/src/shared/api/` (sinh lại từ OpenAPI); `DESIGN.md` §6.

## Cross-references

- [PRD FR-34](../../PRD.md#functional-requirements) · [EPIC-6](../epics/EPIC-6.md) · [CHANGELOG](../../CHANGELOG.md) · [CONTEXT D71](../../CONTEXT.md) · [US-6.1](US-6.1-campaign-dashboard.md)
- [US-5.5 — Vòng bổ sung và đóng đợt](US-5.5-supplementary-rounds-and-campaign-close.md)
