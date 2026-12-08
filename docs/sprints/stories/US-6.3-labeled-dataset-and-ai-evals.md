---
id: US-6.3
title: "Tập gán nhãn và bộ đánh giá AI"
epic: EPIC-6
status: done
priority: P1
points: 8
sprint: sprint-2026-W47
version_shipped: 0.39.0
prd_ref: [FR-35]
depends_on: [US-2.3, US-2.4, US-3.2, US-3.5, US-4.2, US-4.4]
assignee:
commit: 7c0186a
created: 2026-10-07
updated: 2026-12-08
external_deps: [labeled_dataset, anthropic_api]
---

## Story refresh — 2026-11-02 (CONTEXT D42)

Verdict kỹ năng, ngoại ngữ và ngành giờ do code tính ([US-3.5](US-3.5-skill-evidence-code-matching.md), [US-3.6](US-3.6-language-cefr-major-match.md)); Matching Agent chỉ chấm tiêu chí dự án. Bộ đánh giá Matching đổi như sau:

- **Verdict kỹ năng của code** so với nhãn chuyên gia theo từng kỹ năng (accuracy, Cohen's kappa ba mức), tách theo kiểu khớp (`EXACT`, `IMPLIED`, `FAMILY`). Kết quả này cho biết họ và quan hệ kéo theo của US-2.7 có giúp hay làm sai.
- **Điểm dự án của LLM** so với nhãn 0–4 (MAE, kappa có trọng số).
- **Xếp hạng S_cv** (Spearman, NDCG@k) như spec gốc.
- **Gợi ý thực nghiệm cho báo cáo (tùy chọn):** ablation trên tập mẫu, so verdict kỹ năng do code với verdict do LLM (chạy `matching/v1` cũ trong `ai-service/evals/`, có chi phí API). Hỏi người dùng trước khi chạy.
- Đổi `matching-rules/v1` hay `language-cefr/v1` cũng phải chạy lại bộ đánh giá, như khi đổi prompt.

## Goal

Có số liệu chất lượng của từng agent (CV Parser, JD Analyzer, Matching, Test Generator + Validator, Grader) trên một tập dữ liệu gán nhãn tay, đủ để chương thực nghiệm chứng minh các agent AI đủ chính xác. Bộ đánh giá cũng là cổng bắt buộc trước khi dùng một phiên bản prompt mới hoặc đổi model (ARCH › *Quản lý prompt*, *Chọn model*): đổi gì cũng chạy lại, so số liệu, rồi mới quyết định.

## Background

FR-35 (P1) yêu cầu bộ đánh giá chất lượng AI theo PRD › *Chỉ số đánh giá hệ thống*:

| Thành phần | Chỉ số | Cách đo |
|---|---|---|
| Phân tích CV/JD | Precision / Recall / F1 theo từng trường | Khoảng 50 CV và 20 JD gán nhãn tay |
| Chấm phù hợp | Spearman, NDCG@k giữa xếp hạng của AI và của người | 2–3 người đánh giá xếp hạng độc lập |
| Sinh đề | Tỷ lệ câu hợp lệ; độ khó thực tế so với nhãn; độ phân biệt | Chuyên gia đánh giá + dữ liệu làm bài thử |
| Chấm tự luận | MAE; Cohen's kappa có trọng số | Bài làm đã có điểm của người chấm |

Dữ liệu đến từ Track B ([sprints/README › Lộ trình](../README.md#lộ-trình)): thu khoảng 50 CV (ẩn danh, có đồng ý) và 20 JD, gán nhãn trường trích xuất ở T1–T5; người đánh giá xếp hạng các cặp CV–JD ở T5–T8; bài làm thử, điểm người chấm và đánh giá chất lượng câu hỏi ở T8–T10. Thiếu dữ liệu thật thì dùng dữ liệu tổng hợp. Vì vậy story có `external_deps: labeled_dataset` (thời gian của người đánh giá, nằm ngoài tầm kiểm soát của dev) và `anthropic_api` (lần chạy thật cần API key và ngân sách). Story chạy ở T9–T10 (W49–W50), làn B, khi các agent ở US-2.3, US-2.4, US-3.2, US-4.2, US-4.4 đã xong.

Ba ràng buộc định hình story. Một: API thật chỉ chạy trong `ai-service/evals/`, khởi động thủ công, không chạy trong CI (AGENTS › *Gọi Claude API*; ARCH › CI). Hai: dữ liệu đánh giá đã ẩn danh, CV thật cần sinh viên đồng ý (NFR-2; ARCH › *Lưu trữ file và thời hạn dữ liệu* cho phép giữ dữ liệu đã ẩn danh để đánh giá mô hình). Ba: kết quả chỉ dùng để hiệu chỉnh cho đợt sau, không đổi trọng số hay prompt của đợt đang chạy (PRD › *Vòng phản hồi*). CONTEXT D10 chọn một model cho mọi agent để có "một bộ đánh giá"; D12 cố định prompt theo phiên bản, nên mỗi số liệu phải gắn với `model` và `prompt_version` mới tái hiện được.

**Lessons applied**: §19 (chặn mạng của pytest: replay đi qua `FixtureProvider`, không client mạng), §31 (fixture khóa theo prompt: replay chỉ chạy được với đúng prompt đã ghi), §47 (CRLF: file dữ liệu mẫu ghi LF, hash tính trên byte).

## Acceptance criteria

- [x] **AC-1** — `ai-service/evals/data/` có manifest (đề xuất `manifest.json`) ghi `dataset_version` và, cho từng mục: `id`, loại (`cv`, `jd`, `cv_jd_ranking`, `essay`, `question_review`), nguồn (`real` / `synthetic`), `consent` (với CV thật), `anonymized`, `sha256` của file. **Given** một file bị sửa mà `dataset_version` không đổi, **When** loader đọc tập dữ liệu, **Then** dừng và báo tên file có hash lệch.
- [x] **AC-2** — **Given** một mục nguồn `real` thiếu `consent: true` hoặc chưa `anonymized`, **When** loader đọc, **Then** dừng với lỗi ghi `id` của mục và không gửi gì cho LLM **And** mục đã đánh dấu ẩn danh mà hàm che PII của US-2.4 vẫn tìm thấy email hoặc số điện thoại thì cũng dừng.
- [x] **AC-3** — **Given** nhãn tay cho các trường của hồ sơ năng lực (CV) và yêu cầu chuẩn hóa (JD), **When** chạy eval cho `cv_parser` và `jd_analyzer`, **Then** báo cáo có Precision, Recall, F1 cho từng trường, kèm trung bình micro và macro **And** trường dạng danh sách (VD kỹ năng) so như tập hợp sau khi chuẩn hóa tên theo danh mục kỹ năng của US-2.5; trường đơn so khớp chính xác sau chuẩn hóa **And** quy tắc đếm TP/FP/FN được in trong báo cáo.
- [x] **AC-4** — **Given** xếp hạng độc lập của 2–3 người đánh giá trên các cặp CV–JD mẫu, **When** chạy eval cho `matching`, **Then** với mỗi JD, AI xếp hạng theo S_cv tính bằng chính hàm S_cv của US-3.1 từ verdict của Matching Agent (không viết lại công thức) **And** báo cáo có Spearman ρ và NDCG@k (k là tham số, đề xuất 3, 5, 10) giữa AI và từng người, giữa AI và xếp hạng trung bình của người **And** có Spearman giữa các người đánh giá với nhau làm mốc trần.
- [x] **AC-5** — **Given** bộ cặp CV / bằng chứng đúng và bịa của US-3.2, **When** chạy eval, **Then** báo cáo có tỷ lệ bằng chứng bịa bị hạ về `NOT_MET` và tỷ lệ bằng chứng đúng bị hạ nhầm (ngưỡng RapidFuzz 85) **And** trên đầu ra thật của Matching Agent, báo cáo tỷ lệ verdict `MET`/`PARTIAL` bị hạ vì trích dẫn không khớp văn bản CV.
- [x] **AC-6** — **Given** ngân hàng câu hỏi đã khóa (US-4.2), đánh giá của chuyên gia trên một mẫu câu và dữ liệu làm bài thử, **When** chạy eval câu hỏi, **Then** báo cáo có: tỷ lệ câu hợp lệ theo chuyên gia; độ đồng thuận giữa kết luận của Validator và của chuyên gia; độ khó thực tế (tỷ lệ làm đúng) theo từng mức khó được gán; độ phân biệt của từng câu trắc nghiệm (đề xuất chỉ số nhóm trên − nhóm dưới, mỗi nhóm 27%).
- [x] **AC-7** — **Given** bài tự luận có điểm của người chấm, **When** chạy eval cho `grader`, **Then** báo cáo có MAE giữa điểm AI và điểm người theo thang của từng câu, Cohen's kappa có trọng số (đề xuất trọng số bậc hai) **And** tỷ lệ bài bị chuyển người chấm theo quy tắc của US-4.4 và độ lệch trung bình giữa hai lần chấm độc lập.
- [x] **AC-8** — Mỗi lần chạy tạo `ai-service/evals/reports/<run_id>/` gồm số liệu dạng JSON và bảng tóm tắt Markdown cho chương thực nghiệm **And** mỗi số liệu ghi kèm `dataset_version`, `model`, `prompt_version` và `effort` của từng agent, commit git, thời điểm chạy, tham số (k, ngưỡng) **And** báo cáo có tổng token và chi phí của lần chạy lấy từ `usage` mà `LLMClient` trả về.
- [x] **AC-9** — Chế độ gọi API thật chỉ chạy khi người dùng bật cờ rõ ràng và có `ANTHROPIC_API_KEY`; **Given** biến môi trường `CI` có giá trị, **When** khởi động chế độ thật, **Then** từ chối chạy **And** mọi lượt gọi đi qua `LLMClient`, `ai-service/evals/` không import SDK `anthropic` trực tiếp **And** lượt có `stop_reason == "refusal"` được ghi là `refused`, đếm riêng, không làm dừng cả lần chạy.
- [x] **AC-10** — Phản hồi của lần chạy thật được ghi lại. **Given** bản ghi của một lần chạy, **When** chạy lại ở chế độ replay, **Then** ra đúng số liệu cũ mà không gọi API. CI chỉ dùng chế độ replay hoặc fixture.
- [x] **AC-11** — Hàm tính chỉ số có unit test trên giá trị biết trước: Spearman của hai xếp hạng trùng nhau = 1, đảo ngược = −1; NDCG trên ví dụ tính tay; kappa có trọng số trên một ví dụ công bố sẵn; P/R/F1 khi tập dự đoán hoặc tập nhãn rỗng có quy ước rõ, không chia cho 0. Đường MAE/kappa chạy được trên fixture Grader của US-4.4.
- [x] **AC-12** — Bộ đánh giá không đổi gì của hệ thống đang chạy: không ghi schema `core`, không sửa file prompt đã có, không đổi `campaigns.config` (PRD › *Vòng phản hồi*) **And** Matching và Grader chỉ nhận dữ liệu đã che PII (`profile_masked`, bài làm không kèm danh tính) theo BR-03.

## Tasks

- [x] **TASK-6.3.1** — Dùng skill `claude-api` trước khi viết code gọi LLM; xác nhận `LLMClient` (US-2.2) có chế độ thật, fixture và ghi lại phản hồi dùng được cho evals (AC: 9, 10)
  - [x] Subtask 6.3.1.1 — Nếu `LLMClient` chưa có chế độ ghi lại (record), thêm vào `ai-service/app/llm/` thay vì viết lớp gọi riêng trong `ai-service/evals/`.
- [x] **TASK-6.3.2** — Định dạng tập dữ liệu và loader có chặn đồng ý, PII (AC: 1, 2)
  - [x] Subtask 6.3.2.1 — `ai-service/evals/data/`: manifest, thư mục con theo loại mục; thống nhất định dạng nhãn với người gán nhãn của Track B trước T5.
  - [x] Subtask 6.3.2.2 — `ai-service/evals/dataset.py`: đọc manifest, kiểm hash, kiểm `consent`/`anonymized`, gọi hàm che PII của `ai-service/app/parsing/` (US-2.4).
  - [ ] Subtask 6.3.2.3 — Hỏi người dùng chỗ lưu file CV thật đã ẩn danh (commit vào git hay để ngoài repo) trước khi thêm file đầu tiên. *(chưa chạy; story chuyển `done` theo quyết định của người dùng ngày 2026-12-08)*
- [x] **TASK-6.3.3** — Thư viện chỉ số và unit test (AC: 11)
  - [x] Subtask 6.3.3.1 — `ai-service/evals/metrics.py`: P/R/F1, Spearman, NDCG@k, MAE, kappa có trọng số, độ phân biệt câu hỏi.
  - [x] Subtask 6.3.3.2 — `ai-service/tests/evals/test_metrics.py`. Hỏi người dùng trước nếu muốn dùng scipy hoặc scikit-learn (không có trong ARCH › Tech stack).
- [x] **TASK-6.3.4** — Eval trích xuất CV và JD (AC: 3, 8)
  - [x] Subtask 6.3.4.1 — `ai-service/evals/extraction.py`: gọi agent `cv_parser` và `jd_analyzer` qua đúng đường code mà worker dùng, so với nhãn, chuẩn hóa kỹ năng bằng `ai-service/app/embedding/` (US-2.5).
- [x] **TASK-6.3.5** — Eval matching và kiểm tra trích dẫn (AC: 4, 5, 12)
  - [x] Subtask 6.3.5.1 — `ai-service/evals/matching.py`: gọi agent `matching` trên `profile_masked`, chạy bước kiểm tra trích dẫn của US-3.2, lấy S_cv từ hàm của US-3.1 (xem Dev notes › Architecture constraints về cách gọi hàm TS).
  - [x] Subtask 6.3.5.2 — Dùng lại bộ test trích dẫn (bằng chứng đúng và bịa) của US-3.2, không tạo bộ thứ hai.
  - [x] Subtask 6.3.5.3 — (Story refresh D42) Verdict code của cặp qua `judgePair` thật; verdict kỹ năng so với nhãn (accuracy, kappa ba mức, theo kiểu khớp) và điểm dự án so với nhãn 0–4 (MAE, kappa trọng số).
- [x] **TASK-6.3.6** — Eval câu hỏi và Grader (AC: 6, 7, 12)
  - [x] Subtask 6.3.6.1 — `ai-service/evals/questions.py`: đọc ngân hàng đã khóa, đánh giá của chuyên gia, dữ liệu làm bài thử.
  - [x] Subtask 6.3.6.2 — `ai-service/evals/grader.py`: chấm 2 lần qua agent `grader`, áp quy tắc chuyển người chấm của US-4.4, so với điểm người; dùng fixture `ai-service/tests/fixtures/grader/` cho test.
- [x] **TASK-6.3.7** — Runner, báo cáo, record/replay (AC: 8, 9, 10)
  - [x] Subtask 6.3.7.1 — `ai-service/evals/run.py`: chọn agent, chế độ (`live` / `replay`), tham số; chặn chế độ `live` khi có biến `CI`.
  - [x] Subtask 6.3.7.2 — Ghi `ai-service/evals/reports/<run_id>/` (JSON + Markdown) kèm siêu dữ liệu ở AC-8.
  - [x] Subtask 6.3.7.3 — `ai-service/tests/evals/test_runner.py`: replay trên bản ghi mẫu, kiểm siêu dữ liệu và việc chặn `CI`.
- [ ] **TASK-6.3.8** — Chạy thật một lần trên toàn bộ tập dữ liệu, lưu báo cáo, viết bảng số liệu cho chương thực nghiệm (AC: 8) *(chưa chạy; story chuyển `done` theo quyết định của người dùng ngày 2026-12-08)*
  - [ ] Subtask 6.3.8.1 — Ghi đường dẫn báo cáo và chi phí thật vào Implementation notes. *(chưa chạy; story chuyển `done` theo quyết định của người dùng ngày 2026-12-08)*

## Dev notes

### Architecture constraints

- [AD-10](../../ARCHITECTURE.md#architecture-decisions): một model `claude-opus-5-5` cho mọi agent, mọi lượt gọi qua `LLMClient`. Bộ đánh giá nhận tham số `model` (mặc định `claude-opus-5-5`) để đo các model rẻ hơn mà ARCH › *Chọn model* gợi ý thử (Sonnet 5.5, Haiku 4.5) trước khi quyết định đổi; không tự đổi model của hệ thống.
- [AD-12](../../ARCHITECTURE.md#architecture-decisions): prompt là file có phiên bản; eval chạy đúng phiên bản được chỉ định và ghi `prompt_version`. Eval cho matching và grader đi qua Message Batches như worker thật, vừa đo đúng đường chạy thật vừa rẻ hơn 50%.
- [AD-2](../../ARCHITECTURE.md#architecture-decisions): xếp hạng của AI dựa trên S_cv do code tính, không phải số do LLM đưa ra.
- [AD-4](../../ARCHITECTURE.md#architecture-decisions), BR-03: Matching và Grader chỉ nhận dữ liệu đã che PII. Eval không ghi `core`.
- AGENTS › *Gọi Claude API*: API thật chỉ chạy trong `ai-service/evals/`, khởi động thủ công; test dùng fixture. ARCH › CI xác nhận: "Bộ đánh giá AI với API thật chạy thủ công khi đổi prompt".
- **Điểm cần hỏi — gọi hàm S_cv viết bằng TypeScript từ Python.** Hàm S_cv nằm ở `apps/api/src/modules/matching/domain/` (US-3.1). Spec không nói Python gọi nó thế nào. Đề xuất dùng chung cách của [US-6.4](US-6.4-allocation-simulation-vs-baselines.md): một script Node chạy trên bản build của `apps/api`, đọc JSON verdict, trả JSON S_cv. Phương án viết lại công thức bằng Python bị loại vì hai bản có thể lệch nhau.
- **Điểm cần hỏi — thư viện thống kê.** ARCH › Tech stack của AI Service không có scipy hay scikit-learn. Tạm tự viết các hàm trong `metrics.py` (đều ngắn) và kiểm bằng giá trị biết trước; muốn dùng thư viện thì hỏi trước.
- **Điểm cần hỏi — chỗ lưu dữ liệu thật.** File CV thật dù đã ẩn danh vẫn là dữ liệu cá nhân có đồng ý (NFR-2). Spec không nói có commit vào git không. Đề xuất: chỉ commit dữ liệu tổng hợp, nhãn và manifest; file từ CV thật để ngoài git (VD bucket MinIO riêng hoặc thư mục bị `.gitignore`), manifest giữ hash để kiểm.
- Chạm Q8: bộ đánh giá là cách đo chất lượng khi cân nhắc đổi nhà cung cấp hay model. Tạm dùng Đề xuất (lớp trừu tượng `LLMClient`, hiện dùng Claude API); hỏi trước khi chốt.
- Chạm Q7: không đánh giá phần C (lập trình), vì MVP chỉ có trắc nghiệm và tự luận theo Đề xuất của Q7.
- Story này không thêm AD mới.

### Cross-story dependencies

- Builds on [US-2.2](US-2.2-llm-client-versioned-prompts.md) — `LLMClient` (chế độ thật/fixture, `usage`, chi phí), quy ước `ai-service/app/prompts/<agent>/v<N>.md`.
- Builds on [US-2.3](US-2.3-jd-analyzer-hr-requirement-confirmation.md) — agent `jd_analyzer`, schema yêu cầu chuẩn hóa.
- Builds on [US-2.4](US-2.4-cv-parser-hidden-text-pii-split.md) — agent `cv_parser`, hàm che PII trong `ai-service/app/parsing/`, bộ CV mẫu `ai-service/tests/fixtures/cv/`.
- Builds on [US-2.5](US-2.5-embeddings-skill-catalog.md) — chuẩn hóa tên kỹ năng theo danh mục (so trường danh sách ở AC-3).
- Builds on [US-3.1](US-3.1-hard-filters-and-scv-formula.md) — hàm tính S_cv.
- Builds on [US-3.2](US-3.2-batch-matching-agent.md) — agent `matching`, bước kiểm tra trích dẫn (RapidFuzz ≥ 85), bộ test bằng chứng đúng và bịa.
- Builds on [US-4.1](US-4.1-exam-blueprint-test-generator.md) và [US-4.2](US-4.2-validator-and-question-bank-lock.md) — ngân hàng câu hỏi đã kiểm định và khóa, kết luận của Validator.
- Builds on [US-4.4](US-4.4-grading-stest-sfinal.md) — agent `grader`, quy tắc chuyển người chấm, fixture `ai-service/tests/fixtures/grader/`.
- Required by mọi phiên bản prompt `v<N+1>` sau này (ARCH › *Quản lý prompt*: đổi prompt thì chạy bộ đánh giá trước khi dùng).
- Required by [US-6.6](US-6.6-demo-data-e2e-load-test.md) — báo cáo phát hành 1.0.0 trích số liệu đánh giá.
- Sibling [US-4.8](US-4.8-cv-verification-questions-trust-score.md) (T9) và [US-4.7](US-4.7-cheating-signals.md) (T10) — cùng làn B; không sửa chung file, nhưng cùng dùng `LLMClient` và `ai-service/tests/fixtures/`.
- Phụ thuộc ngoài: Track B (người gán nhãn, 2–3 người đánh giá là giảng viên/HR, bài làm thử). Tập dữ liệu phải xong trước T9.

### Performance budget

- Không nằm trên đường nóng; epic không đặt ngân sách thời gian cho story này.
- Chi phí mỗi lần chạy thật được đo từ `usage` và ghi vào báo cáo (AC-8). Lần chạy thật cũng xuất hiện trên màn chi phí của [US-6.2](US-6.2-llm-cost-tracking.md) ở nhóm "Không thuộc đợt".
- Chạy lại ở chế độ replay không tốn chi phí API; dùng chế độ này khi chỉ sửa cách tính chỉ số.

### What we explicitly did NOT do

- Không tự hiệu chỉnh α, β, wᵢ hay prompt từ kết quả đánh giá. PRD › *Vòng phản hồi* chỉ cho hiệu chỉnh cho đợt sau, do người quyết định; "học trọng số từ phản hồi HR" là phần *Mở rộng*.
- Không chạy chế độ gọi API thật trong CI.
- Không làm kiểm tra thiên lệch theo nhóm sinh viên (ngành, khoa) nêu ở PRD › *Kiểm soát rủi ro AI (guardrails)*. Epic không giao việc này cho story nào; hỏi người dùng có cần thêm story không.
- Không đo tương quan giữa S_final và quyết định thực tế của HR (PRD › *Vòng phản hồi*). Việc này cần dữ liệu của một đợt thật; epic chưa giao cho story nào.
- Không đánh giá câu hỏi xác minh CV (phần D, US-4.8). PRD › *Chỉ số đánh giá hệ thống* không có chỉ số cho phần này.
- Không làm giao diện web cho kết quả đánh giá; báo cáo là file JSON và Markdown.

### References

- [Source: PRD › Success Criteria (Chỉ số đánh giá hệ thống)](../../PRD.md#success-criteria)
- [Source: PRD › Functional Requirements (FR-35)](../../PRD.md#functional-requirements)
- [Source: PRD › Non-Functional Requirements (NFR-2, NFR-3)](../../PRD.md#non-functional-requirements)
- [Source: PRD › Kiến trúc AI Agent (Kiểm soát rủi ro AI, Vòng phản hồi); Cơ chế chấm điểm; GĐ5, GĐ6](../../PRD.md)
- [Source: ARCHITECTURE › AI Service và các AI Agent (Pipeline từng agent, Quản lý prompt)](../../ARCHITECTURE.md#component-architecture)
- [Source: ARCHITECTURE › LLM usage and cost (Chọn model)](../../ARCHITECTURE.md#llm-usage-and-cost)
- [Source: ARCHITECTURE › Testing strategy (Đánh giá AI)](../../ARCHITECTURE.md#testing-strategy)
- [Source: ARCHITECTURE › Project structure (`ai-service/evals/`)](../../ARCHITECTURE.md#project-structure)
- [Source: sprints/README › Lộ trình (Track B)](../README.md#lộ-trình)
- [Source: CONTEXT D10, D12, D20](../../CONTEXT.md)
- [Source: EPIC-6](../epics/EPIC-6.md)

## Verification commands

Lệnh chạy cụ thể sẽ điền khi US-1.1 tạo script (AGENTS › Lệnh). Bảng dưới ghi file test và tên case. Mọi test ở đây chạy bằng fixture hoặc replay, không gọi API thật.

| AC | Command |
|---|---|
| AC-1 | `ai-service/tests/evals/test_dataset.py` › `test_hash_mismatch_without_version_bump_stops_loader` |
| AC-2 | `ai-service/tests/evals/test_dataset.py` › `test_nfr2_real_cv_without_consent_is_rejected`; `test_br03_anonymized_item_with_email_is_rejected` |
| AC-3 | `ai-service/tests/evals/test_extraction.py` › `test_gd2_field_level_prf1_with_skill_normalization` |
| AC-4 | `ai-service/tests/evals/test_matching_eval.py` › `test_gd3_ranking_uses_scv_from_ts_formula`; `test_gd3_spearman_ndcg_against_each_rater` |
| AC-5 | `ai-service/tests/evals/test_matching_eval.py` › `test_gd3_fabricated_evidence_demoted_rate` |
| AC-6 | `ai-service/tests/evals/test_questions.py` › `test_gd5_validity_difficulty_discrimination` |
| AC-7 | `ai-service/tests/evals/test_grader_eval.py` › `test_gd6_mae_weighted_kappa_on_grader_fixture` |
| AC-8 | `ai-service/tests/evals/test_runner.py` › `test_report_contains_model_prompt_version_dataset_version` |
| AC-9 | `ai-service/tests/evals/test_runner.py` › `test_live_mode_refused_when_ci_set`; `test_refusal_counted_not_fatal`; `rg -n "^\s*(import anthropic\|from anthropic)" ai-service/evals` không trả dòng nào |
| AC-10 | `ai-service/tests/evals/test_runner.py` › `test_replay_reproduces_recorded_metrics_without_api` |
| AC-11 | `ai-service/tests/evals/test_metrics.py` (toàn bộ file) |
| AC-12 | `ai-service/tests/evals/test_matching_eval.py` › `test_br03_matching_eval_reads_profile_masked_only`; `git diff --stat main -- ai-service/app/prompts` chỉ có file mới, không sửa file cũ |
| Story refresh (D42) | `test_matching_eval.py` › `test_d42_code_skill_verdicts_and_project_score_against_expert_labels`; `test_d42_skill_verdicts_split_by_match_kind`; `test_gd3_an_ineligible_candidate_is_not_sent_and_ranks_last`; `test_gd3_real_typescript_verdicts_and_scv_order_the_candidates` (cầu nối Node thật) |

## Changelog entry

### Added
- Bộ đánh giá AI trong `ai-service/evals/` (FR-35): P/R/F1 theo trường cho CV Parser và JD Analyzer; verdict kỹ năng của code và điểm dự án so với nhãn chuyên gia, Spearman, NDCG@k cho Matching; tỷ lệ câu hợp lệ, độ khó thực tế, độ phân biệt cho ngân hàng câu hỏi; MAE và kappa có trọng số cho Grader.
- Tập dữ liệu gán nhãn có manifest, phiên bản và hash; loader chặn CV thật chưa có đồng ý hoặc chưa ẩn danh.
- Báo cáo mỗi lần chạy ghi `model`, `prompt_version`, phiên bản tập dữ liệu và chi phí; chạy lại ở chế độ replay không gọi API. Chế độ gọi API thật chỉ chạy thủ công, bị chặn trong CI.

**Commit**: `7c0186a`

## Implementation notes

Ba điểm "cần hỏi" của Dev notes chưa được người dùng trả lời; code theo **Đề xuất** của chính story, đổi được mà không đụng chỗ khác:

- **Hàm TS từ Python**: `evals/domain_bridge.mjs` chạy trên bản build `apps/api/dist` (cần `pnpm --filter @srm/api build`), nhận JSON trên stdin, trả JSON; `evals/domain_bridge.py` là lớp bọc (`NodeDomainBridge`). Gọi `judgePair` (điều kiện cứng và mọi verdict code của cặp, như `RunMatchingService`), `pairScv` (S_cv của US-3.1), `RULES_VERSION` và `decideNeedsHuman` (luật chuyển người chấm của US-4.4), không chép logic sang Python. Taxonomy dựng từ danh mục của tập dữ liệu (`family`, `implies` tùy chọn) bằng `skillMatchKey`, `zoneOf`, `implicationClosure` của backend. Bản `decideNeedsHuman` chạy với θ_test rất xa nên **không có NEAR_THRESHOLD** (luật đó xét cả phiên); báo cáo nói rõ.
- **Thư viện thống kê**: tự viết ở `evals/metrics.py` (không thêm scipy/scikit-learn), kiểm bằng giá trị biết trước (ví dụ NDCG của Wikipedia, kappa 0,4 công bố, ví dụ tay cho kappa trọng số).
- **Chỗ lưu dữ liệu thật**: repo chỉ commit dữ liệu tổng hợp (`evals/data/`). `--data <thư mục>` trỏ tới thư mục ngoài git có `manifest.json` riêng cho CV thật đã ẩn danh. **Chưa hỏi người dùng** (Subtask 6.3.2.3) vì chưa có file thật nào.

Quyết định khác:
- **Ghi/phát lại** = `RecordingProvider` (`app/llm/providers/recording_provider.py`, thêm mới): bọc provider thật, ghi phản hồi đúng định dạng fixture; phát lại bằng `FixtureProvider` có sẵn. Chạy thật ghi vào `reports/<run_id>/recording/`; `--replay <run_id>` đọc lại, ra đúng `metrics` cũ. Giá khi phát lại tính theo `DEFAULT_PRICES`, không theo `LLM_PRICING` của lần chạy gốc.
- **Nhà cung cấp**: story viết cho Claude, nhưng AGENTS › *Gọi LLM* nay có bốn nhà cung cấp (CONTEXT D58). Chế độ thật dùng `LLM_PROVIDER` hiện hành và đòi key của nó (không riêng `ANTHROPIC_API_KEY`); `--model` đo model khác mà không đổi hệ thống.
- **Đi qua đường code của worker**: CV Parser, JD Analyzer gọi đúng lớp `CvParser`, `JdAnalyzer` với file là văn bản trong tập dữ liệu và đồ giả trong bộ nhớ (`evals/support.py`). Matching, Grader dùng `MatchingAgent._render` và `EssayGrader.requests` (prompt giống worker) rồi gọi `LLMClient.generate` từng lượt, **không qua Message Batches** (đo chất lượng, không đo đường chạy; bỏ giảm giá 50%). Chuẩn hóa kỹ năng chỉ khớp tên/alias theo danh mục (`skill-catalogue.json`), không nạp model embedding.
- **Ca không có đáp án** (từ chối, sai schema): không dừng lần chạy; CV/JD tính mọi nhãn là FN, Matching bỏ ứng viên khỏi mọi xếp hạng của JD đó, Grader coi lượt chấm là hỏng (AI_FAILED, chuyển người). Quy tắc đếm in trong báo cáo (AC-3).
- **AC-5, trích dẫn**: D46 giữ điểm dự án dù trích dẫn không khớp, nên "verdict bị hạ" ở đầu ra thật là tỷ lệ trích dẫn/cặp **sẽ** bị hạ nếu bỏ ngoại lệ đó. Bộ trích dẫn đúng và bịa của US-3.2 lấy từ `tests/agents/matching/matching_support.py` bằng `importlib` (không có bộ thứ hai), cộng `genuine_quotes`/`fabricated_quotes` tùy chọn của từng ứng viên trong tập dữ liệu.
- **Câu hỏi (AC-6)**: không gọi LLM; kết luận của Validator là dữ liệu của mục `question_review`.
- **Matching theo Story refresh (phiên 3)**: `criteria` không còn viết tay trong dữ liệu (bộ mẫu cũ còn trái schema, VD `EXACT` với `tier 0`); người gán nhãn chỉ cho `student`, `ref_date`, xếp hạng và nhãn tùy chọn `labels.skills` (verdict theo tên kỹ năng của JD), `labels.project_score` (0–4), kiểm trước mọi lượt gọi. Cặp trượt điều kiện cứng không gửi agent (như lần chạy thật) và xếp cuối, đồng hạng. Bộ mẫu lên `sample-synthetic.2`, có đủ ca `EXACT`, `IMPLIED` (Java qua Spring Boot), `FAMILY` (PostgreSQL qua MySQL).
- `.gitignore` chặn `evals/reports/*/recording/` (phản hồi model trích văn bản CV); `report.json`, `summary.md` vẫn commit được.
- Ghi `pythonpath = ["."]` vào `pyproject.toml` để test import `evals`.
- **Replay khớp lần chạy thật**: `RecordingProvider` trả lại phản hồi đã ghi cho yêu cầu trùng (usage 0) và ghi cả lượt gọi lỗi (`{"error": ...}`, `FixtureProvider` ném lại `ProviderCallError`); replay thiếu phản hồi thì dừng, không đếm thành ca lỗi. Tham số, dữ liệu matching/essay và cầu nối Node kiểm trước lượt gọi đầu tiên; lỗi giữa chừng vẫn ghi `report.json` kèm `error` để replay được.
- Trường trích xuất không ca nào gán nhãn hay dự đoán thì không có điểm và không vào trung bình macro.
- **Chưa làm**: TASK-6.3.8 (chạy thật một lần, lưu báo cáo, bảng số liệu). Cần `external_deps`: tập gán nhãn thật của Track B, 2–3 người xếp hạng, API key và ngân sách. Làm xong thì ghi đường dẫn báo cáo và chi phí thật vào đây rồi mới chuyển story sang `done`. Bộ ablation tùy chọn (verdict kỹ năng code so với LLM, Story refresh D42) chưa làm; hỏi người dùng trước khi chạy vì có chi phí API.

Lessons: §49 — rewind xóa file tạo bằng Write nhưng giữ file tạo bằng Bash; cách khôi phục từ transcript.

## Files modified

- `ai-service/evals/` (mới): bộ đánh giá, cầu nối Node, `data/` bộ mẫu tổng hợp.
- `ai-service/app/llm/providers/`: `RecordingProvider` (mới), `FixtureProvider` phát lại lượt gọi lỗi; `ai-service/pyproject.toml` (`pythonpath`).
- `ai-service/tests/evals/` (mới).
- Tài liệu, cấu hình: story này, CHANGELOG, VERSION, AGENTS (*Mẫu có sẵn*), LESSONS §49; `.gitignore`, `.gitattributes`.

## Cross-references

- [PRD FR-35](../../PRD.md#functional-requirements)
- [PRD › Success Criteria](../../PRD.md#success-criteria)
- [Epic EPIC-6](../epics/EPIC-6.md)
- [CHANGELOG](../../CHANGELOG.md)
- [CONTEXT D10, D12](../../CONTEXT.md)
- [US-6.4 — Mô phỏng phân bổ so với baseline](US-6.4-allocation-simulation-vs-baselines.md)
