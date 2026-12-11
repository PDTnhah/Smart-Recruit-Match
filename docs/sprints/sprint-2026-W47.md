---
id: sprint-2026-W47
status: closed
start: 2026-11-16T00:00:00.000Z
end: 2026-11-22T00:00:00.000Z
goal: 'Sửa lỗi tìm kỹ năng khi ô tìm còn trống (US-2.8, v0.25.1); đóng W45, W46 và gom các story còn `review` về một sprint'
---
## Sprint scope

| US      | Title                                                               | Epic   | Pri | Points | Status     | Carry    | Story file                                                                                                         |
| ------- | ------------------------------------------------------------------- | ------ | --- | ------ | ---------- | -------- | ------------------------------------------------------------------------------------------------------------------ |
| US-2.8  | Tìm kỹ năng trong danh mục khi ô tìm còn trống                      | EPIC-2 | P1  | 1      | ✅ done  | new      | [stories/US-2.8-skill-search-empty-query.md](stories/US-2.8-skill-search-empty-query.md)                           |
| US-1.8  | Màn Hồ sơ mở đúng đợt khi sinh viên thấy nhiều đợt                  | EPIC-1 | P1  | 3      | ✅ done  | from W46 | [stories/US-1.8-profile-default-campaign.md](stories/US-1.8-profile-default-campaign.md)                           |
| US-1.10 | Sửa, hủy và xóa đợt sau khi mở                                      | EPIC-1 | P1  | 8      | ✅ done  | from W46 | [stories/US-1.10-campaign-edit-cancel-delete.md](stories/US-1.10-campaign-edit-cancel-delete.md)                   |
| US-2.7  | Vùng, họ và quan hệ kéo theo của kỹ năng                            | EPIC-2 | P0  | 8      | ✅ done  | from W45 | [stories/US-2.7-skill-zones-families-implications.md](stories/US-2.7-skill-zones-families-implications.md)         |
| US-3.1  | Lọc điều kiện cứng và công thức S_cv                                | EPIC-3 | P0  | 5      | ✅ done  | from W44 | [stories/US-3.1-hard-filters-and-scv-formula.md](stories/US-3.1-hard-filters-and-scv-formula.md)                   |
| US-3.2  | Matching Agent chạy hàng loạt                                       | EPIC-3 | P0  | 13     | ✅ done  | from W45 | [stories/US-3.2-batch-matching-agent.md](stories/US-3.2-batch-matching-agent.md)                                   |
| US-3.3  | Shortlist và chọn nguyện vọng                                       | EPIC-3 | P0  | 8      | ✅ done  | from W45 | [stories/US-3.3-shortlist-and-preferences.md](stories/US-3.3-shortlist-and-preferences.md)                         |
| US-3.4  | Mức cạnh tranh và gợi ý ít cạnh tranh                               | EPIC-3 | P1  | 3      | ✅ done  | from W45 | [stories/US-3.4-competition-level-and-suggestions.md](stories/US-3.4-competition-level-and-suggestions.md)         |
| US-3.5  | Hồ sơ kỹ năng chi tiết và khớp kỹ năng bằng code                    | EPIC-3 | P0  | 8      | ✅ done  | from W45 | [stories/US-3.5-skill-evidence-code-matching.md](stories/US-3.5-skill-evidence-code-matching.md)                   |
| US-3.6  | Quy đổi ngoại ngữ CEFR và mức khớp ngành bằng code                  | EPIC-3 | P0  | 5      | ✅ done  | from W45 | [stories/US-3.6-language-cefr-major-match.md](stories/US-3.6-language-cefr-major-match.md)                         |
| US-4.1  | Ma trận đề và Test Generator                                        | EPIC-4 | P0  | 8      | ✅ done  | from W45 | [stories/US-4.1-exam-blueprint-test-generator.md](stories/US-4.1-exam-blueprint-test-generator.md)                 |
| US-4.2  | Validator và khóa ngân hàng câu hỏi                                 | EPIC-4 | P0  | 8      | ✅ done  | from W45 | [stories/US-4.2-validator-and-question-bank-lock.md](stories/US-4.2-validator-and-question-bank-lock.md)           |
| US-4.3  | Phòng thi                                                           | EPIC-4 | P0  | 8      | ✅ done  | from W45 | [stories/US-4.3-exam-room.md](stories/US-4.3-exam-room.md)                                                         |
| US-4.4  | Chấm bài, S_test và S_final                                         | EPIC-4 | P0  | 13     | ✅ done  | from W45 | [stories/US-4.4-grading-stest-sfinal.md](stories/US-4.4-grading-stest-sfinal.md)                                   |
| US-4.5  | Chấm tay câu tự luận được chuyển                                    | EPIC-4 | P0  | 5      | ✅ done  | from W45 | [stories/US-4.5-manual-essay-grading.md](stories/US-4.5-manual-essay-grading.md)                                   |
| US-5.1  | Allocation Engine và property-based test                            | EPIC-5 | P0  | 5      | ✅ done  | from W42 | [stories/US-5.1-allocation-engine-property-tests.md](stories/US-5.1-allocation-engine-property-tests.md)           |
| US-6.4  | Mô phỏng phân bổ so với baseline                                    | EPIC-6 | P1  | 5      | ✅ done   | from W44 | [stories/US-6.4-allocation-simulation-vs-baselines.md](stories/US-6.4-allocation-simulation-vs-baselines.md)       |
| US-4.8  | Câu hỏi xác minh CV và chỉ số tin cậy                               | EPIC-4 | P1  | 8      | ✅ done  | new      | [stories/US-4.8-cv-verification-questions-trust-score.md](stories/US-4.8-cv-verification-questions-trust-score.md) |
| US-2.9  | Thêm nhà cung cấp LLM OpenAI và DeepSeek                            | EPIC-2 | P1  | 5      | ✅ done  | new      | [stories/US-2.9-openai-deepseek-llm-providers.md](stories/US-2.9-openai-deepseek-llm-providers.md)                 |
| US-4.12 | Sửa giao diện ngân hàng câu hỏi: ô độ phủ và đổi phần D thành C     | EPIC-4 | P1  | 3      | ✅ done  | new      | [stories/US-4.12-question-bank-ui-fixes-part-c.md](stories/US-4.12-question-bank-ui-fixes-part-c.md)               |
| US-4.10 | Tách Validator khỏi job sinh câu: AI kiểm câu khi Trung tâm yêu cầu | EPIC-4 | P0  | 8      | ✅ done  | new      | [stories/US-4.10-on-demand-question-validation.md](stories/US-4.10-on-demand-question-validation.md)               |
| US-4.9  | Duyệt mẫu ngân hàng câu hỏi; màn "Duyệt JD" giữ JD đã duyệt         | EPIC-4 | P2  | 2      | ✅ done  | new      | [stories/US-4.9-question-bank-sample-review.md](stories/US-4.9-question-bank-sample-review.md)                     |
| US-4.11 | Tab Ngân hàng câu hỏi: xem toàn bộ câu và loại câu sai              | EPIC-4 | P1  | 5      | ✅ done  | new      | [stories/US-4.11-question-bank-browser-and-rejection.md](stories/US-4.11-question-bank-browser-and-rejection.md)   |
| US-4.13 | Trung tâm và HR tự thêm câu hỏi: điền form hoặc import file         | EPIC-4 | P1  | 8      | ✅ done  | new      | [stories/US-4.13-manual-question-entry-and-import.md](stories/US-4.13-manual-question-entry-and-import.md)         |
| US-5.2  | Vòng phân bổ: dự thảo, điều chỉnh, công bố                          | EPIC-5 | P0  | 8      | ✅ done  | new      | [stories/US-5.2-allocation-round-draft-adjust-publish.md](stories/US-5.2-allocation-round-draft-adjust-publish.md) |
| US-5.3  | HR duyệt danh sách đề cử                                            | EPIC-5 | P0  | 8      | ✅ done  | new      | [stories/US-5.3-hr-nomination-review.md](stories/US-5.3-hr-nomination-review.md)                                   |
| US-5.4 | Phỏng vấn, Dự bị và lời mời thực tập | EPIC-5 | P0 | 8 | ✅ done | new | [stories/US-5.4-interviews-reserve-and-offers.md](stories/US-5.4-interviews-reserve-and-offers.md) |
| US-5.5 | Vòng bổ sung và đóng đợt | EPIC-5 | P0 | 8 | ✅ done | new | [stories/US-5.5-supplementary-rounds-and-campaign-close.md](stories/US-5.5-supplementary-rounds-and-campaign-close.md) |
| US-6.1 | Dashboard đợt | EPIC-6 | P0 | 5 | ✅ done | new | [stories/US-6.1-campaign-dashboard.md](stories/US-6.1-campaign-dashboard.md) |
| US-4.6 | Phúc khảo và báo lỗi câu hỏi | EPIC-4 | P1 | 8 | ✅ done | new | [stories/US-4.6-appeals-and-question-error-reports.md](stories/US-4.6-appeals-and-question-error-reports.md) |
| US-6.5 | Xuất báo cáo đóng đợt | EPIC-6 | P1 | 3 | ✅ done | new | [stories/US-6.5-campaign-close-report-export.md](stories/US-6.5-campaign-close-report-export.md) |
| US-6.3 | Tập gán nhãn và bộ đánh giá AI | EPIC-6 | P1 | 8 | ✅ done | new | [stories/US-6.3-labeled-dataset-and-ai-evals.md](stories/US-6.3-labeled-dataset-and-ai-evals.md) |

