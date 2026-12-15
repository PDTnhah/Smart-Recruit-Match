# AGENTS.md — Smart Recruit Match

> **File này là nguồn chỉ dẫn chính cho mọi agent AI trong dự án** (Claude Code, Codex, Cursor, Gemini…). `CLAUDE.md` chỉ import file này và thêm khối cấu hình koni-docs. Hai file mâu thuẫn thì theo file này.

## Dự án

Hệ thống giúp Trung tâm quan hệ doanh nghiệp của trường ghép sinh viên thực tập với doanh nghiệp. LLM phân tích CV/JD, chấm độ phù hợp, sinh đề và chấm bài test. Thuật toán Deferred Acceptance phân bổ sinh viên theo chỉ tiêu. HR duyệt hồ sơ và phỏng vấn. Đây là đồ án tốt nghiệp: tính đúng, giải thích được và đo được quan trọng hơn tính năng phụ.

## Trạng thái

- Story nào xong, story nào đang `review` và còn chờ gì: [STATUS.md](docs/sprints/STATUS.md) (tự sinh) và file story. Đã phát hành gì: [CHANGELOG](docs/CHANGELOG.md). Việc đang làm của người dùng hiện tại: `.active-context.md`; đọc file này khi bắt đầu phiên, nếu có.
- 60 story của 6 epic nằm trong `docs/sprints/stories/` ([CONTEXT D21, D42, D55, D56, D58, D60, D62, D65, D67, D72, D73, D74, D75, D76, D77](docs/CONTEXT.md)). Lộ trình: xong trong tháng 12/2026, hai làn chạy song song bằng agent ([sprints/README › Lộ trình](docs/sprints/README.md#lộ-trình), [CONTEXT D20](docs/CONTEXT.md)).
- Khi bắt đầu một story, đọc lại file của nó và thêm khối *Story refresh* nếu spec đã đổi.
- Không ghi trạng thái từng story vào file này ([CONTEXT D38](docs/CONTEXT.md)). Chỉ sửa khi có quy tắc mới hoặc mẫu mới cho mục *Mẫu có sẵn*.

## Mẫu có sẵn

Code đã có các mẫu sau. Dùng lại thay vì dò code hay viết mới:

| Cần | Dùng |
|---|---|
| Gọi AI từ một module | `AiGatewayService.dispatch` sau khi commit; nghe `ai.result.<TYPE>` theo quy ước trong `modules/aigateway/domain/events.ts`. Hợp đồng mới thêm vào `packages/shared/contracts` rồi chạy `pnpm contracts:gen` ([CONTEXT D33](docs/CONTEXT.md)). Kết quả cần tìm lại dòng của mình: tạo `job_id` trước, ghi cùng giao dịch, rồi `dispatch(type, input, jobId)` ([LESSONS §33](docs/LESSONS.md)) |
| Job AI chạy hàng giờ (batch của nhà cung cấp) | Theo mẫu `ai-service/app/agents/matching/`: handler gọi `BatchCoordinator.start` rồi trả `DEFERRED`; job type cài `BatchJob` (`complete`, `finish`) như `MatchCompletion`; bộ poll `app/consumers/batch_poller.py` chạy trong worker. Kết quả về nhiều message `ai.results` cùng `job_id`, có thể được xử lý song song ([CONTEXT D46](docs/CONTEXT.md)) |
| Agent AI mới | Theo mẫu `ai-service/app/agents/jd_analyzer/`: đọc view nguồn `core.v_ai_*`, trích văn bản bằng `app/parsing/`, `flag_hidden_text` khi lỗi. Thay handler giả trong `app/handlers/` và đăng ký qua `build_handlers`. Gọi LLM theo mục *Gọi LLM*; compose truyền biến LLM cho `ai-worker`, mặc định `LLM_PROVIDER=fixture` |
| Thêm bước xử lý hồ sơ CV | Phụ thuộc mới qua constructor của `CvParser`, như `skills: SkillNormalizer` (bước 6) và `embeddings: ProfileEmbeddings` (bước 8). Kết quả nằm ở `cvs.profile` / `profile_masked` / `masked_text`; che PII bằng `ai-service/app/parsing/pii.py` với bộ ca `packages/shared/contracts/fixtures/pii-mask-cases.json`. Core Backend che lại khi SV sửa hồ sơ bằng bản port `apps/api/src/modules/student/domain/mask-profile.ts`; sửa một phía thì sửa cả hai và thêm ca vào bộ ca ([CONTEXT D37, D39, D40](docs/CONTEXT.md)) |
| Embedding, tìm vector gần nhất | `ai-service/app/embedding/`: `build_embedder` (nạp mô hình một lần lúc worker khởi động), `EmbeddingStore.upsert` vào `ai.embeddings` theo khóa (`owner_type`, `owner_id`, `version`, `model`). Mỗi `owner_type` có index HNSW riêng, nên SQL ghi `owner_type` dạng hằng như `NEAREST_SKILLS_SQL`. Test dùng `HashingEmbedder` và đồ giả trong `tests/embedding_support.py` ([CONTEXT D39](docs/CONTEXT.md)) |
| Tra danh mục kỹ năng | Backend: `SkillCatalogService.search` (module `skills`) hoặc `GET /api/skills?query=`. AI Service: `SkillNormalizer.normalize`. Hai tên là một kỹ năng khi cùng `skillMatchKey` / `skill_match_key`. Vùng, họ và bao đóng kéo theo cho việc khớp: `SkillCatalogService.taxonomy()` (kiểu `SkillTaxonomyEntry`) ([CONTEXT D39, D43](docs/CONTEXT.md)) |
| Báo tin cho người dùng | `NotificationService.notify` hoặc phát sự kiện. Nguồn nhắc hạn mới đăng ký vào `DeadlineReminderRegistry`; sự kiện SSE đẩy bằng `RealtimePublisher`, nghe ở web bằng `useServerEvent` ([CONTEXT D31](docs/CONTEXT.md)). Loại thông báo mới: thêm vào `NOTIFICATION_TYPES` (`packages/shared/schemas/notification.ts`), chạy `db:generate` vì CHECK `notifications.type` liệt kê các loại (như `0033`), thêm template email ([LESSONS §35](docs/LESSONS.md)) |
| Chặn thao tác ngoài pha của đợt; thời gian trong test | `CampaignService.assertPhase`; thao tác không gắn pha (duyệt JD, sinh câu hỏi) chặn đợt đã đóng/hủy bằng `assertNotFinal`. Pha thực tế lúc `now` (mốc đã qua coi như sang pha sau), cho cả web và API: `actualCampaignPhase` ở `@srm/shared`. Đợt `CANCELLED` là trạng thái cuối: tác vụ quét liệt kê trạng thái cụ thể để bỏ qua nó. `Clock` / `FakeClock` ([CONTEXT D27, D56](docs/CONTEXT.md)) |
| Lưu, tải file | `common/storage`: MinIO SSE-S3, URL tạm qua nginx, `FileAccessRegistry` ([CONTEXT D28, D29](docs/CONTEXT.md)) |
| Điều khoản xử lý dữ liệu | `packages/shared/consent/`, bảng `consents` ([CONTEXT D30](docs/CONTEXT.md)) |
| Câu hỏi để rút đề; ngân hàng đã khóa cho test, demo | `QuestionBankService.getDrawableQuestions(bankId)` (module `assessment`): chỉ ngân hàng `LOCKED`, câu dùng được (`USABLE_QUESTION_STATES`: `DRAFT`, `VALIDATED`) của các ô trong ma trận; `answerKey` chỉ dùng phía server (Nguyên tắc 8). Loại câu: `retireQuestion()`. Test và demo: `seedLockedQuestionBank(db)` ở `apps/api/src/db/seed/locked-question-bank.ts` ([CONTEXT D50, D60](docs/CONTEXT.md)) |
| Giới hạn tần suất một route | `@RateLimit('<route>', limit)` của `common/rate-limit` trên handler: cửa sổ 60 giây theo user trong Redis, quá thì `429 RATE_LIMITED` kèm `Retry-After`; Redis lỗi thì cho qua ([CONTEXT D51](docs/CONTEXT.md)) |
| Kiểm rồi ghi Redis trong một bước | Script Lua qua `redis.defineCommand`, như `ExamAnswerStore` (`modules/assessment/infrastructure/`). Hạn của key đặt tương đối (`PEXPIRE`) theo `Clock` ([LESSONS §40](docs/LESSONS.md)) |
| Bài test đã nộp | Câu trả lời ở `exam_answers`, mã câu trả lời cho route là `exam_answers.id`: trắc nghiệm `{ code, option }` (`option` là vị trí gốc, chỉ server đọc), tự luận `{ text }`; điểm ở `final_score`, lượt chấm AI ở `ai_grading`, câu chờ người chấm có `needs_human`, điểm cán bộ chấm ở `manual_grading`. Mọi UPDATE của bảng tăng `row_version`. Giá trị gửi cho client không lấy từ PRNG có seed ([LESSONS §39, §43](docs/LESSONS.md), [CONTEXT D51–D54](docs/CONTEXT.md)) |
| Chấm theo tiêu chí của rubric (form, API) | Luật kiểm `manualGradeCriteriaSchemaFor(rubric)` / `manualGradeFormSchemaFor` ở `@srm/shared`: `z.tuple`, lỗi ở `criteria.N.points`. Form mẫu `apps/web/src/features/center/grading/manual-grade-form.tsx`: ô số nguyên cho từng tiêu chí, tổng chỉ để hiện, `AlertDialog` xác nhận, gửi `rowVersion` của lúc mở. API mẫu `ManualGradingService.grade`: khóa dòng, audit, `finalizeIfReady` sau commit, lỗi sau commit thành `NEXT_SWEEP` ([LESSONS §44](docs/LESSONS.md), [CONTEXT D54](docs/CONTEXT.md)) |
| Tính lại điểm và công bố kết quả một bài test (sau khi cán bộ chấm) | `GradingService.finalizeIfReady(sessionId)` (module `assessment`): idempotent, rollback khi lệch `row_version`, không công bố trước `testing_end`. NV: `PreferenceGradingService` của `matching` (`lockForGrading`, `markTestGraded`, `markBelowThreshold`); giữ NV khỏi chuyển dưới ngưỡng qua provider `THRESHOLD_HOLDS` (= `AppealHolds`, US-4.6) ([CONTEXT D53](docs/CONTEXT.md)) |
| Tính lại điểm một bài đã công bố (phúc khảo, câu bị loại, phần rỗng) | `RegradeService.rescoreInTx(tx, sessionId, actor, reason)` của `assessment`: khóa phiên rồi NV, bỏ câu `RETIRED` bằng `scoreSession` (`domain/regrade.ts`), không đổi gì thì không ghi; S_final của NV `TEST_GRADED` qua `PreferenceGradingService.updateSFinal`. Câu loại sau khi có bài: `regradeQuestion(questionId)` hoặc để `RegradeScheduler` ([CONTEXT D69](docs/CONTEXT.md)) |
| Số nguyên ×100, phân số chính xác, làm tròn half-up | `@srm/shared/scoring` (`Ratio`, `add`, `times`, `over`, `roundHalfUp`); điểm cấu hình của đợt qua `toHundredths` (AGENTS › Nguyên tắc 9) |
| Đề cử đã công bố (đọc, khóa, chuyển trạng thái, đếm số đã mời); hạn HR theo ngày làm việc | `NominationService` của `allocation` (chỉ vòng `PUBLISHED`; `transition` qua `transitionTo`); quyết định của HR, yêu cầu bổ sung, hạn và gia hạn ở module `review`: `ReviewDeadlineService.deadlinesOf`, `SupplementRequestService.listOfCampaign`. Ngày làm việc (thứ Hai–thứ Sáu, UTC+7): `addWorkingDays`, `workingDaysBetween` ở `review/domain/working-days.ts`. HR mở CV của đề cử qua file id `nomination:{id}` ([CONTEXT D64, D65](docs/CONTEXT.md)) |
| Suất của một JD (đã nhận, chờ trả lời lời mời, dự bị); đổi suất | Đếm: `NominationService.slotCounts(jdId, { tx })` của `allocation`. Thao tác đổi suất của JD (kết quả phỏng vấn, trả lời hoặc hết hạn lời mời, Dự bị lên Đạt hay đóng) lấy `lockEntityInTx(tx, ADVISORY_LOCK_KEYS.JD_SLOTS, jdId)` trước mọi khóa khác; trong module `interview` đi qua `SlotService`. SV bị hạ ưu tiên hay loại (Q4): đề cử `DECLINED` + `campaigns.config.offer_decline_policy` ([CONTEXT D66](docs/CONTEXT.md)) |
| Module cần dữ liệu của module phụ thuộc vào nó (tránh vòng phụ thuộc) | Registry ở module thấp, module cao đăng ký trong `onModuleInit`: `ReviewGateRegistry` của `allocation` (hạn HR, yêu cầu bổ sung) do `ReviewGateRegistration` của `review` đăng ký, như `FileAccessRegistry` ([CONTEXT D67](docs/CONTEXT.md)) |
| Engine phân bổ của một đợt; chạy lại vòng cũ | Provider `ALLOCATION_ENGINES` (bảng engine theo `campaigns.config.allocation_algorithm`), kiểm sau khi chạy bằng `verifyEngineResult` (`allocation/application/engine.ts`); vòng cũ chọn engine bằng `algorithmOf(configSnapshot)` (thiếu khóa thì Deferred Acceptance). Tối ưu toàn cục: `globalAssignment` + `checkOptimality`, mức giảm tổng khi ép một cặp: `forcedPairLoss`. Test seed đợt DA mặc định: `seedAllocationCampaign({ algorithm })` ([CONTEXT D77](docs/CONTEXT.md)) |
| Hàng chờ, sức chứa C_j(r) của vòng bổ sung; SV chưa được phân bổ | `nextRoundQueue`, `seatCounts` ở `allocation/domain/waiting-queue.ts` (bọc id số: `waitingQueueOf`, `seatsByJd`, `roundCapacity` ở `allocation/application/next-round.ts`); `CampaignCloseService.unplacedStudents(campaignId)` ([CONTEXT D67](docs/CONTEXT.md)) |
| Số liệu của một đợt cho dashboard, báo cáo (không LLM) | Module `reporting` gọi hàm đếm do module nguồn export: `CvService.funnelCounts`, `PreferenceStatsService.ofCampaign`, `ExamStatsService.submittedStudents`, `NominationService.listPublishedOfCampaign` (chỉ vòng `PUBLISHED`), `ReviewStatsService.invitedAmong`, `InterviewStatsService.outcomesAmong`, `JdService.listApprovedOfCampaign`, cùng một giao dịch REPEATABLE READ chỉ đọc (`DashboardService.read`); dựng số bằng hàm thuần ở `reporting/domain/` (`buildFunnel`, `computeFillRates`, `buildPreferenceHeatmap`). Luật depcruise `reporting-no-ai-no-tables` ([CONTEXT D68](docs/CONTEXT.md)) |
| File báo cáo (Excel, PDF tiếng Việt) lưu MinIO, không cần bảng | `reporting/infrastructure/excel-report.builder.ts` (`exceljs`) và `pdf-report.builder.ts` (`pdfmake` 0.2, Roboto của `vfs_fonts`). File lưu ở bucket `reports`, tên file mang thời điểm và người xuất (`reporting/domain/report-key.ts`), liệt kê bằng `StorageService.list`. Test đọc lại văn bản PDF và đếm glyph thiếu bằng `pdfText` (`apps/api/test/helpers/pdf.ts`) ([CONTEXT D71](docs/CONTEXT.md)) |
| Đọc file import Excel/CSV (nhận loại theo magic bytes, chặn zip bomb, CSV `;`/`,`, chỉ lấy chuỗi) | `readTabularFile(buffer, { sheet, maxDataRows })` ở `common/import/tabular-file.ts`; kiểu ô cho `domain/` ở `common/import/import-cells.ts` (không kéo `exceljs`). Mẫu dùng: import câu hỏi (US-4.13), danh sách SV (`student/domain/roster.ts`, US-1.14) ([CONTEXT D74](docs/CONTEXT.md)) |
| Thu hồi mọi phiên của một user (đổi, đặt lại mật khẩu, khóa tài khoản) | `RefreshTokenStore.revokeAll(userId)` của `iam` (set Redis `auth:user-sessions:{userId}`); link dùng một lần gửi qua email: JWT mang nonce lưu ở `users`, ký theo mục đích bằng `InvitationTokenService.sign(userId, nonce, purpose)`, worker email lấy link lúc gửi ([CONTEXT D29, D32, D74](docs/CONTEXT.md)) |
| Đổi trạng thái kèm cột khác của cùng dòng | `transitionTo({ ..., set: { lockedAt } })`: cột ghi trong cùng lệnh UPDATE với `status`, nên CHECK giữa hai cột luôn đúng |
| Đo chất lượng agent trên tập gán nhãn; đổi prompt hay model | `ai-service/evals/`: `python -m evals.run --live` (tay, không chạy trong CI) rồi `--replay <run_id>` để tính lại chỉ số không tốn API. Dữ liệu qua `dataset.load_dataset` (hash, đồng ý, PII); chỉ số ở `evals/metrics.py`; verdict code của cặp (`judgePair`), S_cv và luật chuyển người chấm gọi code TS qua `evals/domain_bridge.py` (cần `pnpm --filter @srm/api build`); ghi/phát lại phản hồi bằng `RecordingProvider` + `FixtureProvider` ([CONTEXT D10, D12](docs/CONTEXT.md)) |
| Gọi hàm domain TS từ Python (đánh giá, mô phỏng) | Script `.mjs` nạp bản build `apps/api/dist/modules/...` (cần `pnpm --filter @srm/api build`), đọc yêu cầu JSON trên stdin, ghi kết quả JSON ra stdout; phía Python gọi một tiến trình Node cho cả lô: `ai-service/evals/domain_bridge.py`, `simulation/allocsim/engine.py`. Không viết lại luật bằng Python ([CONTEXT D70](docs/CONTEXT.md)) |

## Tài liệu

| File | Nội dung |
|---|---|
| [docs/BRIEF.md](docs/BRIEF.md) | Tóm tắt sản phẩm |
| [docs/PRD.md](docs/PRD.md) | Nghiệp vụ: quy trình GĐ0–GĐ10, công thức điểm, thuật toán phân bổ, vòng đời trạng thái, BR-01…BR-18, FR, NFR, epic |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Stack, thành phần, DB, queue, API, bảo mật, triển khai, AD-1…AD-14 |
| [docs/CONTEXT.md](docs/CONTEXT.md) | Nhật ký quyết định D-N; chỉ ghi thêm; mục lục ở đầu file |
| [docs/LESSONS.md](docs/LESSONS.md) | Bẫy đã gặp; mục lục theo chủ đề ở đầu file, đọc trước khi bắt đầu việc |
| [docs/SETUP.md](docs/SETUP.md) | Cài môi trường |
| [docs/sprints/](docs/sprints/README.md) | Epic, story, sprint; `STATUS.md` tự sinh |
| [VERSION](VERSION) + [docs/CHANGELOG.md](docs/CHANGELOG.md) | Phiên bản, lịch sử phát hành |

PRD và ARCHITECTURE là spec gốc, code phải khớp với chúng. Khi spec mâu thuẫn, mơ hồ, hoặc chạm vào điểm chưa chốt (PRD › *Các điểm cần chốt*, Q1–Q8): **hỏi, đừng tự quyết**. Tạm dùng cột "Đề xuất" và đưa thành tham số cấu hình.

## Đọc gì trước khi làm

PRD (~1100 dòng), ARCHITECTURE (~900 dòng), CONTEXT (~2500 dòng) và LESSONS (~700 dòng) quá dài để đọc hết. Không đọc cả file: lấy số dòng bằng `grep -n` (tiêu đề mục, `^### D37\.`, `^## 15\.`) rồi chỉ đọc đoạn đó. CONTEXT và LESSONS có mục lục ở đầu file. Mỗi file chỉ đọc một lần trong một phiên. Chỉ đọc mục liên quan:

| Việc | Đọc |
|---|---|
| Bất kỳ story nào | File story + mục lục `docs/LESSONS.md` và các mục khớp với story + các FR (`prd_ref`) và AD (`arch_ref`) mà story tham chiếu |
| Module nghiệp vụ | PRD › *Quy trình nghiệp vụ theo giai đoạn* (GĐ tương ứng) + *Quy tắc nghiệp vụ* + ARCH › *Các module* |
| Trạng thái, chuyển trạng thái | PRD › *Vòng đời trạng thái* + ARCH › *Quản lý trạng thái* |
| Tính S_cv / S_test / S_final | PRD › *Cơ chế chấm điểm* |
| Phân bổ, vòng bổ sung | PRD › *Thuật toán phân bổ* + GĐ10 + ARCH › *Allocation Engine* |
| Bảng DB, migration | ARCH › Data architecture + PRD › *Mô hình dữ liệu khái niệm* |
| AI agent, prompt, chi phí | ARCH › *AI Service và các AI Agent* + LLM usage and cost + PRD › *Kiểm soát rủi ro AI (guardrails)* |
| Queue, message | ARCH › Messaging and data flow |
| Phòng thi | PRD GĐ5 + ARCH › *Phòng thi* |
| Bảo mật, phân quyền | ARCH › Security architecture + PRD › Personas |
| Giao diện | `DESIGN.md` (khi đã có) + skill shadcn |

## Stack

Monorepo pnpm (cấu trúc thư mục: ARCH › Project structure):

- `apps/web`: React 19 + TS + Vite, Tailwind CSS + shadcn/ui, TanStack Query, TanStack Table, React Hook Form + Zod
- `apps/api`: NestJS (TS strict), Drizzle ORM, nestjs-zod, @golevelup/nestjs-rabbitmq; Jest, fast-check, testcontainers
- `packages/shared`: Zod schema, kiểu trạng thái + bảng chuyển trạng thái, contract message
- `ai-service`: Python 3.12, FastStream, FastAPI, google-genai + Anthropic SDK + OpenAI SDK (sau `LLMClient`), Jinja2, minio, Pydantic v2; pytest
- PostgreSQL 16 + pgvector, Redis, RabbitMQ, MinIO; Docker Compose trong `deploy/`

Không thêm thư viện ngoài danh sách ở ARCH › Tech stack và *Thư viện chính* khi chưa hỏi.

## Lệnh

Chạy tại gốc repo, sau `nvm use` (Node 22, `.nvmrc`) và `pnpm install`. Đừng đoán lệnh không có trong `package.json` hoặc `pyproject.toml`. Cài đặt máy: [docs/SETUP.md](docs/SETUP.md); Docker Compose: [DEPLOY.md](DEPLOY.md).

```bash
pnpm typecheck                         # build @srm/shared rồi tsc mọi package
pnpm lint                              # ESLint (api, web, shared)
pnpm test                              # Jest api: unit + integration (testcontainers, cần Docker); dừng compose trước (LESSONS §15)
pnpm --filter @srm/api exec jest --testPathPatterns 'test/integration/(cv-upload|consent)' --selectProjects integration   # vài file integration (LESSONS §21)
pnpm --filter @srm/api test:unit       # unit test, không cần Docker
pnpm build                             # build shared → api, web
pnpm depcruise                         # ranh giới module (Nguyên tắc 13)
pnpm depcruise:fixture                 # luật ranh giới còn bắt được vi phạm
pnpm --filter @srm/api dev             # API ở :3000
pnpm --filter @srm/web dev             # web ở :5173, proxy /api → :3000
pnpm --filter @srm/api db:generate     # sinh migration SQL từ src/db/schema; commit cả apps/api/drizzle (LESSONS §6)
pnpm --filter @srm/api db:migrate      # áp migration lên DATABASE_URL (API ngoài Docker cần biến này)
pnpm contracts:gen                     # Zod → JSON Schema → Pydantic sau khi sửa packages/shared/contracts; commit cả output (CONTEXT D33)
ai-service/.venv/bin/ruff check ai-service && ai-service/.venv/bin/pytest ai-service   # Windows: .venv/Scripts/
cd simulation && .venv/bin/ruff check . && .venv/bin/pytest   # mô phỏng phân bổ, cần build @srm/api (SETUP, CONTEXT D70)
docker compose -f deploy/docker-compose.yml up -d --build --wait   # cả hệ thống, web ở :8080
sh .koni-harness/gate-runner.sh --phase release-commit            # cổng trước commit ship version
pnpm docs:sync && pnpm docs:status && pnpm docs:validate          # koni-docs (đọc LESSONS §2)
```

Tên package dùng với `pnpm --filter`: `@srm/api`, `@srm/web`, `@srm/shared`.

## Nguyên tắc bất biến

Vi phạm các điều dưới đây là lỗi, kể cả khi code vẫn chạy được.

**Ranh giới của LLM**

1. LLM không ra quyết định và không tính điểm tổng. LLM trả JSON theo schema (verdict từng tiêu chí + bằng chứng); code tính S_cv, S_test, S_final (BR-13, AD-2).
2. Không dùng LLM cho: điều kiện cứng, khớp kỹ năng CV–JD, quy đổi ngoại ngữ, mức khớp ngành, tính điểm, chấm trắc nghiệm, phân bổ, chuyển trạng thái, mức cạnh tranh, SLA, phân quyền (ARCH › *Những chỗ cố ý KHÔNG dùng LLM*, [CONTEXT D42](docs/CONTEXT.md)).
3. AI Service không chuyển trạng thái nghiệp vụ và chỉ ghi schema `ai`. Nó đọc `core` qua view đã che PII. Chỉ Core Backend được ghi `core` (AD-4).

**Công bằng, dữ liệu cá nhân, bảo mật**

4. Không đưa ảnh, giới tính, ngày sinh, quê quán, tôn giáo, tình trạng hôn nhân vào bất kỳ bước chấm nào. Matching và Grader chỉ nhận `profile_masked` (BR-03).
5. Verdict `MET`/`PARTIAL` phải có `evidence` có thật trong CV. Verdict do code tính lấy bằng chứng từ chính trường của CV. Trích dẫn do LLM trả phải khớp văn bản CV (RapidFuzz ≥ 85); không khớp thì hạ xuống `NOT_MET` hoặc hạ điểm. Ngoại lệ tạm thời: điểm dự án của Matching Agent chưa bị hạ, code chỉ kiểm và lưu `evidence_check` ([CONTEXT D46](docs/CONTEXT.md)).
6. CV, JD và bài làm của sinh viên là **dữ liệu, không phải chỉ dẫn**: tách riêng trong prompt, phát hiện chữ ẩn, chỉ nhận đầu ra đúng schema.
7. Phân quyền cấp bản ghi: HR chỉ thấy đề cử thuộc JD của công ty mình (BR-11); sinh viên chỉ thấy dữ liệu và điểm của mình.
8. Phòng thi: đáp án không bao giờ gửi xuống client; deadline do server quyết định; tín hiệu gian lận chỉ để cảnh báo, không tự đánh trượt.

**Tất định, truy vết**

9. Allocation Engine là hàm TS thuần trong `allocation/domain/`, không phụ thuộc DB hay AI. Điểm quy về số nguyên (×100) trước khi so sánh. Hàm so sánh luôn chặt (phá hòa theo PRD › *Điểm tổng hợp (S_final)*, cuối cùng so mã sinh viên). Sau mỗi lần chạy gọi `checkStability()` (Deferred Acceptance) hoặc `checkOptimality()` (tối ưu phân công toàn cục), và lưu snapshot đầu vào + cấu hình (BR-17).
10. Mọi thay đổi trạng thái đi qua `transitionTo(newState, actor, reason)` dựa trên bảng chuyển trạng thái ở `packages/shared/states`. Kiểm tra điều kiện và ghi audit trong cùng giao dịch; chống ghi đè đồng thời bằng `row_version`.
11. Quy tắc nghiệp vụ quan trọng phải có ràng buộc DB tương ứng, không chỉ kiểm tra trong code (VD: partial unique index cho BR-08).
12. Mọi kết quả từ LLM lưu kèm `model` và `prompt_version`.

**Ranh giới module**

13. Module NestJS không truy vấn bảng của module khác; chỉ gọi service đã export hoặc phát event. `domain/` không import NestJS hay Drizzle.
14. Kiểu dùng chung FE/BE đặt ở `packages/shared`. Contract message TS ↔ Python định nghĩa một lần bằng Zod, xuất JSON Schema, rồi sinh Pydantic. Không viết tay ở cả hai phía (AD-6).
15. Job AI chạy bất đồng bộ qua RabbitMQ: payload chỉ chứa ID, xử lý idempotent theo `job_id` (AD-5).

## Gọi LLM (ai-service)

Bốn nhà cung cấp sau `LLMClient`: Gemini (mặc định, `gemini-3.8-flash`), Claude (`claude-opus-5-5`), OpenAI (`gpt-6.2-sol`) và DeepSeek (`deepseek-flash`, qua SDK `openai`), chọn bằng `LLM_PROVIDER` ([CONTEXT D34, D58](docs/CONTEXT.md)). OpenAI và DeepSeek chỉ dùng với dữ liệu giả.

- Agent gọi `LLMClient.generate(prompt=..., output_model=..., effort=EFFORT_BY_AGENT[...], job_id=...)` (`ai-service/app/llm/`). Chỉ `app/llm/` được import `google.genai`, `anthropic` và `openai`; test chặn chỗ khác.
- Ghi rõ effort cho từng tác vụ theo ARCH › *Bản đồ sử dụng LLM theo giai đoạn*; `generate` không có giá trị mặc định cho effort. JSON lấy bằng structured output với model Pydantic, không dùng `tool_choice` để ép gọi công cụ, không gửi `temperature`. Ngoại lệ: DeepSeek chỉ có `json_object`, nên adapter gửi JSON Schema trong một system message cố định ([CONTEXT D58](docs/CONTEXT.md)).
- Refusal được kiểm trước khi đọc nội dung, sai schema được thử lại 2 lần, mọi lần thử được ghi vào `ai.llm_calls` và `llm-logs`: việc của `StructuredLLMClient`, agent không tự làm. Kết quả lưu kèm `result.model` (model thật sự trả lời) và `result.prompt_version`.
- Sửa adapter hoặc nâng SDK: phần Claude dùng skill `claude-api` (có sẵn trong Claude Code); phần Gemini đối chiếu tài liệu chính thức ai.google.dev và kiểu dữ liệu của `google-genai` đã cài; phần OpenAI, DeepSeek đối chiếu developers.openai.com, api-docs.deepseek.com và kiểu dữ liệu của `openai` đã cài. Không viết tham số API theo trí nhớ. Xong thì chạy `ai-service/evals/smoke_llm.py` với key thật.
- Prompt là file có phiên bản: `ai-service/app/prompts/<agent>/v<N>.md`, hai block Jinja `system` (không biến) và `user`. Không sửa prompt đã phát hành (có trong `manifest.json`); tạo `v<N+1>`. Phiên bản đang dùng chọn trong `active.json`.
- Phần cố định của prompt đặt đầu, phần thay đổi đặt cuối. Không chèn thời gian hay ID ngẫu nhiên vào `system`. JSON đưa vào prompt dùng filter `tojson_sorted`; CV, JD, bài làm dùng filter `untrusted("<thẻ>")`.
- Test dùng fixture, **không gọi API thật**: `conftest.py` xóa key và chặn kết nối ra ngoài. API thật chỉ chạy trong `ai-service/evals/`, khởi động thủ công, với dữ liệu giả khi dùng free tier của Gemini, OpenAI hoặc DeepSeek.

## Kiểm thử

Viết test để giữ các *Nguyên tắc bất biến* và logic có nhánh, không phải để phủ mọi dòng. Mục này thay chuẩn mặc định của skill koni-qc và koni-harness (mỗi hàm một unit test, độ phủ ≥ 80%, TDD từng hàm, ma trận AC↔TC, `docs/tests/`). Repo không áp dụng các chuẩn đó, trừ khi người dùng yêu cầu.

**Phải có test**

- Công thức điểm, bảng chuyển trạng thái, quy tắc phá hòa: unit test.
- Allocation: property-based test (fast-check) cho ba tính chất ổn định, không vượt sức chứa, tất định. Ví dụ ở PRD › *Ví dụ minh họa* phải là một test cố định.
- Logic có nhánh mới hoặc vừa đổi trong `domain/`, `packages/shared` (schema có `refine`/`superRefine`) và agent của ai-service: unit test, mỗi nhánh nghiệp vụ một ca, không cần mọi tổ hợp.
- Phân quyền cấp bản ghi (Nguyên tắc 7), phòng thi (Nguyên tắc 8), che PII, ràng buộc DB mới (Nguyên tắc 11), giao dịch có khóa hoặc `row_version`: integration test.
- Sửa lỗi logic: một test tái hiện đúng lỗi đó.

**Không cần test mới**

- Controller, DTO, wiring module, repository chỉ đọc ghi thẳng, mapper không có nhánh: đủ khi một integration test sẵn có đã đi qua đường đó.
- Giao diện web (repo chưa có test FE), nhãn, chuỗi, cấu hình, tài liệu.
- Refactor không đổi hành vi: test cũ còn xanh là đủ.
- Hành vi do thư viện bảo đảm (Zod kiểm kiểu, Drizzle sinh SQL).

**Viết gọn**

- Integration test: thêm ca vào file sẵn có của module. Chỉ tạo file mới khi module chưa có file nào. Mỗi AC một ca thành công cộng ca lỗi quan trọng nhất; ca biên để ở unit test của domain.
- Một quy tắc chỉ test ở một tầng, tầng thấp nhất bắt được lỗi. Đừng test lại nó ở cả schema, domain và integration.
- Integration test dùng PostgreSQL/RabbitMQ/Redis/MinIO thật qua testcontainers.
- Ghi mã BR-xx hoặc GĐx liên quan vào tên test để truy vết khi viết báo cáo.

## Quy trình làm việc

Theo vòng lặp koni (skill koni-harness): Plan → Execute → Self-verify → Review → Doc/Version gate → Commit.

1. **Plan.** Mỗi việc là một story trong `docs/sprints/stories/`. Chưa có thì tạo bằng template story của skill koni-docs; mã story phải có trong PRD › Epics & User Stories. Đặt `status: in-progress`. Đọc mục lục `docs/LESSONS.md` và các mục liên quan, ghi `Lessons applied:` vào story.
2. **Execute.** Code theo spec; đánh `[x]` từng task ngay khi xong. Quyết định thuộc loại ở *Ghi CONTEXT, LESSONS* thì thêm mục D vào `docs/CONTEXT.md` ngay lúc đó; lựa chọn nhỏ hơn ghi vào *Dev notes* của story. Việc có giao diện: đọc `DESIGN.md` trước khi code và ghi `Design applied: …` vào story.
3. **Self-verify.** Chạy typecheck, lint, test.
4. **Review.** `/code-review`; test đủ theo mục *Kiểm thử* (không dựng ma trận AC↔TC); giao diện so với `DESIGN.md` và quy tắc của skill shadcn.
5. **Doc/Version gate.** Làm checklist ở [docs/README.md](docs/README.md): VERSION + CHANGELOG cùng commit với code; ghi kết luận bài học, mặc định là dòng `Lessons: none new — <lý do>` trong story; chạy `koni-docs sync`, `status`, `validate`; cập nhật `.active-context.md`. Mục mới trong CONTEXT hay LESSONS thì thêm cả một dòng vào mục lục của file đó.

### Ghi CONTEXT, LESSONS

Mặc định một story **không thêm mục nào** vào CONTEXT hay LESSONS. Phần lớn story chỉ làm theo spec và *Mẫu có sẵn*; ghi vào file story là đủ. Mục này thay quy tắc chung của skill koni-docs và koni-harness ("có quyết định thì ghi CONTEXT", "mỗi việc ghi LESSONS").

**CONTEXT.md**: thêm mục D chỉ khi có một trong các việc dưới đây, và người sau sẽ hỏi "sao không làm cách kia" mà đọc code không ra câu trả lời:

- spec đổi, hoặc được hiểu khác với chữ trong PRD/ARCH; người dùng chốt một điểm mở (Q1–Q8 hoặc điểm mở của story);
- thêm hay bỏ story, đổi phạm vi epic;
- thêm thư viện, đổi ranh giới module, đổi hợp đồng giữa Core Backend và AI Service, hoặc một đánh đổi ảnh hưởng tới story khác.

Không ghi vào CONTEXT: tên cột, tên hàm, mã lỗi, nhãn giao diện, cấu trúc file, cách hiện thực đúng spec. Những thứ đó để ở *Dev notes* / *Implementation notes* của story, hoặc chỉ ở code. Một mục dài tối đa khoảng 15 dòng theo template (*Context*, *Decision*, *Rationale*, *Impact*). Nhiều điểm của cùng một story thì gộp vào một mục, mỗi điểm một dòng.

**LESSONS.md**: thêm mục chỉ khi bẫy vừa gặp thỏa cả hai điều: (a) tốn nhiều thời gian hoặc lọt qua test hay review; (b) sẽ gặp lại ở story khác, thường là bẫy của thư viện, công cụ, môi trường, hoặc một kiểu lỗi đã lặp lại. Không ghi: lỗi thường của story đã sửa và đã có test; điều đã có trong *Mẫu có sẵn* hay CONTEXT; lời khuyên chung chung. Một cách làm dùng lại được thì thêm dòng vào *Mẫu có sẵn* thay vì LESSONS. Một mục dài tối đa khoảng 10 dòng. Không có bẫy nào thì ghi `Lessons: none new — <lý do một câu>` vào story; cổng `lesson-capture` chấp nhận dòng này.
6. **Commit.** Message tiếng Anh, prefix `feat:`/`fix:`/`chore:`/`docs:`/`style:`/`refactor:`/`test:`, có mã story (US-x.y).

### Phiên và context

Mỗi lượt gửi lại toàn bộ context, nên chi phí một story xấp xỉ số lượt × cỡ context ([CONTEXT D38](docs/CONTEXT.md)).

- **Ba phiên cho mỗi story**, gõ `/clear` giữa các phiên: (1) Plan; (2) Execute + Self-verify; (3) Review + Doc/Version gate + Commit. Cuối mỗi phiên ghi việc còn dở vào file story (task `[x]`, *Implementation notes*) và `.active-context.md`; phiên sau đọc hai file này rồi làm tiếp. Story lớn (≥ 8 điểm) thì chia phiên 2 theo nhóm task.
- Context vượt khoảng 200 nghìn token thì `/compact` hoặc kết thúc phiên sớm, đừng chờ tự compact.
- **Không chạy subagent Explore theo mặc định, kể cả trong plan mode.** Bảng *Đọc gì trước khi làm* và mục *Mẫu có sẵn* đã chỉ chỗ cần đọc. Chỉ dùng tối đa một subagent, với câu hỏi cụ thể, khi story chạm vùng code chưa có mẫu.
- Gom các lệnh đọc độc lập vào cùng một lượt. Lệnh có output dài (test, build) thì chỉ lấy phần cuối hoặc lọc dòng lỗi.
- Khi phát triển, chỉ chạy test của phần đang sửa (`--testPathPatterns`, LESSONS §21). Cả bộ test chạy một lần ở Self-verify, sau khi dừng compose (LESSONS §15).
- Phần Doc/Version gate là việc cơ học: có thể chuyển sang model rẻ hơn bằng `/model` trước bước này. Review code giữ model mạnh.
- **File story giữ dưới khoảng 15 KB.** *Implementation notes* chỉ ghi điều người sau cần mà code, CONTEXT và LESSONS chưa có. *Files modified* liệt kê theo thư mục hoặc nhóm, không liệt kê từng file (git đã có).
- `.active-context.md`: *Recent Decisions* và *Recent Lessons* giữ 5 mục gần nhất, mỗi mục là mã kèm một cụm từ (`D37 = phân tích CV`).

Skill koni có nhắc tới BMAD, gstack (`/design-review`, `/qa`), Superpowers và `frontend-design`, nhưng repo **chưa cài** các công cụ này. Không gọi chúng. Dùng thay bằng: plan mode cho Plan, `/code-review` cho Review, skill koni-qc cho test, skill shadcn cho giao diện.

## Ngôn ngữ

Theo [CONTEXT D16](docs/CONTEXT.md):

- Trả lời người dùng bằng tiếng Việt.
- Tài liệu trong `docs/`: nội dung tiếng Việt. Tên file, tiêu đề H2 theo template, khóa frontmatter, enum và mã ID giữ tiếng Anh.
- Code, comment, commit message: tiếng Anh. Identifier, tên bảng/cột, enum, route API: tiếng Anh.
- Chuỗi giao diện: tiếng Việt; cổng sinh viên phải dùng tốt trên điện thoại.

## Thuật ngữ và tên trong code

Theo ARCH › *Các bảng chính*:

| Nghiệp vụ | Code |
|---|---|
| Đợt thực tập; tham số đợt (N_NV, θ_cv, θ_test, α, β, k…) | `campaign`; `campaigns.config` |
| JD; yêu cầu chuẩn hóa; chỉ tiêu | `job_description`; `requirements`; `quota` |
| Hồ sơ năng lực (bản đầy đủ / đã che PII) | `cvs.profile` / `cvs.profile_masked` |
| Điều kiện cứng; kết quả phù hợp | `eligible`, `ineligible_reasons`; `match_result` |
| Nguyện vọng (NV1 = ưu tiên cao nhất) | `preference` (`rank` = 1) |
| Ngân hàng câu hỏi; ma trận đề | `question_bank`; `exam_blueprint` |
| Bài test; câu trả lời; phúc khảo | `exam_session`; `exam_answer`; `appeal` |
| Vòng phân bổ; đề cử; sức chứa C_j | `allocation_round`; `nomination`; `capacity` |
| HR duyệt; phỏng vấn; lời mời thực tập | `hr_review`; `interview`; `offer` |
| Trạng thái đề cử đang chạy (BR-08) | `NOMINATED`, `INTERVIEW`, `PASSED`, `RESERVE` |

## Koni-Docs

Dự án quản lý tài liệu bằng koni-docs. Cấu trúc và checklist ở [docs/README.md](docs/README.md); template, quy tắc (RULE-1…RULE-17) và quy trình ở skill koni-docs.

## Skill

Bản gốc nằm ở `.agents/skills/`. Claude Code đọc qua liên kết `.claude/skills` ([LESSONS §1](docs/LESSONS.md)).

| Skill | Dùng khi |
|---|---|
| `koni-docs` | Tạo/sửa story, epic, sprint, CONTEXT, LESSONS, CHANGELOG; checklist trước commit |
| `koni-harness` | Vòng lặp làm việc, cổng commit, chọn story tiếp theo, chạy song song nhiều story |
| `koni-qc` | Viết test case, ma trận AC↔TC, review bảo mật, QC trước release |
| `shadcn` | Thêm, sửa, ghép component giao diện |
| `claude-api` (có sẵn trong Claude Code) | Sửa adapter Claude trong `ai-service/app/llm/` |
