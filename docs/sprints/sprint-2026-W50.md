---
id: sprint-2026-W50
status: in-progress
start: 2026-12-07
end: 2026-12-13
goal: 'Sinh viên xem mọi JD của đợt và chọn nguyện vọng tự do (US-3.7, v0.43.0)'
---
## Sprint scope

| US | Title | Epic | Pri | Points | Status | Carry | Story file |
|---|---|---|---|---|---|---|---|
| US-3.7 | Xem mọi JD của đợt và chọn nguyện vọng tự do | EPIC-3 | P0 | 13 | 👀 review | new | [stories/US-3.7-browse-all-jds-free-preferences.md](stories/US-3.7-browse-all-jds-free-preferences.md) |

> **Convention**: AC + Tasks live inside each story file. This sprint file lists planned
> stories at a glance only. Design + decision docs cross-linked at the bottom.

## Sprint goal recap

Ngày 2026-12-07, người dùng muốn sinh viên thấy mọi doanh nghiệp và JD của đợt, xem được file JD gốc, và tự chọn nguyện vọng thay vì chỉ chọn trong danh sách gợi ý. Story mới US-3.7 ([CONTEXT D73](../CONTEXT.md)) sửa BR-04 và BR-07. W49 đã qua ngày kết thúc (2026-12-06), nên story xếp vào W50.

**Deliverable cut**: US-3.7 ship 0.43.0.

## Phased plan

1. **Phiên Plan** (2026-12-07): chốt phạm vi, D73, PRD, story.
2. **Phiên Execute** (chia ba nhóm task): xem JD và lưu NV; chấm bổ sung, BR-07; web.
3. **Phiên Review + Doc gate + Commit**, rồi người dùng kiểm tay TASK-3.7.12.

## Risks & dependencies

- **Nới bất biến của `match_results`** — *Impact*: chỗ đọc giả định "có S_cv ⇒ đủ điều kiện" (FR-38, phân bổ, báo cáo) đếm sai. *Mitigation*: rà mọi chỗ đọc `eligible` / `s_cv` (LESSONS §48), test FR-38 lọc rõ `eligible`. *Owner*: @PDTnhah.
- **Ba sprint cùng mở** — W47 và W49 còn story `review`; `active_sprint` trỏ W50.

## Per-Epic Retrospective

| Epic | Retro Status | Notes |
|---|---|---|
| EPIC-3 | optional | US-3.7 |

## Retrospective

*Điền khi đóng sprint.*