> **Convention**: AC + Tasks live inside each story file. This sprint file lists planned
> stories at a glance only. Design + decision docs cross-linked at the bottom.

## Sprint goal recap

Ngày 2026-11-16, người dùng bắt đầu US-2.8 (1 điểm, sửa lỗi tách ra lúc điều tra US-1.8, [CONTEXT D55](../CONTEXT.md)) và chọn đóng luôn W45, W46. Hai sprint này đã qua ngày kết thúc, và W46 *Risks* đã nêu chỗ này: `active_sprint` chỉ trỏ được một sprint. Các story còn `review` chuyển sang đây. Mỗi story chờ một việc của người dùng, ghi ở bảng *Carry-overs to W47* của [W45](sprint-2026-W45.md) và [W46](sprint-2026-W46.md).

**Deliverable cut**: US-2.8 ship 0.25.1.

## Phased plan

1. **US-2.8** (một phiên, vì 1 điểm): sửa `ORDER BY` của `SkillRepository.search`, thêm ca integration, VERSION 0.25.1, đóng W45 và W46, commit.
2. **Người dùng**: kiểm tay, `db:migrate`, `smoke_llm` theo bảng carry-over, rồi chuyển các story sang `done`.
3. **US-4.8** (bắt đầu 2026-11-16, người dùng chọn): phần D và chỉ số tin cậy CV ([CONTEXT D57](../CONTEXT.md)); xong 0.26.0 ngày 2026-11-18, `review`, chờ kiểm tay và `db:migrate` `0040`–`0041`.
4. **US-2.9** (bắt đầu 2026-11-19, người dùng chọn): người dùng không có key Gemini hay Claude, nên thêm nhà cung cấp OpenAI và DeepSeek ([CONTEXT D58](../CONTEXT.md)). v0.27.0, `review`; chờ người dùng chạy với key thật (TASK-2.9.9).
5. **US-5.1** (2026-11-24, người dùng chọn, một phiên): Allocation Engine là hàm thuần, có property-based test; xong 0.32.0, `review`. Người dùng chốt hai điểm phá hòa ([CONTEXT D63](../CONTEXT.md)). Không có migration, không có giao diện để kiểm tay.
6. **Ngân hàng câu hỏi** (lập ngày 2026-11-19 từ phản hồi của người dùng về ngân hàng JD 5, [CONTEXT D60](../CONTEXT.md)): ba story mới ở `backlog`, thứ tự đề xuất [US-4.12](stories/US-4.12-question-bank-ui-fixes-part-c.md) (ô độ phủ, phần D → C; 3 điểm) → [US-4.10](stories/US-4.10-on-demand-question-validation.md) (Validator chạy khi Trung tâm yêu cầu; 8 điểm) → [US-4.11](stories/US-4.11-question-bank-browser-and-rejection.md) (xem toàn bộ câu, loại câu; 5 điểm). US-4.12 bắt đầu 2026-11-19 (người dùng chọn), xong 0.27.1, `review`; chờ người dùng kiểm tay 360 / 768 / 1024 px. US-4.10 làm ngày 2026-11-19, xong 0.28.0, `review`; chờ `/code-review`, `db:migrate` `0043`, `smoke_llm --bank` với key thật và kiểm tay. US-4.11 làm ngày 2026-11-19 → 20, xong 0.30.0, `review`; chờ `/code-review`, `db:migrate` `0045` và kiểm tay AC-2.
7. **US-5.2** (2026-11-24, người dùng chọn, một phiên): vòng phân bổ 1 chạy trên dữ liệu thật, dự thảo, điều chỉnh có lý do, công bố, giải thích kết quả; xong 0.33.0, `review`. Người dùng chốt bốn điểm ([CONTEXT D64](../CONTEXT.md)). Chờ `db:migrate` `0047` và kiểm tay màn *Phân bổ* (1024 px), *Kết quả* (360 px).
8. **US-5.3** (2026-11-24, người dùng chọn, một phiên): HR duyệt đề cử, quyết định có lý do, yêu cầu bổ sung hồ sơ, hạn phản hồi theo ngày làm việc; xong 0.34.0, `review`. Người dùng chốt bốn điểm và tách tóm tắt AI thành [US-5.6](stories/US-5.6-ai-profile-summary-for-hr.md) (`backlog`, [CONTEXT D65](../CONTEXT.md)). Chờ `db:migrate` `0048` và kiểm tay AC-12.
9. **US-5.4** (2026-11-29, người dùng chọn, một phiên): lịch phỏng vấn, kết quả, Dự bị, lời mời có hạn, nhận / từ chối / quá hạn; xong 0.35.0, `review`. Người dùng chốt bốn điểm ([CONTEXT D66](../CONTEXT.md): hạn Dự bị 7 ngày, Q4 hạ ưu tiên, hệ thống tự đưa Dự bị lên Đạt, thông báo chỉ trong app). Chờ `db:migrate` `0049` và kiểm tay AC-12.
10. **US-5.5** (2026-11-29, người dùng chọn, một phiên): mở vòng bổ sung, chạy vòng r với hàng chờ và C_j(r), BR-12 ở DB, BR-16, R_max, đóng đợt; xong 0.36.0, `review`. Người dùng chốt bốn điểm ([CONTEXT D67](../CONTEXT.md)): tách thêm NV + test ngắn thành [US-5.7](stories/US-5.7-supplementary-preferences-and-tests.md) (`backlog`), "đang trong quy trình" tính cả đề cử chờ HR, đóng đợt chặn khi còn hồ sơ chạy và đóng được từ *Phân bổ & HR duyệt*. Chờ `db:migrate` `0050` và kiểm tay AC-9.
11. **US-6.1** (2026-11-29, người dùng chọn, một phiên): dashboard đợt ở trang *Tổng quan* của CENTER (phễu 8 bậc, tỷ lệ lấp đầy, heatmap NV/chỉ tiêu, JD thiếu nguyện vọng); xong 0.37.0, `review`. Người dùng chốt ba điểm ([CONTEXT D68](../CONTEXT.md)): heatmap là bảng tô màu bằng token, chỉ đếm đề cử của vòng đã công bố, dashboard là trang *Tổng quan*. Không có migration; chờ kiểm tay AC-10.
12. **US-4.6** (2026-11-30, người dùng chọn, một phiên): phúc khảo câu tự luận, báo lỗi câu hỏi, loại câu và chấm lại mọi bài có câu đó, giữ NV khỏi *Không đạt ngưỡng* khi còn mục mở; xong 0.38.0, `review`. Người dùng chốt bốn điểm theo đề xuất ([CONTEXT D69](../CONTEXT.md)). Migration `0051`; chờ `db:migrate`, kiểm tay AC-8, AC-9.
13. **US-6.4** (2026-12-01, người dùng chọn, một phiên): mô phỏng DA so với tự do ứng tuyển, tham lam theo cặp và tối ưu toàn cục (OR-Tools) trên 500 SV × 50 JD, quét mức lệch về JD hot; xong 0.40.0, `review`. Người dùng chốt bốn điểm ([CONTEXT D70](../CONTEXT.md)): venv riêng ở `simulation/`, HR chọn một lần C_j hồ sơ, hồ sơ nộp theo tham số `apply_to`, báo hai tỷ lệ lấp đầy. Kết quả tham chiếu ở `simulation/results/`.
14. **US-6.5** (2026-12-02, người dùng chọn, một phiên): báo cáo đóng đợt Excel/PDF (tổng quan và tham số, chỉ số GĐ10, theo JD, theo SV, lý do HR từ chối) và job LLM tổng hợp lý do từ chối; xong 0.41.0, `review`. Người dùng chốt bốn điểm theo đề xuất ([CONTEXT D71](../CONTEXT.md)): mẫu số của các tỷ lệ, view thay tên và MSSV trong ghi chú bằng `[SV]`, bucket `reports` mã hóa và không tự xóa, chỉ đợt `CLOSED` xuất được. Migration `0052`; chờ `db:migrate` và kiểm tay qua API (chưa có giao diện).

