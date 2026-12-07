---
id: US-1.13
title: "Quên mật khẩu qua email"
epic: EPIC-1
status: review
priority: P1
points: 3
sprint: sprint-2026-W50
version_shipped: 0.44.0
prd_ref: [FR-1, FR-43]
arch_ref: []
depends_on: [US-1.7, US-1.12]
assignee: PDTnhah
commit: null
created: 2026-12-07
updated: 2026-12-07
---

## Goal

Người dùng quên mật khẩu tự đặt lại bằng link gửi qua email, không cần nhờ Trung tâm.

## Background

[CONTEXT D74](../../CONTEXT.md). Token theo mẫu lời mời (D28, D29): JWT ký bằng khóa access token, `aud = password-reset`, hạn 60 phút, mang nonce ở `users.password_reset_nonce`. Link lấy lúc gửi email như `HR_INVITED` (D32).

**Lessons applied**: §6, §15, §21, §22, §35 (CHECK `notifications.type`), §36.

## Acceptance criteria

- [x] **AC-1** — `POST /api/auth/forgot-password` luôn trả 204. Tài khoản đang hoạt động đã có mật khẩu nhận email `PASSWORD_RESET`. Tài khoản HR/SV chưa kích hoạt được gửi lại lời mời. Email lạ hoặc tài khoản bị khóa: không gửi gì. Cùng email trong 60 giây chỉ xử lý một lần.
- [x] **AC-2** — `POST /api/auth/reset-password` đặt mật khẩu mới khi nonce khớp; token đã dùng, đã bị yêu cầu mới thay, hết hạn hoặc giả trả `422 RESET_TOKEN_INVALID`. Đặt lại xong thì mọi refresh token cũ hết hiệu lực. Có audit.
- [x] **AC-3** — Web: link "Quên mật khẩu?" ở trang đăng nhập; trang `/forgot-password`, `/reset-password#<token>`.

## Tasks

- [x] **TASK-1.13.1** — Migration `users.password_reset_nonce`; loại thông báo `PASSWORD_RESET` (CHECK), template email.
- [x] **TASK-1.13.2** — `InvitationTokenService` ký/kiểm theo mục đích; `PasswordResetService`; route; listener + worker lấy link lúc gửi.
- [x] **TASK-1.13.3** — Integration test (`invitation.int-spec.ts` hoặc `auth.int-spec.ts`).
- [x] **TASK-1.13.4** — Web: hai trang và link.
- [x] **TASK-1.13.5** — Tài liệu: ARCH › Security; VERSION + CHANGELOG.

## Implementation notes

- `InvitationTokenService.sign/verify` nhận `purpose` (`invite` | `password-reset`): khác aud, hạn và lỗi; token mời không dùng làm token đặt lại được và ngược lại.
- Chặn gửi dồn bằng `SET auth:reset-throttle:{sha256(email)} NX EX 60`: `@RateLimit` chỉ đếm theo user nên không dùng được cho route public.
- Integration test đã viết (`invitation.int-spec.ts`, describe *forgotten password*): chạy xanh ngày 2026-12-08 (46 ca của `auth`, `company`, `invitation`, `admin-users`).

Design applied: §5, §6 (`AuthCard` dùng chung cho đăng nhập, quên và đặt lại mật khẩu), §7.

Lessons: none new — làm theo mẫu lời mời (D28, D29, D32).
