# Báo cáo phần AI Service — Smart Recruit Match

| | |
|---|---|
| Ngày báo cáo | 11/12/2026 |
| Phiên bản hệ thống | 0.45.0 |
| Phạm vi | Chỉ phần AI: `ai-service/` và những chỗ Core Backend (`apps/api`) gửi job AI, nhận kết quả |
| Mục đích | (1) Hệ thống AI chạy ở đâu, code nằm ở file nào; (2) dữ liệu CV–JD thật dùng để làm gì; (3) câu hỏi cần hỏi giáo viên hướng dẫn |

## Tóm tắt

- **10 loại job AI** chạy trong một tiến trình `ai-worker` (Python, FastStream). Core Backend gửi job qua RabbitMQ, AI Service trả kết quả qua queue `ai.results`. Không có chỗ nào web gọi LLM trực tiếp.
- **8 job gọi LLM ngay** (CV, JD, kỹ năng mới, sinh câu hỏi, kiểm câu hỏi, câu hỏi xác minh CV, đối chiếu câu trả lời, tóm tắt lý do từ chối). **2 job dùng Batch API** của nhà cung cấp, tức gửi một lô rồi chờ kết quả (chấm phù hợp CV–JD, chấm tự luận): rẻ hơn 50% nhưng có thể mất tới 24–48 giờ.
- **LLM không tính điểm và không ra quyết định.** LLM chỉ trích xuất dữ liệu, chấm từng tiêu chí, viết nhận xét. Code tính S_cv, S_test, S_final, quyết định chuyển bài sang người chấm, và phân bổ.
- **Bộ đánh giá đã có code nhưng chưa có dữ liệu thật.** Bộ đánh giá nằm ở `ai-service/evals/` (US-6.3). Hiện chỉ có dữ liệu tổng hợp: 2 CV, 2 JD, 1 bộ xếp hạng 3 ứng viên, 1 bộ bài tự luận. Chưa chạy lần đo thật nào (TASK-6.3.8). Dữ liệu CV–JD thật sẽ dùng để đo chất lượng từng agent, sửa prompt dựa trên lỗi đo được, và chỉnh các ngưỡng do code đặt ([mục 5](#5-dữ-liệu-cvjd-thật-dùng-để-làm-gì)).
- **Hiệu năng chưa đo trên API thật.** Chưa thấy số p95 của bước phân tích CV (NFR-6: dưới 30 giây) được ghi lại. Ước tính chi phí trong ARCHITECTURE vẫn dựa trên số token giả định. Kiểm thử tải (US-6.6) còn trong backlog.

---

## 1. AI nằm ở đâu trong hệ thống

```mermaid
flowchart LR
    Web[Web React] -->|HTTP| API[Core Backend NestJS]
    API -->|"job: chỉ ID (ai.cv.parse, ai.match.run, ...)"| MQ[(RabbitMQ)]
    MQ --> W[ai-worker Python FastStream]
    W -->|đọc view đã che PII core.v_ai_*| PG[(PostgreSQL)]
    W -->|"ghi schema ai: jobs, llm_calls, llm_batches, embeddings"| PG
    W -->|đọc file CV/JD, ghi log prompt| S3[(MinIO)]
    W -->|structured output| LLM[LLM API: Gemini / Claude / OpenAI / DeepSeek]
    W -->|ai.results| MQ
    MQ --> API
    API -->|ghi schema core, chuyển trạng thái| PG
```

- **`ai-worker`** ([app/worker.py](../ai-service/app/worker.py)): tiến trình làm mọi việc AI. Lúc khởi động, nó dựng `LLMClient`, nạp prompt, nạp mô hình embedding `BAAI/bge-m3` và embed danh mục kỹ năng. Sau đó nó nghe 10 queue job và chạy bộ poll batch (*batch poller*) ở nền. Có thể chạy nhiều bản: `docker compose ... --scale ai-worker=N`.
- **`ai-api`** ([app/main.py](../ai-service/app/main.py)): FastAPI, hiện chỉ có `GET /health`.
- **Ranh giới:** AI Service chỉ đọc `core` qua view đã che PII và chỉ ghi schema `ai` (AD-4). Mọi thay đổi trạng thái nghiệp vụ do Core Backend làm, sau khi nhận `ai.results`.
- **Phía Core Backend:** mọi job đi qua module [aigateway](../apps/api/src/modules/aigateway/).
    - [ai-gateway.service.ts](../apps/api/src/modules/aigateway/application/ai-gateway.service.ts): `dispatch(type, input, jobId)` kiểm payload bằng Zod rồi publish (persistent, chờ broker xác nhận).
    - [ai-results.consumer.ts](../apps/api/src/modules/aigateway/infrastructure/ai-results.consumer.ts): nghe `ai.results`, kiểm bằng Zod, phát sự kiện `ai.result.<TYPE>` cho module sở hữu.
    - [events.ts](../apps/api/src/modules/aigateway/domain/events.ts): tên sự kiện của từng loại job.

## 2. Mười loại job AI và file code tương ứng

### 2.1. Khi nào chạy, ai gửi, agent nào xử lý

| Job | GĐ | Khi nào chạy | Backend gửi job (file) | Queue | Agent trong `ai-service` | Prompt đang dùng | Effort | Kiểu gọi |
|---|---|---|---|---|---|---|---|---|
| `JD_ANALYZE` | 1 | HR gửi JD (sự kiện `JD_SUBMITTED`) | [company/application/jd-analysis.service.ts](../apps/api/src/modules/company/application/jd-analysis.service.ts) | `ai.jd.analyze` | [agents/jd_analyzer/agent.py](../ai-service/app/agents/jd_analyzer/agent.py) | `jd_analyzer/v2` | low | Gọi ngay, 1 lượt |
| `QUESTIONS_GENERATE` | 1 | JD được duyệt (`JD_APPROVED`), hoặc Trung tâm bấm sinh bù | [assessment/application/question-bank.service.ts](../apps/api/src/modules/assessment/application/question-bank.service.ts) | `ai.questions.generate` | [agents/test_generator/agent.py](../ai-service/app/agents/test_generator/agent.py) (+ `tools.py`, `drafts.py`) | `test_generator/v4` | high | Gọi ngay, nhiều vòng do code điều khiển |
| `QUESTIONS_VALIDATE` | 1 | Trung tâm bấm "Kiểm câu bằng AI" | như trên | `ai.questions.validate` | [agents/validator/](../ai-service/app/agents/validator/) (`agent.py`, `job.py`, `verdict.py`) | `validator/v1` | high | Gọi ngay, theo nhóm câu |
| `CV_PARSE` | 2 | SV nộp CV (`CV_SUBMITTED`) | [student/application/cv-analysis.service.ts](../apps/api/src/modules/student/application/cv-analysis.service.ts) | `ai.cv.parse` | [agents/cv_parser/agent.py](../ai-service/app/agents/cv_parser/agent.py) | `cv_parser/v2` | low | Gọi ngay, 1 lượt; **SV đang chờ** |
| `SKILL_NORMALIZE` | 2 | Có kỹ năng chưa có trong danh mục (từ CV hoặc JD) | [skills/application/new-skills.service.ts](../apps/api/src/modules/skills/application/new-skills.service.ts) | `ai.skills.normalize` | [agents/skill_normalizer/agent.py](../ai-service/app/agents/skill_normalizer/agent.py) | `skill_normalizer/v1` | low | Gọi ngay; lô 1–50 kỹ năng |
| `MATCH` | 3 | Trung tâm chạy chấm phù hợp, hoặc hết hạn nộp CV | [matching/application/run-matching.service.ts](../apps/api/src/modules/matching/application/run-matching.service.ts) | `ai.match.run` | [agents/matching/](../ai-service/app/agents/matching/) (`agent.py`, `completion.py`, `evidence.py`) | `matching/v1` | medium | **Batch API** |
| `CV_VERIFY_GENERATE` | 5 | Đợt sang *Làm test* (cron mỗi phút) | [assessment/application/cv-verification.scheduler.ts](../apps/api/src/modules/assessment/application/cv-verification.scheduler.ts) | `ai.cv_verification.generate` | [agents/cv_verification/generator.py](../ai-service/app/agents/cv_verification/generator.py) | `cv_verification/v1` | medium | Gọi ngay |
| `CV_VERIFY_EVALUATE` | 5 | Phiên thi đóng | như trên | `ai.cv_verification.evaluate` | [agents/cv_verification/evaluator.py](../ai-service/app/agents/cv_verification/evaluator.py) | `cv_verification_check/v1` | medium | Gọi ngay |
| `ESSAY_GRADE` | 6 | Hết giờ thi (`grading.scheduler.ts`), hoặc Trung tâm bấm | [assessment/application/essay-grading.service.ts](../apps/api/src/modules/assessment/application/essay-grading.service.ts) | `ai.essay.grade` | [agents/grader/](../ai-service/app/agents/grader/) (`agent.py`, `completion.py`) | `grader/v1` | high | **Batch API**, 2 lượt độc lập mỗi bài |
| `REJECTION_SUMMARIZE` | 10 | Đợt đóng (`CAMPAIGN_PHASE_CHANGED`) | [review/application/rejection-summary.service.ts](../apps/api/src/modules/review/application/rejection-summary.service.ts) | `ai.report.summarize` | [agents/rejection_summary/agent.py](../ai-service/app/agents/rejection_summary/agent.py) | `rejection_summary/v1` | low | Gọi ngay, 1 lượt |

Danh sách queue: [queues.json](../ai-service/app/contracts/queues.json). Gắn loại job với handler: [app/handlers/__init__.py](../ai-service/app/handlers/__init__.py). Effort của từng agent: [app/llm/effort.py](../ai-service/app/llm/effort.py). Phiên bản prompt đang dùng: [app/prompts/active.json](../ai-service/app/prompts/active.json).

### 2.2. LLM làm gì, code làm gì với kết quả

| Job | LLM trả về | Code kiểm hoặc tính sau đó | Backend nhận kết quả (file) |
|---|---|---|---|
| `JD_ANALYZE` | Yêu cầu chuẩn hóa: kỹ năng bắt buộc / ưu tiên, ngành, ngoại ngữ, GPA… | Đưa tên kỹ năng về tên trong danh mục; tên lạ vào `new_skills`. HR xác nhận | `jd-analysis.service.ts` |
| `QUESTIONS_GENERATE` | Câu trắc nghiệm, tự luận theo ô của ma trận đề | Code chọn ô còn thiếu, kiểm schema, loại câu trùng bằng embedding, đếm độ phủ, dừng khi hết ngân sách token | [question-results.handler.ts](../apps/api/src/modules/assessment/application/question-results.handler.ts) |
| `QUESTIONS_VALIDATE` | Nhận xét từng câu (đáp án đúng không, mơ hồ không…) | `verdict.py` quyết định giữ hay loại câu | như trên |
| `CV_PARSE` | Hồ sơ năng lực có cấu trúc | Lọc chữ ẩn trước khi gửi, che email/SĐT, tách PII, map kỹ năng bằng embedding (ngưỡng cosine 0,85), embed `profile_masked` | `cv-analysis.service.ts`, `new-skills.service.ts` |
| `SKILL_NORMALIZE` | Gợi ý kỹ năng mới trùng hay gần kỹ năng nào trong danh mục | Chỉ giữ gợi ý hợp lệ; quản trị viên quyết định | `new-skills.service.ts` |
| `MATCH` | Điểm dự án 0–4, lý do, trích dẫn, nhận xét | Kiểm trích dẫn có trong CV (RapidFuzz ≥ 85, `evidence.py`). **Kỹ năng, ngoại ngữ, ngành và S_cv do code tính** (`matching/domain/`) | [match-results.handler.ts](../apps/api/src/modules/matching/application/match-results.handler.ts) |
| `CV_VERIFY_GENERATE` | 2–3 câu hỏi về mục CV khai | Code kiểm câu hỏi chỉ hỏi về mục có thật trong CV | [cv-verification-results.handler.ts](../apps/api/src/modules/assessment/application/cv-verification-results.handler.ts) |
| `CV_VERIFY_EVALUATE` | CONSISTENT / PARTIAL / INCONSISTENT + trích dẫn | Trích dẫn không có trong câu trả lời thì hạ xuống INCONSISTENT; chỉ số tin cậy do backend tính | như trên |
| `ESSAY_GRADE` | Điểm từng tiêu chí của rubric, độ tự tin, cờ | Backend cộng điểm, so 2 lượt: lệch > 15% điểm câu, hoặc S_test cách ngưỡng θ_test trong 5 điểm thì chuyển người chấm ([needs-human.ts](../apps/api/src/modules/assessment/domain/needs-human.ts)) | [essay-results.handler.ts](../apps/api/src/modules/assessment/application/essay-results.handler.ts) |
| `REJECTION_SUMMARIZE` | Một đoạn tóm tắt lý do HR từ chối | Backend tự đếm số lượng theo lý do, in cạnh đoạn văn | `rejection-summary.service.ts` |

**Những chỗ cố ý không dùng LLM** (ARCHITECTURE › *Những chỗ cố ý KHÔNG dùng LLM*): điều kiện cứng, khớp kỹ năng, quy đổi CEFR, mức khớp ngành, S_cv/S_test/S_final, chấm trắc nghiệm, phân bổ, chuyển trạng thái, mức cạnh tranh, SLA, phân quyền.

## 3. Bản đồ file của `ai-service`

| Thư mục / file | Vai trò |
|---|---|
| [app/worker.py](../ai-service/app/worker.py) | Điểm vào của worker: dựng mọi thành phần, `PREFETCH_COUNT = 8`, pool DB 1–6 kết nối, chạy batch poller |
| [app/consumers/base.py](../ai-service/app/consumers/base.py) | `JobRunner`: kiểm payload, nhận job trong `ai.jobs` (idempotent theo `job_id`), thử lại 2 s rồi 10 s, lần 3 lỗi thì gửi `FAILED` và chuyển sang DLQ |
| [app/consumers/subscribers.py](../ai-service/app/consumers/subscribers.py), [kinds.py](../ai-service/app/consumers/kinds.py) | Gắn mỗi queue với một `JobRunner`; ack thủ công |
| [app/consumers/batch_poller.py](../ai-service/app/consumers/batch_poller.py), [batches.py](../ai-service/app/consumers/batches.py) | `BatchCoordinator`: gửi batch, hỏi trạng thái mỗi 60 s, thuê dòng `ai.llm_batches` 15 phút để nhiều worker không làm trùng, gửi lại request lỗi ở vòng sau |
| [app/consumers/outbox.py](../ai-service/app/consumers/outbox.py), [jobs_repo.py](../ai-service/app/consumers/jobs_repo.py) | Publish `ai.results` (có xác nhận), ghi DLQ; bảng `ai.jobs` |
| [app/llm/client.py](../ai-service/app/llm/client.py) | Giao diện `LLMClient.generate(prompt, output_model, effort, job_id)` mà mọi agent dùng |
| [app/llm/structured.py](../ai-service/app/llm/structured.py) | `StructuredLLMClient`: kiểm refusal trước, kiểm JSON theo schema Pydantic, thử lại tối đa 3 lần khi sai schema hoặc bị cắt, ghi `ai.llm_calls` + file log `llm-logs` cho từng lần |
| [app/llm/batch.py](../ai-service/app/llm/batch.py) | `StructuredBatchClient`: phần chung của chế độ batch (chia lô, kiểm từng kết quả, tính giá batch) |
| [app/llm/providers/](../ai-service/app/llm/providers/) | Adapter từng nhà cung cấp: `gemini_*`, `anthropic_*`, `openai_*` (cả DeepSeek), `inline_batch.py` (DeepSeek không có Batch API), `fixture_*` và `recording_provider.py` cho test và eval |
| [app/llm/settings.py](../ai-service/app/llm/settings.py), [factory.py](../ai-service/app/llm/factory.py), [usage.py](../ai-service/app/llm/usage.py) | Biến môi trường `LLM_*`, model mặc định, bảng giá, `max_output_tokens = 16000` |
| [app/prompts/](../ai-service/app/prompts/) | `<agent>/v<N>.md` (Jinja, hai block `system`/`user`), `active.json` (bản đang dùng), `manifest.json` (hash các bản đã phát hành, không được sửa) |
| [app/parsing/](../ai-service/app/parsing/) | Trích văn bản PDF/DOCX, phát hiện chữ ẩn (`hidden_text.py`), che PII (`pii.py`) |
| [app/embedding/](../ai-service/app/embedding/) | `bge-m3` (chạy CPU trong worker), chuẩn hóa kỹ năng, lưu vector vào `ai.embeddings` (pgvector, HNSW) |
| [app/contracts/](../ai-service/app/contracts/) | Model Pydantic **sinh tự động** từ Zod ở `packages/shared/contracts` (`pnpm contracts:gen`) |
| [evals/](../ai-service/evals/) | Bộ đánh giá chất lượng (US-6.3): `run.py`, `dataset.py`, `metrics.py`, `extraction.py`, `matching.py`, `grader.py`, `questions.py`; đo tốc độ CV: `perf_cv_parse.py`; thử key thật: `smoke_llm.py` |
| [tests/](../ai-service/tests/) | pytest, dùng fixture, chặn mạng: không gọi API thật |

## 4. Cơ chế xử lý request hiện tại

Phần này để giải thích cho câu hỏi về tốc độ và CCU ở [mục 6](#6-câu-hỏi-cho-giáo-viên-hướng-dẫn).

### 4.1. Job gọi LLM ngay, ví dụ `CV_PARSE`

1. SV gửi `POST /api/cvs`. API lưu file vào MinIO, commit, trả `202` ngay. Sau commit, `cv-analysis.service.ts` gọi `dispatch('CV_PARSE', { cv_id, cv_version, file_key })`. Payload chỉ chứa ID.
2. Job nằm trong queue `ai.cv.parse` (durable, message persistent).
3. `ai-worker` nhận job. `JobRunner` kiểm payload và ghi nhận job vào `ai.jobs`; job đã xong thì bỏ qua.
4. `CvParser` đọc file từ MinIO, trích văn bản trong thread riêng, bỏ chữ ẩn, che email và SĐT, dựng prompt. Sau đó nó gọi `LLMClient.generate(effort="low")`.
5. `StructuredLLMClient` gửi request **đồng bộ** (một request, chờ cả câu trả lời, không streaming) rồi kiểm refusal và schema. Kết quả sai thì gửi lại cùng request. Mỗi lần gọi ghi một dòng `ai.llm_calls` (token, chi phí, `latency_ms`) và một file log.
6. Sau LLM: map kỹ năng vào danh mục bằng embedding, tách PII, embed `profile_masked`.
7. Gửi `ai.results` (chờ broker xác nhận), cập nhật `ai.jobs`, rồi ack message.
8. Backend nhận `ai.results`, phát `ai.result.CV_PARSE`. `cv-analysis.service.ts` mã hóa PII và lưu hồ sơ, CV chuyển sang *Chờ SV xác nhận*. Giao diện lấy trạng thái mới qua API (script đo `perf_cv_parse.py` hỏi lại `GET /api/cvs/me`).

Thời gian SV chờ = thời gian job nằm trong queue + đọc file + **gọi LLM (phần lớn)** + embedding + đường về.

### 4.2. Job chạy qua Batch API: `MATCH`, `ESSAY_GRADE`

1. Backend tự lọc trước bằng code: điều kiện cứng, khớp kỹ năng, `skill_fit`. Chỉ **top-M JD mỗi CV** (`match_top_m`, mặc định 10) được gửi cho LLM.
2. Handler dựng mọi prompt và sắp theo JD (hoặc theo câu hỏi) để các request cạnh nhau dùng chung phần đầu prompt, nhờ đó cache được. `BatchCoordinator.start` chia lô, gửi lên Batch API, trả `DEFERRED`. Message được ack sau vài giây.
3. Bộ poll trong mỗi worker hỏi trạng thái batch mỗi `LLM_BATCH_POLL_SECONDS` (60 s). Batch xong thì kiểm từng kết quả, gửi `ai.results` theo chunk (tối đa 500 cặp), request lỗi vào batch vòng sau.
4. Nhà cung cấp hứa xong trong 24 giờ (Claude, OpenAI) hoặc 48 giờ (Gemini), giá giảm 50%. DeepSeek không có Batch API: `inline_batch.py` gửi từng request, tối đa 16 request song song.

Giải thích dễ hiểu từng bước, cách xử lý sự cố và câu hỏi có thể gặp: [Cơ chế Batch API](2026-12-11-batch-mechanism.md).

### 4.3. Các tham số đang quyết định tốc độ

| Tham số | Giá trị | Ở đâu |
|---|---|---|
| Số `ai-worker` | 1 (mặc định), tăng bằng `--scale ai-worker=N` | `deploy/docker-compose.yml` |
| Prefetch mỗi consumer | 8 message chưa ack | `PREFETCH_COUNT`, [app/worker.py](../ai-service/app/worker.py) |
| Pool kết nối DB của worker | 1–6 | [app/worker.py](../ai-service/app/worker.py) |
| Prefetch của backend khi đọc `ai.results` | 10 | [aigateway/infrastructure/amqp.ts](../apps/api/src/modules/aigateway/infrastructure/amqp.ts) |
| Thử lại ở tầng job | 3 lần, chờ 2 s rồi 10 s (chờ ngay trong worker) | [queues.json](../ai-service/app/contracts/queues.json) |
| Thử lại khi sai schema hoặc bị cắt | 3 lần | `MAX_ATTEMPTS`, [structured.py](../ai-service/app/llm/structured.py) |
| Thử lại HTTP trong SDK | Gemini 3 lần; Claude, OpenAI `max_retries=2` | `app/llm/providers/*_provider.py` |
| Timeout một request HTTP | 600 s (Gemini, OpenAI) | như trên |
| Chu kỳ poll batch / thời gian thuê dòng batch | 60 s / 15 phút | `app/config.py`, `batch_poller.py` |
| Số request song song khi DeepSeek chạy "batch" | 16 | `LLM_INLINE_BATCH_CONCURRENCY` |
| `max_output_tokens` | 16.000 | `LLM_MAX_OUTPUT_TOKENS` |
| RAM của một worker khi bật `bge-m3` | 2,5–3 GB | ghi chú trong compose |

### 4.4. Điểm nghẽn rút ra khi đọc code

- **Prefetch áp cho từng consumer, không cho cả worker.**
    - FastStream 0.7.7 gọi `set_qos(prefetch_count=8, global_=False)`. RabbitMQ hiểu `global_=False` là giới hạn riêng cho từng consumer.
    - Nghĩa là mỗi queue có tối đa 8 job chạy song song trong một worker. Khi cả 10 queue cùng có việc, một worker có thể chạy tới khoảng 80 job, trong khi pool DB chỉ có 6 kết nối.
    - Comment trong code ghi "Jobs one worker runs at once". Câu này dễ hiểu nhầm là cả worker chỉ chạy 8 job; nên kiểm lại khi đo tải.
- **Không có bộ giới hạn tốc độ phía client cho lượt gọi đồng bộ.**
    - Trần thực tế là hạn mức RPM/TPM (số request và số token mỗi phút) của tier đang dùng.
    - Khi bị 429 (quá hạn mức): SDK thử lại, sau đó `JobRunner` thử lại 2 lần nữa.
- **Thử lại chồng ba tầng.**
    - Trường hợp xấu nhất: 3 (tầng job) × 3 (schema) × 3 (HTTP của SDK) = 27 lượt HTTP cho một job.
    - Trong lúc chờ 2 s và 10 s, job vẫn giữ một chỗ prefetch.
- **Chưa có hàng ưu tiên.**
    - ARCHITECTURE ghi phân tích CV và JD là "job ưu tiên cao". Code chỉ tách mỗi loại job ra một queue riêng, không dùng priority của RabbitMQ.
    - Vì queue riêng, job nền không chặn trực tiếp job CV. Nhưng chúng vẫn dùng chung CPU, RAM và hạn mức của nhà cung cấp.
- **Matching và chấm tự luận không có cam kết thời gian.** Batch có thể xong sau vài phút, nhưng cũng có thể sau 24–48 giờ. NFR-7 đòi "500 SV × 50 JD xong trong vài giờ"; điều này chưa được đo.
- **Ví dụ ước lượng, chưa đo.**
    - Giả sử một CV mất 15 s và có 1 worker. Queue `ai.cv.parse` xử lý được khoảng 8 CV / 15 s, tức khoảng 32 CV/phút.
    - Nếu 500 CV dồn vào cùng lúc trước hạn nộp, SV cuối cùng chờ khoảng 15 phút, vượt xa NFR-6 (30 s).
    - Con số thật phụ thuộc độ trễ LLM và rate limit, cần đo bằng `perf_cv_parse.py` và `ai.llm_calls.latency_ms`.

### 4.5. Có cần quan tâm CCU không

- **Cần tách hai khái niệm:**
    - CCU của người dùng: số người đang dùng web hoặc API cùng lúc.
    - Số request LLM chạy song song.
- **Đường AI là bất đồng bộ.** Người dùng không giữ kết nối trong lúc chờ LLM. Queue hấp thụ đỉnh tải, cái giá phải trả là **thời gian chờ** dài ra, không phải lỗi. Vì vậy CCU người dùng không biến thẳng thành tải LLM.
- **Đỉnh tải AI thật sự:**
    - Hạn nộp CV: nhiều SV nộp trong vài giờ cuối, và đây là job SV đang chờ.
    - HR gửi JD dồn vào đầu đợt.
    - Chấm phù hợp và chấm tự luận chạy batch, không ai ngồi chờ.
- **Phòng thi không gọi LLM khi SV làm bài.** Chấm tự luận chạy sau khi đóng thi. CCU của phòng thi (NFR-9: khoảng 200 SV cùng lúc) là bài toán của API, Redis và PostgreSQL. Bài toán này thuộc US-6.6 (kiểm thử tải), hiện còn trong backlog.
- **Đề xuất:**
    - Với quy mô 500 SV/đợt, không cần tối ưu CCU cho phần AI theo kiểu hệ thống lớn.
    - Cần đo ba thứ: p95 thời gian chờ phân tích CV khi nhiều CV nộp cùng lúc, độ dài hàng đợi, và số lần bị 429 so với hạn mức của tier.

## 5. Dữ liệu CV–JD thật dùng để làm gì

### 5.1. Hiện trạng

- Khung đánh giá đã xong (US-6.3). Lệnh chạy: `python -m evals.run --live --agents cv_parser,jd_analyzer,matching,grader,questions`. Mỗi lần chạy ghi báo cáo vào `evals/reports/<run_id>/`. Lệnh `--replay <run_id>` tính lại chỉ số từ phản hồi đã ghi, không tốn API.
- Dữ liệu hiện có trong [evals/data/manifest.json](../ai-service/evals/data/manifest.json) là `sample-synthetic.2`, toàn bộ là dữ liệu tổng hợp: 2 CV, 2 JD, 1 bộ xếp hạng (1 JD, 3 ứng viên, 3 người xếp), 1 bộ bài tự luận, 1 bộ đánh giá câu hỏi. Chỉ đủ để kiểm code chạy đúng, không đủ để rút ra kết luận về chất lượng.
- PRD yêu cầu khoảng **50 CV và 20 JD gán nhãn tay**, 2–3 người xếp hạng cặp CV–JD, và bài làm thử có điểm của người chấm.
- Chưa chạy lần đo thật nào. Số token và chi phí trong ARCHITECTURE vẫn là giả định.

### 5.2. Dữ liệu thật dùng vào việc gì

| # | Việc | Cần dữ liệu gì | Đo gì | Kết quả dùng để |
|---|---|---|---|---|
| 1 | Đo chất lượng trích xuất CV (`cv_parser`) | CV thật + nhãn tay: kỹ năng, ngoại ngữ, chứng chỉ, trường, ngành, GPA (mẫu: [cv-001.labels.json](../ai-service/evals/data/cv/cv-001.labels.json)) | Precision / Recall / F1 từng trường | Thấy trường nào hay sai, viết `cv_parser/v3` |
| 2 | Đo trích xuất JD (`jd_analyzer`) | JD thật + nhãn: kỹ năng bắt buộc / ưu tiên, ngành, ngoại ngữ, GPA, nhóm vị trí ([jd-001.labels.json](../ai-service/evals/data/jd/jd-001.labels.json)) | P / R / F1 | Sửa prompt JD; thấy kỹ năng nào thiếu trong danh mục |
| 3 | Đo chấm phù hợp | Với mỗi JD: vài CV, 2–3 người xếp hạng độc lập; nhãn MET / PARTIAL / NOT_MET từng kỹ năng; điểm dự án 0–4; trích dẫn đúng và bịa ([rank-001.pairs.json](../ai-service/evals/data/ranking/rank-001.pairs.json)) | Spearman, NDCG@k so với người; độ đồng thuận giữa người với nhau (mốc trần); MAE và kappa của điểm dự án; tỷ lệ trích dẫn bịa bị bắt | Chứng minh xếp hạng của hệ thống gần với người; sửa `matching/v2`; chỉnh trọng số S_cv cho đợt sau |
| 4 | Đo chấm tự luận | Bài làm thật + điểm người chấm theo rubric ([essay-001.answers.json](../ai-service/evals/data/essay/essay-001.answers.json)) | MAE, Cohen's kappa có trọng số, tỷ lệ chuyển người chấm, độ lệch giữa 2 lượt | Chỉnh ngưỡng lệch 15% và ngưỡng 5 điểm quanh θ_test |
| 5 | Đo câu hỏi sinh ra | Chuyên gia đánh giá mẫu câu; dữ liệu làm bài thử | Tỷ lệ câu hợp lệ, Validator có đồng ý với chuyên gia không, độ khó thực tế, độ phân biệt | Sửa `test_generator/v5`, `validator/v2` |
| 6 | Đo hiệu năng và chi phí thật | ~20 CV thật (paid tier) | p95 phân tích CV (NFR-6); token vào/ra thật; Gemini batch có dùng được cache không | Thay số giả định trong ARCHITECTURE; chọn số worker |
| 7 | Chỉnh các ngưỡng do code đặt | CV/JD thật đã gán nhãn | Ngưỡng cosine map kỹ năng `SKILL_MATCH_THRESHOLD` = 0,85; RapidFuzz 85; `match_top_m` = 10; danh mục kỹ năng (kỹ năng mới hay gặp, họ, quan hệ kéo theo); bảng quy đổi CEFR | Giảm map sai / bỏ sót kỹ năng; đổi `matching-rules` (đổi thì chạy lại eval) |
| 8 | Kiểm độ bền của bước đọc file | CV scan, DOCX, bố cục 2 cột, tiếng Việt không dấu, chữ ẩn | Lỗi parse, PII sót | Thêm ca vào `pii-mask-cases.json` và test parsing |
| 9 | Chốt quyết định còn treo | Đầu ra thật của Matching | Bao nhiêu điểm dự án có trích dẫn không khớp CV | Quyết định có hạ điểm dự án khi trích dẫn không khớp không (CONTEXT D46, ngoại lệ tạm của Nguyên tắc 5) |

### 5.3. Quy trình cải thiện prompt bằng dữ liệu thật

1. **Thu và xin đồng ý:** SV ký đồng ý cho dùng CV để đánh giá; ẩn danh trước khi đưa vào.
2. **Gán nhãn** theo định dạng file trong `evals/data/`. Thêm vào `manifest.json` với `source: "real"`, `consent: true`, `anonymized: true`, `sha256`. Loader tự dừng nếu thiếu đồng ý, chưa ẩn danh, hoặc hàm che PII vẫn tìm thấy email/SĐT.
3. **Chạy mốc ban đầu** với prompt hiện tại: `python -m evals.run --live ...`, dùng paid tier. Ghi lại `run_id`.
4. **Phân tích lỗi:** đọc các mục sai trong báo cáo và log prompt/phản hồi ở `llm-logs`, nhóm lỗi theo loại (bỏ sót kỹ năng, nhầm ngành, trích dẫn sai…).
5. **Viết bản prompt mới** `app/prompts/<agent>/v<N+1>.md`. Không sửa bản đã phát hành. Chạy thử bằng `LLM_PROMPT_VERSIONS='{"cv_parser":"cv_parser/v3"}'`.
6. **So số liệu** giữa hai lần chạy. Bản mới tốt hơn thì đổi `active.json`. Dùng `--replay` để tính lại chỉ số mà không tốn API.
7. **Tránh khớp quá mức với tập dữ liệu:** nên tách tập dùng để sửa prompt và tập dùng để báo cáo số cuối cùng.

### 5.4. Ràng buộc khi dùng dữ liệu thật

- Phải có đồng ý của SV và phải ẩn danh (NFR-2, BR-03). Loader đã chặn mục thiếu hai điều này.
- **Chỉ gửi qua paid tier của Gemini hoặc qua Claude.** Free tier của Gemini có thể dùng dữ liệu gửi lên. OpenAI và DeepSeek chỉ dùng với dữ liệu giả, vì điều khoản xử lý dữ liệu chưa ghi tên họ.
- Chưa chốt chỗ lưu CV thật đã ẩn danh: commit vào git hay để ngoài repo (US-6.3, Subtask 6.3.2.3).
- Kết quả đánh giá chỉ dùng cho đợt sau, không đổi prompt hay trọng số của đợt đang chạy (PRD › *Vòng phản hồi*).

## 6. Câu hỏi cho giáo viên hướng dẫn

### A. Tốc độ gửi và nhận request AI

Cơ chế hiện tại ([mục 4](#4-cơ-chế-xử-lý-request-hiện-tại)):

- Backend gửi job qua RabbitMQ rồi trả lời người dùng ngay.
- Worker Python gọi LLM đồng bộ: một request, chờ cả câu trả lời, không streaming. Mỗi queue chạy tối đa 8 job song song trong một worker. Lỗi thì thử lại ở ba tầng.
- Chấm phù hợp và chấm tự luận dùng Batch API: rẻ 50%, nhưng có thể mất tới 24–48 giờ.

1. **Muốn tăng tốc thì nên ưu tiên hướng nào cho đồ án?** Các hướng em đang cân nhắc:
    - (a) tăng số worker hoặc prefetch;
    - (b) dùng model nhỏ hơn, hoặc effort thấp hơn, cho bước trích xuất CV/JD (đổi sau khi đo chất lượng không giảm);
    - (c) streaming phản hồi để SV thấy tiến độ;
    - (d) cache kết quả theo phiên bản CV, JD và prompt (đã có cho matching).
2. **Batch hay gọi đồng bộ cho chấm phù hợp?**
    - Batch rẻ một nửa nhưng không có hạn thời gian chắc chắn.
    - Đồ án có cần cam kết thời gian không, ví dụ NFR-7 đòi "500 × 50 xong trong vài giờ"?
    - Khi demo trước hội đồng, có nên bật chế độ gọi đồng bộ để có kết quả ngay không?
3. **Thử lại chồng ba tầng** (job × schema × SDK, xấu nhất 27 lượt HTTP cho một job): có nên gộp lại, thêm *circuit breaker* (tạm ngừng gọi khi nhà cung cấp lỗi liên tục) hoặc bộ giới hạn tốc độ phía client theo RPM/TPM của tier không?
4. **Có cần hàng ưu tiên không?** ARCHITECTURE ghi phân tích CV/JD là việc ưu tiên cao. Hiện mỗi loại job có queue riêng nhưng dùng chung tài nguyên. Có cần dùng priority của RabbitMQ, hoặc tách worker riêng cho job SV đang chờ không?
5. **Đưa kết quả AI về giao diện:** dùng polling (hỏi lại định kỳ) hay đẩy qua SSE? Hệ thống đã có SSE cho thông báo. Thời gian SV chờ có nên tính cả thời gian giao diện hỏi lại không?

### B. CCU và tải

6. **Với quy mô khoảng 500 SV một đợt, có cần đo và trình bày CCU không?** Hay chỉ cần đo thông lượng và thời gian chờ ở lúc đỉnh (hạn nộp CV)? Nên báo cáo chỉ số nào: p95 thời gian chờ, độ dài hàng đợi, tỷ lệ lỗi 429?
7. **Kiểm thử tải (US-6.6):**
    - Dùng công cụ gì (k6, Locust…)? Cả hai chưa có trong danh sách thư viện của dự án.
    - Kịch bản nào: 200 SV làm bài cùng lúc (NFR-9), 500 CV nộp trong một giờ?
    - Có nên giả LLM bằng fixture có độ trễ giả để đo hệ thống, tách khỏi tốc độ của nhà cung cấp không?
8. **Hạn mức RPM/TPM của nhà cung cấp** là giới hạn thật của phần AI. Có cần đưa vào thiết kế và báo cáo không, ví dụ chọn tier nào và tính số worker theo hạn mức?

### C. Dữ liệu thật và đánh giá

9. **Lấy dữ liệu thật từ đâu?** Xin CV của SV khóa trước (có mẫu đơn đồng ý) hay chỉ dùng dữ liệu tổng hợp? JD thật lấy từ doanh nghiệp đối tác của Trung tâm được không?
10. **Cỡ mẫu 50 CV / 20 JD có đủ để kết luận không?** Có cần tách tập dùng để sửa prompt và tập dùng để báo cáo số cuối cùng không?
11. **Ai gán nhãn và xếp hạng?** PRD cần 2–3 người. Có cần đo độ đồng thuận giữa người với nhau (kappa) làm mốc trần cho AI không?
12. **Lưu CV thật đã ẩn danh ở đâu:** commit vào repo hay để ngoài repo?
13. **Gửi dữ liệu thật lên API thương mại** (Gemini paid tier) có được chấp nhận không, hay phải tính phương án tự host model (PRD Q8 còn mở)?

### D. Thiết kế phần AI

14. Matching hiện chỉ kiểm và lưu kết quả trích dẫn, chưa hạ điểm dự án khi trích dẫn không khớp CV (CONTEXT D46). **Có nên hạ điểm** không, hay chờ số liệu thật rồi quyết?
15. **Chấm tự luận hai lượt độc lập**, lệch quá 15% điểm câu thì chuyển người chấm: cách này có đủ tin cậy không? Có cần lượt thứ ba hoặc dùng model khác cho lượt hai không?
16. **Một model cho mọi agent** (chỉ đổi mức effort) hay model nhỏ hơn cho trích xuất? Hiện chọn một model để có một bộ prompt và một bộ đánh giá.
17. **Ngân sách API:** ước tính khoảng 85 USD một đợt thật với Gemini, chưa trừ giảm giá batch. Trường có hỗ trợ không, hay chỉ demo với đợt nhỏ (50 SV, 10 JD)?

## 7. Việc nên làm tiếp cho phần AI

1. Chạy `ai-service/evals/perf_cv_parse.py` với API thật trên khoảng 20 CV giả để có p95 của NFR-6. Khi chạy, đọc thêm `ai.llm_calls.latency_ms`.
2. Thu dữ liệu thật theo [mục 5](#5-dữ-liệu-cvjd-thật-dùng-để-làm-gì), chạy lần đo đầu tiên (TASK-6.3.8 của US-6.3), lưu báo cáo làm số liệu cho chương thực nghiệm.
3. Làm US-6.2 (theo dõi chi phí LLM) để có số token và chi phí thật theo đợt.
4. Làm US-6.6 (kiểm thử tải) sau khi giáo viên góp ý các câu ở mục 6B.
