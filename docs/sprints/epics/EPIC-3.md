---
id: EPIC-3
title: "Chấm phù hợp và chọn nguyện vọng"
status: backlog
prd_ref:
  - FR-14
  - FR-15
  - FR-16
  - FR-17
  - FR-40
arch_ref:
  - AD-2
  - AD-12
  - AD-15
created: 2026-10-07
updated: 2026-11-02
---

## Goal

Sinh viên thấy shortlist có giải thích (S_cv, bằng chứng, kỹ năng còn thiếu, gợi ý cải thiện) và chọn được tối đa N_NV nguyện vọng. Khi chọn, SV thấy mức cạnh tranh để hồ sơ không dồn vào vài công ty. Kỹ năng, kỹ năng mềm, ngoại ngữ và ngành được khớp bằng code có quy đổi chuẩn: bậc bằng chứng, họ và quan hệ kéo theo, CEFR. Vì vậy SV và Trung tâm biết chính xác vì sao một CV phù hợp hay không phù hợp với một JD ([CONTEXT D42](../../CONTEXT.md)).

## Overview

### Business context

Sau EPIC-2, hồ sơ năng lực và yêu cầu JD đã được xác nhận nhưng chưa được so với nhau. EPIC-3 phủ GĐ3 (chấm độ phù hợp) và GĐ4 (chọn nguyện vọng).
- Theo AD-2, code tính S_cv, nên đổi trọng số không phải gọi lại LLM.
- Theo AD-15 ([CONTEXT D42](../../CONTEXT.md)), code lọc điều kiện cứng và khớp kỹ năng, ngoại ngữ, ngành.
- LLM chỉ đánh giá tiêu chí dự án/kinh nghiệm kèm bằng chứng, rồi viết nhận xét; code kiểm tra trích dẫn.

Epic này **không** tính S_test hay S_final và không phân bổ. Các phần đó thuộc [EPIC-4](EPIC-4.md) và [EPIC-5](EPIC-5.md). Kết quả của EPIC-3 là `match_results`, shortlist và danh sách `preferences` có thứ tự. Cũng ở đây bảng chuyển trạng thái đầy đủ của hồ sơ ứng tuyển (PRD › *Vòng đời trạng thái*) được đưa vào `packages/shared/states`.

### Feature pillars

| # | Pillar | Stories | Purpose |
|---|---|---|---|
| 1 | **Chấm tất định** | US-3.1, US-3.5, US-3.6 | Lọc điều kiện cứng và công thức S_cv; bậc bằng chứng và khớp kỹ năng (cả kỹ năng mềm) theo taxonomy; quy đổi ngoại ngữ CEFR; mức khớp ngành; độ phủ theo vùng, `skill_fit` |
| 2 | **Matching Agent** | US-3.2 | Lượt chấm hai bước: phần code cho mọi cặp, top-M theo `skill_fit`; LLM chấm dự án và viết nhận xét bằng Batches + prompt caching, kiểm tra trích dẫn |
| 3 | **Shortlist và nguyện vọng** | US-3.3 | Shortlist có giải thích, chọn và sắp NV, khóa khi hết hạn, vòng đời hồ sơ ứng tuyển |
| 4 | **Chống dồn hồ sơ** | US-3.4 | Mức cạnh tranh theo thời gian thực, gợi ý ít cạnh tranh, báo JD thiếu NV |

### Schedule and dependencies

| Story | Điểm | Tuần | Làn | Phụ thuộc |
|---|---|---|---|---|
| US-3.1 | 5 | T5 (W45), làm sớm ở W44 | A | US-2.3, US-1.4 |
| US-3.5 | 8 | T6 (W46) | A (+ B: prompt `cv_parser/v2`) | US-2.7, US-3.1 |
| US-3.6 | 5 | T5–T6 (W45–W46) | A (+ B: prompt `jd_analyzer/v2`) | US-3.1, US-2.3 |
| US-3.2 | 13 | T5 (W45) | A + B | US-2.2, US-2.5, US-2.6, US-3.1, US-3.5, US-3.6 |
| US-3.3 | 8 | T8 (W48) | A | US-3.2, US-1.4, US-3.5 |
| US-3.4 | 3 | T8 (W48) | A | US-3.3, US-1.7 |
| US-3.7 | 13 | W50 | A | US-3.3, US-3.4, US-3.2 |

### Out of scope

