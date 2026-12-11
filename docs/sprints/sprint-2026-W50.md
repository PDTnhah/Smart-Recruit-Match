---
id: sprint-2026-W50
status: in-progress
start: 2026-12-07
end: 2026-12-13
goal: 'Sinh viên xem mọi JD của đợt và chọn nguyện vọng tự do (US-3.7, v0.43.0); tài khoản, kích hoạt SV, quản lý tài khoản (US-1.12 – US-1.15, v0.44.0)'
---
## Sprint scope

| US | Title | Epic | Pri | Points | Status | Carry | Story file |
|---|---|---|---|---|---|---|---|
| US-3.7 | Xem mọi JD của đợt và chọn nguyện vọng tự do | EPIC-3 | P0 | 13 | ✅ done | new | [stories/US-3.7-browse-all-jds-free-preferences.md](stories/US-3.7-browse-all-jds-free-preferences.md) |
| US-1.12 | Tài khoản của tôi, đổi mật khẩu, hồ sơ công ty | EPIC-1 | P1 | 5 | ✅ done | new | [stories/US-1.12-my-account-password-company-profile.md](stories/US-1.12-my-account-password-company-profile.md) |
| US-1.13 | Quên mật khẩu qua email | EPIC-1 | P1 | 3 | ✅ done | new | [stories/US-1.13-forgot-password.md](stories/US-1.13-forgot-password.md) |
| US-1.14 | Danh sách sinh viên và kích hoạt tài khoản | EPIC-1 | P1 | 8 | ✅ done | new | [stories/US-1.14-student-roster-import-activation.md](stories/US-1.14-student-roster-import-activation.md) |
| US-1.15 | Quản lý tài khoản của ADMIN | EPIC-1 | P2 | 3 | ✅ done | new | [stories/US-1.15-admin-account-management.md](stories/US-1.15-admin-account-management.md) |
| US-4.14 | Tự khóa ngân hàng câu hỏi khi hết hạn chọn nguyện vọng | EPIC-4 | P1 | 5 | 🔄 in-progress | new | [stories/US-4.14-auto-lock-question-banks-at-preference-deadline.md](stories/US-4.14-auto-lock-question-banks-at-preference-deadline.md) |
| US-5.8 | Màn Ứng viên được đề cử và Phỏng vấn của HR, chọn theo đợt | EPIC-5 | P1 | 8 | 🔄 in-progress | new | [stories/US-5.8-hr-nominations-and-interviews-pages.md](stories/US-5.8-hr-nominations-and-interviews-pages.md) |

> **Convention**: AC + Tasks live inside each story file. This sprint file lists planned
> stories at a glance only. Design + decision docs cross-linked at the bottom.

## Sprint goal recap

Ngày 2026-12-07, người dùng muốn sinh viên thấy mọi doanh nghiệp và JD của đợt, xem được file JD gốc, và tự chọn nguyện vọng thay vì chỉ chọn trong danh sách gợi ý. Story mới US-3.7 ([CONTEXT D73](../CONTEXT.md)) sửa BR-04 và BR-07. W49 đã qua ngày kết thúc (2026-12-06), nên story xếp vào W50.

**Deliverable cut**: US-3.7 ship 0.43.0; US-1.12 – US-1.15 ship chung 0.44.0 ([CONTEXT D74](../CONTEXT.md)).

Ngày 2026-12-10, khi test tay đợt tháng 12, SV thấy "bài test chưa sẵn sàng" vì đợt sang TESTING mà chưa ngân hàng nào được khóa. Người dùng thêm US-4.14 ([CONTEXT D75](../CONTEXT.md)): tự khóa ngân hàng còn mở khi hết hạn chọn NV, nhắc Trung tâm trước hạn. Cùng ngày, HR bấm "Ứng viên được đề cử", "Phỏng vấn" trên menu thấy trang giữ chỗ; người dùng thêm US-5.8 ([CONTEXT D76](../CONTEXT.md)).

## Phased plan

1. **Phiên Plan** (2026-12-07): chốt phạm vi, D73, PRD, story.
2. **Phiên Execute** (chia ba nhóm task): xem JD và lưu NV; chấm bổ sung, BR-07; web.
3. **Phiên Review + Doc gate + Commit**, rồi người dùng kiểm tay TASK-3.7.12.

## Risks & dependencies

- **Nới bất biến của `match_results`** — *Impact*: chỗ đọc giả định "có S_cv ⇒ đủ điều kiện" (FR-38, phân bổ, báo cáo) đếm sai. *Mitigation*: rà mọi chỗ đọc `eligible` / `s_cv` (LESSONS §48), test FR-38 lọc rõ `eligible`. *Owner*: @PDTnhah.
- ~~**Ba sprint cùng mở**~~ — W47 và W49 đóng ngày 2026-12-08; các story của W50 chuyển `done` cùng ngày.

## Per-Epic Retrospective

| Epic | Retro Status | Notes |
|---|---|---|
| EPIC-3 | optional | US-3.7 |
| EPIC-1 | optional | US-1.12 – US-1.15 |
| EPIC-4 | optional | US-4.14 |
| EPIC-5 | optional | US-5.8 |

## Retrospective

*Điền khi đóng sprint.*
