---
id: US-1.12
title: "Hồ sơ của tôi, đổi mật khẩu, hồ sơ công ty"
epic: EPIC-1
status: review
priority: P1
points: 5
sprint: sprint-2026-W50
version_shipped: 0.44.0
prd_ref: [FR-1, FR-3, FR-43]
arch_ref: [AD-4]
depends_on: [US-1.3, US-1.5]
assignee: PDTnhah
commit: null
created: 2026-12-07
updated: 2026-12-07
---

## Goal

Mọi người dùng xem và sửa thông tin cá nhân của mình và đổi mật khẩu. HR sửa được hồ sơ công ty của mình; SV thấy hồ sơ đó ở chi tiết JD.

## Background

Người dùng chốt ngày 2026-12-07 ([CONTEXT D74](../../CONTEXT.md)). Học vụ của SV (mã SV, họ tên chính thức, ngành, khóa, GPA) chỉ đọc với SV. Tên công ty chỉ Trung tâm sửa.

Module `company` đã phụ thuộc `iam` (mời HR), nên `iam` không gọi được `CompanyService`. Vì vậy trang tài khoản của HR lấy công ty qua route riêng `GET /api/me/company`.

**Lessons applied**: §6 (migration theo mốc thời gian, commit `drizzle/`), §15, §21, §22, §47.

## Acceptance criteria

- [x] **AC-1** — `GET /api/me/profile` trả tài khoản (email, họ tên, SĐT, vai trò); với STUDENT kèm học vụ chỉ đọc. `PATCH /api/me/profile` chỉ nhận `fullName`, `phone`; trường khác trả 400. Có audit before/after.
- [x] **AC-2** — `POST /api/me/password` cần mật khẩu hiện tại (sai thì `422 CURRENT_PASSWORD_WRONG`). Đổi xong thì mọi refresh token cũ của user hết hiệu lực; client gọi nhận phiên mới (cookie mới). Có audit.
- [x] **AC-3** — HR: `GET`/`PATCH /api/me/company` sửa lĩnh vực, địa chỉ, mô tả, website, người liên hệ của chính công ty mình; `name` trong body trả 400. Trung tâm sửa thêm được mô tả và website.
- [x] **AC-4** — Chi tiết JD của SV hiện lĩnh vực, mô tả, website của công ty.
- [x] **AC-5** — Web: trang "Tài khoản" ở `/sv/account`, `/hr/account`, `/admin/account`, mở từ menu tài khoản ở header; trang "Hồ sơ công ty" ở `/hr/company`. Dùng tốt ở 360 px.

## Tasks

- [x] **TASK-1.12.1** — Migration: `users.phone`, `companies.description`, `companies.website`.
- [x] **TASK-1.12.2** — `packages/shared`: `schemas/account.ts` (`MyProfile`, `UpdateMyProfileRequest`, `ChangePasswordRequest`); `UpdateMyCompanyRequest`; trường mới của `Company`; mã lỗi `CURRENT_PASSWORD_WRONG`.
- [x] **TASK-1.12.3** — `RefreshTokenStore.revokeAll(userId)` (set Redis theo user).
- [x] **TASK-1.12.4** — iam: `AccountService` + `AccountController` (`/me/profile`, `/me/password`); `StudentService.schoolRecord`.
- [x] **TASK-1.12.5** — company: `/api/me/company`; mô tả, website trong `CompanyService`; công ty trong chi tiết JD của SV.
- [x] **TASK-1.12.6** — Integration test (`auth.int-spec.ts`, `company.int-spec.ts`).
- [x] **TASK-1.12.7** — Web: `features/account/`, `features/hr/company/`, menu tài khoản, route.
- [x] **TASK-1.12.8** — Tài liệu: PRD FR-43, EPIC-1, ARCH › Security/Redis; VERSION + CHANGELOG.

## Dev notes

- Họ tên hiển thị (`users.full_name`) và họ tên chính thức (`students.full_name`) tách nhau. Báo cáo, phân bổ dùng tên chính thức.

## Implementation notes

- Route công ty của HR là `/api/me/company` (không phải `/api/companies/mine`: trùng với `companies/:id`). Controller riêng `MyCompanyController` trong module `company`.
- `changePassword` cập nhật có điều kiện `password_hash = hash vừa kiểm`, nên hai lần đổi đồng thời chỉ một lần thắng; sau đó `revokeAll` rồi cấp phiên mới.
- Review: set `auth:user-sessions` không thu hồi được token cấp trước bản này, cũng không chặn lượt refresh đang chạy dở (đã đọc tài khoản, chưa cấp token) lúc thu hồi. Thêm thế hệ phiên `auth:user-session-gen:{userId}`: `revokeAll` tăng thế hệ, `consume` từ chối token thế hệ cũ, xoay vòng chỉ cấp token khi thế hệ chưa đổi. Login chưa được chặn kiểu này (cần biết mật khẩu cũ, cửa sổ vài ms).
- Integration test đã viết (`auth.int-spec.ts`, `company.int-spec.ts`): chạy xanh ngày 2026-12-08 (46 ca của `auth`, `company`, `invitation`, `admin-users`).

Design applied: §5 (form `w-full sm:w-auto`, 360 px), §6 (`card`, `field`, `alert`), §7 (bốn trạng thái của trang tài khoản).

Lessons: none new — bẫy CRLF khi sửa file bằng script trên Windows đã có ở LESSONS §47.
