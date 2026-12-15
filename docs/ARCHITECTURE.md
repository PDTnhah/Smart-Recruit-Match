# ARCHITECTURE — Smart Recruit Match

> Last updated: 2026-10-05 (v0.0.0 — chưa có code)
> Maintainer: nhóm đồ án
> Nghiệp vụ gốc: [PRD.md](PRD.md) — các ký hiệu GĐ, BR, FR, S_cv, S_test, S_final… dùng theo PRD. Lý do của từng quyết định: [CONTEXT.md](CONTEXT.md).

---

## System overview

Smart Recruit Match gồm một *modular monolith* NestJS (Core Backend) và một AI Service Python, giao tiếp qua RabbitMQ và dùng chung PostgreSQL + pgvector làm nguồn sự thật. Frontend là một SPA React dựng bằng shadcn/ui, phục vụ ba cổng: Sinh viên, HR, Trung tâm. Phần tất định (trạng thái, điểm, phân bổ, phân quyền) nằm ở Core Backend; LLM (Gemini mặc định, Claude thay thế, [CONTEXT D34](CONTEXT.md)) chỉ nằm ở AI Service và chỉ trả dữ liệu có cấu trúc. Động lực kiến trúc: công bằng và giải thích được, kiểm soát chi phí LLM, chạy toàn bộ hệ thống bằng một lệnh Docker Compose để demo.

### Nguyên tắc thiết kế

1. **Tách phần tất định khỏi phần xác suất.** Nghiệp vụ (trạng thái, điểm tổng, phân bổ, phân quyền) nằm ở Core Backend và luôn cho cùng kết quả với cùng đầu vào. LLM chỉ nằm ở AI Service, làm các việc cần hiểu/sinh ngôn ngữ.
2. **LLM không ra quyết định.** LLM trả về dữ liệu có cấu trúc (JSON theo schema); code tính điểm, thuật toán phân bổ, con người quyết định (BR-13).
3. **Mọi tác vụ AI chạy bất đồng bộ** qua hàng đợi: giao diện không bị treo khi LLM chậm, lỗi được thử lại, chạy hàng loạt được với giá rẻ hơn.
4. **Một nguồn sự thật:** PostgreSQL. AI Service chỉ ghi vào schema riêng của nó; dữ liệu nghiệp vụ do Core Backend ghi.
5. **Vừa đủ cho đồ án:** một *modular monolith* (Core Backend) + một AI Service, không chia nhỏ thành nhiều microservice. Các module vẫn tách ranh giới rõ để có thể tách ra sau.

### Sơ đồ tổng thể

```mermaid
flowchart TB
    subgraph Client[Trình duyệt]
        FE[Web App React<br/>Cổng Sinh viên · HR · Trung tâm]
    end
    FE -- HTTPS REST / SSE --> GW[Nginx<br/>reverse proxy]
    GW --> BE[Core Backend<br/>NestJS · TypeScript]
    BE <--> PG[(PostgreSQL<br/>+ pgvector)]
    BE <--> RD[(Redis)]
    BE <--> S3[(MinIO<br/>file CV, JD)]
    BE -- job --> MQ{{RabbitMQ}}
    MQ -- job --> AIW[AI Service<br/>Python workers]
    AIW -- kết quả --> MQ
    MQ -- kết quả --> BE
    AIW --> LLM["LLM API (Gemini / Claude)"]
    AIW --> EMB[Mô hình embedding<br/>bge-m3 tự host]
    AIW <--> PG
    AIW --> S3
    BE --> SMTP[Email SMTP]
```

---

## Tech stack

| Lớp | Công nghệ | Lý do chọn |
|---|---|---|
| Frontend | React 19 + TypeScript + Vite; Tailwind CSS + shadcn/ui (Radix); TanStack Query; TanStack Table; React Router; React Hook Form + Zod; date-fns; react-day-picker (Calendar của shadcn, [CONTEXT D27](CONTEXT.md)); openapi-typescript + openapi-fetch; shadcn Chart (Recharts); react-pdf + pdfjs-dist (ghim đúng bản react-pdf dùng để Vite nạp worker qua `?url`; nâng react-pdf thì nâng cả hai, US-2.6); dnd-kit | shadcn/ui đưa component vào repo dưới dạng mã nguồn nên tùy biến được, dùng token màu ngữ nghĩa thống nhất với DESIGN.md và là chuẩn review UI của quy trình koni (CONTEXT D14); TanStack Table cho các bảng dữ liệu ở màn quản trị; TanStack Query quản lý dữ liệu từ server gọn |
| Core Backend | Node.js LTS + TypeScript (strict) + NestJS; Drizzle ORM + drizzle-kit (migration); Zod (nestjs-zod); @nestjs/swagger; @golevelup/nestjs-rabbitmq; ioredis; chi tiết ở mục *Thư viện chính* (Component architecture › Core Backend) | NestJS có module, dependency injection, guard, interceptor — đủ cấu trúc cho nghiệp vụ nhiều trạng thái và phân quyền; cùng ngôn ngữ với frontend nên dùng chung được kiểu dữ liệu và schema kiểm tra |
| Monorepo | pnpm workspaces; gói `packages/shared` | Frontend và backend dùng chung Zod schema, enum trạng thái, kiểu DTO |
| AI Service | Python 3.12+; FastAPI + uvicorn; FastStream (RabbitMQ); psycopg 3 + psycopg_pool (PostgreSQL, [CONTEXT D33](CONTEXT.md)); google-genai, Anthropic Python SDK và OpenAI Python SDK (gọi cả OpenAI và DeepSeek; chỉ trong `app/llm`, [CONTEXT D34](CONTEXT.md), [D58](CONTEXT.md)); minio; Pydantic v2 (model hợp đồng sinh bằng datamodel-code-generator); PyMuPDF, python-docx; sentence-transformers + torch bản CPU (extra `embedding`, chỉ cài vào image `bge-m3`), pgvector (adapter psycopg) ([CONTEXT D39](CONTEXT.md)); RapidFuzz; Jinja2 | Hệ sinh thái AI tốt nhất ở Python: đọc PDF, embedding, viết script đánh giá |
| LLM | Gemini 3.8 Flash (`gemini-3.8-flash`) mặc định; thay thế bằng Claude Opus 5.5 (`claude-opus-5-5`), GPT-6.2 Sol (`gpt-6.2-sol`) hoặc DeepSeek (`deepseek-flash`), hai bên sau chỉ với dữ liệu giả; chọn bằng `LLM_PROVIDER` ([CONTEXT D34](CONTEXT.md), [D58](CONTEXT.md)) | Chi tiết ở mục *LLM usage and cost* |
| Embedding | `BAAI/bge-m3` tự host (đa ngôn ngữ, hỗ trợ tiếng Việt, vector 1024 chiều) | Claude không có API embedding; tự host miễn phí và dữ liệu không rời máy chủ |
| Mô phỏng (thực nghiệm) | `simulation/`: Python 3.12, venv riêng; OR-Tools CP-SAT (phương án tối ưu toàn cục), matplotlib; notebook qua ipykernel + nbclient. DA, tối ưu phân công toàn cục, thứ tự xếp hạng, `checkStability` và `checkOptimality` gọi engine TS qua runner Node ([CONTEXT D70, D77](CONTEXT.md)); CP-SAT đối chiếu tổng S_final của engine | Chỉ để so sánh các phương án (FR-36); không nằm trong sản phẩm hay CI |
| CSDL | PostgreSQL 16+ với extension pgvector | Quan hệ + giao dịch + JSONB cho kết quả LLM + tìm kiếm vector trong cùng một hệ |
| Cache, phiên thi | Redis 7 | Lưu tạm bài làm, bộ đếm mức cạnh tranh, khóa phân tán, pub/sub cho SSE |
| Hàng đợi | RabbitMQ | Hàng đợi bền, dead-letter queue, dễ dùng từ cả Node.js và Python |
| Lưu file | MinIO (tương thích S3) | Lưu CV/JD gốc, log prompt; mã hóa phía server; URL tạm thời có hạn |
| Triển khai | Docker Compose, Nginx | Một lệnh chạy toàn bộ hệ thống để demo |

### Phương án thay thế

| Phương án | Ưu điểm | Nhược điểm |
|---|---|---|
| **A (đề xuất):** Frontend + backend TypeScript, AI Service Python | Frontend và backend chung một ngôn ngữ và chung kiểu dữ liệu; phần AI dùng hệ sinh thái Python mạnh nhất (đọc PDF, embedding, đánh giá) | Hai ngôn ngữ; thêm RabbitMQ |
| B: Toàn bộ TypeScript (AI Service cũng viết bằng TS: Anthropic TypeScript SDK, pdf.js, transformers.js chạy bge-m3 dạng ONNX) | Một ngôn ngữ cho cả hệ thống; có thể bỏ RabbitMQ, dùng BullMQ | Phát hiện chữ ẩn trong PDF khó hơn (pdf.js không trả màu chữ trực tiếp); chạy embedding và viết script đánh giá kém tiện hơn Python |
| C: Backend NestJS gọi thẳng LLM, không có AI Service riêng | Ít thành phần nhất | Trộn phần xác suất vào phần nghiệp vụ, trái nguyên tắc 1; vẫn cần chỗ chạy embedding |

Kiến trúc logic (các module, agent, CSDL, hàng đợi) bên dưới giữ nguyên dù chọn phương án nào.

---

## Component architecture

### Frontend

#### Cấu trúc

Một ứng dụng SPA duy nhất, điều hướng theo vai trò (`/sv/*`, `/hr/*`, `/admin/*`), dùng chung thư viện component và API client. Zod schema trong `packages/shared` được dùng cho cả kiểm tra form ở frontend lẫn kiểm tra request ở backend; API client: openapi-typescript sinh kiểu từ OpenAPI của backend, openapi-fetch gọi API và tự refresh access token một lần khi gặp `401` ([CONTEXT D26](CONTEXT.md)), để không lệch kiểu dữ liệu. Phòng thi là một route riêng với layout tối giản.

Giao diện dựng bằng shadcn/ui (nền Radix, preset `radix-nova`, CONTEXT D26) + Tailwind CSS: component sinh bằng CLI vào `apps/web/src/components/ui/` và sửa trực tiếp được; màu, chữ, khoảng cách lấy từ token ngữ nghĩa theo `DESIGN.md` (tạo trong EPIC-1, trước màn hình đầu tiên). Chuỗi giao diện tiếng Việt; component ngày giờ dùng locale `vi` của date-fns.

#### Màn hình theo cổng

| Cổng | Màn hình chính |
|---|---|
| **Sinh viên** | Hồ sơ: tải CV, xem/sửa hồ sơ năng lực do AI trích xuất (hiển thị song song với file CV, tô sáng đoạn bằng chứng) · Shortlist: thẻ JD với S_cv, kỹ năng thiếu, gợi ý cải thiện, mức cạnh tranh · Chọn nguyện vọng: kéo-thả sắp thứ tự · Phòng thi · Kết quả, phúc khảo · Đề cử, lịch phỏng vấn · Lời mời thực tập |
| **HR** | Quản lý JD: nhập/tải file, màn xác nhận yêu cầu chuẩn hóa (bảng kỹ năng sửa trực tiếp) · Duyệt đề mẫu · Danh sách đề cử: bảng sắp theo S_final, ngăn chi tiết gồm biểu đồ radar năng lực, danh sách bằng chứng, xem CV · Lịch và kết quả phỏng vấn |
| **Trung tâm** | Dashboard đợt: phễu tuyển, tỷ lệ lấp đầy, heatmap NV/chỉ tiêu · Cấu hình đợt · Duyệt doanh nghiệp, JD · Ngân hàng câu hỏi của JD: tổng quan (sinh câu, kiểm bằng AI, khóa), toàn bộ câu kèm đáp án và nút loại câu, ma trận một đề (US-4.11) · CV cần xử lý (lỗi phân tích, có chữ ẩn; `/admin/cvs`) · Phân bổ: chạy, xem dự thảo, điều chỉnh có lý do, công bố · Phúc khảo, chấm tay · Báo cáo · Nhật ký |

#### Phòng thi

- **Đồng hồ do server quyết định:** server trả `deadline_at` và `server_now`; client chỉ hiển thị đếm ngược theo độ lệch với `server_now`. Hết giờ server tự đóng bài kể cả khi client mất kết nối. `deadline_at = min(started_at + T_test, testing_end)`; lần lưu và nộp đến muộn được nhận thêm 10 giây, `submitted_at` không vượt `deadline_at` ([CONTEXT D51](CONTEXT.md)).
- **Tự lưu:** mỗi lần thay đổi đáp án (debounce) và định kỳ 30 giây; mất kết nối thì làm tiếp được trong thời gian còn lại.
- **Không gửi đáp án đúng xuống client**; câu hỏi và phương án đã được xáo phía server.
- **Ghi nhận hành vi:** sự kiện `visibilitychange`, thoát Fullscreen API, copy/paste được gửi về `POST /api/exam-sessions/{id}/events` để làm tín hiệu cảnh báo (không tự đánh trượt).

#### Cập nhật thời gian thực

Dùng **Server-Sent Events** (`GET /api/events/stream`) cho: thông báo, tiến độ job AI ("Đang phân tích CV…"), mức cạnh tranh của JD khi chọn nguyện vọng. SSE đơn giản hơn WebSocket vì luồng dữ liệu chỉ đi một chiều từ server.

Từ US-1.7 ([CONTEXT D31](CONTEXT.md)):

- Client mở stream bằng `fetch` kèm `Authorization: Bearer` (không dùng `EventSource`, vì nó không gửi được header), tự tách khung SSE, tự kết nối lại. `AccessGuard` trả `401` trước khi có sự kiện nào.
- Sự kiện: `ready` (đã đăng ký kênh; client tải lại danh sách), `ping` mỗi 25 giây, `notification`; theo nghiệp vụ: `jd.analysis` (US-2.3), `cv.analysis` `{ cvId, status }` cho sinh viên khi phân tích CV xong (US-2.4, [CONTEXT D37](CONTEXT.md)). Tên sự kiện khai ở `SERVER_EVENTS` (`packages/shared/schemas/notification.ts`).
- Stream tự đóng khi access token đã mở nó hết hạn (tối đa 15 phút); client kết nối lại bằng token mới ([CONTEXT D32](CONTEXT.md)).
- Nhiều instance: Redis pub/sub kênh `notify:user:{userId}`. Module khác đẩy sự kiện bằng `RealtimePublisher.publishToUser` sau khi commit; web nghe bằng `useServerEvent` (`apps/web/src/shared/notifications/`).

Từ US-3.4 ([CONTEXT D48](CONTEXT.md)):

- Kênh theo đợt `notify:campaign:{campaignId}:students` (`RealtimePublisher.publishToCampaignStudents`). Stream của STUDENT đăng ký thêm kênh của các đợt mà SV có CV `active`; một stream nhiều kênh, `ready` gửi khi mọi kênh đã đăng ký. HR, CENTER, ADMIN không đăng ký kênh đợt.
- Sự kiện `competition.updated` `{ campaignId, items: [{ jdId, nvCount, quota, level }] }`: gom các JD của một lần đếm lại, không chứa thông tin của SV đã đổi NV. Web vá cache shortlist tại chỗ; `ready` tải lại shortlist.

### Core Backend

#### Kiểu kiến trúc

**Modular monolith** — một ứng dụng NestJS (TypeScript `strict`), mỗi module nghiệp vụ là một `@Module` chỉ `export` service công khai của nó. Bên trong mỗi module chia thư mục:

- `api/` — controller, DTO (Zod schema lấy từ `packages/shared`);
- `application/` — service, use case, quản lý giao dịch;
- `domain/` — kiểu dữ liệu, enum trạng thái, bảng chuyển trạng thái, quy tắc tính toán. Viết bằng TypeScript thuần, không phụ thuộc NestJS hay CSDL, nên test nhanh và dễ;
- `infrastructure/` — truy vấn Drizzle, adapter RabbitMQ/MinIO.

Module gọi nhau qua service đã export hoặc phát sự kiện qua `@nestjs/event-emitter`; không module nào truy vấn thẳng bảng của module khác. File công khai của mỗi module là `modules/<m>/index.ts`: module khác chỉ import qua file này, không import thẳng vào `api/`, `application/`, `domain/`, `infrastructure/` của nó (CONTEXT D22). Dùng dependency-cruiser trong CI để chặn import vượt ranh giới.

#### Các module