## Parked / deferred from W45, W46

- ✅ **Closed**: [W45](sprint-2026-W45.md) (11 story, 0.14.0–0.24.0), [W46](sprint-2026-W46.md) (US-1.8 0.24.1, US-1.10 0.25.0), đóng ngày 2026-11-16.
- ✅ **Done**: mọi story của bảng trên chuyển `done` ngày 2026-12-08, sau khi người dùng merge `dev` vào `main` (PR #54).
- ⏭️ **Not started**: không còn (US-6.4 xong 0.40.0 ngày 2026-12-01).
- 📋 **Backlog**: US-1.9 (phiên giữa các tab). US-4.13 (lập ngày 2026-11-21, [CONTEXT D62](../CONTEXT.md)) xếp vào W47 ngày 2026-11-23, 0.31.0 `review`.

## Risks & dependencies

- **14 story `review` chờ người dùng** — *Impact*: chưa story nào chuyển `done`. US-4.1…US-4.5 và US-1.10 cần migration `0028`…`0039`; kiểm tay trên DB chưa migrate sẽ lỗi. *Mitigation*: chạy `db:migrate` một lần trước khi kiểm tay; làm theo bảng carry-over của W45, W46. *Owner*: @PDTnhah.

## Per-Epic Retrospective

| Epic   | Retro Status | Notes                                        |
| ------ | ------------ | -------------------------------------------- |
| EPIC-1 | optional     | US-1.8, US-1.10 `done`; US-1.9 backlog       |
| EPIC-2 | optional     | US-2.7, US-2.8, US-2.9 `done`; epic đóng     |
| EPIC-3 | optional     | US-3.1…US-3.6 `done`; epic đóng cùng US-3.7 (W50) |
| EPIC-4 | optional     | US-4.1…US-4.6, US-4.8…US-4.13 `done`; US-4.7 backlog |
| EPIC-5 | optional     | US-5.1…US-5.5 `done`; US-5.6, US-5.7 backlog |
| EPIC-6 | optional     | US-6.1, US-6.3, US-6.4, US-6.5 `done`; US-6.2, US-6.6 backlog |

## Retrospective

Đóng ngày 2026-12-08, trễ 16 ngày so với ngày kết thúc (2026-11-22). Sprint gom 32 story, 209 điểm: 14 story chuyển từ W44, W45, W46 và 18 story mới, ship từ 0.25.1 đến 0.41.0. Người dùng merge `dev` vào `main` (PR #54) rồi chuyển cả 32 story sang `done` cùng ngày.

### What went well

- Mỗi story mới chốt điểm mở ở phiên Plan (D57…D71) trước khi code, và ship trong một đến ba phiên.
- EPIC-5 (phân bổ đến đóng đợt) và phần chính của EPIC-6 (dashboard, mô phỏng, báo cáo, bộ đánh giá AI) xong trong sprint.

### What didn't

- Sprint không đóng đúng hạn: W49, W50 phải mở song song, `active_sprint` chỉ trỏ một sprint.
- Story `done` theo quyết định của người dùng khi còn ba việc chạy thật chưa làm, ghi ở ô chưa đánh dấu của story: US-2.9 TASK-2.9.9 và US-4.10 AC-6 (`smoke_llm` với key thật), US-6.3 TASK-6.3.8 (chạy eval trên toàn bộ tập dữ liệu, số liệu cho chương thực nghiệm).

### Followups

- Chạy US-6.3 TASK-6.3.8 trước khi viết chương thực nghiệm của báo cáo.
- Story còn `backlog`: US-1.9, US-4.7, US-5.6, US-5.7, US-6.2, US-6.6.

## Cross-references

- [Story US-2.8](stories/US-2.8-skill-search-empty-query.md): story mới của sprint
- [Sprint W45](sprint-2026-W45.md), [Sprint W46](sprint-2026-W46.md): đã đóng, bảng *Carry-overs to W47*
- [CONTEXT D55](../CONTEXT.md): tách US-2.8 khi điều tra US-1.8
- [CONTEXT D60](../CONTEXT.md): thêm US-4.10, US-4.11, US-4.12
- [CONTEXT D62](../CONTEXT.md): thêm US-4.13
- [README.md](README.md): quy ước sprint
- [STATUS.md](STATUS.md): bảng kanban tự sinh