- **S_test, S_final** — thuộc [EPIC-4](EPIC-4.md) (US-4.4). **Quy tắc phá hòa** — hàm so sánh thuộc [EPIC-5](EPIC-5.md) (US-5.1); US-4.4 chỉ cung cấp dữ liệu ([CONTEXT D53](../../CONTEXT.md)).
- **Thêm NV ở vòng bổ sung** — thuộc [EPIC-5](EPIC-5.md) (US-5.5); dùng lại màn chọn NV của US-3.3.
- **Báo cáo tỷ lệ NV/chỉ tiêu trên dashboard** — thuộc [EPIC-6](EPIC-6.md) (US-6.1). US-3.4 chỉ gửi cảnh báo cho Trung tâm.

## FR Coverage

| FR | Story | Status |
|----|-------|--------|
| FR-14 | US-3.1, US-3.2 | 🚧 in-progress |
| FR-15 | US-3.3 | 📋 backlog |
| FR-16 | US-3.3 | 📋 backlog |
| FR-17 | US-3.4 | 📋 backlog |
| FR-40 | US-3.5, US-3.6 | 🚧 in-progress |

## AD Coverage

| AD | Title | Story |
|----|-------|-------|
| AD-2 | LLM không ra quyết định; code tính S_cv | US-3.1, US-3.2 |
| AD-12 | Message Batches + prompt caching cho tác vụ hàng loạt | US-3.2 |
| AD-15 | Khớp kỹ năng, ngoại ngữ, ngành bằng code theo taxonomy | US-3.5, US-3.6, US-3.2 |

## Stories

| ID | Title | Goal | Status | Version |
|---|---|---|---|---|
| US-3.1 | Lọc điều kiện cứng và công thức S_cv | Điều kiện cứng và S_cv được tính bằng hàm thuần có unit test | 👀 review | — |
| US-3.2 | Matching Agent chạy hàng loạt | Mọi cặp SV × JD hợp lệ có điểm tiêu chí, bằng chứng đã kiểm tra và S_cv | 👀 review | 0.17.0 |
| US-3.3 | Shortlist và chọn nguyện vọng | SV xem shortlist có giải thích và sắp tối đa N_NV nguyện vọng | 👀 review | 0.18.0 |
| US-3.4 | Mức cạnh tranh và gợi ý ít cạnh tranh | SV thấy mức cạnh tranh khi chọn NV; Trung tâm biết JD thiếu NV | 👀 review | 0.19.0 |
| US-3.5 | Hồ sơ kỹ năng chi tiết và khớp kỹ năng bằng code | Mỗi kỹ năng của JD có verdict do code tính kèm kiểu khớp, bậc, nguồn trong CV | 👀 review | — |
| US-3.6 | Quy đổi ngoại ngữ CEFR và mức khớp ngành bằng code | Chứng chỉ khác loại so theo CEFR; tiêu chí ngoại ngữ và ngành do code chấm | 👀 review | 0.16.0 |
| US-3.7 | Xem mọi JD của đợt và chọn nguyện vọng tự do | SV xem mọi JD và file gốc, chọn NV ở mọi JD; cặp được chọn được chấm bổ sung ([CONTEXT D73](../../CONTEXT.md)) | 🚧 in-progress | — |

## Object map & user-story interactions

### US ↔ entity / subsystem matrix

| US | Primary entity / subsystem | FR |
|---|---|---|
| US-3.1 | `apps/api/src/modules/matching/domain/` | FR-14 |
| US-3.2 | agent `matching`; queue `ai.match.run`; `match_results` | FR-14 |
| US-3.3 | `preferences`; `packages/shared/states` (hồ sơ ứng tuyển); `apps/web/src/features/student/` | FR-15, FR-16 |
| US-3.4 | Redis `competition:{jdId}`; SSE | FR-17 |
| US-3.5 | `matching/domain/` (`skill-evidence`, `skill-match`, `soft-skill-signals`, `zone-profile`, `skill-fit`); `MatchSkillVerdict`; prompt `cv_parser/v2` | FR-40 |
| US-3.6 | `matching/domain/` (`language-cefr`, `language-score`, `major-match`); `JdRequirements.preferred_languages`; `packages/shared/contracts/languages.ts`, `schemas/majors.ts`; prompt `jd_analyzer/v2` | FR-40 |
| US-3.7 | `shortlist-view`, `match-plan`, `match_results` (CHECK), tác vụ quét `preference-scoring`; `allocation/domain/eligibility.ts`; `apps/web/src/features/student/preferences/` | FR-14, FR-15, FR-16 |

## Cross-cutting invariants