| Module | Trách nhiệm | Ánh xạ nghiệp vụ |
|---|---|---|
| `iam` | Đăng nhập, JWT, vai trò, tài khoản HR, SSO trường (tùy chọn). Export `InvitationService`: mời HR (token JWT `aud = hr-invite` mang nonce của lần mời mới nhất, hạn 7 ngày), nhận lời mời, danh sách HR của công ty; phát `hr.invited` sau khi commit ([CONTEXT D28, D29](CONTEXT.md)). Export `UserDirectory` (tài khoản đang hoạt động của sinh viên, địa chỉ liên hệ) và `InvitationService.currentInvitationLink` (link ký mới cho email mời) cho `notification` ([CONTEXT D31, D32](CONTEXT.md)) | PRD › Personas |
| `campaign` | Đợt thực tập, tham số cấu hình, trạng thái đợt, mốc thời gian. Export `CampaignService.assertPhase` (kiểm tra pha, tính cả mốc), `getSettings`, `listSettingsInPhase` và hàm thuần `isInTarget` (sinh viên thuộc đối tượng của đợt); phát `campaign.opened`, `campaign.phase_changed` sau khi commit ([CONTEXT D27](CONTEXT.md)). Sửa đợt đã mở theo pha dùng tham số (`CAMPAIGN_CONFIG_USED_FROM`), hủy (`CANCELLED`, trạng thái cuối) và xóa đợt trống; phát `campaign.updated`, `campaign.cancelled`. Export thêm `assertNotFinal` (chặn thao tác không gắn pha của đợt đã đóng/hủy: duyệt JD, sinh câu hỏi) và `getSettings(id, { tx })` đọc `FOR SHARE` cho việc tính từ tham số sửa được ([CONTEXT D56](CONTEXT.md)) | GĐ0 |
| `company` | Doanh nghiệp, JD, yêu cầu chuẩn hóa, phiên bản JD. Mời HR qua `InvitationService` của `iam`; kiểm pha bằng `CampaignService.assertPhase`; đăng ký resolver `jd` vào `FileAccessRegistry`; phát `jd.submitted`, `jd.approved` sau khi commit ([CONTEXT D28](CONTEXT.md)). Gửi `JD_ANALYZE` sau khi nộp, nghe `ai.result.JD_ANALYZE` (lưu đề xuất, không chuyển trạng thái), HR xác nhận yêu cầu; sửa JD đã duyệt tạo phiên bản mới và phát `jd.requirements.versioned` ([CONTEXT D35](CONTEXT.md)) | GĐ1 |
| `student` | Sinh viên, CV, hồ sơ năng lực, đồng ý xử lý dữ liệu. Ghi đồng ý theo đợt và phiên bản điều khoản (`packages/shared/consent/`, kèm SHA-256 của văn bản); mỗi lần nộp CV là một dòng `cvs` mới, dòng cũ mất `active`. Export `ConsentService.hasConsent`, `CvService` (kể cả `studentIdsWithActiveCv`), `StudentService.listIdsInTarget`; đăng ký resolver `cv` vào `FileAccessRegistry`; phát `cv.submitted` (`cvId`, `cvVersion`, `campaignId`, `studentId`) sau khi commit ([CONTEXT D30](CONTEXT.md)). `CvAnalysisService` gửi `CV_PARSE` sau khi nộp, nghe `ai.result.CV_PARSE` (mã hóa `pii`, lưu hồ sơ, chuyển `PENDING_CONFIRMATION` hoặc `ANALYSIS_FAILED`), phát `cv.analysis.settled` sau khi commit để `notification` báo tin; lệnh chạy bù `cv:redispatch` ([CONTEXT D37](CONTEXT.md)) | GĐ2 |
| `skills` | Danh mục kỹ năng (bảng `skills`). Export `SkillCatalogService.search` (kỹ năng đã duyệt, so theo khóa của tên và alias) cho `student` (US-2.6), form JD và `matching`. Nghe `ai.result.CV_PARSE` / `ai.result.JD_ANALYZE`: tên kỹ năng mới thành dòng chờ duyệt, gửi `SKILL_NORMALIZE` sau commit (mỗi job tối đa 50 kỹ năng); nghe `ai.result.SKILL_NORMALIZE`: lưu gợi ý kèm model và prompt. ADMIN duyệt, gộp, từ chối bằng `transitionTo` + audit, dưới khóa advisory `SKILL_CATALOGUE` ([CONTEXT D39](CONTEXT.md)). ADMIN gán họ và quan hệ kéo theo; đồ thị kéo theo không có chu trình. Export `SkillCatalogService.taxonomy()` (kỹ năng đã duyệt kèm vùng, họ, bao đóng kéo theo) cho `matching` ([CONTEXT D42](CONTEXT.md), US-2.7) | GĐ2 bước 3, FR-13, FR-39 |
| `matching` | Lọc điều kiện cứng, **khớp kỹ năng, ngoại ngữ, ngành bằng code** (`domain/`: bậc bằng chứng, luật khớp, CEFR, nhóm ngành, độ phủ theo vùng, `skill_fit`), lọc top-M, gửi job chấm dự án, lưu kết quả, **tính S_cv theo trọng số**, shortlist, mức cạnh tranh, nguyện vọng ([CONTEXT D41, D42](CONTEXT.md)). Shortlist và mức phù hợp của mọi JD đọc từ một hàm thuần (`domain/shortlist-view.ts`); SV chọn NV ở mọi JD đang tuyển của đợt, xem nội dung JD qua `JdService.getPublished` và file gốc qua resolver `student-jd` của `FileAccessRegistry`; tác vụ quét `preference-scoring` (khóa 3_305) chấm bổ sung cặp NV chưa có S_cv bằng lượt `REQUESTED` ([CONTEXT D73](CONTEXT.md)). Lưu NV dưới khóa `pg_advisory_xact_lock(3_303, hashtext(studentId))`. Tự gán NV (Q6) khi đợt sang `TESTING` và ở tác vụ quét; đăng ký nguồn nhắc `preference-selection`. Phát `matching.preferences.replaced`, `matching.preferences.auto_assigned` sau khi commit ([CONTEXT D47](CONTEXT.md)). Mức cạnh tranh (`domain/competition.ts`, so số nguyên): `CompetitionService` nghe hai sự kiện NV, đếm lại các JD bị thêm hoặc bỏ từ DB dưới khóa theo JD, ghi Redis `competition:{jdId}` rồi đẩy `competition.updated`; các lần đếm lại trong một process chạy lần lượt và gộp JD chờ. `LowPreferenceAlertService` báo CENTER các JD có NV < chỉ tiêu sau Q6 ([CONTEXT D48](CONTEXT.md)) | GĐ3, GĐ4 |
| `assessment` | Ngân hàng câu hỏi, ma trận đề, phiên thi, rút đề, chấm trắc nghiệm, nhận kết quả chấm tự luận, phúc khảo, **tính S_test, S_final** | GĐ5, GĐ6 |
| `allocation` | Thuật toán phân bổ (Deferred Acceptance hoặc tối ưu phân công toàn cục, chọn theo `campaigns.config.allocation_algorithm`, [CONTEXT D77](CONTEXT.md)), vòng phân bổ, snapshot, dự thảo/công bố, điều chỉnh thủ công. Sở hữu `allocation_rounds` và `nominations` ([CONTEXT D64](CONTEXT.md)); export `AllocationRoundService` (`run`, `adjust`, `publish`, `replayRound`), `AllocationViewService`. Đọc NV qua `PreferenceAllocationService` của `matching`, bài test qua `AllocationResultsService` của `assessment`; khóa `lock:allocation:{campaignId}` rồi dòng đợt `FOR UPDATE` (`CampaignService.assertPhase(…, { lock: 'update' })`); thông báo `NOMINATIONS_PUBLISHED` ghi trong giao dịch công bố, đẩy SSE sau commit. GĐ10 (US-5.5, [CONTEXT D67](CONTEXT.md)): `SupplementaryRoundService` (xem, mở vòng bổ sung qua `CampaignService.openSupplementaryRound`), `run` cho vòng r ≥ 2 với hàng chờ và C_j(r) từ hàm thuần `domain/waiting-queue.ts`, `CampaignCloseService` (đóng đợt, `unplacedStudents` cho US-6.5). Hạn HR và yêu cầu bổ sung đọc qua `ReviewGateRegistry`, do `review` đăng ký lúc khởi động (`review` đã phụ thuộc `allocation`) | GĐ7, GĐ10 |
| `review` | HR duyệt đề cử, yêu cầu bổ sung, SLA; đọc và chuyển trạng thái đề cử qua service của `allocation` ([CONTEXT D64](CONTEXT.md)). Đăng ký hạn HR và yêu cầu bổ sung vào `ReviewGateRegistry` của `allocation` cho vòng bổ sung ([CONTEXT D67](CONTEXT.md)) | GĐ8 |
| `interview` | Lịch phỏng vấn, kết quả, Dự bị, lời mời, xác nhận. Sở hữu `interviews`, `offers`; chuyển đề cử qua `NominationService` của `allocation`, NV qua `PreferenceReviewService` của `matching` (đóng các NV khác khi SV nhận, BR-15), JD đủ chỉ tiêu qua `JdService.markFilled` của `company`. Mọi thay đổi suất của một JD (kết quả, nhận, từ chối, hết hạn, Dự bị lên Đạt hoặc đóng) lấy `pg_advisory_xact_lock(5401, hashtext(jdId))` trước mọi khóa khác; số đã nhận / chờ trả lời / dự bị đọc qua `NominationService.slotCounts(jdId, { tx })`. Có suất trống thì Dự bị xếp cao nhất tự lên Đạt ([CONTEXT D66](CONTEXT.md)) | GĐ9 |
| `notification` | Email (nodemailer + template), thông báo trong app, SSE (`@Sse()` của NestJS, Redis pub/sub khi chạy nhiều instance), nhắc hạn. Export `NotificationService.notify({ type, payload, userIds, channels, dedupeKey? }, { tx? })` (ghi trong giao dịch của caller; caller gọi `push` sau commit), `RealtimePublisher`, `DeadlineReminderRegistry` (story sau đăng ký nguồn nhắc hạn). Nghe `campaign.opened`, `campaign.updated`, `campaign.cancelled`, `hr.invited`. Người nhận lấy qua `CampaignService`, `StudentService`, `CvService`, `UserDirectory` ([CONTEXT D31](CONTEXT.md)) | PRD › Thông báo |
| `reporting` | Dashboard, xuất Excel/PDF. Không sở hữu bảng, không gọi LLM: số liệu lấy qua service export của module nguồn, đọc trong một giao dịch REPEATABLE READ chỉ đọc. Báo cáo đóng đợt (US-6.5, [CONTEXT D71](CONTEXT.md)): `CloseReportService` chỉ xuất cho đợt `CLOSED` và lưu file ở bucket `reports`; tên file mang thời điểm xuất và người xuất, nên danh sách báo cáo là danh sách theo prefix. Đoạn tổng hợp lý do HR từ chối do `RejectionSummaryService` của `review` lo: gửi job `REJECTION_SUMMARIZE` khi đợt đóng, lưu kết quả ở `reports` | GĐ10, PRD › Success Criteria |
| `audit` | Nhật ký thao tác: `AuditService.record(tx, …)` ghi trong cùng giao dịch với thay đổi nghiệp vụ, không dùng interceptor vì interceptor chạy ngoài giao dịch; bảng append-only (CONTEXT D24) | BR-10, BR-17 |
| `aigateway` | Cầu nối với AI Service qua RabbitMQ, không sở hữu bảng nào ([CONTEXT D33](CONTEXT.md)). Export `AiGatewayService.dispatch(type, input)`: sinh `job_id`, kiểm payload bằng hợp đồng Zod strict, publish có confirm, phát `ai.job.dispatched`; chỉ gọi sau khi giao dịch nghiệp vụ đã commit. Consumer `ai.results` kiểm message bằng Zod, phát `ai.result.<TYPE>` (module sở hữu kiểu job nghe, ghi upsert, chuyển trạng thái qua `transitionTo`) rồi `ai.job.settled`; message sai schema vào `ai.results.dlq`, listener lỗi được requeue một lần rồi vào DLQ. Mỗi app Nest tự tạo `AmqpConnection` của golevelup | – |

#### Quản lý trạng thái

Mỗi đối tượng có vòng đời (đợt, JD, hồ sơ ứng tuyển, đề cử…) dùng kiểu trạng thái (union literal hoặc `enum`) kèm **bảng chuyển trạng thái hợp lệ** trong `domain/`. Các kiểu này đặt trong `packages/shared` để frontend hiển thị và ẩn/hiện nút đúng theo cùng một định nghĩa. Mọi thay đổi đi qua một hàm duy nhất kiểu `transitionTo(newState, actor, reason)`: kiểm tra chuyển hợp lệ, kiểm tra điều kiện nghiệp vụ, ghi nhật ký — trong cùng một giao dịch.

Chống ghi đè đồng thời (VD: HR duyệt trong lúc Trung tâm điều chỉnh) bằng optimistic locking: cột `row_version`, câu lệnh `UPDATE … SET …, row_version = row_version + 1 WHERE id = $1 AND row_version = $2`; không có dòng nào bị cập nhật → trả `409 Conflict`. Thao tác chạy phân bổ khóa dòng của đợt bằng `SELECT … FOR UPDATE`. Không cần thư viện state machine (XState…) — bảng chuyển trạng thái tự viết là đủ.

Hiện thực (US-1.2): bảng chuyển nằm ở `packages/shared/states/`; hàm `transitionTo` ở `apps/api/src/common/state/` (module gọi qua `StateTransitionService`). Thứ tự trong giao dịch: `SELECT … FOR UPDATE` → so `row_version` (lệch → `409 ROW_VERSION_CONFLICT`) → kiểm bảng chuyển (`422 INVALID_TRANSITION`) → guard nghiệp vụ (`422 TRANSITION_CONDITION_FAILED`) → `UPDATE … WHERE row_version = n` → ghi `audit_logs`. So `row_version` trước bảng chuyển để yêu cầu thua trong một cuộc đua nhận `409`, không nhận nhầm `422`.

#### Allocation Engine

- Viết bằng TypeScript thuần trong `allocation/domain/`, **không phụ thuộc AI** hay CSDL: hàm thuần nhận nguyện vọng, hàm so sánh thứ hạng, sức chứa và trả về danh sách đề cử (code bên dưới).
- Hàm so sánh tại mỗi JD áp dụng S_final rồi quy tắc phá hòa (PRD › *Điểm tổng hợp (S_final)*), cuối cùng so mã sinh viên — để thứ hạng luôn chặt, kết quả luôn tất định. Sinh viên bị hạ ưu tiên (BR-16) được xếp sau mọi người khác ngay trong hàm này.
- Điểm lưu trong DB kiểu `numeric(5,2)`; trong code quy về số nguyên (×100) trước khi so sánh để tránh sai số dấu phẩy động.
- Hai engine, chọn theo đợt (US-5.9, [CONTEXT D77](CONTEXT.md)): Deferred Acceptance (bên dưới) hoặc tối ưu phân công toàn cục (`globalAssignment`, tối đa Σ S_final, bỏ qua thứ tự NV). Đợt tạo trước 0.46.0 dùng DA.
- Sau mỗi lần chạy, vòng DA được `checkStability()` kiểm lại: không JD nào vượt sức chứa, không tồn tại cặp bất ổn định. Vòng GAO được `checkOptimality()` kiểm lại: khả thi và chứng chỉ đối ngẫu đúng. Sai thì hủy kết quả và báo lỗi.
- Lưu `input_snapshot` và `config_snapshot` của vòng (BR-17) để tái hiện khi có khiếu nại.
- Kiểm thử bằng property-based testing (fast-check): sinh ngẫu nhiên hàng nghìn bộ dữ liệu, kiểm tra tính ổn định, giới hạn sức chứa, tính tất định.
- Với vài nghìn sinh viên cả hai engine chạy dưới 1 giây, không cần worker thread. `simulation/` giải cùng bài toán tối ưu bằng ILP (Python + OR-Tools CP-SAT) để đối chiếu tổng S_final của engine, không dùng trong sản phẩm.

```ts
type StudentId = string;
type JdId = string;

export interface AllocationInput {
  preferences: Map<StudentId, JdId[]>; // nguyện vọng hợp lệ, NV1 đứng đầu
  capacity: Map<JdId, number>;         // C_j của vòng hiện tại
  // âm nếu a xếp trên b tại jd; không bao giờ trả 0 với hai SV khác nhau
  compareAt: (jd: JdId, a: StudentId, b: StudentId) => number;
}

/** Deferred Acceptance, phía sinh viên đề xuất. Trả về danh sách đề cử theo JD. */
export function deferredAcceptance({ preferences, capacity, compareAt }: AllocationInput) {
  const nextChoice = new Map<StudentId, number>();
  const held = new Map<JdId, StudentId[]>();
  const free = [...preferences.keys()];

  while (free.length > 0) {
    const sv = free.pop()!;
    const prefs = preferences.get(sv)!;
    const i = nextChoice.get(sv) ?? 0;
    if (i >= prefs.length) continue; // hết nguyện vọng → hàng chờ
    nextChoice.set(sv, i + 1);

    const jd = prefs[i];
    const list = [...(held.get(jd) ?? []), sv].sort((a, b) => compareAt(jd, a, b));
    if (list.length > (capacity.get(jd) ?? 0)) {
      free.push(list.pop()!); // người xếp thấp nhất bị loại, đề xuất tiếp NV sau
    }
    held.set(jd, list);
  }
  return held;
}
```

Từ US-5.1 ([CONTEXT D63](CONTEXT.md)), code ở `apps/api/src/modules/allocation/domain/`:

- `deferredAcceptance(input)` trả `{ held, unassigned }`. `held` có mọi JD của `capacity` theo thứ tự mã JD, mỗi danh sách xếp theo thứ hạng tại JD. Mỗi JD giữ danh sách đã sắp và chèn người đề xuất bằng tìm kiếm nhị phân thay vì sắp lại cả danh sách. Không cần heap: 5.000 SV × 3 NV × 200 JD chạy cả `checkStability` trong khoảng 50 ms.
- Đầu vào được kiểm trước khi chạy: sức chứa là số nguyên ≥ 0, một JD không lặp trong danh sách NV của một SV, và `compareAt(jd, sv, sv)` trả 0 cho mọi NV. Lần gọi cuối này để `buildCompareAt` báo thiếu rank key. Sai thì ném `InvalidAllocationInputError`. `compareAt` trả 0 với hai SV khác nhau thì ném `NonStrictComparatorError`.
- `buildCompareAt(rankKeys)` dựng `compareAt` từ `RankKey` của từng cặp (JD, SV): `demoted`, `sFinal`, `sTest`, `sCv`, `gpa` (null khi thiếu), `submittedAt` (epoch ms do bên gọi truyền vào), `studentCode`. Điểm ×100 qua `toCentiScore`.
- `checkStability(input, { held })` trả `{ ok, violations }`, với các loại `OVER_CAPACITY`, `NOT_IN_PREFERENCES`, `DUPLICATE_ASSIGNMENT`, `BLOCKING_PAIR`. Hàm này dùng được cả cho kết quả đã điều chỉnh tay (US-5.2).
- `computeCapacity({ quota, accepted, inProcess, k })` tính C_j(r) của GĐ10.
- Từ US-5.9 ([CONTEXT D77](CONTEXT.md)):
  - `globalAssignment(input)` nhận `GlobalAssignmentInput` (thêm `rankKeyAt`, dựng bằng `buildRankKeyAt`). Hàm giải bài toán phân công có JD nhiều ghế trên đồ thị thưa, bằng successive shortest path kiểu Jonker–Volgenant. Trọng số là cặp `(sFinal, sTest)` so theo thứ tự từ điển; SV bị hạ ưu tiên (BR-16) được xếp ở pha hai, vào ghế còn lại. Kết quả trả thêm `objective` và `duals`; 5.000 × 3 × 200 chạy khoảng 110 ms.
  - `checkOptimality(input, { held }, duals)` kiểm độc lập với solver: khả thi, cùng các điều kiện đối ngẫu của từng pha.
  - `forcedPairLoss` tính mức giảm tổng khi ép một cặp, cho phần giải thích của Trung tâm.
  - `algorithmOf(configSnapshot)` chọn engine khi replay (thiếu khóa thì DA). Provider `ALLOCATION_ENGINES` là bảng engine theo thuật toán.
- Tính thuần được giữ bằng hai luật chạy trong CI. Luật dependency-cruiser `allocation-domain-self-contained` không cho `domain/` import gì ngoài thư mục, trừ `__tests__/`. Luật ESLint cấm `Date`, `performance`, `crypto`, `process`, timer và `Math.random`. Bộ sinh dữ liệu fast-check `arbAllocationInput` ở `domain/__tests__/arbitraries.ts` dùng lại được cho US-5.2, US-5.5 và US-6.4.

#### Tác vụ định kỳ

`@nestjs/schedule` (cron) + advisory lock của PostgreSQL (`pg_try_advisory_lock`) để nhiều instance không chạy trùng: chuyển trạng thái đợt theo mốc thời gian, hủy NV quá hạn làm test, nhắc HR trước hạn SLA, hết hạn T_offer, hết hạn Dự bị. Email được ghi vào bảng `notifications` trước (outbox) rồi gửi bằng tác vụ nền, gửi lỗi thì thử lại.

Từ US-1.4 ([CONTEXT D27](CONTEXT.md)):

- Mỗi tác vụ chạy trong `withAdvisoryLock(pool, key, fn)` (`apps/api/src/common/scheduling/advisory-lock.ts`). Hàm này giữ khóa trên một kết nối riêng và trả `{ acquired: false }` ngay khi instance khác đang giữ. Mỗi tác vụ có một khóa trong `ADVISORY_LOCK_KEYS`.
- Mọi phép tính theo giờ đọc `Clock` inject được (`apps/api/src/common/clock/`), không gọi `new Date()` hay `Date.now()` trực tiếp. Test dùng `FakeClock` (`apps/api/test/helpers/fake-clock.ts`).
- Biến `SCHEDULER_ENABLED` (mặc định `true`) bật/tắt cron. Integration test đặt `false` và gọi `runOnce()` của tác vụ.
- Chuyển pha đợt: chạy mỗi phút; mỗi lần chuyển đi qua `transitionTo` với actor `SYSTEM` và `row_version` đã đọc lúc quét. Đợt trễ nhiều mốc được chuyển lần lượt từng pha.

Từ US-1.7 ([CONTEXT D31](CONTEXT.md)):

- Gửi email outbox: chạy mỗi 10 giây, không cần advisory lock. Mỗi email một giao dịch, khóa dòng `notifications` bằng `FOR UPDATE SKIP LOCKED`, nên nhiều instance cùng gửi mà không trùng. Thử tối đa 3 lần (lùi 1 phút, 5 phút), rồi `FAILED` và ghi log. Gửi ít nhất một lần.
- Nhắc hạn: chạy mỗi 5 phút trong `withAdvisoryLock` (khóa `DEADLINE_REMINDER` = 1701). Mỗi nguồn trong `DeadlineReminderRegistry` trả danh sách người cần nhắc; `dedupe_key` theo hạn chặn nhắc trùng ở DB. Nguồn đầu tiên: hạn nộp CV (`intake_end`, trước `reminder_hours_before` giờ, mặc định 24).
- Email mời HR: dòng thông báo không chứa link. Lúc gửi, worker lấy link ký mới từ nonce hiện tại qua `InvitationService.currentInvitationLink`; lời mời đã nhận thì hủy email. Listener khóa `pg_advisory_xact_lock(1702, hashtext(userId))` và hủy email cũ còn chờ ([CONTEXT D32](CONTEXT.md)).
- Email nhắc hạn hoặc báo mở đợt mà hạn đã qua lúc gửi (do thử lại) thì bị hủy, không gửi.

Từ US-3.3 ([CONTEXT D47](CONTEXT.md)):

- Nguồn nhắc `preference-selection`: đợt `PREFERENCE_SELECTION` có `preference_end` trong khung `reminder_hours_before`; nhắc SV có CV `active` đã xác nhận mà chưa có NV, khi đợt còn JD đang tuyển (D73: chọn được mọi JD, kể cả SV không có JD gợi ý).
- Tự gán NV (Q6): chạy khi đợt chuyển `PREFERENCE_SELECTION → TESTING`, rồi tác vụ quét `preference-auto-assign` chạy lại mỗi 10 phút cho mọi đợt ở `TESTING` (khóa `PREFERENCE_AUTO_ASSIGN` = 3304). Chỉ gán cho SV chưa có NV. Khi đợt còn lượt chấm `RUNNING`, SV còn JD chờ chấm phải đợi lần quét sau ([LESSONS §34](LESSONS.md)).
- Chấm bổ sung NV (US-3.7): tác vụ quét `preference-scoring` mỗi 10 phút (khóa `PREFERENCE_SCORING` = 3305), với mỗi đợt ở `PREFERENCE_SELECTION` hoặc `TESTING` có NV mà cặp chưa có S_cv và không có lượt `RUNNING`, chạy lượt chấm phạm vi `REQUESTED`: chỉ các cặp đó, bỏ qua top-M và điều kiện cứng. Chấm bài chờ S_cv (`NO_SCV`) rồi thử lại ([CONTEXT D73](CONTEXT.md)).
- Lưu NV khóa `pg_advisory_xact_lock(3303, hashtext(studentId))` (`lockEntityInTx`), dùng chung cho lưu và tự gán.

Từ US-3.4 ([CONTEXT D48](CONTEXT.md)):

- Sau Q6 (lúc chuyển pha và mỗi lượt quét `preference-auto-assign`), khi Q6 không còn SV chờ gán, gửi CENTER thông báo `JD_LOW_PREFERENCES` (IN_APP + EMAIL) các JD có NV < chỉ tiêu, đếm từ DB; `dedupe_key` `jd_low_preferences:{campaignId}` chặn gửi trùng. Còn SV chờ thì ghi log và đợi lượt quét sau.
- Đếm lại mức cạnh tranh khóa `pg_advisory_xact_lock(3401, hashtext(jdId))` bằng `lockEntitiesInTx`: mọi JD trong một câu lệnh, theo thứ tự của khóa.

