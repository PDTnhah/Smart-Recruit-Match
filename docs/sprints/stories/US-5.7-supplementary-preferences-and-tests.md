---
id: US-5.7
title: "Thêm nguyện vọng và bài test ngắn ở vòng bổ sung"
epic: EPIC-5
status: backlog
priority: P1
points: 8
sprint:
version_shipped:
prd_ref:
  - FR-32
arch_ref:
  - AD-8
depends_on:
  - US-5.5
  - US-4.3
  - US-4.4
assignee:
commit:
created: 2026-11-29
updated: 2026-11-29
---

## Goal

Trước một vòng bổ sung, SV trong hàng chờ thêm NV từ shortlist (chỉ JD còn suất và chưa kết thúc với mình) và làm bài test cho NV mới trong một khung ngắn, để vòng bổ sung xét được cả các JD SV chưa chọn ở GĐ4. Đây là phần AC-2, AC-3 tách khỏi [US-5.5](US-5.5-supplementary-rounds-and-campaign-close.md) ([CONTEXT D67](../../CONTEXT.md)).

## Background

PRD GĐ10 bước 2: "sinh viên trong hàng chờ được thêm NV từ shortlist (chỉ các JD còn suất và chưa từ chối mình). NV mới cần làm test trong một khung thời gian ngắn (VD: 2 ngày)". PRD › *Cơ chế hỗ trợ JD ít hồ sơ* mục 3: gợi ý các JD còn suất mà SV có S_cv ≥ θ_cv. Mỗi cặp (SV, JD) có tối đa một NV và một ngân hàng theo JD (D49), nên mọi NV mới đều cần một bài test.

Phòng thi (US-4.3), công bố kết quả (US-4.4), tác vụ quét đóng NV không làm test và chấm tự luận hiện gắn với pha `TESTING` và mốc `testing_end`. Story này cho chúng chạy ở pha `SUPPLEMENTARY` với hạn của cửa sổ.

**Lessons applied**: none yet — story tạo ở backlog lúc làm US-5.5; đọc mục lục `docs/LESSONS.md` khi bắt đầu story (chắc chắn liên quan §38, §42, §48).

## Acceptance criteria (nháp, chốt ở phiên Plan)

- [ ] **AC-1** — Mở vòng bổ sung (US-5.5) kèm hạn thêm NV; cửa sổ lưu ở module `campaign` để `matching` và `assessment` đọc được. Chạy vòng r chỉ sau khi cửa sổ thêm NV và hạn test đã qua.
- [ ] **AC-2** — SV trong hàng chờ gửi NV qua `PUT /api/me/preferences` trong cửa sổ: chỉ JD thuộc shortlist, có C_j(r) > 0 lúc mở vòng, chưa kết thúc với SV; JD không thỏa → `422`; NV cũ giữ thứ tự, NV mới xếp sau; số NV chưa kết thúc ≤ N_NV (đề xuất). SV ngoài hàng chờ hoặc ngoài cửa sổ → `409`. Không tham số nào sửa NV của SV khác (IDOR).
- [ ] **AC-3** — NV mới mở bài test với hạn `campaigns.config.supplementary_test_window_days` (đề xuất, mặc định 2); hết hạn chưa làm thì NV đóng (BR-06); kết quả công bố sau hạn test của cửa sổ; hạn phúc khảo như GĐ6.
- [ ] **AC-4** — Màn chọn NV có chế độ vòng bổ sung, gợi ý JD còn suất sắp theo S_cv, dùng tốt trên điện thoại (NFR-13).

## Dev notes

- Điểm mở: hạn test tính theo cửa sổ hay theo lúc lưu NV; NV mới có cần phần C (xác minh CV, US-4.8) không; thông báo cửa sổ sắp đóng.
- Rà mọi chỗ gắn `TESTING` / `testing_end` trong `assessment` (LESSONS §48): `ExamSessionService`, `GET /api/me/exams`, `ExamScheduler.closeUntaken`, `GradingScheduler`, `canPublishResults`, `CvVerificationScheduler`.

## Cross-references

- [US-5.5](US-5.5-supplementary-rounds-and-campaign-close.md) · [US-3.3](US-3.3-shortlist-and-preferences.md) · [US-4.3](US-4.3-exam-room.md) · [US-4.4](US-4.4-grading-stest-sfinal.md) · [CONTEXT D67](../../CONTEXT.md)
