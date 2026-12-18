---
id: sprint-2026-W51
status: in-progress
start: 2026-12-14
end: 2026-12-20
goal: 'Phân bổ bằng tối ưu phân công toàn cục, chọn theo đợt (US-5.9, v0.46.0)'
---
## Sprint scope

| US | Title | Epic | Pri | Points | Status | Carry | Story file |
|---|---|---|---|---|---|---|---|
| US-5.9 | Phân bổ bằng tối ưu phân công toàn cục, chọn theo đợt | EPIC-5 | P1 | 8 | ✅ done | new | [stories/US-5.9-global-assignment-optimization.md](stories/US-5.9-global-assignment-optimization.md) |

> **Convention**: AC + Tasks live inside each story file. This sprint file lists planned
> stories at a glance only. Design + decision docs cross-linked at the bottom.

## Sprint goal recap

Ngày 2026-12-15, người dùng chọn tối ưu phân công toàn cục (GAO) làm thuật toán phân bổ GĐ7, chọn được theo đợt; thêm US-5.9 ([CONTEXT D77](../CONTEXT.md)). W50 đã qua ngày kết thúc (2026-12-13), nên story xếp vào W51. US-4.14 vẫn ở W50.

**Deliverable cut**: US-5.9 ship 0.46.0.

## Phased plan

1. **Phiên Plan** (2026-12-15): chốt bốn điểm với người dùng, D77, PRD, story.
2. **Phiên Execute** (chia ba nhóm task): domain + test; backend, shared, migration; web, mô phỏng, tài liệu.
3. **Phiên Review + Doc gate + Commit**, rồi người dùng kiểm tay TASK-5.9.12.

## Risks & dependencies

- **Nới bất biến "kết quả phân bổ luôn ổn định"** — *Impact*: chỗ dựa vào nó (giải thích, cảnh báo, báo cáo đóng đợt, màn chọn NV) nói sai với đợt GAO. *Mitigation*: rà theo danh sách trong *Dev notes* của story (LESSONS §48). *Owner*: @PDTnhah.

## Per-Epic Retrospective

| Epic | Retro Status | Notes |
|---|---|---|
| EPIC-5 | optional | US-5.9 |

## Retrospective

*Điền khi đóng sprint.*