- **LLM không tính điểm tổng (AD-2, BR-13):** LLM trả verdict từng tiêu chí; S_cv = Σ wᵢ·sᵢ do code tính theo PRD › *Điểm phù hợp CV–JD (S_cv)*. Thực thi ở US-3.1; unit test công thức.
- **Bằng chứng phải có thật (AGENTS › Nguyên tắc 5):**
  - Verdict kỹ năng, ngoại ngữ do code tính lấy bằng chứng từ chính trường của CV. Thực thi ở US-3.5, US-3.6.
  - Trích dẫn của LLM ở tiêu chí dự án được so với văn bản CV (RapidFuzz ≥ 85) và lưu ở `evidence_check`; tạm chưa hạ điểm ([CONTEXT D46](../../CONTEXT.md)). Thực thi ở US-3.2; test với bằng chứng bịa.
- **Khớp kỹ năng, ngoại ngữ, ngành không dùng LLM (AD-15):** hàm thuần trong `matching/domain/`, có property test tính đơn điệu và tất định; bộ luật có phiên bản (`matching-rules/v1`, `language-cefr/v1`) lưu kèm kết quả. Thực thi ở US-3.5, US-3.6.
- **Matching chỉ nhận `profile_masked` (BR-03):** đọc qua view che PII. Thực thi ở US-3.2.
- **Kết quả không bị chấm lại khi không có gì đổi:** `match_results` unique theo (cv_id, jd_id, cv_version, jd_version, rules_version, prompt_version). Thực thi ở US-3.2.
- **Chỉ chọn NV từ shortlist, tối đa N_NV (BR-04):** kiểm tra ở service và ràng buộc DB `unique(campaign_id, student_id, rank)`, `unique(student_id, jd_id)`. Thực thi ở US-3.3.
- **Mức cạnh tranh không dùng LLM** (ARCH › *Những chỗ cố ý KHÔNG dùng LLM*). Thực thi ở US-3.4.
- **SV chỉ thấy điểm của mình** (PRD › Personas). Thực thi ở US-3.3; test IDOR.

## Cross-story testing requirements

| Pattern | Stories that apply | Shared infra |
|---|---|---|
| **Fixture kết quả Message Batches** | US-3.2, US-4.4 | fixture batch trong `ai-service/tests/fixtures/batches/` (US-3.2) |
| **Bộ test kiểm tra trích dẫn** | US-3.2, US-6.3 | cặp CV/bằng chứng đúng và bịa (US-3.2) |
| **Bảng chuyển trạng thái hồ sơ ứng tuyển** | US-3.3, EPIC-4, EPIC-5 | unit test bảng chuyển trong `packages/shared/states` (US-3.3) |

## Performance budgets & invariants

| Concern | Budget | Story | Rationale |
|---|---|---|---|
| **Chấm phù hợp hàng loạt** | 500 SV × 50 JD chạy nền xong trong vài giờ (NFR-7) | US-3.2 | Batches có thể mất đến 24 giờ; lọc top-M theo `skill_fit` để giảm số cặp gửi LLM |
| **Phần code của lượt chấm** | 25 000 cặp tính xong trong vài giây đến vài phút, không gọi mạng | US-3.5, US-3.6 | Hàm thuần; taxonomy và quy đổi ngoại ngữ đọc một lần cho mỗi SV, mỗi JD |
| **Ngưỡng trích dẫn** | RapidFuzz ≥ 85 | US-3.2 | PRD › *Điểm phù hợp CV–JD (S_cv)* |
| **Chi phí matching** | ~115 USD cho 500 SV (top-10 JD/SV) | US-3.2 | ARCH › *Ước tính chi phí (thô)*; đo lại bằng `ai.llm_calls` |

## Acceptance criteria (propagated from stories)

- [ ] Cặp không đạt điều kiện cứng có lý do; S_cv tính đúng theo bảng trọng số (US-3.1)
- [ ] Trung tâm chạy chấm phù hợp; mọi cặp hợp lệ có điểm tiêu chí, bằng chứng đã kiểm tra, S_cv; trích dẫn bịa ở tiêu chí dự án bị hạ điểm (US-3.2)
- [ ] Mỗi kỹ năng của JD có verdict do code tính kèm kiểu khớp (đúng, kéo theo, cùng họ), bậc T0–T4 và nguồn trong CV; kỹ năng mềm có bậc theo tín hiệu (US-3.5)
- [ ] Chứng chỉ khác loại cùng ngôn ngữ được so theo CEFR ở cả điều kiện cứng và điểm; tiêu chí ngoại ngữ, ngành do code chấm (US-3.6)
- [ ] SV xem shortlist có giải thích; chọn và sắp tối đa N_NV NV; danh sách bị khóa khi hết hạn (US-3.3)
- [ ] SV thấy mức cạnh tranh cập nhật thời gian thực và gợi ý "phù hợp – ít cạnh tranh"; Trung tâm được báo các JD có NV/chỉ tiêu < 1 (US-3.4)