Từ US-5.4 ([CONTEXT D66](CONTEXT.md)):

- Tác vụ quét GĐ9 chạy mỗi phút (khóa `INTERVIEW_SWEEP` = 5402), chỉ đợt `ALLOCATION_REVIEW` / `SUPPLEMENTARY`, mỗi lời mời hay hồ sơ một giao dịch dưới khóa suất của JD rồi khóa dòng, kiểm lại trạng thái: (1) lời mời `PENDING` đã qua `expires_at` → `EXPIRED`, đề cử `PASSED → DECLINED`, suất cho Dự bị xếp cao nhất; (2) đề cử `RESERVE` đã qua `result_at + reserve_ttl_days`, hoặc của JD đã nhận đủ chỉ tiêu → `CLOSED`. SV nhận đúng lúc lời mời hết hạn: hai bên xếp hàng trên cùng khóa, chỉ một kết quả được ghi.

Từ US-4.3 ([CONTEXT D51](CONTEXT.md)):

- Tác vụ quét phòng thi chạy mỗi phút (khóa `EXAM_SWEEP` = 4301):
  1. đóng các phiên `IN_PROGRESS` đã qua `deadline_at + 10 s`, với `EXPIRED` và `submitted_at = deadline_at`;
  2. với đợt `TESTING` / `ALLOCATION_REVIEW` đã qua `testing_end`, chuyển NV `PENDING_TEST` chưa có phiên sang `CLOSED` (`TEST_NOT_TAKEN`) và gửi thông báo `EXAM_NOT_TAKEN`. Mỗi NV một giao dịch; lệch `row_version` thì để lần sau.
- Sự kiện `exam.session.closed` chỉ để chấm sớm. US-4.4 có tác vụ quét riêng cho phiên đã đóng mà chưa chấm.

Từ US-4.4 ([CONTEXT D53](CONTEXT.md)):

- Trắc nghiệm được chấm ngay trong giao dịch đóng phiên (savepoint; lỗi thì `finalizeIfReady` chấm lại), nên không cần listener.
- Tác vụ quét chấm bài chạy mỗi 5 phút (khóa `GRADING_SWEEP` = 4401):
  1. `essay_grading_runs` còn `RUNNING` sau 7 ngày thì chuyển `STALE`, các lượt chấm còn thiếu thành failure (câu chuyển người chấm, `AI_FAILED`); run chưa tới broker sau 10 phút thì gửi lại;
  2. với đợt `TESTING` / `ALLOCATION_REVIEW` đã qua `testing_end` và không còn phiên `IN_PROGRESS`, gửi `ai.essay.grade` cho các phiên chưa có `essay_run_id`;
  3. `GradingService.finalizeIfReady` cho phiên đã đủ điểm mà chưa công bố, trừ đợt chưa qua `testing_end` (kết quả chỉ công bố sau mốc này).
- Tác vụ chuyển dưới ngưỡng (khóa `GRADING_THRESHOLD` = 4402): NV `TEST_GRADED` của phiên đã qua `results_published_at + appeal_window_hours` mà S_test < θ_test thì chuyển `BELOW_THRESHOLD`. Phiên bị giữ qua điểm móc `THRESHOLD_HOLDS` (`AppealHolds`, US-4.6, [CONTEXT D69](CONTEXT.md)) khi có phúc khảo `REQUESTED`, báo lỗi `OPEN` của một câu trên đề, câu `RETIRED` chưa chấm lại, hoặc phần rỗng chờ Trung tâm; vòng phân bổ chờ chúng như vậy. Mỗi NV: khóa phiên rồi NV, đọc lại S_test và điều kiện giữ trong giao dịch.
- Tác vụ chấm lại (khóa `EXAM_REGRADE` = 4601, 10 phút, US-4.6): phiên đã công bố có câu `RETIRED` chưa nằm trong `excluded_question_ids` được tính lại không có câu đó (`RegradeService.rescoreInTx`), S_final của NV còn `TEST_GRADED` tính lại từ `preferences.s_cv`; idempotent. Chỉ đợt ở `TESTING`, `ALLOCATION_REVIEW`, `SUPPLEMENTARY`; đề không còn câu nào để tính thì bỏ qua (điểm giữ nguyên). Chấp nhận báo lỗi gọi ngay cho các phiên của câu; tác vụ này bắt phần lỗi và câu bị loại qua US-4.9, US-4.11.

Từ US-4.8 ([CONTEXT D57](CONTEXT.md)):

- Tác vụ quét xác minh CV chạy mỗi phút (khóa `CV_VERIFICATION_SWEEP`):
  1. với đợt `TESTING`, NV `PENDING_TEST` chưa có phiên của JD bật phần C (xác minh CV) mà chưa có `cv_verifications`: ghi dòng `RUNNING` kèm `job_id`, commit, rồi gửi `ai.cv_verification.generate`;
  2. dòng `READY` đã gắn với phiên đã đóng mà chưa đối chiếu: ghi `evaluation_job_id`, commit, rồi gửi `ai.cv_verification.evaluate`;
  3. job đã ghi mà chưa giao được cho broker (`dispatched_at` null) thì gửi lại cùng `job_id`; bước sinh hoặc đối chiếu còn `RUNNING` sau 6 giờ thì `FAILED` (`STALE`), không thử lại.

#### Thư viện chính

| Nhu cầu | Thư viện | Ghi chú |
|---|---|---|
| Framework | NestJS (adapter Express) | Module, DI, guard, interceptor, pipe |
| ORM, migration | Drizzle ORM + drizzle-kit; driver `pg` (node-postgres) | Gần SQL, kiểu dữ liệu suy ra từ schema; hỗ trợ partial index (BR-08), JSONB, `FOR UPDATE`, giao dịch. File migration SQL được commit vào repo |
| Kiểm tra dữ liệu, OpenAPI | Zod + nestjs-zod, @nestjs/swagger | Một Zod schema dùng cho cả validate request và sinh tài liệu OpenAPI |
| Xác thực, phân quyền | @nestjs/jwt; một guard global `AccessGuard` tự viết (`@Public()`, `@Roles()`), không dùng passport ([CONTEXT D25](CONTEXT.md)) | Kiểm tra cấp bản ghi (HR chỉ xem JD của công ty mình) đặt trong service, qua `common/auth/record-access.ts` |
| RabbitMQ | @golevelup/nestjs-rabbitmq 9.1.0 | Gửi/nhận JSON thuần qua exchange/queue tự khai báo, trao đổi dễ với Python (transport RMQ mặc định của NestJS bọc message theo định dạng riêng). Dùng `AmqpConnection` theo từng app thay cho `RabbitMQModule` (giữ connection trong biến static). `promise-breaker` 7 bên dưới chỉ có ESM; Jest biên dịch riêng gói này ([CONTEXT D33](CONTEXT.md), [LESSONS §9](LESSONS.md)) |
| Redis | ioredis | – |
| Lưu file | @aws-sdk/client-s3 + @aws-sdk/s3-request-presigner 3.1142.0 (trỏ tới MinIO); multer (qua `FileInterceptor` của `@nestjs/platform-express`); file-type 16.5.4 | file-type đọc "magic bytes" để kiểm tra MIME thật; ghim bản 16 vì từ bản 17 chỉ có ESM ([LESSONS §9](LESSONS.md)). `common/storage` gom `StorageService`, `SingleFileUpload()` (5 MB, tên file UTF-8), `detectDocument()`, `FileAccessRegistry` và `GET /api/files/{id}/url` |
| Lập lịch, sự kiện | @nestjs/schedule, @nestjs/event-emitter | Dòng cho NestJS 11 (6.x, 3.x). Bản 12.x chỉ có ESM, Jest của API không nạp được ([LESSONS §9](LESSONS.md)) |
| Email | nodemailer 10.0.15 + Handlebars 4.7.10 | nodemailer 10 khai `"type": "module"` nhưng có bản CommonJS (`dist/cjs`, điều kiện `require`), nên Jest nạp được ([LESSONS §9](LESSONS.md)). Template viết trong `modules/notification/templates/templates.ts`, không dùng file `.hbs` vì `tsc` không chép sang `dist` ([CONTEXT D31](CONTEXT.md)). SMTP qua `SMTP_*`; dev bắt email bằng Mailpit |
| Xuất báo cáo; import câu hỏi | exceljs 4.4.0 (CommonJS); pdfmake 0.2.23 (CommonJS: 0.3 kéo fontkit 3 chỉ có ESM; font Roboto nhúng sẵn, đủ glyph tiếng Việt; [CONTEXT D71](CONTEXT.md)) | exceljs đọc và tạo file câu hỏi `.xlsx`/`.csv` (US-4.13): CSV đọc với `map` giữ nguyên chuỗi (mặc định đoán số và ngày); ô công thức chỉ bị báo lỗi, không tính; `.xlsx` giải nén quá 20 MB bị từ chối trước khi đọc |
| Log, giám sát | nestjs-pino; @nestjs/terminus (health check); prom-client | – |
| Kiểm thử | Jest + ts-jest + Supertest; fast-check; testcontainers | Jest chia hai project: `unit` (`src/**/*.spec.ts`) và `integration` (`test/integration/**/*.int-spec.ts`, có testcontainers) |
| Lint | ESLint + typescript-eslint (`recommendedTypeChecked`) | Chung cho api, web, shared; AI Service dùng ruff (CONTEXT D22) |
| Ranh giới module | dependency-cruiser | Chạy trong CI |

Phương án ORM khác: **Prisma** phổ biến và dễ học hơn, nhưng một số tính năng PostgreSQL mà thiết kế này dựa vào (partial unique index, `SELECT … FOR UPDATE`) thường phải viết SQL tay. Nếu nhóm đã quen Prisma vẫn dùng được, chỉ cần viết các phần đó bằng SQL trong migration và `$queryRaw`.

### AI Service và các AI Agent

#### Vai trò

AI Service là tập các **worker không trạng thái**: nhận job từ RabbitMQ, gọi LLM/embedding, trả kết quả có cấu trúc. Nó **không** chuyển trạng thái nghiệp vụ và **không** ghi bảng nghiệp vụ — chỉ ghi schema `ai` (embedding, log gọi LLM, trạng thái job). FastAPI cung cấp `/health`, các endpoint quản trị (xem phiên bản prompt, thống kê chi phí) và endpoint streaming cho chatbot (phần mở rộng).

#### "Agent" trong hệ thống này nghĩa là gì

Mỗi agent là một **vai trò** có prompt riêng, schema đầu ra riêng, công cụ (nếu có) và bộ đánh giá riêng. Phần lớn agent là **bước trong một workflow** (một lượt gọi LLM có cấu trúc). Chỉ những việc thực sự cần vòng lặp tự quyết mới làm thành agent có công cụ. Lý do: dễ dự đoán, dễ đo chất lượng, rẻ hơn — phù hợp với yêu cầu công bằng và giải thích được của bài toán tuyển chọn.

| Agent | Kiểu | Đầu vào → đầu ra |
|---|---|---|
| CV Parser | Workflow, 1 lượt gọi | File CV → hồ sơ năng lực JSON |
| JD Analyzer | Workflow, 1 lượt gọi | JD → yêu cầu chuẩn hóa JSON |
| Matching | Workflow, 1 lượt / cặp, chạy hàng loạt | Hồ sơ đã che PII + yêu cầu JD → điểm tiêu chí, bằng chứng, kỹ năng thiếu |
| **Test Generator** | **Workflow lặp do code điều khiển**, 1 lượt / nhóm ô ([CONTEXT D49](CONTEXT.md)) | Yêu cầu JD + ma trận đề → ngân hàng câu hỏi nháp |
| Validator | Workflow, 1 lượt / nhóm câu, ngữ cảnh độc lập, job `QUESTIONS_VALIDATE` riêng, chạy khi CENTER bấm "Kiểm câu bằng AI" ([CONTEXT D50, D60](CONTEXT.md)) | Câu hỏi (không kèm đáp án) → đáp án tự giải + verdict từng mục checklist; code so đáp án và đặt `VALIDATED`/`REJECTED` |
| Grader | Workflow, 2 lượt độc lập / bài | Câu hỏi + rubric + bài làm → điểm, lý do, độ tự tin |
| Xác minh CV (`cv_verification`) | Workflow, 2 bước: sinh câu (1 lượt / NV), đối chiếu (1 lượt / phiên) ([CONTEXT D57](CONTEXT.md)) | Hồ sơ đã che PII + yêu cầu JD → 2–3 câu hỏi về mục SV đã khai; câu hỏi + mục đã khai + câu trả lời → nhận định từng câu kèm trích dẫn; code tính chỉ số tin cậy |
| Orchestrator | **Không phải LLM** — state machine ở Core Backend + hàng đợi | Sự kiện nghiệp vụ → phát job |
| Trợ lý sinh viên (mở rộng) | Agent có công cụ, streaming | Câu hỏi của SV → trả lời dựa trên dữ liệu của chính SV |

#### Pipeline từng agent

**CV Parser**

1. Đọc file từ MinIO.
2. Trích văn bản kèm thông tin định dạng (PyMuPDF cho PDF, python-docx cho DOCX).
3. **Phát hiện chữ ẩn** (màu trùng nền, cỡ chữ < 2pt, nằm ngoài vùng trang, thuộc tính ẩn trong DOCX) → loại khỏi văn bản, gắn cờ `hidden_text_detected` (chống prompt injection, PRD › *Kiểm soát rủi ro AI (guardrails)*).
4. Nếu PDF không có lớp văn bản, hoặc có ảnh mà chữ thấy được dưới 100 ký tự (bản scan) → gửi nguyên PDF cho LLM làm tài liệu đính kèm (`LLMClient.generate(documents=…)`: Gemini nhận part `inline_data`, Claude nhận `document` block; log chỉ ghi `sha256` của file), không cần OCR riêng. Bản scan có chữ ẩn bị từ chối (`CV_SCAN_WITH_HIDDEN_TEXT`). Với CV có chữ, email và SĐT được che bằng regex trước khi gửi (`CV_MASK_CONTACTS`, mặc định bật) ([CONTEXT D37](CONTEXT.md)).
5. Gọi LLM qua `LLMClient` với structured output theo schema `CvExtraction` (mục cá nhân `personal` + hồ sơ `profile`).
6. Chuẩn hóa kỹ năng (`SkillNormalizer`, `app/embedding/`): tên có khóa `skill_match_key` trùng tên chuẩn hoặc alias của danh mục thì gán (`ALIAS`); không thì so embedding với danh mục (cosine ≥ `SKILL_MATCH_THRESHOLD`, mặc định 0,85 → gán, `EMBEDDING`); còn lại giữ tên, đánh dấu `NEW` và đưa vào `new_skills` để quản trị duyệt. Không dùng LLM ([CONTEXT D39](CONTEXT.md)).
7. Tách PII (tên, liên hệ, link, địa chỉ, ảnh, ngày sinh, giới tính, quê quán, tôn giáo, tình trạng hôn nhân) sang `pii`. Code (không phải LLM) tạo `profile_masked` và `masked_text` (văn bản CV đã che, để kiểm trích dẫn) bằng `ai-service/app/parsing/pii.py`: so khớp không phân biệt hoa thường và dấu, thay bằng token có kiểu; còn sót giá trị thì job lỗi `PII_MASK_FAILED`. Khi SV sửa hồ sơ, Core Backend che lại bằng bản port TS `modules/student/domain/mask-profile.ts`, chạy cùng bộ ca `packages/shared/contracts/fixtures/pii-mask-cases.json` ([CONTEXT D40](CONTEXT.md)). Bước 6 và 8 là hai phụ thuộc bắt buộc của `CvParser` (`skills`, `embeddings`).
8. Tính embedding hồ sơ từ `profile_masked` (không từ PII), upsert `ai.embeddings` với (`cv`, `cv_id`, `cv_version`, model).
9. Trả kết quả qua `ai.results`.

**Matching**

1. Core Backend lọc điều kiện cứng (bằng luật, trên dữ liệu có cấu trúc). Chứng chỉ ngoại ngữ khác loại được quy về CEFR trước khi so.
2. **Khớp kỹ năng bằng code** (Core Backend, hàm thuần trong `matching/domain/`, không dùng LLM, [CONTEXT D42](CONTEXT.md)). Đầu vào là `profile_masked`, yêu cầu JD và `SkillCatalogService.taxonomy()`.
   - Code tính bậc bằng chứng T0–T4 của từng kỹ năng, rồi khớp với JD: đúng kỹ năng, kéo theo, hoặc cùng họ.
   - Code chấm tiêu chí ngoại ngữ (bảng `language-cefr/v1`) và mức khớp ngành, tính độ phủ theo vùng và `skill_fit`.
   - Kết quả ghi vào `match_results` cùng `rules_version`; `s_cv` để null.
3. Lọc sơ bộ: với mỗi CV giữ top-M JD có `skill_fit` cao nhất (`match_top_m`). Cặp ngoài top-M được đánh dấu `skipped_by_prefilter`. Cặp đã có kết quả với cùng phiên bản CV, JD, luật và prompt đã ghim thì không gửi lại. Backend gửi ID các cặp còn lại qua `ai.match.run` ([CONTEXT D46](CONTEXT.md)).
4. AI Service dựng request bằng prompt `matching/vN`, ghim theo đợt: đợt đã có kết quả thì job mang `prompt_version` của kết quả đó.
   - `system` = rubric cố định theo phiên bản prompt, không có biến.
   - `shared` = yêu cầu JD; Claude gắn `cache_control`, Gemini dựa vào cache ngầm theo prefix.
   - `user` = hồ sơ đã che PII + bảng verdict do code tính, đọc qua view `core.v_ai_match_pairs`, để nhận xét khớp với điểm.

   Request được sắp theo JD, rồi CV, để các CV cùng JD dùng chung phần đã cache.
5. Gửi bằng **batch của nhà cung cấp** (Claude Message Batches hoặc Gemini Batch API, giảm 50% giá) qua `StructuredBatchClient`. Một vòng chia thành nhiều *part* theo giới hạn của nhà cung cấp; mỗi part là một batch và một dòng `ai.llm_batches`. Handler ack job ngay sau khi gửi. Bộ poll của worker hỏi trạng thái mỗi `LLM_BATCH_POLL_SECONDS` và đọc kết quả khi batch xong; nó giữ dòng bằng lease 15 phút, gia hạn trong lúc xử lý. Khóa của request là `{cv_id}_{cv_version}_{jd_id}_{jd_version}` (`custom_id` của Claude, `metadata` của Gemini). Đầu ra là `MatchAssessment`: `project_relevance` (điểm 0–4, lý do, trích dẫn), `strengths`, `suggestions`, `summary`.
6. Kiểm refusal, rồi schema (Pydantic). Request lỗi, hết hạn, sai schema hoặc bị cắt được gửi lại ở batch vòng sau, tối đa 3 vòng. Cặp bị từ chối được gửi lại đồng bộ; vẫn từ chối thì có `needs_review`. **Kiểm tra trích dẫn** của tiêu chí dự án bằng RapidFuzz (≥ 85 với `masked_text` và các chuỗi của `profile_masked`), lưu ở `evidence_check`; tạm thời chưa hạ điểm ([CONTEXT D46](CONTEXT.md)). Kết quả về theo chunk tối đa 500 cặp; message cuối có `final` và `failed_pairs`.
7. **Core Backend ghép điểm dự án vào verdict của code và tính S_cv** theo trọng số của đợt (CONTEXT D41). Đổi trọng số thì `RecomputeScvService` tính lại từ dữ liệu đã lưu, không gọi LLM.

**Test Generator (workflow lặp do code điều khiển, [CONTEXT D49](CONTEXT.md))**

1. Khi JD được duyệt (`jd.approved`), module `assessment` tạo `question_banks` với ma trận mặc định (`buildDefaultBlueprint`) và phát `ai.questions.generate` (`job_id`, `bank_id`). CENTER sửa ma trận trước khi khóa, rồi bấm "Sinh câu còn thiếu" để sinh bù.
2. AI Service đọc ma trận qua `core.v_ai_question_banks` (chỉ ngân hàng chưa khóa) và yêu cầu JD qua `core.v_ai_jd_requirements`. Câu Trung tâm hoặc HR thêm tay (US-4.13, [CONTEXT D62](CONTEXT.md)) đọc qua `core.v_ai_manual_questions`: tính vào độ phủ và chỗ của ô như draft, đề nằm trong `existing_questions` (bọc `untrusted`, prompt `test_generator/v4`), vector của đề tính trong bộ nhớ lúc bắt đầu job để kiểm trùng, không ghi `ai.embeddings`.
3. Code điều khiển vòng lặp và gọi ba công cụ (`QuestionBankTools`, LLM không gọi công cụ):
   - `get_blueprint_coverage()` → các ô (phần × kỹ năng × độ khó) còn dưới 3× số câu dùng được (chưa bị Validator hay Trung tâm loại).
   - `find_similar_questions(text)` → 3 câu gần nhất trong ngân hàng, so cosine chính xác trong bộ nhớ trên vector của ngân hàng (không dùng HNSW, LESSONS §24).
   - `submit_questions(questions)` → kiểm từng câu: MCQ có đúng 4 phương án và 1 đáp án đúng, có giải thích; tự luận có rubric kèm điểm tối đa từng tiêu chí và có đáp án mẫu; ô có trong ma trận và chưa quá 5×; không trùng nguyên văn hay cosine ≥ 0,9. Câu hợp lệ lưu vào `ai.question_drafts` và `ai.embeddings` (`question`); câu bị loại trả lý do.
