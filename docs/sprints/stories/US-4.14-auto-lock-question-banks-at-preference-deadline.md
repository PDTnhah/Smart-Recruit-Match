---
id: US-4.14
title: "Tự khóa ngân hàng câu hỏi khi hết hạn chọn nguyện vọng"
epic: EPIC-4
status: in-progress
priority: P1
points: 5
sprint: sprint-2026-W50
version_shipped: null
prd_ref: [FR-18]
arch_ref: [AD-8]
depends_on: [US-4.2, US-4.10, US-3.3]
assignee: PDTnhah
commit: null
created: 2026-12-10
updated: 2026-12-10
---

## Goal

Khi đợt sang pha *Làm test* mà Trung tâm chưa khóa ngân hàng câu hỏi của một JD, hệ thống tự khóa thay Trung tâm nếu mỗi ô của ma trận đề đủ câu để rút một đề. Sinh viên không phải chờ ai bấm khóa mới làm được bài. Trước hạn chọn NV, Trung tâm được nhắc về các ngân hàng còn mở.

## Background

D50 chốt: chỉ CENTER khóa, bằng tay; "lúc đợt đổi pha không làm gì". Ngày 2026-12-10, đợt "Đợt thực tập tháng 12" sang TESTING với cả 16 ngân hàng còn `OPEN`, nên mọi SV thấy "Bài test của JD này chưa sẵn sàng" (`durationMinutes = null` ở `GET /api/me/exams`). Người dùng chốt cùng ngày ([CONTEXT D75](../../CONTEXT.md)):

1. Ngân hàng chưa đủ 3× câu mỗi ô vẫn được tự khóa nếu mỗi ô có ít nhất số câu cần rút cho một đề (`usable ≥ needed`). Ngân hàng JD có yêu cầu mới chưa lưu lại ma trận (`JD_OUTDATED`) hoặc đang có lượt sinh/kiểm câu chạy thì không khóa lúc đó.
2. Chỉ tự khóa một lần, lúc hết hạn chọn NV (chuyển `PREFERENCE_SELECTION → TESTING`). Không quét khóa liên tục trong pha TESTING.
3. Nhắc Trung tâm trước hạn chọn NV (`reminder_hours_before` của đợt, mặc định 24 giờ) về các ngân hàng chưa khóa.

**Lessons applied**: §34 (việc chạy một lần ở mốc pha không chỉ nằm trong listener: có tác vụ quét bù, idempotent), §22 (tác vụ quét chạy mọi đợt, thông báo gửi mọi CENTER: lọc theo đợt của test), §6 (migration bằng `db:generate`), §30 (cột mới trong `core`: kiểm `core-schema`), §35 (loại thông báo mới: CHECK `notifications.type`), §15, §21 (dừng compose trước `pnpm test`; chạy riêng file integration), §47 (file CRLF), §44 (việc sau commit không làm API trả 500).

## Acceptance criteria

- [ ] **AC-1** — **Given** đợt chuyển `PREFERENCE_SELECTION → TESTING` (bởi bộ lập lịch hay thao tác nào khác), **When** bước tự khóa chạy cho đợt đó, **Then** mỗi ngân hàng `OPEN` của đợt được thử khóa đúng một lần: khóa khi ma trận có ít nhất một ô, mọi ô có `usable ≥ needed`, JD không `JD_OUTDATED` và không có lượt `RUNNING`. Khóa đi qua `transitionTo` (`OPEN → LOCKED`, actor SYSTEM, lý do nêu "tự khóa lúc hết hạn chọn NV"), ghi `locked_at`, audit trong cùng giao dịch, dưới khóa `QUESTION_BANK` của JD như khóa tay. Luật khóa tay (3× mỗi ô) không đổi.
- [ ] **AC-2** — Ngân hàng không khóa được vì `INCOMPLETE` (một ô `usable < needed`, hoặc ma trận rỗng) hay `JD_OUTDATED` giữ `OPEN` và được ghi là đã thử (`auto_lock_at`, `auto_lock_result`), không bao giờ được thử lại tự động. Ngân hàng có lượt `RUNNING` thì chưa ghi gì, lần quét sau thử lại khi lượt kết thúc.
- [ ] **AC-3** — Tác vụ quét `question-bank-auto-lock` (`@Cron` mỗi phút, `withAdvisoryLock` khóa mới, `runOnce()` cho test) chạy bước của AC-1 cho mọi đợt ở `TESTING` còn ngân hàng `OPEN` chưa thử. Listener `campaign.phase_changed` chỉ để chạy sớm. Chạy lại hay hai instance cùng chạy không khóa trùng, không ghi trùng, không gửi trùng thông báo.
- [ ] **AC-4** — Khi mọi ngân hàng `OPEN` của đợt đã được thử, mọi tài khoản CENTER nhận một thông báo trong app `QUESTION_BANKS_AUTO_LOCKED` (một lần mỗi đợt, `dedupe_key`): số ngân hàng hệ thống vừa khóa, và từng JD còn mở kèm lý do tiếng Việt ("ô … thiếu câu: có x, cần y"; "JD có yêu cầu mới, lưu lại ma trận đề"). Link mở màn ngân hàng câu hỏi của đợt. Không có ngân hàng nào phải thử thì không gửi.
- [ ] **AC-5** — Nguồn nhắc hạn `question-bank-lock` (đăng ký vào `DeadlineReminderRegistry`): đợt ở `PREFERENCE_SELECTION` có `preference_end` trong `reminder_hours_before` giờ và còn ngân hàng `OPEN` → mọi CENTER nhận một lần `QUESTION_BANKS_LOCK_REMINDER` trong app: hạn, từng JD còn mở và nó sẽ được tự khóa hay không (lý do như AC-4).
- [ ] **AC-6** — Web, màn ngân hàng câu hỏi của Trung tâm: ngân hàng hệ thống tự khóa có nhãn "Hệ thống tự khóa lúc hết hạn chọn NV"; ngân hàng tự khóa không được hiện lý do (AC-2); ngân hàng còn mở trước hạn hiện câu "Nếu chưa khóa, hệ thống tự khóa lúc {preference_end} khi mỗi ô đủ câu cho một đề". Hai loại thông báo mới hiện đúng nội dung và link. Story ghi `Design applied:`.

