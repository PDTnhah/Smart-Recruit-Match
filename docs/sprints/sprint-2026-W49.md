---
id: sprint-2026-W49
status: closed
start: 2026-11-30T00:00:00.000Z
end: 2026-12-06T00:00:00.000Z
goal: 'Sinh viên dùng lại CV đã xác nhận ở đợt khác, không chạy lại CV Parser (US-1.11, v0.42.0)'
---
## Sprint scope

| US      | Title                               | Epic   | Pri | Points | Status    | Carry | Story file                                                               |
| ------- | ----------------------------------- | ------ | --- | ------ | --------- | ----- | ------------------------------------------------------------------------ |
| US-1.11 | Dùng lại CV đã xác nhận ở đợt trước | EPIC-1 | P1  | 3      | ✅ done | new   | [stories/US-1.11-reuse-confirmed-cv.md](stories/US-1.11-reuse-confirmed-cv.md) |

> **Convention**: AC + Tasks live inside each story file. This sprint file lists planned
> stories at a glance only. Design + decision docs cross-linked at the bottom.

## Sprint goal recap

Ngày 2026-12-03, người dùng muốn sinh viên nộp CV vào đợt mới mà không phải chờ AI phân tích lại. Story mới US-1.11 ([CONTEXT D72](../CONTEXT.md)) ban đầu xếp vào [W47](sprint-2026-W47.md), nhưng W47 đã qua ngày kết thúc (2026-11-22), nên cổng `story-lint` chặn commit. Người dùng chọn mở W49 cho US-1.11. W47 giữ nguyên, vẫn gom 14 story `review` chuyển từ W45, W46.

**Deliverable cut**: US-1.11 ship 0.42.0.

## Phased plan

1. **US-1.11** (2026-12-03, ba phiên trong một ngày): SV dùng lại CV đã xác nhận ở đợt khác, chép như "Sửa lại" ([CONTEXT D40](../CONTEXT.md)), không gọi AI; bản chép chờ SV xác nhận lại. Xong 0.42.0, `review`. Không có migration.
2. **Người dùng**: kiểm tay AC-7 (TASK-1.11.8) ở 360 / 768 / 1024 px trên compose, rồi chuyển story sang `done`.

## Risks & dependencies

- **Hai sprint cùng mở** — *Impact*: W47 vẫn `in-progress` với 14 story `review`, còn `active_sprint` trỏ W49. *Mitigation*: story mới xếp vào W49; khi W47 hết story `review` thì đóng. *Owner*: @PDTnhah.

## Per-Epic Retrospective

| Epic   | Retro Status | Notes                      |
| ------ | ------------ | -------------------------- |
| EPIC-1 | optional     | US-1.11 0.42.0 `done`       |

## Retrospective

Đóng ngày 2026-12-08, cùng W47. Sprint ship một story, US-1.11 (0.42.0, 3 điểm), trong ba phiên của ngày 2026-12-03. Người dùng merge `dev` vào `main` (PR #54) rồi chuyển story sang `done`.

### What went well

- Dùng lại luồng "Sửa lại" (D40) nên không cần migration hay gọi AI.

### What didn't

- Phải mở sprint riêng cho một story 3 điểm, vì W47 đã qua ngày kết thúc mà chưa đóng.