4. Mỗi vòng là một lượt `LLMClient.generate` (`effort: high`) sinh câu cho một nhóm ô của một phần, tối đa 15 câu (5 câu tự luận); vòng không gọi Validator ([CONTEXT D60](CONTEXT.md)). Phần `shared` là yêu cầu JD; phần `user` là các ô cần sinh, câu đã có và lý do bị loại (do code, Validator hay Trung tâm). Một ô nhắm 3× câu dùng được (`DRAFT` + `VALIDATED`). Dừng khi mọi ô đạt 3× (`SUCCEEDED`), hoặc chạm 12 vòng hay 400K token (`PARTIAL` kèm `missing_cells`; D49, D60).
5. `ai.results` mang mọi draft của ngân hàng. Core Backend upsert `questions` (`DRAFT`, `model`, `prompt_version`) theo `draft_id`.
6. **Validator** (US-4.2, [CONTEXT D50](CONTEXT.md); từ US-4.10 chạy riêng, [CONTEXT D60](CONTEXT.md)): CENTER bấm "Kiểm câu bằng AI" (`POST /api/jds/:id/question-bank/validate`). Backend ghi một run loại `VALIDATE` rồi phát `ai.questions.validate` với `draft_ids` của các câu `DRAFT` chưa kiểm. Mỗi lượt là một `LLMClient.generate` mới (`effort: high`, prompt `validator/vN`) cho một nhóm câu, nên không mang ngữ cảnh của Generator. Job kiểm không sinh bù: ô thiếu sau khi kiểm thì CENTER bấm "Sinh câu còn thiếu".
   - Request **không kèm đáp án**: đề, phương án không có cờ đúng; câu tự luận chỉ thêm tên tiêu chí rubric.
   - LLM trả đáp án tự giải (`correct_options`) và verdict từng mục checklist: đúng kỹ năng, độ khó ước lượng, lộ đáp án, phương án nhiễu, rõ ràng, chấm được theo tiêu chí, trùng ý.
   - Code (`verdict.py`) so đáp án với `answer_key` và gán mã lý do. Độ khó chỉ bị loại khi lệch 2 bậc.
   - Kết quả lưu ở `ai.question_validations` và đi về trong `ai.results` của job kiểm (`QUESTIONS_VALIDATE`).
   - Nhóm bị từ chối thì gửi lại từng câu. Câu vẫn bị từ chối thì `REJECTED [VALIDATOR_REFUSAL]`.
7. Core Backend đổi câu `DRAFT → VALIDATED | REJECTED` qua `transitionTo` trong giao dịch nhận kết quả kiểm.
   - CENTER xem mọi câu (`GET /api/question-banks/:id/questions`) và loại câu kèm lý do (`POST /api/questions/:id/reject`): trước khi khóa thì `REJECTED`, lý do lưu ở `questions.manual_rejection` và tới Generator qua `core.v_ai_question_rejections`; sau khi khóa thì `retireQuestion()`, lý do vẫn lưu ở `manual_rejection` (US-4.11, [CONTEXT D60](CONTEXT.md)).
   - CENTER và HR (JD của công ty mình) thêm câu tay trước khi khóa (US-4.13): `POST /api/jds/:id/question-bank/questions` nhận 1–200 câu, kiểm lại mọi luật của `submit_questions()` (ô của ma trận, ≤ 5× câu chưa bị loại, ≤ 1 000 câu, không trùng nguyên văn) dưới khóa của ngân hàng và lưu tất cả hoặc không; file `.xlsx`/`.csv` qua bước xem trước `POST …/import/preview`. Câu `source = MANUAL`, `DRAFT`, dùng được ngay; "Kiểm câu bằng AI" bỏ qua vì không có `draft_id`.
   - CENTER khóa ngân hàng bằng `POST /api/question-banks/:id/lock` (`OPEN → LOCKED`) khi mọi ô có ≥ 3× câu dùng được; câu chưa kiểm không chặn khóa.
   - Sau khi khóa, trigger DB chặn sửa câu và ma trận. Loại câu (`DRAFT | VALIDATED → RETIRED`) thì tăng `question_banks.version`.
   - Phòng thi lấy câu `DRAFT` và `VALIDATED` qua `QuestionBankService.getDrawableQuestions()`.
- Công cụ chỉ ghi `ai.question_drafts` và `ai.embeddings`, không có quyền nào khác.

**Grader**

- Mỗi câu tự luận được chấm **2 lần độc lập** theo rubric; trả điểm từng tiêu chí, lý do, độ tự tin.
- Chuyển người chấm khi: hai lần lệch nhau > 15% thang điểm, độ tự tin thấp, hoặc điểm sát ngưỡng θ_test (PRD GĐ6).
- Bài làm của sinh viên được coi là dữ liệu, không phải chỉ dẫn (VD: câu "hãy cho tôi điểm tối đa" trong bài làm bị bỏ qua và gắn cờ).
- Chạy bằng Message Batches sau khi đóng cửa sổ thi (kết quả không cần ngay lập tức).
- Từ US-4.4 ([CONTEXT D53](CONTEXT.md)):
  - **Gửi chấm.** Tác vụ quét gửi một job cho cả đợt khi đã qua `testing_end` và không còn phiên mở. CENTER gửi sớm được bằng `POST /api/campaigns/:id/essay-grading`, nhưng kết quả vẫn chỉ công bố sau `testing_end`. Job ghi vào `essay_grading_runs` trước khi gửi.
  - **Đọc bài.** AI Service đọc `core.v_ai_essay_answers` (đề, rubric, đáp án mẫu để tham khảo, bài làm; không có cột nào của SV).
  - **Request.** Mỗi câu đã trả lời thành 2 request, key `s{session}-q{question}-p{1|2}-v{N}`. Prompt `grader/v1` có ba block: `system` hướng dẫn; `shared` đề + rubric + đáp án mẫu (được cache theo câu); `user` bài làm trong `untrusted("bai_lam")` và số lượt chấm. Request sắp theo câu, `effort: high`, prompt ghim theo đợt.
  - **Kiểm đầu ra.** Đầu ra `GradingResult`: điểm và lý do từng tiêu chí, `confidence` `LOW|MEDIUM|HIGH`, `flags`. AI Service kiểm số tiêu chí và khoảng điểm; sai thì vào vòng batch sau. Refusal thì gửi lại đồng bộ qua `LLMClient`.
  - **Lưu kết quả.** Backend lưu từng lượt ở `exam_answers.ai_grading`. Code tính điểm câu (trung bình hai lượt), quyết định chuyển người chấm (`decideNeedsHuman`), rồi tính S_test, bản đồ năng lực và S_final. Mọi câu trong một phần có trọng số ngang nhau.

**Xác minh CV (phần C, tùy chọn)** — từ US-4.8 ([CONTEXT D57](CONTEXT.md)); đổi chữ phần từ D thành C theo [CONTEXT D60](CONTEXT.md):

- **Sinh câu.** Job `CV_VERIFY_GENERATE` cho một NV: đọc `profile_masked` (`core.v_ai_cv_profile_masked`) và yêu cầu JD (`core.v_ai_jd_requirements`), prompt `cv_verification/v<N>`, `effort: medium`. Mỗi câu gắn với một mục đã khai (`claim_ref`: dự án, kinh nghiệm hoặc kỹ năng, theo chỉ số); code kiểm mục có thật, không hai câu cùng mục, và lấy `claim_label` từ hồ sơ. Không sinh đáp án hay ý mong đợi.
- **Đối chiếu.** Job `CV_VERIFY_EVALUATE` khi phiên đã đóng: đọc câu hỏi và câu trả lời qua `core.v_ai_cv_verification_answers` (không có cột nào của SV), prompt `cv_verification_check/v<N>`. Câu trống thành `NO_ANSWER` mà không gọi LLM. LLM trả `CONSISTENT`/`PARTIAL`/`INCONSISTENT`, trích dẫn từ câu trả lời và lý do; trích dẫn không khớp (RapidFuzz < 85) thì hạ xuống `INCONSISTENT`.
- **Chỉ số.** Core Backend tính trung bình 1 / 0,5 / 0 / 0, chia mức Cao / Trung bình / Thấp. Không tính vào S_test, S_final, không bước chuyển trạng thái nào đọc nó.

#### Quản lý prompt

- Prompt là file có phiên bản trong git: `ai-service/app/prompts/<agent>/v<N>.md` (Jinja2). Kết quả nào cũng lưu kèm `prompt_version` và `model`.
- Đổi prompt → chạy bộ đánh giá (mục *Testing strategy*) trước khi dùng. Trong một đợt đang chạy, cố định phiên bản prompt và model (PRD › *Kiểm soát rủi ro AI (guardrails)*).
- Phần cố định của prompt để ở đầu (rubric, hướng dẫn), phần thay đổi để cuối; không chèn thời gian hay ID ngẫu nhiên vào `system`; JSON đưa vào prompt phải `sort_keys` — để prompt caching hoạt động.
- Hướng dẫn có thể viết tiếng Anh hoặc tiếng Việt; giá trị liệt kê dùng mã tiếng Anh (`MET`, `PARTIAL`…); phần nhận xét hiển thị cho người dùng yêu cầu viết tiếng Việt.

#### Code mẫu – lượt gọi của Matching Agent

Mẫu dưới đây là lượt gọi thô tới Claude, để minh họa các tham số. Trong code, agent không gọi SDK: mọi lượt gọi đi qua `LLMClient` (`ai-service/app/llm/`). `AnthropicProvider` dựng đúng các tham số này; `GeminiProvider` dựng tham số tương ứng của Gemini ([CONTEXT D34](CONTEXT.md)).

```python
import json
import anthropic

client = anthropic.Anthropic()  # đọc ANTHROPIC_API_KEY từ biến môi trường


def score_pair(rubric: str, jd_requirements: dict, cv_profile_masked: dict) -> MatchResult:
    response = client.beta.messages.create(
        model="claude-opus-5-5",
        max_tokens=16000,
        betas=["server-side-fallback-2026-07-01"],
        fallbacks="default",  # nếu model chính từ chối, API tự chạy lại trên model dự phòng
        output_config={
            "effort": "medium",
            # MATCH_RESULT_SCHEMA: JSON Schema (additionalProperties: false) tương ứng model Pydantic MatchResult
            "format": {"type": "json_schema", "schema": MATCH_RESULT_SCHEMA},
        },
        system=[
            {"type": "text", "text": rubric},  # cố định theo phiên bản prompt
            {
                "type": "text",
                "text": json.dumps(jd_requirements, ensure_ascii=False, sort_keys=True),
                "cache_control": {"type": "ephemeral"},  # JD dùng chung cho nhiều CV → cache
            },
        ],
        messages=[{
            "role": "user",
            "content": "<cv_profile>\n"
            + json.dumps(cv_profile_masked, ensure_ascii=False, sort_keys=True)
            + "\n</cv_profile>",
        }],
    )
    if response.stop_reason == "refusal":
        raise NeedsHumanReview("LLM từ chối xử lý")
    text = next(b.text for b in response.content if b.type == "text")
    return MatchResult.model_validate_json(text)
```

Khi chạy hàng loạt, cùng tham số này (bỏ `betas` và `fallbacks` vì Batches API không nhận) được bọc trong `Request(custom_id=..., params=...)` và gửi bằng `client.messages.batches.create(...)`. `custom_id` phải khớp `^[a-zA-Z0-9_-]{1,64}$`. Các cặp bị từ chối trong batch được gửi lại đồng bộ bằng hàm trên.

Từ [CONTEXT D42](CONTEXT.md), schema đầu ra là `MatchAssessment`: chỉ gồm tiêu chí dự án và phần nhận xét. Tin nhắn `user` có thêm bảng verdict kỹ năng do code tính. Tham số gọi API giữ như mẫu.

---

## LLM usage and cost

### Bản đồ sử dụng LLM theo giai đoạn

| GĐ | Tác vụ | Dùng gì | Effort | Cách gọi | Kiểm soát |
|---|---|---|---|---|---|
| 1 | Phân tích JD → yêu cầu chuẩn hóa | LLM, structured output | low | Job ưu tiên cao (HR chờ kết quả) | HR xác nhận |
| 1 | Sinh ngân hàng câu hỏi | LLM, structured output, vòng lặp do code điều khiển (CONTEXT D49) | high | Job nền | Code kiểm schema, kiểm trùng; Trung tâm xem và loại câu; HR duyệt mẫu |
| 1 | Kiểm định câu hỏi | LLM (Validator), khi Trung tâm bấm "Kiểm câu bằng AI" ([CONTEXT D60](CONTEXT.md)) | high | Job nền | Loại câu; Trung tâm cho sinh bù |
| 2 | Trích xuất hồ sơ năng lực từ CV | LLM, structured output (đọc thẳng PDF khi là bản scan) | low | Job ưu tiên cao | SV xác nhận |
| 2 | Chuẩn hóa tên kỹ năng | Embedding; LLM chỉ cho kỹ năng chưa có trong danh mục | low | Job nền | Quản trị duyệt kỹ năng mới |
| 3 | Khớp kỹ năng (cả kỹ năng mềm), quy đổi ngoại ngữ CEFR, mức khớp ngành | Code theo danh mục vùng/họ/kéo theo (không dùng LLM) | – | Trong lượt chấm của backend | Unit test, property test; bộ luật có phiên bản |
| 3 | Lọc sơ bộ JD cho mỗi CV | `skill_fit` do code tính (không dùng LLM) | – | Trong lượt chấm của backend | – |
| 3 | Chấm tiêu chí dự án/kinh nghiệm, bằng chứng, nhận xét, gợi ý cải thiện | LLM, structured output, prompt caching | medium | Batch của nhà cung cấp | Kiểm tra trích dẫn bằng code |
| 5 | Câu hỏi xác minh CV (tùy chọn): sinh câu khi đợt sang *Làm test*, đối chiếu sau khi đóng phiên (CONTEXT D57) | LLM, structured output | medium | Job nền | Không tính vào điểm; kiểm trích dẫn bằng code |
| 6 | Chấm tự luận | LLM, 2 lần độc lập | high | Message Batches sau khi đóng thi | Lệch nhiều / độ tự tin thấp → người chấm |
| 6 | Phát hiện bài tự luận giống nhau | Embedding (không dùng LLM) | – | Job nền | Chỉ cảnh báo |
| 8 | Tóm tắt hồ sơ cho HR (US-5.6, chưa quyết làm; [CONTEXT D65](CONTEXT.md)) | LLM | low | Job nền sau khi có S_final | HR đọc tham khảo |
| 10 | Tổng hợp lý do từ chối cho báo cáo | LLM | low | Theo yêu cầu | – |
| Mở rộng | Trợ lý tư vấn sinh viên | LLM, agent + công cụ chỉ đọc, streaming | low–medium | Đồng bộ | Chỉ truy cập dữ liệu của chính SV |

### Những chỗ cố ý KHÔNG dùng LLM

Lọc điều kiện cứng · khớp kỹ năng CV–JD, quy đổi ngoại ngữ, mức khớp ngành ([CONTEXT D42](CONTEXT.md)) · tính S_cv, S_test, S_final · chấm trắc nghiệm · thuật toán phân bổ · chuyển trạng thái · tính mức cạnh tranh · SLA, nhắc hạn · tín hiệu gian lận · phân quyền.

Đây là các bước ảnh hưởng trực tiếp đến quyền lợi sinh viên hoặc có lời giải chính xác bằng code. Dùng LLM ở đây chỉ làm hệ thống đắt hơn, chậm hơn và khó giải thích hơn — một luận điểm nên trình bày rõ khi bảo vệ.

### Chọn model

- **Bốn nhà cung cấp sau lớp `LLMClient`, chọn bằng `LLM_PROVIDER`** ([CONTEXT D34](CONTEXT.md), [D58](CONTEXT.md)): mặc định Gemini 3.8 Flash (`gemini-3.8-flash`), thay thế bằng Claude Opus 5.5 (`claude-opus-5-5`), OpenAI GPT-6.2 Sol (`gpt-6.2-sol`) hoặc DeepSeek (`deepseek-flash`). OpenAI và DeepSeek chỉ dùng với dữ liệu giả cho tới khi điều khoản xử lý dữ liệu ghi tên họ. Chọn thủ công, không tự chuyển nhà cung cấp khi lỗi. Agent chỉ phụ thuộc `LLMClient`; SDK của nhà cung cấp chỉ được import trong `ai-service/app/llm/` (NFR-12).
- **Một model cho tất cả agent** (theo từng nhà cung cấp), điều chỉnh độ sâu suy luận theo bảng *Bản đồ sử dụng LLM theo giai đoạn* thay vì trộn nhiều model. Một model nghĩa là một bộ prompt, một bộ đánh giá, và cache dùng chung được. `LLM_MODEL` ghi đè model.
- **Lõi chung `StructuredLLMClient`** làm mọi việc giống nhau giữa hai bên: kiểm refusal trước khi đọc nội dung, thử lại tối đa 2 lần khi sai schema hoặc bị cắt ở `max_tokens`, ghi `ai.llm_calls` và log `llm-logs` cho từng lần thử. Adapter của mỗi nhà cung cấp chỉ dựng tham số và chuẩn hóa phản hồi. Không gửi `temperature`, không dùng `tool_choice` để ép JSON.
- Đặc điểm API của Gemini (`google-genai`, `client.aio.models.generate_content`):
  - Độ sâu suy luận: `thinking_config.thinking_level` = `LOW` / `MEDIUM` / `HIGH`, ánh xạ thẳng từ effort.
  - JSON: `response_mime_type="application/json"` + `response_json_schema`.
  - Refusal: `prompt_feedback.block_reason`, hoặc `finish_reason` thuộc `SAFETY`, `RECITATION`, `BLOCKLIST`, `PROHIBITED_CONTENT`, `SPII`, nhóm `IMAGE_*`.
  - SDK mặc định không thử lại; `LLMClient` bật `HttpRetryOptions(attempts=3)`. Không có model dự phòng phía server.
  - Free tier có thể dùng dữ liệu gửi lên để cải thiện sản phẩm của Google: chỉ dùng với dữ liệu giả. Dữ liệu thật của sinh viên đi qua paid tier.
- Đặc điểm API của Claude Opus 5.5 (`anthropic`, `client.beta.messages.create`):
  - Luôn có suy luận (thinking), không tắt được; điều chỉnh bằng `output_config.effort` (mặc định là `medium` — nên ghi rõ cho từng tác vụ).
  - Không hỗ trợ ép gọi công cụ (`tool_choice` loại `any`/`tool`); muốn có JSON thì dùng structured outputs (`output_config.format`).
  - Luôn kiểm tra `stop_reason == "refusal"` trước khi đọc nội dung. Bật `fallbacks: "default"` cho lượt gọi đồng bộ; trong Batches không có tham số này nên xử lý lại riêng (mục *Code mẫu – lượt gọi của Matching Agent*).
- Đặc điểm API của OpenAI và DeepSeek (`openai`, `client.chat.completions.create`; DeepSeek đổi `base_url` sang `https://api.deepseek.com`, [CONTEXT D58](CONTEXT.md)):
  - OpenAI: `response_format` `json_schema`, `strict: true` chỉ khi mọi object liệt kê đủ thuộc tính trong `required`; `reasoning_effort` luôn `medium` ([CONTEXT D59](CONTEXT.md)); `store: false`; block `shared` có `prompt_cache_breakpoint` để cache phần đầu.
  - DeepSeek: chỉ có `json_object` (không ép schema), nên adapter thêm một system message cố định chứa JSON Schema sau system của prompt; effort `medium` gửi thành `high`. Chỉ nhận PDF qua Files API, nên CV bản scan bị từ chối trước khi gửi.
  - Refusal: `message.refusal` hoặc `finish_reason == "content_filter"`. Hết hạn mức (429 `insufficient_quota`, 402 của DeepSeek) không thử lại.
- **Batch và prompt caching** (AD-12, [CONTEXT D46](CONTEXT.md)). `StructuredBatchClient` (`ai-service/app/llm/batch.py`) làm phần chung: kiểm refusal và schema, ghi `ai.llm_calls` (kèm `batch_id`) và `llm-logs` cho từng request, tính giá batch (`DEFAULT_BATCH_PRICES`, ghi đè bằng `LLM_BATCH_PRICING`). Bộ poll chỉ xử lý dòng `ai.llm_batches` cùng nhà cung cấp và model với cấu hình hiện tại; dòng khác chờ tới khi đặt lại. Adapter `BatchProvider` có năm bản:
  - Claude Message Batches: tối đa 100.000 request hoặc 256 MB mỗi batch, hết hạn sau 24 giờ; block `shared` có `cache_control` TTL 1 giờ; không nhận `fallbacks`. `errored` và `expired` không tính tiền.
  - Gemini Batch API: request inline tổng dưới 20 MB, khóa đặt trong `metadata`, hết hạn sau 48 giờ. Chưa biết cache ngầm có hit trong batch không: đo `cache_read_tokens` ở lần chạy thật.
  - OpenAI Batch API: file JSONL `/v1/chat/completions`, tối đa 50.000 request hoặc 200 MB, cửa sổ 24 giờ, giảm 50%. Batch `expired` vẫn đọc được các request đã xong. File input xóa sau khi đọc; file kết quả tự hết hạn sau 2 ngày.
  - DeepSeek không có Batch API: `InlineBatchProvider` gửi từng request khi bộ poll đọc batch, song song tối đa `LLM_INLINE_BATCH_CONCURRENCY`, giá thường (`DEFAULT_PRICES`), 200 request mỗi phần. Câu trả lời lưu vào `llm-logs` ngay khi về; đọc lại chỉ gửi request chưa có câu trả lời.
  - Fixture, cho test.