## Tasks

- [ ] **TASK-4.14.1** — `packages/shared`: `QUESTION_BANK_AUTO_LOCK_RESULTS` (`LOCKED`, `INCOMPLETE`, `JD_OUTDATED`); `ExamBlueprintView.autoLock: { at, result } | null`; hai loại thông báo vào `NOTIFICATION_TYPES` và `IN_APP_ONLY_NOTIFICATION_TYPES`, schema payload (AC: 2, 4, 5)
- [ ] **TASK-4.14.2** — `assessment/domain/lock-readiness.ts`: `autoLockOutcome(state)` → `LOCKED` | `INCOMPLETE` (kèm ô thiếu theo `needed`) | `JD_OUTDATED` | `WAIT` (lượt `RUNNING`). Unit test mỗi nhánh (AC: 1, 2)
- [ ] **TASK-4.14.3** — Migration (`db:generate`): `question_banks.auto_lock_at`, `auto_lock_result` + CHECK hai cột cùng null; CHECK `notifications.type`; trigger khóa (D50) cho phép ghi hai cột này khi khóa (AC: 2)
- [ ] **TASK-4.14.4** — `QuestionBankService.autoLock(bankId)`: dưới khóa `QUESTION_BANK` của JD, khóa dòng, đọc lại độ phủ, `transitionTo` với `set: { lockedAt, autoLockAt, autoLockResult }` hoặc chỉ ghi kết quả; `autoLockCampaign(campaignId)` trả tóm tắt cho thông báo (AC: 1, 2)
- [ ] **TASK-4.14.5** — Listener `CAMPAIGN_PHASE_CHANGED` (`PREFERENCE_SELECTION → TESTING`) + `QuestionBankAutoLockScheduler` (khóa mới trong `ADVISORY_LOCK_KEYS`); thông báo AC-4 qua `NotificationService.notify` + `UserDirectory.centerUserIds()` (AC: 3, 4)
- [ ] **TASK-4.14.6** — `QuestionBankLockReminderSource` (mẫu `preference-deadline.source.ts`) (AC: 5)
- [ ] **TASK-4.14.7** — Integration test, thêm vào file ngân hàng câu hỏi sẵn có: chuyển pha khóa ngân hàng đủ 1× chưa đủ 3× (actor SYSTEM, audit); ngân hàng thiếu câu giữ `OPEN` + thông báo; chạy lại `runOnce()` không đổi gì; ngân hàng có lượt `RUNNING` được khóa ở lần quét sau (AC: 1–4)
- [ ] **TASK-4.14.8** — Web: nhãn và câu ở màn ngân hàng (`center/question-bank/`), hiển thị hai loại thông báo; `pnpm api:sync`. Đọc `DESIGN.md` trước (AC: 6)
- [ ] **TASK-4.14.9** — Tài liệu: ARCH (tác vụ định kỳ, khóa advisory, cột `question_banks`); EPIC-4; VERSION + CHANGELOG (phiên 3)
- [ ] **TASK-4.14.10** — Kiểm tay (người dùng, trên compose): đợt thử có một ngân hàng đủ 1× và một ngân hàng thiếu câu, dời `preference_end` → thấy khóa, thông báo, nhãn; nhắc trước hạn

## Dev notes

- **Điểm mở (Đề xuất, chờ người dùng chốt):** sau khi tự khóa thất bại vì `INCOMPLETE`, Trung tâm sinh bù rồi bấm khóa tay vẫn cần 3× mỗi ô. *Đề xuất:* từ pha TESTING trở đi, khóa tay cũng chỉ cần `usable ≥ needed` (SV đang chờ làm bài); trước TESTING giữ 3×.
- "Chỉ một lần" (D75 điểm 2) hiện thực bằng `auto_lock_at`: tác vụ quét chỉ nhặt ngân hàng `OPEN` chưa thử của đợt TESTING, nên vẫn đúng một lần thử mà không mất khi API dừng lúc chuyển pha (LESSONS §34). Lượt `RUNNING` không tính là đã thử.
- Ngân hàng tạo trong pha TESTING (JD duyệt muộn) sẽ được thử ngay lần quét sau, thường ra `INCOMPLETE` vì chưa sinh câu; Trung tâm khóa tay sau. Chấp nhận.
- Khi triển khai, đợt đang ở TESTING (đợt 9) có ngân hàng `OPEN` chưa thử sẽ được thử ở lần quét đầu.
- Rủi ro: ngân hàng khóa ở mức 1× mà sau đó có câu bị loại (phúc khảo, báo lỗi, US-4.6) thì một ô có thể thiếu câu khi rút đề. `drawExam` đã trả `shortCells`; kiểm SV nhận lỗi rõ ràng, không 500.
- Nguyên tắc 13: `assessment` nghe sự kiện của `campaign` và đọc pha qua `CampaignService`, không đọc bảng `campaigns`.

## Implementation notes

*Điền ở phiên Execute.*
