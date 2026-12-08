---
id: US-1.14
title: "Danh sách sinh viên: import, kích hoạt tài khoản"
epic: EPIC-1
status: review
priority: P1
points: 8
sprint: sprint-2026-W50
version_shipped: 0.44.0
prd_ref: [FR-3, FR-44]
arch_ref: [AD-8]
depends_on: [US-1.7, US-1.12]
assignee: PDTnhah
commit: null
created: 2026-12-07
updated: 2026-12-07
---

## Goal

Trung tâm đưa danh sách SV vào hệ thống bằng file Excel/CSV hoặc thêm từng SV; SV nhận email và tự đặt mật khẩu để kích hoạt tài khoản. Trung tâm sửa học vụ và gửi lại link kích hoạt.

## Background

[CONTEXT D74](../../CONTEXT.md). Lời mời SV dùng chung cơ chế nonce với lời mời HR (`users.invitation_nonce`, trang `/accept-invitation`). `iam` đã phụ thuộc `student`, nên `iam` điều phối (ghi `users`), còn `student` ghi `students` và giữ luật kiểm từng dòng.

**Lessons applied**: §13 (tên file tiếng Việt qua multer), §15, §21, §22, §35, §36.

## Acceptance criteria

- [x] **AC-1** — Import `.xlsx`/`.csv` (cột Mã SV, Họ tên, Email, Ngành, Khóa, GPA): tất cả hoặc không gì. Có một dòng lỗi thì trả 400 kèm lỗi theo dòng, không ghi gì. Mã SV mới: tạo SV + tài khoản chưa có mật khẩu, gửi email kích hoạt. Mã SV đã có: cập nhật trường đổi, audit before/after. Trả số dòng tạo / cập nhật / không đổi.
- [x] **AC-2** — Lỗi dòng: thiếu trường, GPA ngoài 0–4, email sai, trùng mã hoặc email trong file, email thuộc tài khoản khác, mã SV đã có nhưng email khác email của tài khoản.
- [x] **AC-3** — SV mở link kích hoạt, đặt mật khẩu và vào `/sv`. Link cũ hết hiệu lực khi Trung tâm gửi lại.
- [x] **AC-4** — Trung tâm thêm một SV, sửa học vụ (bắt buộc lý do, audit, không tính lại S_cv), sửa email khi chưa kích hoạt (gửi lại lời mời), gửi lại link kích hoạt. HR, STUDENT gọi các route này: 403.
- [x] **AC-5** — Web: màn "Sinh viên" (`/admin/students`, CENTER) với tìm kiếm, lọc trạng thái, dialog import (tải file mẫu, bảng lỗi theo dòng), thêm, sửa, gửi lại link.

## Tasks

- [x] **TASK-1.14.1** — Loại thông báo `STUDENT_INVITED` (CHECK), template email.
- [x] **TASK-1.14.2** — Tách đọc file bảng ra `common/import/tabular-file.ts`, import câu hỏi dùng lại.
- [x] **TASK-1.14.3** — `student/domain/roster.ts` (luật dòng) + unit test; `StudentService` (`findByCodes`, `createStudent`, `updateSchoolRecord`, `listRoster`).
- [x] **TASK-1.14.4** — iam: `StudentAccountsService`, controller `/api/students`; `InvitationService` nhận STUDENT.
- [x] **TASK-1.14.5** — Integration test.
- [x] **TASK-1.14.6** — Web `features/center/students/`.
- [x] **TASK-1.14.7** — Tài liệu: PRD FR-44, GĐ1; VERSION + CHANGELOG.

## Implementation notes

- Route là `/api/students` (controller `StudentsRosterController` trong `iam`; module `student` chưa có controller `students`). `iam` điều phối vì đã phụ thuộc `student`; `student` giữ việc ghi `students` (`createStudent`, `updateSchoolRecord`, `findByCodes`, `listRoster`) và luật dòng thuần `domain/roster.ts`.
- Import đọc mọi dòng rồi đối chiếu DB (`planRoster`), gộp lỗi của hai bước theo số dòng; có lỗi thì không mở giao dịch. Giao dịch ghi lỗi unique email (hai import chạy cùng lúc) trả `409 EMAIL_TAKEN`.
- `common/import/import-cells.ts` không phụ thuộc gì để `domain/` import được kiểu ô mà không kéo `exceljs`.
- SV cũ không có tài khoản: import tạo tài khoản bằng email của dòng; sửa ở màn Sinh viên với email cũng tạo tài khoản.
- Integration test đã viết (`invitation.int-spec.ts`, describe *student roster*): chạy xanh ngày 2026-12-08 (46 ca của `auth`, `company`, `invitation`, `admin-users`).

Design applied: §5 (bộ lọc `w-full sm:w-*`, bảng `truncate`), §6 (`sheet` cho import và form, `table`, `badge` trạng thái có chữ, `select` có `aria-label`, `progress` khi tải lên), §7 (bốn trạng thái của danh sách, rỗng khi lọc).

Lessons: none new — bẫy CRLF và escape `\` khi sửa file bằng script đã có ở LESSONS §47.