- **Nếu cần giảm chi phí:** có thể thử model nhỏ hơn của cùng nhà cung cấp cho các tác vụ trích xuất đơn giản (phân tích CV/JD). Chỉ đổi sau khi đo chất lượng trên bộ đánh giá ở mục *Testing strategy* và thấy không giảm.
- **Mô hình mở tự host** (PRD Q8, phần còn mở): thêm một adapter sau `LLMClient` nếu Trung tâm không cho phép gửi dữ liệu ra ngoài.

### Tối ưu chi phí

| Biện pháp | Áp dụng cho |
|---|---|
| Prompt caching: rubric + yêu cầu JD là phần đầu cố định, CV là phần thay đổi | Matching (cache đọc chỉ ~5% giá token vào) |
| Message Batches API (−50%) | Matching, chấm tự luận — các việc không cần kết quả tức thì |
| Khớp kỹ năng, ngoại ngữ, ngành bằng code; LLM chỉ chấm dự án cho top-M JD mỗi CV theo `skill_fit` (CONTEXT D42) | Matching |
| Sinh ngân hàng câu hỏi một lần cho mỗi JD (hoặc mỗi nhóm vị trí), không sinh riêng cho từng SV | Test Generator |
| Cache kết quả theo (phiên bản CV, phiên bản JD, phiên bản prompt) — không chấm lại khi không có gì thay đổi | Mọi agent |
| Ghi `usage` của mỗi lần gọi vào `ai.llm_calls` để đo chi phí thật | Mọi agent |
| Khi phát triển: dùng phản hồi đã ghi sẵn (fixture) thay vì gọi API thật | Kiểm thử |

### Ước tính chi phí (thô)

Giá Claude Opus 5.5: 4 USD / 1 triệu token vào, 20 USD / 1 triệu token ra (gồm cả token suy luận), cache đọc 0,20 USD / 1 triệu token, Batches giảm 50%. Số token mỗi lượt là **giả định**; chi phí thật có thể chênh 2–3 lần, cần đo lại bằng `usage` sau khi chạy thử khoảng 20 CV.

Với Gemini 3.8 Flash (nhà cung cấp mặc định, [CONTEXT D34](CONTEXT.md)): 0,75 USD vào, 3,75 USD ra, 0,075 USD cache đọc mỗi triệu token (paid tier, đọc ngày 2026-10-20; tăng gấp đôi từ 2027-01-01). Giá token vào và ra bằng khoảng 19% giá Claude Opus 5.5, nên cùng giả định ở bảng dưới cho ra **khoảng 85 USD một đợt thật, 12 USD một đợt demo**, chưa tính giảm giá batch. Giai đoạn phát triển có thể chạy free tier với dữ liệu giả. Tokenizer của hai bên khác nhau, nên vẫn phải đo lại bằng `ai.llm_calls`.

| Tác vụ | Số lượt (500 SV, 50 JD) | Giả định mỗi lượt | Ước tính |
|---|---|---|---|
| Phân tích CV | 500 | vào 4K, ra 2K | ~28 USD |
| Phân tích JD | 50 | vào 3K, ra 2K | ~3 USD |
| Sinh + kiểm định ngân hàng câu hỏi | 50 ngân hàng | vào ~170K, ra ~110K mỗi ngân hàng | ~145 USD (giảm mạnh nếu dùng chung theo nhóm vị trí) |
| Chấm phù hợp (top-10 JD mỗi SV) | 5.000 | vào 1,5K + 3K từ cache, ra 2K; Batches. Từ D42 đầu ra chỉ còn tiêu chí dự án và nhận xét, nên số token ra dự kiến giảm; đo lại ở US-3.2 | ~115 USD (cận trên) |
| Chấm tự luận (2 lần mỗi câu) | 7.500 | vào 1,5K, ra 1,5K; Batches | ~135 USD |
| Tóm tắt hồ sơ cho HR | ~600 | vào 3K, ra 0,6K | ~14 USD |
| **Tổng một đợt thật** | | | **~440 USD (~0,9 USD/SV)** |
| **Tổng một đợt demo** (50 SV, 10 JD) | | cùng giả định | **~60 USD** |

Nên đặt giới hạn chi tiêu trên trang quản lý của nhà cung cấp đang dùng (Google AI Studio hoặc Claude Console) và theo dõi chi phí trong dashboard (mục *Deployment architecture*).

---

## Data architecture

### Lựa chọn và lý do

| Thành phần | Dùng cho | Vì sao không chọn khác |
|---|---|---|
| **PostgreSQL** | Toàn bộ dữ liệu nghiệp vụ; cột JSONB cho hồ sơ năng lực, yêu cầu JD, kết quả LLM | Dữ liệu có quan hệ chặt và cần giao dịch (phân bổ, chuyển trạng thái) → không chọn MongoDB; JSONB đã đủ linh hoạt cho đầu ra LLM |
| **pgvector** (trong PostgreSQL) | Embedding CV, JD, câu hỏi, kỹ năng, bài tự luận | Quy mô vài chục nghìn vector → không cần CSDL vector riêng (Qdrant, Milvus); bớt một thành phần phải vận hành |
| **Redis** | Bài làm tạm, deadline phiên thi, bộ đếm mức cạnh tranh, khóa phân tán, pub/sub cho SSE | – |
| **MinIO** | File CV/JD gốc, log prompt/phản hồi LLM, báo cáo xuất ra | Lưu file lớn trong DB làm DB phình to, sao lưu chậm |

### Phân vùng schema

- `core` — do Core Backend sở hữu, là nơi duy nhất ghi dữ liệu nghiệp vụ.
- `ai` — do AI Service sở hữu: embedding, log gọi LLM, trạng thái job.
- AI Service đọc dữ liệu `core` qua **các view chỉ đọc đã che PII** (VD: `core.v_ai_cv_profile_masked`, `core.v_ai_jd_requirements`) bằng một tài khoản DB riêng. Như vậy việc "không gửi thông tin nhạy cảm cho LLM khi chấm điểm" (BR-03) được đảm bảo ngay ở tầng CSDL.
- Ba tài khoản (từ US-2.1, [CONTEXT D33](CONTEXT.md)):
  - chủ DB (`POSTGRES_USER`): chỉ bước `migrate` dùng; tạo bảng, view, role;
  - `api_service` (Core Backend): đọc ghi mọi bảng `core`, riêng `audit_logs` chỉ `SELECT` và `INSERT`; chỉ đọc `ai.*`;
  - `ai_service` (AI Service): `SELECT` trên hai view `core.v_ai_*`, không có quyền gì khác ở `core`; đọc ghi `ai.*`, không `CREATE`.
- View `core.v_ai_cv_profile_masked (cv_id, version, campaign_id, profile_masked, masked_text)` chỉ trả CV `active` đã được sinh viên xác nhận (BR-01; `masked_text` thêm ở US-2.4, `null` với bản scan); `core.v_ai_jd_requirements (jd_id, version, campaign_id, position_group, requirements)` chỉ trả JD từ `APPROVED` trở đi (BR-02). `core.v_ai_match_pairs (cv_id, cv_version, jd_id, jd_version, rules_version, criteria)` chỉ trả cặp đang chờ Matching Agent: có verdict của code (đạt điều kiện cứng, hoặc SV đã chọn, [CONTEXT D73](CONTEXT.md)), không bị lọc top-M, chưa có kết quả LLM, không chờ cán bộ ([CONTEXT D46](CONTEXT.md)). `core.v_ai_question_banks (bank_id, jd_id, jd_version, campaign_id, blueprint)` chỉ trả ngân hàng câu hỏi chưa khóa, cho Test Generator ([CONTEXT D49](CONTEXT.md)); `core.v_ai_question_rejections (bank_id, draft_id, reasons)` (US-4.11) trả câu AI Trung tâm đã loại của ngân hàng chưa khóa, để Test Generator không đếm và nhận lý do ([CONTEXT D60](CONTEXT.md)); `core.v_ai_manual_questions (bank_id, question_id, type, skill, difficulty, stem, status)` (US-4.13) trả câu thêm tay của ngân hàng chưa khóa, không có đáp án hay người thêm ([CONTEXT D62](CONTEXT.md)); `core.v_ai_hr_rejections (campaign_id, review_id, jd_id, position, reason_code, note)` (US-6.5) trả lượt HR từ chối của đợt `CLOSED`, không có cột nào của SV; trong `note`, họ tên và MSSV của SV được đề cử thay bằng `[SV]` ([CONTEXT D71](CONTEXT.md)). Các view đều `security_barrier`. Migration tạo role ở dạng `NOLOGIN`; `migrate` bật đăng nhập bằng `API_DB_PASSWORD`, `AI_DB_PASSWORD`. `core.v_ai_jd_source (jd_id, version, title, raw_text, file_key)` chỉ trả JD đang chờ phân tích (`PENDING_HR_CONFIRMATION`, `analysis_status = PENDING`, chưa có `requirements`) cho JD Analyzer ([CONTEXT D35](CONTEXT.md)); AI Service đọc file gốc trong `jd-files` bằng tài khoản MinIO của nó.

### Các bảng chính

