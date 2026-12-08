---
id: US-1.15
title: "Quản lý tài khoản cho ADMIN"
epic: EPIC-1
status: review
priority: P2
points: 3
sprint: sprint-2026-W50
version_shipped: 0.44.0
prd_ref: [FR-1, FR-43]
arch_ref: []
depends_on: [US-1.12]
assignee: PDTnhah
commit: null
created: 2026-12-07
updated: 2026-12-07
---

## Goal

ADMIN xem mọi tài khoản, tạo tài khoản CENTER/ADMIN, khóa và mở khóa tài khoản.

## Background

[CONTEXT D74](../../CONTEXT.md). API tạo và liệt kê có từ US-1.3 (D25) nhưng chưa có màn. Khóa tài khoản thu hồi mọi phiên (`RefreshTokenStore.revokeAll`, US-1.12).

**Lessons applied**: §15, §21, §22, §45 (`keepPreviousData` với bộ lọc).

## Acceptance criteria

- [x] **AC-1** — Danh sách lọc theo vai trò, trạng thái (Chưa kích hoạt / Hoạt động / Bị khóa), tìm theo email hoặc họ tên, phân trang, có tổng số.
- [x] **AC-2** — `PATCH /api/admin/users/{id}/status` (`isActive`, `reason`): audit; khóa thì đăng nhập và refresh thất bại. Tự khóa mình hoặc khóa ADMIN cuối cùng đang hoạt động: `409 LAST_ADMIN` / `409 CANNOT_LOCK_SELF`.
- [x] **AC-3** — Web `/admin/users`: bảng, bộ lọc, dialog tạo CENTER/ADMIN, xác nhận khóa/mở khóa có lý do.

## Tasks

- [x] **TASK-1.15.1** — Shared: query/list mở rộng, `UpdateUserStatusRequest`, mã lỗi.
- [x] **TASK-1.15.2** — `AdminUsersService.list`, `setStatus`; route.
- [x] **TASK-1.15.3** — Integration test (`admin-users.int-spec.ts`).
- [x] **TASK-1.15.4** — Web `features/center/users/`.
- [x] **TASK-1.15.5** — Tài liệu; VERSION + CHANGELOG.

## Implementation notes

- Luật "không tự khóa, không khóa ADMIN cuối" là hàm thuần `iam/domain/account-lock.ts` (unit test). Integration test không dựng được cảnh "ADMIN cuối" vì DB test dùng chung giữa các file chạy song song; nó chỉ kiểm tự khóa (409), khóa/mở khóa và 403.
- `setStatus` khóa các dòng ADMIN đang hoạt động (`FOR UPDATE`) trước dòng đích, nên hai ADMIN khóa lẫn nhau cùng lúc không thể cùng thành công.
- `UserSummary.status` và `STUDENT_ACCOUNT_STATUSES` dùng chung `ACCOUNT_STATUSES`; SQL tương ứng ở `iam/infrastructure/account-filters.ts`.
- Integration test đã viết (`admin-users.int-spec.ts`): chạy xanh ngày 2026-12-08 (46 ca của `auth`, `company`, `invitation`, `admin-users`).

Design applied: §5, §6 (`sheet` tạo tài khoản, `alert-dialog` xác nhận khóa có lý do, `badge` trạng thái), §7.

Lessons: none new — không có bẫy mới.