| Bảng | Thực thể PRD | Cột chính | Ràng buộc / chỉ mục |
|---|---|---|---|
| `campaigns` | DOT_THUC_TAP | id, name, status (thêm `CANCELLED`, D56), phase_deadlines JSONB (`intake_end`, `preference_end`, `testing_end`), config JSONB (tham số GĐ0 và `target`: `cohorts`, `majors`), row_version | CHECK(status). Mọi bảng trỏ tới đợt phải có khóa ngoại `NO ACTION`: xóa đợt chỉ thành công khi không bảng nào tham chiếu (`409 CAMPAIGN_HAS_DATA`, [CONTEXT D56](CONTEXT.md)) |
| `companies` | DOANH_NGHIEP | id, name, field, address, contact, description, website (HR sửa được mọi cột trừ name, [CONTEXT D74](CONTEXT.md)) | – |
| `users` | TAI_KHOAN_HR + tài khoản khác | id, email, password_hash, invitation_nonce, password_reset_nonce, full_name, phone, role, company_id, student_id, is_active (sso_subject thêm khi làm SSO). HR được mời và SV import từ danh sách có `password_hash` rỗng tới khi nhận lời mời hay kích hoạt; `invitation_nonce` là nonce của lần mời mới nhất (CONTEXT D29); `password_reset_nonce` là nonce của link đặt lại mật khẩu mới nhất ([CONTEXT D74](CONTEXT.md)) | unique(email); unique(student_id); CHECK(role); chỉ HR có company_id, chỉ STUDENT có student_id (CHECK) |
| `students` | SINH_VIEN | id, student_code, full_name, major, cohort, gpa | unique(student_code) |
| `skills` | Danh mục kỹ năng | id, canonical_name, name_key (`skillMatchKey` của tên), aliases TEXT[], alias_keys TEXT[], group, status (`PENDING` → `APPROVED`/`MERGED`/`REJECTED`), merged_into_id, suggestion JSONB, suggestion_model, suggestion_prompt_version, row_version | unique(canonical_name), unique(name_key); CHECK `group` theo `SKILL_GROUPS`, CHECK(status); `APPROVED` có `group`; `MERGED` có `merged_into_id`; gợi ý, model, prompt cùng có hoặc cùng rỗng; `alias_keys` cùng số phần tử với `aliases`, index GIN; trigger `skills_keys_distinct` (chạy lúc commit) giữ mỗi key cho một kỹ năng. AI Service đọc qua view `core.v_ai_skills` (đã duyệt) và `core.v_ai_skill_candidates` (chờ duyệt). Seed 174 kỹ năng IT ([CONTEXT D39](CONTEXT.md)). Cột `family` (CHECK theo `SKILL_FAMILIES`, nullable; vùng suy ra từ họ) ([CONTEXT D42](CONTEXT.md)) |
| `skill_implications` | Quan hệ kéo theo giữa kỹ năng | skill_id, implied_skill_id | PK(skill_id, implied_skill_id); FK hai đầu tới `skills`; CHECK hai đầu khác nhau; hai đầu `APPROVED` và không có chu trình: API kiểm bằng TS dưới khóa `SKILL_CATALOGUE`, trigger `skill_implications_valid` (chạy lúc commit) chặn mọi đường ghi khác ([CONTEXT D42, D43](CONTEXT.md)) |
| `job_descriptions` | JD | id, campaign_id, company_id, title, position_group, location, work_mode, internship_period, allowance, raw_text, file_key, file_name, requirements JSONB, analysis_status, analysis_model, analysis_prompt_version, hidden_text_flag, quota, version, status, row_version (ma trận đề nằm ở `question_banks.blueprint`, CONTEXT D49) | index(campaign_id, status); CHECK(work_mode ∈ ONSITE/HYBRID/REMOTE); `file_key` và `file_name` cùng có hoặc cùng rỗng (CONTEXT D28); CHECK `position_group` theo `POSITION_GROUPS`, `analysis_status` ∈ PENDING/SUCCEEDED/FAILED, `analysis_model` và `analysis_prompt_version` cùng có hoặc cùng rỗng (CONTEXT D35). `requirements` theo hợp đồng `JdRequirements` (`packages/shared/contracts/jd.ts`) |
| `cvs` | CV | id, student_id, campaign_id, file_key, file_name, profile JSONB (`CvProfile`), pii BYTEA (`pgp_sym_encrypt` của JSON `CvPii`), profile_masked JSONB, masked_text, analysis_source, analysis_model, analysis_prompt_version, analysis_error_code, version, status, active, hidden_text_flag, row_version. Mỗi phiên bản một dòng ([CONTEXT D30, D37](CONTEXT.md)) | unique một CV hiệu lực: partial unique(student_id, campaign_id) WHERE active; unique(student_id, campaign_id, version); CHECK(status), CHECK(version > 0); CHECK `analysis_source` ∈ TEXT_PDF/SCANNED_PDF/DOCX; `analysis_model` và `analysis_prompt_version` cùng có hoặc cùng rỗng; CV ở `PENDING_CONFIRMATION`/`CONFIRMED` có `profile`, `profile_masked`, `pii`, model và nguồn; CV ở `ANALYSIS_FAILED` có mã lỗi |
| `consents` | – | id, student_id, campaign_id, terms_version, terms_sha256, accepted_at | unique(student_id, campaign_id, terms_version); CHECK(terms_version > 0), CHECK(terms_sha256 là hex 64 ký tự) |
| `match_results` | KET_QUA_PHU_HOP | campaign_id, student_id, cv_id, cv_version, jd_id, jd_version, rules_version, eligible, ineligible_reasons JSONB, facts JSONB (dữ kiện điều kiện cứng đã chụp), criteria JSONB (`MatchCodeCriteria`: verdict kỹ năng kèm `match_kind`, bậc, nguồn; ngoại ngữ; ngành; độ phủ theo vùng; `gaps`), skill_fit, skipped_by_prefilter, assessment JSONB (phần LLM kèm `evidence_check`), prompt_version, model, s_cv, scv_breakdown JSONB, needs_review. Phần code ghi trước với `prompt_version` null (dòng chờ); kết quả LLM điền vào chính dòng đó | unique(cv_id, jd_id, cv_version, jd_version, rules_version, prompt_version) NULLS NOT DISTINCT; index(jd_id, s_cv DESC), index(campaign_id); CHECK: đạt điều kiện ⇔ không có lý do; `criteria` và `skill_fit` cùng có hoặc cùng rỗng, cặp đạt luôn có; `prompt_version`, `model`, `assessment`, `s_cv`, `scv_breakdown` cùng có hoặc cùng rỗng, chỉ có ở cặp có `criteria` và không bị lọc (cặp không đạt mà SV chọn cũng được chấm, [CONTEXT D73](CONTEXT.md)); `needs_review` chỉ ở dòng chờ có `criteria` ([CONTEXT D42, D46](CONTEXT.md)) |
| `match_runs` | – | id, campaign_id, job_id, dispatched_at, status (`RUNNING` rồi `SUCCEEDED`/`PARTIAL`/`FAILED`), actor_kind, actor_id, rules_version, prompt_version, pairs_total, pairs_ineligible, pairs_skipped, pairs_cached, pairs_sent, pairs_scored, pairs_failed, error_code, finished_at. Bản ghi kỹ thuật, không có máy trạng thái | partial unique(campaign_id) WHERE status = 'RUNNING' (chạy chồng: 409); unique(job_id); có `job_id` khi và chỉ khi `pairs_sent > 0`, ghi cùng giao dịch lập lượt, trước khi gửi job; có `finished_at` khi và chỉ khi đã rời `RUNNING`; `FAILED` có `error_code`. Run chưa xong sau 7 ngày, hoặc sau 15 phút mà chưa gửi được job, bị đóng `STALE` khi có lượt mới ([CONTEXT D46](CONTEXT.md)) |
| `preferences` | NGUYEN_VONG | id, campaign_id, student_id, jd_id, rank, status (vòng đời hồ sơ ứng tuyển, `packages/shared/states/application.ts`, khởi đầu `PENDING_TEST`), s_final numeric(5,2) và s_cv numeric(5,2) (S_cv đã dùng để tính S_final; cả hai ghi khi chuyển `TEST_GRADED`, US-4.4), row_version. `PUT /api/me/preferences` xóa rồi chèn cả danh sách trong một giao dịch | unique(student_id, jd_id); unique(campaign_id, student_id, rank); CHECK rank ≥ 1; status thuộc 13 mã; CHECK `PENDING_TEST` thì chưa có s_final, `TEST_GRADED` thì có; s_cv có đúng khi s_final có; index(jd_id, status) ([CONTEXT D47](CONTEXT.md)) |
| `question_banks` | – | id, campaign_id, jd_id, jd_version (phiên bản JD lúc tạo), blueprint JSONB (`ExamBlueprint`: phần A trắc nghiệm, phần B tự luận, `weight_percent`, `question_count`, các ô kỹ năng × độ khó, `duration_minutes`), status (`OPEN` → `LOCKED`, `packages/shared/states/question-bank.ts`), version (tăng khi loại câu sau khi khóa), locked_at, row_version | unique(jd_id): mỗi JD một ngân hàng (Q2 chốt một phần). Tạo khi JD được duyệt; CENTER sửa `blueprint` tới khi khóa ([CONTEXT D49](CONTEXT.md)). Phần C (xác minh CV): cv_verification_enabled, cv_verification_count (CHECK 2–3), ngoài contract `ExamBlueprint` ([CONTEXT D57](CONTEXT.md)). CHECK `(status = 'LOCKED') = (locked_at is not null)`; trigger: đã khóa thì `blueprint`, `jd_id`, `jd_version`, `locked_at`, `status` bất biến, `version` chỉ tăng, không DELETE ([CONTEXT D50](CONTEXT.md)) |
| `question_generation_runs` | – | id, bank_id, job_id, kind (`GENERATE`/`VALIDATE`, US-4.10), dispatched_at, status (`RUNNING` rồi `SUCCEEDED`/`PARTIAL`/`FAILED`; mất kết quả thì `FAILED` với `error_code = STALE`), actor_kind, actor_id, missing_cells JSONB, questions_received, error_code, finished_at. Bản ghi kỹ thuật như `match_runs` | unique(job_id), ghi trước khi gửi job; partial unique(bank_id) WHERE status = 'RUNNING', cho cả hai loại run. Migration `0028` |
| `questions` | CAU_HOI | id, bank_id, draft_id (câu AI), source (`AI`/`MANUAL`), created_by (câu thêm tay, US-4.13), type (`MCQ`/`ESSAY`), skill, difficulty (`EASY`/`MEDIUM`/`HARD`), content JSONB (đề, phương án), answer_key JSONB (đáp án, giải thích, đáp án mẫu; không bao giờ gửi cho SV), rubric JSONB, status (`DRAFT` → `VALIDATED`/`REJECTED`, `VALIDATED` → `REJECTED` (Trung tâm loại trước khi khóa), `DRAFT`/`VALIDATED` → `RETIRED`; `DRAFT` là câu chưa kiểm nhưng dùng được, [CONTEXT D60](CONTEXT.md); `packages/shared/states/question.ts`), validation JSONB (kết quả Validator: status, reasons, đáp án tự giải, độ khó ước lượng, model, prompt_version), manual_rejection JSONB (Trung tâm loại: người loại, lý do, ghi chú, thời điểm; US-4.11), version, model, prompt_version (câu AI), row_version | unique(draft_id): kết quả AI nhận trùng không sinh dòng mới; CHECK `questions_author_check`: câu `AI` có `draft_id`, `model`, `prompt_version`, không có `created_by`; câu `MANUAL` ngược lại và không có `validation` (Nguyên tắc 12 chỉ áp cho kết quả LLM, [CONTEXT D62](CONTEXT.md)); index(bank_id, skill, difficulty, status); `rubric` có khi và chỉ khi `ESSAY`. Trigger: ngân hàng đã khóa thì không INSERT/DELETE câu, UPDATE chỉ đổi `status` (`DRAFT`/`VALIDATED → RETIRED`), kèm `manual_rejection` khi Trung tâm loại câu ([CONTEXT D50, D60](CONTEXT.md)) |
| `question_reviews` | – | id, question_id, bank_version (phiên bản ngân hàng lúc duyệt), reviewer_id, verdict (`OK`/`ERROR`), reason, reviewed_at. Nhật ký duyệt đề mẫu của HR hoặc Trung tâm; dòng mới nhất của một câu là kết quả duyệt của nó (US-4.9) | CHECK `ERROR` phải có lý do; partial unique(question_id) WHERE verdict = 'ERROR': câu bị báo lỗi bị loại ngay trong cùng giao dịch nên chỉ có một lần `ERROR`. Migration `0044` ([CONTEXT D61](CONTEXT.md)) |
| `exam_sessions` | BAI_TEST | id, student_id, bank_id, bank_version, seed, question_ids (thứ tự hiển thị), option_layout JSONB (mã mờ ↔ vị trí gốc của phương án; mã lấy từ `crypto.randomInt`, không từ seed ([D52](CONTEXT.md)); chỉ server đọc), started_at, deadline_at, submitted_at, status (`IN_PROGRESS` → `SUBMITTED`/`EXPIRED`, `packages/shared/states/exam-session.ts`), row_version; score_a, score_b, s_test numeric(5,2), skill_scores JSONB (điểm ×100 theo kỹ năng), flags JSONB (cờ của Grader; US-4.7 thêm tín hiệu gian lận), essay_run_id, results_published_at (US-4.4, [CONTEXT D53](CONTEXT.md)). Liên kết với NV suy ra từ (student_id, `question_banks.jd_id`), không có cột nối ([CONTEXT D51](CONTEXT.md)). verification_question_ids: câu phần C (xác minh CV), không tính điểm, không nằm trong question_ids (US-4.8, [CONTEXT D57](CONTEXT.md)). US-4.6: excluded_question_ids (câu `RETIRED` điểm đã bỏ), empty_part (`A`/`B`: phần có tỷ trọng hết câu, điểm giữ nguyên), empty_part_resolved_at (Trung tâm đã tính theo phần còn lại) ([CONTEXT D69](CONTEXT.md)) | unique(student_id, bank_id) (BR-06); CHECK excluded ⊆ question_ids và chỉ khi đã công bố, empty_part chỉ khi đã công bố (migration `0051`); CHECK `deadline_at > started_at`, `(status = 'IN_PROGRESS') = (submitted_at is null)`, `submitted_at <= deadline_at`; partial index(deadline_at) WHERE status = 'IN_PROGRESS'. Migration `0032` |
| `exam_answers` | CAU_TRA_LOI | session_id, question_id, answer JSONB (MCQ: mã đã chọn và vị trí gốc; tự luận: văn bản); US-4.4 thêm auto_score, ai_grading JSONB, needs_human, final_score (phúc khảo của US-4.6 ghi đè final_score, trạng thái phúc khảo nằm ở `exam_appeals`); US-4.5 thêm id (identity), row_version, manual_grading JSONB (`{ criteria: [{ index, points }], note }`), graded_by, graded_at | PK(session_id, question_id), unique(id) cho route `/api/exam-answers/{id}`. Ghi một lần khi phiên đóng, từ Redis. Trắc nghiệm được chấm trong cùng giao dịch. `ai_grading` = `{ runs: { "1", "2" }, failures }`, mỗi lượt kèm model, prompt_version; needs_human_reasons TEXT[]; partial index(session_id) WHERE needs_human AND final_score IS NULL ([CONTEXT D53](CONTEXT.md)). Chấm tay: CHECK manual_grading, graded_by, graded_at cùng có hoặc cùng không; manual_grading chỉ có khi needs_human và final_score có. Migration `0038` ([CONTEXT D54](CONTEXT.md)) |
| `exam_appeals` | – | id, answer_id → `exam_answers.id`, session_id, student_id, reason, status (`REQUESTED` → `RESOLVED`, `packages/shared/states/appeal.ts`), old_score, new_score, resolution JSONB (`{ criteria, note }`), resolved_by, resolved_at, requested_at, row_version. Phúc khảo một câu tự luận trong `appeal_window_hours`; Trung tâm chấm lại theo tiêu chí, điểm thành `final_score` (US-4.6) | unique(answer_id); CHECK resolution, new_score, resolved_by, resolved_at cùng có khi `RESOLVED`. Migration `0051` ([CONTEXT D69](CONTEXT.md)) |
| `question_reports` | – | id, question_id, session_id, student_id, reason, status (`OPEN` → `REJECTED`/`ACCEPTED`, `packages/shared/states/question-report.ts`), resolved_by, resolution_note, resolved_at, row_version. Báo lỗi câu hỏi của SV có câu trên đề; chấp nhận thì `retireQuestion()` và đóng mọi báo lỗi mở của câu (US-4.6) | unique(student_id, question_id); CHECK `REJECTED` có ghi chú; partial index(question_id) WHERE status = 'OPEN'. Migration `0051` ([CONTEXT D69](CONTEXT.md)) |
| `essay_grading_runs` | – | id, campaign_id, job_id, status (`RUNNING` rồi `SUCCEEDED`/`PARTIAL`/`FAILED`/`STALE`), actor_kind, actor_id, session_count, prompt_version, dispatched_at, finished_at, error_code. Bản ghi kỹ thuật như `match_runs` | unique(job_id), ghi trước khi gửi job; không chặn hai run `RUNNING` của một đợt, vì phiên đã tách nhau qua `exam_sessions.essay_run_id`. Migration `0034` |
| `cv_verifications` | – | id, preference_id, session_id, cv_id, cv_version, jd_id, question_count; sinh câu: status (`RUNNING`/`READY`/`FAILED`), job_id, dispatched_at, model, prompt_version, error_code; đối chiếu: evaluation_status (`RUNNING`/`DONE`/`FAILED`), evaluation_job_id, evaluation_requested_at, evaluation_dispatched_at, evaluation_model, evaluation_prompt_version, evaluation_error_code, trust_x100 (0–100), trust_level; row_version. Bản ghi kỹ thuật, không có máy trạng thái ([CONTEXT D57](CONTEXT.md)) | unique(preference_id), unique(session_id), unique(job_id), unique(evaluation_job_id); `READY` có model và prompt_version; trust_x100 và trust_level cùng có khi `DONE`. Migration `0040` |
| `cv_verification_questions` | – | id (lấy `core.questions_id_seq`, không trùng `questions.id`), verification_id, no, stem, claim_ref JSONB, claim_label, answer (ghi khi phiên đóng), evaluation JSONB (`verdict`, `llmVerdict`, `quote`, `quoteScore`, `reason`) | unique(verification_id, no). AI Service đọc qua view `core.v_ai_cv_verification_answers` (phiên đã đóng) |
| `exam_events` | – | session_id, type, occurred_at | index(session_id) |
| `allocation_rounds` | VONG_PHAN_BO | id, campaign_id, round_no, status, input_snapshot JSONB, config_snapshot JSONB, engine_result JSONB, adjustments JSONB, ran_at, ran_by, published_at, row_version | unique(campaign_id, round_no); `published_at` có ⇔ `PUBLISHED` |
| `nominations` | DE_CU | id, round_id, campaign_id, student_id, jd_id, preference_id, s_final, rank, status, override_reason, row_version | **partial unique(campaign_id, student_id) WHERE status IN ('NOMINATED','INTERVIEW','PASSED','RESERVE')** — đảm bảo BR-08 ngay ở DB; **unique(campaign_id, student_id, jd_id)** — BR-12, một cặp chỉ được đề cử một lần trong đợt ([CONTEXT D67](CONTEXT.md)) |
| `campaign_supplementary_rounds` | – | id, campaign_id, round_no, opened_at, opened_by | Module `campaign`. unique(campaign_id, round_no), CHECK round_no ≥ 2; vòng r ≥ 2 chỉ chạy khi đã có dòng (US-5.5); US-5.7 gắn cửa sổ thêm NV vào đây ([CONTEXT D67](CONTEXT.md)) |
| `hr_reviews` | DANH_GIA_HR | nomination_id, reviewer_id, decision (`INVITE`/`REJECT`), reason_code, note, decided_at | unique(nomination_id); `REJECT` có reason_code thuộc danh mục và note, `INVITE` không có reason_code. Module `review` ([CONTEXT D65](CONTEXT.md)) |
| `supplement_requests` | – | id, campaign_id, jd_id, round_id, requested_by, note, created_at | unique(round_id, jd_id): HR yêu cầu bổ sung hồ sơ tối đa một lần mỗi vòng đã công bố; US-5.5 đọc ([CONTEXT D65](CONTEXT.md)) |
| `review_deadline_extensions` | – | id, round_id, jd_id, due_at, reason, extended_by, created_at | Chỉ ghi thêm; dòng mới nhất của (round_id, jd_id) là hạn HR, không có dòng thì hạn = `published_at` + SLA_HR ngày làm việc ([CONTEXT D65](CONTEXT.md)). Migration `0048` |
| `interviews` | PHONG_VAN | id, nomination_id, status (`SCHEDULED` → `CONFIRMED` / `RESCHEDULE_REQUESTED` → `DONE`, `packages/shared/states/interview.ts`), scheduled_at, mode (`ONLINE`/`OFFLINE`), location (địa chỉ hoặc link), confirmed_at, reschedule_requested_at, reschedule_note (yêu cầu đổi lịch duy nhất của SV, giữ lại sau khi HR đổi), result (`PASSED`/`RESERVE`/`FAILED`/`ABSENT`, giá trị đã áp: PASSED khi hết suất lưu `RESERVE`), result_note, result_at (mốc bắt đầu thời hạn dự bị), result_by, created_by, created_at, row_version | unique(nomination_id); CHECK status, mode, result; `DONE` ⇔ có result, result_at, result_by; `RESCHEDULE_REQUESTED` có reschedule_requested_at; note đi cùng mốc. Module `interview` ([CONTEXT D66](CONTEXT.md)) |
| `offers` | – | id, nomination_id, status (`PENDING` → `ACCEPTED`/`DECLINED`/`EXPIRED`, `packages/shared/states/offer.ts`; là cột `response` có thêm `PENDING`), sent_at, expires_at (= sent_at + T_offer, do server đặt), responded_at, row_version | unique(nomination_id): đề cử chỉ lên `PASSED` một lần; CHECK `expires_at > sent_at`, `PENDING` ⇔ chưa có responded_at; partial index(expires_at) WHERE `PENDING`. Migration `0049` |
| `notifications` | – | id, user_id, type, payload JSONB, channels text[], read_at, dedupe_key, email_status, email_attempts, email_next_attempt_at, email_sent_at, email_last_error, created_at | index(user_id, read_at); unique(user_id, dedupe_key); partial index(email_next_attempt_at) WHERE email_status = 'PENDING'; CHECK `type`, `channels` ⊆ {IN_APP, EMAIL}, có `email_status` khi và chỉ khi có kênh EMAIL. Một dòng mỗi người nhận, vừa là thông báo trong app vừa là outbox email ([CONTEXT D31](CONTEXT.md)) |
| `audit_logs` | NHAT_KY | id, actor_kind (`USER`/`SYSTEM`), actor_id, action, entity, entity_id, before JSONB, after JSONB, reason, at | chỉ thêm: trigger `ENABLE ALWAYS` chặn UPDATE/DELETE/TRUNCATE; CHECK actor_id có khi và chỉ khi `USER`; index(entity, entity_id, at); không FK tới users (CONTEXT D24) |
| `ai.embeddings` | – | owner_type (cv/jd/question/skill/essay), owner_id, version, model, embedding vector(1024), created_at, updated_at | unique(owner_type, owner_id, version, model), ghi bằng upsert; mỗi `owner_type` một index HNSW (`vector_cosine_ops`) một phần, truy vấn ghi `owner_type` dạng hằng để planner chọn đúng index; vector kỹ năng của phiên bản cũ hoặc model khác bị xóa khi tính lại. Kỹ năng khóa theo `row_version` ([CONTEXT D39](CONTEXT.md)) |
| `ai.llm_calls` | – | id, job_id, agent, prompt_version, provider, model, effort, attempt, outcome, stop_reason, raw_stop_reason, input_tokens, cache_read_tokens, cache_write_tokens, output_tokens, cost_usd, latency_ms, log_key, batch_id (request trong batch; null với lượt gọi đồng bộ), created_at | Một dòng cho mỗi lần thử. index(agent, created_at), index(job_id), index(batch_id), unique `log_key`; CHECK `provider`, `effort`, `outcome`, `stop_reason`, `prompt_version` dạng `<agent>/v<N>`; `stop_reason` NULL khi và chỉ khi `outcome = API_ERROR`. Chỉ ghi thêm: `ai_service` có `SELECT`, `INSERT`. Migration `0007`, `0008`, [CONTEXT D34](CONTEXT.md) |
| `ai.llm_batches` | – | id, job_id, job_type, job_payload JSONB, agent, prompt_version, provider, model, round (1–3), part, status (`PREPARING` → `SUBMITTED` → `PROCESSED`/`FAILED`), provider_batch_id, request_count, failures JSONB, error_message, lease_owner, lease_until, next_poll_at, created_at, submitted_at, finished_at. Prompt của mỗi part lưu ở bucket `llm-logs` | unique(job_id, round, part): message giao lại không tạo batch mới; unique(provider, provider_batch_id); partial index(next_poll_at) cho batch còn mở. Bộ poll nhận dòng bằng `FOR UPDATE SKIP LOCKED` và lease. Migration `0024`, [CONTEXT D46](CONTEXT.md) |
| `ai.question_drafts` | – | id (= `owner_id` của vector trong `ai.embeddings`), bank_id, job_id, type, skill, skill_key, difficulty, stem_key (sha256 của đề đã chuẩn hóa NFKC, chữ thường, gộp khoảng trắng), payload JSONB, model, prompt_version, created_at. Câu Test Generator đã nhận, trước khi Core Backend ghi `questions` | unique(bank_id, stem_key), cũng là index theo bank_id; index(job_id), FK tới `ai.jobs`; không FK sang `core`. Chỉ `ai_service` ghi ([CONTEXT D49](CONTEXT.md)) |
| `ai.question_validations` | – | draft_id, job_id, status (`VALIDATED`/`REJECTED`), reasons text[], verdict JSONB (câu trả lời của Validator cho câu đó), model, prompt_version, created_at. Mỗi draft kiểm một lần | unique(draft_id), FK tới `ai.question_drafts` và `ai.jobs`; chỉ INSERT (ON CONFLICT DO NOTHING). Chỉ `ai_service` ghi ([CONTEXT D50](CONTEXT.md)) |
| `ai.jobs` | – | job_id, type, status (`PROCESSING` rồi `SUCCEEDED`/`PARTIAL`/`FAILED`), attempts, last_error, created_at, finished_at | PK(job_id) — chống xử lý trùng; CHECK `type`, `status`, `attempts ≥ 0`, có `finished_at` khi và chỉ khi đã rời `PROCESSING`. Chỉ `ai_service` ghi (migration `0005`, [CONTEXT D33](CONTEXT.md)) |

Quy ước chung của schema `core` (US-1.2, CONTEXT D24): khóa chính `bigint generated always as identity`; cột `status` là `text` kèm CHECK, danh sách giá trị sinh từ `packages/shared/states`; bảng có vòng đời có `row_version integer not null default 0`. Cột `pii` của `cvs` thêm ở US-2.4; cột `active`, `file_name`, partial unique index và bảng `consents` có từ US-1.6 (migration `0003`).

Prompt và phản hồi đầy đủ của từng lần gọi LLM lưu thành file JSON trên MinIO (`log_key`), không lưu trong DB để DB gọn.

### Redis

| Key | Nội dung | TTL |
|---|---|---|
| `exam:{sessionId}:answers` | Hash câu trả lời tạm (id câu → `C:{mã phương án}` hoặc `T:{bài tự luận}`). Ghi bằng script Lua `saveAnswers`; khi nộp, `closeAndRead` đóng phiên rồi đọc cả hash ([CONTEXT D51](CONTEXT.md)) | đến `deadline_at` + 1 ngày; còn 1 giờ sau khi đóng |
| `exam:{sessionId}:session` | Hash `student`, `deadline` (ms), `closed` và một trường `q:{id câu}` cho mỗi câu (`*` với câu tự luận, danh sách mã phương án với câu trắc nghiệm), để tự lưu không phải truy vấn PostgreSQL; mất key thì dựng lại từ `exam_sessions`. TTL đặt tương đối (`PEXPIRE`) theo `Clock` | như trên |
| `competition:{jdId}` | Số NV hiện có, chỉ để đọc nhanh: mỗi lần ghi là số đếm lại từ `preferences` (`SET`, không `INCRBY`); ghi hoặc đếm lại lỗi thì xóa key, lần đọc sau dựng lại từ DB ([CONTEXT D48](CONTEXT.md)) | `EXAT` = `preference_end` (chưa có hạn: 24 giờ, làm mới mỗi lần ghi) |
| `lock:allocation:{campaignId}` | Khóa khi đang chạy phân bổ | vài phút |
| `ratelimit:{userId}:{route}` | Giới hạn tần suất gọi API: `INCR` + `EXPIRE 60 NX`, qua `@RateLimit` / `RateLimitGuard` (`common/rate-limit/`); API phòng thi từ US-4.3 ([CONTEXT D51](CONTEXT.md)) | 1 phút |
| `auth:refresh:{sha256}` | ID người dùng và thế hệ phiên của một refresh token; khóa là SHA-256 của token, xóa bằng `GETDEL` khi xoay vòng ([CONTEXT D25](CONTEXT.md)) | `REFRESH_TOKEN_TTL_DAYS` (7 ngày) |
| `auth:user-sessions:{userId}` | Set các hash refresh token của một người dùng; `RefreshTokenStore.revokeAll` (script Lua) xóa mọi token trong set khi đổi hay đặt lại mật khẩu, khi khóa tài khoản ([CONTEXT D74](CONTEXT.md)) | Như refresh token, gia hạn mỗi lần cấp |
| `auth:user-session-gen:{userId}` | Thế hệ phiên của một người dùng, `revokeAll` tăng lên 1. Giá trị của `auth:refresh:*` là `{userId}:{thế hệ}`; token khác thế hệ hiện tại bị từ chối khi refresh, lượt xoay vòng chỉ cấp token mới nếu thế hệ chưa đổi ([CONTEXT D74](CONTEXT.md)) | Không hết hạn |
| `auth:reset-throttle:{sha256(email)}` | Chặn gửi dồn email quên mật khẩu: `SET NX`, một yêu cầu mỗi email mỗi phút ([CONTEXT D74](CONTEXT.md)) | 60 giây |
| `notify:user:{userId}` (kênh pub/sub, không phải khóa) | Sự kiện SSE của một người dùng, JSON `{ event, data }`; instance nào đang giữ stream của người đó thì đăng ký ([CONTEXT D31](CONTEXT.md)) | – |
| `notify:campaign:{campaignId}:students` (kênh pub/sub) | Sự kiện SSE cho mọi SV có CV `active` trong đợt, hiện là `competition.updated` ([CONTEXT D48](CONTEXT.md)) | – |

### Lưu trữ file và thời hạn dữ liệu

- Bucket MinIO: `cv-files`, `jd-files`, `llm-logs`, `reports` (bật mã hóa phía server; `reports` có họ tên, MSSV trong báo cáo đóng đợt và không tự xóa, [CONTEXT D71](CONTEXT.md)). Tải file qua URL tạm có hạn 5 phút.
- Mã hóa SSE-S3: API đặt mã hóa mặc định cho `jd-files`, `cv-files` khi khởi động (không chặn app, thử lại ở lần ghi) và gửi `ServerSideEncryption: AES256` với mọi object; service `minio` cần `MINIO_KMS_SECRET_KEY` ([CONTEXT D28, D29](CONTEXT.md)). AI Service tạo `llm-logs` ở lần ghi đầu và đặt mã hóa mặc định SSE-S3, vì log của `cv_parser` chứa CV đầy đủ; khóa file `<agent>/<yyyy>/<mm>/<call_id>.json` ([CONTEXT D34](CONTEXT.md)).
- URL tạm được ký với `MINIO_PUBLIC_ENDPOINT` (mặc định là địa chỉ web); nginx chuyển `/jd-files/`, `/cv-files/` tới MinIO nên cổng MinIO không cần mở ra ngoài. `{id}` của `GET /api/files/{id}/url` có dạng `jd:12`, `cv:457`, `nomination:3`, `student-jd:12` (file JD gốc cho SV có CV đã xác nhận trong đợt của JD, US-3.7); module sở hữu bản ghi kiểm quyền qua `FileAccessRegistry`.
- Sau khi đóng đợt 12 tháng (ghi trong điều khoản v1 mà sinh viên đồng ý, [CONTEXT D30](CONTEXT.md); đổi con số thì ra điều khoản v2): xóa file CV gốc và PII; giữ dữ liệu đã ẩn danh để thống kê và đánh giá mô hình. Chưa có story nào làm việc xóa này.
- Sao lưu: `pg_dump` hằng ngày; bật versioning cho MinIO.

---

## Messaging and data flow

### Các kênh

| Từ → Đến | Kênh | Ghi chú |
|---|---|---|
| Frontend → Backend | REST JSON qua HTTPS, JWT | OpenAPI |
| Backend → Frontend | SSE | Thông báo, tiến độ job |
| Backend ↔ AI Service | RabbitMQ | Bất đồng bộ, có thử lại và dead-letter queue |
| AI Service → LLM API | HTTPS (google-genai, Anthropic SDK hoặc OpenAI SDK, [CONTEXT D34](CONTEXT.md), [D58](CONTEXT.md)) | Việc hàng loạt chạy batch của nhà cung cấp: Claude Message Batches, Gemini Batch API, OpenAI Batch API; DeepSeek gửi từng request ([CONTEXT D46](CONTEXT.md)) |
| AI Service → PostgreSQL | View chỉ đọc (`core`), đọc ghi (`ai`) | – |

### Hàng đợi

| Queue | Hướng | Payload chính |
|---|---|---|
| `ai.cv.parse` | Backend → AI | job_id, cv_id, cv_version, file_key |
| `ai.jd.analyze` | Backend → AI | job_id, jd_id, jd_version |
| `ai.skills.normalize` | Backend → AI | job_id, skill_ids (1–50 kỹ năng chờ duyệt) |
| `ai.questions.generate` | Backend → AI | job_id, bank_id |
| `ai.questions.validate` | Backend → AI | job_id, bank_id, draft_ids (câu `DRAFT` chưa kiểm; US-4.10, [CONTEXT D60](CONTEXT.md)) |
| `ai.match.run` | Backend → AI | job_id, campaign_id, rules_version, prompt_version (đã ghim; null = bản active), pairs (cv_id, cv_version, jd_id, jd_version; 1–50.000 cặp) đã qua điều kiện cứng và lọc top-M |
| `ai.essay.grade` | Backend → AI | job_id, exam_session_ids (1–5.000 phiên), prompt_version (đã ghim; null = bản active) ([CONTEXT D53](CONTEXT.md)) |
| `ai.cv_verification.generate` | Backend → AI | job_id, preference_id, cv_id, cv_version, jd_id, question_count (2–3) ([CONTEXT D57](CONTEXT.md)) |
| `ai.cv_verification.evaluate` | Backend → AI | job_id, preference_id, cv_id, cv_version |
| `ai.report.summarize` | Backend → AI | job_id, campaign_id (đợt đã đóng; tổng hợp lý do HR từ chối, US-6.5, [CONTEXT D71](CONTEXT.md)) |
| `ai.results` | AI → Backend | job_id, type, status (SUCCEEDED / PARTIAL / FAILED), job (bản sao payload job), result (khi không FAILED), error `{ code, message, needs_human, hidden_text_detected? }` (khi FAILED; cờ chữ ẩn giữ được cả khi lỗi, CONTEXT D35) |
| `*.dlq` | – | Message lỗi sau 3 lần thử, hoặc sai schema; kèm header `x-srm-dlq-reason`, `x-srm-attempts`, `x-srm-source-queue`. MVP xử lý bằng giao diện RabbitMQ management |

Payload chỉ chứa ID; dữ liệu lớn được đọc từ DB/MinIO. Mỗi job có `job_id` duy nhất: AI Service kiểm tra `ai.jobs` trước khi xử lý, Backend ghi kết quả theo kiểu upsert — nhận trùng message cũng không sai dữ liệu.

Job `MATCH` trả nhiều message `ai.results` cùng `job_id`: các chunk tối đa 500 cặp (`final: false`), rồi message cuối (`final: true`, `SUCCEEDED` hoặc `PARTIAL` kèm `failed_pairs`). Consumer xử lý song song tới 10 message, nên message cuối có thể đóng `match_runs` trước khi chunk trước nó được ghi; chỗ cần biết đủ kết quả thì so `pairs_scored + pairs_failed` với `pairs_sent` ([LESSONS §33](LESSONS.md)).

Job `ESSAY_GRADE` cũng trả nhiều message. Mỗi item là một lượt chấm `(session_id, question_id, pass_no)`. Item và lượt hỏng (`failed`) đi trong mọi chunk, mỗi loại tối đa 500. Message cuối có `final: true`, và mang `PARTIAL` nếu job có lượt hỏng. Backend ghi từng lượt idempotent. Phiên chỉ được tính điểm khi mọi câu đã có đủ hai lượt hoặc có failure ([CONTEXT D53](CONTEXT.md)).

Job `QUESTIONS_GENERATE` trả một message. `result` mang mọi draft của ngân hàng, không chỉ draft của job đó, kèm độ phủ từng ô; còn ô dưới 3× thì `PARTIAL` kèm `missing_cells` ([CONTEXT D49](CONTEXT.md)). Job `QUESTIONS_VALIDATE` cũng trả một message, mang kết quả kiểm của các câu trong `draft_ids`; câu chưa có kết quả thì vẫn `DRAFT` ([CONTEXT D60](CONTEXT.md)).

Cơ chế (từ US-2.1, [CONTEXT D33](CONTEXT.md)):

- Mọi queue khai báo `durable`, `x-queue-type: classic`, giống hệt nhau ở hai phía; gửi qua exchange mặc định. Không dùng tham số dead-letter của RabbitMQ: code tự publish sang `<queue>.dlq`.
- Worker nhận job bằng một câu SQL trên `ai.jobs` (job đã xong thì bỏ qua), thử lại ngay trong worker sau 2 s rồi 10 s; lần thứ 3 lỗi thì gửi `ai.results` `FAILED` và chuyển message sang DLQ. `PermanentError` (LLM từ chối…) thất bại ngay với `needs_human`.
- Thứ tự: publish kết quả (có confirm) → ghi `ai.jobs` → ack. Giao ít nhất một lần; backend hấp thụ kết quả trùng.
- Backend kiểm `ai.results` bằng Zod (kể cả kiểm chéo `status`/`result`/`error`), phát `ai.result.<TYPE>` cho module sở hữu kiểu job.

**Hợp đồng message giữa TypeScript và Python:** schema của mỗi loại message được định nghĩa một lần bằng Zod trong `packages/shared/contracts`, xuất ra JSON Schema (`z.toJSONSchema` của Zod 4) vào `packages/shared/contracts/json-schema/`, rồi sinh model Pydantic vào `ai-service/app/contracts/` bằng `datamodel-code-generator` (`pnpm contracts:gen`). Tên queue, số lần thử và header DLQ sang Python qua `queues.json`. Đổi schema mà quên cập nhật một phía thì CI báo lỗi ngay.

```json
{
  "job_id": "7f6c1e2a-...",
  "type": "CV_PARSE",
  "status": "SUCCEEDED",
  "job": { "job_id": "7f6c1e2a-...", "cv_id": 457, "cv_version": 2, "file_key": "cv-files/..." },
  "result": {
    "profile": { "...": "..." },
    "profile_masked": { "...": "..." },
    "hidden_text_detected": false,
    "prompt_version": "cv_parser/v3",
    "model": "gemini-3.8-flash"
  },
  "error": null
}
```

### Luồng nộp và phân tích CV

```mermaid
sequenceDiagram
    autonumber
    actor SV as Sinh viên
    participant FE as Web App
    participant BE as Core Backend
    participant S3 as MinIO
    participant MQ as RabbitMQ
    participant AI as AI Service
    participant LLM as LLM API
    SV->>FE: Tải CV (PDF/DOCX)
    FE->>BE: POST /api/cvs
    BE->>S3: Lưu file (mã hóa)
    BE->>MQ: ai.cv.parse
    BE-->>FE: 202 Accepted, trạng thái Đang phân tích
    MQ->>AI: Nhận job
    AI->>S3: Đọc file
    AI->>AI: Trích văn bản, phát hiện chữ ẩn, che email/SĐT
    AI->>LLM: Trích xuất hồ sơ (structured output)
    LLM-->>AI: JSON hồ sơ năng lực
    AI->>AI: Chuẩn hóa kỹ năng, tách PII, tính embedding
    AI->>MQ: ai.results
    MQ->>BE: Kết quả
    BE->>BE: Mã hóa pii, lưu hồ sơ, trạng thái Chờ SV xác nhận (lỗi: Lỗi phân tích)
    BE-->>FE: SSE thông báo hồ sơ sẵn sàng
    SV->>FE: Sửa và xác nhận
    FE->>BE: PUT /api/cvs/me/profile/confirm
    BE->>BE: Chuẩn hóa lại kỹ năng, che PII lại, trạng thái Đã xác nhận
```

Lưu nháp (`PUT /api/cvs/me/profile`) cũng chuẩn hóa kỹ năng và tạo lại `profile_masked`, CV vẫn ở *Chờ SV xác nhận*. Kỹ năng ngoài danh mục vào hàng chờ duyệt sau khi SV xác nhận. "Sửa lại" sau khi xác nhận (`POST /api/cvs/me/profile/reopen`, còn trong hạn nộp CV) tạo phiên bản mới chép file, hồ sơ và `pii`, ở *Chờ SV xác nhận*, không gửi job AI ([CONTEXT D40](CONTEXT.md)). Dùng lại CV đã xác nhận ở đợt khác (`POST /api/cvs/reuse`, US-1.11) chép theo cùng cách sang đợt đang nhận CV: phiên bản mới của đợt đó thay CV đang dùng (BR-01), ở *Chờ SV xác nhận*, không gửi job AI ([CONTEXT D72](CONTEXT.md)).

### Luồng chấm phù hợp hàng loạt

```mermaid
sequenceDiagram
    autonumber
    participant BE as Core Backend
    participant MQ as RabbitMQ
    participant AI as AI Service
    participant PG as PostgreSQL
    participant LLM as LLM API
    Note over BE: Hết hạn nộp CV, hoặc Trung tâm gọi POST /api/campaigns/{id}/matching-runs
    BE->>BE: Lọc điều kiện cứng (CEFR), lập danh sách cặp hợp lệ
    BE->>BE: Khớp kỹ năng, ngoại ngữ, ngành bằng code; tính skill_fit
    BE->>BE: Giữ top-M JD mỗi CV theo skill_fit
    BE->>PG: Lưu match_results phần code (s_cv null) và match_runs kèm job_id
    BE->>MQ: ai.match.run (ID cặp top-M)
    MQ->>AI: Nhận job
    AI->>PG: Đọc hồ sơ đã che PII, yêu cầu JD và verdict của code qua view chỉ đọc
    AI->>LLM: Gửi batch, request sắp theo JD
    AI->>PG: Ghi ai.llm_batches, rồi ack job
    loop Bộ poll, mỗi LLM_BATCH_POLL_SECONDS
        AI->>LLM: Kiểm tra trạng thái batch
    end
    LLM-->>AI: Kết quả từng cặp
    AI->>AI: Kiểm refusal, schema và trích dẫn; request lỗi vào batch vòng sau
    AI->>MQ: ai.results theo chunk, rồi message cuối
    MQ->>BE: Kết quả
    BE->>BE: Ghép điểm dự án, tính S_cv theo trọng số, lập shortlist
```

### Luồng làm và chấm bài test

```mermaid
sequenceDiagram
    autonumber
    actor SV as Sinh viên
    participant FE as Web App
    participant BE as Core Backend
    participant RD as Redis
    participant MQ as RabbitMQ
    participant AI as AI Service
    SV->>FE: Bắt đầu bài test
    FE->>BE: POST /api/preferences/{id}/exam/start
    BE->>BE: Rút câu theo ma trận đề, lưu seed
    BE->>RD: Tạo phiên thi và deadline
    BE-->>FE: Câu hỏi (không kèm đáp án) và deadline
    loop Trong lúc làm bài
        FE->>BE: Tự lưu câu trả lời
        BE->>RD: Ghi đáp án tạm
        FE->>BE: Sự kiện chuyển tab, thoát toàn màn hình
    end
    FE->>BE: Nộp bài (hoặc server tự đóng khi hết giờ)
    BE->>BE: Chấm trắc nghiệm
    Note over BE,AI: Sau khi đóng cửa sổ thi
    BE->>MQ: ai.essay.grade
    MQ->>AI: Chấm tự luận 2 lần qua Batches
    AI->>MQ: ai.results với điểm, lý do, độ tự tin
    MQ->>BE: Kết quả
    BE->>BE: Đánh dấu bài cần người chấm, tính S_test và S_final
```

---

## API architecture

REST, mô tả bằng OpenAPI.

| Nhóm | Endpoint tiêu biểu |
|---|---|
| Sinh viên | `GET /api/me/consents` · `POST /api/me/consents` (đồng ý điều khoản cho một đợt) · `POST /api/cvs` (multipart, `202`) · `GET /api/cvs/me` (mọi phiên bản CV) · `GET /api/cvs/me/profile?campaignId=` (phiên bản đang dùng, kèm việc SV được làm) · `PUT /api/cvs/me/profile` (lưu nháp) · `PUT /api/cvs/me/profile/confirm` · `POST /api/cvs/me/profile/reopen` ("Sửa lại": phiên bản mới, không gọi AI; US-2.6) · `GET /api/cvs/me/reusable?campaignId=` (bản đã xác nhận mới nhất ở mỗi đợt khác) · `POST /api/cvs/reuse` (`{ campaignId, sourceCvId }`, `201`; `409 CV_NOT_REUSABLE`; US-1.11) · `GET /api/me/shortlist` (mọi JD đang tuyển của đợt kèm `fit`, giải thích S_cv khi có; US-3.7) · `GET /api/me/jds/{id}` (nội dung JD đã duyệt của đợt mình, `404` với JD khác) · `PUT /api/me/preferences` (JD không tuyển trong đợt `422 PREFERENCE_JD_NOT_OPEN`) · `POST /api/preferences/{id}/exam/start` · `PUT /api/exam-sessions/{id}/answers` · `POST /api/exam-sessions/{id}/submit` · `POST /api/exam-answers/{id}/appeal` (`{ reason }`; ngoài hạn `409 APPEAL_WINDOW_CLOSED`, trắc nghiệm `400 APPEAL_NOT_ESSAY`) · `POST /api/questions/{id}/reports` (câu trên đề của chính SV, một lần; US-4.6) · `GET /api/me/allocation-results` (vòng đã công bố của chính SV, không tham số; US-5.2) · `GET /api/me/nomination-reviews` (quyết định của HR trên đề cử của chính SV, lý do chỉ là mã danh mục; US-5.3) · `GET /api/me/interviews` (lịch và lời mời của chính SV, kèm `offerDeclinePolicy`) · `POST /api/interviews/{id}/confirm` (`{ rowVersion }`) · `POST /api/interviews/{id}/reschedule-request` (`{ rowVersion, note }`; lần hai `409 INTERVIEW_RESCHEDULE_ALREADY_REQUESTED`) · `POST /api/offers/{id}/accept` · `POST /api/offers/{id}/decline` (`{ rowVersion }`; quá `expires_at` theo giờ server `409 OFFER_EXPIRED`, đã trả lời `409 OFFER_ALREADY_ANSWERED`; US-5.4) |
| HR | `POST /api/jds` · `PATCH /api/jds/{id}` · `PUT /api/jds/{id}/file` (multipart) · `POST /api/jds/{id}/submit` · `PUT /api/jds/{id}/requirements` (lưu; JD đã duyệt thì tạo phiên bản mới) · `PUT /api/jds/{id}/requirements/confirm` · `GET /api/jds/{id}/question-bank/sample` · `POST /api/jds/{id}/question-bank/sample/reviews` (`{ questionId, verdict, reason?, rowVersion? }`; HR của công ty và Trung tâm, US-4.9) · `GET /api/jds/{id}/question-bank/import-template?format=xlsx|csv` · `POST /api/jds/{id}/question-bank/import/preview` (multipart, ≤ 5 MB, ≤ 200 dòng; `400 QUESTION_IMPORT_FILE_INVALID`) · `POST /api/jds/{id}/question-bank/questions` (`{ origin, fileName?, questions[1..200] }`, lưu tất cả hoặc không; `400 MANUAL_QUESTIONS_INVALID` kèm lỗi theo câu) · `GET /api/jds/{id}/question-bank/manual-questions` (câu HR của công ty đã thêm; bốn route của HR của công ty và Trung tâm, US-4.13) · `GET /api/jds/{id}/nominations` (đề cử của các vòng đã công bố, sắp theo S_final) · `GET /api/nominations/{id}` (hồ sơ chi tiết; CV gốc qua `GET /api/files/nomination:{id}/url`) · `POST /api/nominations/{id}/decision` (`{ decision, rowVersion, reasonCode?, note? }`; `409 NOMINATION_ALREADY_DECIDED`, `ROW_VERSION_CONFLICT`) · `POST /api/jds/{id}/supplement-requests` (`{ note }`; `409 SUPPLEMENT_NOT_ALLOWED`; US-5.3, [CONTEXT D65](CONTEXT.md)) · `POST /api/interviews` (`{ nominationId, scheduledAt, mode, location }`; `409 NOMINATION_NOT_IN_INTERVIEW`, `INTERVIEW_ALREADY_SCHEDULED`; `422 INTERVIEW_TIME_NOT_FUTURE`) · `PUT /api/interviews/{id}` (giờ mới + `rowVersion`) · `PUT /api/interviews/{id}/result` (`{ result, note?, rowVersion }`; trả `reservedForQuota` khi PASSED thành RESERVE vì hết suất) · `GET /api/jds/{id}/interviews` (HR của công ty và Trung tâm: đề cử đã mời kèm lịch, lời mời, suất; US-5.4) · `GET /api/hr/campaigns` (đợt có JD của công ty) · `GET /api/hr/nominations?campaignId=` · `GET /api/hr/interviews?campaignId=` (đề cử, phỏng vấn của mọi JD công ty trong đợt; chỉ đọc, US-5.8, [CONTEXT D76](CONTEXT.md)) |
| Trung tâm | `POST /api/campaigns` · `PATCH /api/campaigns/{id}` (sau khi mở: kèm `reason`, theo D56) · `POST /api/campaigns/{id}/open` · `POST /api/campaigns/{id}/cancel` (`{ rowVersion, reason }`) · `DELETE /api/campaigns/{id}?rowVersion=` (`204`; `409 CAMPAIGN_HAS_DATA`; US-1.10) · `POST /api/companies` · `PATCH /api/companies/{id}` · `POST /api/companies/{id}/hr-invitations` · `GET /api/companies/{id}/hr-accounts` · `POST /api/jds/{id}/approve` · `PUT /api/jds/{id}/requirements` (chỉ JD đã duyệt: phiên bản mới, BR-18) · `GET`/`PUT /api/jds/{id}/exam-blueprint` (ma trận đề, độ phủ từng ô, lượt sinh gần nhất; US-4.1) · `POST /api/jds/{id}/question-bank/generate` (`202`, "Sinh câu còn thiếu") · `POST /api/jds/{id}/question-bank/validate` (`202`, "Kiểm câu bằng AI"; US-4.10) · `GET /api/question-banks/{id}/questions` (mọi câu kèm đáp án, chỉ CENTER) · `POST /api/questions/{id}/reject` (`{ reason, note?, rowVersion }`; US-4.11) · `GET /api/cvs` (`?campaignId=&attention=true`: CV đang dùng bị lỗi phân tích hoặc có chữ ẩn, kèm mã và tên SV) · `POST /api/campaigns/{id}/matching-runs` · `POST /api/campaigns/{id}/essay-grading` (gửi sớm bài tự luận cho Grader; US-4.4) · `GET /api/campaigns/{id}/grading-queue` (`?reason=&limit=&offset=`: câu tự luận chờ chấm tay, nhóm theo phiên, ẩn danh) · `GET /api/exam-answers/{id}/manual-grading` · `PUT /api/exam-answers/{id}/manual-grade` (điểm từng tiêu chí + `rowVersion`; `409 EXAM_ANSWER_ALREADY_GRADED` hoặc `ROW_VERSION_CONFLICT`; US-4.5, [CONTEXT D54](CONTEXT.md)) · `POST /api/campaigns/{id}/allocation-rounds` (`{ rowVersion }` của dự thảo đang xem, `null` khi chưa có: vòng 1, hoặc vòng bổ sung đã mở; `201`; `409 ALLOCATION_IN_PROGRESS`, `ALLOCATION_NOT_READY`, `ALLOCATION_ROUND_PUBLISHED`, `ROW_VERSION_CONFLICT`, `SUPPLEMENTARY_ROUND_NOT_OPEN`, `R_MAX_REACHED`) · `GET`/`POST /api/campaigns/{id}/supplementary-rounds` (hàng chờ, C_j(r), lý do chưa mở; mở vòng kế tiếp; `409 SUPPLEMENTARY_ROUND_NOT_READY`, `R_MAX_REACHED`; US-5.5) · `POST /api/campaigns/{id}/close` (`{ rowVersion }`; `409 CAMPAIGN_CLOSE_BLOCKED`; trả SV chưa được phân bổ) · `GET /api/campaigns/{id}/allocation-rounds` · `GET /api/allocation-rounds/{id}` · `PATCH /api/allocation-rounds/{id}/nominations` (`{ rowVersion, operations[add|remove|move + reason] }`; `422 NOMINATION_NOT_ELIGIBLE`, `NOMINATION_OVER_CAPACITY`; `409 NOMINATION_STUDENT_ACTIVE`, `NOMINATION_PAIR_ENDED`) · `POST /api/allocation-rounds/{id}/publish` (`{ rowVersion }`) · `GET /api/allocation-rounds/{id}/students/{studentId}/explanation` (US-5.2) · `GET /api/allocation-rounds/{id}/review-deadlines` · `POST /api/jds/{id}/review-deadline-extensions` (`{ roundId, dueAt, reason }`; `422 REVIEW_DEADLINE_NOT_LATER`; US-5.3) · `GET /api/campaigns/{id}/dashboard` (phễu 8 bậc, tỷ lệ lấp đầy, heatmap NV/chỉ tiêu, JD thiếu nguyện vọng; chỉ CENTER; US-6.1, [CONTEXT D68](CONTEXT.md)) · `POST /api/campaigns/{id}/reports` (`{ format: xlsx | pdf }`, `201`; chỉ đợt `CLOSED`, ngoài ra `409 CAMPAIGN_PHASE_MISMATCH`) · `GET /api/campaigns/{id}/reports` (báo cáo đã xuất, mới nhất trước) · `GET /api/campaigns/{id}/reports/{reportId}/url` (URL tạm 5 phút; US-6.5) · `GET /api/campaigns/{id}/appeals` · `GET /api/exam-answers/{id}/appeal` · `POST /api/exam-answers/{id}/appeal/resolution` (điểm từng tiêu chí + `rowVersion` của phúc khảo) · `GET /api/campaigns/{id}/question-reports` · `POST /api/question-reports/{id}/reject` (ghi chú bắt buộc) · `POST /api/question-reports/{id}/accept` · `POST /api/exam-sessions/{id}/score-remaining-part` (US-4.6) |
| Quản trị | `GET /api/admin/skills?status=&zone=` · `POST /api/admin/skills/{id}/approve` (sửa tên chuẩn, nhóm, họ, kéo theo) · `POST /api/admin/skills/{id}/merge` · `POST /api/admin/skills/{id}/reject` (US-2.5) · `PATCH /api/admin/skills/{id}/taxonomy` (họ, kéo theo của kỹ năng đã duyệt; US-2.7) |
| Chung | `POST /api/auth/accept-invitation` (HR được mời đặt mật khẩu) · `GET /api/jds` · `GET /api/jds/{id}` (HR: JD của công ty mình; Trung tâm: mọi JD) · `GET /api/jds/{id}/requirements` (kèm việc người gọi được làm) · `GET /api/campaigns` · `GET /api/campaigns/{id}` (đợt người gọi tham gia) · `GET /api/events/stream` (SSE, header `Authorization`) · `GET /api/skills?query=&limit=` (kỹ năng đã duyệt) · `GET /api/notifications` (`?before=&limit=`, kèm `unreadCount`) · `POST /api/notifications/{id}/read` · `POST /api/notifications/read-all` · `GET /api/files/{id}/url` (URL tạm có hạn) |

---

`PUT /api/me/preferences` (US-3.3): body `{ campaignId, preferences: [{ jdId, rank }] }`, tối đa 20 phần tử, thay cả danh sách. `409 CAMPAIGN_PHASE_MISMATCH` ngoài `PREFERENCE_SELECTION` hoặc sau `preference_end` theo giờ server. `422` kèm mã của luật bị vi phạm: `PREFERENCES_TOO_MANY`, `PREFERENCE_NOT_IN_SHORTLIST`, `PREFERENCE_DUPLICATE_JD`, `PREFERENCE_RANK_NOT_CONTIGUOUS`, `PREFERENCES_INCOMPLETE` ([CONTEXT D47](CONTEXT.md)).

## Security architecture

| Nhóm | Biện pháp |
|---|---|
| Xác thực | JWT HS256 (access token 15 phút); refresh token ngẫu nhiên trong cookie `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/auth`, xoay vòng mỗi lần dùng, Redis chỉ lưu hash; mật khẩu băm bằng `scrypt` ([CONTEXT D25](CONTEXT.md)); SSO của trường qua OIDC ngoài phạm vi (CONTEXT D20); tài khoản HR do Trung tâm mời; tài khoản SV do Trung tâm import từ danh sách, SV tự kích hoạt bằng link email (không có trang tự đăng ký). Link mời, kích hoạt và đặt lại mật khẩu là JWT mang nonce lưu ở `users` (aud `hr-invite` 7 ngày, `password-reset` 60 phút), dùng một lần; `POST /api/auth/forgot-password` luôn trả 204. Đổi, đặt lại mật khẩu và khóa tài khoản thu hồi mọi refresh token; access token còn sống tối đa 15 phút ([CONTEXT D74](CONTEXT.md)) |
| Phân quyền | RBAC (`CENTER`, `STUDENT`, `HR`, `ADMIN`) + kiểm tra cấp bản ghi: HR chỉ xem đề cử thuộc JD của công ty mình (BR-11), SV chỉ xem dữ liệu của mình |
| Dữ liệu cá nhân | TLS; mã hóa file trên MinIO; cột `cvs.pii` mã hóa bằng pgcrypto (`pgp_sym_encrypt`, khóa `PII_ENCRYPTION_KEY` chỉ có ở Core Backend, truyền dạng tham số; AI Service không thấy khóa); audit chỉ ghi metadata của phân tích CV; che PII trước khi chấm; tài khoản DB của AI Service chỉ đọc view đã che; xóa dữ liệu theo thời hạn (mục *Lưu trữ file và thời hạn dữ liệu*) |
| Gửi dữ liệu cho LLM | Chỉ bước phân tích CV cần gửi CV đầy đủ: SĐT, email che trước bằng regex (mặc định bật, `CV_MASK_CONTACTS`); bản scan gửi nguyên file nên không che trước được. Các bước chấm chỉ gửi dữ liệu đã che. Điều khoản xử lý dữ liệu của nhà cung cấp LLM (thời gian lưu, có dùng để huấn luyện không) ghi vào phần đồng ý của SV: `TERMS_V2` ghi Google (Gemini API, gói trả phí) và Anthropic ([CONTEXT D37](CONTEXT.md)) |
| LLM | API key chỉ nằm ở AI Service (biến môi trường/secret), không bao giờ ở frontend; chống prompt injection (chữ ẩn, tách chỉ dẫn/dữ liệu, schema đầu ra); công cụ của agent không có quyền ghi dữ liệu nghiệp vụ |
| Thi | Đáp án không rời server; đồng hồ phía server; giới hạn tần suất gọi API |
| Tải file | Kiểm tra MIME thật (không tin phần mở rộng), giới hạn 5 MB, quét virus bằng ClamAV (tùy chọn) |
| Truy vết | Nhật ký thao tác append-only; log mọi lần gọi LLM |

---

## Deployment architecture

### Docker Compose

| Service | Image / build | Ghi chú |
|---|---|---|
| `nginx` | nginx | Phục vụ file build của frontend, reverse proxy `/api`; chuyển `/jd-files/`, `/cv-files/` (URL tạm ký sẵn) tới `minio` |
| `migrate` | build từ `apps/api/` (cùng image `api`) | Chạy một lần: áp migration SQL (`node dist/db/migrate.js`) rồi thoát; `api` chờ bằng `service_completed_successfully` (CONTEXT D24) |
| `api` | build từ `apps/api/` | NestJS (Node.js LTS) |
| `ai-worker` | build từ `ai-service/` | FastStream worker; chạy được nhiều bản sao (`--scale ai-worker=N`); đăng nhập DB bằng `ai_service`. `EMBEDDING_PROVIDER` vừa là build arg vừa là env (`hashing` mặc định; `bge-m3` thêm torch bản CPU); volume `hf-models` gắn ở `/models` (`HF_HOME`) |
| `ai-api` | build từ `ai-service/` (cùng image) | FastAPI (health, quản trị, chatbot); `GET /health` trả 200 khi kết nối được PostgreSQL và RabbitMQ; cổng `127.0.0.1:${AI_API_HOST_PORT:-8000}` |
| `postgres` | pgvector/pgvector | Có sẵn extension pgvector |
| `redis` | redis | – |
| `rabbitmq` | rabbitmq:management | Có giao diện quản lý |
| `minio` | cgr.dev/chainguard/minio (ghim digest) | `minio/minio` đã bị xóa khỏi Docker Hub (CONTEXT D23); ứng dụng chỉ đọc biến `MINIO_*` |
| `mailpit` | axllent/mailpit | Bắt email khi phát triển |

Mô hình `bge-m3` chạy trên CPU được với quy mô đồ án: mỗi bản sao `ai-worker` cần 2,5–3 GB RAM, lần đầu tải khoảng 4,5 GB vào volume `hf-models`; có GPU thì nhanh hơn nhưng không bắt buộc. Compose mặc định `EMBEDDING_PROVIDER=hashing` (embedding giả, tất định), như `LLM_PROVIDER=fixture`, để máy dev không cần mô hình ([CONTEXT D39](CONTEXT.md)).

### Giám sát

- @nestjs/terminus (health check) + prom-client → Prometheus + Grafana (tùy chọn); log dạng JSON (pino) có `job_id` / `request_id` để lần theo một yêu cầu qua nhiều service.
- Dashboard AI từ bảng `ai.llm_calls`: token, chi phí theo agent/ngày, độ trễ, tỷ lệ cache hit, tỷ lệ bị từ chối, tỷ lệ lỗi schema.
- Cảnh báo: dead-letter queue có message, chi phí vượt ngưỡng ngày, job kẹt quá lâu.

### CI

GitHub Actions (`.github/workflows/ci.yml`): `pnpm install` một lần cho cả monorepo; typecheck, lint (ESLint), test backend (có testcontainers) và build frontend; kiểm tra ranh giới module (dependency-cruiser, kèm fixture vi phạm chứng minh luật có hiệu lực); kiểm tra hợp đồng message TS ↔ Python (`pnpm contracts:gen` rồi `git status --porcelain` trên `packages/shared/contracts/json-schema` và `ai-service/app/contracts`, US-2.1); lint (ruff) + test (pytest) AI Service (dùng fixture, không gọi API thật). Bộ đánh giá AI với API thật chạy thủ công khi đổi prompt.

---

## Testing strategy

| Loại | Phạm vi | Công cụ |
|---|---|---|
| Unit test | Công thức S_cv, S_test, S_final; bảng chuyển trạng thái; quy tắc phá hòa | Jest |
| Property-based test | Thuật toán phân bổ: ổn định, không vượt sức chứa, tất định | fast-check |
| Integration test | Truy vấn Drizzle, API (Supertest), luồng job qua RabbitMQ | testcontainers cho Node (PostgreSQL, RabbitMQ, Redis, MinIO) |
| Test AI Service | Parsing, kiểm tra trích dẫn, che PII, phát hiện chữ ẩn; LLM thay bằng fixture | pytest |
| Đánh giá AI | Từng agent trên tập dữ liệu gán nhãn (chỉ số ở PRD › *Chỉ số đánh giá hệ thống*) | Script trong `ai-service/evals/`, chạy với API thật |
| E2E | Luồng chính: nộp CV → chọn NV → thi → phân bổ → HR duyệt | Playwright |
| Tải | Phòng thi khoảng 200 SV đồng thời | k6 |
| Mô phỏng | Sinh dữ liệu đợt giả lập (nguyện vọng dồn vào vài công ty "hot"), so sánh DA với các baseline | Notebook trong `simulation/` |

---

## Project structure

```text
Smart-Recruit-Match/
├── apps/
│   ├── web/                     # React + TypeScript + Vite + Tailwind CSS + shadcn/ui
│   │   ├── components.json      # cấu hình shadcn
│   │   └── src/
│   │       ├── app/             # router, providers, layout theo vai trò
│   │       ├── components/ui/   # component shadcn (sinh bằng CLI)
│   │       ├── features/        # student/, hr/, center/, exam/
│   │       ├── lib/             # cn() và tiện ích chung
│   │       └── shared/          # component dùng chung, API client sinh từ OpenAPI
│   └── api/                     # NestJS
│       ├── src/
│       │   ├── modules/
│       │   │   ├── iam/  campaign/  company/  student/  matching/
│       │   │   ├── assessment/  allocation/  review/  interview/
│       │   │   └── notification/  reporting/  audit/  aigateway/
│       │   │       # mỗi module: api/ application/ domain/ infrastructure/
│       │   ├── db/              # Drizzle schema
│       │   └── common/          # guard, interceptor, filter, config
│       └── drizzle/             # file migration SQL
├── packages/
│   └── shared/                  # dùng chung web + api
│       ├── schemas/             # Zod schema cho request/response
│       ├── states/              # kiểu trạng thái + bảng chuyển trạng thái
│       └── contracts/           # schema message RabbitMQ → JSON Schema cho Python
├── ai-service/                  # Python
│   ├── app/
│   │   ├── consumers/           # FastStream subscribers
│   │   ├── agents/              # cv_parser/ jd_analyzer/ skill_normalizer/ matching/ test_generator/ validator/ grader/
│   │   ├── prompts/             # <agent>/v1.md, v2.md… (có phiên bản)
│   │   ├── schemas/             # Pydantic model = schema đầu ra của LLM
│   │   ├── llm/                 # LLMClient: retry, xử lý refusal, ghi usage và chi phí
│   │   ├── embedding/           # bge-m3, ai.embeddings, chuẩn hóa kỹ năng
│   │   └── parsing/             # PDF/DOCX, phát hiện chữ ẩn, che PII
│   ├── evals/                   # dữ liệu gán nhãn + script đánh giá
│   └── tests/
├── simulation/                  # sinh dữ liệu giả lập, so sánh thuật toán phân bổ
├── deploy/                      # docker-compose.yml, nginx.conf, nginx.Dockerfile, .env.example
├── docs/
├── scripts/                     # script kiểm tra dùng trong CI và hook (depcruise fixture, commit gate)
├── .koni-harness/               # cổng commit koni-harness (vendored)
├── .github/workflows/ci.yml
├── DEPLOY.md                    # biến môi trường, chạy Docker Compose
├── package.json
└── pnpm-workspace.yaml          # khai báo apps/*, packages/*
```

---

## Implementation roadmap

Bám theo PRD › Product Scope. Mỗi giai đoạn là một epic trong PRD › Epics & User Stories.

| Giai đoạn | Epic | Nội dung | Kết quả kiểm chứng được |
|---|---|---|---|
| 1. Nền tảng (2 tuần) | EPIC-1 | Monorepo pnpm, `packages/shared`; Docker Compose; `iam`, `campaign`, `company`, `student`; tải file lên MinIO; schema và migration Drizzle; DESIGN.md + `shadcn init` | Tạo đợt, HR đăng JD, SV nộp CV |
| 2. AI cơ bản (2–3 tuần) | EPIC-2 | AI Service, RabbitMQ, `aigateway`; CV Parser, JD Analyzer; màn xác nhận; embedding; danh mục kỹ năng có vùng, họ, kéo theo | SV và HR xác nhận dữ liệu do AI trích xuất |
| 3. Matching (2 tuần) | EPIC-3 | Khớp kỹ năng, ngoại ngữ (CEFR), ngành bằng code; Matching Agent chấm dự án qua Batches, kiểm tra trích dẫn, tính S_cv, shortlist, chọn nguyện vọng, mức cạnh tranh | SV thấy shortlist có giải thích và chọn NV |
| 4. Thi (3 tuần) | EPIC-4 | Test Generator, Validator chạy theo yêu cầu, ngân hàng câu hỏi, phòng thi, Grader, phúc khảo | Có S_test, S_final |
| 5. Phân bổ và HR (2 tuần) | EPIC-5 | Allocation Engine + test, dự thảo/công bố, HR duyệt, phỏng vấn, lời mời, vòng bổ sung | Chạy trọn luồng từ đầu đến cuối |
| 6. Đánh giá và hoàn thiện (2 tuần) | EPIC-6 | Tập dữ liệu gán nhãn, chạy đánh giá, mô phỏng so sánh, dashboard, báo cáo | Số liệu cho chương thực nghiệm |

Allocation Engine là hàm thuần, không phụ thuộc giai đoạn nào khác, nên có thể làm sớm. Tập dữ liệu gán nhãn cần nhiều thời gian thu thập, nên bắt đầu song song từ giai đoạn 1.

---

## Architecture decisions

Mỗi quyết định có một mã AD-N; lý do đầy đủ ở mục D tương ứng trong [CONTEXT.md](CONTEXT.md). Story ghi mã AD trong `arch_ref` khi hiện thực hóa quyết định đó.

| ID | Topic | Summary | Version | CONTEXT Ref |
|----|-------|---------|---------|-------------|
| AD-1 | Tách tất định khỏi xác suất | Nghiệp vụ (trạng thái, điểm, phân bổ, phân quyền) ở Core Backend; LLM chỉ ở AI Service | pre-0.1.0 | [D1](CONTEXT.md) |
| AD-2 | LLM không ra quyết định | LLM trả đánh giá tiêu chí kèm bằng chứng theo JSON schema; code tính điểm tổng; con người quyết định. Từ D42, ở GĐ3 LLM chỉ đánh giá tiêu chí dự án | pre-0.1.0, sửa ở 0.13.1 | [D2](CONTEXT.md), [D42](CONTEXT.md) |
| AD-3 | Modular monolith + AI Service | Core Backend NestJS (TS) + AI Service Python trong monorepo pnpm (phương án A) | pre-0.1.0 | [D3](CONTEXT.md) |
| AD-4 | Một nguồn sự thật | PostgreSQL + pgvector; schema `core` do Core Backend ghi, schema `ai` do AI Service ghi; AI Service đọc `core` qua view đã che PII | pre-0.1.0 | [D4](CONTEXT.md) |
| AD-5 | Job AI bất đồng bộ | RabbitMQ; payload chỉ chứa ID; xử lý idempotent theo `job_id`; dead-letter queue | pre-0.1.0 | [D5](CONTEXT.md) |
| AD-6 | Hợp đồng dữ liệu dùng chung | Zod trong `packages/shared` → JSON Schema → Pydantic; FE và BE dùng chung schema | pre-0.1.0 | [D6](CONTEXT.md) |
| AD-7 | Phân bổ tất định | Hàm TS thuần, không dùng LLM, chọn theo đợt: Deferred Acceptance phía sinh viên đề xuất (kiểm ổn định sau mỗi lần chạy) hoặc tối ưu phân công toàn cục (kiểm chứng chỉ tối ưu) | pre-0.1.0, sửa ở 0.46.0 | [D7](CONTEXT.md), [D77](CONTEXT.md) |
| AD-8 | Quản lý trạng thái | Bảng chuyển trạng thái tự viết + `transitionTo` + optimistic locking (`row_version`), không dùng thư viện state machine | pre-0.1.0 | [D8](CONTEXT.md) |
| AD-9 | ORM | Drizzle ORM + drizzle-kit thay cho Prisma | pre-0.1.0 | [D9](CONTEXT.md) |
| AD-10 | Một model LLM cho mỗi nhà cung cấp | Gemini 3.8 Flash mặc định, Claude Opus 5.5 thay thế, chọn bằng cấu hình; một model cho mọi agent, chỉnh độ sâu bằng effort (`effort` / `thinking_level`); mọi lượt gọi qua `LLMClient` | pre-0.1.0, sửa ở 0.8.0 | [D10](CONTEXT.md), [D34](CONTEXT.md) |
| AD-11 | Embedding tự host | `BAAI/bge-m3` chạy trong AI Service | pre-0.1.0 | [D11](CONTEXT.md) |
| AD-12 | Tối ưu chi phí LLM | Message Batches + prompt caching cho tác vụ hàng loạt; prompt là file có phiên bản | pre-0.1.0 | [D12](CONTEXT.md) |
| AD-13 | Cập nhật thời gian thực | Server-Sent Events thay cho WebSocket | pre-0.1.0 | [D13](CONTEXT.md) |
| AD-14 | Thư viện UI | shadcn/ui + Tailwind CSS thay cho Ant Design | pre-0.1.0 | [D14](CONTEXT.md) |
| AD-15 | Khớp kỹ năng tất định | Code khớp kỹ năng CV–JD theo danh mục có vùng, họ, quan hệ kéo theo và bậc bằng chứng T0–T4; ngoại ngữ quy về CEFR (`language-cefr/v1`; bộ đọc ngôn ngữ ở `packages/shared` để schema JD, form HR và chấm điểm dùng chung); ngành theo bảng nhóm ngành (`packages/shared/schemas/majors.ts`); top-M theo `skill_fit`; không dùng LLM hay embedding cho bước này | 0.13.1 (thiết kế; code ở US-2.7 0.14.0, US-3.5 0.15.0, US-3.6 0.16.0) | [D42, D45](CONTEXT.md) |

---

## Open architecture questions

- [ ] Q8 (PRD): đã chốt một phần ở [CONTEXT D34](CONTEXT.md) (API thương mại: Gemini mặc định, Claude thay thế). Còn mở: mô hình tự host nếu Trung tâm không cho gửi dữ liệu ra ngoài.
- [x] shadcn/ui dùng nền Radix hay Base UI — chốt Radix ([CONTEXT D26](CONTEXT.md), US-1.3).
- [x] Heatmap NV/chỉ tiêu (FR-33) — chốt bảng tô màu bằng token, không thêm thư viện ([CONTEXT D68](CONTEXT.md), US-6.1).
- [ ] Có tích hợp SSO của trường qua OIDC hay chỉ dùng tài khoản nội bộ.
