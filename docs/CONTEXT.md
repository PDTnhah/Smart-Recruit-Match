# CONTEXT — Nhật ký quyết định

> File chỉ ghi thêm (RULE-7): không sửa hay xóa mục cũ. Muốn đổi một quyết định, thêm mục mới `D<N>. <Tiêu đề> (revision of D<M>)`.
> Tóm tắt các quyết định kiến trúc ở [ARCHITECTURE.md › Architecture decisions](ARCHITECTURE.md#architecture-decisions).
> Tìm số tiếp theo: `grep -n "^### D[0-9]" docs/CONTEXT.md | tail -1`.
> Không đọc cả file. Đọc mục lục dưới đây, rồi lấy số dòng bằng `grep -n "^### D37\." docs/CONTEXT.md` và chỉ đọc mục đó (D38). Thêm mục mới thì thêm một dòng vào mục lục; quyết định bị sửa thì ghi "→ sửa bởi D<N>" ở dòng của nó.

**Mục lục**

- D1 · Tách phần tất định khỏi phần xác suất
- D2 · LLM không ra quyết định và không tính điểm tổng → sửa một phần bởi D42 (tiêu chí nào do code chấm)
- D3 · Modular monolith NestJS + AI Service Python
- D4 · PostgreSQL + pgvector là nguồn sự thật duy nhất
- D5 · Tác vụ AI chạy bất đồng bộ qua RabbitMQ
- D6 · Hợp đồng dữ liệu định nghĩa một lần bằng Zod
- D7 · Phân bổ bằng Deferred Acceptance, không dùng LLM
- D8 · Bảng chuyển trạng thái tự viết
- D9 · Drizzle ORM thay Prisma
- D10 · Một model Claude Opus 5.5 cho mọi agent → sửa bởi D34
- D11 · Embedding `bge-m3` tự host → sửa một phần bởi D42 (lọc sơ bộ GĐ3 theo `skill_fit`)
- D12 · Message Batches, prompt caching, prompt có phiên bản → sửa một phần bởi D46 (batch cho hai nhà cung cấp, yêu cầu JD ở block `shared`)
- D13 · Server-Sent Events cho cập nhật thời gian thực
- D14 · shadcn/ui + Tailwind CSS thay Ant Design
- D15 · Áp dụng koni-docs
- D16 · Tên file tiếng Anh, nội dung tài liệu tiếng Việt
- D17 · AGENTS.md là nguồn chỉ dẫn chính; Active Context tách file
- D18 · Skill ở `.agents/skills`, nối sang `.claude/skills`
- D19 · Mốc VERSION 0.0.0
- D20 · Lộ trình 13 tuần, làm song song bằng agent
- D21 · Tạo sẵn file story cho cả 37 story
- D22 · Công cụ và phiên bản của khung monorepo (US-1.1)
- D23 · MinIO dùng image Chainguard; ứng dụng chỉ biết `MINIO_*`
- D24 · Lược đồ `core`, cột `audit_logs`, cách áp migration (US-1.2)
- D25 · Xác thực, phân quyền, refresh token (US-1.3)
- D26 · Nền shadcn/ui, API client, thư viện web (US-1.3)
- D27 · Đợt thực tập: đối tượng, phạm vi đọc, khóa tham số, gia hạn mốc, kiểm tra pha (US-1.4) → sửa một phần bởi D56 (sửa đợt sau khi mở, hủy, xóa)
- D28 · Doanh nghiệp, lời mời HR, JD, lưu file (US-1.5) → sửa bởi D29
- D29 · Thu hồi link mời cũ, tải file qua nginx, bucket lúc khởi động
- D30 · Đồng ý xử lý dữ liệu, phiên bản CV, nộp CV (US-1.6)
- D31 · Thông báo, SSE, email outbox, nhắc hạn (US-1.7) → sửa bởi D32
- D32 · Link mời HR ký lúc gửi, stream đóng theo hạn token, email quá hạn bị hủy
- D33 · Đường ống job AI, hợp đồng message, role DB (US-2.1)
- D34 · Nhà cung cấp LLM: Gemini mặc định, Claude thay thế qua `LLMClient` (US-2.2) → sửa một phần bởi D49 (Test Generator không dùng tool-use), D58 (thêm OpenAI, DeepSeek)
- D35 · Phân tích JD, xác nhận yêu cầu chuẩn hóa, phiên bản yêu cầu (US-2.3)
- D36 · Ma trận S_cv đọc hai chiều: JD gợi ý cho sinh viên, CV phù hợp theo JD cho Trung tâm
- D37 · Phân tích CV: lỗi phân tích, `pii` mã hóa, che PII bằng code, PDF scan, `TERMS_V2` (US-2.4)
- D38 · Giới hạn chi phí context của agent: ba phiên mỗi story, mục lục, AGENTS.md không giữ trạng thái
- D39 · Danh mục kỹ năng và embedding: module `skills`, `EMBEDDING_PROVIDER`, hợp đồng kỹ năng, HNSW một phần (US-2.5)
- D40 · SV xác nhận hồ sơ: che PII lại bằng TS, "Sửa lại" tạo phiên bản mới, kỹ năng SV nhập vào hàng chờ duyệt (US-2.6)
- D41 · Trọng số S_cv trong cấu hình đợt, tiêu chí rỗng chia lại trọng số, GPA thang 4, đọc chứng chỉ ngoại ngữ bằng code (US-3.1) → sửa một phần bởi D42 (quy đổi CEFR)
- D42 · Khớp kỹ năng, ngoại ngữ, ngành bằng code theo taxonomy vùng/họ/kéo theo; LLM chỉ chấm dự án và viết nhận xét (US-2.7, US-3.5, US-3.6) → sửa một phần bởi D43 (danh sách vùng), D44 (khung bậc), D45 (bảng CEFR, nhóm ngành), D46 (tạm không hạ điểm dự án)
- D43 · Taxonomy kỹ năng: 15 vùng, 70 họ, họ `FOREIGN_LANGUAGE`, bỏ chuyển cạnh khi gộp, mã lỗi và giới hạn kéo theo (US-2.7)
- D44 · Khung bậc `matching-rules/v1`: thời gian chỉ đọc ở mục kinh nghiệm, luật khớp, quét văn bản tự do (US-3.5)
- D45 · Bảng `language-cefr/v1`, hai thang TOEFL iBT, điểm tiêu chí ngoại ngữ, 7 nhóm ngành, bộ đọc ngôn ngữ ở `packages/shared` (US-3.6)
- D46 · Matching hàng loạt: batch Gemini + Claude, ack sớm và bộ poll, ghim prompt theo đợt, tạm không hạ điểm dự án, năm học đọc từ hồ sơ (US-3.2) → sửa một phần bởi D58 (DeepSeek không có batch: gửi từng request lúc poll)
- D47 · Chốt Q1, Q6; vòng đời hồ sơ ứng tuyển, bảng `preferences`, shortlist của SV, màn chọn nguyện vọng (US-3.3)
- D48 · Mức cạnh tranh: ngưỡng trong cấu hình đợt, đếm lại dưới khóa theo JD, kênh SSE theo đợt, báo Trung tâm JD thiếu NV sau Q6 (US-3.4)
- D49 · Test Generator: vòng lặp do code điều khiển, mỗi JD một ngân hàng (Q2 một phần, Q7), ma trận ở `question_banks`, tham số mặc định, làm tròn hai chiều (US-4.1)
- D50 · Validator trong job sinh câu (đầu vào không kèm đáp án, code quyết định, độ khó lệch 2 bậc), khóa ngân hàng `OPEN → LOCKED` bằng tay, trigger chặn sửa, JD có phiên bản mới thì lưu lại ma trận (US-4.2) → sửa bởi D60 (Validator thành job riêng, chạy khi Trung tâm yêu cầu)
- D51 · Phòng thi: hạn phiên cắt theo `testing_end`, ân hạn 10 giây, liên kết NV ↔ phiên suy ra, bố cục đề ở PostgreSQL, hash Redis + Lua, giới hạn tần suất; chưa dùng chung bài theo nhóm vị trí (US-4.3) → sửa một phần bởi D52 (mã phương án, đóng phiên lỗi)
- D52 · Phòng thi: mã phương án từ nguồn ngẫu nhiên mật mã, không từ seed; đóng phiên lỗi thì Redis nhận lưu lại (US-4.3)
- D53 · Chấm bài: trắc nghiệm trong giao dịch đóng phiên, Grader hai lượt qua batch có đáp án mẫu, câu ngang nhau trong phần, chuyển người chấm, S_final theo NV, dưới ngưỡng sau hạn phúc khảo (US-4.4)
- D54 · Chấm tay câu tự luận: cột `exam_answers.id`, người chấm thấy hai lượt AI, giảng viên dùng tài khoản CENTER, điểm tiêu chí số nguyên, công bố qua `finalizeIfReady` sau commit (US-4.5)
- D55 · Màn Hồ sơ chọn đợt mặc định theo CV của SV; tách US-1.9 (phiên giữa các tab), US-2.8 (tìm kỹ năng khi query rỗng) (US-1.8)
- D56 · Sửa đợt sau khi mở theo pha dùng tham số, đối tượng chỉ thêm, dời mốc sớm có báo trước 24 giờ; hủy đợt có dữ liệu (`CANCELLED`), xóa đợt trống theo khóa ngoại (US-1.10)
- D57 · Phần D (xác minh CV): sinh câu khi đợt sang `TESTING`, chỉ số theo ngưỡng hằng số, hai job AI, ID câu dùng chung sequence, CENTER xem trong Sheet chấm tay (US-4.8) → sửa bởi D60 (phần D đổi thành phần C)
- D58 · Thêm OpenAI và DeepSeek: chọn thủ công, chỉ dữ liệu giả, Chat Completions, batch inline cho DeepSeek (US-2.9) → sửa một phần bởi D59 (OpenAI luôn `medium`)
- D59 · OpenAI chạy mọi agent ở effort `medium` (US-2.9)
- D60 · Validator chạy khi Trung tâm yêu cầu (job `QUESTIONS_VALIDATE`, nhắm 3×, câu `DRAFT` dùng được), Trung tâm xem và loại câu, phần xác minh CV đổi `D` → `C`; thêm US-4.10, US-4.11, US-4.12
- D61 · Duyệt đề mẫu (US-4.9): giảng viên dùng tài khoản CENTER, duyệt cả trước và sau khi khóa, không bước nào chờ, ô thiếu câu chỉ cảnh báo; cỡ mẫu là tham số đợt; màn "Duyệt JD" giữ JD đã duyệt
- D62 · Trung tâm và HR tự thêm câu hỏi bằng form hoặc import `.xlsx`/`.csv`: HR chỉ thấy câu của công ty, chỉ trước khi khóa, xem trước rồi lưu tất cả hoặc không; thêm US-4.13, FR-42
- D63 · Phá hòa cuối của Allocation Engine: `student_code` tăng dần theo code unit, SV thiếu GPA xếp sau; `computeCapacity` đọc k như số thập phân chính xác (US-5.1)
- D64 · Vòng phân bổ: `allocation` sở hữu `nominations`, điều chỉnh vi phạm BR-07/BR-09 bị chặn, chạy sau hạn phúc khảo, *Công bố đề cử* chỉ trong app, chạy lại ghi đè dự thảo (US-5.2)
- D65 · HR duyệt đề cử: hồ sơ HR xem, tóm tắt AI tách US-5.6, SLA ngày làm việc và thông báo chỉ trong app, Q5 chốt "không", file CV qua `nomination:{id}` (US-5.3)
- D66 · Phỏng vấn, Dự bị, lời mời: thời hạn Dự bị 7 ngày (tham số), Q4 chốt "hạ ưu tiên" (tham số), hệ thống tự đưa Dự bị lên Đạt, thông báo GĐ9 chỉ trong app (US-5.4)
- D67 · Vòng bổ sung, đóng đợt: tách thêm NV + test ngắn sang US-5.7, "đang trong quy trình" tính cả `NOMINATED`, đóng đợt chặn khi còn hồ sơ chạy và đóng được từ `ALLOCATION_REVIEW`, hạn HR qua registry do `review` đăng ký (US-5.5)
- D68 · Dashboard đợt: heatmap là bảng tô màu bằng token (không thêm thư viện), phễu và "đang trong quy trình" chỉ tính đề cử của vòng đã công bố, dashboard là trang *Tổng quan* của CENTER; số đếm qua service của module nguồn trong một snapshot (US-6.1)
- D69 · Phúc khảo, báo lỗi câu hỏi: câu bị loại bỏ khỏi tử và mẫu của phần, phần rỗng chờ Trung tâm "tính theo phần còn lại", phúc khảo được giảm điểm, trắc nghiệm báo lỗi theo số câu; bảng `exam_appeals` thay cột `appeal_status`; mọi câu `RETIRED` bị bỏ khỏi điểm; điều kiện giữ NV khỏi `BELOW_THRESHOLD` (US-4.6)
- D70 · Mô phỏng phân bổ (US-6.4): venv riêng ở `simulation/` với OR-Tools, matplotlib, notebook; tự do ứng tuyển chọn một lần C_j hồ sơ, nộp mọi NV (tham số `apply_to`), báo hai tỷ lệ lấp đầy
- D71 · Báo cáo đóng đợt (US-6.5): mẫu số các tỷ lệ, view che tên SV trong ghi chú HR, bucket `reports` SSE-S3 không tự xóa, chỉ đợt `CLOSED`, job tổng hợp ở `review`, `pdfmake` 0.2
- D72 · Dùng lại CV đã xác nhận ở đợt khác (US-1.11): chép thành phiên bản mới của đợt mới như D40, không gọi AI, SV xác nhận lại
- D73 · SV xem mọi JD và chọn NV ở mọi JD (US-3.7): sửa BR-04, BR-07 (chỉ còn θ_test), chấm bổ sung cặp được chọn, SV xem nội dung và file JD
- D74 · Tài khoản tự phục vụ (US-1.12…1.15): SV vào bằng import danh sách + link kích hoạt, học vụ chỉ Trung tâm sửa (không tính lại S_cv), HR sửa hồ sơ công ty trừ tên, đổi/quên mật khẩu thu hồi mọi phiên, ADMIN khóa tài khoản
- D75 · Tự khóa ngân hàng câu hỏi khi hết hạn chọn NV (US-4.14): khóa nếu mỗi ô đủ câu cho một đề, thử một lần, nhắc Trung tâm trước hạn (sửa D50)
- D76 · Thêm US-5.8: màn Ứng viên được đề cử và Phỏng vấn của HR gộp mọi JD công ty, chọn theo đợt; route `/api/hr/*`
- D77 · Thêm US-5.9: phân bổ bằng tối ưu phân công toàn cục (GAO, max Σ S_final, bỏ qua thứ tự NV), chọn theo đợt; min-cost flow TS thuần, chứng chỉ đối ngẫu thay `checkStability` (sửa D7, AD-7)

---

## Phase 0 — Thiết kế ban đầu (2026-10-04)

### D1. Tách phần tất định khỏi phần xác suất

**Context**: Hệ thống vừa có nghiệp vụ ảnh hưởng trực tiếp quyền lợi sinh viên (điểm, phân bổ, trạng thái) vừa dùng LLM, vốn cho kết quả không hoàn toàn lặp lại được.

**Decision**: Nghiệp vụ (trạng thái, điểm tổng, phân bổ, phân quyền) nằm ở Core Backend và luôn cho cùng kết quả với cùng đầu vào. LLM chỉ nằm ở AI Service, làm các việc cần hiểu hoặc sinh ngôn ngữ.

**Rationale**: Vì kết quả tuyển chọn phải tái hiện được khi có khiếu nại và phải giải thích được trước hội đồng; tách ranh giới thì phần xác suất không lan vào phần cần tất định.

**Alternatives considered**:
- Backend gọi thẳng LLM, không có AI Service (phương án C) — loại vì trộn phần xác suất vào nghiệp vụ.

**Impact**: AD-1. AI Service không chuyển trạng thái nghiệp vụ và không ghi bảng nghiệp vụ.

**Date**: 2026-10-04
**Version**: pre-0.1.0

### D2. LLM không ra quyết định và không tính điểm tổng

**Context**: Cần chấm độ phù hợp CV–JD và bài tự luận bằng LLM mà vẫn ổn định, giải thích được, đổi trọng số được.

**Decision**: LLM đánh giá từng tiêu chí theo rubric, trả JSON theo schema kèm bằng chứng trích từ CV; code tính S_cv, S_test, S_final theo công thức; HR và Trung tâm ra quyết định cuối (BR-13).

**Rationale**: Vì một con số tổng do LLM đưa ra không ổn định và không giải thích được; tách đánh giá tiêu chí khỏi công thức thì đổi trọng số không phải gọi lại LLM, và kiểm tra trích dẫn bằng code chặn được "ảo giác".

**Impact**: AD-2. Mọi đầu ra LLM phải qua kiểm tra schema; verdict `MET`/`PARTIAL` không có trích dẫn khớp bị hạ về `NOT_MET`.

**Date**: 2026-10-04
**Version**: pre-0.1.0

### D3. Modular monolith NestJS + AI Service Python (phương án A)

**Context**: Cần chọn ngôn ngữ và cách chia thành phần vừa đủ cho đồ án.

**Decision**: Frontend React và Core Backend NestJS cùng TypeScript trong monorepo pnpm; AI Service viết bằng Python. Core Backend là một modular monolith, mỗi module nghiệp vụ tách ranh giới rõ.

**Rationale**: Vì frontend và backend dùng chung được kiểu dữ liệu và schema kiểm tra, còn phần AI cần hệ sinh thái Python (đọc PDF kèm định dạng để phát hiện chữ ẩn, embedding, script đánh giá); chia nhỏ thành nhiều microservice là quá mức cho quy mô đồ án.

**Alternatives considered**:
- Toàn bộ TypeScript (phương án B) — loại vì phát hiện chữ ẩn trong PDF và chạy embedding kém tiện hơn.
- Microservice theo module — loại vì chi phí vận hành không tương xứng.

**Impact**: AD-3. Hai ngôn ngữ; cần hợp đồng message chung (D6).

**Date**: 2026-10-04
**Version**: pre-0.1.0

### D4. PostgreSQL + pgvector là nguồn sự thật duy nhất

**Context**: Dữ liệu nghiệp vụ có quan hệ chặt và cần giao dịch; kết quả LLM có cấu trúc linh hoạt; cần tìm kiếm vector.

**Decision**: Dùng PostgreSQL với pgvector và JSONB. Schema `core` do Core Backend ghi; schema `ai` do AI Service ghi. AI Service đọc `core` qua view chỉ đọc đã che PII bằng tài khoản DB riêng.

**Rationale**: Vì một hệ quản trị đáp ứng cả quan hệ, giao dịch, JSONB và vector ở quy mô vài chục nghìn vector; che PII ở tầng view bảo đảm BR-03 ngay tại CSDL thay vì dựa vào code.

**Alternatives considered**:
- MongoDB — loại vì phân bổ và chuyển trạng thái cần giao dịch quan hệ.
- CSDL vector riêng (Qdrant, Milvus) — loại vì thêm thành phần vận hành không cần thiết.

**Impact**: AD-4.

**Date**: 2026-10-04
**Version**: pre-0.1.0

### D5. Tác vụ AI chạy bất đồng bộ qua RabbitMQ

**Context**: Lượt gọi LLM chậm và có thể lỗi; một số việc chạy hàng loạt.

**Decision**: Core Backend phát job sang RabbitMQ; AI Service xử lý và trả kết quả qua queue. Payload chỉ chứa ID; mỗi job có `job_id` duy nhất, xử lý idempotent; lỗi sau 3 lần thử vào dead-letter queue.

**Rationale**: Vì giao diện không bị treo khi LLM chậm, lỗi được thử lại, và RabbitMQ dùng được từ cả Node.js lẫn Python.

**Impact**: AD-5.

**Date**: 2026-10-04
**Version**: pre-0.1.0

### D6. Hợp đồng dữ liệu định nghĩa một lần bằng Zod

**Context**: Frontend, backend và AI Service phải thống nhất kiểu dữ liệu, request và message.

**Decision**: Zod schema đặt trong `packages/shared`; frontend và backend dùng trực tiếp; schema message xuất ra JSON Schema rồi sinh model Pydantic cho AI Service; CI báo lỗi khi hai phía lệch nhau.

**Rationale**: Vì viết tay hai phía chắc chắn sẽ lệch theo thời gian.

**Impact**: AD-6.

**Date**: 2026-10-04
**Version**: pre-0.1.0

### D7. Phân bổ bằng Deferred Acceptance, không dùng LLM

**Context**: Cần phân bổ sinh viên vào JD theo điểm từ cao xuống thấp, có giới hạn chỉ tiêu, tôn trọng nguyện vọng và chống dồn hồ sơ (P1).

**Decision**: Dùng thuật toán Deferred Acceptance phía sinh viên đề xuất, viết thành hàm TypeScript thuần trong `allocation/domain/`; kiểm tra ổn định sau mỗi lần chạy; lưu snapshot đầu vào và cấu hình.

**Rationale**: Vì thuật toán cho kết quả ổn định, ưu tiên người điểm cao, khiến sinh viên không được lợi khi khai sai nguyện vọng, và tất định nên kiểm chứng được — điều LLM không bảo đảm được.

**Alternatives considered**:
- Tham lam theo cặp, ILP/min-cost flow — giữ làm phương án đối chứng trong thực nghiệm, không dùng làm thuật toán chính vì không bảo đảm ổn định và không tôn trọng thứ tự nguyện vọng.

**Impact**: AD-7.

**Date**: 2026-10-04
**Version**: pre-0.1.0

### D8. Quản lý trạng thái bằng bảng chuyển trạng thái tự viết

**Context**: Nhiều đối tượng có vòng đời (đợt, JD, hồ sơ ứng tuyển, đề cử) và có thể bị sửa đồng thời.

**Decision**: Mỗi vòng đời có kiểu trạng thái và bảng chuyển trạng thái hợp lệ trong `packages/shared`; mọi thay đổi đi qua `transitionTo(newState, actor, reason)` trong một giao dịch có ghi nhật ký; chống ghi đè đồng thời bằng cột `row_version`.

**Rationale**: Vì bảng chuyển trạng thái tự viết đủ dùng, dễ test và dùng chung được cho frontend; thư viện state machine như XState là thừa.

**Impact**: AD-8.

**Date**: 2026-10-04
**Version**: pre-0.1.0

### D9. Drizzle ORM thay cho Prisma

**Context**: Thiết kế dựa vào partial unique index (BR-08), `SELECT … FOR UPDATE`, JSONB và giao dịch.

**Decision**: Dùng Drizzle ORM + drizzle-kit; file migration SQL được commit.

**Rationale**: Vì Drizzle gần SQL và hỗ trợ trực tiếp các tính năng PostgreSQL trên, còn Prisma thường phải viết SQL tay cho chúng.

**Impact**: AD-9.

**Date**: 2026-10-04
**Version**: pre-0.1.0

### D10. Một model Claude Opus 5.5 cho mọi agent

**Context**: Cần chọn model LLM cho các agent có độ khó khác nhau.

**Decision**: Dùng `claude-opus-5-5` cho tất cả agent, chỉnh độ sâu suy luận bằng `output_config.effort` theo từng tác vụ; mọi lượt gọi đi qua lớp `LLMClient`.

**Rationale**: Vì một model nghĩa là một bộ prompt, một bộ đánh giá và cache dùng chung được; lớp `LLMClient` cho phép đổi model hoặc nhà cung cấp sau khi đo chất lượng.

**Impact**: AD-10. Phụ thuộc điểm chưa chốt Q8 (PRD).

**Date**: 2026-10-04
**Version**: pre-0.1.0

### D11. Embedding `bge-m3` tự host

**Context**: Cần embedding tiếng Việt cho lọc sơ bộ, chuẩn hóa kỹ năng, phát hiện trùng câu hỏi và bài tự luận giống nhau.

**Decision**: Chạy `BAAI/bge-m3` trong AI Service.

**Rationale**: Vì Claude không có API embedding, bge-m3 hỗ trợ tiếng Việt, chạy được trên CPU ở quy mô đồ án và dữ liệu không rời máy chủ.

**Impact**: AD-11.

**Date**: 2026-10-04
**Version**: pre-0.1.0

### D12. Message Batches, prompt caching và prompt có phiên bản

**Context**: Chi phí LLM tăng theo số sinh viên × số JD.

**Decision**: Tác vụ hàng loạt (chấm phù hợp, chấm tự luận) chạy qua Message Batches; phần cố định của prompt đặt đầu để dùng prompt caching; prompt là file có phiên bản trong git và mọi kết quả lưu kèm `prompt_version` và `model`.

**Rationale**: Vì Batches giảm 50% giá, cache đọc chỉ bằng khoảng 5% giá token vào, và phiên bản prompt cố định trong một đợt giúp kết quả tái hiện được.

**Impact**: AD-12.

**Date**: 2026-10-04
**Version**: pre-0.1.0

### D13. Server-Sent Events cho cập nhật thời gian thực

**Context**: Cần đẩy thông báo, tiến độ job AI và mức cạnh tranh xuống trình duyệt.

**Decision**: Dùng SSE (`GET /api/events/stream`), Redis pub/sub khi chạy nhiều instance.

**Rationale**: Vì luồng dữ liệu chỉ đi một chiều từ server, SSE đơn giản hơn WebSocket.

**Impact**: AD-13.

**Date**: 2026-10-04
**Version**: pre-0.1.0

---

## Phase 1 — Áp dụng quy trình koni (2026-10-05)

### D14. Dùng shadcn/ui + Tailwind CSS thay cho Ant Design

**Context**: Bản nháp kiến trúc chọn Ant Design, trong khi bộ quy trình koni dùng chuẩn shadcn làm tiêu chí review UI (koni-harness, koni-qc) và repo đã có skill shadcn.

**Decision**: Frontend dùng shadcn/ui + Tailwind CSS; bảng dữ liệu dùng TanStack Table; biểu đồ dùng shadcn Chart (Recharts). Design system ghi ở `DESIGN.md`, tạo trong EPIC-1 trước màn hình đầu tiên.

**Rationale**: Vì nhóm chọn theo quy trình koni, nên thư viện UI phải khớp với chuẩn review UI của quy trình đó; shadcn đưa component vào repo dưới dạng mã nguồn nên tùy biến được.

**Alternatives considered**:
- Ant Design — loại vì lệch chuẩn review UI của quy trình koni.

**Impact**: AD-14. Mất locale tiếng Việt có sẵn của Ant Design: chuỗi giao diện tự viết tiếng Việt, component ngày giờ dùng locale `vi` của date-fns. Heatmap NV/chỉ tiêu (FR-33) cần chốt cách làm.

**Date**: 2026-10-05
**Version**: pre-0.1.0

### D15. Áp dụng koni-docs cho tài liệu dự án

**Context**: Dự án cần quy trình tài liệu và kế hoạch có cấu trúc để làm việc với agent AI và để truy vết khi viết báo cáo đồ án.

**Decision**: Tài liệu theo cấu trúc koni-docs: `BRIEF.md`, `PRD.md`, `ARCHITECTURE.md`, `CONTEXT.md`, `LESSONS.md`, `CHANGELOG.md`, `sprints/`. Đặc tả nghiệp vụ cũ (`dac-ta-nghiep-vu.md`) chuyển thành `PRD.md` (phần tổng quan tách thêm ra `BRIEF.md`); kiến trúc cũ (`kien-truc-he-thong.md`) chuyển thành `ARCHITECTURE.md`. Nội dung giữ nguyên văn; tham chiếu theo số mục được đổi sang tên mục hoặc mã ổn định (GĐx, BR-xx, FR-x, AD-x).

**Rationale**: Vì koni-docs cho sẵn template, quy tắc nhất quán giữa story, epic, PRD và công cụ kiểm tra (`koni-docs validate`, `sync`, `status`).

**Impact**: Cổng commit của koni-harness (`install-gate.sh`) chưa cài, vì cổng pre-push chạy `npm test` mà repo chưa có `package.json`; cài trong story scaffold của EPIC-1.

**Date**: 2026-10-05
**Version**: pre-0.1.0

### D16. Tên file tiếng Anh, nội dung tài liệu tiếng Việt (ngoại lệ của RULE-13)

**Context**: RULE-13 của koni-docs yêu cầu mọi sản phẩm (code, comment, UI, commit, tài liệu) bằng tiếng Anh. Nhóm và người đọc tài liệu (giảng viên, Trung tâm) dùng tiếng Việt; sản phẩm phục vụ người dùng Việt Nam.

**Decision**:
- Tên file, tên thư mục: tiếng Anh.
- Nội dung tài liệu trong `docs/`: tiếng Việt.
- Phần công cụ koni đọc được giữ tiếng Anh: tiêu đề H2 theo template (`## Functional Requirements`, `## Epics & User Stories`, `## Acceptance criteria`…), khóa frontmatter, giá trị enum (`backlog`, `in-progress`…), mã định danh (FR-x, US-x.y, EPIC-x, AD-x, D-x).
- Code, comment, commit message: tiếng Anh theo RULE-13.
- Chuỗi giao diện: tiếng Việt, vì đây là yêu cầu sản phẩm (NFR-13).

**Rationale**: Vì tài liệu phải dễ đọc với người đọc chính, trong khi `koni-docs sync`/`validate` tìm mục theo nhãn tiếng Anh và code nên giữ tiếng Anh theo thông lệ.

**Impact**: Tiêu đề H3 trở xuống trong tài liệu viết tiếng Việt.

**Date**: 2026-10-05
**Version**: pre-0.1.0

### D17. AGENTS.md là nguồn chỉ dẫn chính; Active Context tách file

**Context**: Repo có thể được làm bằng nhiều agent (Claude Code và các công cụ đọc `AGENTS.md`); khối Active Context đổi nhiều lần mỗi tuần.

**Decision**: `AGENTS.md` chứa toàn bộ chỉ dẫn cho agent; `CLAUDE.md` chỉ import `AGENTS.md` (`@AGENTS.md`) và giữ khối `Koni-Docs Integration`. Active Context theo Pattern B: `.active-context.md` (gitignore, mỗi người một bản) sao từ `.active-context.example.md` (commit).

**Rationale**: Vì một nguồn chỉ dẫn duy nhất không bị lệch giữa các agent, và tách phần hay đổi ra file riêng tránh xung đột merge khi nhiều người làm song song.

**Impact**: Người mới clone repo phải sao `.active-context.example.md` thành `.active-context.md` (SETUP.md).

**Date**: 2026-10-05
**Version**: pre-0.1.0

### D18. Skill đặt ở `.agents/skills`, nối sang `.claude/skills`

**Context**: Các skill koni-docs, koni-harness, koni-qc, shadcn nằm ở `.agents/skills/`, nhưng Claude Code chỉ nạp skill dự án từ `.claude/skills/`.

**Decision**: Giữ `.agents/skills/` là bản gốc (được commit); `.claude/skills` là liên kết tới nó (junction trên Windows, symlink trên macOS/Linux), được gitignore, mỗi người tự tạo theo SETUP.md.

**Rationale**: Vì một bản gốc dùng được cho mọi agent, còn liên kết thư mục trên Windows không commit qua git một cách tin cậy.

**Impact**: LESSONS §1.

**Date**: 2026-10-05
**Version**: pre-0.1.0

### D19. Mốc VERSION 0.0.0

**Context**: Repo chưa có code; koni-docs yêu cầu file `VERSION` và CHANGELOG khớp nhau.

**Decision**: `VERSION` bắt đầu ở `0.0.0`, gắn với commit khởi tạo repo. Các commit chỉ sửa tài liệu không tăng version. Lần ship code đầu tiên (scaffold của EPIC-1) tăng lên `0.1.0`.

**Rationale**: Vì version phải phản ánh phần mềm đã ship, mà hiện chưa có gì để ship.

**Date**: 2026-10-05
**Version**: 0.0.0

---

## Phase 2 — Lập kế hoạch thực hiện (2026-10-07)

### D20. Lộ trình 13 tuần, đủ phạm vi, làm song song bằng agent

**Context**: Repo đã có PRD và ARCHITECTURE nhưng chưa có story hay lịch. Người dùng làm một mình, muốn xong trong tháng 12/2026 và không cắt nội dung. Theo PRD, 6 epic cần khoảng 13,5 tuần nếu làm một luồng.

**Decision**:
- Tách 6 epic thành 37 story (`docs/sprints/epics/EPIC-1.md` … `EPIC-6.md`), phủ đủ FR-1 – FR-37 kể cả P1/P2. Tổng khoảng 212 điểm.
- Lịch 13 tuần, từ W41 (05/10/2026) đến W53 (31/12/2026), chia 6 giai đoạn có mốc M1–M6; bản 1.0.0 ra ngày 31/12/2026. Chi tiết ở [sprints/README › Lộ trình](sprints/README.md#lộ-trình).
- Chạy song song hai làn bằng agent theo koni-harness swarm (Tier A): làn A gồm backend + web (TypeScript), làn B gồm AI Service (Python), hàm thuần, mô phỏng, đánh giá. Mỗi story một worktree; tối đa 3 story `in-progress` cùng lúc.
- Đổi thứ tự so với thứ tự epic: US-5.1 (Allocation Engine) làm ở T2, US-6.4 (mô phỏng) ở T4, US-6.2 (chi phí LLM) ở T6, US-6.3 (đánh giá AI) ở T9–T10, US-1.7 (thông báo) ở T4.
- Migration Drizzle: mỗi đợt chỉ một story được sinh migration; story thêm vào `packages/shared` được merge trước.
- Trễ từ 1 tuần trở lên thì báo người dùng để chọn giãn lịch hoặc đổi thứ tự. Không tự cắt story.

**Rationale**: Vì hạn tháng 12 và không cắt phạm vi nghĩa là phải làm khoảng 18 điểm/tuần. Mức này cao hơn ước tính của PRD khoảng 40%, nên chỉ đạt được khi các story không phụ thuộc nhau chạy song song. Những story không nằm trên đường găng được đưa lên sớm để lấp khe trống. Allocation Engine và mô phỏng là lõi của chương thực nghiệm, làm sớm thì có số liệu sớm, và chúng không phụ thuộc DB hay AI.

**Alternatives considered**:
- Làm tuần tự theo thứ tự epic, 16 tuần, có danh sách cắt giảm — loại vì người dùng yêu cầu xong trong tháng 12 và không cắt nội dung.
- Bỏ các FR P1/P2 (FR-19, FR-21, FR-24, FR-25, FR-34) để kịp hạn — loại vì cùng lý do.

**Impact**: Mỗi file epic có mục *Schedule and dependencies* (điểm, tuần, làn, phụ thuộc). PRD › Epics & User Stories có bảng story cho từng epic. Cần cài cổng và thử `swarm.sh` của koni-harness ở US-1.1. Các mục spec ghi là tùy chọn hoặc mở rộng (sandbox lập trình, chatbot, học trọng số, SSO OIDC, ClamAV, Prometheus/Grafana) nằm ngoài phạm vi.

**Date**: 2026-10-07
**Version**: 0.0.0

### D21. Tạo sẵn file story cho cả 37 story

**Context**: D20 tách 37 story trong các file epic, và quy ước lúc đó là file story chỉ được tạo khi bắt đầu làm. Vì vậy `docs/sprints/stories/` còn trống và `STATUS.md` báo 0 story. Người dùng yêu cầu tạo story cho mọi epic từ ARCHITECTURE và các file epic.

**Decision**:
- Tạo sẵn 37 file `docs/sprints/stories/US-X.Y-<slug>.md` theo template story của koni-docs, tất cả ở `status: backlog`. Frontmatter (điểm, priority, `prd_ref`, `arch_ref`, `depends_on`, `external_deps`) lấy từ mục *Schedule and dependencies* và *FR/AD Coverage* của từng epic.
- Mỗi file có Goal, Background, tiêu chí nghiệm thu, task, Dev notes, bảng kiểm chứng và bản nháp Changelog entry. *Implementation notes* và *Files modified* để trống đến khi làm.
- Chưa có `package.json` nên bảng *Verification commands* chỉ ghi file test và tên case. Lệnh chạy được điền sau khi US-1.1 tạo script.
- Khi bắt đầu một story: đọc lại file của nó, so với spec hiện tại. Nếu spec đã đổi thì thêm khối *Story refresh* (giữ nguyên số AC), rồi mới đặt `status: in-progress`.

**Rationale**: Có file story sớm thì thấy được toàn bộ phạm vi và tiêu chí nghiệm thu, các agent chạy song song có hợp đồng rõ ràng, và `koni-docs status` có dữ liệu để theo dõi lộ trình D20.

**Alternatives considered**:
- Giữ quy ước cũ, tạo từng file khi bắt đầu làm — loại vì người dùng muốn có story cho mọi epic ngay.

**Impact**: Sửa câu "file story tạo khi bắt đầu làm" ở `docs/sprints/README.md`, PRD › Epics & User Stories và AGENTS.md › Trạng thái. `STATUS.md` sinh lại với 37 story.

**Date**: 2026-10-07
**Version**: 0.0.0

---

## Phase 3 — Thực hiện EPIC-1 (2026-10-08)

### D22. Công cụ và phiên bản cho khung monorepo (US-1.1)

**Context**: US-1.1 dựng monorepo, nhưng ARCHITECTURE chưa chốt công cụ lint, cách quản lý gói Python, driver PostgreSQL, tên package và vị trí file môi trường. AGENTS cấm thêm thư viện ngoài danh sách khi chưa hỏi. Lúc làm (10/2026) đã có TypeScript 7, NestJS 12 và pnpm 12, đều ra sau khi tài liệu được viết.

**Decision** (người dùng chốt các mục công cụ):
- Lint: ESLint 10 (flat config) + typescript-eslint, dùng bộ `recommendedTypeChecked`; web thêm `eslint-plugin-react-hooks` và `eslint-plugin-react-refresh`. Không dùng Prettier. Python dùng ruff (ghim bản), test bằng pytest.
- Python: `pyproject.toml` + `pip install -e ".[dev]"`, không có lockfile. CI chạy Python 3.12.
- Driver PostgreSQL: `pg` (node-postgres). US-1.2 dùng qua `drizzle-orm/node-postgres`.
- Tên package: `@srm/api`, `@srm/web`, `@srm/shared`.
- File môi trường: `deploy/.env.example`; compose đọc `deploy/.env`. `DEPLOY.md` đặt ở gốc repo.
- Ghim phiên bản:
  - pnpm 10.34.6. pnpm 12 mới ra (26/08/2026) và chưa được kiểm chứng.
  - TypeScript 6.0.3, vì typescript-eslint 8.71 yêu cầu `typescript <6.1` và ts-jest yêu cầu `<7`.
  - NestJS 11.2.7, vì nestjs-zod 5.5 chỉ hỗ trợ `@nestjs/common` 10–11.
  - Node ≥ 22.12 (`.nvmrc` = 22).
- Không dùng `@nestjs/cli`, vì gói này kéo theo TypeScript 5.9 riêng và sẽ build lệch phiên bản. Build bằng `tsc -p tsconfig.build.json`; chạy dev bằng `apps/api/scripts/dev.mjs` (`tsc --watch` + `node --watch`).
- `@srm/shared` build ra CommonJS (`dist/`), api dùng bản build. Web và Jest trỏ thẳng vào source qua alias của Vite, `paths` trong tsconfig và `moduleNameMapper`, nên không phải build lại khi sửa.
- Quy ước module: file export công khai của một module NestJS là `modules/<m>/index.ts`. dependency-cruiser cấm module khác import thẳng vào bên trong.
- Hook Claude Code của koni-harness: `matcher: "Bash"` + `if: "Bash(git commit*)"` và gọi `scripts/claude-commit-gate.sh` (LESSONS §3), không dùng snippet trong `adapters.md`.

**Rationale**: Vì ESLint và ruff là mặc định của NestJS/Vite và đã có trong `.gitignore`, ít cấu hình nhất. Các phiên bản được chọn là bộ mới nhất mà mọi công cụ cùng hỗ trợ; lên bản mới hơn thì typescript-eslint, ts-jest hoặc nestjs-zod sẽ hỏng ngay.

**Alternatives considered**:
- Biome thay ESLint — loại vì thiếu một số luật react-hooks và lệch mặc định của NestJS/Vite.
- uv thay pip — loại để không thêm công cụ; có thể xem lại khi AI Service cần ghim các gói nặng (torch, sentence-transformers).
- TypeScript 7 / NestJS 12 — loại tạm thời vì toolchain chưa tương thích. Xem lại khi typescript-eslint và nestjs-zod hỗ trợ.

**Impact**: ARCHITECTURE › *Thư viện chính*, › *CI*, › *Kiểu kiến trúc*; `AGENTS.md` › *Lệnh*; `docs/SETUP.md`; `DEPLOY.md`.

**Date**: 2026-10-08
**Version**: 0.1.0

### D23. Image MinIO chuyển sang Chainguard; ứng dụng chỉ biết biến `MINIO_*`

**Context**: ARCHITECTURE › Docker Compose ghi image `minio/minio`. Đến 10/2026 image này không còn pull được: MinIO ngừng phát hành image community từ cuối 2025, đưa repo vào chế độ bảo trì, rồi xóa repo trên Docker Hub khoảng 11/09/2026. `quay.io/minio/minio` cũng không còn pull được (đã kiểm bằng `docker manifest inspect`).

**Decision**:
- Service `minio` dùng `cgr.dev/chainguard/minio`. Đây vẫn là mã MinIO, do Chainguard build lại từ source, miễn phí ở tag `latest`, nên ghim theo digest. Image có sẵn `mc`, nên healthcheck dùng `mc ready local`.
- Ứng dụng chỉ đọc `MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, `MINIO_BUCKET`, không phụ thuộc server cụ thể. Compose map access/secret key thành tài khoản root của service `minio`. Muốn dùng MinIO hay S3 bên ngoài thì chỉ cần đổi `deploy/.env`.
- Integration test cần MinIO (US-1.6) dùng cùng image và digest.

**Rationale**: Vì đây là thay đổi nhỏ nhất mà vẫn giữ nguyên API và hành vi MinIO, có nguồn được vá bảo mật thường xuyên. Tách cấu hình qua biến `MINIO_*` thì lần sau đổi nhà cung cấp không phải sửa code.

**Alternatives considered**:
- `pgsty/silo` (fork MinIO) — loại vì là dự án nhỏ, không có cam kết bảo trì.
- RustFS, SeaweedFS, Garage — loại vì phải đổi biến, cấu hình hoặc chấp nhận dự án còn non; giữ làm phương án dự phòng.
- Không chạy object storage trong compose — loại vì phá yêu cầu "một lệnh chạy cả hệ thống" (EPIC-1) và testcontainers vẫn cần một image.

**Impact**: ARCHITECTURE › Docker Compose; `deploy/docker-compose.yml`, `deploy/.env.example`, `DEPLOY.md`; story US-1.1 (*Story refresh*), US-1.6; LESSONS §4.

**Date**: 2026-10-08
**Version**: 0.1.0

### D24. Lược đồ `core` đầu tiên, cột của `audit_logs` và cách áp migration (US-1.2)

**Context**: US-1.2 tạo lược đồ `core` và `transitionTo`, nhưng ARCH › *Các bảng chính* còn thiếu vài chỗ. `audit_logs` không có cột lý do, trong khi `transitionTo(…, reason)` và BR-10 đều cần lý do. `actor_id` chỉ trỏ tới người dùng, trong khi US-1.4 cần actor hệ thống cho scheduler. Spec cũng chưa nói migration được áp lên DB như thế nào khi chạy Docker Compose.

**Decision** (người dùng chốt ba mục đầu):
- `audit_logs` thêm `reason text` và `actor_kind` (`USER` | `SYSTEM`, có CHECK). `actor_id` để NULL khi `SYSTEM` và bắt buộc có khi `USER`: CHECK `(actor_kind = 'USER') = (actor_id IS NOT NULL)`. Không có FK tới `users`, để audit còn nguyên khi dữ liệu người dùng bị xóa theo thời hạn.
- Bảng chuyển trạng thái chỉ gồm mũi tên của PRD › *Vòng đời trạng thái* (đợt, JD) và chuỗi CV `PENDING_ANALYSIS → PENDING_CONFIRMATION → CONFIRMED`. Story nào cần cạnh khác thì hỏi trước khi thêm.
- Docker Compose có service `migrate` chạy một lần: dùng cùng image với `api`, chạy `node dist/db/migrate.js` (migrator của `drizzle-orm`). `api` chờ bằng `depends_on: condition: service_completed_successfully`, nên `up --wait` cũng chờ migrate thoát với mã 0.
- Theo đề xuất ở *Dev notes* của US-1.2: khóa chính `bigint generated always as identity`; `row_version integer not null default 0` cho `campaigns`, `job_descriptions`, `cvs`; `students.gpa numeric(4,2)`; cột `status` lưu dạng `text` kèm CHECK, danh sách giá trị sinh từ `packages/shared/states`; không có `users.sso_subject`.
- `users` có thêm `full_name`, `is_active`, `password_hash` cho phép NULL. CHECK theo cả hai chiều: `(role = 'HR') = (company_id IS NOT NULL)`, `(role = 'STUDENT') = (student_id IS NOT NULL)`.
- Trigger chặn `UPDATE`/`DELETE`/`TRUNCATE` trên `audit_logs` được đặt `ENABLE ALWAYS`, nên vẫn chạy khi superuser đặt `session_replication_role = replica`.
- Ghim `drizzle-orm` 0.45.3 và `drizzle-kit` 0.31.11, là bản stable mới nhất; dòng 1.0 còn RC.

**Rationale**: Vì lý do và loại actor là dữ liệu cần lọc khi viết báo cáo truy vết (NFR-5), để riêng cột thì truy vấn được, còn nhét vào JSON thì khó. Một service migrate riêng không bị đua khi chạy nhiều instance API, và lỗi migration hiện rõ trong `docker compose up` thay vì làm API khởi động lỗi. CHECK cho `status` và vai trò đặt quy tắc ở tầng DB theo Nguyên tắc 11. Thêm sẵn các cột `users` mà US-1.3 cần để US-1.3 không phải sinh migration trong cùng đợt.

**Alternatives considered**:
- Lưu lý do và actor hệ thống trong `after` (JSONB) — loại vì khó truy vấn và không ràng buộc được bằng CHECK.
- API tự chạy migrate khi khởi động — loại vì nhiều instance có thể chạy migrate cùng lúc.
- Chỉ có lệnh migrate chạy tay — loại vì phá yêu cầu "một lệnh chạy cả hệ thống" (EPIC-1).
- PostgreSQL `ENUM` cho `status` — loại vì thêm giá trị vào enum khó hơn sửa một CHECK.

**Impact**: ARCHITECTURE › *Các bảng chính*, › *Các module* (`audit`), › *Docker Compose*; `deploy/docker-compose.yml`; `DEPLOY.md`, `docs/SETUP.md`, `deploy/.env.example` (`DATABASE_URL`); story US-1.2 (*Story refresh*); US-1.3, US-1.4 dùng các cột `users`, actor `SYSTEM`.

**Date**: 2026-10-08
**Version**: 0.1.1

### D25. Xác thực, phân quyền và refresh token (US-1.3)

**Context**: US-1.3 dựng đăng nhập và phân quyền cho bốn vai trò. ARCH › *Security architecture* chỉ nêu access token 15 phút, refresh token trong cookie httpOnly và RBAC bốn vai trò. Spec chưa nói: thời hạn và nơi lưu refresh token, cách băm mật khẩu, mã lỗi khi sai vai trò hay khi bản ghi ngoài phạm vi, cổng của `ADMIN`, và tài khoản do ADMIN tạo lấy mật khẩu từ đâu. ARCH › *Thư viện chính* ghi `@nestjs/jwt + passport-jwt` nhưng không có `cookie-parser`, bcrypt hay argon2.

**Decision** (người dùng chốt ngày 2026-10-08):
- Access token: JWT HS256 ký bằng `JWT_ACCESS_SECRET`, hết hạn sau 15 phút, chứa `sub`, `role` và `company_id` hoặc `student_id`. Guard chỉ đọc token, không truy vấn DB.
- Refresh token: chuỗi ngẫu nhiên 32 byte trong cookie `srm_refresh` (`HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/auth`). Redis lưu SHA-256 của chuỗi ở khóa `auth:refresh:{sha256}`, giá trị là `userId`, TTL 7 ngày (`REFRESH_TOKEN_TTL_DAYS`). Mỗi lần refresh xóa khóa bằng `GETDEL` rồi phát token mới, nên token đã dùng, đã thu hồi hay đã hết hạn đều trả `401`. Đăng xuất xóa khóa.
- Không dùng passport. Một guard global `AccessGuard` kiểm theo thứ tự: `@Public()` → access token (`401`) → `@Roles()` (`403`). Route thiếu cả hai decorator bị từ chối (`403`) và test duyệt route bằng `DiscoveryService` báo đỏ.
- Sai vai trò trả `403`. Bản ghi ngoài phạm vi trả `404`, như khi bản ghi không tồn tại. Kiểm tra cấp bản ghi nằm trong service, qua helper `common/auth/record-access.ts`.
- Băm mật khẩu bằng `scrypt` của `node:crypto` (N = 2^15, r = 8, p = 1). Email không tồn tại vẫn chạy một lần băm để thời gian phản hồi không lộ email nào đã có tài khoản.
- Đọc cookie bằng cách tự tách header `Cookie`, không thêm `cookie-parser`.
- `ADMIN` dùng chung cổng `/admin/*` với `CENTER`, menu khác nhau.
- ADMIN tạo từng tài khoản `CENTER`, `ADMIN`, `STUDENT` và nhập mật khẩu ban đầu (8–128 ký tự). Tài khoản `HR` chỉ vào qua lời mời (US-1.5). Bản demo dùng seed.
- Mọi lỗi HTTP trả cùng dạng `ApiError` (`{ code, message, details? }`) qua một filter duy nhất `ApiExceptionFilter`: lỗi miền giữ mã của nó, `HttpException` của Nest thành `HTTP_<status>`, lỗi khác ghi log và trả `500 INTERNAL_ERROR`. Mã mới: `UNAUTHENTICATED`, `INVALID_CREDENTIALS`, `FORBIDDEN`, `VALIDATION_FAILED`, `EMAIL_TAKEN`, `STUDENT_CODE_TAKEN`, `ROLE_NOT_ALLOWED`, `INTERNAL_ERROR`.
- `JWT_ACCESS_SECRET` bắt buộc, ít nhất 32 ký tự; API từ chối giá trị bắt đầu bằng `change-me`, để không ai chạy hệ thống bằng khóa mẫu công khai.

**Rationale**: Vì access token ngắn hạn và guard không truy vấn DB thì mỗi request rẻ, còn refresh token trong Redis cho phép thu hồi và từ chối token đã dùng mà không cần bảng mới (story không sinh migration trong đợt chạy song song). Lưu hash thay vì chuỗi gốc thì lộ dữ liệu Redis cũng không dùng được token. Guard tự viết trên `@nestjs/jwt` ngắn hơn một strategy passport và kiểm soát được mã lỗi. Một guard thay cho hai giúp thứ tự kiểm tra không phụ thuộc thứ tự đăng ký provider. Trả `404` cho bản ghi ngoài phạm vi để không lộ bản ghi nào tồn tại (BR-11). `scrypt` có sẵn trong Node nên không thêm thư viện.

**Alternatives considered**:
- Refresh token là JWT có `jti` — loại vì cần thêm một khóa ký mà không lợi gì hơn chuỗi ngẫu nhiên.
- Bảng `refresh_tokens` trong PostgreSQL — loại vì phải sinh migration, trong khi Redis đã có trong compose.
- passport + passport-jwt — loại vì thêm hai gói mà không dùng tính năng nào của passport.
- bcrypt hoặc argon2 — loại vì cần thêm gói native; `scrypt` đủ mạnh và có sẵn.
- Trả `403` cho bản ghi ngoài phạm vi — loại vì cho kẻ dò biết bản ghi có tồn tại.
- Thu hồi cả chuỗi refresh token khi thấy một token cũ bị dùng lại — hoãn: cần lưu thêm token đã dùng và nhóm token theo phiên. Hiện token dùng lại chỉ bị từ chối; kẻ lấy được token và refresh trước người dùng vẫn giữ được phiên tới khi hết hạn. Xem lại khi review bảo mật (skill koni-qc) yêu cầu hoặc trước khi mở demo ra ngoài.

**Impact**: ARCHITECTURE › *Security architecture*, › *Redis* (khóa `auth:refresh:{sha256}`), › *Thư viện chính* (bỏ `passport-jwt`); `deploy/docker-compose.yml`, `deploy/.env.example`, `DEPLOY.md`, `docs/SETUP.md` (`REDIS_URL`, `JWT_ACCESS_SECRET`, `REFRESH_TOKEN_TTL_DAYS`, `SEED_PASSWORD`); story US-1.3 (*Story refresh*); US-1.4…US-1.7, US-5.3, US-5.4 dùng `@Roles()`, `record-access.ts` và `loginAs`.

**Date**: 2026-10-08
**Version**: 0.2.0

### D26. Nền shadcn/ui, API client và thư viện web (US-1.3)

**Context**: AD-14 chọn shadcn/ui + Tailwind CSS nhưng để mở câu hỏi nền Radix hay Base UI (ARCH › *Open architecture questions*). ARCH › *Frontend* ghi API client sinh từ OpenAPI bằng "orval hoặc openapi-typescript". `apps/web` lúc này mới có React và Vite.

**Decision** (người dùng chốt ngày 2026-10-08):
- shadcn/ui dùng nền **Radix**, preset `radix-nova`, chạy bằng CLI `shadcn` 4.21.0. Component sinh vào `apps/web/src/components/ui/`.
- API client: **openapi-typescript** sinh kiểu từ `openapi.json` (do API xuất bằng `@nestjs/swagger` + nestjs-zod), **openapi-fetch** gọi API. Middleware của openapi-fetch gắn access token và tự refresh một lần khi gặp `401`. Hook TanStack Query viết tay, mỏng.
- Ghim phiên bản web: `react-router` 8.4.0, `@tanstack/react-query` 5.103.2, `react-hook-form` 7.88.0, `@hookform/resolvers` 5.9.1, `date-fns` 4.4.0, `tailwindcss` và `@tailwindcss/vite` 4.3.3, `openapi-typescript` 7.13.0, `openapi-fetch` 0.17.0. Chỉ chọn bản đã phát hành ít nhất 2 tuần.
- Access token chỉ giữ trong bộ nhớ, không ghi `localStorage`. Khi tải trang, web gọi refresh một lần để lấy lại token từ cookie.

**Rationale**: Vì Radix là nền lâu năm của shadcn, nhiều ví dụ và tài liệu nhất, agent ít viết sai API hơn; skill koni-qc cũng đối chiếu a11y theo Radix. openapi-typescript chỉ sinh một file kiểu, không sinh code runtime, nên diff nhỏ; openapi-fetch khoảng 6 KB và có middleware đúng chỗ cần cho refresh một lần. Giữ token trong bộ nhớ thì script độc hại (XSS) không đọc được token từ storage.

**Alternatives considered**:
- Base UI — loại vì mới hơn, ít ví dụ, dễ lẫn cú pháp với Radix khi agent viết code.
- orval — loại vì sinh nhiều code và cấu hình hơn; hook sinh sẵn chưa cần ở giai đoạn này.
- Lưu access token trong `localStorage` — loại vì lộ token khi bị XSS.

**Impact**: ARCHITECTURE › *Frontend*, › *Open architecture questions* (đã chốt nền shadcn), › *Thư viện chính* (thêm `openapi-fetch`); `apps/web/components.json`; `DESIGN.md`; story US-1.3 (*Story refresh*); mọi story có giao diện.

**Date**: 2026-10-08
**Version**: 0.2.0

### D27. Đợt thực tập: đối tượng, phạm vi đọc, khóa tham số, gia hạn mốc và kiểm tra pha (US-1.4)

**Context**: US-1.4 tạo module `campaign`. *Dev notes* của story có các đề xuất cần hỏi trước khi chốt: đối tượng của đợt (khóa, ngành) không có cột ở ARCH › *Các bảng chính*; "đợt mình tham gia" (EPIC-1 › *RBAC additions*) chưa được định nghĩa; PRD chỉ nói không tự đổi trọng số trong một đợt đang chạy; một mốc `intake_end` gộp cả JD và CV. AC-4 cho "lùi mốc của giai đoạn chưa bắt đầu" nhưng không nói mốc của pha đang chạy có được gia hạn hay không. Goal nói story sau "không phải tự xử lý mốc thời gian", còn tác vụ định kỳ chạy mỗi phút, nên giữa lúc qua mốc và lúc đợt chuyển pha có một khoảng trễ. US-1.6 cho module `student` gọi `CampaignService.assertPhase`, trong khi để lọc đợt cho sinh viên thì `campaign` lại cần khóa và ngành của sinh viên. Calendar của shadcn cần `react-day-picker`, gói này chưa có trong ARCH › *Tech stack*.

**Decision** (người dùng chốt bốn mục đầu ngày 2026-10-12):
- Đối tượng lưu ở `campaigns.config.target` (`cohorts`, `majors`, mỗi danh sách có ít nhất một giá trị). API trả nó ở trường `target` cấp cao. Không thêm cột, nên story không sinh migration.
- Phạm vi đọc: CENTER và ADMIN thấy mọi đợt; HR thấy mọi đợt đã rời `DRAFT` (chưa có bảng nối doanh nghiệp với đợt); STUDENT thấy đợt đã rời `DRAFT` có `target` chứa cả khóa lẫn ngành của mình. Đợt ngoài phạm vi trả `404`. Chỉ CENTER được tạo, sửa và mở đợt.
- Khi đợt rời `DRAFT`: sửa tên, đối tượng hay tham số đều trả `409 CAMPAIGN_CONFIG_LOCKED`. Được lùi mọi mốc chưa tới, kể cả mốc kết thúc của pha đang chạy. Mốc chỉ được lùi về sau, phải giữ thứ tự tăng dần, bắt buộc kèm lý do và ghi audit. Mốc đã qua thì không sửa được.
- Một mốc `intake_end` cho cả JD và CV. `n_nv` = 3 (Q1) và `k` = 1,5 (Q3) là tham số mặc định; Q1 và Q3 vẫn để mở trong PRD.
- Chọn ngày giờ bằng Calendar của shadcn với `react-day-picker` và locale `vi` của date-fns.
- `CampaignService.assertPhase(campaignId, allowed)` từ chối (`409 CAMPAIGN_PHASE_MISMATCH`) khi trạng thái không nằm trong `allowed`, **hoặc** khi mốc kết thúc của pha hiện tại đã qua mà tác vụ định kỳ chưa chuyển. Hàm nhận thêm giao dịch của bên gọi, khi đó đọc đợt với `FOR SHARE` để đợt không đổi pha trước khi bên gọi commit.
- Module `campaign` không import `student`. Nó khai cổng `StudentAudienceLookup` (`studentId → { cohort, major }`), và `StudentModule` đăng ký `StudentService.findAudience` lúc khởi động. Chưa có ai đăng ký thì STUDENT không thấy đợt nào.
- Tác vụ định kỳ chạy mỗi phút, giữ `pg_try_advisory_lock` trên một kết nối riêng qua helper `withAdvisoryLock` (khóa đăng ký ở `ADVISORY_LOCK_KEYS`). Mỗi lần chuyển pha đi qua `transitionTo` với actor `SYSTEM` và `row_version` đã đọc. Đợt trễ nhiều mốc được chuyển lần lượt từng pha. Biến `SCHEDULER_ENABLED` (mặc định `true`) cho phép tắt cron; integration test tắt cron và gọi thẳng `runOnce()`.
- Sự kiện `campaign.opened` và `campaign.phase_changed` (`campaignId`, `from`, `to`) được phát qua `@nestjs/event-emitter` sau khi giao dịch commit, cho cả chuyển thủ công lẫn tự động. Giờ hiện tại lấy qua `Clock` inject được (`apps/api/src/common/clock/`); test dùng `FakeClock`.

**Rationale**: Vì đối tượng chỉ được đọc cùng tham số và bị khóa cùng tham số, để trong `config` thì không cần migration trong đợt mà US-1.5 sinh migration. Cho gia hạn cả mốc của pha đang chạy vì gia hạn nộp CV là nhu cầu hay gặp nhất, còn chỉ cho lùi về sau thì không ai bị thiệt so với lịch đã công bố. `assertPhase` tính cả mốc để nộp bài không lọt vào khoảng trễ của tác vụ định kỳ, và để story sau không lặp lại việc so giờ. Cổng đăng ký giữ phụ thuộc một chiều `student → campaign`; nếu import ngược thì NestJS cần `forwardRef` và dependency-cruiser báo vòng.

**Alternatives considered**:
- Thêm cột `target`, `cohorts`, `majors` cho `campaigns` — loại vì cần migration trong đợt mà US-1.5 đã giữ quyền sinh migration.
- Chỉ cho lùi mốc của pha chưa bắt đầu (đọc đúng chữ AC-4) — người dùng chọn cho lùi mọi mốc chưa tới.
- `assertPhase` chỉ so trạng thái — loại vì thao tác vẫn lọt trong tối đa một phút sau mốc.
- `campaign` import `student` hoặc dùng `forwardRef` — loại vì tạo vòng phụ thuộc khi US-1.6 thêm chiều ngược lại.
- Ô `datetime-local` của trình duyệt — loại vì không theo locale `vi` của date-fns như AC-9 yêu cầu.

**Impact**: ARCHITECTURE › *Tech stack* (`react-day-picker`), › *Các bảng chính* (`config.target`), › *Tác vụ định kỳ*, › *Các module* (sự kiện của `campaign`); `deploy/.env.example`, `DEPLOY.md`, `docs/SETUP.md` (`SCHEDULER_ENABLED`); story US-1.4 (*Story refresh*); US-1.5, US-1.6, US-3.2, US-3.3 dùng `assertPhase` và `campaign.phase_changed`; US-1.7, US-4.3 dùng `Clock`, `FakeClock`, `withAdvisoryLock`.

**Date**: 2026-10-12
**Version**: 0.3.0

### D28. Doanh nghiệp, lời mời HR, JD và lưu file (US-1.5)

**Context**: *Dev notes* của US-1.5 có tám điểm spec còn mở:

1. **Mốc M1.** Mốc M1 (cuối T4) ghi "HR đăng JD được duyệt". Nhưng vòng đời JD buộc HR xác nhận yêu cầu chuẩn hóa (US-2.3, T5) trước khi Trung tâm duyệt.
2. **Lúc JD rời `DRAFT`.** PRD không có trạng thái "chờ phân tích". Bản nháp US-2.3 AC-4 chuyển *Nháp → Chờ HR xác nhận* khi nhận kết quả phân tích.
3. **Từ chối JD.** Vòng đời JD không có cạnh để Trung tâm từ chối hay trả JD về.
4. **Cột FR-4.** `job_descriptions` không có cột cho địa điểm, hình thức, thời gian thực tập, phụ cấp.
5. **Duyệt doanh nghiệp.** `companies` không có cột trạng thái duyệt.
6. **Doanh nghiệp tham gia đợt.** Không có bảng nối doanh nghiệp với đợt.
7. **Token mời.** Chưa có cách lưu và kiểm tra token mời HR.
8. **File id.** ARCH không có bảng `files`, nên `{id}` của `GET /api/files/{id}/url` chưa có nghĩa.

Ngoài ra, compose chỉ có một biến `MINIO_BUCKET`, trong khi ARCH ghi hai bucket `jd-files` và `cv-files`. Không có KMS thì MinIO không mã hóa phía server được. Ký URL bằng endpoint nội bộ `minio:9000` thì trình duyệt không mở được URL. Gói `file-type` từ bản 17 chỉ có ESM.

**Decision** (người dùng chốt bảy mục đầu ngày 2026-10-13):

- **M1:** đạt bằng dữ liệu seed, không thêm cạnh tắt. `dev-seed` có một JD ở `PENDING_APPROVAL` kèm `requirements` mẫu.
- **Nộp JD:** HR nộp thì JD chuyển ngay `DRAFT → PENDING_HR_CONFIRMATION` qua `transitionTo`. JD chưa có `requirements` thì giao diện hiện nhãn "Chờ phân tích". US-2.3 chỉ lưu `requirements`, không chuyển trạng thái khi nhận kết quả phân tích.
- **Từ chối JD:** Trung tâm chỉ duyệt (`PENDING_APPROVAL → APPROVED`), không thêm cạnh trả về.
- **Cột FR-4:** `job_descriptions` thêm `location`, `work_mode` (CHECK `ONSITE`/`HYBRID`/`REMOTE`), `internship_period`, `allowance` và `file_name`.
  - Các cột nullable ở DB.
  - API bắt buộc các trường của FR-4, trừ phụ cấp.
- **Doanh nghiệp:**
  - Doanh nghiệp do Trung tâm tạo coi như đã duyệt. Không có luồng tự đăng ký.
  - Doanh nghiệp tham gia một đợt khi có JD trong đợt đó.
- **Token mời:**
  - JWT HS256 ký bằng khóa của access token, `aud = hr-invite`, hạn 7 ngày. Không có bảng mới.
  - Token chỉ dùng được một lần. Câu lệnh đặt mật khẩu có điều kiện `password_hash IS NULL`.
  - Token mời không có `role`, nên guard của access token từ chối nó.
  - Mời lại email của một HR chưa kích hoạt trong cùng công ty thì cấp token mới. Các trường hợp email đã có khác trả `409 EMAIL_TAKEN`.
  - Đường dẫn mời là `/accept-invitation#<token>`. Phần sau `#` không gửi lên server nên không vào log.
  - Nhận lời mời trả session luôn.
- **File:**
  - `{id}` có dạng `<owner>:<id>` (`jd:12`, `cv:457`).
  - `FileAccessRegistry` ở `common/storage` giữ resolver cho từng loại chủ sở hữu, do module sở hữu dữ liệu đăng ký (`company` cho `jd`, US-1.6 cho `cv`). Resolver áp quyền cấp bản ghi và trả `404` khi ngoài phạm vi.
  - File JD gửi qua `PUT /api/jds/{id}/file` (multipart, kèm `rowVersion`), tách khỏi `POST /api/jds` (JSON).
- **MinIO:**
  - Bucket cố định `jd-files`, `cv-files`, bỏ `MINIO_BUCKET`.
  - API tạo bucket khi khởi động, đặt mã hóa mặc định SSE-S3, và gửi `ServerSideEncryption: AES256` với mọi object.
  - Service `minio` cần `MINIO_KMS_SECRET_KEY`.
  - URL ký sẵn ký với `MINIO_PUBLIC_ENDPOINT` (mặc định bằng `MINIO_ENDPOINT`), hạn 5 phút. Mốc ký lấy từ `Clock`.
- **Thư viện:** `@aws-sdk/client-s3` và `@aws-sdk/s3-request-presigner` 3.1142.0; `file-type` 16.5.4 (bản CommonJS cuối); multer dùng qua `FileInterceptor` của `@nestjs/platform-express`. MIME kiểm bằng magic bytes, không tin phần mở rộng. Giới hạn 5 MB đặt ở multer, nên file lớn bị chặn trước khi đọc hết vào bộ nhớ hay ghi MinIO.
- **Pha của đợt:** mọi thao tác ghi JD của HR (tạo, sửa, tải file, nộp) gọi `assertPhase(…, ['INTAKE'])` trong giao dịch. Thao tác duyệt không kiểm pha.
- **Guard duyệt (BR-02):** `requirements` phải có. Chỉ qua bước HR xác nhận thì JD mới tới được `PENDING_APPROVAL`, nên đây là lớp phòng thủ thêm.
- **Sự kiện:** `hr.invited`, `jd.submitted`, `jd.approved` phát qua `@nestjs/event-emitter` sau khi commit.

**Rationale**:

- Không thêm cạnh tắt và không thêm trạng thái "chờ phân tích", nên vòng đời JD giữ đúng PRD.
- Chuyển trạng thái ngay khi nộp thì việc nộp có audit, và HR không sửa được JD đang chờ phân tích.
- Token không lưu bảng vẫn chỉ dùng được một lần, vì trạng thái "đã dùng" chính là cột mật khẩu.
- Endpoint file riêng giữ `POST /api/jds` là JSON thuần, kiểm bằng schema dùng chung như mọi endpoint khác. US-1.6 dùng lại cùng interceptor.
- Registry giữ `common` không phụ thuộc module nghiệp vụ (Nguyên tắc 13).
- Từ bản 17, `file-type` là ESM, mà Jest của API không nạp được ESM (LESSONS §9).

**Alternatives considered**:
- **Cạnh tạm `PENDING_HR_CONFIRMATION → PENDING_APPROVAL` cho M1:** loại vì là code tạm, US-2.3 phải gỡ.
- **Giữ `DRAFT` khi nộp, thêm cột `submitted_at`:** loại vì phải khóa sửa bằng cột riêng, ngoài bảng chuyển trạng thái.
- **Bảng `invitations` lưu hash token:** loại vì không cần với một luồng mời đơn giản.
- **Một `POST /api/jds` nhận cả JSON lẫn multipart:** loại vì hai dạng body khó kiểm bằng một schema.
- **Tự viết kiểm tra magic bytes:** loại vì nhận DOCX phải đọc mục trong file zip, `file-type` đã làm việc này.
- **Gọi `import()` động cho `file-type` 22:** loại vì Jest cần `--experimental-vm-modules`.

**Impact**:
- ARCHITECTURE: *Các bảng chính* (cột mới của `job_descriptions`), *Lưu trữ file* (KMS, endpoint công khai), *API architecture*, *Các module* (`company`, `iam`, `FileAccessRegistry`), *Thư viện chính*.
- `deploy/.env.example`, `deploy/docker-compose.yml`, `DEPLOY.md`, `docs/SETUP.md`: biến `MINIO_*`.
- Story US-1.5: *Story refresh*.
- US-1.6: dùng `StorageService`, `upload-validation.ts`, `FileAccessRegistry` (`cv`).
- US-1.7: nghe `hr.invited`, ghép base URL cho email.
- US-2.3: AC-4 không chuyển trạng thái.
- US-4.1: nghe `jd.approved`.

**Date**: 2026-10-13
**Version**: 0.4.0

### D29. Thu hồi link mời cũ, tải file qua nginx, bucket lúc khởi động (revision of D28)

**Context**: Review US-1.5 (`/code-review`) tìm ra ba chỗ D28 chưa đủ:

1. Token mời không lưu gì. Mời lại một HR chưa kích hoạt thì cấp token mới, nhưng các token cũ vẫn dùng được tới khi có người đặt mật khẩu hoặc hết 7 ngày. Ai nhận nhầm link đầu tiên vẫn chiếm được tài khoản.
2. Compose ký URL tải file với `http://localhost:9000`, còn cổng MinIO chỉ mở trên `127.0.0.1` của máy chủ. Trình duyệt ở máy khác không mở được file.
3. D28 ghi "API tạo bucket khi khởi động", nhưng code chỉ tạo ở lần tải file đầu tiên. Một MinIO thiếu KMS chỉ lộ ra khi HR tải file.

**Decision**:

- **Nonce lời mời.**
  - `users.invitation_nonce` (text, nullable). Mỗi lần mời hoặc mời lại sinh một nonce ngẫu nhiên 24 byte, lưu vào cột này và đưa vào token (claim `nonce`).
  - Nhận lời mời chỉ thành công khi nonce của token bằng nonce trong DB. Cùng câu lệnh đó đặt mật khẩu và xóa nonce.
  - Mời lại nên link cũ hết hiệu lực ngay. Mời lại cũng cập nhật họ tên theo lần mời mới, ghi audit có before/after.
  - Vẫn không có bảng mới.
- **Tải file qua nginx.**
  - nginx chuyển `/jd-files/` và `/cv-files/` tới `minio:9000`, giữ nguyên header `Host` vì chữ ký URL gồm cả host.
  - `MINIO_PUBLIC_ENDPOINT` mặc định là địa chỉ web (`http://localhost:<NGINX_PORT>`). Máy chủ thật đặt bằng địa chỉ công khai của site.
  - Cổng MinIO không cần mở ra ngoài. Request không có chữ ký hợp lệ vẫn bị MinIO trả `403`.
  - Dùng S3 bên ngoài thì `MINIO_PUBLIC_ENDPOINT` là địa chỉ của dịch vụ đó.
- **Bucket lúc khởi động.**
  - `onApplicationBootstrap` tạo bucket và đặt mã hóa mặc định, nhưng không chặn app. Lỗi được ghi log ngay lúc khởi động.
  - Lần tải file sau thử lại.
  - Export OpenAPI (dựng app mà không khởi động) vẫn không cần MinIO.
- **Đợt HR không thấy.** HR tạo JD trong đợt còn `DRAFT` nhận `404 ENTITY_NOT_FOUND` như đợt không tồn tại, theo phạm vi đọc của D27. Không trả `409` kèm trạng thái đợt. AC-4 (`409 CAMPAIGN_PHASE_MISMATCH`) vẫn áp cho đợt HR thấy được nhưng không ở `INTAKE`, hoặc đã qua `intake_end`.
- **PATCH người liên hệ.** Gộp từng trường: trường không gửi giữ nguyên, `null` hoặc `''` thì xóa.

**Rationale**:

- Nonce là trạng thái tối thiểu để thu hồi link mà không cần bảng `invitations`. Nonce trong DB không giả được token, vì token còn cần khóa ký.
- Tải file cùng origin với web thì chỉ cần mở một cổng ra ngoài, và URL ký đúng host người dùng thấy.
- Kiểm bucket lúc khởi động mà không chặn app: lỗi cấu hình lộ ra ngay khi deploy, nhưng API vẫn chạy được các phần không dùng file.

**Alternatives considered**:
- **Bảng `invitations` lưu hash token:** loại vì một cột đã đủ.
- **Ký URL bằng host lấy từ request:** loại vì tin header `Host` của client để ký là không an toàn, và API không biết địa chỉ công khai sau proxy.
- **Mở cổng MinIO ra ngoài:** loại vì phải mở thêm một cổng và một chứng chỉ TLS.
- **Health check của API phụ thuộc MinIO:** loại vì chạy `--scale minio=0` với S3 ngoài, hay chạy API ngoài Docker không có MinIO, sẽ làm API "unhealthy".

**Impact**:
- Migration `0002_company_jd_invitations` (cột `invitation_nonce`).
- `deploy/nginx.conf`, `deploy/docker-compose.yml`, `deploy/.env.example`, `DEPLOY.md`, `docs/SETUP.md` (`MINIO_PUBLIC_ENDPOINT`).
- ARCHITECTURE: *Các bảng chính*, *Lưu trữ file*, *Docker Compose*.
- US-1.6 (CV dùng cùng proxy `/cv-files/`).
- US-1.7: email mời dùng link mới nhất; link cũ hết hiệu lực khi mời lại.

**Date**: 2026-10-13
**Version**: 0.4.0

### D30. Đồng ý xử lý dữ liệu, phiên bản CV và nộp CV (US-1.6)

**Context**: *Dev notes* của US-1.6 có các điểm spec còn mở:

1. **Nơi lưu đồng ý.** ARCH không có bảng hay cột nào cho việc này.
2. **Mô hình phiên bản CV.** Partial unique index `(student_id, campaign_id) WHERE active` gợi ý mỗi phiên bản là một dòng. Nhưng `match_results` và payload `ai.cv.parse` dùng cặp `cv_id` + `cv_version`, gợi ý `cv_id` cố định qua các phiên bản.
3. **Nội dung điều khoản (Q8).** Màn đồng ý phải ghi tên nhà cung cấp LLM, thời gian nhà cung cấp lưu dữ liệu, dữ liệu có bị dùng để huấn luyện không. Việc đọc điều khoản của nhà cung cấp (Track B) chưa có kết quả trong repo.
4. **Thời hạn lưu dữ liệu.** NFR-2 ghi "do Trung tâm cấu hình", nhưng bảng tham số GĐ0 không có tham số này.

Ngoài ra: ARCH không liệt kê cột `active` và không có cột tên file của CV, trong khi `FileAccessRegistry` cần tên file để đặt `Content-Disposition`. Story đặt điều khoản ở `packages/shared/consent/terms-v1.md`, nhưng `tsc` của `packages/shared` không chép file `.md` sang `dist`, mà image API chạy từ `dist`.

**Decision** (người dùng chốt bốn mục đầu ngày 2026-10-14):

- **Phiên bản CV:** mỗi lần nộp tạo một dòng `cvs` mới.
  - Dòng mới có id mới, `version = n + 1`, `active = true`. Dòng cũ chuyển `active = false` trong cùng giao dịch, có audit.
  - `cv_id` mà US-2.4, US-3.2 dùng trỏ đúng một phiên bản. `cv_version` để hiển thị và để đối chiếu kết quả phân tích.
  - File của các phiên bản cũ vẫn giữ trên MinIO.
- **Đồng ý:** bảng `core.consents(id, student_id, campaign_id, terms_version, terms_sha256, accepted_at)`, unique `(student_id, campaign_id, terms_version)`.
  - `terms_sha256` là SHA-256 của nội dung điều khoản sinh viên đã thấy, tính từ JSON chuẩn hóa (khóa sắp xếp).
  - Đồng ý tính theo đợt: mỗi đợt mới cần đồng ý lại.
- **Điều khoản v1:** viết theo chính sách dữ liệu API hiện hành của Anthropic (AD-10), đọc ngày 2026-10-14. Nguồn ghi ở *Implementation notes* của US-1.6. Người dùng duyệt nội dung trước khi commit.
- **Thời hạn lưu:** 12 tháng sau khi đóng đợt, ghi cố định trong điều khoản v1. Đổi con số này thì ra điều khoản v2.
- **Điều khoản là module TS** ở `packages/shared/consent/` (`TERMS_V1`, `CURRENT_TERMS`), không phải file `.md`.
  - Web vẽ điều khoản bằng JSX, không thêm thư viện markdown.
  - Unit test ghim hash của v1, nên không ai sửa v1 tại chỗ được. Sửa nội dung thì tạo `TERMS_V2`, và sinh viên phải đồng ý lại.
- **Cột và index của `cvs`:**
  - `active boolean not null default true`.
  - `file_name text not null`: tên file gốc để hiển thị, như `job_descriptions.file_name`.
  - Partial unique index `cvs_student_campaign_active_key (student_id, campaign_id) WHERE active` (BR-01).
  - Unique `cvs_student_campaign_version_key (student_id, campaign_id, version)`.
- **Ghi nhận đồng ý** (`POST /api/me/consents`):
  - Chỉ ghi được khi đợt ở `INTAKE`.
  - Client gửi `termsVersion` đã xem. Phiên bản khác bản hiện hành thì trả `409 TERMS_OUTDATED`.
  - Đồng ý lại cùng phiên bản là idempotent: trả bản ghi cũ, không ghi audit lần hai.
- **Nộp CV** (`POST /api/cvs`, multipart, `campaignId` + `file`), kiểm theo thứ tự:
  1. Vai trò `STUDENT` (403).
  2. File quá 5 MB (413, multer).
  3. Đợt sinh viên không thấy, kể cả đợt `DRAFT` (404), như D29 đã áp cho HR.
  4. Đợt không ở `INTAKE` hoặc đã qua `intake_end` (`409 CAMPAIGN_PHASE_MISMATCH`).
  5. Chưa đồng ý phiên bản điều khoản hiện hành (`403 CONSENT_REQUIRED`).
  6. Nội dung không phải PDF/DOCX (415).

  Sau đó API ghi file lên MinIO rồi mới mở giao dịch. Giao dịch lỗi thì xóa object vừa ghi. Hai lần nộp đồng thời: lần thua nhận `409 CV_SUBMISSION_CONFLICT`. Thành công trả `202 Accepted`.
- **Sự kiện:** `cv.submitted` phát qua `@nestjs/event-emitter` sau khi commit, payload camelCase như mọi sự kiện hiện có: `{ cvId, cvVersion, campaignId, studentId }`.
- **Xem CV:**
  - `GET /api/cvs/me` trả mọi phiên bản của sinh viên.
  - Module `student` đăng ký resolver `cv` vào `FileAccessRegistry`; `GET /api/files/{id}/url` nhận thêm vai trò `STUDENT`.
  - Sinh viên chỉ lấy được file của mình, CENTER và ADMIN lấy được mọi file. HR nhận `404` cho tới US-5.3.
- **Mã lỗi mới:** `CONSENT_REQUIRED` (403), `TERMS_OUTDATED` (409), `CV_SUBMISSION_CONFLICT` (409).
- **Web:** tiến độ tải dùng `XMLHttpRequest`, vì `fetch` không báo tiến độ upload. Thêm primitive shadcn `progress`, không thêm gói mới.

**Rationale**:

- Một dòng cho mỗi phiên bản khớp partial unique index của ARCH. Kết quả phân tích, chấm điểm của phiên bản cũ vẫn gắn với đúng dòng của nó, nên không cần bảng `cv_versions`.
- Hash của điều khoản chứng minh được văn bản nào sinh viên đã đồng ý, kể cả khi mã nguồn đổi về sau.
- Đồng ý theo đợt đúng chữ AC-1, AC-2. Khi đổi nhà cung cấp LLM giữa hai đợt, sinh viên phải đồng ý lại.
- Kiểm hết các điều kiện trước khi ghi MinIO, nên request bị từ chối không để lại file.
- Lần nộp đầu tiên không có dòng nào để khóa. Chỉ partial unique index mới chặn được hai lần nộp đồng thời (Nguyên tắc 11).

**Alternatives considered**:
- **`cv_id` cố định và bảng `cv_versions`:** loại vì phải sửa ARCH và index BR-01, migration lớn hơn.
- **Đồng ý một lần cho mọi đợt:** loại vì lệch AC-1, AC-2.
- **Đồng ý không lưu hash:** loại vì không chứng minh được văn bản sinh viên đã thấy.
- **Điều khoản dạng `.md`:** loại vì phải thêm bước chép file vào build của `packages/shared` và thêm thư viện markdown cho web.
- **Thời hạn lưu là tham số của đợt:** loại ở story này vì phải sửa schema tham số đợt và màn cấu hình đợt. Xem lại khi có story xóa dữ liệu theo thời hạn.
- **Tiến độ tải bằng `fetch` streaming:** loại vì trình duyệt chưa hỗ trợ đồng đều.

**Impact**:
- Migration `0003` (cột `cvs.active`, `cvs.file_name`, hai index, bảng `consents`).
- ARCHITECTURE: *Các bảng chính*, *API architecture*, *Các module* (`student`, sự kiện `cv.submitted`).
- Story US-1.6: *Story refresh*.
- US-1.7: nhắc hạn dựa trên CV `active` qua service của `student`; story merge sau thì rebase rồi mới sinh migration.
- US-2.4: nghe `cv.submitted`; `cv_id` trỏ một phiên bản.
- US-2.6: "Sửa lại" tạo dòng mới dùng lại `file_key` cũ.
- US-5.3: thêm quyền HR vào resolver `cv`.

**Date**: 2026-10-14
**Version**: 0.5.0

---

### D31. Thông báo, SSE, email outbox và nhắc hạn (US-1.7)

**Context**: *Dev notes* của US-1.7 có năm điểm spec còn mở:

1. **Xác thực SSE.** `EventSource` của trình duyệt không gửi được header `Authorization`, còn access token (D25) chỉ nằm trong bộ nhớ của client.
2. **Cột outbox và chống trùng.** Bảng `notifications` ở ARCH chỉ có `id, user_id, type, payload, read_at`.
3. **Số lần thử email.** Spec chỉ ghi "gửi lỗi thì thử lại".
4. **Thời điểm nhắc.** Spec không ghi nhắc trước hạn bao lâu.
5. **Kênh của từng sự kiện.** PRD › *Thông báo* chỉ nêu người nhận.

Ngoài ra còn phải giải quyết:

- `notify` ghi trong giao dịch của caller (AC-1), nên module không biết lúc nào giao dịch commit để đẩy SSE.
- Link mời HR cần địa chỉ web tuyệt đối.
- `tsc` không chép file `.hbs` sang `dist`.

**Decision** (người dùng chốt năm mục đầu ngày 2026-10-19):

- **Xác thực SSE:** client mở `GET /api/events/stream` bằng `fetch` và `ReadableStream`, gửi `Authorization: Bearer` như mọi request, rồi tự tách khung SSE. Không thêm thư viện.
  - `AccessGuard` dùng nguyên: chưa xác thực thì nhận `401` trước khi có sự kiện nào.
  - Không có endpoint vé hay khóa Redis `sse:ticket:*`.
  - Stream tự đóng sau một vòng đời access token (15 phút). Client kết nối lại bằng token mới, nên phiên đã bị thu hồi không nghe tiếp được quá 15 phút.
- **Sự kiện SSE:**
  - `ready`: đã đăng ký kênh xong. Client tải lại danh sách mỗi khi kết nối lại.
  - `ping`: mỗi 25 giây, để proxy không cắt kết nối.
  - `notification`: dữ liệu là một mục của danh sách.
  - Tên sự kiện khai trong `SERVER_EVENTS` (`packages/shared/schemas/notification.ts`). EPIC-2 và US-3.4 thêm tên mới ở đó.
- **Redis pub/sub:** kênh `notify:user:{userId}`.
  - Mỗi instance mở một kết nối subscriber riêng (`duplicate()`). Kênh của một user chỉ được đăng ký khi user đó có ít nhất một stream đang mở.
  - `RealtimePublisher.publishToUser` được export cho story sau.
- **Bảng `core.notifications`:** mỗi người nhận một dòng. Dòng này vừa là thông báo trong app, vừa là mục outbox khi có kênh email.
  - Cột: `id`, `user_id`, `type`, `payload`, `channels text[]`, `read_at`, `dedupe_key`, `email_status`, `email_attempts`, `email_next_attempt_at`, `email_sent_at`, `email_last_error`, `created_at`.
  - CHECK: `type` thuộc danh sách; `channels` khác rỗng và nằm trong `IN_APP`, `EMAIL`; có `email_status` khi và chỉ khi có kênh `EMAIL`.
  - Unique `(user_id, dedupe_key)`; index `(user_id, read_at)` theo ARCH; partial index `(email_next_attempt_at) WHERE email_status = 'PENDING'`.
  - Cột `email_next_attempt_at` không có trong đề xuất của story. Nó cần cho việc lùi lần thử.
- **`type`** viết UPPER_SNAKE: `CAMPAIGN_OPENED`, `HR_INVITED`, `DEADLINE_REMINDER`. Schema của `type` và `payload` dạng union theo `type` nằm ở `packages/shared/schemas/notification.ts`.
- **`email_status`** ∈ `PENDING`, `SENT`, `FAILED`, `CANCELLED`. Đây là trạng thái gửi kỹ thuật, không phải trạng thái nghiệp vụ, nên không đi qua `transitionTo` (Nguyên tắc 10) và bảng không có `row_version`.
- **Gửi email:** tối đa 3 lần, lần thử lại cách 1 phút rồi 5 phút. Lần thứ ba lỗi thì `FAILED` và ghi log error.
  - Worker chạy mỗi 10 giây. Mỗi email xử lý trong một giao dịch riêng, khóa dòng bằng `FOR UPDATE SKIP LOCKED`, nên hai instance không lấy trùng một email. Lỗi SMTP chỉ chạm dòng đó.
  - Gửi ít nhất một lần: process chết sau khi SMTP nhận mà trước khi commit thì email được gửi lại.
  - Địa chỉ email lấy lúc gửi qua `UserDirectory` của `iam`. Tài khoản bị khóa hoặc không còn thì `CANCELLED`.
- **Kênh của từng sự kiện:** mọi thông báo có trong app; mở đợt, nhắc hạn và lời mời HR có thêm email.
  - `HR_INVITED` chỉ có email: HR chưa đăng nhập được, và link chứa token mời.
  - Danh sách chỉ trả dòng có `IN_APP`, nên token không bao giờ ra API.
- **Mời lại HR:** chỉ link mới nhất được gửi.
  - Trong một giao dịch có khóa `pg_advisory_xact_lock(1702, userId)`: email `HR_INVITED` còn `PENDING` của user chuyển `CANCELLED`, rồi chèn email mới.
  - Sự kiện có `expiresAt` cũ hơn dòng mới nhất đã xử lý thì bị bỏ, vì listener của hai lần mời liền nhau có thể chạy xong theo thứ tự bất kỳ.
- **`notify(input, { tx? })`:**
  - Có `tx`: ghi trong giao dịch của caller và trả `PendingNotifications`. Caller gọi `push(pending)` sau commit, cùng mẫu với `emitSafely`.
  - Không có `tx`: tự mở giao dịch và đẩy SSE sau commit.
  - Caller quên `push` thì thông báo vẫn nằm trong DB, và client thấy khi tải lại danh sách.
  - `type`/`payload` sai schema thì ném lỗi trước khi ghi. Lỗi này là lỗi của caller, nên thành `500`.
- **Nhắc hạn:** tham số đợt `campaigns.config.reminder_hours_before`, số nguyên 1–168, mặc định 24.
  - Khóa sau khi mở đợt như mọi tham số khác. Đợt cũ chưa có khóa này thì nhận mặc định khi parse.
  - Khung nhắc là `[hạn − H, hạn)`.
  - Tác vụ chạy mỗi 5 phút, trong `withAdvisoryLock(1701)`, đọc giờ qua `Clock`.
  - Nguồn nhắc đăng ký vào `DeadlineReminderRegistry` trong `onModuleInit`. Nguồn đầu tiên là `cv-intake`: sinh viên thuộc đối tượng của đợt `INTAKE` mà chưa có CV `active`. US-3.3, US-4.3, US-5.3 đăng ký nguồn từ module của mình.
- **`dedupe_key`:**
  - `campaign_opened:{campaignId}`.
  - `deadline:{campaignId}:{deadlineKey}:{hạn ISO}`. Gia hạn mốc (D27) là một hạn mới nên được nhắc thêm một lần.
- **Người nhận của "Mở đợt":** `StudentService.listIdsInTarget` lọc bằng `isInTarget`, cùng hàm mà `canSeeCampaign` dùng, rồi `UserDirectory.userIdsForStudents` lấy tài khoản đang hoạt động. So khớp chạy trong code, không dùng `lower()` của SQL, vì kết quả `lower()` phụ thuộc collation của DB.
- **Template:** Handlebars viết trong `templates/templates.ts`, không dùng file `.hbs`.
  - Chủ đề và bản text không escape. Bản HTML escape mọi giá trị người dùng nhập. Ký tự xuống dòng trong chủ đề bị thay bằng khoảng trắng.
  - Giờ trong email theo `Asia/Ho_Chi_Minh`, định dạng `dd/MM/yyyy HH:mm`.
- **Biến môi trường mới:**
  - `WEB_ORIGIN`: bắt buộc, không có `/` ở cuối. Compose mặc định `http://localhost:<NGINX_PORT>`.
  - `SMTP_HOST` (mặc định `localhost`; compose đặt `mailpit`), `SMTP_PORT` (1025).
  - `SMTP_USER`, `SMTP_PASSWORD`: tùy chọn, chuỗi rỗng coi như không đặt.
  - `MAIL_FROM`.
- **API:**
  - `GET /api/notifications`: phân trang theo con trỏ `?before=<id>&limit=` (mặc định 20, tối đa 50), không dùng offset, vì thông báo mới chèn lên đầu làm lệch offset. Trả `{ items, unreadCount, nextBefore }`.
  - `POST /api/notifications/{id}/read`: `204`. `read_at` đã có thì giữ nguyên. Thông báo của người khác hoặc chỉ-email thì `404`.
  - `POST /api/notifications/read-all`: trả `{ updated }`.
  - Mọi vai trò đều gọi được.
- **Thư viện:** `nodemailer` 10.0.15 và `handlebars` 4.7.10, đều có trong ARCH › *Thư viện chính*.
  - `nodemailer` 10 khai `"type": "module"`, nhưng có bản CommonJS ở `dist/cjs` (với `package.json` riêng `"type": "commonjs"`) và điều kiện `require`, nên Jest nạp được (LESSONS §9).
  - Gói có sẵn kiểu, không cần `@types/nodemailer`.
- **Web:** `EventStreamProvider` mở một kết nối SSE cho mỗi tab, gắn trong hai layout cổng.
  - Hook `useServerEvent(name, handler)` để EPIC-2 và US-3.4 dùng lại.
  - Chuông dùng `Popover` trên desktop và `Sheet side="bottom"` dưới `md`.

**Rationale**:

- `fetch` có header thì dùng lại được guard, không cần thêm endpoint, khóa Redis hay token trong URL (vốn lọt vào log nginx).
  - `EventSource` dùng lại vé cũ khi kết nối lại thì bị `401` và đóng hẳn. Vì vậy cách dùng vé vẫn phải tự viết phần kết nối lại, không gọn hơn.
- Một dòng cho mỗi người nhận làm cho đọc, đánh dấu, outbox và chống trùng đều là câu SQL đơn giản. Unique `(user_id, dedupe_key)` chặn trùng ngay ở DB (Nguyên tắc 11), kể cả khi advisory lock bị bỏ qua.
- `SKIP LOCKED` cho nhiều instance cùng gửi mà không cần khóa riêng cho worker.
- Lấy địa chỉ email lúc gửi thì luôn dùng địa chỉ mới nhất, và không phải sao chép email vào bảng của module khác.
- So khớp đối tượng của đợt bằng cùng một hàm thì người được báo mở đợt chính là người thấy được đợt.

**Alternatives considered**:
- **Vé SSE dùng một lần ở Redis** (đề xuất của story): loại vì thêm endpoint, khóa Redis, token trong URL, mà không bớt được logic kết nối lại.
- **`LISTEN/NOTIFY` của PostgreSQL thay Redis để đẩy sau commit:** loại vì lệch AD-13. Tiến độ job AI và mức cạnh tranh không gắn với giao dịch nào.
- **Đẩy SSE bằng một tác vụ quét bảng:** loại vì trễ vài giây và tốn truy vấn.
- **Thử email 5 lần:** loại theo lựa chọn của người dùng, giữ như NFR-10.
- **Thời gian nhắc là hằng của cả hệ thống:** loại theo lựa chọn của người dùng. Trung tâm cần chỉnh theo từng đợt.
- **File `.hbs` và bước chép file khi build:** loại vì phải sửa build, `dev.mjs` và Dockerfile.
- **Phân trang theo offset** như `GET /api/admin/users`: loại vì danh sách đổi liên tục.

**Impact**:
- Migration `0004` (bảng `notifications`).
- Module mới `notification`.
- Export mới:
  - `CampaignService.listSettingsInPhase`, `isInTarget`, `name` trong `CampaignSettings`;
  - `StudentService.listIdsInTarget`, `CvService.studentIdsWithActiveCv`;
  - `UserDirectory` của `iam`.
- Khóa advisory `1701` (nhắc hạn) và `1702` (khóa giao dịch theo user cho email mời HR).
- ARCHITECTURE: *Các module*, *Các bảng chính*, *Redis*, *API architecture*, *Tác vụ định kỳ*, *Thư viện chính*.
- PRD: bảng tham số GĐ0 (`reminder_hours_before`), bảng *Thông báo* (cột kênh).
- `docs/SETUP.md`, `DEPLOY.md`, `deploy/.env.example`, `deploy/docker-compose.yml`. Tài liệu chạy API ngoài Docker bổ sung các biến `MINIO_*` còn thiếu từ 0.4.0.
- DESIGN.md §6: `popover` dùng thêm cho chuông thông báo.
- Story sau:
  - US-3.3, US-4.3, US-5.3 đăng ký nguồn nhắc hạn.
  - EPIC-2 và US-3.4 đẩy sự kiện bằng `RealtimePublisher`, nghe bằng `useServerEvent`.
  - US-5.2 gọi `notify` khi công bố đề cử.

**Date**: 2026-10-19
**Version**: 0.6.0

---

### D32. Link mời HR ký lúc gửi, stream đóng theo hạn token, email quá hạn bị hủy (revision of D31)

**Context**: Code review của US-1.7 (`/code-review`, 2026-10-19) chỉ ra các vấn đề sau trong thiết kế ở D31:

1. Payload `HR_INVITED` lưu nguyên `invitationPath`. Như vậy token kích hoạt còn hiệu lực nằm dạng thường trong `core.notifications` và không bao giờ bị xóa. Ai đọc được bảng này (bản sao lưu, replica, câu truy vấn hỗ trợ) đều chiếm được tài khoản HR chưa kích hoạt. `iam` cố ý chỉ lưu nonce; dòng này phá điều đó.
2. Bỏ sự kiện mời cũ bằng cách so `expiresAt` là không đáng tin. `expiresAt` chỉ chính xác tới giây và được ký sau khi giao dịch đổi nonce commit, nên hai lần mời trong cùng một giây có thể gửi đi link đã bị thu hồi.
3. Ép `userId::int` trong `pg_advisory_xact_lock` sẽ tràn khi id vượt 2^31 − 1.
4. Stream SSE sống cố định 15 phút tính từ lúc mở kết nối. Token còn 31 giây vẫn giữ stream thêm 15 phút, trái với cam kết của D31.
5. Email nhắc hạn (hoặc báo mở đợt) đang chờ thử lại vẫn được gửi sau khi hạn đã qua.
6. Client gặp 401 mà refresh vẫn thành công thì kết nối lại liên tục, không nghỉ.
7. SMTP không có timeout riêng (mặc định của nodemailer là 10 phút), trong khi worker giữ khóa dòng và một kết nối DB suốt lúc gửi.

**Decision**:

- **Email mời HR không lưu link.** Payload `HR_INVITED` chỉ còn `{ companyId }`.
  - Lúc gửi, worker gọi `InvitationService.currentInvitationLink(userId)` của `iam`. Hàm này ký một token mới từ nonce hiện tại của tài khoản, hạn 7 ngày tính từ lúc gửi.
  - Tài khoản không còn lời mời đang chờ (đã kích hoạt, bị khóa, không có nonce) thì hàm trả `null`, và email chuyển `CANCELLED`.
  - Email luôn mang lời mời mới nhất, nên không cần so `expiresAt` nữa.
  - Listener vẫn khóa theo user và hủy email cũ còn `PENDING`, để HR chỉ nhận một email cho mỗi lần mời.
- **Khóa theo user:** `pg_advisory_xact_lock(1702, hashtext(userId::text))`. Trùng hash chỉ làm hai user phải chờ nhau.
- **Vòng đời stream:** đóng khi access token đã mở stream hết hạn. `AccessTokenService.expiresAt` đọc `exp` của token mà guard đã kiểm. Giới hạn trên vẫn là 15 phút.
- **Email quá hạn:** trước khi gửi, worker kiểm `emailStillRelevant`. `DEADLINE_REMINDER` đã qua `deadline`, hoặc `CAMPAIGN_OPENED` đã qua `intakeEnd`, thì chuyển `CANCELLED` ("out of date").
- **Client SSE:** từ lần 401 thứ hai liên tiếp (dù refresh thành công) thì lùi 1, 2, 4… tối đa 30 giây. Nhận được `ready` thì đặt lại về đầu.
- **SMTP:** dùng pool một kết nối; timeout kết nối và greeting 10 giây, socket 30 giây. Mỗi lượt worker xử lý tối đa 500 email; các lượt không chạy chồng nhau.
- **Helper `errorMessage`** (`common/errors`) thay cho các bản chép trong module `notification`.

**Rationale**:

- Không lưu token thì không có gì để lộ ra. Ký lúc gửi thì luôn khớp nonce mới nhất, nên một cơ chế giải quyết được cả lỗ hổng lẫn thứ tự lời mời.
- Hạn của token được gia hạn thêm bằng độ trễ của email: vài giây, tối đa vài phút khi phải thử lại. Thời hạn 7 ngày vẫn giữ nguyên ý nghĩa.

**Alternatives considered**:
- **Xóa link khỏi payload sau khi gửi:** loại vì token vẫn nằm trong DB suốt lúc chờ và lúc thử lại.
- **Mang nonce hoặc số thứ tự trong sự kiện để so:** loại vì vẫn phải lưu link, nên không giải quyết được vấn đề 1.
- **Lọc sơ đối tượng của đợt bằng SQL** (review gợi ý, do `listIdsInTarget` đọc cả bảng `students` mỗi 5 phút trong khung nhắc): hoãn. `lower()` phụ thuộc collation, nên có thể bỏ sót người nhận. Với quy mô hiện tại (vài nghìn sinh viên) chi phí không đáng kể. Xem lại khi số sinh viên lớn.

**Impact**:
- `packages/shared/schemas/notification.ts` (`HrInvitedPayloadSchema`).
- `InvitationService.currentInvitationLink` (export của `iam`); `AccessTokenService.expiresAt`.
- `EmailOutboxWorker`, `EmailRenderer`, `HrInvitedListener`, `EventStreamService`, `SmtpMailTransport`, `domain/email-relevance.ts`.
- ARCHITECTURE: *Cập nhật thời gian thực*, *Các module*, *Tác vụ định kỳ*.
- Test: `email-outbox.int-spec.ts` (link mời gửi đi dùng được, lời mời đã nhận thì không gửi, nhắc hạn quá hạn bị hủy), `notification-listeners.int-spec.ts`, `events-stream.int-spec.ts` (stream đóng khi token hết hạn).

**Date**: 2026-10-19
**Version**: 0.6.0

---

## Phase 4 — Thực hiện EPIC-2 (2026-10-20)

### D33. Đường ống job AI, hợp đồng message và role DB (US-2.1)

**Context**: US-2.1 dựng đường ống job AI cho cả EPIC-2 đến EPIC-4. Spec của story và ARCH còn để mở các điểm sau:

1. **Driver PostgreSQL của AI Service.** ARCH › *Tech stack* chưa liệt kê thư viện nào (subtask 2.1.6.3).
2. **Tài khoản DB của API.** Subtask 2.1.3.3 nói `api_service` "chỉ đọc `ai.*`", nhưng compose đang cho API đăng nhập bằng tài khoản chủ của DB.
3. **Chỗ thử lại.** NFR-10 chỉ ghi "tối đa 3 lần rồi vào DLQ".
4. **Nội dung `ai.results`.** ARCH › *Hàng đợi* ghi `job_id, type, status, result`. Khi `FAILED` thì không có `result`, nên backend không biết CV hay JD nào lỗi để báo người dùng (AC-6).
5. **Thứ tự ghi, gửi kết quả và ack trong worker**, cách khai báo queue và DLQ, cách xử lý message hỏng ở cả hai phía.
6. **Sự kiện tiến độ job** (subtask 2.1.4.4): `aigateway` không biết ai là người nhận.

**Decision** (người dùng chốt bốn mục đầu ngày 2026-10-20):

- **Driver:** psycopg 3 (`psycopg[binary,pool]`, `AsyncConnectionPool`). Thêm `uvicorn` để chạy FastAPI, `httpx` cho test. MinIO client và adapter pgvector thêm ở US-2.4, US-2.5.
- **Role DB:**
  - Migration `0006` (viết tay bằng `drizzle-kit generate --custom`) tạo `api_service` và `ai_service` ở dạng `NOLOGIN` nếu chưa có, rồi cấp quyền.
  - Bước `migrate` đặt `LOGIN` và mật khẩu từ `API_DB_PASSWORD`, `AI_DB_PASSWORD` (`configureServiceRoles` trong `src/db/migrate.ts`). Biến chưa đặt thì role giữ nguyên. Mật khẩu được nhúng vào URL kết nối, nên chỉ nhận ký tự an toàn trong URL.
  - API trong compose đăng nhập bằng `api_service`. `migrate` vẫn dùng tài khoản chủ.
  - `api_service`: `SELECT`, `INSERT`, `UPDATE`, `DELETE` trên mọi bảng `core`, riêng `audit_logs` chỉ `SELECT` và `INSERT`; chỉ đọc `ai.*`. `ALTER DEFAULT PRIVILEGES` cấp sẵn cho bảng tạo sau.
  - `ai_service`: `USAGE` trên `core` và `SELECT` riêng trên hai view; `SELECT`, `INSERT`, `UPDATE`, `DELETE` trên `ai.*`, không có `CREATE`.
- **View che PII:** `core.v_ai_cv_profile_masked (cv_id, version, campaign_id, profile_masked)` và `core.v_ai_jd_requirements (jd_id, version, campaign_id, position_group, requirements)`.
  - `WITH (security_barrier)`, chạy theo quyền của chủ view, nên `ai_service` không cần quyền trên bảng gốc.
  - Điều kiện lọc lấy từ bảng chuyển trạng thái: CV `active` ở trạng thái từ `CONFIRMED` trở đi; JD ở trạng thái từ `APPROVED` trở đi (`reachableFrom` trong `packages/shared/states/machine.ts`). Test so view với bảng chuyển trạng thái, nên thêm trạng thái mới mà quên sửa view thì test đỏ.
  - `core.v_ai_jd_source` chốt cùng US-2.3.
- **Hợp đồng message** (`packages/shared/contracts`):
  - Mọi message là `z.strictObject`. JSON Schema có `additionalProperties: false`, Pydantic có `extra='forbid'`.
  - `ai.results`: `{ job_id, type, status, job, result, error }`, union phân biệt theo `type`.
    - `job` là bản sao payload job gốc.
    - `result` của mọi kiểu job có `prompt_version` và `model` (Nguyên tắc 12); US-2.3, US-2.4 mở rộng.
    - `error`: `{ code, message, needs_human }`.
    - `status` ∈ `SUCCEEDED`, `PARTIAL`, `FAILED`. Kiểm chéo (`FAILED` thì có `error`, không có `result`; còn lại ngược lại) chỉ có ở phía TS, vì `z.toJSONSchema` bỏ qua refine. Phía Python dựng message ở một chỗ (`app/consumers/base.py`) và có test riêng.
  - Script `pnpm contracts:gen` (`scripts/gen-contracts.mjs`) ghi `packages/shared/contracts/json-schema/*.json` và `ai-service/app/contracts/queues.json`, rồi sinh `ai-service/app/contracts/*.py` bằng `datamodel-code-generator`. `datamodel-code-generator` ghim chính xác và dùng formatter `builtin` của nó, để output chỉ phụ thuộc một phiên bản.
  - CI chạy lại script rồi kiểm `git status --porcelain` trên hai thư mục, để bắt cả file mới chưa track.
- **Queue:**
  - Tên queue, hậu tố `.dlq`, số lần thử (3) và độ trễ thử lại (2 s, 10 s) nằm ở `contracts/queues.ts`; Python đọc qua `queues.json`.
  - Hai phía khai báo queue giống hệt nhau: `durable: true`, `x-queue-type: classic`. FastStream 0.7 luôn thêm tham số này; RabbitMQ từ chối khai báo lại khi tham số khác.
  - Không dùng tham số dead-letter của RabbitMQ. Code tự publish sang `<queue>.dlq`, kèm header lý do lỗi, số lần thử và queue gốc.
- **Worker** (`ai-service/app/consumers/base.py`):
  - Nhận job bằng một câu SQL: chèn `ai.jobs` ở `PROCESSING` với `attempts = 1`; nếu đã có dòng `PROCESSING` thì tăng `attempts`; nếu job đã xong thì không trả dòng nào và message được ack mà không chạy handler.
  - Thử lại ngay trong worker: `RetryableError` (và mọi lỗi không phân loại được) thì ghi `last_error`, chờ 2 s rồi 10 s. Lần thứ 3 lỗi thì `FAILED`, gửi `ai.results` `FAILED`, publish message gốc sang DLQ, rồi ack.
  - `PermanentError`: không thử lại, `FAILED`, gửi `ai.results` với `needs_human = true`.
  - Payload sai schema: publish sang DLQ rồi ack.
  - Thứ tự: publish kết quả (có confirm) → ghi `SUCCEEDED`/`FAILED` → ack. Giao ít nhất một lần: worker chết giữa chừng thì message được giao lại và `attempts` tăng; backend hấp thụ kết quả trùng.
  - Bắt mọi ngoại lệ trong handler, vì mặc định FastStream reject không requeue, tức là mất message.
  - Mỗi worker nhận tối đa 8 job cùng lúc (`prefetch_count`); muốn nhanh hơn thì tăng số bản sao `ai-worker`.
- **Consumer `ai.results`** (`aigateway`):
  - Nhận cả message không phải JSON. Message sai JSON hoặc sai schema thì ghi log (kèm `job_id` nếu đọc được), publish nguyên văn sang `ai.results.dlq`, rồi ack. Consumer không dừng.
  - Message hợp lệ thì phát `ai.result.<TYPE>` bằng `emitAsync`, rồi `ai.job.settled`. Listener lỗi lần đầu thì requeue; lỗi khi message đã được giao lại thì vào DLQ.
- **`AiGatewayService.dispatch(type, input)`:** sinh `job_id` (UUID), kiểm bằng schema strict, publish có confirm và timeout, rồi phát `ai.job.dispatched`. Chỉ gọi sau khi giao dịch nghiệp vụ đã commit, nên hàm không nhận `tx`.
  - Kết nối RabbitMQ không chặn lúc khởi động (`wait: false`), để API và bước xuất OpenAPI chạy được khi broker chưa sẵn sàng. Consumer `ai.results` được gắn khi kết nối được, và gắn lại sau mỗi lần kết nối lại.
  - Mỗi app Nest tự tạo một `AmqpConnection` của golevelup trong provider, không dùng `RabbitMQModule`. Module này giữ connection trong biến static theo tên, nên hai app trong một process (integration test) dùng chung và đóng connection của nhau.
  - `amqp-connection-manager` 5 (dưới golevelup) cần `promise-breaker` 7, gói chỉ có ESM. Node 22 nạp được bằng require(esm); Jest thì không, nên `jest.config.cjs` biên dịch riêng gói này sang CommonJS ([LESSONS §9](LESSONS.md)).
- **Quy ước cho listener `ai.result.<TYPE>`** (module sở hữu, US-2.3, US-2.4):
  - `@OnEvent(name, { suppressErrors: false })`, **không** `async: true`. Với `async: true`, `emitAsync` trả về trước khi listener chạy xong, nên lỗi không quay về consumer.
  - Kết quả đã áp dụng hoặc thuộc phiên bản cũ thì trả về im lặng. Ghi kiểu upsert theo khóa tự nhiên và đi qua `transitionTo`.
- **Sự kiện tiến độ:** `aigateway` chỉ phát sự kiện nội bộ `ai.job.dispatched`, `ai.job.settled`. Module sở hữu đối tượng (US-2.3, US-2.4) tự đẩy SSE qua `RealtimePublisher` và thêm tên sự kiện vào `SERVER_EVENTS`.

**Rationale**:

- Quyền DB là lớp bảo vệ chính của AD-4. API đổi sang `api_service` ngay thì lỗi thiếu quyền lộ ra từ bây giờ, không phải lúc demo.
- Thử lại trong worker không cần exchange hay queue trễ riêng, và `attempts` ở `ai.jobs` cho biết chính xác số lần đã chạy. Chi phí là một worker bị giữ tối đa khoảng 12 s cho một job lỗi.
- Gửi kèm payload job trong `ai.results` thì backend xử lý `FAILED` như mọi kết quả khác, không cần bảng tra `job_id` → đối tượng.
- Tự publish DLQ thì hai phía không phải khớp thêm tham số dead-letter, và message trong DLQ mang đủ thông tin để xử lý tay.
- Bắt mọi lỗi ở cả hai phía vì mặc định của hai thư viện đều sai cho trường hợp này: golevelup requeue mãi (vòng lặp message độc), FastStream bỏ message.

**Alternatives considered**:
- **asyncpg, SQLAlchemy:** loại theo lựa chọn của người dùng. psycopg 3 có pool async và cú pháp tham số an toàn, không thêm lớp ORM.
- **Thử lại bằng queue trễ (TTL + dead-letter về queue gốc):** loại vì thêm ba queue cho mỗi kiểu job và hai phía phải khớp tham số.
- **Giữ API ở tài khoản chủ, chỉ tạo `ai_service`:** loại theo lựa chọn của người dùng.
- **Transactional outbox cho việc gửi job:** hoãn như story đã ghi. Trigger: phát hiện job bị mất.
- **Lưu `job_id` → đối tượng ở backend thay cho gửi kèm payload:** loại vì cần thêm bảng và một lần đọc cho mỗi kết quả.

**Impact**:
- Migration `0005` (schema `ai`, bảng `ai.jobs`) và `0006` (view, role, quyền).
- `packages/shared/contracts/*`, `packages/shared/states/machine.ts` (`reachableFrom`), `scripts/gen-contracts.mjs`, `.gitattributes`.
- Module mới `aigateway`; `@golevelup/nestjs-rabbitmq` 9.1.0.
- `ai-service`: `app/contracts` (sinh tự động), `app/consumers`, `app/handlers`, `app/worker.py`, `app/main.py`, `Dockerfile`.
- Biến môi trường mới: `RABBITMQ_URL` (API), `API_DB_PASSWORD`, `AI_DB_PASSWORD`, `AI_DATABASE_URL`, `AI_API_HOST_PORT`.
- ARCHITECTURE: *Phân vùng schema*, *Các bảng chính*, *Hàng đợi*, *Docker Compose*, *CI*, *Tech stack*.
- Story sau: US-2.2 (`PermanentError` khi LLM từ chối), US-2.3 và US-2.4 (thay handler giả, thêm `result`, viết listener theo quy ước trên), US-2.5 (`ai.embeddings` dưới role `ai_service`).

**Date**: 2026-10-20
**Version**: 0.7.0

### D34. Nhà cung cấp LLM: Gemini mặc định, Claude thay thế qua `LLMClient` (revision of D10; chốt một phần Q8) (US-2.2)

**Context**: D10 chọn một model `claude-opus-5-5` cho mọi agent. Khi lên kế hoạch US-2.2, người dùng muốn dùng được Gemini, không bắt buộc Claude. Q8 (API thương mại hay mô hình tự host) chưa chốt; NFR-12 yêu cầu đổi nhà cung cấp mà không sửa nghiệp vụ. Story viết cứng quanh API của Claude (`output_config.effort`, `stop_reason == "refusal"`, `fallbacks`).

**Decision** (người dùng chốt ba mục đầu ngày 2026-10-20):

- **Hai nhà cung cấp, mặc định Gemini.** `LLM_PROVIDER=gemini|anthropic|fixture`, mặc định `gemini`. Agent chỉ phụ thuộc `Protocol` `LLMClient` trong `ai-service/app/llm/`. Q8 chốt một phần: dùng API thương mại; mô hình tự host chưa làm.
- **Một model cho mọi agent theo từng nhà cung cấp** (giữ tinh thần D10): Gemini `gemini-3.8-flash`, Claude `claude-opus-5-5`. `LLM_MODEL` ghi đè. Độ sâu suy luận vẫn theo bảng effort của ARCH: `effort` của Claude, `thinking_level` (`LOW`/`MEDIUM`/`HIGH`) của Gemini.
- **Không gửi `temperature`.** `claude-opus-5-5` từ chối tham số sampling; Google khuyên giữ mặc định với Gemini 3.x. Tính nhất quán dựa vào cố định model + phiên bản prompt, structured output và cache kết quả. Sửa PRD › guardrails theo đó.
- **Lõi chung + adapter.** `StructuredLLMClient` làm mọi việc chung: kiểm refusal trước khi đọc nội dung, thử lại tối đa 2 lần khi sai schema hoặc `MAX_TOKENS`, ghi log. Adapter (`GeminiProvider`, `AnthropicProvider`, `FixtureProvider`) chỉ dựng tham số và chuẩn hóa phản hồi về `StopReason` (`END_TURN`, `MAX_TOKENS`, `REFUSAL`, `OTHER`) và `Usage`.
  - Gemini gọi `client.aio.models.generate_content` (không lưu trạng thái phía Google; Interactions API mặc định `store=true`). JSON lấy bằng `response_mime_type="application/json"` + `response_json_schema`. Refusal: `prompt_feedback.block_reason`, hoặc `finish_reason` thuộc `SAFETY`, `RECITATION`, `BLOCKLIST`, `PROHIBITED_CONTENT`, `SPII`, nhóm `IMAGE_*`. SDK mặc định không thử lại, nên bật `HttpRetryOptions(attempts=3)`.
  - Claude gọi `client.beta.messages.create` với `output_config.effort`, `output_config.format` và `fallbacks="default"` (beta `server-side-fallback-2026-07-01`). Model dự phòng có thể khác, nên `model` luôn lấy từ phản hồi.
  - Schema gửi đi là tập con chung của hai bên (`strict_json_schema`): inline `$ref`, `additionalProperties: false`, bỏ ràng buộc số và chuỗi. Pydantic vẫn kiểm đủ ràng buộc khi nhận.
- **Bảng `ai.llm_calls`** thêm bốn cột so với ARCH: `provider`, `attempt`, `outcome` (`SUCCEEDED`, `INVALID_OUTPUT`, `TRUNCATED`, `REFUSED`, `API_ERROR`), `raw_stop_reason` (mã gốc của nhà cung cấp). Lỗi API sau khi SDK đã thử lại cũng ghi một dòng. Bảng chỉ ghi thêm: migration `0008` thu hồi `UPDATE`, `DELETE` của `ai_service`, để dịch vụ bị kiểm toán không sửa được nhật ký của chính nó. `cost_usd` tính theo bảng giá paid tier cấu hình được (`LLM_PRICING`), kể cả khi dev chạy free tier, để ước tính được chi phí một đợt thật. Giá mặc định đọc ngày 2026-10-20: `gemini-3.8-flash` 0,75 / 3,75 / 0,075 USD mỗi triệu token vào / ra / cache đọc (tăng gấp đôi từ 2027-01-01); `claude-opus-5-5` 4 / 20 / 0,20, cache ghi 5.
- **Log MinIO:** thư viện `minio` (SDK chính thức, tương thích S3), gọi qua `anyio.to_thread`. Bucket `llm-logs` do AI Service tạo ở lần ghi đầu, bật SSE-S3 vì log của `cv_parser` chứa CV đầy đủ. MinIO client chuyển từ US-2.4 (D33) sang US-2.2.
- **Ghi log:** kết quả sẽ được dùng thì bắt buộc có log; ghi không được thì lỗi lan lên và tầng job thử lại (PRD › guardrails yêu cầu truy vết lượt gọi ảnh hưởng điểm). Log của lần thử thất bại chỉ ghi theo kiểu best-effort, để sự cố MinIO/DB không che mất refusal hay lỗi gốc.
- **Prompt:** mỗi file `v<N>.md` có hai block Jinja `system` và `user`. Block `system` render với context rỗng nên không thể chứa dữ liệu thay đổi. Registry dùng cho production kiểm manifest lúc render, nên `LLM_PROMPT_VERSIONS` không chạy được bản nháp hay file đã bị sửa. Manifest băm sau khi đổi `\r\n` thành `\n`, cộng `.gitattributes` `eol=lf`, để Windows và CI cho cùng một băm.
- **Chưa nối `LLMClient` vào `worker.py`** và chưa thêm biến LLM vào compose: US-2.3 làm khi có handler thật đầu tiên.

**Rationale**: Hai nhà cung cấp sau một `Protocol` chứng minh được NFR-12 bằng test. Gemini có free tier cho giai đoạn phát triển; Claude giữ làm phương án thay thế. Logic quyết định nằm ở lõi chung nên chỉ test một lần với fixture; adapter chỉ cần test ánh xạ bằng SDK client giả.

**Alternatives considered**:
- **Chỉ Gemini / chỉ Claude:** người dùng chọn cài cả hai.
- **`gemini-4-argon`:** không có free tier, giá 2 / 10 USD (tăng gấp đôi từ 2026-12-01). **`gemini-2.5-flash`:** rẻ hơn nhưng là thế hệ cũ.
- **Interactions API của Gemini** (Google khuyên dùng cho dự án mới): mặc định lưu hội thoại phía server, phải tắt bằng `store=false`; `generate_content` vẫn được hỗ trợ đầy đủ. Xem lại nếu Google ngừng hỗ trợ `generate_content`.
- **`boto3` cho MinIO:** nặng hơn, không cần tính năng AWS riêng.
- **Mỗi adapter tự làm refusal, thử lại, ghi log:** loại vì phải test hai lần và dễ lệch nhau.

**Impact**:
- AD-10 (đổi nội dung, trỏ D34), ARCH › *Tech stack*, *Chọn model*, bảng effort, `ai.llm_calls`, kênh AI → LLM, *Ước tính chi phí*; PRD › guardrails (temperature) và Q8; AGENTS › *Gọi LLM*.
- Migration `0007` (`ai.llm_calls`; quyền đến từ `ALTER DEFAULT PRIVILEGES` của `0006`) và `0008` (viết tay: `ai_service` chỉ `SELECT`, `INSERT`).
- `ai-service`: `app/llm/`, `app/prompts/`, `evals/smoke_llm.py`; thư viện `google-genai` 2.28.0, `anthropic` 1.11.0, `jinja2` 3.1.6, `minio` 7.2.20.
- **Đồng ý điều khoản (D30):** `TERMS_V1` ghi tên Anthropic. Trước khi US-2.4 gửi CV thật cho Gemini phải có `TERMS_V2` ghi tên Google và sinh viên đồng ý lại. Free tier của Gemini có thể dùng dữ liệu để cải thiện sản phẩm, nên chỉ dùng free tier với dữ liệu giả; dữ liệu thật dùng paid tier.
- Story cần refresh khi bắt đầu: US-2.3, US-2.4 (điều khoản, PDF scan gửi thẳng cho model), US-2.5, US-3.2 (Batches và cache khác nhau giữa hai nhà cung cấp), US-4.1 (vòng lặp công cụ), US-4.2, US-4.4, US-4.8, US-6.3 (evals theo nhà cung cấp), US-6.6.

**Date**: 2026-10-20
**Version**: 0.8.0

### D35. Phân tích JD, xác nhận yêu cầu chuẩn hóa và phiên bản yêu cầu (US-2.3)

**Context**: Khi bắt đầu US-2.3, spec và code còn để mở các điểm sau:

1. **Đọc JD dạng file.** AC-2 và AC-12 cần trích văn bản PDF/DOCX và loại chữ ẩn bằng `ai-service/app/parsing/`, nhưng thư mục này thuộc US-2.4, vẫn đang `backlog`.
2. **Trạng thái phân tích.** D28 giữ JD ở `PENDING_HR_CONFIRMATION` từ lúc nộp, nên giao diện chỉ còn `requirements` null để đoán "đang phân tích". Không phân biệt được đang chạy với đã lỗi. Bảng `job_descriptions` cũng chưa có cột cho cờ chữ ẩn (subtask 2.3.3.3) hay model, prompt của đề xuất (Nguyên tắc 12).
3. **BR-18.** "Đã mở test" chưa định nghĩa bằng dữ liệu. Spec không nói phiên bản mới có phải qua Trung tâm duyệt lại không.
4. **Kiểm AC-7.** `apps/web` chưa có hạ tầng test component.
5. **View nguồn JD.** D33 để `core.v_ai_jd_source` chốt cùng story này.

**Decision** (người dùng chốt bốn mục đầu ngày 2026-10-21):

- **`parsing/` do US-2.3 dựng**, theo spec TASK-2.4.2: `pdf.py` (PyMuPDF 1.28.2), `docx.py` (python-docx 1.2.0), `hidden_text.py` (kiểu kết quả chung). US-2.4 dùng lại và chỉ thêm phần riêng của CV (PDF scan gửi thẳng cho model, tách PII). JD là PDF không có lớp chữ thì kết quả `FAILED` mã `JD_NO_TEXT`, HR nhập tay. PyMuPDF 2.0 ra ngày 2026-10-19, chưa đủ 2 tuần nên chưa dùng.
- **Bốn cột mới của `job_descriptions`:**
  - `analysis_status` (`PENDING`, `SUCCEEDED`, `FAILED`; null khi JD chưa từng được gửi phân tích);
  - `hidden_text_flag` (boolean, mặc định `false`, giống `cvs`);
  - `analysis_model`, `analysis_prompt_version` (model và prompt của đề xuất AI).
  - JD nộp trước 0.9.0 giữ `analysis_status` null. Giao diện coi như không có phân tích và cho HR nhập tay.
- **Luồng phân tích (sửa AC-1, AC-4, AC-6 theo D28):**
  - Nộp JD thì đặt `analysis_status = PENDING` trong cùng giao dịch với `DRAFT → PENDING_HR_CONFIRMATION`. Sau commit, một listener của `jd.submitted` gọi `AiGatewayService.dispatch('JD_ANALYZE', …)`. Gửi lỗi thì `analysis_status = FAILED` (mã `DISPATCH_FAILED`) và báo HR.
  - Kết quả `SUCCEEDED` chỉ lưu `requirements`, `position_group`, cờ chữ ẩn, model và prompt, **không chuyển trạng thái**. Kết quả `FAILED` đặt `analysis_status = FAILED`. Cả hai đều có audit (actor hệ thống) và thông báo cho HR của công ty.
  - Kết quả chỉ được áp dụng khi JD vẫn ở `PENDING_HR_CONFIRMATION`, đúng `version`, `analysis_status = PENDING` và `requirements` còn null. Ngược lại thì bỏ qua im lặng (AC-5). Nhờ vậy HR được bấm "Nhập tay" ngay khi đang phân tích: lưu của HR thắng, kết quả AI đến sau bị bỏ qua.
- **View `core.v_ai_jd_source (jd_id, version, title, raw_text, file_key)`**: chỉ JD ở `PENDING_HR_CONFIRMATION` với `analysis_status = PENDING` và `requirements` còn null, `security_barrier`, `SELECT` cho `ai_service`. HR nhập tay trong lúc đang phân tích thì `analysis_status` giữ `PENDING` nhưng JD rời view; giao diện coi "đang phân tích" là `PENDING` **và** chưa có `requirements`. AI Service tải file gốc từ bucket `jd-files` bằng tài khoản MinIO của nó.
- **Xác nhận:** `PUT /api/jds/{id}/requirements/confirm` (chỉ HR của công ty sở hữu, đợt ở `INTAKE`) ghi `requirements` rồi `transitionTo('PENDING_APPROVAL')` trong cùng giao dịch. Trung tâm đọc được, không xác nhận thay.
- **BR-18 (sửa AC-11):** sau khi JD đã `APPROVED` hoặc `RECRUITING` (đợt chưa `CLOSED`), **mọi** lần sửa yêu cầu, của HR hay của Trung tâm, đều tạo `version + 1`, bất kể đợt đã sang `TESTING` hay chưa. Phiên bản mới có hiệu lực ngay, không phải duyệt lại. Sau commit phát `jd.requirements.versioned` và báo Trung tâm. Yêu cầu cũ truy qua `before`/`after` của `audit_logs`. Hàm thuần `decideRequirementsEdit` (`company/domain/requirements-versioning.ts`) quyết định sửa tại chỗ, tạo phiên bản mới hay từ chối.
- **Hợp đồng `JdRequirements`** (`packages/shared/contracts/jd.ts`):
  - `level` ∈ `BASIC`, `INTERMEDIATE`, `ADVANCED` (Cơ bản / Khá / Thành thạo); `weight` là số tương đối, > 0 và ≤ 10;
  - `position_group` ∈ `BACKEND`, `FRONTEND`, `MOBILE`, `DATA_AI`, `TESTER_QA`, `BA`, `DEVOPS`, `OTHER` (`OTHER` thay cho "…" của PRD);
  - điều kiện cứng: `majors[]`, `min_study_year` (1–6), `min_gpa` (thang 4), `required_languages[]`; trường không có trong JD để null hoặc mảng rỗng.
  - Một kỹ năng không được nằm ở cả hai nhóm. Phía TS kiểm bằng `superRefine`, phía Python bằng lớp con của model sinh tự động trong agent, nên LLM trả sai thì `StructuredLLMClient` thử lại.
- **Nhãn tiếng Việt** của enum đặt ở `apps/web/src/features/jds/labels.ts`, theo quy ước có sẵn, không ở `packages/shared`.
- **AC-7** kiểm bằng Jest cho Zod schema ở `packages/shared` (form và API dùng chung schema) và kiểm tay trong trình duyệt. Không thêm Vitest hay Testing Library.
- **Compose:** `ai-worker` nhận `LLM_PROVIDER` (mặc định `fixture`, để stack chạy được khi chưa có key), `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `MINIO_*`. Ở chế độ `fixture`, JD thật không có fixture nên phân tích lỗi ngay (`LLM_FIXTURE_MISSING` là `PermanentError`, không thử lại vào DLQ) và HR nhập tay; muốn phân tích thật thì đặt `LLM_PROVIDER=gemini` và key.
- **Thông báo chỉ trong app** (PRD › *Thông báo* để story chốt kênh): `JD_REQUIREMENTS_READY`, `JD_ANALYSIS_FAILED` cho HR của công ty, `JD_REQUIREMENTS_VERSIONED` cho cán bộ Trung tâm. HR đang ở trang JD khi kết quả về sau vài giây; email ngay sau đó chỉ lặp lại. `notify` từ chối kênh EMAIL cho các loại này.
- **Gửi job lỗi:** broker không xác nhận thì phân tích `FAILED` ngay (`DISPATCH_FAILED`). Mỗi phiên bản chỉ gửi một lần, nên một kết quả `SUCCEEDED` đến sau `FAILED` là job broker thực ra đã nhận; nó vẫn được áp dụng nếu HR chưa nhập gì.
- **Cờ chữ ẩn khi job lỗi:** `AiJobError` thêm `hidden_text_detected` (tùy chọn, dùng chung cho CV). Handler gắn cờ vào exception (`flag_hidden_text`), `JobRunner` đưa nó vào kết quả `FAILED`, backend lưu `hidden_text_flag` cả khi không có đề xuất.
- **Chữ ẩn trong PDF** tính theo thứ tự vẽ (`get_bboxlog`): ngoài ba kiểu của US-2.4 AC-2 còn loại chữ bị hình đục vẽ sau che lấp; chữ trên ảnh không bị so màu. Chữ render mode "invisible" (lớp OCR) chưa bị coi là chữ ẩn.

**Rationale**:

- Dựng `parsing/` ngay thì story đóng đủ 12 AC mà không phải chờ làn khác. US-2.4 chưa bắt đầu nên không có xung đột.
- `analysis_status` cho giao diện đủ bốn trạng thái kể cả sau khi tải lại trang. Nó cũng làm điều kiện lọc của view nguồn, nên AI không đọc được JD đã xong hoặc HR đã nhập tay.
- Sau khi duyệt, ngân hàng câu hỏi (GĐ1 bước 5) và điểm phù hợp có thể đã dùng yêu cầu. Tạo phiên bản cho mọi lần sửa thì luôn truy được kết quả nào chấm theo yêu cầu nào. Không duyệt lại để không chặn sinh viên giữa đợt test.

**Alternatives considered**:
- **Chỉ làm JD nhập form, chờ US-2.4 cho phần file:** loại theo lựa chọn của người dùng; AC-12 sẽ để mở.
- **Chỉ thêm `hidden_text_flag`, suy trạng thái từ `requirements`:** loại vì không phân biệt được đang chạy với đã lỗi; model và prompt chỉ còn trong audit.
- **Theo chữ BR-18 (chỉ tạo phiên bản khi đợt từ `TESTING` trở đi):** loại vì sửa tại chỗ một JD đã duyệt làm mất dấu yêu cầu mà ngân hàng câu hỏi và điểm phù hợp đã dùng.
- **Phiên bản mới quay lại `PENDING_APPROVAL`:** loại vì cần cạnh trạng thái mới và JD rời view chấm điểm giữa đợt.
- **Vitest + Testing Library cho `apps/web`:** loại vì ngoài danh sách thư viện của ARCH; giữ cách kiểm tay như các story EPIC-1.

**Impact**:
- Migration `0009` (bốn cột, CHECK `analysis_status`, CHECK `notifications_type_check` thêm ba loại) và `0010` (viết tay: view `v_ai_jd_source`, quyền).
- `packages/shared`: `contracts/jd.ts`, `JdAnalyzeOutput`, `schemas/job-description.ts`, loại thông báo `JD_REQUIREMENTS_READY`, `JD_ANALYSIS_FAILED`, `JD_REQUIREMENTS_VERSIONED`, sự kiện SSE `jd.analysis`, mã lỗi `JD_REQUIREMENTS_NOT_EDITABLE`.
- `apps/api`: module `company` (dispatch, listener kết quả, ba endpoint yêu cầu), `iam` (`UserDirectory` tìm HR của công ty và cán bộ Trung tâm), `notification` (template).
- `ai-service`: `app/parsing/`, `app/agents/jd_analyzer/`, prompt `jd_analyzer/v1`, nối `LLMClient` vào `worker.py`; thư viện PyMuPDF 1.28.2, python-docx 1.2.0.
- ARCH › *Các bảng chính* (`job_descriptions`), *Phân vùng schema* (view), *API architecture*; story US-2.4 (refresh: `parsing/` đã có).

**Date**: 2026-10-21
**Version**: 0.9.0

### D36. Ma trận S_cv đọc theo hai chiều: danh sách JD gợi ý cho sinh viên, CV phù hợp theo JD cho Trung tâm

**Context**: PRD › GĐ3 chấm mọi cặp (SV, JD) nhưng chỉ dùng kết quả theo một chiều: shortlist của từng sinh viên. Report thiết kế bài test ngày 25/10 ([reports/2026-10-15-exam-generation-design.md](../reports/2026-10-15-exam-generation-design.md), mục 1.1 và 15.5) chỉ ra rằng cùng kết quả đó còn trả lời được câu hỏi "JD này có những CV nào phù hợp". Theo PRD, Trung tâm chỉ biết JD thiếu hồ sơ sau khi khóa nguyện vọng (biện pháp 4 của *Cơ chế hỗ trợ JD ít hồ sơ*, US-3.4 AC-5). Report đề xuất thêm chiều đọc theo JD ở điểm cần chốt số 12.

**Decision** (người dùng chốt ngày 2026-10-25):

- Kết quả chấm phù hợp của cả đợt là **ma trận S_cv**, đọc theo hai chiều (PRD › GĐ3 bước 2, 3, 5).
- **Theo sinh viên:** shortlist chính là **danh sách JD gợi ý** cho sinh viên. Định nghĩa giữ nguyên (đủ điều kiện cứng, S_cv ≥ θ_cv, sắp giảm dần theo S_cv). Danh sách do code lập; AI không chọn, không xếp hạng JD. Giao diện sinh viên gọi là "danh sách JD gợi ý"; code giữ tên `shortlist`.
- **Theo JD:** Cán bộ Trung tâm xem với mỗi JD các CV phù hợp (đạt điều kiện cứng, S_cv ≥ θ_cv) sắp theo S_cv, tỷ lệ CV phù hợp / chỉ tiêu và số cặp bị lọc sơ bộ (UC-09, FR-38, P1).
- **Cảnh báo sớm:** ngay khi lượt chấm phù hợp xong, Trung tâm được báo các JD có tỷ lệ CV phù hợp / chỉ tiêu < 1, trước khi mở chọn NV. Đây là biện pháp 5 của *Cơ chế hỗ trợ JD ít hồ sơ*. Biện pháp 1–4 giữ số cũ vì US-3.4 và US-6.1 tham chiếu theo số.
- **HR không xem** danh sách hay số lượng này trước khi có đề cử (BR-11). Trung tâm tự quyết định có liên hệ doanh nghiệp hay không.
- Số liệu đếm từ `match_results`, không gọi LLM (ARCH › *Những chỗ cố ý KHÔNG dùng LLM*).

**Rationale**:

- Dữ liệu đã có sẵn sau GĐ3, nên chiều đọc theo JD không tốn thêm lượt gọi LLM nào.
- JD ít CV phù hợp thì cũng khó đủ NV. Biết từ sau GĐ3 cho Trung tâm thời gian đề nghị doanh nghiệp nới yêu cầu trước khi sinh viên chọn NV; nếu chờ tới sau khi khóa NV thì sinh viên đã chọn xong và phải đợi vòng bổ sung.
- Cặp bị lọc sơ bộ không có S_cv. Đếm riêng thì Trung tâm không hiểu nhầm là các CV đó đã chấm và không đạt.

**Alternatives considered**:
- **Chỉ dùng biện pháp 4 (NV / chỉ tiêu sau GĐ4):** loại vì tín hiệu đến muộn, khi sinh viên đã chọn xong nguyện vọng.
- **Cho HR xem số CV phù hợp (không kèm danh tính):** loại vì BR-11 chỉ cho HR thấy hồ sơ được đề cử, và con số này có thể làm doanh nghiệp đổi yêu cầu theo tập sinh viên cụ thể. Trung tâm là bên liên hệ.
- **Đánh số lại biện pháp theo thứ tự thời gian:** loại vì làm sai tham chiếu "biện pháp 1", "biện pháp 4" trong US-3.4 và US-6.1.

**Impact**:
- PRD: GĐ3 bước 2–5, sơ đồ *Luồng nghiệp vụ tổng thể*, bảng GĐ, UC-09 (mới), UC-12, Personas, *Cơ chế hỗ trợ JD ít hồ sơ* biện pháp 5, FR-38 (mới, EPIC-3), Glossary, EPIC-3 Goal và dải FR.
- Chưa có story nào nhận FR-38. Đề xuất: cảnh báo sớm thêm vào US-3.4 (dùng cơ chế thông báo của AC-5), màn xem theo JD thêm vào dashboard US-6.1. Hai story này thêm khối *Story refresh* và `FR-38` vào `prd_ref` khi bắt đầu.
- ARCH › *Màn hình theo cổng* (cổng Trung tâm) cần thêm màn xem theo JD khi làm story tương ứng.
- Report thiết kế bài test: điểm cần chốt số 12 chuyển thành đã chốt.

**Date**: 2026-10-25
**Version**: 0.9.0

### D37. Phân tích CV: trạng thái lỗi phân tích, cột `pii` mã hóa, che PII bằng code, PDF scan gửi nguyên file, `TERMS_V2` (US-2.4)

**Context**: Khi bắt đầu US-2.4, spec và code còn để mở các điểm sau:

1. **Điều khoản.** D34 yêu cầu `TERMS_V2` ghi tên Google trước khi gửi CV thật cho Gemini, nhưng chưa story nào nhận việc này.
2. **AC-11.** "Trung tâm thấy CV trong danh sách cần xử lý", nhưng chưa có màn hay endpoint nào cho Trung tâm xem CV.
3. **Văn bản CV cho US-3.2.** Story đề xuất đặt ở `profile_masked.source_text`, chốt cùng US-3.2.
4. **Che email, SĐT bằng regex.** ARCH ghi "có thể"; story đề xuất cấu hình, mặc định bật, và ghi phải hỏi.
5. **Trạng thái CV.** Bảng chuyển trạng thái chưa có trạng thái lỗi phân tích. Bảng `cvs` chưa có cột `pii`.
6. **Gửi PDF scan.** `LLMRequest` chỉ chứa văn bản, chưa gửi được tài liệu cho Gemini hay Claude.
7. **Vòng import.** `notification` và `iam` import `student`, nên `student` không gọi được `NotificationService` như `company` làm với JD.

**Decision** (người dùng chốt bốn mục đầu ngày 2026-10-25):

- **`TERMS_V2`** ghi tên Google (Gemini API, gói trả phí, lưu 55 ngày để chống lạm dụng, không dùng để cải thiện sản phẩm) và Anthropic (như v1). Nó cũng nói rõ bản scan được gửi nguyên file mà không che trước, và log gửi AI nằm trong thời hạn lưu 12 tháng. `CURRENT_TERMS = TERMS_V2`: sinh viên chỉ đồng ý v1 thì nộp CV nhận 403 `CONSENT_REQUIRED` và phải đồng ý lại. Người dùng duyệt nội dung trước khi commit.
- **AC-11:** endpoint `GET /api/cvs` (CENTER, ADMIN; lọc theo `campaignId`, `attention`) và trang tối giản "CV cần xử lý" ở cổng Trung tâm. Trang liệt kê CV đang dùng bị lỗi phân tích hoặc có chữ ẩn, cùng thông báo trong app `CV_NEEDS_ATTENTION`. Không có nút "Phân tích lại".
- **Văn bản CV đã che** lưu ở cột riêng `cvs.masked_text`, view `core.v_ai_cv_profile_masked` thêm cột này ở cuối. `profile_masked` giữ đúng hình dạng `CvProfile`. Bản scan có `masked_text = null`.
- **Che email và SĐT bằng regex** trước khi gửi LLM: mặc định bật, tắt bằng `CV_MASK_CONTACTS=false` của `ai-worker`. LLM chỉ thấy `[EMAIL_1]`, `[PHONE_1]`; giá trị gốc vào thẳng `pii`.
- **Trạng thái `ANALYSIS_FAILED`** (nhãn "Lỗi phân tích"):
  - `PENDING_ANALYSIS → PENDING_CONFIRMATION | ANALYSIS_FAILED`;
  - `ANALYSIS_FAILED → PENDING_ANALYSIS`, chỉ do lệnh chạy bù `--retry-failed`;
  - `ANALYSIS_FAILED → PENDING_CONFIRMATION`, khi kết quả đến sau một lần gửi bị báo lỗi nhưng broker thực ra đã nhận (như JD ở D35).
  - Kết quả chỉ áp dụng khi CV còn `active`, đúng `version` và ở `PENDING_ANALYSIS` (hoặc `ANALYSIS_FAILED` với kết quả thành công). Hàm thuần `decideCvParseResult` quyết định.
  - `PARTIAL` và output không khớp CV đều coi là lỗi (`INVALID_RESULT`). Gửi job không được thì lỗi ngay (`DISPATCH_FAILED`).
- **Cột mới của `cvs`** (migration `0011`, `0012`):
  - `pii bytea`, ghi bằng `pgp_sym_encrypt(json, PII_ENCRYPTION_KEY)`; khóa truyền dạng tham số, không nằm trong SQL;
  - `masked_text`;
  - `analysis_source` (`TEXT_PDF`, `SCANNED_PDF`, `DOCX`), `analysis_model`, `analysis_prompt_version`, `analysis_error_code`.
  - CHECK: model và prompt cùng null hoặc cùng có; CV ở `PENDING_CONFIRMATION`/`CONFIRMED` phải có `profile`, `profile_masked`, `pii`, model và nguồn; CV ở `ANALYSIS_FAILED` phải có mã lỗi.
  - Mã lỗi không bị xóa khi một kết quả sau đó thành công: CHECK không cho thứ tự ghi nào khác. API chỉ trả mã lỗi khi CV đang `ANALYSIS_FAILED`.
- **`PII_ENCRYPTION_KEY`** chỉ có ở API, bắt buộc, tối thiểu 32 ký tự, từ chối giá trị bắt đầu bằng `change-me`. AI Service không bao giờ thấy khóa.
- **Thông báo** qua sự kiện nội bộ `cv.analysis.settled`, phát sau commit. Listener ở module `notification` (`CvAnalysisListener`) gửi:
  - `CV_PROFILE_READY` cho sinh viên, chỉ trong app;
  - `CV_ANALYSIS_FAILED` cho sinh viên, trong app và email (sinh viên có thể đã rời trang, mà vẫn phải tải lại trước hạn);
  - `CV_NEEDS_ATTENTION` cho Trung tâm, chỉ trong app, khi phân tích lỗi hoặc file có chữ ẩn;
  - sự kiện SSE `cv.analysis` `{ cvId, status }` cho sinh viên.
  - Khác JD (D35): thông báo ghi sau commit, không cùng giao dịch. `dedupeKey` gồm CV và `job_id`.
- **PDF scan:**
  - Coi là scan khi PDF không có lớp chữ, hoặc có ảnh mà chữ thấy được ít hơn 100 ký tự (bắt được bản scan có watermark chữ của app quét).
  - Nguyên file PDF được gửi cho model: Gemini nhận `inline_data` (không qua Files API, vốn giữ file 48 giờ), Claude nhận `document` block base64 đặt trước khối text. Không chạy OCR riêng.
  - PDF giống scan mà có chữ ẩn thì lỗi `CV_SCAN_WITH_HIDDEN_TEXT`, vì model sẽ đọc cả chữ ẩn.
  - DOCX không gửi nguyên file được: DOCX không có chữ thì lỗi `CV_NO_TEXT`.
- **Tài liệu đính kèm trong `LLMClient`:** `generate(..., documents=[Document(media_type, data)])`. `LLMRequest` chỉ giữ tham chiếu (`sha256`, `size`), `build_params` đặt chỗ giữ tham chiếu, `send(params, documents)` mới gắn bytes. Log `llm-logs` không chép file, vì file gốc đã nằm ở `cv-files`. Khóa fixture chỉ thêm `documents` khi có tài liệu, nên fixture cũ giữ nguyên khóa.
- **Che PII bằng code** (`ai-service/app/parsing/pii.py`, hàm thuần):
  - So khớp không phân biệt hoa thường và dấu. Tên thử cả hai thứ tự và dạng viết liền (`nguyenvanan`). SĐT so theo dãy số. Ngày sinh thử nhiều định dạng.
  - Email, SĐT, link bất kỳ cũng bị che bằng regex.
  - Dòng có nhãn cá nhân ("Giới tính: …", "Quê quán: …") mất giá trị.
  - Giới tính và tình trạng hôn nhân là enum trong `pii`, không bao giờ thay theo chuỗi: thay "Nam" sẽ hỏng "Việt Nam".
  - Kiểm lần cuối: còn sót giá trị nào thì job lỗi `PII_MASK_FAILED`; thông điệp chỉ nêu loại, không nêu giá trị.
  - Bộ ca dùng chung `packages/shared/contracts/fixtures/pii-mask-cases.json`, để US-2.6 dựng lại `profile_masked` sau khi sinh viên sửa hồ sơ.
  - `has_photo` của CV có chữ lấy theo ảnh nhúng trong file. Logo cũng tính là ảnh, nhưng cờ này chỉ nằm trong `pii` và không được chấm.
- **Chỗ cắm cho US-2.5:** `CvParser(profile_steps=[...])`, chạy trên hồ sơ chưa che, trước bước che.
- **Handler giả của CV bị bỏ.** Marker `__fake__/retryable`, `__fake__/permanent` chỉ còn khi `AI_FAKE_FILE_KEYS=true` (test trọn vòng đặt, compose không đặt). Test trọn vòng chạy parser thật trên CV mẫu với fixture LLM chép vào container.
- **Lệnh chạy bù** `pnpm --filter @srm/api cv:redispatch [--campaign N] [--retry-failed]` gửi job cho CV đang chờ (kể cả CV nộp trước 0.10.0) và, với `--retry-failed`, CV lỗi.

**Rationale**:

- Có trạng thái lỗi riêng thì sinh viên biết phải tải lại, còn Trung tâm lọc được CV cần xử lý. Đọc `analysis_error_code` khi CV vẫn `PENDING_ANALYSIS` thì giao diện không phân biệt được đang chạy với đã lỗi.
- Che PII bằng code tất định và kiểm thử được. BR-03 là quy tắc công bằng, không giao cho LLM.
- Gửi tham chiếu thay cho bytes giữ log nhỏ và tránh nhân bản CV sang một nơi lưu nữa.
- Phát sự kiện thay vì gọi `NotificationService` tránh vòng import `student ↔ notification`, theo mẫu `CampaignOpenedListener`.

**Alternatives considered**:
- **`source_text` trong `profile_masked`:** loại vì `profile_masked` không còn đúng hình dạng `CvProfile`, và US-2.6 phải tách ra khi sinh viên sửa hồ sơ.
- **Giữ CV ở `PENDING_ANALYSIS` kèm cột lỗi:** loại vì lý do trên.
- **OCR riêng cho bản scan để che trước:** loại vì ngoài danh sách thư viện của ARCH; ARCH cho phép ngoại lệ ở bước phân tích CV.
- **Che giới tính theo chuỗi:** loại vì làm hỏng tên địa danh.
- **Nút "Phân tích lại" trên trang Trung tâm:** để sau; lệnh chạy bù đủ cho đồ án.

**Impact**:
- Migration `0011` (cột, CHECK `cvs_*`, CHECK `notifications_type_check` thêm ba loại) và `0012` (viết tay: view `v_ai_cv_profile_masked` thêm `masked_text`).
- `packages/shared`: `contracts/cv.ts` (`CvProfile`, `CvPii`, `CvExtraction`, `CvSource`), `CvParseOutput` đầy đủ, `states/cv.ts`, `schemas/cv.ts` (danh sách của Trung tâm), ba loại thông báo, sự kiện SSE `cv.analysis`, `consent/terms-v2.ts`, `contracts/fixtures/pii-mask-cases.json`.
- `ai-service`: `app/agents/cv_parser/`, `app/parsing/pii.py`, DOCX đọc header và footer, `ExtractedText.has_images`, tài liệu đính kèm ở cả ba provider, prompt `cv_parser/v1`, `CV_MASK_CONTACTS`, `AI_FAKE_FILE_KEYS`, `evals/perf_cv_parse.py`, `smoke_llm.py --cv`.
- `apps/api`: module `student` (`CvAnalysisService`, `GET /api/cvs`, lệnh `cv:redispatch`), `notification` (`CvAnalysisListener`, template email `CV_ANALYSIS_FAILED`), biến `PII_ENCRYPTION_KEY`.
- `apps/web`: trạng thái phân tích ở trang "Hồ sơ" (SSE), trang "CV cần xử lý".
- ARCH › *Pipeline CV Parser*, *Các bảng chính*, *Phân vùng schema*, *Security architecture*, *API architecture*; DESIGN §6 (badge "Lỗi phân tích"); DEPLOY, SETUP (biến mới).

**Date**: 2026-10-25
**Version**: 0.10.0

### D38. Giới hạn chi phí context của agent: ba phiên mỗi story, mục lục CONTEXT/LESSONS, AGENTS.md không giữ trạng thái

**Context**: Đo 23 phiên Claude Code của dự án (2026-10-04 → 2026-10-25). Mỗi phiên làm một story có 450–754 lượt, context trung bình 295–442 nghìn token mỗi lượt (đỉnh 506–742 nghìn), đọc lại 143–272 triệu token từ cache; ba subagent Explore lúc lập kế hoạch tốn thêm 2–38 triệu. Chi phí xấp xỉ số lượt × cỡ context. Context cố định lúc mở phiên khoảng 50 nghìn token, trong đó `AGENTS.md` 21 KB với đoạn *Trạng thái* dài thêm sau mỗi story. `CONTEXT.md` (120 KB) bị đọc 31 lần, `LESSONS.md` 17 lần; file story nặng 30–40 KB.

**Decision**:
- Mỗi story chạy ba phiên, gõ `/clear` giữa các phiên: (1) Plan; (2) Execute + Self-verify; (3) Review + Doc/Version gate + Commit. File story và `.active-context.md` mang trạng thái sang phiên sau. Context vượt khoảng 200 nghìn token thì `/compact`.
- Không chạy subagent Explore theo mặc định; dùng tối đa một subagent khi story chạm vùng code chưa có mẫu.
- `AGENTS.md` không ghi trạng thái từng story (đã có ở `STATUS.md`, CHANGELOG, `.active-context.md`). Các mẫu dùng lại chuyển sang mục *Mẫu có sẵn*.
- `CONTEXT.md` và `LESSONS.md` có mục lục ở đầu file; agent đọc mục lục rồi chỉ đọc mục liên quan.
- File story giữ dưới khoảng 15 KB.
- `.active-context.md`: *Recent Decisions*, *Recent Lessons* giữ 5 mục gần nhất, mỗi mục một cụm từ, như template Active Context của koni-docs.

**Rationale**: Giảm cả hai thừa số mà không bỏ bước nào của vòng koni; nguồn sự thật vẫn nằm trong `docs/`. Ước tính context trung bình mỗi lượt giảm 2–3 lần.

**Alternatives considered**:
- Chuyển D1–D30 sang file lưu trữ — loại vì trái RULE-7 (không xóa mục cũ) và làm hỏng các liên kết "CONTEXT D-N" trong tài liệu.
- Bỏ bớt bước Doc/Version gate — loại; giữ quy trình, chỉ giảm lượng đọc.

**Impact**: `AGENTS.md` (*Trạng thái*, *Mẫu có sẵn*, *Đọc gì trước khi làm*, *Quy trình làm việc*), mục lục trong `CONTEXT.md` và `LESSONS.md`, `.active-context.example.md`. LESSONS §15 bổ sung cấu hình Jest và WSL.

**Date**: 2026-10-25
**Version**: 0.10.0

### D39. Danh mục kỹ năng và embedding: module `skills`, `EMBEDDING_PROVIDER`, hợp đồng kỹ năng, index HNSW một phần (US-2.5)

**Context**: Story US-2.5 còn để mở các điểm sau:

1. Danh mục kỹ năng thuộc module nào. Story đề xuất `matching`, nhưng cả `student` (US-2.6) và form JD đều cần tra cứu.
2. Compose có tải sẵn `BAAI/bge-m3` hay không. Mô hình nặng khoảng 2,3 GB và cần 2,5–3 GB RAM cho mỗi bản sao worker.
3. `group` của kỹ năng là chuỗi tự do hay enum.
4. Nơi đặt kết quả chuẩn hóa trong hợp đồng mà không làm đổi khóa fixture LLM của US-2.4.
5. Các bước 6 và 8 của ARCH › *Pipeline CV Parser* cắm vào đâu (D37 để chỗ `profile_steps`).

**Decision** (người dùng chốt ba mục đầu ngày 2026-10-26):

- **Module NestJS mới `skills`.** Module này sở hữu `core.skills` và export `SkillCatalogService.search` cho US-2.6, form JD và matching. Nó nghe thẳng `ai.result.CV_PARSE` / `ai.result.JD_ANALYZE` để tạo dòng chờ duyệt. Cách này giao ít nhất một lần và có thử lại.
- **`EMBEDDING_PROVIDER = bge-m3 | hashing`.**
  - Compose mặc định `hashing`: embedding giả, tất định (trigram ký tự băm vào 1024 chiều, model `hashing-v1`), giống `LLM_PROVIDER=fixture`. Worker ghi WARNING khi chạy chế độ này.
  - Muốn dùng `bge-m3` thì đặt biến này trong `deploy/.env` rồi `up --build`. Compose truyền cùng một biến làm build arg của image và env của `ai-worker`. Image mặc định không cài `torch` và `sentence-transformers`. Image `bge-m3` thêm một layer torch bản CPU rồi cài extra `embedding`, đặt `HF_HOME=/models` trên volume `hf-models`. Lần đầu tải khoảng 4,5 GB, vì transformers tải trọng số cả dạng `.bin` lẫn safetensors. Chọn `bge-m3` trên image chưa có extra thì worker dừng lúc khởi động và báo cần build lại.
  - `Settings` của ai-service mặc định `bge-m3` (AD-11). Compose và test e2e đặt `hashing`. Image đặt `ENV EMBEDDING_PROVIDER` theo build arg, nên chạy image mà không truyền biến vẫn dùng đúng thứ đã cài.
  - Mô hình nạp một lần cho mỗi tiến trình trong `on_startup`, rồi tính embedding cho các kỹ năng của danh mục còn thiếu. Ghim `sentence-transformers==6.1.0` (extra `embedding`), `pgvector==0.5.1`, `torch==2.14.1` bản CPU.
- **`group` là enum** `SKILL_GROUPS`: LANGUAGE, FRAMEWORK, DATABASE, CLOUD_DEVOPS, TOOL, TESTING, DATA_AI, METHODOLOGY, SOFT_SKILL, OTHER. DB có CHECK; kỹ năng `APPROVED` bắt buộc có `group`.
- **Khóa so tên** `skillMatchKey` (TS) và `skill_match_key` (Python): NFKC, chữ thường, bỏ khoảng trắng, `.`, `-`, `_`, `/`; giữ `+` và `#`. Bộ ca dùng chung nằm ở `contracts/fixtures/skill-key-cases.json`. Chuẩn hóa theo thứ tự: khớp key với tên chuẩn hoặc alias (`ALIAS`), rồi cosine ≥ `SKILL_MATCH_THRESHOLD` (mặc định 0,85) với kỹ năng gần nhất (`EMBEDDING`), còn lại là `NEW`. Embedding của kỹ năng tính từ `canonical_name`, khóa theo `row_version`. Khi tính bù, vector kỹ năng của phiên bản cũ và của model khác bị xóa, vì index HNSW lọc sau khi quét (LESSONS §24).
- **Hợp đồng**:
  - Phía LLM: `CvExtractedSkill`, `CvExtractedProfile`, giữ nguyên field và mô tả nên schema gửi LLM và khóa fixture không đổi.
  - Phía lưu: `CvSkill = { name, canonical_name | null, match }`, có refine `canonical_name` null đúng khi `NEW`.
  - `CvParseOutput.new_skills` lấy từ `profile_masked` và bỏ tên chứa token che PII (BR-03).
  - JD không thêm field: tên khớp được thay bằng tên chuẩn ngay trong `requirements`. Hai tên cùng quy về một kỹ năng thì giữ bản `must_have`; trong cùng nhóm, giữ bản có trọng số cao hơn. `JdAnalyzeOutput.new_skills` thêm vào output.
  - Quy tắc kỹ năng trùng của `JdRequirements` (`skillKey`, dùng ở form HR và API) so bằng `skillMatchKey`, nên HR không nhập được "React" cùng "React.js".
  - Hồ sơ phân tích trước 0.11.0: migration 0018 thêm `canonical_name: null, match: NEW` vào từng kỹ năng. Các tên này không vào hàng chờ duyệt, và CV không có embedding hồ sơ; US-3.2 tính embedding từ hồ sơ đã xác nhận.
- **Thay `CvParser(profile_steps=…)`** bằng hai phụ thuộc bắt buộc: `skills: SkillNormalizer` (bước 6, trước khi che PII) và `embeddings: ProfileEmbeddings` (bước 8, sau khi kiểm che PII, từ `profile_masked`, upsert `(cv, cv_id, cv_version, model)`). `JdAnalyzer` nhận `skills`.
- **Bảng `core.skills`**:
  - cột `canonical_name` UNIQUE, `name_key` UNIQUE, `aliases text[]`, `alias_keys text[]` (cùng số phần tử, index GIN), `group`, `status`, `merged_into_id`, `suggestion` + `suggestion_model` + `suggestion_prompt_version` (CHECK cùng null);
  - CHECK `MERGED` ⇒ có `merged_into_id`. Chỉ một chiều, vì chỉ `transitionTo` được ghi `status` (AD-8): khi gộp, backend ghi đích trước rồi mới chuyển trạng thái.

  Kỹ năng chờ duyệt giữ tên như CV/JD viết trong `canonical_name`. Dòng đã duyệt, gộp hay từ chối vẫn được giữ, nên key của nó chặn việc đưa cùng tên vào hàng chờ lần nữa. Máy trạng thái `skillMachine`: `PENDING → APPROVED | REJECTED | MERGED`, ba trạng thái sau là trạng thái cuối. Seed 174 kỹ năng IT kèm alias, không có hai cách viết nào của hai kỹ năng khác nhau trùng key.
- **View**: `core.v_ai_skills` (`APPROVED`: `skill_id, canonical_name, aliases, group, version`) và `core.v_ai_skill_candidates` (`PENDING`: `skill_id, name`).
- **`ai.embeddings`**:
  - unique `(owner_type, owner_id, version, model)`, `owner_type` viết thường theo ARCH;
  - mỗi `owner_type` một index HNSW `vector_cosine_ops` một phần;
  - truy vấn ghi `owner_type` dạng hằng trong SQL để planner chọn đúng index.

  Một index chung cộng bộ lọc sẽ quét vector CV trước và có thể trả thiếu kỹ năng. Adapter là `pgvector.psycopg`, đăng ký trong `configure` của pool.
- **Job gợi ý**: kiểu `SKILL_NORMALIZE`, queue `ai.skills.normalize`, agent `skill_normalizer` (`effort: low`), payload `{ job_id, skill_ids[1..50] }`.
  - Agent chỉ đọc các kỹ năng của job còn `PENDING`. Nếu không còn kỹ năng nào thì job FAILED với mã `SKILLS_NOT_PENDING`; backend bỏ qua kết quả FAILED.
  - Guardrail: bỏ gợi ý cho `skill_id` ngoài job và gợi ý lặp lại; `similar_skills` chỉ giữ tên có trong danh mục, ghi theo tên chuẩn. Tên chuẩn LLM gợi ý mà trùng key một kỹ năng có sẵn thì kỹ năng đó được thêm vào `similar_skills`.
- **Backend** (module `skills`):
  - Listener `ai.result.CV_PARSE` / `JD_ANALYZE` bỏ qua tên mà một kỹ năng đã duyệt khớp theo tên hoặc alias, kể cả alias vừa sinh ra do đổi tên lúc duyệt. Lý do: AI Service có thể đọc danh mục trước quyết định mới nhất của ADMIN, và `ON CONFLICT (name_key)` không bắt được alias.
  - Gợi ý: chỉ lưu gợi ý đầu tiên của một kỹ năng còn `PENDING`, không tăng `row_version` (gợi ý chỉ để tham khảo, ADMIN không sửa). Audit `SKILL_PROPOSED`, `SKILL_SUGGESTED` với actor SYSTEM.
  - Không hai kỹ năng nào khớp cùng một key, gồm tên của mọi dòng và alias của kỹ năng đã duyệt. API kiểm điều này bằng TypeScript (`domain/catalogue-keys.ts`), dưới khóa advisory `SKILL_CATALOGUE` (2505): ADMIN giữ khóa exclusive, listener giữ khóa shared. Vi phạm trả 409 `SKILL_NAME_TAKEN`, `details` nêu kỹ năng đang giữ key để ADMIN gộp vào. DB giữ cùng quy tắc (Invariant 11): backend ghi `alias_keys` cùng `aliases`, như `name_key`, và trigger `skills_keys_distinct` (migration 0017) kiểm lúc commit, vì khi gộp, alias của đích được ghi trước `merged_into_id` của nguồn.
  - Duyệt có đổi tên sang key khác thì tên CV/JD viết thành alias. Gộp chỉ nhận đích `APPROVED`, khác chính nó; sai thì trả 422 `TRANSITION_CONDITION_FAILED` / `MERGE_TARGET_NOT_APPROVED`. Đích nhận thêm alias thì tăng `row_version`.
  - `GET /api/skills?query=` so key của câu truy vấn với `name_key` và `alias_keys`. Migration 0016 tính `alias_keys` cho seed bằng SQL tương đương `skillMatchKey`; test kiểm nó khớp kết quả của TypeScript.
  - `GET /api/admin/skills`: kỹ năng chờ duyệt xếp cũ trước như hàng đợi; trạng thái khác xếp quyết định mới trước. Tối đa 500 dòng, chưa phân trang.

- **Ngưỡng 0,85, đo với bge-m3 thật** (test `@slow`, ngày 2026-10-26, 6 cặp cùng kỹ năng và 6 cặp khác kỹ năng trông giống nhau):
  - Không cặp khác kỹ năng nào đạt 0,85. Cao nhất là "Kiểm thử tự động" ~ "Kiểm thử thủ công" (0,847), rồi React ~ React Native (0,807).
  - Biến thể cách viết thì khớp: ReactJS ~ React 0,857, Node JS ~ Node.js 0,903, Postgres SQL ~ PostgreSQL 0,910.
  - Tên Việt ~ Anh và tên có thêm chữ thì không khớp (0,63–0,70; VD "Học máy" ~ "Machine Learning" 0,664).

  Giữ 0,85: hạ xuống 0,80 thì React Native bị gán vào React. Tên không khớp thành kỹ năng mới. ADMIN gộp một lần, từ đó alias bắt được tên này (AC-10).
- **Web** (`/admin/skills`, chỉ ADMIN):
  - Bảng lọc theo trạng thái, mặc định "Chờ duyệt". Duyệt, gộp và từ chối đều dùng `AlertDialog`, vì cả ba đều không hoàn tác được.
  - Dialog duyệt điền sẵn gợi ý của AI. Gặp `SKILL_NAME_TAKEN` mà kỹ năng giữ tên đã được duyệt, dialog cho gộp luôn vào kỹ năng đó.
  - Ô chọn đích khi gộp là ô tìm (`GET /api/skills`, tối đa 6 kết quả) cùng `RadioGroup`. Không dùng combobox của shadcn vì nó cần `@base-ui/react`, nằm ngoài stack.

**Rationale**: Một module sở hữu danh mục tránh vòng import giữa `student`, `company` và `matching`. Chế độ `hashing` giữ được việc khởi động bằng một lệnh `compose up` trên máy dev, như LLM fixture. Enum `group` giúp lọc và hiển thị nhãn tiếng Việt, và ép structured output. Tách hợp đồng phía LLM với phía lưu giữ được các fixture đã ghi của US-2.4. Lấy `new_skills` từ bản đã che thì tên ghi vào `core.skills` và gửi LLM không mang dữ liệu cá nhân.

**Alternatives considered**:
- Đặt danh mục trong `matching` — loại vì `student` và `company` sẽ phải import `matching`.
- Compose tải bge-m3 mặc định — loại vì máy dev cần thêm khoảng 3 GB RAM và lần đầu phải tải khoảng 4,5 GB.
- `group` là chuỗi tự do — loại vì khó lọc và LLM có thể sinh nhóm lạ.
- Thêm field `canonical_name` vào `JdSkillRequirement` — loại vì sửa form HR của US-2.3. Thay tên ngay trong `requirements` là đủ, HR vẫn sửa được.
- Một index HNSW chung cho mọi `owner_type` — loại vì bẫy lọc nói ở trên.
- Bảng khóa riêng (`key` là khóa chính, trỏ tới kỹ năng) để giữ mỗi key cho một kỹ năng — loại vì phải viết lại listener và seed. Trigger trên `alias_keys` đủ cho danh mục vài trăm dòng.

**Impact**:
- `packages/shared`: `contracts/{skills,cv,envelope,jobs,queues}.ts`, `states/skill.ts`.
- `apps/api`: migration 0013–0018, `db/schema/{skills,ai}.ts`, `skillLifecycle`, `AI_RESULT_EVENTS.SKILL_NORMALIZE`, module `modules/skills/`, lỗi `SKILL_NAME_TAKEN`, khóa advisory `SKILL_CATALOGUE`.
- `ai-service`: `app/embedding/`, `app/agents/skill_normalizer/`, prompt `skill_normalizer/v1`, CV Parser, JD Analyzer, `worker.py`, `config.py`.
- `apps/web`: `features/center/skills/`, route `/admin/skills`, primitive `radio-group` (DESIGN §6).
- Triển khai: `ai-service/Dockerfile` (`ARG EMBEDDING_PROVIDER`), compose (`EMBEDDING_PROVIDER`, `SKILL_MATCH_THRESHOLD`, volume `hf-models`), `deploy/.env.example`, `DEPLOY.md`, `docs/SETUP.md`.
- ARCH: *Tech stack*, *Các module*, *Pipeline từng agent*, *Các bảng chính*, *Hàng đợi*, *API architecture*, *Docker Compose*; AGENTS *Mẫu có sẵn*.

**Date**: 2026-10-26 (bổ sung sau review 2026-10-27)
**Version**: 0.11.0

### D40. SV xác nhận hồ sơ năng lực: che PII lại bằng TypeScript, "Sửa lại" tạo phiên bản mới, kỹ năng SV nhập vào hàng chờ duyệt (US-2.6)

**Context**: Story US-2.6 còn để mở các điểm sau:

1. Sau khi SV sửa `profile`, `profile_masked` được tạo lại ở đâu. ARCH chỉ đặt việc che PII ở `ai-service/app/parsing/`; story đề xuất hàm thuần TS và ghi là điểm mơ hồ.
2. "Sửa lại" sau khi đã xác nhận (AC-12). Spec chỉ nói SV cập nhật CV trước hạn thì tạo phiên bản mới; story đề xuất cách không gọi lại AI và ghi phải hỏi.
3. Kỹ năng SV tự nhập ngoài danh mục (AC-3). FR-13 chỉ nói ADMIN duyệt kỹ năng mới "do AI phát hiện".
4. Cách API nhận diện CV. ARCH ghi `PUT /api/cvs/me/profile/confirm`, nhưng một SV có thể có CV ở nhiều đợt, và một bản mới có thể được tải lên trong lúc SV đang sửa bản cũ.

**Decision** (người dùng chốt ba mục đầu ngày 2026-10-27):

- **Che PII lại bằng TypeScript.** `apps/api/src/modules/student/domain/mask-profile.ts` port 1:1 các hàm `mask_text`, `mask_profile`, `find_pii` của `pii.py`. Hai phía cùng chạy bộ ca `packages/shared/contracts/fixtures/pii-mask-cases.json`. Một ca không qua thì sửa code, không sửa fixture. Core Backend giải mã `pii` bằng `pgp_sym_decrypt` trong giao dịch. Che, lưu, chuyển trạng thái và audit nằm trong cùng một giao dịch. Lưu nháp cũng tạo lại `profile_masked`, để `profile_masked` luôn là bản che của `profile`.
- **"Sửa lại" tạo phiên bản mới** (`POST /api/cvs/me/profile/reopen`, chỉ khi đợt còn ở `INTAKE` trước `intake_end`):
  - Chép `file_key`, `file_name`, `profile`, `profile_masked`, `pii` (bytea, không giải mã), `masked_text`, `analysis_source`/`model`/`prompt_version` và `hidden_text_flag` sang version n+1. Không chép mã lỗi.
  - Bản cũ mất `active` (audit `CV_SUPERSEDED`) nhưng vẫn giữ `CONFIRMED`, nên vẫn còn dấu hồ sơ đã xác nhận. Bản mới chèn ở `PENDING_ANALYSIS` rồi `transitionTo('PENDING_CONFIRMATION')` trong cùng giao dịch, nên bảng chuyển trạng thái không đổi.
  - Không phát `cv.submitted`, nên không gửi job AI.
  - Như lần tải CV lên, phiên bản mới cần SV đã đồng ý điều khoản hiện hành của đợt (403 `CONSENT_REQUIRED`), vì nó chép cả `pii`. Bổ sung ở phiên Review.
- **Kỹ năng SV nhập được đưa vào hàng chờ duyệt.** Sau khi commit xác nhận, module `student` gọi hàm công khai của `skills` (`NewSkillsService.proposeFromStudentProfile`). Tên lấy từ `profile_masked`, bỏ tên chứa token che PII, như `new_skills` của CV Parser. Audit `SKILL_PROPOSED` ghi `source: 'CV_PROFILE'`, `jobId: null`. Lỗi ở bước này chỉ ghi log, vì việc xác nhận đã commit.
- **Backend tự chuẩn hóa lại kỹ năng**, không tin `canonical_name`/`match` do client gửi. Tên khớp key với một kỹ năng `APPROVED` thì thành `ALIAS` kèm tên chuẩn. `EMBEDDING` chỉ được giữ khi tên và `canonical_name` y như bản đang lưu. Còn lại là `NEW`.
- **API nhận `cvId` + `rowVersion` trong body**, đường dẫn giữ `/api/cvs/me/profile…` theo ARCH. `GET /api/cvs/me/profile?campaignId=` trả CV `active` của SV trong đợt. CV của người khác trả 404. `rowVersion` lệch trả 409 `ROW_VERSION_CONFLICT`. Mã này cũng áp dụng cho bản vừa bị bản mới thay, vì `deactivate` tăng `row_version`. CV không ở `PENDING_CONFIRMATION` trả 409 `CV_PROFILE_NOT_EDITABLE`.
- **Kiểm giao diện:** như D35, không thêm Vitest hay Testing Library. Form dùng chung schema với API, nên phần kiểm bằng Jest nằm ở `packages/shared`; bố cục và trạng thái được kiểm tay ở 360/768/1024 px.

**Rationale**:

- Hàm thuần TS chạy đồng bộ trong giao dịch xác nhận, nên AC-5 được đáp ứng mà không cần thêm trạng thái trung gian hay job AI. Bộ ca dùng chung giữ hai phía che giống nhau.
- Tạo phiên bản mới giữ được hồ sơ đã xác nhận mà không phải lưu nội dung hồ sơ vào audit (nội dung có thể chứa PII), và dùng lại đúng luồng BR-01 của lần nộp CV.
- Đưa tên SV nhập vào hàng chờ giúp danh mục học được kỹ năng mới; tên đã qua bước che nên không mang dữ liệu cá nhân.
- Có `cvId` trong body thì một bản mới tải lên ở tab khác không bị ghi đè bằng hồ sơ của bản cũ, kể cả khi `row_version` của hai bản trùng nhau.

**Alternatives considered**:
- **Job che PII sang AI Service:** loại vì xác nhận phải chờ kết quả bất đồng bộ (cần trạng thái trung gian hoặc SSE) và không nằm trong một giao dịch.
- **Mở lại chính bản đã xác nhận** (cạnh `CONFIRMED → PENDING_CONFIRMATION`): loại vì mất ảnh chụp hồ sơ đã xác nhận.
- **Chỉ đánh dấu `NEW`, không vào hàng chờ:** loại theo lựa chọn của người dùng.
- **Nhận diện CV theo `campaignId`:** loại vì lý do ở *Rationale*.

**Impact**:
- Không có migration mới. View `core.v_ai_cv_profile_masked` đã chỉ lấy CV `active` ở `CONFIRMED`.
- `packages/shared`: thông báo lỗi tiếng Việt trong `contracts/cv.ts` (JSON Schema không đổi), schema hồ sơ và form trong `schemas/cv.ts`, mã lỗi `CV_PROFILE_NOT_EDITABLE`.
- `apps/api`: module `student` (`mask-profile.ts`, `profile-editing.ts`, `CvProfileService`, controller), module `skills` (`SkillCatalogService.matchKeys`, `NewSkillsService.proposeFromStudentProfile`).
- `apps/web`: màn Hồ sơ hai cột (từ `lg`) hoặc hai tab, primitive `tabs`, thư viện `react-pdf`.
- **Lưu ý cho story sau:**
  - **US-3.2:** embedding hồ sơ do CV Parser tính là bản trước khi SV sửa và được khóa theo `cvs.version`, nên không còn đúng sau khi SV sửa. US-3.2 phải tính lại embedding từ `profile_masked` đã xác nhận.
  - **Xóa dữ liệu khi hết hạn lưu (NFR-2):** sau "Sửa lại", hai phiên bản dùng chung một `file_key`. Chỉ xóa file khi không còn dòng nào tham chiếu.

**Date**: 2026-10-27
**Version**: 0.12.0

---

## Phase 5 — Thực hiện EPIC-3 (2026-10-28)

### D41. Trọng số S_cv trong cấu hình đợt, tiêu chí rỗng chia lại trọng số, GPA thang 4 từ `students.gpa`, đọc chứng chỉ ngoại ngữ bằng code (US-3.1)

**Context**: Story US-3.1 để mở năm điểm và ghi phải hỏi trước khi chốt. Code đã có cũng lệch với spec viết ngày 2026-10-07:

1. **Trọng số wᵢ.** Bảng tham số GĐ0 không có wᵢ. ARCH › *Pipeline từng agent* › Matching (bước 6) lại nói "theo trọng số của JD".
2. **Tiêu chí rỗng.** JD không có kỹ năng bổ trợ hoặc không yêu cầu ngoại ngữ. PRD không nói trọng số của tiêu chí đó đi đâu.
3. **GPA.** `students.gpa` có CHECK 0–10, `StudentProfileInputSchema` cũng cho nhập 0–10. US-1.2 để thang GPA cho story này chốt. Trong khi đó `min_gpa` của JD dùng thang 4 (D35). Đầu ra mẫu của Matching Agent ở PRD còn có `education.gpa_4` do LLM trích.
4. **Ngoại ngữ bắt buộc.** `required_languages` của JD là chuỗi tự do, ví dụ `"Tiếng Anh (TOEIC 500)"`. Phía SV, ngoại ngữ và chứng chỉ trong hồ sơ cũng là chuỗi tự do. Theo Nguyên tắc 2, không được dùng LLM cho điều kiện cứng.
5. **Năm học.** JD có `min_study_year` (năm học tối thiểu), không có danh sách năm cho phép. Bảng `students` chỉ có `cohort`.

**Decision** (người dùng chốt bốn mục đầu ngày 2026-10-28):

- **Trọng số nằm trong `campaigns.config`**, gồm 5 khóa phẳng: `scv_weight_must_have`, `scv_weight_nice_to_have`, `scv_weight_project`, `scv_weight_education`, `scv_weight_language`.
  - Giá trị là phân số 0–1, tối đa 2 số lẻ, như α/β. Mặc định 0,40 / 0,15 / 0,20 / 0,15 / 0,10.
  - Tổng phải bằng 1 (so dạng ×100). Lỗi gắn vào ô cuối và vẫn hiện khi ô khác cũng lỗi (LESSONS §10).
  - Form tạo đợt có thêm 5 ô. Như các tham số khác, trọng số bị khóa sau `DRAFT` (D27).
  - Chưa có trọng số riêng cho từng JD.
  - Dùng khóa phẳng chứ không lồng `scv_weights`, vì phần gộp patch, `lockedFieldChanges` (so `!==`) và `PARAMETER_FIELDS` của US-1.4 chỉ xử lý được giá trị số.
- **Tiêu chí rỗng được chia lại trọng số theo tỷ lệ**: `S_cv = Σ wᵢ·sᵢ / Σ wᵢ`, chỉ tính trên các tiêu chí còn dùng được.
  - Một tiêu chí là rỗng khi nhóm kỹ năng của JD không có kỹ năng nào, khi tổng trọng số kỹ năng bằng 0, hoặc khi JD không có `required_languages`.
  - Tổng trọng số còn lại bằng 0 thì `scvX100 = 0`.
- **GPA lấy từ `students.gpa`, thang 4**:
  - quy về thang 100 bằng `gpa × 25`;
  - siết CHECK của DB và schema nhập về 0–4;
  - `MatchCriteria.education` chỉ còn `major_match` (`EXACT` / `RELATED` / `OTHER`), không có `gpa_4`.
  - SV chưa có GPA: nếu JD có `min_gpa` thì không đủ điều kiện, mã `GPA_MISSING`; ở tiêu chí học vấn, phần GPA tính 0.
- **Ngoại ngữ bắt buộc do code đọc ở cả hai phía** (`matching/domain/language-requirement.ts`):
  - Yêu cầu có chứng chỉ thì SV phải có chứng chỉ **cùng loại** với điểm hoặc bậc ≥ yêu cầu. Các loại đọc được: TOEIC, IELTS, TOEFL iBT, JLPT, TOPIK, HSK, VSTEP/CEFR.
  - Yêu cầu chỉ nêu tên ngôn ngữ thì SV phải có ngôn ngữ đó.
  - Yêu cầu không đọc được thì so chuỗi đã chuẩn hóa.
  - Chưa quy đổi giữa các loại chứng chỉ.
- **Năm học** (theo đề xuất của story): application layer của US-3.2 suy ra `yearOfStudy` từ `cohort`; quy tắc suy ra chốt ở US-3.2. JD có `min_study_year` mà SV không có `yearOfStudy` thì trả `YEAR_MISSING`.
- **Số học:**
  - S_cv tính bằng phân số `bigint`, làm tròn half-up một lần ở bước cuối, trả `scvX100`.
  - Trọng số tiêu chí tính theo phần vạn. Trọng số kỹ năng của JD làm tròn đến phần trăm.
  - LLM bỏ sót kỹ năng nào của JD thì kỹ năng đó tính `NOT_MET`. Kỹ năng LLM trả thừa bị bỏ qua.
  - Shortlist hòa điểm thì sắp theo `jdId` tăng dần.
- **Mã lý do không đủ điều kiện:** `MAJOR_NOT_ALLOWED`, `MAJOR_MISSING`, `YEAR_BELOW_MIN`, `YEAR_MISSING`, `GPA_BELOW_MIN`, `GPA_MISSING`, `LANGUAGE_NOT_MET`. Mỗi lý do có `required` và `actual`.

**Rationale**:

- Trọng số ở cấp đợt thì mọi JD trong đợt chấm cùng một thước đo, nên S_cv giữa các JD so được với nhau. Cách này cũng khớp với θ_cv và α/β đã nằm ở cấp đợt. Không có ô trên form thì Trung tâm không đổi được trọng số, và AC-6 (đổi trọng số không gọi lại LLM) không dùng được trên thực tế.
- Chia lại theo tỷ lệ giữ thang 0–100 cho mọi JD. Cho tiêu chí rỗng 0 điểm thì JD không có kỹ năng bổ trợ bị giới hạn ở 85, còn cho 100 điểm thì JD ít yêu cầu được điểm cao một cách vô lý.
- GPA học vụ do trường cấp và Trung tâm kiểm. Số LLM đọc từ CV là số SV tự khai. Dùng thang 4 thì so thẳng được với `min_gpa` mà không cần bảng quy đổi.
- Đọc chứng chỉ bằng code thì kết quả tất định và giải thích được. Chỉ so cùng loại để tránh phải chốt một bảng quy đổi TOEIC ↔ IELTS mà spec chưa có.

**Alternatives considered**:
- **Trọng số theo từng JD (theo chữ ARCH bước 6):** loại vì phải đổi `JdRequirements`, form HR và sinh lại Pydantic, và S_cv giữa các JD không còn cùng thước đo.
- **Khóa lồng nhau `scv_weights` (đề xuất của story):** loại vì phải sửa phần gộp patch, so khóa và form của US-1.4.
- **Tiêu chí rỗng tính 0 hoặc 100 điểm:** loại, lý do ở trên.
- **GPA thang 10 có bảng quy đổi, hoặc GPA do LLM trích:** loại; cách thứ nhất thêm một bước làm tròn và một bảng cần chốt, cách thứ hai dùng số chưa được kiểm.
- **Chỉ kiểm tên ngôn ngữ, để mức điểm cho LLM chấm:** loại vì khi đó "TOEIC 550" không còn là điều kiện cứng.

**Impact**:
- `packages/shared`:
  - mới: `contracts/matching.ts` (`MatchCriteria`, đăng ký trong `CONTRACTS`) và `schemas/matching.ts` (`HardFilterFacts`, `IneligibleReason`);
  - `schemas/campaign.ts`: 5 khóa trọng số, kiểm tổng;
  - `schemas/auth.ts`: GPA 0–4.
- `apps/api`:
  - `modules/matching/domain/` (hàm thuần; NestJS module để US-3.2 tạo);
  - migration `0019`: CHECK `students_gpa_check` 0–4;
  - devDependency `fast-check`.
- `apps/web`: form và trang chi tiết đợt có thêm 5 trọng số; sinh lại `openapi.json` và `schema.d.ts`.
- Story liên quan:
  - US-3.2 dựng `HardFilterFacts` từ `students` cùng hồ sơ đã xác nhận, chốt quy tắc suy ra năm học, và sinh Pydantic cho `MatchCriteria`;
  - US-4.4 dùng cùng cách làm tròn half-up;
  - US-1.2 Dev notes: thang GPA đã chốt.

**Date**: 2026-10-28
**Version**: 0.13.0

### D42. Khớp kỹ năng, ngoại ngữ và ngành bằng code theo taxonomy vùng/họ/kéo theo; LLM chỉ chấm dự án và viết nhận xét (revision of D2, D11, D41)

**Context**: Theo PRD › *S_cv* và US-3.2 (chưa làm), Matching Agent trả verdict cho từng kỹ năng, ngoại ngữ, mức khớp ngành và điểm dự án; code chỉ cộng S_cv (D2, US-3.1). Ngày 2026-11-02 người dùng yêu cầu:

1. Parse kỹ từng kỹ năng ở CV và JD, rồi khớp kỹ năng giữa hai bên bằng code, không dùng LLM.
2. Kỹ năng mềm và ngoại ngữ có cách quy đổi chuẩn để kết luận chắc chắn CV có phù hợp JD hay không.
3. Có "vùng kỹ năng" hỗ trợ matching.

Code hiện có chưa đủ cho việc này:

- Danh mục kỹ năng (D39) chỉ chuẩn hóa tên. Danh mục không biết kỹ năng nào thay được cho nhau (MySQL ↔ PostgreSQL) hay kéo theo nhau (Spring Boot ⇒ Java).
- Embedding không thay được quan hệ đó. D39 đo với bge-m3: React ~ React Native đạt 0,807, "Học máy" ~ "Machine Learning" chỉ 0,664.
- Hồ sơ CV có `skills[]`, `projects[].technologies`, `description` và mốc thời gian, nhưng chưa nơi nào quy ra mức độ để so với mức Cơ bản / Khá / Thành thạo mà JD yêu cầu.
- Ngoại ngữ chỉ so chứng chỉ cùng loại (D41). Yêu cầu "TOEIC 550" loại SV có IELTS 6.5.

**Decision** (người dùng chốt bốn điểm ngày 2026-11-02):

- **Ai chấm tiêu chí nào** (sửa D2 ở phần tiêu chí):

  | Tiêu chí S_cv | Ai chấm |
  |---|---|
  | Kỹ năng bắt buộc, kỹ năng bổ trợ (gồm kỹ năng mềm) | Code |
  | Ngoại ngữ | Code |
  | Mức khớp ngành | Code |
  | Dự án / kinh nghiệm (rubric 0–4) | LLM |
  | Nhận xét, điểm mạnh, gợi ý cải thiện | LLM |

  Nguyên tắc của D2 giữ nguyên: LLM không ra quyết định và không tính điểm tổng. Công thức `computeScv` và trọng số của D41 không đổi.
- **Taxonomy ba tầng, lưu trong DB cùng danh mục** (không để trong file code, theo lựa chọn của người dùng):
  - `group` (D39) giữ nghĩa *loại* kỹ năng: ngôn ngữ, framework, CSDL…
  - **Vùng** (`SKILL_ZONES`, enum ở `packages/shared`) là *lĩnh vực công việc*: `FOUNDATION`, `BACKEND`, `FRONTEND`, `MOBILE`, `DATABASE`, `DATA_AI`, `DEVOPS_CLOUD`, `TESTING_QA`, `BUSINESS_ANALYSIS`, `PROCESS`, `SOFT_SKILL`. Ngoại ngữ không nằm trong danh mục.
  - **Họ** (`SKILL_FAMILIES`, enum, mỗi họ thuộc đúng một vùng) là nhóm kỹ năng *thay thế được cho nhau*, ví dụ `RELATIONAL_DB` {MySQL, PostgreSQL, SQL Server, Oracle}, `SPA_FRAMEWORK` {React, Vue, Angular}. Cột `core.skills.family` nullable, vì có kỹ năng không có kỹ năng thay thế.
  - **Kéo theo**: bảng `core.skill_implications(skill_id, implied_skill_id)`, khóa ngoại hai đầu, khóa chính là cặp, CHECK hai đầu khác nhau. Ví dụ Spring Boot ⇒ Java, Next.js ⇒ React ⇒ JavaScript.
  - Đồ thị kéo theo không được có chu trình. TypeScript kiểm điều này dưới khóa advisory `SKILL_CATALOGUE` (D39).
  - ADMIN chọn họ và kéo theo khi duyệt kỹ năng mới, và sửa được cho kỹ năng đã duyệt. Module `skills` export `SkillCatalogService.taxonomy()` cho `matching`.
  - Kỹ năng mềm: mỗi họ của vùng `SOFT_SKILL` là một **năng lực chuẩn** (COMMUNICATION, TEAMWORK, LEADERSHIP…). Tên tự do ở CV và JD được quy về năng lực chuẩn qua alias và các bước chuẩn hóa của D39.
- **Bậc bằng chứng** (`matching-rules/v1`, hàm TS thuần trong `matching/domain/`, chỉ đọc `profile_masked`):

  | Bậc | Điều kiện (ngưỡng là đề xuất) | Đáp ứng mức JD |
  |---|---|---|
  | T0 | Không có | – |
  | T1 Đã nêu | Chỉ có ở mục kỹ năng | Chưa đáp ứng mức nào |
  | T2 Đã dùng | 1 dự án, kinh nghiệm hoặc chứng chỉ | `BASIC` |
  | T3 Dùng nhiều | ≥ 2 dự án/kinh nghiệm, hoặc tổng ≥ 6 tháng | `INTERMEDIATE` |
  | T4 Thành thạo | Kinh nghiệm làm việc/thực tập dùng kỹ năng đó ≥ 6 tháng, hoặc ≥ 3 nguồn và ≥ 12 tháng | `ADVANCED` |

  Kỹ năng mềm lấy bậc từ một bộ tín hiệu có phiên bản theo năng lực, ví dụ "trưởng nhóm" cho LEADERSHIP, "hackathon" cho PROBLEM_SOLVING: chỉ tự khai là T1; 1, 2 hoặc ≥ 3 tín hiệu từ các mục khác nhau là T2, T3, T4. Thời lượng đọc từ mốc thời gian của CV; "hiện tại" tính theo `intake_end` của đợt để kết quả tất định.
- **Luật khớp**:
  - Kỹ năng đúng tên hoặc được kéo theo: bậc ≥ mức JD thì `MET`; từ T1 tới dưới mức JD thì `PARTIAL`.
  - Không có kỹ năng đó nhưng một kỹ năng cùng họ đạt ≥ T2 thì `PARTIAL`.
  - Còn lại là `NOT_MET`.

  Luật này khớp định nghĩa "Một phần" của PRD (nêu mà không có minh chứng, hoặc thấp hơn mức yêu cầu). Mỗi verdict lưu `match_kind` (`EXACT`, `IMPLIED`, `FAMILY`, `NONE`), bậc, kỹ năng trung gian (`via`) và các nguồn. `evidence` là chuỗi chép từ trường của CV, nên luôn có thật.
- **Vùng** không thành tiêu chí S_cv mới. Code tính độ phủ theo vùng (JD cần gì, CV có gì) để giải thích và gợi ý.
- **Ngoại ngữ, bảng `language-cefr/v1`** theo ngưỡng chính thức của tổ chức thi (ETS cho TOEIC và TOEFL, IELTS, VSTEP bậc 1–6). Số cụ thể chốt ở US-3.6 sau khi đối chiếu nguồn.
  - Hai chứng chỉ cùng loại thì so điểm gốc như D41. Khác loại nhưng cùng ngôn ngữ thì quy cả hai về CEFR rồi so. Luật này áp dụng cho cả điều kiện cứng lẫn điểm (sửa D41).
  - JLPT, TOPIK, HSK vẫn chỉ so cùng loại.
  - JD có thêm `preferred_languages[]`: ngoại ngữ ưu tiên, không phải điều kiện cứng.
  - Tiêu chí ngoại ngữ do code tính trên các mục `required` ∪ `preferred`. Mục bắt buộc mà SV đạt hoặc vượt là `MET`. Mục ưu tiên: thiếu một bậc CEFR hoặc có ngôn ngữ mà không có chứng chỉ là `PARTIAL`.
- **Mức khớp ngành**: JD có `majors` thì cặp đã qua điều kiện cứng là `EXACT`. JD không nêu ngành thì tra bảng nhóm ngành × `position_group`. Ngành không nhận ra thì `OTHER`, kèm cờ `major_unrecognized`.
- **Lọc sơ bộ top-M** xếp theo `skill_fit` thay cho cosine của bge-m3 (sửa D11 ở GĐ3). `skill_fit` là điểm hai nhóm kỹ năng do code tính. Embedding vẫn dùng để chuẩn hóa tên kỹ năng (D39) và cho ngân hàng câu hỏi.
- **Lưu kết quả**:
  - Backend tính phần của code cho mọi cặp đạt điều kiện cứng, rồi lưu `match_results` với `criteria` phần code, `skill_fit`, `rules_version`; `s_cv` để null.
  - Backend chỉ gửi các cặp top-M sang Matching Agent. Cặp ngoài top-M có `skipped_by_prefilter`.
  - Agent trả `MatchAssessment` (`project_relevance` có `evidence` được kiểm RapidFuzz ≥ 85, cùng `strengths`, `suggestions`, `summary`). Backend ghép vào rồi gọi `computeScv`.
  - `rules_version` cho luật code đóng vai trò như `prompt_version` cho LLM (Nguyên tắc 12).

**Rationale**:

- Verdict kỹ năng do code tính thì tất định, cùng đầu vào cho cùng kết quả. Khi SV phúc khảo, hệ thống chỉ ra được bằng chứng nằm ở dự án nào, khớp kiểu nào và bậc mấy. Kết quả không phụ thuộc phiên bản model.
- Mọi bằng chứng là trường có thật của CV. Rủi ro "ảo giác" chỉ còn ở tiêu chí dự án, nơi trích dẫn vẫn được kiểm.
- Khung bậc cho JD, form HR và code một thang chung. "Một phần" được định nghĩa bằng dữ liệu, không bằng cảm nhận của model.
- Họ và quan hệ kéo theo do người duyệt nên giải thích được trước hội đồng. Đổi một quan hệ không phải sửa code hay gọi lại LLM.
- Quy đổi về CEFR theo bảng chính thức thì một SV có IELTS không bị loại khỏi JD yêu cầu TOEIC.
- Xếp top-M bằng `skill_fit` dùng cùng thước đo với S_cv và không phụ thuộc chế độ `hashing` của embedding trên máy dev.
- Phần cần hiểu ngôn ngữ (mức liên quan và độ phức tạp của dự án, nhận xét tiếng Việt) vẫn để LLM.

**Alternatives considered**:
- **Code chấm cả 5 tiêu chí, LLM chỉ viết lời:** người dùng không chọn. Rubric dự án cần đọc mô tả dự án.
- **Bỏ hẳn LLM ở GĐ3:** người dùng không chọn.
- **Dùng cosine embedding làm độ gần giữa hai kỹ năng:** loại vì số đo của D39 ở trên, và vì chế độ `hashing` cho cosine vô nghĩa.
- **Taxonomy trong file code có phiên bản:** người dùng không chọn. Kỹ năng ADMIN mới duyệt sẽ không có họ cho tới khi sửa code.
- **Bảng quy đổi ngoại ngữ của Bộ GD&ĐT, hoặc cho Trung tâm chọn bảng theo đợt:** người dùng chọn bảng của tổ chức thi.
- **Biến vùng thành tiêu chí S_cv thứ sáu:** loại vì phải đổi trọng số đã chốt ở D41, trong khi họ và kéo theo đã đưa phần liên quan vào verdict.

**Impact**:
- Story mới: US-2.7 (taxonomy, EPIC-2), US-3.5 (bậc bằng chứng và khớp kỹ năng, EPIC-3), US-3.6 (CEFR và mức khớp ngành, EPIC-3). Ba story nằm ở T5–T6, trước US-3.2. Lộ trình thành 40 story, khoảng 233 điểm.
- Story refresh: US-3.2 (LLM chỉ chấm dự án, `MatchAssessment`, top-M theo `skill_fit`, lưu hai bước), US-3.3 (giải thích theo kiểu khớp, bậc và vùng), US-6.3 (so verdict code với nhãn chuyên gia). US-3.1 giữ nguyên; phần ngoại ngữ của nó được sửa ở US-3.6.
- PRD: GĐ1, GĐ3, *S_cv* (cột "Ai chấm", khung bậc, vùng và họ, kỹ năng mềm, CEFR, ngành, đầu ra mẫu), *Kiến trúc AI Agent*, guardrails, FR-14, FR-39, FR-40, Glossary, *Epics & User Stories*.
- ARCH:
  - *Các module*, *Pipeline từng agent* › Matching, *Bản đồ sử dụng LLM*, *Những chỗ cố ý KHÔNG dùng LLM*;
  - *Các bảng chính* (`skills.family`, `skill_implications`, `match_results`);
  - *Luồng chấm phù hợp hàng loạt*, *Tối ưu chi phí*, *Ước tính chi phí*;
  - AD-2 (ghi chú), AD-15 mới.
- AGENTS: Nguyên tắc 2 và 5, số story.

**Date**: 2026-11-02
**Version**: 0.13.1

### D43. Taxonomy kỹ năng: 15 vùng, 70 họ, họ `FOREIGN_LANGUAGE`, bỏ chuyển cạnh khi gộp, mã lỗi và giới hạn kéo theo (US-2.7) (revision of D42)

**Context**: Phiên Plan của US-2.7 xếp 174 kỹ năng seed của D39 vào taxonomy của D42 và gặp bốn chỗ spec chưa khớp:

- Có kỹ năng không thuộc vùng nào trong 11 vùng của D42: Computer Networks, Information Security, Embedded Systems, IoT, Unity, Blockchain.
- English và Japanese nằm trong danh mục (nhóm `OTHER`), trong khi D42 ghi "ngoại ngữ không nằm trong danh mục".
- Story ước khoảng 40 họ. Nếu giữ đúng nghĩa "thay được cho nhau" thì số họ lớn hơn.
- AC-7 đòi chuyển cạnh kéo theo khi gộp kỹ năng X vào Y. Theo D39, chỉ kỹ năng `PENDING` gộp được (`APPROVED` là trạng thái cuối), và kỹ năng `PENDING` không có cạnh.

**Decision** (người dùng chốt ngày 2026-11-02):

- **15 vùng** (sửa D42): thêm `SECURITY_NETWORK`, `EMBEDDED_IOT`, `GAME_DEV`, `BLOCKCHAIN`. Thứ tự enum: `FOUNDATION`, `BACKEND`, `FRONTEND`, `MOBILE`, `DATABASE`, `DATA_AI`, `DEVOPS_CLOUD`, `TESTING_QA`, `BUSINESS_ANALYSIS`, `PROCESS`, `SECURITY_NETWORK`, `EMBEDDED_IOT`, `GAME_DEV`, `BLOCKCHAIN`, `SOFT_SKILL`.
- **English, Japanese** vào họ `FOREIGN_LANGUAGE` (vùng `FOUNDATION`). Hệ quả cho US-3.5, US-3.6: theo luật khớp của D42, hai ngoại ngữ này thay được cho nhau ở bước khớp kỹ năng. Story nào làm luật khớp thì quyết có loại họ này ra hay không, vì ngoại ngữ đã có tiêu chí riêng.
- **Họ rộng vừa**: 70 họ, gồm 58 họ kỹ thuật và 12 năng lực mềm. Một họ chỉ gồm các kỹ năng thay được cho nhau, nên có họ một phần tử (`ALGORITHMS`, `ORM`, `WEB_SERVER`…).
- **Seed** (migration `0021_skill_taxonomy_seed`): gán họ cho 174 kỹ năng có sẵn; thêm 5 kỹ năng mềm (Proactiveness, Responsibility, Adaptability, Stress Tolerance, Attention to Detail) kèm alias tiếng Việt và alias "Ham học hỏi" cho Self-learning; 81 cạnh kéo theo. Chỉ thêm cạnh chắc chắn đúng: không có React Native ⇒ React, LLM ⇒ NLP, Gradle ⇒ Java. Migration `RAISE` khi số dòng khác 174 hoặc 81.
- **Bỏ AC-7**: gộp kỹ năng không chuyển cạnh. Story nào sau này cho gộp kỹ năng `APPROVED` thì story đó lo chuyển cạnh.
- **Lỗi và giới hạn**:
  - `SKILL_IMPLICATION_CYCLE` (422): `details.path` là danh sách `{id, canonicalName}` đi từ A về lại A. Kéo theo chính mình cũng là chu trình, đường đi `[A, A]`.
  - `SKILL_NOT_APPROVED` (422, `details.skillIds`): sửa taxonomy của kỹ năng chưa duyệt, hoặc kéo theo trỏ tới kỹ năng chưa duyệt.
  - Mỗi kỹ năng kéo theo trực tiếp tối đa 5 kỹ năng (`MAX_IMPLIED_SKILLS`), áp cho cả duyệt lẫn sửa.
  - Họ không hợp nhóm (nhóm `SOFT_SKILL` ⇔ họ thuộc vùng `SOFT_SKILL`) trả `400 VALIDATION_FAILED` ở trường `family`. DB có CHECK tương ứng.
- Sửa taxonomy làm tăng `row_version` của kỹ năng; lưu lại đúng họ và kéo theo đang có thì không ghi gì. PATCH thay cả hai trường nên phải gửi cả hai. `SkillTaxonomyEntry` đặt ở `packages/shared/contracts/skills.ts`, để `matching/domain` dùng mà không import module `skills`.
- **Ràng buộc DB** (Nguyên tắc 11, chốt ở phiên Review): trigger `skill_implications_valid` (migration `0022`, chạy lúc commit) chặn cạnh có đầu chưa `APPROVED` và cạnh tạo chu trình. API kiểm trước, dưới khóa `SKILL_CATALOGUE`; trigger chặn mọi đường ghi khác, như `skills_keys_distinct` của D39.

**Rationale**:

- Không có vùng riêng thì sáu kỹ năng trên phải nhét vào vùng sai, làm sai độ phủ theo vùng của US-3.3.
- Xóa English, Japanese khỏi danh mục sẽ làm hỏng hồ sơ CV đã chuẩn hóa theo D39. Để họ riêng thì vẫn tách được khỏi kỹ năng kỹ thuật khi khớp.
- Họ hẹp giữ đúng nghĩa "thay được": PostgreSQL thay MySQL được, nhưng SQL không thay MongoDB.
- Code xử lý một trường hợp không thể xảy ra (gộp kỹ năng có cạnh) chỉ thêm đường chạy không có test thật.
- Giới hạn 5 kéo theo giữ cạnh ở mức "chắc chắn"; seed lớn nhất là 2.

**Alternatives considered**:
- **Dồn sáu kỹ năng vào `FOUNDATION`:** người dùng không chọn.
- **Bỏ English, Japanese khỏi taxonomy (họ null):** người dùng không chọn; kỹ năng không có họ thì không có vùng.
- **Họ rộng (~40 họ, ví dụ gộp SQL với RDBMS):** người dùng không chọn.
- **Giữ AC-7 và cho gộp kỹ năng `APPROVED`:** phải sửa máy trạng thái của D39, ngoài phạm vi story.

**Impact**:
- US-2.7: *Story refresh* (AC-1, AC-3, bỏ AC-7).
- `packages/shared`: `SKILL_ZONES`, `SKILL_FAMILIES`, `FAMILY_ZONE`, hai mã lỗi mới.
- PRD › *Vùng và họ kỹ năng* và ARCH › *Các bảng chính* cập nhật danh sách vùng ở phiên Doc gate của US-2.7.

**Date**: 2026-11-02
**Version**: 0.13.1

### D44. Khung bậc bằng chứng của `matching-rules/v1`: thời gian chỉ đọc ở mục kinh nghiệm, luật khớp và quét văn bản (US-3.5) (revision of D42)

**Context**: Phiên Plan của US-3.5 xét bốn điểm story để mở (ngưỡng T3/T4, mốc chỉ có năm, chứng chỉ, danh sách từ thông dụng) và điểm D43 để lại cho story làm luật khớp: họ `FOREIGN_LANGUAGE` có đi qua luật cùng họ không. Khung bậc của D42 cộng thời gian của cả dự án lẫn kinh nghiệm ("tổng ≥ 6 tháng"; "≥ 3 nguồn và ≥ 12 tháng"). Người dùng không đồng ý: dự án không phải kinh nghiệm, và kinh nghiệm chỉ thể hiện ở mục Experience, với thời gian CV ghi.

**Decision** (người dùng chốt ngày 2026-11-02):

- **Khung bậc** (sửa D42):

  | Bậc | Điều kiện | Đáp ứng mức JD |
  |---|---|---|
  | T0 | Không có | – |
  | T1 Đã nêu | Chỉ có ở mục kỹ năng | Chưa đáp ứng mức nào |
  | T2 Đã dùng | ≥ 1 nguồn: dự án, kinh nghiệm hoặc chứng chỉ | `BASIC` |
  | T3 Dùng nhiều | ≥ 2 nguồn dự án/kinh nghiệm | `INTERMEDIATE` |
  | T4 Thành thạo | Các mục kinh nghiệm có dùng kỹ năng, tổng ≥ 6 tháng | `ADVANCED` |

  - **Thời gian chỉ đọc ở mục kinh nghiệm** (`experience[].start/end`). Dự án chỉ được đếm là nguồn; mốc thời gian của dự án và học vấn không được đọc. Bỏ vế "hoặc tổng ≥ 6 tháng" của T3, vì khi chỉ tính tháng kinh nghiệm thì vế này trùng T4. Bỏ vế "≥ 3 nguồn và ≥ 12 tháng" của T4.
  - Một mục CV là một nguồn: dự án ghi cả Java lẫn Spring Boot chỉ là một nguồn khi tính bậc của Java. Mục kỹ năng chỉ cho T1, không đếm là nguồn.
  - Chứng chỉ là nguồn cho T2, không đếm vào "≥ 2 nguồn dự án/kinh nghiệm", nên chứng chỉ chỉ đưa kỹ năng lên tối đa T2. Mọi chứng chỉ đều được quét tên, không chia IT hay không IT.
  - Mục kinh nghiệm gồm cả vai trò ở CLB, tổ chức (prompt `cv_parser`), vì schema không tách loại kinh nghiệm.
- **Thời lượng**: đếm tháng cả hai đầu (06/2024 – 08/2024 là 3 tháng). Hai mục chồng thời gian chỉ tính một lần (hợp các khoảng). Mốc chỉ có năm lấy tháng 6 cho cả mốc đầu lẫn mốc cuối. Năm hai chữ số ("06/23") là năm của thế kỷ này. "Hiện tại" và mốc cuối sau hạn nộp CV đều cắt ở tháng của `intake_end` (giờ Việt Nam). Mục thiếu mốc hoặc có mốc không đọc được vẫn là một nguồn, chỉ không góp tháng.
- **Luật khớp**:
  - `EXACT` khi chính kỹ năng có nguồn; bậc tính trên hợp nguồn của nó và mọi kỹ năng kéo theo nó.
  - `IMPLIED` khi chỉ kỹ năng kéo theo nó có nguồn. `via` là kỹ năng kéo theo **mà CV có nêu** có bậc cao nhất, hòa thì lấy `skill_id` nhỏ nhất. Kỹ năng ở giữa chuỗi không được chọn: CV chỉ có NestJS thì JavaScript khớp qua NestJS, không qua TypeScript.
  - `FAMILY`: `via` là kỹ năng cùng họ có bậc cao nhất (≥ T2), hòa thì lấy `skill_id` nhỏ nhất. `tier` của verdict là bậc của `via`. FAMILY chỉ cho `PARTIAL`.
  - **Họ `FOREIGN_LANGUAGE` không áp luật cùng họ**: English không thay được Japanese, và ngoại ngữ đã có tiêu chí riêng (US-3.6). EXACT/IMPLIED vẫn áp dụng.
  - Kỹ năng JD ngoài danh mục chỉ so key với `technologies` và với tên ở mục kỹ năng mà danh mục chưa có, kể cả khi CV Parser đã gắn tên đó vào một kỹ năng của danh mục ("Spring MVC" → Spring Framework). Không quét văn bản tự do.
  - Hợp đồng `MatchSkillVerdict` kiểm sự nhất quán: `NOT_MET` ⇔ `NONE` ⇔ bậc 0; FAMILY chỉ đi với `PARTIAL`; `MET`/`PARTIAL` có ít nhất một nguồn.
- **Quét văn bản tự do**: n-gram 1–8 từ, ưu tiên cụm dài nhất, các cụm không chồng nhau, nên "React Native" không đếm thêm React. Tiếng Việt mỗi từ một âm tiết, nên tên trong danh mục dài: "Cấu trúc dữ liệu và giải thuật" có 7 từ. N-gram không vượt qua dấu hết câu hay chỗ xuống dòng ("Java. Script" không thành JavaScript). Key dưới 3 ký tự và key trong `COMMON_WORD_KEYS` chỉ khớp qua `skills` và `technologies`. Danh sách từ thông dụng: go, r, c, swift, rust, dart, spring, express, flask, next, nest, unity, spark, hive, excel, word, access, teams, ruby, rails, net, less, make. Review code thêm các alias trong seed cũng là từ thường gặp: rest, node, shell, oracle, solid, networking, statistics, "thống kê" ("chức năng thống kê doanh thu", "chứng chỉ Oracle Certified Java").
- **Kỹ năng mềm** không đi qua bước quét n-gram. Nếu quét, câu "làm việc nhóm" trong mô tả sẽ thành nguồn T2. Bậc kỹ năng mềm lấy từ mục kỹ năng (T1) và bộ tín hiệu `soft-skill-signals/v1` theo năng lực (T2–T4).

**Rationale**:

- Thời gian của dự án học tập là thời gian *học*, không phải thời gian *làm việc*. Cộng tháng của ba đồ án thành "Thành thạo" sẽ đặt SV chưa đi làm ngang người đã thực tập 6 tháng.
- Đếm theo mục CV, không theo từng lần nhắc tên, thì ghi một công nghệ nhiều lần trong cùng một dự án không làm tăng bậc.
- Mốc tháng 6 không cộng dư thời gian cho CV ghi mơ hồ.
- Không quét kỹ năng mềm và từ thông dụng trong văn bản tự do để tránh khớp nhầm ("Go to market", "làm việc với trưởng nhóm").

**Alternatives considered**:
- **Giữ khung bậc của D42 (tháng của dự án và kinh nghiệm cộng chung):** người dùng không chọn.
- **Mốc chỉ có năm lấy tháng 1 cho mốc đầu và tháng 12 cho mốc cuối:** "2024 – 2024" thành 12 tháng; người dùng không chọn.
- **Chứng chỉ tính như dự án ở mọi ngưỡng:** người dùng không chọn.
- **Giữ luật cùng họ cho `FOREIGN_LANGUAGE`:** người dùng không chọn.

**Impact**:
- US-3.5: *Story refresh* (AC-1, AC-4, đường dẫn test AC-14).
- PRD › *Khung quy đổi mức bằng chứng* (T3, T4, câu về thời lượng): sửa ở phiên Doc gate của US-3.5.
- US-3.3 giải thích bậc theo bảng trên.
- US-3.6: mục `languages` của CV chưa phải nguồn của kỹ năng họ `FOREIGN_LANGUAGE`. JD ghi "Tiếng Anh" ở kỹ năng thay vì ở ngoại ngữ thì kỹ năng đó chỉ khớp qua mục kỹ năng, dự án, kinh nghiệm, chứng chỉ.

**Date**: 2026-11-02
**Version**: 0.15.0

### D45. Bảng `language-cefr/v1`, hai thang TOEFL iBT, điểm tiêu chí ngoại ngữ, 7 nhóm ngành, bộ đọc ngôn ngữ ở `packages/shared` (US-3.6) (revision of D42)

**Context**: US-3.6 để mở bốn điểm cần hỏi khi bắt đầu: số ngưỡng CEFR sau khi đối chiếu nguồn, cách quy các mục ngoại ngữ ra verdict, danh sách nhóm ngành, và Cambridge. Khi đối chiếu nguồn ngày 2026-11-03, phiên Plan gặp thêm hai chỗ lệch:

- ETS đổi TOEFL iBT sang thang band 1–6 (bước 0,5) từ 21/01/2026. Thang 0–120 chỉ còn trên phiếu điểm trong hai năm chuyển tiếp.
- Tài liệu TOEFL ITP mới của ETS cho số khác đề xuất của story. Ngưỡng B1 của TOEFL iBT theo báo cáo ETS 04/2026 cũng khác (44 thay vì 42).

AC-4 đòi một ngôn ngữ không nằm ở cả `required_languages` lẫn `preferred_languages`. "Tiếng Anh (TOEIC 550)" và "IELTS 7.0" là cùng ngôn ngữ, nên phải so theo ngôn ngữ. Nhưng bộ đọc ngôn ngữ đang nằm ở `apps/api`, còn schema JD và form HR dùng `packages/shared`.

**Decision** (người dùng chốt bốn điểm ngày 2026-11-03):

- **Bảng `language-cefr/v1`** theo nguồn mới nhất, đọc ngày 2026-11-03:

  | Chứng chỉ | A1 | A2 | B1 | B2 | C1 | C2 | Nguồn |
  |---|---|---|---|---|---|---|---|
  | TOEIC L&R (tổng) | 120 | 225 | 550 | 785 | 945 | – | ETS, *Mapping the TOEIC tests on the CEFR* (2025, #10823) |
  | IELTS | – | – | 4.0 | 5.5 | 7.0 | 8.5 | ielts.org, *IELTS and the CEFR* |
  | TOEFL iBT 0–120 | 0 | 24 | 44 | 72 | 95 | 114 | ETS, *A banded score scale for the TOEFL iBT test* (04/2026), Table 6, 7 |
  | TOEFL iBT band 1–6 | 1 | 2 | 3 | 4 | 5 | 6 | như trên, Table 7 |
  | TOEFL ITP | – | 343 | 433 | 543 | 627 | – | ETS, *Mapping the TOEFL ITP tests onto the CEFR* (2023, MAR211) |
  | VSTEP / CEFR | bậc 1 | bậc 2 | bậc 3 | bậc 4 | bậc 5 | bậc 6 | – |

  - TOEIC: ETS chỉ công bố ngưỡng từng phần (Listening 60/110/275/400/490, Reading 60/115/275/385/455). Bảng dùng tổng hai phần vì CV chỉ ghi tổng.
  - IELTS: ielts.org ghi 8.5 trở lên là C2, ngưỡng C1 nằm giữa 6.5 và 7 (nơi cần chắc chắn thì lấy 7), band 5 lưng chừng B1/B2. Dưới 4.0 là "dưới bậc thấp nhất của bảng".
  - TOEFL ITP: tài liệu ghi C1 620 ở bảng nhưng 627 ở lời văn; lấy 627 vì chặt hơn.
  - **Kind mới `TOEFL_IBT_BAND`**, `level` = band × 10. Điểm TOEFL không có chữ "ITP" mà ≤ 6 thì đọc là band. Thang cũ và thang mới so với nhau như hai loại khác nhau, tức qua CEFR.
  - `cefrOf` trả 1–6 (A1–C2), 0 khi điểm dưới bậc thấp nhất của bảng, null khi loại chứng chỉ không có bảng (JLPT, TOPIK, HSK).
  - Chứng chỉ khác loại chỉ so qua CEFR khi cả hai phía nêu cùng một ngôn ngữ (TOEIC, IELTS, TOEFL, VSTEP tự mang tiếng Anh), nên "Giấy phép lái xe B2" hay "DELF B2" không đạt "TOEIC 550". Chứng chỉ cùng loại vẫn so được khi một phía không nêu ngôn ngữ.
  - Bậc CEFR ghi sau điểm của một chứng chỉ ("TOEIC 650 (B1)", "IELTS 6.5 tương đương B2") là chú thích của điểm đó, không phải chứng chỉ riêng: bậc của điểm lấy từ bảng. Tên kỳ thi khác, tên ngôn ngữ, "hoặc" hay "và" kết thúc chú thích. Bậc CEFR đứng riêng ("Tiếng Anh B2") vẫn là chứng chỉ CEFR/VSTEP, vì văn bản không cho biết đó là chứng chỉ hay SV tự đánh giá.
  - Cambridge (B1 Preliminary, B2 First…) để `language-cefr/v2`.
- **Điểm tiêu chí ngoại ngữ** (`scoreLanguage`): mỗi mục bắt buộc hoặc ưu tiên có một verdict, MET = 1, PARTIAL = 0,5. Trung bình ≥ 0,75 là `MET`, ≥ 0,25 là `PARTIAL`, còn lại `NOT_MET`; so bằng số nguyên. `computeScv` vẫn đọc verdict như cũ. Ngưỡng nằm trong `matching-rules.ts`; chưa có kết quả nào được lưu (US-3.2 chưa làm) nên vẫn là `matching-rules/v1`.
  - Mục ưu tiên chưa đạt nhưng CEFR của SV ≥ CEFR yêu cầu − 1 là `PARTIAL`. Như vậy chứng chỉ cùng loại, cùng bậc mà thiếu điểm (TOEIC 600 so với yêu cầu TOEIC 700, cả hai B1) cũng là `PARTIAL`.
  - JLPT, TOPIK, HSK không có CEFR: "thiếu một bậc" tính trên thang của chính chứng chỉ (yêu cầu N3, có N4 thì `PARTIAL`).
  - Mục ưu tiên cũng là `PARTIAL` khi một mục CV nêu ngôn ngữ đó mà không kèm chứng chỉ ("Tiếng Anh giao tiếp"). Xét theo từng mục CV, nên ghi thêm một chứng chỉ thấp không bao giờ làm verdict giảm.
  - Mục có nhiều phần nối bằng "và" lấy verdict thấp nhất của các phần.
  - `MatchLanguageVerdict` thêm `required` và `held`, là chuỗi hiển thị có bậc CEFR ("TOEIC 550 (B1)"); nhiều mục thì nối bằng "; ".
- **7 nhóm ngành** (`packages/shared/schemas/majors.ts`; alias gồm tên tiếng Việt, viết tắt và tên tiếng Anh, so bằng `normalizeAudienceValue`): `SOFTWARE` (CNTT, KHMT, KT phần mềm, CN phần mềm, KT máy tính), `INFO_SYS` (HTTT, HTTT quản lý, Thương mại điện tử), `NET_SEC` (Mạng máy tính và truyền thông dữ liệu, An toàn thông tin, An ninh mạng), `DATA_AI` (Khoa học dữ liệu, Trí tuệ nhân tạo), `MATH` (Toán tin, Toán ứng dụng, Thống kê), `ELEC` (Điện tử viễn thông, Điều khiển và tự động hóa), `BUSINESS` (QTKD, Kinh tế, Kế toán, TCNH, Marketing).

  | `position_group` | `EXACT` | `RELATED` |
  |---|---|---|
  | BACKEND, FRONTEND, MOBILE | SOFTWARE | INFO_SYS, NET_SEC, DATA_AI, MATH, ELEC |
  | DATA_AI | DATA_AI, SOFTWARE | MATH, INFO_SYS |
  | TESTER_QA | SOFTWARE, INFO_SYS | NET_SEC, DATA_AI, MATH, ELEC |
  | BA | INFO_SYS | SOFTWARE, BUSINESS |
  | DEVOPS | SOFTWARE, NET_SEC | INFO_SYS, ELEC |
  | OTHER | – | mọi nhóm trừ BUSINESS |

  Nhóm không có trong dòng của vị trí là `OTHER`. Ngành không nhận ra (kể cả SV chưa có ngành) là `OTHER` kèm `major_unrecognized: true`. JD có `majors` thì cặp đã qua điều kiện cứng là `EXACT` (D42).
- **Bộ đọc ngôn ngữ chuyển sang `packages/shared/contracts/languages.ts`** (tên ngôn ngữ, loại chứng chỉ, `parseLanguageText`). `matching/domain` chỉ giữ phần so sánh, quy đổi CEFR và chấm điểm.
  - Kiểm theo ngôn ngữ ở `HrJdRequirementsSchema` (`JdRequirementsSchema` thêm phần kiểm này), dùng cho `SaveJdRequirementsRequestSchema`, tức cả form HR lẫn API: lỗi gắn ở `preferred_languages[i]`. `JdRequirementsSchema` không kiểm, vì consumer `ai.results` parse kết quả JD_ANALYZE bằng schema này: kiểm ở đó thì một mục trùng làm cả message vào DLQ trước khi backend kịp bỏ mục trùng.
  - Đề xuất của JD Analyzer có mục ưu tiên trùng ngôn ngữ với mục bắt buộc thì backend bỏ mục ưu tiên đó trước khi kiểm (ghi log), để một mục trùng không làm hỏng cả lần phân tích. Prompt `jd_analyzer/v2` cũng dặn không lặp.
  - `normalizeAudienceValue` chuyển xuống module mà `contracts` import được, vì `contracts` không import `schemas`. `schemas` re-export, nên API công khai không đổi.
- **Trợ giúp mức độ trên form HR** lấy từ một hằng số ở `packages/shared`, theo khung bậc D44: Cơ bản là đã dùng trong ≥ 1 dự án, kinh nghiệm hoặc chứng chỉ; Khá là ≥ 2 dự án hoặc kinh nghiệm; Thành thạo là ≥ 6 tháng kinh nghiệm làm việc hoặc thực tập. Ví dụ ở AC-9 của story ("≥ 6 tháng" cho Khá) viết trước D44 nên không dùng. `TIER_RULES` đọc số ngưỡng từ cùng hằng số, để chuỗi trợ giúp và luật không lệch nhau.

**Rationale**:

- Lấy bảng mới nhất của tổ chức thi thì quy đổi giải thích được trước hội đồng và khớp phiếu điểm SV đang cầm. Không đọc thang band thì SV thi TOEFL iBT từ 2026 không được nhận.
- Lấy số chặt hơn khi nguồn tự mâu thuẫn (ITP C1, IELTS C1) để không xếp SV lên bậc cao hơn thực tế.
- Ngưỡng ra verdict giữ `computeScv` và hợp đồng gần như nguyên. Mục bắt buộc luôn `MET` với cặp đã qua điều kiện cứng, nên mục ưu tiên là phần tạo khác biệt.
- Bảng 7 nhóm phân biệt được đúng ngành và ngành gần theo vị trí, và khớp hai ví dụ của PRD (Kỹ thuật phần mềm đúng ngành với Backend, Toán tin gần với Data/AI).
- Đặt bộ đọc ở `packages/shared` thì form HR, API và chấm điểm dùng cùng một định nghĩa "cùng ngôn ngữ" (AD-6).

**Alternatives considered**:
- **Giữ số đề xuất của story** (TOEFL iBT B1 42, chỉ thang 0–120; ITP A2 337, B1 460): người dùng không chọn.
- **Đưa thẳng trung bình các mục vào S_cv** (hợp đồng thêm `items[]`): người dùng không chọn; mịn hơn nhưng phải đổi `computeScv` và hợp đồng.
- **3 nhóm ngành thô** (IT_CORE, IT_ADJACENT, BUSINESS): người dùng không chọn; mọi ngành CNTT sẽ đúng ngành với mọi vị trí kỹ thuật.
- **Chỉ so chuỗi chuẩn hóa** cho mục trùng: người dùng không chọn; "TOEIC 550" và "IELTS 7.0" vẫn lọt.

**Impact**:
- `packages/shared`: `contracts/languages.ts`; `JdRequirementsSchema.preferred_languages`, kiểm trùng ở `HrJdRequirementsSchema`; `MatchEducation.major_unrecognized`; `MatchLanguageVerdict.required`/`held`; `schemas/majors.ts`; hằng số mức độ kỹ năng. Sinh lại JSON Schema và Pydantic.
- `apps/api`:
  - `matching/domain`: `language-cefr.ts`, `language-score.ts`, `major-match.ts`, `language-requirement.ts` so khác loại qua CEFR, `scv.ts` coi tiêu chí rỗng khi cả hai danh sách rỗng;
  - `company`: bỏ mục ưu tiên trùng trong kết quả JD_ANALYZE;
  - migration `0023` điền `preferred_languages: []` cho JD đã có.
- `apps/web`: ô "Ngoại ngữ ưu tiên" và trợ giúp mức độ trên form HR; sinh lại `openapi.json`, `schema.d.ts`.
- `ai-service`: prompt `jd_analyzer/v2`, fixture mới.
- PRD › *Quy đổi ngoại ngữ (CEFR)*, *Mức khớp ngành*; ARCH AD-15: cập nhật ở phiên Doc gate của US-3.6.

**Date**: 2026-11-03
**Version**: 0.16.0

### D46. Matching hàng loạt: batch cho Gemini và Claude, ack sớm và bộ poll, ghim prompt theo đợt, tạm không hạ điểm dự án, năm học đọc từ hồ sơ (US-3.2) (revision of D12, D42)

**Context**: Phiên Plan của US-3.2 gặp sáu điểm spec chưa chốt hoặc mâu thuẫn:

- ARCH › *Chọn model* ghi "Message Batches và prompt caching khác nhau giữa hai nhà cung cấp; cách bọc chung chốt ở US-3.2". Story viết theo Message Batches của Claude, trong khi Gemini là mặc định (D34).
- Story refresh để mở mức hạ điểm dự án khi trích dẫn không khớp: về 0 hay giảm 1.
- AC-4 refresh gửi lại cặp khi `prompt_version` đổi. PRD › guardrails yêu cầu cố định phiên bản prompt trong đợt.
- Điều kiện cứng `min_study_year` cần năm học. US-3.1 để việc suy ra từ `cohort` cho US-3.2, nhưng mã khóa ("K66") không có trên CV và mỗi trường quy đổi một khác.
- Spec cho consumer `ai.match.run` "poll đến khi xong". RabbitMQ 4.3 của compose đóng channel khi message chưa ack quá `consumer_timeout` (mặc định 30 phút), còn một batch có thể chạy tới 24 giờ.
- AC-7 đặt yêu cầu JD trong `system`, nhưng D34 không cho dữ liệu thay đổi vào `system` (block này render với context rỗng).

**Decision** (người dùng chốt bốn điểm đầu ngày 2026-11-03; hai điểm sau nằm trong plan đã được duyệt):

- **Batch cho cả Gemini và Claude.** `StructuredBatchClient` làm phần chung:
  - kiểm refusal trước khi đọc nội dung, rồi kiểm schema;
  - ghi `ai.llm_calls` và `llm-logs` cho từng request, giá giảm 50%.

  Adapter `BatchProvider` (`submit`, `status`, `results`) có ba bản: Claude Message Batches, Gemini Batch API và fixture (`ai-service/tests/fixtures/batches/`). Tham số cụ thể đối chiếu skill `claude-api` và ai.google.dev lúc code, ghi kết luận vào story.
- **Tạm không hạ điểm dự án** (ngoại lệ tạm thời của AGENTS › Nguyên tắc 5).
  - Code vẫn kiểm từng trích dẫn trong `project_relevance.evidence`: chuẩn hóa NFC, chữ thường, gộp khoảng trắng, rồi so bằng RapidFuzz `partial_ratio`, ngưỡng 85. Nguồn so là `masked_text`; CV bản scan không có văn bản nên so với chuỗi của `profile_masked`.
  - Kết quả lưu ở `evidence_check` (`quote`, `score`, `matched`) để truy vết và để US-3.3 hiện cảnh báo. `score_0_4` không đổi.
  - Rubric chỉ chấm mức liên quan tới vị trí, vai trò và độ phức tạp của dự án, không chấm lại kỹ năng vì code đã chấm (D42). Verdict kỹ năng, ngoại ngữ, ngành do code tính, nên không chịu ảnh hưởng.
  - Trigger để xem lại: US-6.3 đo được tỷ lệ trích dẫn không khớp đáng kể, hoặc hội đồng yêu cầu.
- **Ghim prompt theo đợt.**
  - Đợt đã có kết quả LLM thì job `MATCH` sau mang `prompt_version` của kết quả đó. AI Service render đúng bản này bằng `PromptRegistry.render(version=)`, chỉ nhận bản đã phát hành.
  - Cặp đã có kết quả cho (`cv_id`, `jd_id`, `cv_version`, `jd_version`, `rules_version`, prompt đã ghim) không được gửi lại. CV hoặc JD có phiên bản mới thì cặp mới được gửi.
  - Model không ghim bằng code: không đổi `LLM_PROVIDER`/`LLM_MODEL` khi đợt đang chấm là quy tắc vận hành.
- **Năm học đọc bằng code từ hồ sơ đã xác nhận** (`profile_masked`), không từ `cohort`.
  - Ưu tiên cụm "sinh viên năm N" trong `summary` hoặc mục học vấn, N viết bằng số hoặc chữ ("năm ba"). "Năm cuối" không cho biết số nên bị bỏ qua.
  - Không có cụm đó thì lấy mục học vấn đang học: năm học chứa `intake_end` (năm học bắt đầu tháng 9, giờ Việt Nam) − năm bắt đầu + 1, giới hạn 1–6.
  - Không đọc được thì `null`, và điều kiện cứng trả `YEAR_MISSING`.
- **Ack sớm và bộ poll nền.**
  - Handler `MATCH` gửi batch, ghi `ai.llm_batches`, rồi trả `Deferred`. Runner ack message nhưng giữ `ai.jobs` ở `PROCESSING`.
  - Bộ poll trong worker nhận batch đến hạn bằng lease (`FOR UPDATE SKIP LOCKED`), nên nhiều replica không xử lý trùng và worker khởi động lại thì làm tiếp. Message được giao lại mà job đã có batch thì không gửi batch mới.
  - Item `errored`, `expired`, sai schema hoặc `MAX_TOKENS` vào batch vòng sau, tối đa 2 vòng. Refusal được gửi lại đồng bộ qua `LLMClient.generate`. Vẫn từ chối thì cặp có `needs_review`, và lượt sau không gửi lại.
- **Kết quả theo chunk.** Mỗi message `ai.results` loại `MATCH` mang tối đa 500 item. Message cuối có `final: true`, trạng thái `SUCCEEDED`/`PARTIAL` và `failed_pairs`. Backend upsert theo cặp, nên thứ tự message không ảnh hưởng dữ liệu.
- **Yêu cầu JD nằm ở block `shared` của prompt**, giữa `system` (rubric, không biến) và `user` (hồ sơ đã che PII + bảng verdict của code). Claude gắn `cache_control` cho block này; Gemini dùng cache ngầm theo prefix. Request sắp theo `jd_id`, rồi `cv_id`.
- **Lưu kết quả:**
  - `core.match_results` theo ARCH, thêm `campaign_id`, `student_id`, `facts` (dữ kiện điều kiện cứng đã chụp), `assessment` (phần LLM), `scv_breakdown`, `needs_review`. `rules_version` ghép `matching-rules`, `language-cefr` và `soft-skill-signals`.
  - `core.match_runs` có partial unique index trên đợt đang chạy, chặn hai lượt chạy chồng (409).
  - View `core.v_ai_match_pairs` cho AI Service đọc verdict của code.
  - Bảng `ai.llm_batches`; cột `ai.llm_calls.batch_id`.
- **Tham số và phạm vi:**
  - `campaigns.config.match_top_m` (1–50, mặc định 10).
  - Pha được chạy chấm: `INTAKE`, `PREFERENCE_SELECTION`.
  - `recomputeScv` chưa có endpoint.
  - Story không làm nút "Chấm phù hợp" trên web.

**Rationale**:

- Gemini là mặc định. Chỉ bọc Claude thì đợt thật không được giảm 50%. Lõi chung giữ logic quyết định ở một chỗ, như D34.
- Hạ điểm theo một ngưỡng so chuỗi khi chưa có số đo có thể phạt SV chỉ vì LLM trích lệch một câu. Lưu điểm khớp thì vẫn truy vết được, và US-6.3 đo được trước khi chọn mức hạ.
- Ghim prompt thì mọi SV trong đợt được chấm theo cùng một rubric, và không tốn tiền chấm lại.
- `cohort` là mã khóa của trường: không có trên CV, và mỗi trường quy đổi một khác. Hồ sơ thì SV đã xác nhận (US-2.6).
- Nếu giữ message chưa ack suốt thời gian chạy batch, `consumer_timeout` sẽ hết hạn. Message được giao lại, batch bị gửi lần nữa, tốn tiền hai lần.

**Alternatives considered**:

- **Chỉ Claude Message Batches, hoặc chỉ Gemini Batch API:** người dùng không chọn.
- **Hạ điểm dự án về 0, hoặc giảm 1 bậc, khi có trích dẫn không khớp:** người dùng chọn tạm không hạ.
- **Không ghim prompt, hoặc chấm lại theo prompt hiện hành:** người dùng không chọn.
- **Năm học từ `cohort` "K<n>" cộng một hằng số; thêm cột `students.year_of_study`; thêm trường vào hồ sơ CV (prompt `cv_parser/v3`):** người dùng không chọn.
- **Tăng `consumer_timeout` của RabbitMQ lên ≥ 24 giờ:** loại. Worker khởi động lại vẫn gửi lại batch, và một slot `prefetch` bị giữ hàng giờ.

**Impact**:

- US-3.2: viết lại AC và task; 8 → 13 điểm.
- Cập nhật ở phiên Doc gate của US-3.2:
  - AGENTS › Nguyên tắc 5;
  - PRD › *Quy tắc bằng chứng* và guardrails;
  - ARCH › *Pipeline từng agent* › Matching (bước 6), *Các bảng chính*, *Hàng đợi*, *Chọn model*.
- Story sau:
  - US-3.3 hiện cảnh báo khi `evidence_check` có trích dẫn không khớp.
  - US-4.4 dùng lại `StructuredBatchClient`, bộ poll và `ai.llm_batches`.
  - US-6.2 tách chi phí batch theo `batch_id`.
  - US-6.3 đo tỷ lệ trích dẫn không khớp.

**Date**: 2026-11-03
**Version**: 0.17.0

### D47. Chốt Q1, Q6; vòng đời hồ sơ ứng tuyển, bảng `preferences`, shortlist của SV và màn chọn nguyện vọng (US-3.3)

**Context**: Phiên Plan của US-3.3 gặp các điểm chưa chốt:

- Q1 (SV tự chọn NV) và Q6 (SV không chọn NV đến hạn) còn mở trong PRD; story tạm dùng cột Đề xuất.
- Story đề xuất hai route `/sv/shortlist`, `/sv/preferences`, nhưng thanh điều hướng dưới của cổng SV đã đủ 5 mục (DESIGN §12), trong đó có "Nguyện vọng".
- D31 giao cho US-3.3 nguồn nhắc hạn chọn NV, nhưng story không có task này.
- Spec không nói cách lưu NV (tự lưu hay nút lưu); `GET /api/me/shortlist` lấy đợt nào; dòng `match_results` nào là hiện hành; cặp bị lọc top-M hiện ra sao; hai `PUT` của cùng SV tuần tự hóa bằng gì.

**Decision** (người dùng chốt bốn điểm đầu ngày 2026-11-03; phần còn lại nằm trong plan đã được duyệt):

- **Q1 chốt:** SV chọn và sắp tối đa N_NV (`campaigns.config.n_nv`, mặc định 3) JD **từ shortlist**.
- **Q6 chốt:** tham số `campaigns.config.no_preference_policy` = `AUTO_ASSIGN_TOP_SCV` (mặc định) | `NONE`.
  - Khi đợt chuyển `PREFERENCE_SELECTION → TESTING` (sự kiện `campaign.phase_changed`), SV có shortlist không rỗng mà chưa có NV được gán min(N_NV, số JD trong shortlist) JD đầu shortlist, đúng thứ tự shortlist.
  - Actor `SYSTEM`, audit có lý do, thông báo `PREFERENCES_AUTO_ASSIGNED` (IN_APP + EMAIL). Chạy lại không gán thêm: kiểm lại trong khóa của SV, hai unique index chặn ở DB.
  - Xong thì phát `matching.preferences.auto_assigned` (`campaignId`, `studentIds`, `jdIds`) cho US-3.4.
  - (Bổ sung ở phiên Review, 2026-11-04.) Lần chạy theo sự kiện nằm trong tiến trình API, nên có thể lỗi hoặc dừng giữa chừng khi API khởi động lại. Vì vậy có thêm tác vụ quét `preference-auto-assign` mỗi 10 phút, chạy Q6 lại cho mọi đợt ở `TESTING`, dưới khóa advisory `3_304`. Mỗi lần quét chỉ gán cho SV còn chưa có NV.
  - Khi đợt còn lượt chấm `RUNNING`, SV còn JD chờ chấm chưa được gán; lần quét sau khi lượt chấm xong mới gán, theo shortlist đầy đủ.
  - Q6 và nhắc hạn chỉ đọc các cột quyết định shortlist (`shortlistSummary`), cùng cách phân loại với `shortlistView`.
- **`campaigns.config.require_full_preferences`** (boolean, mặc định `false`; GĐ4 bước 3): `true` thì phải chọn đủ min(N_NV, số JD trong shortlist). Cả hai tham số mới khóa sau khi mở đợt như mọi tham số khác; đợt cũ nhận mặc định khi parse.
- **Vòng đời hồ sơ ứng tuyển** (`packages/shared/states/application.ts`): 13 mã trạng thái của story, 17 cạnh chép đúng sơ đồ PRD, khởi đầu `PENDING_TEST`. Lưu ở `preferences.status`. Trạng thái nào lưu ở `nominations` do EPIC-5 chốt. Không thêm cạnh `TEST_GRADED → CLOSED` khi chưa có mục D mới.
- **Bảng `core.preferences`**: `id`, `campaign_id`, `student_id`, `jd_id`, `rank`, `status`, `row_version`, timestamps.
  - Ràng buộc `unique(campaign_id, student_id, rank)`, `unique(student_id, jd_id)`, `CHECK (rank >= 1)`, `status` thuộc 13 mã; index `(jd_id, status)` cho US-3.4.
  - `PUT /api/me/preferences` thay cả danh sách: xóa rồi chèn ở `PENDING_TEST` trong một giao dịch. Một dòng audit `PREFERENCES_REPLACED`, entity `preference_list`, `entity_id` = id SV, trước/sau là `{ campaignId, items[{ jdId, rank }] }`. Xóa được vì trong pha chọn NV chưa có gì trỏ tới NV.
  - Thứ tự trong giao dịch: `pg_advisory_xact_lock(3_303, student_id)` → `CampaignService.assertPhase(campaignId, ['PREFERENCE_SELECTION'], { tx })` (khóa `FOR SHARE` hàng đợt, kiểm hạn theo giờ server) → kiểm danh sách → ghi → audit. Sau commit phát `matching.preferences.replaced` (`campaignId`, `studentId`, `jdIds` trước ∪ sau).
  - Body: `{ campaignId, preferences: [{ jdId, rank }] }`, tối đa 20 phần tử. Lỗi `422` có mã: `PREFERENCES_TOO_MANY`, `PREFERENCE_NOT_IN_SHORTLIST`, `PREFERENCE_DUPLICATE_JD`, `PREFERENCE_RANK_NOT_CONTIGUOUS`, `PREFERENCES_INCOMPLETE`; thông điệp tiếng Việt ở `packages/shared`. Danh sách rỗng hợp lệ khi không bắt buộc đủ.
- **Shortlist của SV** (`GET /api/me/shortlist`, không tham số):
  - Đợt: đợt có CV `active` mới nhất của SV, không ở `DRAFT`/`CLOSED`. Response trả `campaign` (`id`, `name`, `status`, `preferenceEnd`, `nNv`, `requireFullPreferences`, `editable`) hoặc `null`.
  - Dòng hiện hành: phiên bản CV `active`; phiên bản hiện hành của JD `APPROVED`/`RECRUITING` (`JdService.listShortlistCards`, kèm tên công ty); `rules_version` hiện hành; dòng đã chấm có `prompt_version` = prompt ghim của đợt (D46).
  - `state`: `NO_CONFIRMED_CV` (không có CV `active` đã xác nhận) | `SCORING` (đợt có lượt chấm `RUNNING`, hoặc CV chưa có kết quả) | `READY`.
  - `items[]` theo `selectShortlist`, mỗi JD có thẻ JD, `sCv`, `breakdown`, `skills` (`MatchSkillVerdict` có `match_kind`, `tier`, `via`, `sources`), `zones`, `language`, `education`, `project` (điểm, lý do, trích dẫn kèm `evidence_check`), `gaps` (`criteria.gaps` của code), `strengths`, `suggestions`, `summary`, `preferenceRank`. `ineligible[]` có `reasons: IneligibleReason[]`.
  - Cặp đủ điều kiện mà dưới θ_cv, bị lọc top-M hoặc `needs_review`, hoặc còn chờ LLM thì không hiện, chỉ đếm (`belowThresholdCount`, `notScoredCount`, `pendingCount`).
  - Một hàm thuần (`matching/domain/shortlist-view.ts`) lọc và phân loại cho cả GET, PUT, Q6 và nhắc hạn, nên bốn chỗ cùng một định nghĩa "trong shortlist".
- **Nhắc hạn:** nguồn `preference-selection` trong module `matching`, đăng ký vào `DeadlineReminderRegistry`. Đợt `PREFERENCE_SELECTION` có `preference_end` trong khung `reminder_hours_before`; người nhận là SV có shortlist không rỗng mà chưa có NV; `dedupe_key` `deadline:{campaignId}:preference_end:{hạn ISO}`.
- **Giao diện:** một route `/sv/preferences`, hai tab "Gợi ý" / "Nguyện vọng x/N", từ `lg` thành hai cột (mẫu `tabs` của US-2.6). Giải thích chi tiết của JD mở trong `Sheet`. Sắp thứ tự bằng dnd-kit (cảm ứng, bàn phím) và nút lên/xuống. Bản nháp ở client, lưu bằng nút "Lưu nguyện vọng"; có dấu hiệu chưa lưu và cảnh báo khi rời trang.

**Rationale**:

- Q1, Q6 theo Đề xuất: tôn trọng mong muốn của SV mà thuật toán vẫn chống dồn hồ sơ; tự gán giúp SV không bị bỏ khỏi đợt chỉ vì quên chọn, còn `NONE` để Trung tâm chọn khác.
- Khóa advisory theo SV không đụng bảng của module khác (Nguyên tắc 13) và có hiệu lực cả khi SV chưa có NV nào, lúc chưa có hàng để `FOR UPDATE`.
- Xóa rồi chèn tránh vi phạm tạm thời của `unique(…, rank)` khi đổi chỗ hai NV.
- Một hàm cho bốn chỗ đọc shortlist: chỗ kiểm BR-04 và chỗ SV nhìn thấy không lệch nhau.
- Một route: không vượt 5 mục của thanh dưới; hai tab trên điện thoại, hai cột trên màn rộng.
- Nút lưu: mỗi lần lưu một audit; kéo-thả nhanh không sinh nhiều request đè nhau.

**Alternatives considered**:

- **Q6 mặc định `NONE`; code theo Đề xuất nhưng để Q1, Q6 mở:** người dùng không chọn.
- **Hai route `/sv/shortlist`, `/sv/preferences`; một màn dọc không tab:** người dùng không chọn.
- **Tự lưu mỗi thay đổi:** người dùng không chọn.
- **Để nguồn nhắc hạn chọn NV cho story sau:** người dùng không chọn.
- **Khóa hàng CV `active` bằng `FOR UPDATE`:** loại; bảng của module `student`.
- **Cập nhật `rank` tại chỗ:** loại; cần unique `DEFERRABLE` hoặc hai bước, không lợi gì khi chưa có gì trỏ tới NV.

**Impact**:

- PRD: Q1, Q6 ghi đã chốt; bảng tham số GĐ0 thêm hai khóa (phiên Doc gate).
- ARCHITECTURE: *Các bảng chính* (`preferences`), *API architecture* (body `PUT /api/me/preferences`), *Các module* (sự kiện `matching.*`), *Tác vụ định kỳ* (khóa `3_303`, `3_304`, tác vụ quét `preference-auto-assign`, nguồn nhắc `preference-selection`).
- DESIGN: §6 (sortable dnd-kit, `Progress` cho độ phủ vùng), §12 (màn Nguyện vọng).
- Story sau:
  - US-3.4 nghe `matching.preferences.replaced` và `matching.preferences.auto_assigned`, đếm NV theo `(jd_id, status)`, thêm `competition` vào `ShortlistResponse`.
  - US-4.3, US-4.4, US-5.2–US-5.4 dùng `applicationMachine` và `applicationLifecycle`.
  - US-5.5 thêm NV ở vòng bổ sung bằng endpoint riêng, không dùng `PUT` thay cả danh sách khi đã có bài test.

**Date**: 2026-11-03
**Version**: 0.18.0

### D48. Mức cạnh tranh: ngưỡng trong cấu hình đợt, đếm lại dưới khóa theo JD, kênh SSE theo đợt, báo Trung tâm JD thiếu NV sau Q6 (US-3.4)

**Context**: Phiên Plan của US-3.4 gặp các điểm story ghi "hỏi trước khi chốt" và vài chỗ spec không nói:

- Ngưỡng Thấp / Trung bình / Cao; "S_cv cao" trong định nghĩa gợi ý "phù hợp – ít cạnh tranh"; NV có tính trọng số theo thứ hạng không.
- Kênh SSE hiện chỉ theo từng người dùng (`notify:user:{userId}`, D31), mà sự kiện mức cạnh tranh phải tới mọi SV của một đợt và chỉ họ (AC-7).
- DESIGN §2 chưa có token màu trạng thái; AC-4 nói "nhóm lại" mà không nói bố cục.
- Subtask 3.4.2.1 đề xuất cộng/trừ bằng `INCRBY`/`DECRBY` và dựng lại key từ DB khi thiếu. Hai cơ chế này giẫm lên nhau khi chạy đồng thời.
- "Q6 đã chạy xong" (AC-5) không có mốc rõ: Q6 chạy ở sự kiện chuyển pha và ở tác vụ quét, có thể hoãn SV khi lượt chấm còn `RUNNING` (D47).

**Decision** (người dùng chốt bốn điểm đầu ngày 2026-11-04; phần còn lại nằm trong plan đã được duyệt):

- **Ngưỡng:** `campaigns.config.competition_thresholds` = `{ low_below, high_from }`, mặc định `{ 1, 3 }`, là tỷ lệ NV/chỉ tiêu, mỗi số dương, tối đa 2 chữ số thập phân, `low_below < high_from`. Sửa được trên form đợt (hai ô số), khóa sau khi mở đợt như mọi tham số khác; đợt cũ nhận mặc định khi parse.
  - `competitionLevel(nvCount, quota, thresholds)` (`matching/domain/competition.ts`) so bằng số nguyên: ngưỡng ×100 làm tròn, rồi nhân chéo với `quota`. Tỷ lệ đúng bằng ngưỡng rơi vào mức cao hơn; `quota < 1` báo lỗi.
- **Gợi ý "Phù hợp – ít cạnh tranh":** mọi JD trong shortlist (đã có S_cv ≥ θ_cv) ở mức `LOW`. Không thêm ngưỡng S_cv.
- **Đếm NV:** mọi thứ hạng tính 1, đếm mọi dòng `preferences` của JD.
- **Bộ đếm `competition:{jdId}`:** chỉ để đọc nhanh; số dùng cho cảnh báo đọc từ DB.
  - Sau mỗi `matching.preferences.replaced` / `auto_assigned`: trong một giao dịch, lấy `pg_advisory_xact_lock(3_401, hashtext(jdId))` cho từng JD theo thứ tự tăng dần, đếm lại từ DB, `SET … EXAT` khi vẫn giữ khóa. Hai lần đếm của một JD nối đuôi nhau, nên lần ghi sau cùng đọc sau mọi commit đã có.
  - Đọc: `MGET`; key thiếu thì đếm từ DB rồi `SET NX EXAT`. Ngoài pha chọn NV hoặc Redis lỗi thì đọc thẳng DB.
  - TTL: `EXAT` = `phase_deadlines.preference_end`; hạn `null` thì 24 giờ, làm mới mỗi lần ghi; hạn đã qua thì không ghi.
- **Kênh SSE theo đợt** `notify:campaign:{campaignId}:students`: `RealtimePublisher.publishToCampaignStudents`. Khi mở stream, tài khoản `STUDENT` đăng ký thêm kênh của các đợt có trong CV active của mình (`CvService.activeCvsOf`); `ready` gửi sau khi mọi kênh đã đăng ký. HR, CENTER, ADMIN không đăng ký kênh đợt.
- **Sự kiện `competition.updated`:** `{ campaignId, items: [{ jdId, nvCount, quota, level }] }`, gom các JD của một lần thay đổi; không chứa gì của SV gây ra thay đổi. Trường trong API dùng camelCase như các API khác: `competition: { nvCount, quota, level }`, `lowCompetitionSuggestion`.
- **Báo Trung tâm JD thiếu NV:** thông báo `JD_LOW_PREFERENCES` (IN_APP + EMAIL) cho mọi tài khoản CENTER đang hoạt động, `dedupe_key` `jd_low_preferences:{campaignId}`. Danh sách JD `APPROVED`/`RECRUITING` của đợt có `nvCount < quota`, số đếm từ DB; không có JD nào thì không gửi.
  - Chạy sau Q6, ở cả listener chuyển pha và tác vụ quét `preference-auto-assign`, chỉ khi Q6 của đợt không còn SV nào chờ gán (`outstanding = 0`: không còn SV bị hoãn vì lượt chấm `RUNNING` hay gán lỗi). Theo LESSONS §34.
  - Tài khoản CENTER tạo sau đó nhận thông báo ở lượt quét kế tiếp, vì `dedupe_key` tính theo người nhận.
- **Giao diện:** huy hiệu dùng biến thể `Badge` có sẵn kèm icon, không thêm token màu: Thấp `outline` + `SignalLow`, Trung bình `secondary` + `SignalMedium`, Cao `default` + `SignalHigh`; nhãn "Phù hợp – ít cạnh tranh" `secondary` kèm icon. Tab Gợi ý chia hai nhóm: "Phù hợp – ít cạnh tranh" trên, "JD gợi ý khác" dưới, mỗi nhóm S_cv giảm dần. Sự kiện SSE vá cache TanStack Query tại chỗ; `ready` tải lại shortlist.

**Rationale**:

- Ngưỡng 1 khớp mốc cảnh báo NV/chỉ tiêu < 1. Để thành tham số vì PRD không cho số.
- Đếm lại thay cho cộng/trừ: cộng/trừ kèm dựng lại key đếm đôi khi một lần dựng lại đọc DB đã có thay đổi mà `INCRBY` của thay đổi đó chạy sau; API dừng giữa commit và `INCRBY` thì lệch mãi. Đếm lại tự sửa ở lần thay đổi kế tiếp của JD.
- Kênh theo đợt: một lần `PUBLISH` cho mỗi thay đổi, thay vì một lần cho mỗi SV của đợt kèm truy vấn người nhận. CV chỉ nộp được ở `INTAKE`, trước pha chọn NV, nên danh sách kênh lấy lúc mở stream (sống tối đa 15 phút, D32) không bị cũ trong lúc chọn NV.
- Chờ Q6 xong rồi mới báo: con số gửi Trung tâm là con số sau khi đã tự gán, đúng thứ AC-5 đòi.

**Alternatives considered**:

- **Ngưỡng chỉ có trong schema, không có ô trên form:** người dùng không chọn.
- **Gửi từng SV qua kênh `notify:user:{userId}`:** người dùng không chọn; N lệnh `PUBLISH` và một truy vấn người nhận cho mỗi lần lưu NV.
- **Thêm token `success` / `warning`:** người dùng không chọn.
- **Một danh sách theo S_cv kèm bộ lọc "Ít cạnh tranh":** người dùng không chọn.
- **`INCRBY`/`DECRBY` theo phần chênh lệch (đề xuất của story):** loại, lý do ở trên.
- **Đếm lại rồi `SET` không khóa:** loại; hai lần đếm chạy chéo nhau thì số cũ có thể ghi đè số mới.

**Impact**:

- PRD: bảng tham số GĐ0 thêm `competition_thresholds`; bảng *Thông báo* thêm `JD_LOW_PREFERENCES` (phiên Doc gate).
- ARCHITECTURE: *Redis* (kênh `notify:campaign:{campaignId}:students`), *Cập nhật thời gian thực* (`competition.updated`), *Các module* (`matching`: mức cạnh tranh, cảnh báo; `notification`: kênh đợt), *Tác vụ định kỳ* (khóa `3_401`, cảnh báo trong lượt quét `preference-auto-assign`).
- DESIGN: §6 (huy hiệu mức cạnh tranh, nhãn gợi ý), §12 (hai nhóm ở màn Nguyện vọng).
- Code: `AutoAssignPreferencesService.run` trả `{ assigned, outstanding }`; `ShortlistJdCard` có `quota`; `EventStreamService.open` nhận `AuthUser`; migration `0027` thêm loại thông báo vào CHECK `notifications_type_check`.
- Story sau: US-6.1 (heatmap) dùng lại `competitionLevel` và `countByJd`; US-5.5 dùng lại huy hiệu và kênh đợt.

**Date**: 2026-11-04
**Version**: 0.19.0

### D49. Test Generator: vòng lặp do code điều khiển, mỗi JD một ngân hàng, ma trận ở `question_banks`, tham số mặc định (US-4.1) (revision of D34 › US-4.1; chốt một phần Q2, chốt Q7)

**Context**: Story US-4.1 viết ngày 2026-10-07, trước D34. Story giả định Test Generator là agent tool-use của Claude: LLM tự gọi `get_blueprint_coverage()`, `find_similar_questions()`, `submit_questions()`. Từ D34, nhà cung cấp mặc định là Gemini, và `LLMClient` chỉ có `generate()`: một lượt, structured output, như nhau cho hai nhà cung cấp. Story còn để mở các điểm sau:

- Q2: đề theo JD hay dùng chung theo nhóm vị trí. Q7: có phần lập trình không.
- Ma trận nằm ở cả `job_descriptions.exam_blueprint` lẫn `question_banks.blueprint`.
- Ai sửa ma trận, và sửa lúc nào.
- Các giá trị chưa có số: phân bố độ khó, phần B, hệ số 3–5×, ngưỡng trùng, giới hạn vòng.

**Decision** (người dùng chốt bốn mục đầu ngày 2026-11-05):

- **Vòng lặp do code điều khiển.** Ba "công cụ" là phương thức của `QuestionBankTools` (`ai-service/app/agents/test_generator/tools.py`). Code gọi chúng, LLM không gọi. `LLMClient` không có thêm tool-use. Mỗi vòng:
  1. `get_blueprint_coverage()` trả các ô còn dưới 3×. Không còn ô nào thì dừng.
  2. Chọn nhóm ô theo thứ tự cố định (phần, kỹ năng, độ khó), tối đa `MAX_QUESTIONS_PER_CALL = 15` câu; vòng của phần B tối đa `MAX_ESSAYS_PER_CALL = 5` câu, để câu trả lời vừa `LLM_MAX_OUTPUT_TOKENS` mặc định (16K). SDK của Anthropic không nhận quá khoảng 21K token đầu ra khi không streaming, nên giới hạn đặt trên số câu.
  3. Một lượt `LLMClient.generate`, `effort: high`, prompt `test_generator/vN`:
     - `shared` là yêu cầu JD;
     - `user` là các ô cần sinh, câu đã có của các ô đó và lý do bị loại ở vòng trước.
  4. `submit_questions()` kiểm từng câu, kiểm trùng, rồi lưu câu nhận.

  Dừng khi mọi ô đạt 3×, hoặc khi chạm `MAX_ROUNDS = 12` hay `MAX_TOKENS_PER_JOB = 400_000`. Chạm giới hạn thì job `PARTIAL` kèm `missing_cells`.
  - Đầu ra của LLM là model Pydantic **lỏng**. Code kiểm chặt từng câu, nên một câu sai bị loại kèm lý do và không làm hỏng cả lượt. Các lý do: `INVALID_STEM`, `INVALID_MCQ_OPTIONS`, `NOT_ONE_CORRECT`, `MISSING_EXPLANATION`, `INVALID_RUBRIC`, `MISSING_SAMPLE_ANSWER`, `TEXT_TOO_LONG` (quá giới hạn của hợp đồng), `UNKNOWN_CELL`, `CELL_FULL`, `BANK_FULL` (ngân hàng đã có 1000 draft, mức tối đa một kết quả mang được), `DUPLICATE`.
  - `LLMResult` có thêm `usage`, để agent cộng token và đo chi phí một ngân hàng.
- **Q2 chốt một phần:** mỗi JD một ngân hàng (`question_banks.jd_id` unique). Việc dùng chung ngân hàng giữa các JD cùng nhóm vị trí làm ở story sau. **Q7 chốt:** MVP chỉ có trắc nghiệm và tự luận. Schema ma trận chỉ có phần A và B.
- **Ma trận chỉ lưu ở `question_banks.blueprint`.** Bỏ cột `job_descriptions.exam_blueprint` khỏi ARCH. Module `assessment` không ghi bảng của `company`.
  - Khi JD được duyệt (`jd.approved`), ngân hàng được tạo với ma trận mặc định và phát một job.
  - CENTER xem và sửa ma trận sau khi duyệt, trước khi khóa. Đã khóa thì `409 QUESTION_BANK_LOCKED`; đang sinh thì `409 QUESTION_GENERATION_RUNNING`.
  - `POST /api/jds/:id/question-bank/generate` ("Sinh câu còn thiếu") sinh bù sau khi sửa ma trận hoặc sau một job `PARTIAL`/`FAILED`. Endpoint cũng tạo ngân hàng nếu listener đã bỏ sót. Đây là cách "nút chạy lại" của [LESSONS §34](LESSONS.md).
- **Tham số mặc định** là hằng số có tên, không nằm trong `campaigns.config`. CENTER chỉnh trên từng ma trận.
  - Phần A: 20 câu, 60%. Độ khó Dễ/TB/Khó = 40/45/15. Chỉ lấy kỹ năng `must_have`.
  - Phần B: 2 câu độ khó TB, 40%, gán cho 2 kỹ năng trọng số cao nhất. Khi sửa thì cho 2–3 câu.
  - Thời gian lấy `campaigns.config.t_test_minutes`.
  - Ngân hàng cần ít nhất 3× số câu mỗi ô; khi xin LLM sinh thì nhắm 4×; quá 5× thì `CELL_FULL` (`QUESTION_BANK_FACTORS` trong `packages/shared/contracts`).
  - Coi là trùng khi cosine ≥ 0,9.
- **Làm tròn ma trận mặc định** (`buildDefaultBlueprint`, hàm thuần trong `assessment/domain/`):
  1. Chia số câu phần A cho từng kỹ năng theo trọng số, bằng phần dư lớn nhất.
  2. Chia tổng theo độ khó, cũng bằng phần dư lớn nhất.
  3. Mỗi ô lấy phần nguyên của `hàngᵢ × tỷ lệⱼ`. Phần còn thiếu được cộng vào từng ô theo phần dư giảm dần, chỉ ô nào còn thiếu ở cả hàng lẫn cột mới được cộng. Lượt đó đôi khi còn thiếu (ví dụ hàng 4/4/6/6): phần còn lại được đặt theo đường tăng (augmenting path) tìm theo thứ tự cố định, tức là cộng một ô của hàng thiếu, trừ một ô đã cộng cùng cột, cộng ô ở hàng kế tiếp…, cho tới một cột còn thiếu. Vì vậy mỗi ô luôn bằng phần nguyên của nó hoặc thêm 1. Đã thử mọi cách chia 10–60 câu cho tối đa 6 kỹ năng và 2 triệu bộ trọng số ngẫu nhiên tới 30 kỹ năng: không ca nào lỗi.

  Hòa thì xét `skillKey`, rồi thứ tự Dễ → TB → Khó. Kỹ năng được 0 câu thì bỏ khỏi ma trận. Ví dụ GĐ5 (trọng số 6/6/5/3) cho đúng bảng của PRD: 2/3/1, 2/3/1, 2/2/1, 2/1/0, tổng 8/9/3.
- **Dữ liệu:**
  - `ai.question_drafts`: AI Service ghi câu nhận được; unique (`bank_id`, `stem_key`), trong đó `stem_key` là sha256 của đề đã chuẩn hóa (NFKC, chữ thường, gộp khoảng trắng); băm để đề dài vẫn vừa index B-tree. Vector của câu nằm ở `ai.embeddings` (`owner_type = question`, `owner_id` = id của draft).
  - `core.v_ai_question_banks` (`bank_id`, `jd_id`, `jd_version`, `campaign_id`, `blueprint`): chỉ trả ngân hàng chưa khóa.
  - `ai.results` loại `QUESTIONS_GENERATE` mang **mọi draft của ngân hàng**, nên draft của một job lỗi trước vẫn tới được backend ở lần chạy sau. Backend upsert `core.questions` theo `draft_id` unique, `status = DRAFT`, kèm `model`, `prompt_version`.
  - `core.question_generation_runs` theo mẫu `match_runs`: `job_id` ghi trước khi dispatch, cột `dispatched_at`, partial unique (`bank_id`) WHERE `RUNNING`. Run bị đóng `STALE` khi sau 15 phút chưa dispatch được hoặc sau 24 giờ chưa xong ([LESSONS §33](LESSONS.md)).
  - Đáp án, giải thích, đáp án mẫu nằm ở `questions.answer_key`; `content` chỉ có đề và các phương án (Nguyên tắc 8).
- **Kiểm trùng gần nghĩa trong bộ nhớ.** Lúc bắt đầu job, `QuestionBankTools` nạp vector các câu của ngân hàng (tối đa khoảng 115 câu) bằng phép lọc join theo `bank_id`, không tìm k-NN qua HNSW. Câu mới, kể cả câu trong cùng lô, được so cosine chính xác với các vector này. Vì vậy không gặp bẫy lọc sau khi quét của [LESSONS §24](LESSONS.md).
- **Yêu cầu JD có phiên bản mới sau khi đã có ngân hàng** (`jd.requirements.versioned`): US-4.1 không tự xử lý; US-4.2 (khóa và phiên bản ngân hàng) xử lý. `PUT` ma trận luôn kiểm kỹ năng theo requirements hiện tại.

**Rationale**:

- Code đã biết ô nào thiếu, nên LLM không cần tự quyết gọi công cụ nào. Code điều khiển thì dễ dự đoán, đo được và giữ đúng AD-2: code quyết định câu nào được nhận và đếm độ phủ. Đúng tinh thần ARCH › *"Agent" trong hệ thống này nghĩa là gì*: chỉ làm agent có công cụ khi thật sự cần vòng lặp tự quyết.
- Dùng lại nguyên `StructuredLLMClient`: refusal, thử lại, `ai.llm_calls`, `llm-logs` và fixture. Chạy như nhau trên Gemini và Claude; adapter không phải giữ thought signature hay thinking block qua nhiều lượt.
- Mỗi lượt gọi có context nhỏ và độc lập. Vòng lặp tool-use thì gửi lại toàn bộ lịch sử ở mỗi lượt, nên tốn hơn.
- Ma trận ở một chỗ thì không phải đồng bộ hai cột, và không phải xử lý ma trận nháp của JD chưa duyệt.

**Alternatives considered**:

- **Tool-use thật cho hai nhà cung cấp** (`LLMClient.run_tools`, fixture nhiều lượt): người dùng không chọn. Thêm khoảng 3–5 điểm công cho hạ tầng, và context dài dần qua các lượt.
- **Tham số `share_exam_by_position_group` ngay trong US-4.1:** người dùng không chọn. Chưa rõ ma trận chung lấy từ JD nào.
- **Sửa ma trận trước khi duyệt, lưu ở `job_descriptions.exam_blueprint`:** người dùng không chọn. Phải thêm API ghi vào `company` và xử lý khi requirements đổi phiên bản.
- **Tham số trong `campaigns.config`:** người dùng không chọn; phải sửa thêm form đợt.
- **Tìm câu gần nhất bằng HNSW kèm `hnsw.iterative_scan`:** loại. Mỗi ngân hàng chỉ khoảng 100 câu, so chính xác trong bộ nhớ rẻ hơn và không phụ thuộc cấu hình planner.
- **Kết quả chỉ mang draft của job hiện tại:** loại. Draft của job `FAILED` trước sẽ không bao giờ tới `core`.

**Impact**:

- ARCHITECTURE: bảng *Agent* (Test Generator thành workflow lặp), *Pipeline › Test Generator*, *Phân vùng schema* (thêm view), *Các bảng chính* (`question_banks`, `question_generation_runs`, `questions`, `ai.question_drafts`; bỏ `exam_blueprint` khỏi `job_descriptions`), *Hàng đợi*, bản đồ LLM.
- PRD: Q2 "Chốt một phần", Q7 "Chốt".
- Code:
  - `packages/shared`: `contracts/exam-blueprint.ts`, `contracts/questions.ts`, `schemas/exam-blueprint.ts`, `states/question.ts`.
  - Module `assessment` mới; `JdService.getForQuestionBank`.
  - Migration `0028` (bảng, CHECK `ai.jobs.type`) và `0029` (view, quyền).
  - `ai-service/app/agents/test_generator/`; `LLMResult.usage`.
- Story sau:
  - US-4.2: Validator chạy trên câu `DRAFT`, mở rộng `QUESTION_STATES`, khóa ngân hàng, xử lý `jd.requirements.versioned`.
  - US-4.3: rút đề theo `question_banks.blueprint`, không gửi `answer_key`.
  - US-4.8: không còn dùng chung fixture tool-use, vì không có fixture nào như vậy.

**Date**: 2026-11-05
**Version**: 0.20.0

### D50. Validator trong job sinh câu, khóa ngân hàng có trạng thái, trigger chặn sửa sau khi khóa (US-4.2) (chốt điểm mở của US-4.2; bổ sung D49)

**Context**: Story US-4.2 viết ngày 2026-10-07, trước D34 và D49. Story để mở các điểm sau:

- Câu tự luận: Validator nhận gì, khi rubric có thể để lộ ý đáp án.
- Ai khóa ngân hàng, và có tự khóa khi đợt sang pha *Làm test* không.
- JD có phiên bản yêu cầu mới (BR-18) sau khi đã có ngân hàng. D49 để việc này cho US-4.2.
- Mức "lệch độ khó" bị loại.

Story còn đề xuất một `pipeline.py` riêng, nhưng không nói Validator chạy trong job nào. Ngân hàng chỉ có `locked_at`, không có cột trạng thái cho `transitionTo` (AD-8).

**Decision** (người dùng chốt bốn điểm mở theo cột Đề xuất ngày 2026-11-06):

- **Validator chạy trong job `QUESTIONS_GENERATE`**, không thêm loại job. Mỗi vòng của vòng lặp D49 gồm ba bước:
  1. Sinh câu cho các ô thiếu.
  2. `submit_questions()`.
  3. Một lượt Validator cho các câu vòng đó nhận: ≤ 15 MCQ hoặc ≤ 5 tự luận, `effort: high`, prompt `validator/vN`.

  Trước vòng đầu, các draft chưa có kết quả kiểm định được kiểm: draft của run US-4.1, hoặc của một lần chạy bị ngắt. Mỗi lượt là một lần `LLMClient.generate` riêng, nên không chứa tin nhắn nào của Generator.
- **Đầu vào, không kèm đáp án.** Mỗi câu có `ref`, loại, kỹ năng, nhãn độ khó, đề.
  - MCQ: các phương án đánh số, không có cờ đúng.
  - Tự luận: đề và **tên các tiêu chí rubric**. Không có `max_points`, đáp án mẫu hay giải thích. Validator kiểm đề rõ ràng, làm kịp trong thời gian, và chấm được theo các tiêu chí.
- **LLM trả verdict, code quyết định (D2).** Đầu ra `ValidationBatch` là model lỏng, giống `QuestionProposalBatch`. Mỗi câu có:
  - `correct_options`: mọi phương án Validator cho là đúng sau khi tự giải;
  - các mục checklist: `on_skill`, `estimated_difficulty`, `answer_leaked`, `distractors_plausible`, `clear`, `gradeable_by_criteria`;
  - `duplicate_of`: `ref` của câu đứng trước trong request cùng ý;
  - `note`.

  `verdict.py` gom mọi mã lý do theo thứ tự cố định:
  - `ANSWER_MISMATCH`: không có phương án đúng, hoặc phương án tự giải khác `answer_key`;
  - `MULTIPLE_CORRECT`: từ 2 phương án đúng trở lên;
  - `OFF_SKILL`, `ANSWER_LEAKED`, `WEAK_DISTRACTORS`, `UNCLEAR`, `RUBRIC_MISMATCH`;
  - `DIFFICULTY_MISMATCH`: chỉ khi lệch từ `DIFFICULTY_REJECT_GAP = 2` bậc (Dễ ↔ Khó). Lệch 1 bậc vẫn nhận, và ước lượng được lưu;
  - `DUPLICATE`: cùng ý với một câu đạt đứng trước.

  Câu không trượt mục nào thì `VALIDATED`. Câu thiếu kết quả, hoặc có `ref` lạ hay trùng, thì còn chờ và được kiểm lại ở vòng sau.
- **Refusal:** nhóm bị từ chối (`LLM_REFUSED`) thì gửi lại từng câu. Câu vẫn bị từ chối thì `REJECTED [VALIDATOR_REFUSAL]`, không đọc nội dung. Đầu ra vẫn sai schema (`LLM_INVALID_OUTPUT`, chẳng hạn bị cắt ở `max_output_tokens`) thì nhóm được chia đôi gửi lại; câu gửi riêng vẫn sai thì còn chờ, job chạy tiếp. Ngân sách token được kiểm trước mỗi lượt gửi lại. Một job gửi một câu tối đa `MAX_CHECKS_PER_DRAFT = 2` lần; câu vẫn chưa có kết quả thì không còn giữ chỗ trong ô ở job đó, và ô sinh câu khác thay (bổ sung sau review).
- **Dữ liệu:**
  - `ai.question_validations` lưu mỗi draft một kết quả: `draft_id` unique, FK `ai.question_drafts`; `job_id`, `status`, `reasons`, `verdict`, `model`, `prompt_version`. Bảng chỉ INSERT.
  - `GeneratedQuestion.validation` mang kết quả về backend.
  - `core.questions.validation` (JSONB) lưu kết quả cùng `model` và `prompt_version`.
  - Câu đổi `DRAFT → VALIDATED | REJECTED` qua `transitionTo`, actor hệ thống, trong giao dịch nhận kết quả. Nếu sau này cần loại câu thì `VALIDATED → RETIRED`.
- **Độ phủ:**
  - Một ô đủ khi có ≥ 3× câu `VALIDATED`. Vòng sinh nhắm tới 4× câu chưa bị loại.
  - Chỉ ô còn thiếu gửi câu chờ đi kiểm, và chỉ số câu đủ đưa ô lên 4×, câu cũ trước (bổ sung sau review).
  - `CELL_FULL` (5×) không đếm câu bị loại; `BANK_FULL` đếm mọi draft.
  - Đề của câu bị loại vẫn nằm trong tập kiểm trùng.
  - Prompt `test_generator/v2` tách lý do do code kiểm và lý do Validator loại.
  - `MAX_ROUNDS = 12` giữ nguyên, một vòng gồm sinh và kiểm. `MAX_TOKENS_PER_JOB` tăng 400K → 600K, vì token của Validator cũng được tính. Số này đo lại bằng `smoke_llm --bank`.
- **Khóa ngân hàng:**
  - `question_banks.status` (`OPEN → LOCKED`, không mở khóa), CHECK `(status = 'LOCKED') = (locked_at is not null)`.
  - `transitionTo` có thêm tùy chọn `set`: các cột khác của cùng dòng được ghi trong cùng lệnh UPDATE, nên `locked_at` đổi cùng `status`.
  - Chỉ CENTER khóa, bằng tay: `POST /api/question-banks/:id/lock` `{ rowVersion }`. Lúc đợt đổi pha không làm gì; US-4.3 chặn bắt đầu bài thi khi ngân hàng chưa khóa.
  - Thứ tự kiểm dưới khóa `QUESTION_BANK` của JD:
    1. `row_version`;
    2. `QUESTION_BANK_LOCKED`;
    3. `QUESTION_GENERATION_RUNNING`;
    4. `QUESTION_BANK_JD_OUTDATED`;
    5. `QUESTION_BANK_INCOMPLETE`, kèm ô thiếu.

    Mọi lỗi đều `409`. Phiên bản JD được đọc lại trong giao dịch, `FOR SHARE`: lần lưu yêu cầu JD hoặc commit trước và được thấy, hoặc chờ khóa xong (bổ sung sau review).
- **Sau khi khóa, trigger DB chặn sửa** (Nguyên tắc 11):
  - `core.questions` của ngân hàng đã khóa không nhận INSERT hay DELETE. UPDATE chỉ được đổi `status`, `row_version`, `updated_at`, và status chỉ được `VALIDATED → RETIRED`.
  - `core.question_banks` đã khóa không đổi được ma trận, JD, `locked_at`, `status`; `version` chỉ tăng; không DELETE.
  - `retireQuestion()` của ngân hàng đã khóa tăng `version` thêm 1 và ghi audit `QUESTION_BANK_VERSIONED` trong cùng giao dịch.
  - `getDrawableQuestions(bankId)` trả câu `VALIDATED` của ngân hàng đã khóa, chỉ những câu thuộc ô có trong ma trận, kèm `answer_key` để server dùng. Ngân hàng chưa khóa thì `409 BANK_NOT_LOCKED`.
- **JD có phiên bản yêu cầu mới (BR-18):**
  - Ngân hàng chưa khóa và `jd_version` cũ hơn JD: khóa và "Sinh câu còn thiếu" nhận `409 QUESTION_BANK_JD_OUTDATED`, tới khi CENTER lưu lại ma trận (`PUT` kiểm theo yêu cầu hiện tại). Câu của kỹ năng đã bỏ không được tính.
  - Ngân hàng đã khóa: giữ nguyên, không tự sinh lại. Trung tâm đã nhận thông báo `JD_REQUIREMENTS_VERSIONED` (D35).
- **Seed** `seedLockedQuestionBank` (`db/seed/locked-question-bank.ts`):
  - câu tất định, không gọi LLM;
  - `draft_id` âm, để không đụng id của `ai.question_drafts`;
  - `validation.model = "seed"`;
  - chèn câu trước, rồi mới khóa.

**Rationale**:

- Validator trong cùng job thì vòng sinh bù biết ngay câu nào bị loại. Không cần thêm loại job, hàng đợi hay run. Bộ đếm token, `MAX_ROUNDS` và kết quả `PARTIAL` của D49 vẫn dùng được nguyên.
- Code so đáp án và đọc từng mục checklist (AD-2). Đổi ngưỡng độ khó không phải gọi lại LLM, vì kết quả LLM đã được lưu.
- Ngân hàng có trạng thái thì khóa đi qua `transitionTo`, được kiểm `row_version` và ghi audit như mọi bảng có vòng đời (AD-8). Trigger giữ ngân hàng đã khóa đúng như vậy, kể cả với SQL viết tay.
- Ngưỡng 2 bậc tránh phải sinh lại nhiều câu chỉ vì ước lượng độ khó của LLM dao động.

**Alternatives considered**:

- **Job `QUESTIONS_VALIDATE` riêng, backend phát sau khi nhận kết quả sinh:** loại. Phải có run, hàng đợi và vòng sinh bù qua backend. Mỗi lần bù tốn hai job.
- **Gửi cả rubric hoặc chỉ gửi đề cho câu tự luận:** người dùng không chọn. Gửi rubric thì lộ cách chấm. Chỉ gửi đề thì không kiểm được câu có chấm được theo tiêu chí hay không.
- **Tự khóa khi đợt sang pha *Làm test*, hoặc chặn đổi pha:** người dùng không chọn. Phải thêm listener, tác vụ quét chạy lại (LESSONS §34), hoặc cho `campaign` phụ thuộc `assessment`.
- **Tự dựng lại ma trận khi JD có phiên bản mới:** người dùng không chọn, vì mất ma trận CENTER đã sửa.
- **Loại mọi câu lệch độ khó:** người dùng không chọn, vì tỷ lệ phải sinh lại cao.
- **Chỉ dùng `locked_at`, không thêm cột trạng thái:** loại, vì trái AD-8 (khóa không qua `transitionTo`). Đặt `locked_at` bằng một lệnh UPDATE thứ hai sau `transitionTo` thì vi phạm CHECK, nên mới thêm tùy chọn `set`.

**Impact**:

- ARCHITECTURE: bảng *Agent* (Validator), *Pipeline › Test Generator* bước 6, *Các bảng chính* (`question_banks.status`, `questions.validation`, `ai.question_validations`).
- Code:
  - `packages/shared`: `states/question.ts`, `states/question-bank.ts`, `contracts/questions.ts`, `schemas/exam-blueprint.ts`.
  - `common/state/transition-to.ts` (`set`); `db/lifecycles.ts`.
  - Migration `0030`, `0031` (trigger).
  - Module `assessment`: lock, retire, `getDrawableQuestions`, controller `question-banks`.
  - `ai-service/app/agents/validator/`, `test_generator/` (độ phủ theo kiểm định); prompt `validator/v1`, `test_generator/v2`.
- Story sau:
  - US-4.3: chặn thi khi ngân hàng chưa khóa; không gửi `answer_key`.
  - US-4.6, US-4.9: endpoint loại câu, gọi `retireQuestion()`.
  - US-6.3: đo tỷ lệ câu hợp lệ từ `ai.question_validations`.

**Date**: 2026-11-06 (bổ sung sau review 2026-11-07)
**Version**: 0.21.0

### D51. Phòng thi: hạn phiên cắt theo pha, ân hạn 10 giây, liên kết NV ↔ phiên suy ra, bố cục đề ở PostgreSQL, hash Redis + Lua, giới hạn tần suất (US-4.3) (chốt điểm mở của US-4.3; giữ Q2 như D49)

**Context**: Story US-4.3 viết ngày 2026-10-07, trước D49 và D50. Story để mở các điểm sau:

- SV bắt đầu sát hạn pha *Làm test*: `deadline_at` có được vượt `testing_end` không.
- Có ân hạn cho lần lưu tới server sau `deadline_at` vì trễ mạng không.
- Tham số `share_exam_by_position_group` (Q2), trong khi D49 đã chốt mỗi JD một ngân hàng.
- AC giao diện kiểm bằng Playwright, nhưng repo chưa cài Playwright.

Story còn đề xuất cột `preferences.exam_session_id`, và các cột `status`, `row_version` của `exam_sessions` mà ARCH chưa có.

**Decision** (người dùng chốt bốn điểm mở theo cột Đề xuất ngày 2026-11-08):

- **Hạn phiên:** `deadline_at = min(started_at + blueprint.duration_minutes, testing_end)`.
  - Thời lượng lấy từ ma trận của ngân hàng đã khóa, không lấy `campaigns.config.t_test_minutes` lúc bắt đầu, nên mọi SV của một JD có cùng T_test (BR-05).
  - Chỉ SV tự bắt đầu muộn mới bị cắt; trang bắt đầu cảnh báo khi còn ít hơn T_test.
  - Sau `testing_end` không bắt đầu được (`assertPhase`).
- **Ân hạn** `EXAM_SAVE_GRACE_MS = 10_000`: tự lưu và nộp được nhận tới `deadline_at + 10 s`. `submitted_at` không bao giờ vượt `deadline_at`. Tác vụ quét chỉ đóng phiên đã qua `deadline_at + 10 s`.
- **Q2 giữ như D49:** bỏ AC-14 cũ và tham số `share_exam_by_position_group`. Unique `exam_sessions(student_id, bank_id)` vẫn đúng khi sau này các JD dùng chung ngân hàng; story làm phần đó sẽ thêm tham số.
- **AC giao diện kiểm tay** ở 360 / 768 / 1024 px. Playwright cài ở US-6.6.
- **Liên kết NV ↔ phiên được suy ra, không thêm cột.** `preferences(student_id, jd_id)` và `question_banks(jd_id)` đều unique, nên mỗi `exam_sessions(student_id, bank_id)` ứng với đúng một NV. `assessment` không ghi bảng `preferences`.
- **Dữ liệu** (migration `0032`):
  - `exam_sessions`: id, student_id, bank_id, bank_version, seed, question_ids (thứ tự hiển thị), option_layout JSONB (`{questionId: [{code, index}]}` theo thứ tự hiển thị, chỉ server đọc), started_at, deadline_at, submitted_at, status (`IN_PROGRESS → SUBMITTED | EXPIRED`, `packages/shared/states/exam-session.ts`), row_version.
  - Ràng buộc: unique(student_id, bank_id) (BR-06); CHECK `deadline_at > started_at`, `(status = 'IN_PROGRESS') = (submitted_at is null)`, `submitted_at <= deadline_at`; index một phần `(deadline_at) WHERE status = 'IN_PROGRESS'`.
  - `exam_answers`: PK(session_id, question_id), `answer` JSONB. MCQ lưu `{code, option}`, trong đó `option` là vị trí gốc để US-4.4 chấm; tự luận lưu `{text}`.
  - `exam_events` (session_id, type, occurred_at): US-4.7 ghi.
  - Cột chấm của ARCH (`s_test`, `skill_scores`, `flags`, `auto_score`, `ai_grading`…) do US-4.4, US-4.6 thêm.
  - Câu bị loại sau khi rút đề (`retireQuestion`) vẫn hiển thị khi làm tiếp, vì đề đọc theo `question_ids` chứ không qua `getDrawableQuestions`.
- **Rút đề:** hàm thuần `drawExam({ questions, blueprint, seed })` trong `assessment/domain/`, PRNG có seed (mulberry32).
  - Câu nhóm theo ô bằng `skillKey`; trong ô sắp theo `id`, rồi Fisher–Yates lấy đủ số câu.
  - Xáo trong phần A, rồi trong phần B; phần A hiển thị trước.
  - Phương án MCQ được xáo và mang mã mờ sinh từ PRNG, nên mã khác nhau giữa các phiên.
  - Seed lấy bằng `crypto.randomInt` ở tầng application. Câu của ngân hàng cache trong tiến trình theo `(bank_id, version)`.
- **Bắt đầu**, trong một giao dịch, theo thứ tự (LESSONS §38):
  1. `PreferenceExamService.lockForExam`: khóa NV `FOR UPDATE`; phải là NV của chính SV và ở `PENDING_TEST`;
  2. `CampaignService.assertPhase(campaignId, ['TESTING'], { tx })`;
  3. ngân hàng theo `jd_id`, `FOR SHARE`: phải `LOCKED`, phiên bản bằng bản đã rút (lệch thì rút lại một lần);
  4. phiên đã có: đang mở thì trả lại; đã đóng thì `409 EXAM_ALREADY_TAKEN`;
  5. `INSERT … ON CONFLICT (student_id, bank_id) DO NOTHING`, rồi audit.

  Redis được ghi sau commit.
- **Redis:** hash `exam:{id}:session` (`student`, `deadline`, `closed`, `items` = mã hợp lệ của từng câu) thay chuỗi `exam:{id}:deadline`; giữ `exam:{id}:answers`. Hai script Lua:
  - `saveAnswers`: kiểm chủ phiên, `closed`, `now ≤ deadline + grace` (`now` lấy từ `Clock`), mã hợp lệ, rồi `HSET` / `HDEL`. Tự lưu không truy vấn PostgreSQL.
  - `closeAndRead`: đặt `closed = 1` rồi `HGETALL`, nên không lần lưu nào lọt vào sau ảnh chụp lúc nộp.
  - Mất key thì dựng lại từ PostgreSQL rồi thử lại một lần. TTL đến `deadline_at + 1 ngày`. Mất dữ liệu Redis giữa giờ thi thì mất câu trả lời chưa nộp; compose bật AOF.
- **Đóng phiên** (nộp bài và hết giờ đi cùng một đường): `closeAndRead`, rồi trong một giao dịch ghi `exam_answers` (lọc theo bố cục) và `transitionTo(..., set: { submittedAt })`.
  - SV nộp: `SUBMITTED`, `submitted_at = min(now, deadline_at)`.
  - Nộp sau ân hạn, hoặc tác vụ quét: `EXPIRED`, `submitted_at = deadline_at`.
  - Phiên đã đóng thì trả kết quả cũ. Sau commit phát `exam.session.closed`.
- **Tác vụ quét** `ExamScheduler`, mỗi phút, `withAdvisoryLock(EXAM_SWEEP = 4301)`:
  1. đóng các phiên hết giờ;
  2. với đợt `TESTING` / `ALLOCATION_REVIEW` đã qua `testing_end`, mỗi NV `PENDING_TEST` chưa có phiên là một giao dịch: khóa NV, kiểm lại chưa có phiên, `PENDING_TEST → CLOSED` với lý do `TEST_NOT_TAKEN`, thông báo `EXAM_NOT_TAKEN` (trong app và email, `dedupe_key` theo NV). Lệch `row_version` thì bỏ qua dòng đó.
- **US-4.4 phải có tác vụ quét** phiên đã đóng mà chưa chấm: `exam.session.closed` chỉ sống trong tiến trình ([LESSONS §34](LESSONS.md)).
- **API** (`@Roles('STUDENT')`): `GET /api/me/exams`, `POST /api/preferences/:id/exam/start`, `GET /api/exam-sessions/:id`, `PUT /api/exam-sessions/:id/answers`, `POST /api/exam-sessions/:id/submit`.
  - Response viết dạng whitelist ở `packages/shared/schemas/exam-session.ts`.
  - Mã lỗi mới: `EXAM_ALREADY_TAKEN`, `EXAM_CLOSED`, `EXAM_ANSWER_INVALID`, `EXAM_BANK_INCOMPLETE`, `PREFERENCE_NOT_PENDING_TEST`, `RATE_LIMITED`.
- **Giới hạn tần suất** `ratelimit:{userId}:{route}` (`INCR` + `EXPIRE 60 NX`), bằng `@RateLimit` + `RateLimitGuard` ở `common/rate-limit/`. Mỗi phút: bắt đầu 10, xem phiên 30, tự lưu 120, nộp 10, danh sách 30. Redis lỗi thì cho qua và ghi log.

**Rationale**:

- Cắt theo `testing_end` giữ đúng PRD ("không làm trước hạn thì NV bị hủy"), và phân bổ chạy được ngay sau hạn pha mà không phải chờ phiên nào.
- 10 giây ân hạn che trễ mạng của lần lưu cuối trên điện thoại. Người sửa client chỉ được thêm tối đa 10 giây trên 45 phút.
- Liên kết suy ra thì không có cột phải giữ đồng bộ, và `assessment` không ghi bảng của module khác (Nguyên tắc 13).
- Lưu bố cục thì việc làm tiếp và việc chấm không phụ thuộc phiên bản ngân hàng về sau. Mã mờ theo phiên không cho đối chiếu mã giữa các SV.
- Lua gộp bước kiểm và bước ghi thành một thao tác nguyên tử, nên không có lần lưu nào được báo "Đã lưu" mà không vào bài nộp.

**Alternatives considered**:

- **Đủ T_test, vượt `testing_end`:** người dùng không chọn, vì phân bổ phải chờ phiên cuối.
- **Không cho bắt đầu khi còn ít hơn T_test:** người dùng không chọn, vì SV vào muộn mất NV.
- **Không ân hạn:** người dùng không chọn.
- **Thêm `share_exam_by_position_group` dù chưa có tác dụng:** người dùng không chọn.
- **Cài Playwright ngay:** người dùng không chọn, vì tốn thêm 1–2 điểm công.
- **`preferences.exam_session_id` ghi qua service của `matching`:** loại. Thêm một lần ghi chéo module trong giao dịch bắt đầu mà không thêm thông tin.
- **Dựng lại đề từ `seed` mỗi lần làm tiếp:** loại. Ngân hàng tăng `version` khi loại câu, nên đề dựng lại sẽ khác.
- **Kiểm rồi ghi bằng hai lệnh Redis:** loại. Một lần lưu chen vào giữa lúc nộp sẽ mất, trong khi client vẫn báo đã lưu.
- **`@nestjs/throttler`:** loại. Thư viện ngoài danh sách của ARCH; một guard nhỏ trên Redis là đủ.

**Impact**:

- ARCHITECTURE: *Frontend › Phòng thi*, *Tác vụ định kỳ*, *Các bảng chính* (`exam_sessions`, `exam_answers`, `exam_events`), *Redis*.
- PRD: GĐ5 › *Tổ chức thi* (hạn phiên không vượt hạn pha).
- Code:
  - `packages/shared`: `states/exam-session.ts`, `schemas/exam-session.ts`, mã lỗi, loại thông báo `EXAM_NOT_TAKEN`.
  - Migration `0032`; `common/rate-limit/`.
  - Module `assessment`: rút đề, phòng thi, tác vụ quét. `PreferenceExamService` của `matching`.
  - `apps/web/src/features/exam/`.
- Story sau:
  - US-4.4: chấm từ `exam_answers`, quét phiên chưa chấm, thêm cột chấm.
  - US-4.7: ghi `exam_events`. US-4.8: thêm phần D.
  - US-6.6: k6 gọi các endpoint trên.

**Date**: 2026-11-08
**Version**: 0.22.0

### D52. Phòng thi: mã phương án lấy từ nguồn ngẫu nhiên mật mã, không từ seed; đóng phiên lỗi thì Redis nhận lưu lại (US-4.3) (revision of D51)

**Context**: Phiên review của US-4.3 (2026-11-08) tìm thấy hai chỗ D51 chưa đủ:

- D51 sinh mã mờ của phương án từ cùng chuỗi mulberry32 có seed dùng để xáo phương án. Trạng thái của mulberry32 chỉ 32 bit và tăng đều mỗi lần gọi. Từ một mã thấy được trên đề, có thể dò ra trạng thái, rồi suy ngược toàn bộ chuỗi, tức là vị trí gốc của mọi phương án. Test Generator lưu phương án theo đúng thứ tự LLM viết, mà LLM hay đặt đáp án đúng ở một số vị trí nhất định. Vì vậy lộ vị trí gốc là lộ một phần đáp án (Nguyên tắc 8, AC-3).
- `closeAndRead` đặt `closed = 1` trước giao dịch đóng phiên. Giao dịch lỗi thì phiên vẫn `IN_PROGRESS` trong PostgreSQL, nhưng Redis từ chối mọi lần lưu sau đó.

**Decision**:

- `drawExam` nhận thêm `codes`, một nguồn số nguyên đều trong `[0, 36^6)` cho mã phương án. `ExamSessionService` truyền `crypto.randomInt`. Seed vẫn quyết định câu nào, thứ tự câu và thứ tự phương án (AC-2 giữ nguyên). Mã đã lưu trong `option_layout`, nên làm tiếp và chấm không cần dựng lại mã từ seed.
- Giao dịch đóng phiên lỗi thì đọc lại phiên. Nếu phiên vẫn `IN_PROGRESS`, script `examReopen` đặt lại `closed = 0` (chỉ khi key còn). Khi Redis mất phiên và một request khác đã dựng lại phiên ở trạng thái mở trong lúc đóng (`create` trả `false`), lần đóng gọi `closeAndRead` thêm một lần.

**Rationale**: Mã chỉ cần không đoán được và khác nhau giữa các phiên; không cần tái lập từ seed. Tách mã khỏi chuỗi của seed thì phía client không còn đầu ra nào của PRNG. Thứ tự câu và thứ tự phương án vẫn là hoán vị của những thứ SV không biết bản gốc. Mở lại Redis có thể chạy cùng lúc với một lần đóng khác đã commit, nhưng tác vụ quét chỉ đóng phiên đã qua ân hạn, khi script lưu đã từ chối theo `deadline`. Chỉ còn trường hợp hai lần nộp cùng lúc mà một lần lỗi DB.

**Alternatives considered**:

- **Đổi mulberry32 sang PRNG mật mã có seed (HMAC theo seed):** loại. Seed là `integer` 31 bit, nên vẫn dò hết được khi biết thuật toán.
- **Xáo phương án khi Test Generator lưu câu:** cần ngân hàng đã khóa được sinh lại, và vẫn lộ vị trí khi bộ sinh có lỗi. Có thể làm thêm sau, không thay cho việc tách mã.

**Impact**: `assessment/domain/draw-exam.ts` (`codes`, `OPTION_CODE_SPACE`), `exam-session.service.ts` (`closeInRedis`, `reopenIfOpen`), `exam-answer-store.ts` (`reopen`). Test: `draw-exam.spec.ts` › `AC-3 the option codes come from their own source`; `exam-room.int-spec.ts` › `a close that fails lets saves in again`.

**Date**: 2026-11-08
**Version**: 0.22.0

### D53. Chấm bài: chấm trắc nghiệm trong giao dịch đóng phiên, Grader chấm hai lần qua batch, mọi câu trong một phần ngang nhau, quy tắc chuyển người chấm, S_final theo NV, chuyển dưới ngưỡng sau hạn phúc khảo (US-4.4) (chốt điểm mở của US-4.4; bổ sung D46, D51)

**Context**: Story US-4.4 viết ngày 2026-10-07, trước D46 (batch), D49 (Q7: chỉ có phần A và B) và D51/D52 (phòng thi). Phiên Plan ngày 2026-11-10 gặp các điểm sau:

- Story đề xuất năm điểm và để người dùng chốt:
  - "độ tự tin thấp" là gì;
  - điểm AI của câu khi có hai lần chấm;
  - lúc nào thì coi là "đóng cửa sổ thi";
  - lúc nào chuyển `TEST_GRADED → BELOW_THRESHOLD`;
  - S_final lưu ở đâu trước khi phân bổ.
- Định dạng `custom_id` của ARCH có ký tự mà API batch không nhận.
- Ma trận đề không gán điểm cho từng câu trắc nghiệm. Rubric câu tự luận do LLM sinh, nên tổng điểm tối đa mỗi câu một khác. AC-1 và AC-9 viết theo cách cộng điểm thô: câu tự luận nhiều điểm lấn các câu khác, và trong bản đồ năng lực, một câu tự luận 20 điểm nặng bằng 20 câu trắc nghiệm.
- ARCH chỉ ghi Grader nhận "câu hỏi + rubric + bài làm", chưa nói có gửi đáp án mẫu hay không.
- Hàm làm tròn số nguyên ×100 (`ratio.ts`) nằm trong `matching/domain`, nhưng dependency-cruiser cấm `assessment` import từ đó.
- D51 yêu cầu US-4.4 có tác vụ quét các phiên đã đóng mà chưa chấm, vì `exam.session.closed` chỉ sống trong tiến trình (LESSONS §34).

**Decision** (người dùng chốt bốn điểm đầu ngày 2026-11-10, hai điểm *Công bố sau `testing_end`* và *S_cv của S_final* ở phiên Review cùng ngày; các điểm còn lại nằm trong plan đã được duyệt):

- **Lúc chấm tự luận.** `GradingScheduler` gửi job `ESSAY_GRADE` cho một đợt khi đợt ở `TESTING`/`ALLOCATION_REVIEW`, đã qua `testing_end`, và không còn phiên `IN_PROGRESS`. CENTER có thể gửi sớm các phiên đã đóng bằng `POST /api/campaigns/:id/essay-grading` (nút "Chấm tự luận" trên trang đợt). Phiên đã gửi mang `exam_sessions.essay_run_id`, nên không phiên nào bị gửi hai lần.
- **Công bố sau `testing_end`.** Chấm sớm thì quyết định chuyển người chấm và điểm từng câu vẫn được ghi ngay, nhưng `finalizeIfReady` trả `NOT_DUE` và không công bố gì khi đợt chưa qua `testing_end`. Lý do theo tiêu chí do Grader viết khi đã thấy rubric và đáp án mẫu, nên công bố sớm sẽ cho SV chưa làm bài biết câu tự luận cần gì. Nút "Chấm tự luận" chỉ gửi bài, không công bố; tác vụ quét công bố sau `testing_end`.
- **Mọi câu trong một phần ngang nhau.**
  - Mỗi câu có tỷ lệ đạt `r_q = điểm / điểm tối đa`. Trắc nghiệm đúng được 1, sai được 0. Câu bỏ trống hoặc không có dòng `exam_answers` được 0.
  - Trọng số câu: `w_q = weight_percent của phần / số câu của phần đó trên đề`.
  - Điểm phần: `A = Σ r_q / n_A × 100`, `B = Σ r_q / n_B × 100`. `S_test = Σ w_q · r_q`, tức là `wA·A + wB·B`.
  - Điểm kỹ năng: `Σ_{q∈kỹ năng} w_q·r_q / Σ_{q∈kỹ năng} w_q × 100`. Bản đồ năng lực vì vậy khớp với S_test: đề chỉ có một kỹ năng thì điểm kỹ năng bằng S_test.
  - Tính bằng phân số bigint, làm tròn half-up một lần ở cuối mỗi hàm. `computeSFinal` nhận `sTestX100` đã làm tròn, vì đó là con số SV thấy.
- **Grader nhận đáp án mẫu** (`answer_key.sample_answer`) làm tham khảo. Prompt nói rõ cách giải khác vẫn được điểm nếu đạt tiêu chí của rubric. Đáp án mẫu chỉ đi từ server sang AI Service qua view, không bao giờ tới SV.
- **Chốt năm điểm theo cột Đề xuất của story:**
  - Độ tự tin là enum `LOW | MEDIUM | HIGH`; chỉ `LOW` bị coi là thấp.
  - Điểm AI của câu là trung bình hai lần chấm.
  - `TEST_GRADED → BELOW_THRESHOLD` khi đã qua `results_published_at + campaigns.config.appeal_window_hours` (mặc định 48, khoảng 1–168, tính theo `Clock`). Có điểm móc để US-4.6 giữ lại phiên còn phúc khảo.
  - S_final lưu theo NV ở `core.preferences.s_final numeric(5,2)`, ghi qua `PreferenceGradingService` của `matching`.
  - `matching/domain/ratio.ts` chuyển sang `packages/shared/scoring/ratio.ts`, cho `matching`, `assessment` và US-5.1 dùng chung.
- **Chấm trắc nghiệm trong giao dịch đóng phiên** (`ExamSessionService.close`): ghi `auto_score` và `final_score` cùng lúc ghi `exam_answers`, trong một savepoint. Chấm lỗi (câu thiếu đáp án) thì chỉ ghi log, phiên vẫn đóng; `finalizeIfReady` chấm lại phần còn thiếu trước khi tính điểm, nên không cần bước chấm bù riêng trong tác vụ quét. Sự kiện `exam.session.closed` giữ nguyên cho US-4.7.
- **Hai lượt chấm độc lập** cho mỗi câu tự luận đã trả lời:
  - Key `s{session}-q{question}-p{1|2}-v{N}` khớp `BATCH_KEY` của D46 (`^[a-zA-Z0-9_-]{1,64}$`) và phân biệt phiên, câu, lượt chấm, phiên bản prompt.
  - Block `user` kết thúc bằng số lượt chấm, nên hai request khác nhau: fixture có hai khóa riêng và log tách được hai lượt.
  - Prompt `grader/v1` có ba block. `system` chứa hướng dẫn và cách chấm theo rubric. `shared` chứa đề, rubric và đáp án mẫu (`tojson_sorted`), được cache giữa các bài của cùng một câu. `user` chứa bài làm, bọc bằng `untrusted("bai_lam")`.
  - Request sắp theo `question_id`. `effort: high`. Prompt ghim theo đợt như D46.
- **Kiểm đầu ra hai lớp:**
  - Ở AI Service: số tiêu chí phải bằng độ dài rubric và `0 ≤ points ≤ max_points`. Sai thì request vào vòng batch sau, tối đa 3 vòng như D46.
  - Ở backend: kiểm lại khi nhận. Sai thì câu được chuyển người chấm (`AI_FAILED`), message không vào DLQ (LESSONS §32).
  - Refusal: gửi lại đồng bộ qua `LLMClient`. Vẫn từ chối hoặc lỗi thì lượt đó là failure; câu chuyển người chấm và job kết thúc `PARTIAL`.
- **Kết quả theo lượt chấm.** Mỗi item `ai.results` loại `ESSAY_GRADE` là một `(session_id, question_id, pass_no)`. Trường không tên `pass` vì đó là từ khóa Python: model Pydantic sinh ra sẽ đổi thành `pass_`, mà outbox không serialize theo alias.
  - Item và lượt hỏng (`failed`) đi trong mọi chunk, mỗi loại tối đa 500 mỗi message. Message cuối có `final: true`; nếu job có lượt hỏng thì message đó mang `PARTIAL`.
  - Backend ghi idempotent vào `exam_answers.ai_grading.runs[pass]` hoặc `failures[pass]` (đã có thì bỏ qua), kèm `model` và `prompt_version`.
  - Phiên chỉ được tính điểm khi mọi câu tự luận đã trả lời có đủ hai lượt hoặc có failure, không dựa vào message cuối (LESSONS §33). Message cuối chỉ đóng run khi không còn lượt nào thiếu; thiếu (một chunk vào DLQ) thì run giữ `RUNNING` tới khi tác vụ quét chuyển `STALE`.
- **Chuyển người chấm** (`decideNeedsHuman`, hàm thuần, mọi so sánh bằng số nguyên):
  - Từng câu được chuyển khi có một trong các điều kiện: `|p1 − p2| × 100 > 15 × điểm tối đa` (`RUNS_DIVERGE`); một lượt có độ tự tin `LOW` (`LOW_CONFIDENCE`); có cờ `INSTRUCTION_IN_ANSWER` (`FLAGGED`, cũng ghi vào `exam_sessions.flags`); một lượt lỗi (`AI_FAILED`).
  - Khi mọi câu đã có điểm AI: S_test tạm tính thỏa `|sTestX100 − θ_test × 100| ≤ 500` thì mọi câu tự luận đã trả lời của phiên đều được chuyển (`NEAR_THRESHOLD`).
  - Câu bỏ trống luôn được 0 điểm và không bao giờ chuyển.
  - Phiên còn câu `needs_human` thì NV giữ `PENDING_TEST`, chờ US-4.5.
- **Công bố.** `GradingService.finalizeIfReady(sessionId)` chạy trong một giao dịch và được export cho US-4.5, US-4.6:
  1. khóa phiên;
  2. tính S_test, điểm phần A/B, `skill_scores`;
  3. khóa NV qua `matching`, đọc S_cv `FOR SHARE` (LESSONS §38): CV đang dùng, phiên bản JD mới nhất (≤ phiên bản hiện hành) đã có kết quả, luật và prompt như shortlist (D47). JD lên phiên bản trong `TESTING` (BR-18, D35) không được chấm lại vì Matching chỉ chạy tới `PREFERENCE_SELECTION`, nên phiên bản SV đã chọn NV được dùng;
  4. `computeSFinal`, rồi `PENDING_TEST → TEST_GRADED` qua `transitionTo` với `set: { sCv, sFinal }`. Trang kết quả đọc hai số đã lưu, nên S_final luôn khớp với S_cv và S_test hiển thị;
  5. ghi `results_published_at` và gửi thông báo `EXAM_RESULT_PUBLISHED`.

  Lệch `row_version`, hoặc S_cv chưa có, thì rollback; tác vụ quét thử lại.
- **Tác vụ quét** `GradingScheduler`, mỗi 5 phút, khóa advisory `4_401`:
  1. run `RUNNING` quá 7 ngày thì chuyển `STALE`, lượt còn thiếu thành failure `NO_RESULT` (câu chuyển người chấm với `AI_FAILED`), rồi `finalizeIfReady` cho các phiên đó. Bảy ngày là ba vòng batch 24–48 giờ, như run của Matching (US-3.2);
  2. gửi lại run chưa tới broker sau 10 phút; gửi job cho các đợt đã đóng cửa sổ thi;
  3. `finalizeIfReady` cho các phiên đủ điểm mà chưa công bố, trừ các đợt chưa qua `testing_end`.

  `ThresholdScheduler` (khóa `4_402`) chuyển NV dưới ngưỡng sau hạn phúc khảo.
- **Dữ liệu** (migration `0034`, view `0035`):
  - `exam_sessions`: `score_a`, `score_b`, `s_test` numeric(5,2), `skill_scores`, `flags`, `essay_run_id`, `results_published_at`.
  - `exam_answers`: `auto_score`, `final_score` numeric(6,2), `ai_grading`, `needs_human`, `needs_human_reasons`.
  - Bảng `core.essay_grading_runs`, cột `core.preferences.s_final`, loại thông báo `EXAM_RESULT_PUBLISHED`.
  - `core.preferences.s_cv` (migration `0037`): S_cv đã dùng để tính S_final, ghi cùng lúc; CHECK hai cột cùng có hoặc cùng không.
  - View `core.v_ai_essay_answers` (`session_id`, `question_id`, đề, rubric, đáp án mẫu, bài làm): không có cột nào của SV (BR-03).
- **Phá hòa.** Hàm so sánh chặt thuộc US-5.1 (EPIC-5). US-4.4 chỉ cung cấp S_test, S_cv và `submitted_at`.

**Rationale**:

- Gửi một batch cho cả đợt sau khi hết pha thì giá rẻ nhất (batch giảm 50%, cache dùng được qua mọi bài của một câu), và mọi bài trong đợt được chấm bằng cùng một prompt. Nút gửi sớm đủ cho demo và cho đợt cần điểm sớm.
- Câu ngang nhau trong phần giữ đúng tỷ trọng phần mà Trung tâm đặt trong ma trận, không phụ thuộc thang điểm LLM tự đặt cho rubric. Bản đồ năng lực dùng cùng trọng số với S_test nên HR đọc được hai con số cùng một cách.
- Đáp án mẫu làm hai lượt chấm ổn định hơn, nên ít câu bị chuyển người chấm chỉ vì hai lượt lệch nhau.
- Chấm trắc nghiệm trong giao dịch đóng phiên không thể bị bỏ sót, nên tránh được lỗi của LESSONS §34 mà không cần thêm đường chạy lại.
- Chuyển dưới ngưỡng sau hạn phúc khảo thì phúc khảo còn có tác dụng với NV đó, vì `BELOW_THRESHOLD` là trạng thái cuối. Phân bổ vẫn lọc theo BR-07, nên không phụ thuộc thời điểm này.

**Alternatives considered**:

- **Gom định kỳ mỗi giờ:** người dùng không chọn. Nhiều batch nhỏ, cache kém, nhiều job phải theo dõi.
- **Cộng điểm thô (Σ đạt / Σ tối đa) như AC-1, AC-9 cũ:** người dùng không chọn.
- **Không gửi đáp án mẫu, đúng chữ ARCH:** người dùng không chọn.
- **Chép `ratio.ts` vào `assessment/domain`:** người dùng không chọn.
- **Chấm trắc nghiệm bằng listener `exam.session.closed` cộng tác vụ quét** (task cũ của story): loại. Thêm một đường lỗi mà không thêm gì.
- **Một `custom_id` cho cả hai lượt, phân biệt bằng thứ tự:** loại. Kết quả batch về không theo thứ tự.
- **Công bố ngay khi chấm xong, chỉ ẩn lý do theo tiêu chí tới `testing_end`:** người dùng không chọn.
- **S_cv đúng phiên bản JD hiện hành, đọc lại lúc xem kết quả:** loại. JD lên phiên bản trong `TESTING` thì không có S_cv, NV kẹt `PENDING_TEST`; S_cv đọc lại sau khi chấm lại có thể lệch với S_final đã lưu.
- **Unique run `RUNNING` theo đợt:** loại. Batch có thể chạy tới 24–48 giờ, nên lần gửi sớm sẽ chặn lần gửi sau khi hết pha. Các phiên đã tách nhau qua `essay_run_id`.

**Impact**:

- US-4.4 viết lại AC-1, AC-2, AC-9, AC-12, AC-13, AC-14 và task; 8 → 13 điểm.
- ARCH: *Pipeline từng agent › Grader*, *Các bảng chính*, *Hàng đợi*, *Tác vụ định kỳ*. PRD: *Điểm test (S_test)*. EPIC-3 › *Out of scope* (phá hòa), EPIC-4.
- Code:
  - `packages/shared`: `scoring/ratio.ts`, `contracts/essay-grade.ts`, `schemas/exam-result.ts`, `appeal_window_hours`, `EXAM_RESULT_PUBLISHED`.
  - Migration `0034`–`0037`. Module `assessment`: `domain/scoring.ts`, `needs-human.ts`, `GradingService`, `EssayGradingService`, `GradingScheduler`, `ThresholdScheduler`. `PreferenceGradingService` của `matching`.
  - `ai-service/app/agents/grader/`, prompt `grader/v1`. Web: `/sv/exams/:sessionId/result`, nút "Chấm tự luận".
- Story sau:
  - US-4.5 dùng `needs_human`, `needs_human_reasons`, `finalizeIfReady`.
  - US-4.6 dùng `results_published_at`, điểm móc chặn chuyển dưới ngưỡng, fixture Grader.
  - US-5.1, US-5.2 đọc `preferences.s_final`, `exam_sessions.s_test`, `submitted_at`.
  - US-6.3 đo MAE và kappa từ `ai_grading`.

**Date**: 2026-11-10
**Version**: 0.23.0

### D54. Chấm tay câu tự luận: cột `exam_answers.id`, người chấm thấy hai lượt AI, giảng viên dùng tài khoản CENTER, chấm theo tiêu chí bằng số nguyên, công bố qua `finalizeIfReady` (US-4.5) (chốt điểm mở của US-4.5; bổ sung D53)

**Context**: Story US-4.5 viết ngày 2026-10-07, trước US-4.4 và D53. Phiên Plan ngày 2026-11-11 gặp các điểm sau:

- Story để ngỏ ba điểm và ghi "hỏi trước khi chốt":
  - PRD FR-23 ghi "Cán bộ Trung tâm hoặc giảng viên", nhưng RBAC chỉ có `CENTER`, `STUDENT`, `HR`, `ADMIN`;
  - có cho người chấm thấy điểm AI không, vì người chấm dễ bị neo theo điểm đó;
  - `exam_answers` có khóa chính `(session_id, question_id)`, còn ARCH › *API architecture* dùng `/api/exam-answers/{id}` (`/appeal` của US-4.6).
- US-4.4 cho trang kết quả của SV hiện câu do cán bộ chấm chỉ bằng tổng điểm, không có tiêu chí. Chấm theo tiêu chí ở US-4.5 thì cần biết có đổi trang đó không.
- Hàm dùng chung `finalizeSessionIfComplete()` mà story định tách ra thì đã có: `GradingService.finalizeIfReady` (D53). D53 cũng đã chốt rằng trước `testing_end` thì không công bố gì, trong khi AC-5 cũ viết như thể công bố ngay khi lưu điểm.

**Decision** (người dùng chốt bốn điểm đầu ngày 2026-11-11, đều theo cột Đề xuất; các điểm còn lại nằm trong plan đã được duyệt):

- **Cột `exam_answers.id`** (bigint identity, unique). Khóa chính `(session_id, question_id)` giữ nguyên; các dòng có sẵn được cấp số khi chạy migration. Route `GET /api/exam-answers/{id}/manual-grading`, `PUT /api/exam-answers/{id}/manual-grade`; US-4.6 dùng cùng mã cho `/appeal`.
- **Người chấm thấy cả hai lượt của Grader:** điểm và lý do từng tiêu chí, độ tự tin, cờ; lượt lỗi thì hiện mã lỗi. Màn chấm còn hiện lý do chuyển, đề, rubric, đáp án mẫu và bài làm.
- **Giảng viên dùng tài khoản `CENTER`** do Trung tâm cấp. Không thêm vai trò; chỉ `CENTER` gọi được ba API chấm tay, `HR`, `STUDENT` (và `ADMIN`) nhận `403`.
- **Trang kết quả của SV giữ như US-4.4:** câu do cán bộ chấm chỉ hiện tổng điểm. Điểm từng tiêu chí và ghi chú của người chấm chỉ lưu nội bộ (`exam_answers.manual_grading` và `audit_logs`). US-4.6 xem lại khi làm phúc khảo.
- **Ẩn danh (BR-03):** hàng đợi và chi tiết là whitelist, không có trường nào của SV. Phiên hiện là "Bài #<id>": không màn nào của CENTER nối mã phiên với SV, nên không cần mã mờ riêng. Hàng đợi có thêm tên JD và công ty để người chấm biết bài thuộc đề nào.
- **Chấm theo tiêu chí** (AD-2):
  - Người chấm nhập điểm cho mọi tiêu chí của rubric. Điểm là số nguyên trong `[0, max_points]`, như đầu ra của Grader; không có ô nhập điểm tổng. Code cộng thành `final_score`.
  - Luật kiểm có một nguồn: `manualGradeCriteriaSchemaFor(rubric)` ở `packages/shared`, một `z.tuple` theo rubric. Form của web và domain của API cùng dùng hàm này. Không dùng `superRefine` (LESSONS §10).
  - Sai khoảng điểm, thiếu tiêu chí, thừa tiêu chí hay sai thứ tự thì trả `400 VALIDATION_FAILED`, kèm đường dẫn `criteria.N.points`.
- **Lưu điểm** trong một giao dịch:
  1. khóa dòng `exam_answers` bằng câu không join (LESSONS §12);
  2. câu không phải tự luận có `needs_human` thì trả `404`; đã có `final_score` thì `409 EXAM_ANSWER_ALREADY_GRADED` (kiểm trước, vì sửa điểm sau đó đi qua phúc khảo); lệch `row_version` thì `409 ROW_VERSION_CONFLICT`;
  3. ghi `final_score`, `manual_grading` (`{ criteria: [{ index, points }], note }`), `graded_by`, `graded_at` (theo `Clock`) và tăng `row_version`;
  4. ghi `audit_logs` (`EXAM_ANSWER_GRADED_MANUALLY`, entity `exam_answer`, trước/sau).

  `needs_human` và `needs_human_reasons` giữ nguyên sau khi chấm, như D53.

  Mọi lệnh UPDATE `exam_answers` đều tăng `row_version`, kể cả các hàm ghi của US-4.4 (lượt AI, chuyển người chấm, điểm trắc nghiệm, điểm tự luận). Nhờ vậy, khi lý do chuyển hay lượt AI đổi, người chấm đang giữ bản cũ nhận `409` (AD-8; thêm sau `/code-review`).
- **Công bố qua `finalizeIfReady`, sau khi commit.** Phiên hết câu chờ thì API gọi `GradingService.finalizeIfReady(sessionId)`. Hàm này tự mở giao dịch và tự xử lý `CONFLICT`, `NO_SCV`. Response cho biết chuyện gì xảy ra:
  - `PUBLISHED`: đã công bố;
  - `AFTER_TESTING_END`: chưa qua `testing_end`, tác vụ quét sẽ công bố sau (D53);
  - `WAITING_OTHER_ANSWERS`: phiên còn câu chờ chấm;
  - `NEXT_SWEEP`: lỗi hoặc xung đột; điểm đã lưu, API vẫn trả `200`, tác vụ quét `GradingScheduler` thử lại (LESSONS §34).

  Dữ liệu của response được đọc trong giao dịch lưu điểm. Sau commit chỉ còn bước đếm câu chờ và bước công bố; lỗi ở hai bước này cũng thành `NEXT_SWEEP`, không thành `500` (thêm sau `/code-review`). `finalizeIfReady` chỉ xét `NEAR_THRESHOLD` cho các câu chưa có điểm, nên câu đã chấm tay không bị chuyển lại.
- **Không chặn theo pha.** Hàng đợi chỉ chứa câu đang giữ kết quả của một phiên, và `finalizeIfReady` đã giữ việc công bố tới sau `testing_end`. Chặn thêm thì bài kẹt lại mà không được gì.
- **Không gọi LLM, không phát job AI** (BR-13, Nguyên tắc 2).
- **Dữ liệu** (migration `0038`): `exam_answers` thêm `id`, `row_version`, `manual_grading` JSONB, `graded_by` (→ `users.id`), `graded_at`. CHECK `exam_answers_manual_check`: ba cột `manual_grading`, `graded_by`, `graded_at` cùng có hoặc cùng không. CHECK `exam_answers_manual_final_check`: `manual_grading is null or (needs_human and final_score is not null)` (Nguyên tắc 11).
- **Giao diện:** `/admin/grading` ở cổng Trung tâm. Bảng hàng đợi nhóm theo phiên, lọc theo đợt và lý do, phân trang ở server. Ngăn chi tiết là `Sheet`, form một ô cho mỗi tiêu chí, tổng tự cộng. Trước khi lưu, `AlertDialog` hỏi lại, vì điểm này là điểm cuối của câu. Dùng `Table` của shadcn; không thêm TanStack Table, vì phân trang ở server và nhóm theo phiên không cần nó.

**Rationale**:

- Cột `id` cho một mã ngắn, ổn định, dùng chung cho chấm tay và phúc khảo, đúng route của ARCH. Đường dẫn hai khóa sẽ phải sửa cả ARCH lẫn route của US-4.6.
- Hai lượt AI cho người chấm thấy vì sao câu bị chuyển (lệch bao nhiêu, cờ gì). Nguy cơ bị neo theo điểm AI được chấp nhận: người chấm vẫn phải nhập từng tiêu chí, và mọi lần chấm có audit.
- Thêm vai trò giảng viên thì phải sửa RBAC, cổng, điều hướng và seed, lớn hơn cả story. Tài khoản `CENTER` đủ cho đợt của đồ án.
- Gọi `finalizeIfReady` sau commit thì giữ được một đường công bố duy nhất (D53). Điểm đã lưu không bị rollback chỉ vì bước công bố gặp xung đột.

**Alternatives considered**:

- **Đường dẫn hai khóa `/api/exam-sessions/{sessionId}/answers/{questionId}/manual-grade`:** người dùng không chọn.
- **Chỉ hiện lý do của AI, ẩn điểm; hoặc ẩn hết phần AI:** người dùng không chọn.
- **Vai trò giảng viên riêng:** người dùng không chọn. Nếu cần thì tách story riêng.
- **SV thấy điểm từng tiêu chí của người chấm, có hoặc không kèm ghi chú:** người dùng không chọn ở story này.
- **Tính lại điểm trong cùng giao dịch lưu điểm:** loại. Xung đột ở bước công bố sẽ làm mất cả điểm vừa chấm, và cần thêm một đường công bố thứ hai bên cạnh `finalizeIfReady`.
- **Cho phép số lẻ (0,5 điểm):** loại để khớp với thang của Grader và rubric. `final_score` numeric(6,2) vẫn cho phép đổi sau.

**Impact**:

- US-4.5 viết lại AC-4, AC-5, AC-6, task và bảng *Verification commands*; 3 → 5 điểm.
- ARCH: *API architecture* (nhóm Trung tâm), *Các bảng chính* (`exam_answers`). PRD FR-23: chú thích giảng viên dùng tài khoản `CENTER`.
- Code:
  - `packages/shared/schemas/manual-grading.ts`, `EXAM_ANSWER_ALREADY_GRADED`.
  - Migration `0038`.
  - Module `assessment`: `domain/manual-grade.ts`, `ManualGradingService`, `ManualGradingRepository`, `ManualGradingController`.
  - Web: `features/center/grading/`.
- Story sau: US-4.6 dùng `exam_answers.id`, `row_version`, form chấm theo tiêu chí và `finalizeIfReady`; xem lại việc SV có thấy điểm từng tiêu chí do cán bộ chấm không.

**Date**: 2026-11-11
**Version**: 0.24.0

### D55. Màn Hồ sơ chọn đợt mặc định theo CV của sinh viên; thêm US-1.8, US-1.9, US-2.8 (revision of hành vi màn Hồ sơ của US-1.6; bổ sung D21, D42)

**Context**: Ngày 2026-11-15 người dùng báo lỗi: "cùng một tab, đăng xuất SV A, đăng nhập SV khác (hình như có nộp CV), đăng nhập lại A thì CV của A mất". Log request của container `api` ngày 13/11 cho thấy:

- dữ liệu không mất, và SV kia không nộp CV;
- giữa hai lần A đăng nhập, CENTER mở đợt 6 cho cùng khóa và ngành;
- `GET /api/cvs/me` của A vẫn trả CV ở đợt 1, nhưng màn Hồ sơ mở đợt 6, nơi A chưa có CV;
- A đồng ý điều khoản rồi nộp lại CV vào đợt 6.

Bảng dòng thời gian ở US-1.8 › *Background*. Nguyên nhân: `defaultCampaign` của `cv-page.tsx` (US-1.6) chọn đợt mới nhất đang nhận CV mà không xét SV đã có CV ở đâu. Ô chọn đợt chỉ ghi tên đợt. Một SV được có CV ở nhiều đợt (D40), nên không chặn được bằng quy tắc nghiệp vụ.

Lúc điều tra còn thấy hai lỗi khác, không gây ra sự cố này:

- Web cài access token của bất kỳ tài khoản nào cookie refresh (dùng chung giữa các tab) trả về. Tab cũ vì thế lặng lẽ chạy dưới danh nghĩa tài khoản đăng nhập sau, và request 401 được gửi lại bằng token đó.
- `GET /api/skills` không có `query` trả `500` vì `ORDER BY 0`; log 13/11 có bốn lần.

**Decision** (người dùng chốt ngày 2026-11-15):

- **Thứ tự chọn đợt mặc định của màn Hồ sơ**, khi URL không có `?campaign=` của một đợt SV thấy được:
  1. đợt đang nhận CV mà SV đã có CV đang dùng;
  2. đợt đang nhận CV khác;
  3. đợt của CV đang dùng mới nhất, chưa `DRAFT`, chưa `CLOSED` (cùng quy tắc với shortlist, D47);
  4. đợt mới nhất.

  Trong mỗi bậc, đợt mới hơn đứng trước. Quy tắc là hàm thuần `pickProfileCampaign` ở `packages/shared`, có unit test.
- **Màn Hồ sơ cho biết CV nằm ở đâu.** Ô chọn đợt ghi "Đã có CV" / "Chưa nộp CV" cho từng đợt. Đợt đang xem chưa có CV mà đợt khác có thì hiện `Alert` nêu tên đợt đó, kèm nút chuyển sang, đặt trước thẻ nộp CV.
- **Thêm ba story**, tổng thành 43:
  - US-1.8 sửa màn Hồ sơ (EPIC-1, 3 điểm, làm ngay);
  - US-1.9 phiên nhất quán giữa các tab (EPIC-1, 3 điểm, backlog). Hành vi đã chọn: tab cũ tự tải lại và sang tài khoản mới kèm thông báo; đăng xuất ở một tab thì các tab khác về `/login`;
  - US-2.8 tìm kỹ năng khi query rỗng (EPIC-2, 1 điểm, backlog).

**Rationale**: SV mở "Hồ sơ" để xem hồ sơ của mình, nên đợt đã có CV đứng trước. Đợt mới vẫn hiện thành việc cần làm ở trang chủ, kèm link `?campaign=`. Thông báo và nhãn trạng thái phủ trường hợp còn lại: đợt cũ đã qua hạn nộp nên bậc 2 chọn đợt mới. Hai lỗi phụ thuộc vùng code khác (phiên đăng nhập, module `skills`), nên tách story để mỗi story review gọn.

**Alternatives considered**:

- **Giữ thứ tự cũ, chỉ thêm thông báo và nhãn:** người dùng không chọn, vì SV vẫn rơi vào đợt trống trước.
- **Chọn theo CV mới nhất trước, như shortlist:** người dùng không chọn, vì đợt mới đang nhận CV bị xếp sau một đợt cũ đã qua hạn.
- **Chặn Trung tâm mở hai đợt cùng đối tượng:** loại, vì một SV được có CV ở nhiều đợt (D40) và đây là thay đổi nghiệp vụ lớn hơn lỗi.
- **Gộp ba lỗi vào một story:** người dùng không chọn.

**Impact**:

- Story mới US-1.8, US-1.9, US-2.8.
- PRD › *Epics & User Stories*, EPIC-1, EPIC-2, `sprints/README.md`, AGENTS › *Trạng thái* (số story), `sprint-2026-W46` (mở cho US-1.8).
- Code của US-1.8: `packages/shared/schemas/student-campaign.ts` (`takesCvs`, `campaignOfNewestActiveCv`, `pickProfileCampaign`, `otherCampaignWithCv`); web `features/student/profile/cv-page.tsx`, `intake.ts`, `features/student/home/student-home-page.tsx`. Không migration, không đổi route hay contract API.
- Thêm sau review của US-1.8 (cùng ngày):
  - `Alert` không trỏ tới đợt `CLOSED`, như bậc 3: CV ở đợt đã đóng không còn dùng, nên không được khuyên SV đừng nộp ở đợt đang mở;
  - thông báo trong app và email nêu một đợt ("Đợt thực tập đã mở", nhắc hạn `intake_end`, "Chưa phân tích được CV") dẫn tới `/sv/cv?campaign=<id>`, vì đợt mặc định không còn là đợt mới nhất (`shared/notifications/messages.ts`, `notification/application/email-renderer.ts`; LESSONS §46).

**Date**: 2026-11-15
**Version**: 0.24.1

### D56. Sửa đợt sau khi mở theo pha dùng tham số, hủy đợt có dữ liệu bằng `CANCELLED`, xóa đợt trống; thêm US-1.10 (revision of D27: khóa tên, đối tượng, tham số, chỉ lùi mốc)

**Context**: Ngày 2026-11-15 người dùng yêu cầu "chỉnh sửa đợt xét tuyển sau khi mở, có thể chỉnh sửa hoặc xóa cho trung tâm". D27 khóa tên, đối tượng và tham số khi đợt rời `DRAFT`, chỉ cho lùi mốc chưa tới. Hệ thống chưa có thao tác xóa. Các điểm phải chốt:

- PRD chỉ nói không tự đổi trọng số trong một đợt đang chạy. Tham số đổi sau khi đã chấm thì SV trong cùng đợt bị chấm theo hai thước đo.
- Thu hẹp đối tượng làm SV đã nộp CV không còn thấy đợt (D27: STUDENT thấy đợt khi `target` chứa khóa và ngành).
- Dời mốc sớm hơn làm SV và HR mất thời gian đã được báo.
- Tám bảng có khóa ngoại tới `campaigns` (`consents`, `cvs`, `job_descriptions`, `question_banks`, `essay_grading_runs`, `match_runs`, `match_results`, `preferences`). Xóa cứng phải đi xuyên module (Nguyên tắc 13) và mất dữ liệu audit.

**Decision** (người dùng chốt bốn điểm theo Đề xuất ngày 2026-11-15):

- **Tham số** sửa được khi pha dùng nó chưa bắt đầu, theo bảng `CAMPAIGN_CONFIG_USED_FROM` ở `packages/shared`. Pha tính như `assertPhase`: mốc kết thúc pha hiện tại đã qua thì coi như đã sang pha sau. Chi tiết từng tham số ở US-1.10 › *Tham số theo pha*:
  - `t_test_minutes`, `match_top_m` khóa ngay khi mở. `t_test_minutes` là thời lượng mặc định của ma trận đề, lấy khi tạo ngân hàng câu hỏi trong `INTAKE`. `match_top_m` dùng ở lượt matching chạy tay trong `INTAKE`, và giảm nó sau đó không bỏ được cặp đã chấm. Câu hỏi gửi người dùng lấy `match_top_m` làm ví dụ tham số sửa được trong `INTAKE`; khi lập story mới thấy lượt chạy tay dùng nó.
  - Trọng số S_cv, `theta_cv`, `n_nv`, `require_full_preferences`, `no_preference_policy`, `competition_thresholds` sửa được tới hết `INTAKE`. Đổi trọng số S_cv thì `RecomputeScvService` (US-3.2 AC-11) tính lại các cặp đã chấm, không gọi LLM. Lượt matching lúc hết `intake_end` cũng tính lại trước khi chạy (LESSONS §34).
  - `theta_test`, `alpha`, `beta`, `appeal_window_hours` sửa được tới trước `TESTING`. `k`, `r_max`, `sla_hr_business_days`, `t_offer_days` sửa được tới trước `ALLOCATION_REVIEW`.
  - `reminder_hours_before` sửa được tới `CLOSED`: nó chỉ đổi lúc nhắc, không ảnh hưởng điểm hay thứ tự.
- **Tên** sửa được khi đợt chưa `CLOSED` hay `CANCELLED`. **Đối tượng** chỉ được thêm khóa hoặc ngành, và chỉ khi đợt ở `INTAKE` trước `intake_end`. SV mới thuộc đối tượng nhận "Đợt thực tập đã mở"; dedupe theo người nhận nên SV cũ không nhận lại.
- **Mốc chưa qua** dời được muộn hơn như D27, hoặc sớm hơn nếu không sớm hơn `now + DEADLINE_MIN_NOTICE_HOURS` (24 giờ). Các mốc phải tăng dần, không xóa được mốc, mốc đã qua vẫn khóa. SV thuộc đối tượng và HR của các công ty có JD trong đợt nhận `CAMPAIGN_DEADLINES_CHANGED` (trong app + email). Nhắc hạn tự theo mốc mới, vì dedupe key của nhắc hạn có giá trị mốc (D31).
- Mọi lần sửa sau `DRAFT` bắt buộc có lý do, ghi một dòng audit trước/sau. Sau commit phát `campaign.updated`; `matching`, `notification`, `company` nghe sự kiện này, `campaign` không import các module đó.
- **Hủy đợt**: trạng thái cuối `CANCELLED`, có cạnh từ `INTAKE`, `PREFERENCE_SELECTION`, `TESTING`, `ALLOCATION_REVIEW`, `SUPPLEMENTARY`. Chuyển qua `transitionTo`, lý do bắt buộc. Migration thêm giá trị vào CHECK `campaigns.status`.
  - `assertPhase` từ chối mọi thao tác. Tác vụ định kỳ bỏ qua đợt.
  - STUDENT và HR không thấy đợt (`404`), CENTER và ADMIN vẫn thấy. Dữ liệu giữ nguyên.
  - SV thuộc đối tượng và HR của đợt nhận `CAMPAIGN_CANCELLED`. Link không trỏ tới đợt.
- **Xóa đợt** (`DELETE /api/campaigns/{id}?rowVersion=`) ở mọi trạng thái, khi không bảng nào tham chiếu tới đợt. Khóa ngoại `NO ACTION` của DB quyết định: lỗi `23503` thành `409 CAMPAIGN_HAS_DATA` (Nguyên tắc 11). Audit `CAMPAIGN_DELETED` giữ ảnh trước. Bảng mới trỏ tới `campaigns` phải có khóa ngoại.
- Thông báo cho HR đặt ở module `company`, vì `company` đã import `notification`, nên `notification` không import ngược được.
- Thêm FR-41 và US-1.10 (EPIC-1, 8 điểm, sprint W46). Tổng thành 44 story.

**Rationale**: Khóa theo pha dùng giữ được Nguyên tắc 1 và 9: mọi SV trong đợt được chấm cùng một thước đo, vì tham số chỉ đổi trước khi được dùng. Trọng số S_cv là ngoại lệ có kiểm soát, vì code tính lại được toàn bộ mà không gọi LLM (AD-2). Đối tượng chỉ được mở rộng, nên không ai đã tham gia mất quyền xem đợt. Khi dời mốc sớm, 24 giờ báo trước và thông báo cho SV, HR giúp không ai bị cắt ngang không biết. Khóa ngoại quyết định "đợt trống" nên không cần đếm bảng của module khác, và story sau thêm bảng thì vẫn đúng. Hủy thay cho xóa giữ được audit và dữ liệu để giải trình.

**Alternatives considered**:

- **Sửa mọi tham số mọi lúc, kèm lý do:** người dùng không chọn, vì phải tính lại S_cv/S_final hoặc chấp nhận lệch giữa các SV.
- **Giữ khóa tham số như D27:** người dùng không chọn.
- **Đối tượng sửa tự do:** người dùng không chọn, vì SV ngoài đối tượng mới mất quyền xem đợt đã tham gia.
- **Chỉ lùi mốc như D27; hoặc cho dời sớm mà không thông báo:** người dùng không chọn.
- **Xóa mềm bằng `deleted_at`:** người dùng không chọn, vì mọi module phải tự lọc đợt đã xóa.
- **Chỉ xóa đợt `DRAFT`; hoặc xóa hẳn kèm mọi dữ liệu:** người dùng không chọn. Xóa hẳn còn trái Nguyên tắc 13 và mất audit.
- **Đếm dữ liệu của đợt qua cổng các module đăng ký:** loại, vì khóa ngoại đã quyết định được và không bỏ sót bảng mới.

**Impact**:

- Story mới US-1.10; PRD › GĐ0 (trạng thái "Đã hủy"), *Thông báo*, FR-41, *Epics & User Stories*; EPIC-1; `sprint-2026-W46`; `sprints/README.md`, AGENTS › *Trạng thái* (44 story).
- ARCH › *Các module* (`campaign`, `notification`), *Các bảng chính* (`campaigns`), *API architecture*.
- Code dự kiến:
  - `packages/shared`: `states/campaign.ts`, `schemas/campaign.ts`, `schemas/notification.ts`, `schemas/errors.ts`.
  - API: module `campaign` (`running-edit.ts` thay `deadline-change.ts`, `cancel`, `delete`); listener ở `matching`, `notification`, `company`; migration `0039`.
  - Web: `features/center/campaigns/`, `shared/notifications/messages.ts`.
- US-5.5, US-6.1, US-6.5 phải xử lý đợt `CANCELLED`.

**Date**: 2026-11-15
**Version**: 0.25.0 (dự kiến)

### D57. Phần D (xác minh CV): sinh câu khi đợt sang `TESTING`, chỉ số theo ngưỡng hằng số, hai job AI, ID câu dùng chung sequence (US-4.8)

**Context**: Story US-4.8 để mở 6 điểm: tên agent/queue/bảng, cách tính chỉ số, kiểu agent, lúc sinh câu, thời gian phần D, ai xem chỉ số. `PUT /api/me/preferences` xóa rồi tạo lại mọi dòng NV, nên `preference_id` đổi tới khi đợt rời `PREFERENCE_SELECTION`.

**Decision** (người dùng chốt ngày 2026-11-16; các điểm còn lại theo Đề xuất của story):

- Câu được sinh khi đợt ở `TESTING`: tác vụ quét mỗi phút chọn NV `PENDING_TEST` chưa có phiên, JD bật phần D; một job `CV_VERIFY_GENERATE` (`ai.cv_verification.generate`) cho mỗi NV. Phiên bắt đầu trước khi câu `READY` thì không có phần D.
- Chỉ số = trung bình CONSISTENT 1 / PARTIAL 0,5 / INCONSISTENT 0 / NO_ANSWER 0, ×100 half-up. Mức Cao ≥ 75, Trung bình ≥ 40, còn lại Thấp; ngưỡng là hằng số ở `@srm/shared`, không phải tham số đợt.
- Thời gian phần D tính chung trong T_test. SV không xem chỉ số. CENTER xem qua `GET /api/exam-sessions/{id}/cv-trust` và trong Sheet chấm tay; HR xem ở US-5.3.
- Workflow structured output, không có công cụ. Phiên đóng thì job `CV_VERIFY_EVALUATE` (`ai.cv_verification.evaluate`) trả nhận định từng câu; AI Service đặt `NO_ANSWER` cho câu trống mà không gọi LLM, hạ nhận định có trích dẫn không khớp (RapidFuzz < 85).
- Bật/tắt phần D là cột của `question_banks`, không nằm trong contract `ExamBlueprint` mà Test Generator đọc. `cv_verification_questions.id` lấy chung `core.questions_id_seq`; câu D nằm ở `exam_sessions.verification_question_ids`, không ở `question_ids`.

**Rationale**: Sinh sau khi NV chốt thì không tốn lượt gọi LLM cho NV bị sửa. Ngưỡng hằng số đủ cho một chỉ số chỉ để tham khảo, như mặc định ma trận đề (D49). Cột riêng giữ nguyên contract và fixture của Test Generator (LESSONS §31). Dùng chung sequence thì phòng thi (Redis, tự lưu) không phải phân biệt hai loại ID, còn tách cột thì chấm điểm không thể đọc nhầm phần D (AC-6).

**Alternatives considered**: sinh khi SV lưu NV (người dùng không chọn); ngưỡng trong `campaigns.config` (không chọn); cộng thêm thời gian cho phần D (không chọn); thêm phần D vào `ExamBlueprintSchema` (loại: phải backfill JSONB, đổi khóa fixture); khóa tổng hợp `(part, id)` cho câu của đề (loại: sửa cả hàng chờ tự lưu của web).

**Impact**: ARCH › *Agent*, *Pipeline*, *Tác vụ định kỳ*, *Các bảng chính*, *Hàng đợi*; PRD GĐ5. Code: `packages/shared` (contract, `cv-trust`, `exam-session`), migration `0040`–`0041`, module `assessment`, `ai-service/app/agents/cv_verification/`, web `question-bank`, `exam`, `grading`.

**Date**: 2026-11-16
**Version**: 0.26.0 (dự kiến)

### D58. Thêm nhà cung cấp LLM OpenAI và DeepSeek: chọn thủ công, chỉ dữ liệu giả, Chat Completions, batch inline cho DeepSeek (US-2.9) (revision of D34, D46)

**Context**: Người dùng không có key Gemini hay Claude; ngày 2026-11-18 Gemini còn trả `503` quá tải. D34 chỉ có `gemini | anthropic | fixture`; D46 giả định nhà cung cấp nào cũng có Batch API. Tài liệu đọc ngày 2026-11-19: DeepSeek chỉ có JSON mode (`json_object`), không có Batch API, và chỉ đọc PDF qua Files API (`file_id`), không nhận nội dung file gửi kèm request. TERMS_V2 chỉ ghi tên Google và Anthropic.

**Decision** (người dùng chốt ba điểm đầu ngày 2026-11-19):

- **Chọn thủ công** bằng `LLM_PROVIDER=openai|deepseek`. Không tự chuyển nhà cung cấp khi lỗi, để cả đợt được chấm bởi một model (D46).
- **Chỉ dữ liệu giả** với hai nhà cung cấp mới; chưa làm TERMS_V3. DeepSeek xử lý dữ liệu ở Trung Quốc.
- **Batch:** OpenAI dùng Batch API thật. File input xóa sau khi đọc; file output/error đặt hạn 2 ngày thay vì 30 ngày, không xóa ngay, vì bộ poll lỗi trước khi commit sẽ đọc lại (file đã mất thì gửi lại request). DeepSeek dùng `InlineBatchProvider`: `submit` không gọi mạng, `results` gửi từng request lúc bộ poll chạy, song song tối đa `LLM_INLINE_BATCH_CONCURRENCY`, giá thường. Câu trả lời lưu vào `llm-logs` ngay khi về, nên lần đọc lại (bước sau lỗi, worker chết) chỉ gửi request chưa có câu trả lời. Bộ poll để dòng `ai.llm_batches` của nhà cung cấp hay model khác cấu hình hiện tại chờ, không đọc hay gửi lại (sau review).
- **Một thư viện `openai`, gọi Chat Completions** cho cả hai; DeepSeek đổi `base_url`. Không dùng Responses API, vì DeepSeek chỉ tương thích đầy đủ với Chat Completions; Chat Completions của OpenAI mặc định `store=false`.
- **JSON:** OpenAI dùng `json_schema`, bật `strict` chỉ khi mọi object có đủ thuộc tính trong `required`. Lý do: strict mode bắt buộc vậy, còn `strict_json_schema` giữ `required` của Pydantic. DeepSeek dùng `json_object`; adapter thêm một system message cố định chứa JSON Schema của agent, và gửi `shared` + `user` thành một chuỗi. Pydantic vẫn kiểm mọi câu trả lời.
- **Effort và model:** OpenAI giữ low/medium/high; DeepSeek gửi low/high/high, vì DeepSeek không có `medium`. Model mặc định `gpt-6.2-sol`, `deepseek-flash`. Giá DeepSeek lấy giờ cao điểm làm cận trên.
- **CV bản scan:** OpenAI nhận part `file` (data URL). DeepSeek từ chối trước khi gửi (lỗi không thử lại), vì tải file lên Files API của DeepSeek là một luồng khác và chưa kiểm được khi chưa có key; CV có chữ không bị ảnh hưởng.

**Rationale**: Thêm adapter sau `LLMProvider` / `BatchProvider` giữ logic quyết định ở lõi chung (D34). Strict có điều kiện thì không phải biến đổi schema rồi bỏ `null` ngược lại khi nhận.

**Alternatives considered**: tự chuyển khi lỗi; làm TERMS_V3 ngay; OpenAI cũng gửi từng request (người dùng không chọn cả ba; cách cuối làm matching tốn gấp đôi). Tải CV scan lên Files API của DeepSeek (để sau, khi có key để kiểm). Responses API (loại vì lý do trên). Biến đổi schema để luôn bật strict (loại: phải nhớ trường nào vốn tùy chọn để bỏ `null`).

**Impact**: ARCH › *Tech stack*, *Chọn model*; AGENTS › *Stack*, *Gọi LLM*; DEPLOY.md; `ai-service/app/llm/`; migration `0042` (CHECK `provider` của `ai.llm_calls`, `ai.llm_batches`). Muốn gửi CV thật cho OpenAI hay DeepSeek thì phải có TERMS_V3 (D30, D37).

**Date**: 2026-11-19
**Version**: 0.27.0

### D59. OpenAI chạy mọi agent ở effort `medium` (US-2.9) (revision of D58)

**Context**: D58 cho OpenAI gửi thẳng effort của agent (low/medium/high theo `EFFORT_BY_AGENT`, ARCH › *Bản đồ sử dụng LLM theo giai đoạn*).

**Decision** (người dùng chốt ngày 2026-11-19): với `LLM_PROVIDER=openai`, adapter luôn gửi `reasoning_effort: medium`, kể cả với lượt gọi batch. Agent vẫn truyền effort riêng, và `ai.llm_calls.effort` vẫn ghi mức của agent; còn mức thật sự được gửi thì nằm trong params của `llm-logs`. Gemini, Claude và DeepSeek không đổi.

**Rationale**: người dùng chỉ muốn một mức effort khi chạy với OpenAI. Ánh xạ trong adapter (giống `DEEPSEEK_EFFORT`) thì không phải sửa agent hay bảng effort chung.

**Impact**: `OPENAI_EFFORT` trong `ai-service/app/llm/providers/openai_provider.py`; ARCH › đặc điểm API của OpenAI.

**Date**: 2026-11-19
**Version**: 0.27.0

### D60. Validator chạy khi Trung tâm yêu cầu, Trung tâm xem và loại câu, phần xác minh CV đổi thành C; thêm US-4.10, US-4.11, US-4.12 (revision of D50, D57; bổ sung D49)

**Context**: Ngày 2026-11-19 người dùng xem ngân hàng của JD 5 (96 câu) và nêu bốn vấn đề. Thứ nhất, job sinh câu tốn khoảng 20 request, vì mỗi vòng gồm một lượt sinh và một lượt Validator, nhắm 4× và tự sinh bù (D50). Thứ hai, tab ngân hàng chỉ cho thấy ma trận một đề, không cho xem câu nào. Thứ ba, ô độ phủ in "Đạt 4/3". Thứ tư, các phần hiện A, B, D, vì chữ C từng dành cho bài lập trình đã bỏ (Q7, D49).

**Decision** (người dùng chốt ngày 2026-11-19):

- **Validator tách khỏi job sinh câu.** `QUESTIONS_GENERATE` chỉ sinh câu và kiểm bằng code. Câu qua kiểm được lưu `DRAFT`: chưa ai kiểm, nhưng dùng được. Một ô đủ khi có ≥ 3× câu `DRAFT` + `VALIDATED`. Hệ số nhắm khi sinh giảm 4× → 3×, ngân sách token của job sinh trở lại 400K. Validator chạy khi CENTER bấm "Kiểm câu bằng AI", qua job `QUESTIONS_VALIDATE` riêng; job này không sinh bù. Khóa ngân hàng không chờ AI kiểm; phòng thi rút cả câu `DRAFT`. Thêm bước `DRAFT → RETIRED` (US-4.10).
- **Trung tâm là người kiểm.** Trung tâm xem mọi câu của ngân hàng, có đáp án và kết quả kiểm, và loại câu kèm lý do: trước khi khóa thì `REJECTED` (Generator sinh bù, prompt nhận lý do), sau khi khóa thì `retireQuestion()` (US-4.11). US-4.9 và US-4.6 giữ nguyên.
- **Phần xác minh CV đổi mã `D` → `C`**, cả trong code (`CV_VERIFICATION_PART`). Bài lập trình ghi là phần mở rộng, không đánh chữ (US-4.12).
- Ba story mới, 16 điểm, thứ tự đề xuất US-4.12 → US-4.10 → US-4.11.

**Rationale**: Bỏ lượt kiểm ở mỗi vòng và nhắm 3× giảm số request của JD 5 từ khoảng 20 xuống khoảng 6. D50 loại phương án "job kiểm riêng" vì vòng sinh bù phải đi qua backend; nay Trung tâm bấm "Sinh câu còn thiếu" khi ô thiếu, nên lý do đó không còn. Người kiểm thấy cả đáp án và rubric, bắt được lỗi Validator không thấy. Giữ tên `VALIDATED` (nghĩa: AI đã kiểm đạt) thì không phải chuyển dữ liệu. Câu của phần xác minh CV không lưu kèm chữ phần (D57), nên đổi mã không cần migration dữ liệu.

**Alternatives considered**: xóa hẳn Validator; giữ Validator trong job nhưng tắt bằng cờ cấu hình; chỉ xem câu mà không loại được; đổi chữ trên giao diện mà giữ mã `D`; bỏ chữ cái của phần xác minh CV. Người dùng không chọn các phương án này.

**Impact**: PRD GĐ5 (*Cấu trúc đề*, *Quy trình sinh đề*), FR-18, FR-25, *Kiến trúc AI*, *Risks*, bảng EPIC-4; ARCH › *Agent*, *Pipeline › Test Generator*, *Xác minh CV*, bản đồ LLM, *Các bảng chính*, *Hàng đợi*, *API architecture*; EPIC-4; `sprints/README.md` (48 story). US-6.3 chỉ đo được tỷ lệ câu hợp lệ của Validator khi Trung tâm có chạy kiểm bằng AI.

**Date**: 2026-11-19
**Version**: 0.27.0 (chưa có code)

### D61. Duyệt đề mẫu: người duyệt, thời điểm, cỡ mẫu; màn "Duyệt JD" giữ JD đã duyệt (US-4.9)

**Context**: US-4.9 để năm điểm "hỏi trước khi chốt": giảng viên không có vai trò trong RBAC; PRD đặt bước duyệt mẫu trước khi khóa nhưng story chạy sau US-4.2; ô thiếu câu sau khi loại; cỡ mẫu; bảng lưu kết quả. Khi bắt đầu story, người dùng báo thêm: Trung tâm duyệt JD xong thì JD biến mất khỏi màn "Duyệt JD" (màn chỉ lấy `PENDING_APPROVAL`), nên tab "Ngân hàng câu hỏi" chỉ còn mở được qua link.

**Decision** (người dùng chốt ngày 2026-11-19, theo đề xuất của story):

- Giảng viên duyệt bằng tài khoản `CENTER`; HR chỉ duyệt JD của công ty mình (BR-11).
- Duyệt được cả trước và sau khi khóa. Câu bị báo lỗi bị loại ngay qua `retireQuestion()` trong cùng giao dịch; ngân hàng đã khóa thì tăng `version`. Khóa và phòng thi không chờ duyệt.
- Ô thiếu câu sau khi loại: chỉ cảnh báo trên tab ngân hàng của Trung tâm, không sinh câu thay, không gửi thông báo.
- Cỡ mẫu là tham số đợt `bank_review_sample_size` (mặc định 10, 1–50), sửa được tới khi đóng đợt vì không điểm nào phụ thuộc nó. Kết quả lưu ở bảng `question_reviews`.
- Màn "Duyệt JD" có bộ lọc trạng thái, mặc định "Tất cả" (chờ duyệt và đã duyệt trở đi), JD chờ duyệt xếp đầu. Phạm vi này thêm vào US-4.9.

**Rationale**: Không thêm vai trò mới cho một bước tùy chọn. Duyệt sau khi khóa vẫn có ích vì cơ chế tăng phiên bản (FR-18) đã có. Sinh câu sau khi khóa sẽ mở lại ngân hàng, trái D50.

**Impact**: PRD GĐ0 (tham số), FR-19; ARCH › *Các bảng chính* (`question_reviews`), *API architecture*; US-4.9. US-4.11 (Trung tâm loại câu bằng tay) dùng chung cảnh báo ô thiếu câu.

**Date**: 2026-11-19
**Version**: 0.29.0

### D62. Trung tâm và HR tự thêm câu hỏi bằng form hoặc import file; thêm US-4.13 (bổ sung D49, D60, D61)

**Context**: Ngày 2026-11-21 người dùng muốn Trung tâm hoặc HR tự thêm câu vào ngân hàng của JD, bằng cách điền form hoặc import file. Đến nay mọi câu do Test Generator sinh (D49). `questions` bắt buộc có `draft_id`, `model`, `prompt_version`. HR chỉ xem đề mẫu (D61), và route xem toàn bộ câu chỉ cho CENTER (US-4.11).

**Decision** (người dùng chốt ngày 2026-11-21):

- CENTER thêm câu cho mọi JD của đợt. HR chỉ thêm cho JD của công ty mình (BR-11), và chỉ thấy câu do HR của công ty thêm (tính theo công ty, không theo từng tài khoản); HR không thấy câu AI hay câu Trung tâm thêm. Câu thêm tay ở trạng thái `DRAFT`, dùng được ngay và được tính vào độ phủ. Không có bước duyệt riêng: Trung tâm thấy mọi câu, biết ai thêm, và loại được như câu AI.
- Import nhận cả `.xlsx` và `.csv`, cùng một bộ cột theo file mẫu. Đọc bằng exceljs, đã có ở ARCH › *Thư viện chính*.
- Chỉ thêm khi ngân hàng `OPEN` và không có run đang chạy. Ngân hàng đã khóa thì `409`, như sửa ma trận.
- Import có bước xem trước: server kiểm mọi dòng theo luật của `submit_questions()`, báo lỗi theo dòng và cột, chưa lưu gì. Khi lưu thì lưu tất cả hoặc không lưu câu nào, trong một giao dịch.
- Câu thêm tay không phải kết quả của LLM, nên không có `model`, `prompt_version`: Nguyên tắc 12 chỉ áp cho kết quả của LLM. Cột `questions.source` phân biệt hai nguồn. Test Generator đọc câu thêm tay qua một view để đếm độ phủ và kiểm trùng.
- Thêm US-4.13 (8 điểm) và FR-42.

**Rationale**: Trung tâm và doanh nghiệp thường đã có câu hỏi dùng thật. Câu thêm tay qua cùng luật kiểm và cùng ma trận với câu AI, nên đề vẫn tương đương (BR-05). HR chỉ thấy câu của mình, nên phạm vi HR xem vẫn như D61. Chặn thêm sau khi khóa giữ D50: ngân hàng đã khóa chỉ đổi khi loại câu.

**Alternatives considered**: HR thấy cả ngân hàng; câu của HR chờ Trung tâm duyệt mới dùng được; chỉ nhận `.xlsx` hoặc chỉ nhận `.csv`; cho thêm sau khi khóa và tăng phiên bản; lưu các dòng hợp lệ, bỏ dòng lỗi. Người dùng không chọn các phương án này.

**Impact**: PRD GĐ1, GĐ5 (*Quy trình sinh đề*), FR-42, bảng EPIC-4; BRIEF; EPIC-4; `sprints/README.md` (49 story). ARCH (`questions`, view cho AI Service, API, pipeline Test Generator) cập nhật khi làm US-4.13. US-4.11 thêm nguồn của câu vào danh sách; "Kiểm câu bằng AI" (US-4.10) bỏ qua câu thêm tay.

**Date**: 2026-11-21
**Version**: 0.30.0 (chưa có code)

### D63. Phá hòa cuối của Allocation Engine, SV thiếu GPA, k đọc chính xác (US-5.1) (chốt điểm mở của US-5.1)

**Context**: PRD › *Điểm tổng hợp (S_final)* chỉ ghi "GPA cao hơn". ARCH › *Allocation Engine* ghi "cuối cùng so mã sinh viên" mà không ghi chiều so. `gpa4` có thể null khi CV không ghi GPA và JD không đặt `min_gpa`. AC-8 ghi "k quy về ×100", nhưng `campaigns.config.k` (US-1.4) không giới hạn số chữ số thập phân.

**Decision** (người dùng chốt hai điểm đầu ngày 2026-11-24):

- Mức phá hòa cuối: `student_code` nhỏ hơn xếp trên, so theo code unit, không theo locale.
- Ở mức GPA, SV thiếu GPA xếp sau mọi SV có GPA. Hai SV cùng thiếu GPA thì so tiếp thời điểm nộp bài.
- `computeCapacity` đọc k như phân số thập phân chính xác (`1.1` = 11/10, `1.333` = 1333/1000) và lấy trần bằng bigint, nên k không phải giới hạn ở hai chữ số thập phân.

**Rationale**: So theo code unit cho cùng thứ tự trên mọi máy và runtime, còn `localeCompare` phụ thuộc ICU. SV thiếu GPA thì không có căn cứ để xếp trên người có GPA. Đọc k chính xác vẫn giữ Nguyên tắc 9 mà không phải đổi schema đợt đã phát hành.

**Alternatives considered**: So mã giảm dần; bỏ qua mức GPA khi một bên thiếu. Người dùng không chọn hai phương án này. Thêm `multipleOf(0.01)` cho k rồi nhân ×100: loại, vì phải đổi schema của US-1.4 mà kết quả không chính xác hơn.

**Impact**: PRD › *Điểm tổng hợp (S_final)*; ARCH › *Allocation Engine*. US-5.2, US-5.4 dựng `RankKey` với `gpa: null` khi SV thiếu GPA.

**Date**: 2026-11-24
**Version**: 0.32.0

### D64. Vòng phân bổ: module sở hữu `nominations`, điều chỉnh tay, điều kiện chạy, kênh thông báo (US-5.2) (chốt điểm mở của US-5.2; sửa ARCH › Các module)

**Context**: Story US-5.2 để năm điểm "hỏi trước khi chốt". ARCH xếp "Đề cử" vào module `review`, nhưng chạy, điều chỉnh, công bố ghi `allocation_rounds` và `nominations` trong cùng giao dịch, còn HR (US-5.3) cần biết vòng đã công bố chưa: `review` sở hữu thì hai module phụ thuộc vòng tròn. GĐ7 ghi "sau khi hết hạn test và phúc khảo" khi US-4.6 (phúc khảo) chưa làm. PRD › Thông báo để trống kênh của *Công bố đề cử*.

**Decision** (người dùng chốt bốn điểm đầu ngày 2026-11-24; các điểm còn lại theo đề xuất của story):

- `allocation` sở hữu cả `allocation_rounds` và `nominations`; US-5.3 đọc và chuyển trạng thái đề cử qua service export của `allocation`. `review` còn HR duyệt, yêu cầu bổ sung, SLA.
- Điều chỉnh tay tạo cặp không đạt BR-07 hoặc làm JD vượt C_j bị từ chối `422` (`NOMINATION_NOT_ELIGIBLE`, `NOMINATION_OVER_CAPACITY`); cặp bất ổn định do điều chỉnh chỉ là cảnh báo.
- Chạy phân bổ bị chặn `409 ALLOCATION_NOT_READY` khi còn NV `PENDING_TEST`, bài còn trong `appeal_window_hours`, hoặc phúc khảo đang mở (móc `THRESHOLD_HOLDS` cho US-4.6).
- *Công bố đề cử* (`NOMINATIONS_PUBLISHED`) chỉ trong app: SV biết nơi được đề cử hoặc đang chờ vòng sau; HR mỗi JD biết số đề cử.
- Theo đề xuất: chạy lại khi vòng còn `DRAFT` ghi đè dòng cũ (`unique(campaign_id, round_no)`) và có audit; đề cử của dự thảo mang `NOMINATED` nên partial unique BR-08 có hiệu lực từ dự thảo; model, prompt của matching và Grader nằm trong `input_snapshot` theo từng cặp; vòng đời đề cử là đoạn từ `NOMINATED` của vòng đời hồ sơ ứng tuyển (cùng mã, cùng cạnh, `DECLINED` gồm cả quá hạn).

**Rationale**: Một module ghi cả vòng lẫn đề cử thì một giao dịch đủ, và không có phụ thuộc vòng. BR-07, BR-09 là quy tắc tuyệt đối của PRD. Chạy sau hạn phúc khảo để điểm không đổi sau khi đã phân bổ. Thông báo trong app vì người dùng chọn.

**Alternatives considered**: `review` sở hữu `nominations` (đề cử mang `published_at` để `review` khỏi gọi `allocation`); cho điều chỉnh vượt quy tắc kèm cảnh báo; chỉ chặn NV chưa chấm; gửi cả email. Người dùng không chọn các phương án này.

**Impact**: ARCH › *Các module*, *Các bảng chính*, *API architecture*; PRD › *Thông báo*. US-5.3 dùng `nominations` qua `allocation`; US-4.6 thay `THRESHOLD_HOLDS`; US-5.5 mở rộng `AllocationRoundService.run` cho `round_no > 1`.

**Date**: 2026-11-24
**Version**: 0.33.0

### D65. HR duyệt đề cử: hồ sơ HR xem, tóm tắt AI, SLA, Q5, đường đọc dữ liệu (US-5.3) (chốt điểm mở của US-5.3 và Q5)

**Context**: Story US-5.3 để năm điểm "hỏi trước khi chốt": hồ sơ năng lực HR xem có che thông tin nhạy cảm không; tóm tắt hồ sơ bằng LLM chưa có queue, agent, chỗ lưu; SLA "5 ngày làm việc" không nói ngày lễ; kênh của *Nhắc hạn duyệt hồ sơ; quá SLA*; Q5. Theo D64, `allocation` sở hữu `nominations` và phụ thuộc `student`, nên `student` và `allocation` không đọc được dữ liệu của `review`.

**Decision** (người dùng chốt bốn điểm đầu ngày 2026-11-24; các điểm còn lại theo đề xuất của story):

- HR xem `cvs.profile` (không có phần PII riêng) và CV gốc, vì SV đã đồng ý chia sẻ CV với doanh nghiệp được đề cử (GĐ2).
- Không làm tóm tắt hồ sơ bằng LLM trong US-5.3; tách thành US-5.6 (`backlog`) để người dùng quyết có làm hay không. AC-11 bỏ khỏi US-5.3.
- Hạn HR = `published_at` + `sla_hr_business_days` ngày làm việc, thứ Hai–thứ Sáu theo giờ Việt Nam (UTC+7), không có lịch nghỉ lễ; nhắc khi còn 2 ngày làm việc. *Nhắc hạn*, *quá SLA* (HR và Trung tâm) và *Yêu cầu bổ sung hồ sơ* (Trung tâm) chỉ trong app. Hết hạn không tự quyết định gì (BR-13).
- Q5 chốt theo Đề xuất: HR không chọn SV ngoài đề cử; test duyệt danh sách route có `@Roles('HR')`.
- Theo đề xuất: gia hạn là bảng chỉ ghi thêm `review_deadline_extensions` theo (vòng, JD), bản mới nhất là hạn, phải sau hạn hiện tại và sau lúc gia hạn; yêu cầu bổ sung tối đa một lần mỗi vòng đã công bố cho mỗi JD, chỉ lưu và báo Trung tâm, cách dùng chốt ở US-5.5; quyết định lần hai trả `409 NOMINATION_ALREADY_DECIDED` (không phải `422 INVALID_TRANSITION`).
- Đường đọc: HR mở CV qua file id `nomination:{id}` (resolver của `review`, kiểm BR-11), không qua `cv:{id}`; SV đọc lý do từ chối qua `GET /api/me/nomination-reviews` của `review`, `me/allocation-results` thêm `nominationId` để ghép.

**Rationale**: HR đã xem được CV gốc, che hồ sơ năng lực không bảo vệ thêm gì. Tóm tắt AI chỉ để tham khảo và cần thêm hợp đồng message, agent, prompt. Ngày làm việc tính theo giờ Việt Nam để cuối tuần không lệch 7 giờ. Đường đọc mới tránh phụ thuộc vòng giữa `student`, `allocation` và `review`.

**Alternatives considered**: `profile_masked` cho HR; làm tóm tắt AI ngay; gửi cả email cho lời nhắc; cột `nominations.review_due_at` (đề xuất cũ của story: `allocation` phải biết SLA); cho `student` tra đề cử qua registry. Người dùng không chọn hoặc story không dùng các phương án này.

**Impact**: ARCH › *Các bảng chính*, *API architecture*, *Tác vụ định kỳ*, *Bản đồ sử dụng LLM* (dòng GĐ8 chờ US-5.6); PRD › Q5, *Thông báo*, EPIC-5 (thêm US-5.6). US-5.4 đọc `INTERVIEW` qua `NominationService`; US-5.5 đọc `SupplementRequestService.listOfCampaign` và `ReviewDeadlineService.deadlinesOf`.

**Date**: 2026-11-24
**Version**: 0.34.0

### D66. Phỏng vấn, Dự bị, lời mời: thời hạn Dự bị, Q4, ai đưa Dự bị lên Đạt, kênh thông báo (US-5.4) (chốt điểm mở của US-5.4 và Q4)

**Context**: Story US-5.4 để bốn điểm "hỏi trước khi chốt": PRD có "hết thời hạn dự bị thì về hàng chờ" nhưng bảng tham số GĐ0 không có tham số này; Q4 (SV từ chối lời mời) chưa chốt; PRD không nói hệ thống tự đưa Dự bị lên Đạt hay HR chọn; PRD › Thông báo để trống kênh của lịch phỏng vấn, kết quả và lời mời, SV nhận/từ chối. D64 đã cho đề cử `PASSED → DECLINED` cả khi quá hạn.

**Decision** (người dùng chốt bốn điểm đầu ngày 2026-11-29; các điểm còn lại theo đề xuất của story):

- Thời hạn Dự bị là tham số `reserve_ttl_days` (1–60, mặc định 7 ngày lịch, tính từ lúc HR nhập kết quả), khóa từ `ALLOCATION_REVIEW`. Hết hạn thì Dự bị → Đóng, SV về hàng chờ. JD nhận đủ chỉ tiêu thì các Dự bị còn lại đóng ngay.
- Q4 chốt theo Đề xuất, thành tham số `offer_decline_policy`: `DEMOTE` (mặc định, xếp sau mọi SV ở mọi vòng còn lại của đợt) hoặc `EXCLUDE` (không xét nữa), khóa từ `ALLOCATION_REVIEW`. Quá hạn T_offer xử lý như từ chối. US-5.4 chỉ ghi nhận (đề cử `DECLINED`, `offers.status` phân biệt `DECLINED`/`EXPIRED`); US-5.5 áp vào phân bổ.
- Có suất trống (từ chối, quá hạn) thì hệ thống tự đưa SV Dự bị xếp cao nhất của JD (S_final rồi phá hòa của US-5.1) lên Đạt, gửi lời mời và báo HR. Không có Dự bị thì suất để trống cho vòng bổ sung.
- Mọi thông báo của GĐ9 chỉ trong app.
- HR chỉ chọn Dự bị khi JD đã hết suất (đã nhận + chờ trả lời ≥ chỉ tiêu); còn suất thì `409 INTERVIEW_RESERVE_PLACES_LEFT` (người dùng chốt sau review, để suất trống không bị bỏ không trong khi SV Dự bị chờ tới hết hạn).
- Theo đề xuất: `interviews`, `offers` có `status` theo bảng chuyển (`response` của ARCH thành `status` có `PENDING`), `unique(nomination_id)` ở cả hai; BR-14 chống đua bằng `pg_advisory_xact_lock(5401, hashtext(jdId))` lấy trước mọi khóa khác; JD đủ chỉ tiêu đi `APPROVED → RECRUITING → FILLED` (chưa story nào chuyển sang `RECRUITING`); "SV trong đợt" và cờ BR-16 suy ra từ đề cử, không thêm cột.

**Rationale**: Bảy ngày đủ cho một hoặc hai lượt lời mời (T_offer 3 ngày) mà không giữ SV quá lâu (BR-08 chặn SV Dự bị vào vòng bổ sung). Tự đưa lên Đạt là quy tắc tất định, giải thích được, không để suất trống khi HR chậm. Thông báo trong app như US-5.2, US-5.3.

**Alternatives considered**: mặc định 3 ngày hoặc không có hạn; mặc định `EXCLUDE`, hay chỉ hạ ưu tiên không tham số; HR chọn người lên Đạt; gửi email cho SV hoặc cho mọi người. Người dùng không chọn các phương án này.

**Impact**: PRD › Q4, GĐ0 (bảng tham số), GĐ9, *Thông báo*; ARCH › *Các module*, *Các bảng chính*, *API architecture*, *Tác vụ định kỳ*. US-5.5 đọc đề cử `DECLINED` và `offer_decline_policy` khi dựng đầu vào vòng sau, đếm đã nhận / đang trong quy trình qua `NominationService.slotCounts`.

**Date**: 2026-11-29
**Version**: 0.35.0

### D67. Vòng bổ sung và đóng đợt: phạm vi, sức chứa C_j(r), điều kiện đóng đợt, đường đọc hạn HR (US-5.5) (chốt điểm mở của US-5.5; thêm US-5.7)

**Context**: Story US-5.5 để năm điểm "hỏi trước khi chốt". Khi lập plan thấy thêm: phòng thi, công bố kết quả và tác vụ quét đóng NV chỉ chạy ở pha `TESTING` trước `testing_end`, nên cho NV mới làm test ở vòng bổ sung phải sửa cả phần đó; bảng chuyển của đợt chỉ có `SUPPLEMENTARY → CLOSED`, nên đợt không cần vòng bổ sung (mọi SV đã có nơi) không đóng được; `allocation` không gọi được `ReviewDeadlineService` vì `review` đã phụ thuộc `allocation`.

**Decision** (người dùng chốt bốn điểm ngày 2026-11-29):

- Tách SV thêm NV mới và bài test ngắn (AC-2, AC-3 cũ) thành US-5.7 (`backlog`, 8 điểm). US-5.5 xét lại các NV còn ở *Chờ vòng sau*; MVP "1 vòng bổ sung" vẫn đạt.
- "Đang trong quy trình" của C_j(r) gồm `NOMINATED` (chờ HR) cùng `INTERVIEW`, `PASSED`, `RESERVE`, đếm trên các vòng đã công bố.
- Đóng đợt bị chặn (`409 CAMPAIGN_CLOSE_BLOCKED`) khi chưa có vòng công bố, còn vòng dự thảo, hoặc còn đề cử thuộc BR-08; thêm cạnh `ALLOCATION_REVIEW → CLOSED`.
- Theo đề xuất: `unique(campaign_id, student_id, jd_id)` trên `nominations` (BR-12, mọi cặp đã kết thúc); JD có yêu cầu bổ sung hồ sơ chỉ được đánh dấu, thuật toán không đổi; thông báo `SUPPLEMENTARY_ROUND_OPENED` cho SV trong hàng chờ, chỉ trong app; k vẫn là tham số (Q3).
- Hiện thực: vòng bổ sung đã mở lưu ở bảng `campaign_supplementary_rounds` của module `campaign`, để US-5.7 gắn cửa sổ thêm NV vào đó mà `matching`, `assessment` đọc được. `allocation` có `ReviewGateRegistry`; `review` đăng ký hạn HR và yêu cầu bổ sung lúc khởi động (như `FileAccessRegistry`).

**Rationale**: Phần test ngắn chạm phòng thi (Nguyên tắc 8) và công bố điểm, đủ lớn để thành một story riêng. Đề cử chờ HR vẫn giữ chỗ của JD: không tính thì JD có thể nhận quá ⌈(chỉ tiêu − đã nhận) × k⌉ hồ sơ khi vòng mở lúc hết SLA. Đóng khi còn hồ sơ chạy sẽ cắt ngang quyết định của HR hoặc SV.

**Alternatives considered**: làm đủ AC-3 trong US-5.5 (khoảng 13 điểm); công thức PRD nguyên văn; chỉ đóng từ *Vòng bổ sung*; module mới cho GĐ10. Người dùng không chọn hoặc story không dùng các phương án này.

**Impact**: PRD GĐ10, FR-32, *Vòng đời trạng thái* (đợt), *Thông báo*, EPIC-5 (thêm US-5.7); ARCH › *Các module*, *Các bảng chính*, *API architecture*. US-5.7 mở rộng `POST /api/campaigns/{id}/supplementary-rounds` với hạn thêm NV; US-6.5 dùng `CampaignCloseService.unplacedStudents`.

**Date**: 2026-11-29
**Version**: 0.36.0

---

### D68. Dashboard đợt: cách vẽ heatmap, đề cử nào được đếm, vị trí màn, đường đọc số liệu (US-6.1) (chốt câu hỏi mở của ARCH và điểm mở của US-6.1)

**Context**: ARCH › *Open architecture questions* để ngỏ heatmap NV/chỉ tiêu là bảng tô màu hay thêm thư viện (Recharts không có heatmap). Story còn hai điểm chưa rõ: đề cử của vòng dự thảo có tính vào bậc "đã được đề cử" không, và dashboard đặt ở đâu trong cổng Trung tâm. Số liệu nằm ở sáu module; Nguyên tắc 13 cấm `reporting` đọc thẳng bảng của chúng.

**Decision** (người dùng chốt ba điểm ngày 2026-11-29):

- Heatmap là bảng shadcn, ô tô bằng token `primary` pha 10/25/45 % theo mức cạnh tranh Thấp / Trung bình / Cao mà API trả cho từng ô (cùng hàm `competitionLevel` của US-3.4), luôn có số trong ô. Không thêm thư viện.
- Bậc "đã được đề cử" và cột "đang trong quy trình" chỉ đếm đề cử của vòng `PUBLISHED`, như `NominationService`; chạy lại dự thảo thay các dòng của nó.
- Dashboard là trang *Tổng quan* (`/admin?campaign=`) của CENTER; ADMIN giữ trang chào. Thông báo và email "JD ít nguyện vọng hơn chỉ tiêu" (US-3.4) dẫn tới trang này.
- Hiện thực: mỗi module nguồn export một hàm đếm (`CvService.funnelCounts`, `PreferenceStatsService`, `ExamStatsService`, `NominationService.listPublishedOfCampaign`, `ReviewStatsService`, `InterviewStatsService`, `JdService.listApprovedOfCampaign`); `reporting` gọi chúng trong một giao dịch REPEATABLE READ chỉ đọc để các bậc của phễu cùng một thời điểm. Luật depcruise `reporting-no-ai-no-tables` chặn `aigateway`, RabbitMQ và `db/schema`.

**Rationale**: Bảng tô màu đủ cho vài chục JD × N_NV cột, đọc được bằng trình đọc màn hình và không thêm phụ thuộc. Đề cử dự thảo chưa tới HR hay SV và có thể mất khi chạy lại. Trang *Tổng quan* là chỗ cán bộ mở đầu tiên.

**Alternatives considered**: thêm thư viện heatmap (`@nivo/heatmap`); đếm cả đề cử dự thảo; mục menu riêng `/admin/dashboard`; một câu SQL `JOIN` từ `reporting` hoặc bảng projection (đã loại trong story).

**Impact**: ARCH › *Open architecture questions* (đóng câu heatmap), *API architecture* (`GET /api/campaigns/{id}/dashboard`); DESIGN.md §2, §6, §11. US-6.5 dùng lại các hàm của `reporting/domain/`.

**Date**: 2026-11-29
**Version**: 0.37.0

### D69. Phúc khảo và báo lỗi câu hỏi: cách chấm lại, phần rỗng, nơi lưu phúc khảo, điều kiện giữ NV (US-4.6) (chốt điểm mở của US-4.6; khác ARCH › `exam_answers.appeal_status`)

**Context**: PRD GĐ6 bước 5 chỉ ghi "câu hỏi sai bị loại và toàn bộ bài liên quan được chấm lại". Story để ngỏ cách chấm lại, phần không còn câu, phúc khảo có giảm điểm không, và cách SV báo lỗi câu trắc nghiệm khi màn kết quả không hiện câu trắc nghiệm (US-4.4). ARCH đặt phúc khảo ở cột `exam_answers.appeal_status`, nhưng `transitionTo` cần bảng có cột `status`.

**Decision** (người dùng chốt bốn điểm ngày 2026-11-30, theo đề xuất):

- Câu bị loại được bỏ khỏi cả tử và mẫu của phần chứa nó; mọi câu `RETIRED` trên đề (qua báo lỗi, duyệt mẫu US-4.9 hay loại tay US-4.11) đều không tính, ngay lúc công bố và qua tác vụ chấm lại (`exam_sessions.excluded_question_ids`).
- Phần có tỷ trọng mà không còn câu: giữ điểm cũ, đánh dấu `empty_part`; Trung tâm bấm "Tính theo phần còn lại" (phần còn lại chiếm 100% S_test). Phần tỷ trọng 0 rỗng thì tự bỏ. Đề không còn câu nào (cả hai phần hết câu): điểm giữ nguyên, không giữ NV, vì Trung tâm không còn gì để chọn.
- Phúc khảo được làm giảm điểm: điểm chấm lại theo tiêu chí là điểm cuối. Chỉ `CENTER` chấm lại.
- Câu trắc nghiệm: báo lỗi trong phòng thi; sau khi thi, màn kết quả liệt kê câu theo số (loại, kỹ năng), không hiện nội dung.
- Phúc khảo là bảng `exam_appeals` (`REQUESTED → RESOLVED`, unique `answer_id`); báo lỗi là `question_reports` (`OPEN → REJECTED | ACCEPTED`, unique `(student_id, question_id)`). Chấp nhận một báo lỗi đóng mọi báo lỗi mở của câu.
- NV chưa chuyển `BELOW_THRESHOLD` (và vòng phân bổ chờ) khi phiên có phúc khảo `REQUESTED`, báo lỗi `OPEN` của ai đó cho một câu trên đề, câu `RETIRED` chưa chấm lại, hoặc phần rỗng chờ Trung tâm. Thông báo kết quả phúc khảo, báo lỗi, chấm lại chỉ trong app.

**Rationale**: Bỏ câu khỏi tử và mẫu giữ đúng ý nghĩa "phần trăm câu làm đúng" của phần; cho điểm tối đa làm lệch điểm của mọi người. Tự tính phần còn lại khi phần có tỷ trọng biến mất là một quyết định về công bằng, nên để người bấm. Một câu sai làm hỏng điểm mọi phiên có nó, nên báo lỗi giữ cả các phiên đó.

**Alternatives considered**: điểm tối đa cho câu bị loại; tự tính phần còn lại; giữ điểm cao hơn khi phúc khảo; hiện nội dung câu trắc nghiệm sau khi thi; cột `appeal_status` trên `exam_answers`.

**Impact**: ARCH › *Các bảng chính* (`exam_appeals`, `question_reports`, cột mới của `exam_sessions`), *API architecture*, *Tác vụ định kỳ* (tác vụ chấm lại); `GradingService.finalizeIfReady` bỏ câu `RETIRED`, quyết định NEAR_THRESHOLD trên đúng S_test sẽ công bố, và không chờ người chấm cho câu tự luận đã loại; tác vụ chấm lại chỉ chạy cho đợt chưa đóng/hủy. Giới hạn: NV đã rời `TEST_GRADED` (ví dụ đã `BELOW_THRESHOLD`) chỉ đổi điểm phiên, S_final không đổi.

**Date**: 2026-11-30
**Version**: 0.38.0

### D70. Mô phỏng phân bổ: venv riêng, OR-Tools + matplotlib, mô hình tự do ứng tuyển, hai mẫu số lấp đầy (US-6.4) (chốt điểm mở của US-6.4; thêm thư viện ngoài ARCH › Tech stack)

**Context**: US-6.4 cần bộ giải ILP, biểu đồ và notebook, mà ARCH › Tech stack chưa có thư viện Python nào cho việc này. PRD chỉ ghi Baseline 1 là "HR tự lọc", và hai chỗ của PRD nói khác nhau về hồ sơ được nộp: mục *Phương án đối chứng* ghi nộp cho mọi NV, còn *Ví dụ minh họa* ghi nộp theo NV1. Mỗi JD nhận tới C_j = ⌈chỉ tiêu × k⌉ đề cử, nên "tỷ lệ lấp đầy chỉ tiêu" có hai mẫu số.

**Decision** (người dùng chốt bốn điểm ngày 2026-12-01, theo đề xuất):

- `simulation/` có `pyproject.toml` và `.venv` riêng (Python 3.12): `ortools==9.15.6755` (CP-SAT), `matplotlib==3.11.2`; extra `notebook`: `ipykernel==7.4.0`, `nbclient==0.11.0`. Không dùng pandas. DA, thứ tự xếp hạng tại JD và `checkStability` gọi engine TS qua runner Node đọc bản build của `apps/api` (cách của US-6.3).
- Baseline 1: mỗi JD chọn một lần C_j hồ sơ xếp hạng cao nhất theo `compareAt`. SV được nhiều JD chọn giữ NV cao nhất, và suất bị bỏ không được lấp lại.
- Hồ sơ nộp là tham số `apply_to`: mặc định `all` (mọi NV) cho so sánh chính; ví dụ PRD (AC-9) dùng `nv1`.
- Báo cả hai tỷ lệ lấp đầy: theo C_j và theo chỉ tiêu.

**Rationale**: venv riêng giữ công cụ thực nghiệm ngoài image AI Service. Chọn một lần, không lấp lại, là cách mô tả đúng vấn đề P1: các JD hot cùng chọn một nhóm SV giỏi. Một mô hình nhiều vòng sẽ tiến dần tới DA phía doanh nghiệp, nên khác biệt giữa hai phương án sẽ bị xóa mờ. Giữ cả hai biến thể nộp hồ sơ thì không phải sửa PRD, mà ví dụ minh họa vẫn tái hiện được.

**Alternatives considered**: chỉ dùng script, không dùng notebook; thêm thư viện vào venv của ai-service; HR chọn theo chỉ tiêu; HR mời nhiều vòng; Baseline 1 chỉ nộp NV1.

**Impact**: ARCH › Tech stack (dòng *Mô phỏng*), SETUP (venv của `simulation/`), AGENTS › Lệnh, *Mẫu có sẵn*. Kết quả ghi vào `simulation/results/<scenario_id>/`; mọi file trừ `run.json` tất định.

**Date**: 2026-12-01
**Version**: 0.40.0

---

### D71. Báo cáo đóng đợt: mẫu số chỉ số, che tên SV trong ghi chú HR, lưu báo cáo, đợt hủy, module của job tổng hợp, pdfmake 0.2 (US-6.5) (chốt điểm mở của US-6.5)

**Context**: Story để năm điểm "hỏi trước khi chốt": mẫu số các tỷ lệ (PRD không nêu), PII trong ghi chú tự do của HR, cấu hình bucket `reports` khi file có họ tên và MSSV, chi phí LLM/SV (phụ thuộc US-6.2), và đợt `CANCELLED`. Khi lập plan thấy thêm: luật depcruise `reporting-no-ai-no-tables` (D68) cấm `reporting` gọi `aigateway`, trong khi Subtask 6.5.5.1 đặt job ở `reporting`; `pdfmake` 0.3 kéo `fontkit` 3 chỉ có ESM, Jest của API không nạp được (LESSONS §9).

**Decision** (người dùng chốt bốn điểm ngày 2026-12-02, theo đề xuất):

- Mẫu số: lấp đầy = Σ đã nhận / Σ chỉ tiêu; có đề cử = SV có ≥ 1 đề cử của vòng đã công bố / SV đã chọn NV; NV1, top-3 = trên số SV đã nhận thực tập; độ lệch chuẩn tổng thể (chia n) của NV/chỉ tiêu và đề cử/chỉ tiêu giữa các JD có chỉ tiêu > 0.
- View `core.v_ai_hr_rejections` thay họ tên đầy đủ và MSSV của chính SV được đề cử trong ghi chú bằng `[SV]` (không phân biệt hoa thường, chuẩn hóa NFC); không có cột định danh SV.
- Bucket `reports` mã hóa SSE-S3 như các bucket khác, không tự xóa; xóa theo thời hạn NFR-2 để cho job xóa dữ liệu sau này.
- Chỉ đợt `CLOSED` xuất được; đợt `CANCELLED` nhận `409` như đợt chưa đóng.
- Theo mặc định của story: chi phí LLM/SV ghi "Chưa có số liệu" cho tới khi US-6.2 có `campaign_id` cho lượt gọi.
- Job tổng hợp lý do từ chối (`REJECTION_SUMMARIZE`) thuộc module `review` (sở hữu `hr_reviews`); `reporting` chỉ đọc bản tổng hợp qua service export của `review`, giữ nguyên luật D68. Kết quả lưu thành JSON trong bucket `reports`; xuất báo cáo khi chưa có bản tổng hợp thì gửi lại job (lưới an toàn của LESSONS §34).
- `pdfmake` 0.2.23 (CommonJS, `@foliojs-fork/pdfkit`), font Roboto đi kèm `vfs_fonts` (đủ glyph tiếng Việt); không dùng 0.3.

**Rationale**: Mẫu số theo SV đã nhận cho NV1/top-3 đo chất lượng ghép của SV có nơi, không trộn với tỷ lệ được phân bổ. Thay tên trong view giữ AI Service ở đúng ranh giới AD-4 và NFR-3. Đặt job ở `review` thì `reporting` không có đường nào tới LLM, đúng invariant EPIC-6.

**Alternatives considered**: NV1/top-3 trên mọi SV có NV; không gửi ghi chú cho LLM; chỉ giữ bản báo cáo mới nhất; xuất cho đợt hủy; nới luật depcruise cho một file của `reporting`; `pdfmake` 0.3 với transform Jest cho cả cây ESM.

**Impact**: ARCH › *Thư viện chính* (ghi bản `pdfmake`), *Các module* (`reporting`, `review`), *Lưu trữ file*, *API architecture*, *Hàng đợi*; PRD FR-34. Thêm job type, view và migration `0052`.

**Date**: 2026-12-02
**Version**: 0.41.0

### D72. Sinh viên dùng lại CV đã xác nhận ở đợt khác, không phân tích lại (US-1.11) (thêm story; mở rộng FR-6)

**Context**: CV gắn với đợt (D30), nên mỗi đợt SV phải tải CV lên lại, và CV Parser (LLM) chạy lại dù file không đổi. Người dùng muốn SV dùng lại CV hoặc có một kho CV cá nhân để nộp vào bất kỳ đợt nào mà không sinh lại kỹ năng.

**Decision** (người dùng chốt ngày 2026-12-03, theo đề xuất):

- Thêm US-1.11 (EPIC-1, 3 điểm). Ở đợt đang nhận CV, SV chọn một CV `CONFIRMED` của mình ở đợt khác. Hệ thống chép CV đó sang đợt mới thành phiên bản mới, như "Sửa lại" của D40: file, hồ sơ, `pii` (không giải mã), `masked_text`, model và prompt của lần phân tích. Không gửi job AI.
- Bản chép ở `PENDING_CONFIRMATION`, SV xác nhận lại trong đợt mới. BR-01 giữ nguyên nghĩa: chỉ CV SV đã xác nhận trong đợt mới được chấm. Lưu nháp và xác nhận chuẩn hóa lại kỹ năng theo danh mục hiện tại.
- Điều kiện như lần tải lên: đợt mới ở `INTAKE` trước `intake_end`, SV đã đồng ý điều khoản hiện hành của đợt mới (D30).

**Rationale**: Không đổi bảng `cvs`, index BR-01, hợp đồng với AI Service hay module nào khác. Các module đọc CV theo `cv_id` của đợt, và matching không dùng embedding CV (D42). Thời hạn lưu vẫn tính theo đợt chứa bản chép, đúng điều khoản hiện hành.

**Alternatives considered**: Kho CV cá nhân không gắn đợt: loại vì cần điều khoản mới (thời hạn lưu không còn tính theo ngày đóng đợt), sửa bảng `cvs` và index BR-01, giới hạn chi phí LLM cho lượt tải ngoài đợt, khoảng 8 điểm. Bản chép vào thẳng `CONFIRMED`: loại vì hồ sơ có thể đã cũ và lệch danh mục kỹ năng.

**Impact**: PRD FR-6, GĐ2; ARCH › luồng nộp CV, API của SV. Không có migration. Job xóa dữ liệu hết hạn (NFR-2) sau này: một `file_key` có thể được dòng của nhiều đợt tham chiếu (mở rộng lưu ý của D40).

**Date**: 2026-12-03
**Version**: 0.42.0

### D73. Sinh viên xem mọi JD của đợt và chọn NV ở mọi JD, kể cả không đủ điều kiện cứng; chấm bổ sung cặp được chọn (US-3.7) (revision of D47 › Q1; sửa BR-04, BR-07)

**Context**: Màn Nguyện vọng chỉ hiện shortlist (đủ điều kiện cứng và S_cv ≥ θ_cv). JD dưới ngưỡng hoặc bị lọc top-M bị ẩn, SV không xem được nội dung hay file JD. Người dùng không chấp nhận việc SV "chỉ được chọn theo ý của hệ thống".

**Decision** (người dùng chốt ngày 2026-12-07):

- SV thấy mọi JD đang tuyển (APPROVED/RECRUITING) của đợt có CV `active` đã xác nhận, nhóm theo doanh nghiệp. Mỗi JD xếp vào một nhóm: Gợi ý (shortlist), dưới θ_cv, không đủ điều kiện cứng, chưa chấm. SV mở được nội dung JD và file gốc (PDF/DOCX). Giải thích điểm nằm ở tab riêng.
- **BR-04:** chọn tối đa N_NV NV trong mọi JD đang tuyển của đợt, kể cả không đủ điều kiện cứng hoặc dưới θ_cv; giao diện chỉ cảnh báo. Q6 (tự gán) vẫn lấy JD đầu shortlist.
- **BR-07:** đề cử chỉ cần đã làm test và S_test ≥ θ_test; bỏ điều kiện cứng và θ_cv khỏi Allocation Engine. θ_cv chỉ còn dùng cho shortlist (nhãn gợi ý, Q6) và "CV phù hợp với JD" (FR-38).
- **Chấm bổ sung:** code tính verdict cho mọi cặp, cả cặp trượt điều kiện cứng. Cặp nằm trong NV mà chưa có S_cv được gửi Matching Agent dù ngoài top-M. Tác vụ quét chạy trong pha chọn NV và pha test; S_final chờ S_cv như `NO_SCV` hiện có.

**Rationale**: SV quyết định nơi mình muốn thực tập, hệ thống chỉ gợi ý. S_cv vẫn có cho mọi NV nên S_final và phá hòa không đổi công thức. Chỉ chấm thêm cặp SV đã chọn nên chi phí LLM tăng tối đa N_NV cặp mỗi SV, top-M giữ nguyên.

**Alternatives considered**: Xem tất cả nhưng chỉ chọn trong shortlist (giữ BR-04): người dùng không chọn. Chọn mọi JD đủ điều kiện cứng: người dùng không chọn. Bỏ top-M để chấm mọi cặp: loại vì chi phí LLM theo SV × JD.

**Impact**: PRD BR-04, BR-07, Q1, GĐ3, GĐ4, FR-15, FR-16, mục điều kiện phân bổ. Migration nới CHECK của `match_results`. Route mới `GET /api/me/jds/:id`, file `student-jd:{id}`. HR có thể nhận đề cử của SV không đạt điều kiện cứng (story sau: cờ cảnh báo cho HR). US-5.7 (thêm NV ở vòng bổ sung) chưa đổi.

**Date**: 2026-12-07
**Version**: 0.43.0

### D74. Tài khoản tự phục vụ: hồ sơ, đổi và quên mật khẩu; Trung tâm import danh sách SV kèm link kích hoạt; ADMIN quản lý tài khoản (US-1.12…US-1.15) (thêm story; sửa PRD GĐ1, D25 › tài khoản STUDENT)

**Context**: Người dùng cần làm phần tạo tài khoản, đăng ký và sửa hồ sơ cho SV, HR và công ty. Hiện SV chỉ có từ seed hoặc `POST /api/admin/users`; không có đổi hay quên mật khẩu; SV, HR không sửa được thông tin của mình; menu "Tài khoản" của ADMIN chưa có màn. Ngành, khóa, GPA của SV được dùng để lọc đợt, điều kiện cứng, S_cv và phá hòa khi phân bổ.

**Decision** (người dùng chốt ngày 2026-12-07):

- **Tài khoản SV:** Trung tâm import danh sách học vụ (`.xlsx`/`.csv`) hoặc thêm từng SV. Tài khoản tạo ra chưa có mật khẩu, kèm email link kích hoạt theo cơ chế nonce của lời mời HR (D28, D29, D32). Không có trang tự đăng ký. PRD GĐ1 bỏ "tài khoản trường".
- **Doanh nghiệp:** giữ D28 (Trung tâm tạo công ty, chỉ Trung tâm mời HR). HR sửa được hồ sơ công ty của mình (lĩnh vực, địa chỉ, mô tả, website, người liên hệ), không sửa tên.
- **Hồ sơ:** mọi vai trò tự sửa họ tên hiển thị và SĐT. Mã SV, họ tên chính thức, ngành, khóa, GPA chỉ Trung tâm sửa.
- **Trung tâm sửa học vụ** khi SV đang ở đợt đã qua INTAKE: cho sửa, bắt buộc lý do, ghi audit, **không tính lại** S_cv đã chấm; phân bổ vòng sau đọc giá trị mới.
- **Mật khẩu:** đổi mật khẩu cần mật khẩu cũ. Quên mật khẩu: link một lần hạn 60 phút, route luôn trả 204. Đổi, đặt lại mật khẩu hay khóa tài khoản đều thu hồi mọi refresh token của user, kể cả token cấp trước bản này.
- **ADMIN:** màn quản lý tài khoản, tạo CENTER/ADMIN, khóa và mở khóa có lý do, không tự khóa mình hay khóa ADMIN cuối cùng.

**Rationale**: Dữ liệu học vụ đi vào điểm nên phải từ nguồn của trường, không do SV tự khai. Dùng lại nonce, token ký và email outbox thì không thêm bảng hay thư viện. Thu hồi phiên ngay khi đổi mật khẩu là điều người dùng chờ đợi khi nghi bị lộ mật khẩu.

**Alternatives considered**: SV tự đăng ký rồi đối chiếu danh sách, hoặc tự đăng ký chờ duyệt: người dùng không chọn. Doanh nghiệp tự đăng ký chờ duyệt: người dùng không chọn. Chặn sửa học vụ khi SV đang ở đợt chạy: người dùng không chọn.

**Impact**: PRD GĐ1, UC-02, FR-43 (tài khoản tự phục vụ), FR-44 (danh sách SV, kích hoạt), bảng EPIC-1; ARCH › *Security architecture*, *Redis*; migration thêm cột cho `users`, `companies` và hai loại thông báo. Thêm US-1.12, US-1.13, US-1.14, US-1.15.

**Date**: 2026-12-07
**Version**: 0.44.0

### D75. Tự khóa ngân hàng câu hỏi khi hết hạn chọn nguyện vọng (US-4.14) (revision of D50 › Khóa ngân hàng; thêm story)

**Context**: D50 để khóa ngân hàng là việc tay của CENTER, lúc đợt đổi pha không làm gì. Ngày 2026-12-10, đợt "Đợt thực tập tháng 12" sang TESTING khi cả 16 ngân hàng còn `OPEN`, nên mọi SV thấy "Bài test của JD này chưa sẵn sàng" cho tới khi có người khóa tay.

**Decision** (người dùng chốt ngày 2026-12-10):

- Lúc đợt chuyển `PREFERENCE_SELECTION → TESTING`, hệ thống (actor SYSTEM) thử khóa mỗi ngân hàng còn `OPEN` của đợt. Điều kiện nới so với khóa tay: mỗi ô chỉ cần đủ câu để rút một đề (`usable ≥ needed`) thay vì 3×. Không khóa khi `JD_OUTDATED`; lượt sinh/kiểm câu đang chạy thì chờ lượt xong.
- Chỉ thử một lần. Ngân hàng không khóa được giữ `OPEN`, Trung tâm nhận thông báo kèm lý do và tự xử lý; không quét khóa liên tục trong TESTING.
- Nhắc CENTER trước `preference_end` (`reminder_hours_before`, mặc định 24 giờ) về ngân hàng còn mở và ngân hàng nào sẽ không tự khóa được.

**Rationale**: SV không thể làm bài khi ngân hàng chưa khóa, và pha TESTING có hạn cứng. Một đề đủ câu vẫn giữ BR-05 (cùng ma trận); mức 3× chỉ để đề đa dạng hơn.

**Alternatives considered**: bỏ qua ngân hàng chưa đủ 3× và chỉ báo Trung tâm; tự khóa liên tục trong TESTING khi ngân hàng đủ điều kiện: người dùng không chọn.

**Impact**: PRD GĐ5 bước 4, FR-18; EPIC-4 thêm US-4.14; cột `question_banks.auto_lock_at`, `auto_lock_result`; hai loại thông báo; tác vụ quét bù theo LESSONS §34.

**Date**: 2026-12-10

### D76. Màn "Ứng viên được đề cử" và "Phỏng vấn" của HR gộp mọi JD, chọn theo đợt (US-5.8) (thêm story; bổ sung D65, D66)

**Context**: US-5.3 và US-5.4 đặt danh sách đề cử và phỏng vấn ở tab trong trang chi tiết từng JD. Menu cổng HR còn hai mục `nominations`, `interviews` không có route, nên HR bấm vào thấy "Chức năng đang được xây dựng". Người dùng gặp lỗi này ngày 2026-12-10 khi test tay đợt tháng 12.

**Decision** (người dùng chốt ngày 2026-12-10): thêm US-5.8 (EPIC-5, 8 điểm). Hai mục menu thành màn thật, gộp mọi JD của công ty trong một đợt HR chọn (`?campaign=`), thao tác được ngay trên màn bằng component sẵn có. API đọc mới theo đợt: `GET /api/hr/campaigns`, `/api/hr/nominations`, `/api/hr/interviews`; thao tác vẫn đi qua route theo JD và đề cử như cũ. Tab trong trang JD giữ nguyên.

**Rationale**: HR có nhiều JD trong một đợt cần thấy hạn duyệt và lịch phỏng vấn của cả công ty một lượt; mở từng JD dễ sót hạn SLA. Chỉ thêm route đọc nên không đổi quy tắc phân quyền hay trạng thái.

**Alternatives considered**: bỏ hai mục menu hoặc chuyển về *JD của tôi*: người dùng không chọn.

**Impact**: EPIC-5 thêm US-5.8; ARCH › API thêm ba route đọc của HR; web cổng HR.

**Date**: 2026-12-10

### D77. Phân bổ bằng tối ưu phân công toàn cục (GAO), chọn theo đợt (US-5.9) (thêm story; sửa D7, AD-7)

**Context**: GĐ7 phân bổ bằng Deferred Acceptance (D7, AD-7). Bản ILP chỉ là phương án đối chứng trong `simulation/`. Ở kịch bản skew-sweep (500 SV × 50 JD, skew 0), ILP xếp được nhiều SV hơn (93,9% so với 90,2%) và lấp đầy 100% sức chứa, nhưng tỷ lệ vào NV1 chỉ 30% (DA là 65%) và có khoảng 300 cặp bất ổn định. Người dùng muốn dùng tối ưu toàn cục, theo tài liệu [Global_Assignment_Optimization_CV_JD.md](Global_Assignment_Optimization_CV_JD.md).

**Decision** (người dùng chốt ngày 2026-12-15): thêm US-5.9 (EPIC-5, 8 điểm).
- Tham số `allocation_algorithm` của đợt (`DEFERRED_ACCEPTANCE` | `GLOBAL_OPTIMIZATION`), mặc định GAO cho đợt mới, khóa từ `PREFERENCE_SELECTION`. Migration gán DA cho đợt đã có.
- GAO: `max Σ S_final` trên các cặp NV đã qua BR-07, không xét thứ tự NV; mỗi SV ≤ 1 JD, mỗi JD ≤ C_j; hòa thì ưu tiên tổng S_test; SV bị hạ ưu tiên (BR-16) xếp ở pha hai. Hai lời giải bằng nhau cả hai tổng thì chọn theo thứ tự cố định của nút (mã SV nội bộ, mã JD), không theo chuỗi phá hòa đầy đủ của PRD, vì các tiêu chí sau (GPA, giờ nộp, mã SV) không cộng thành tổng được; kết quả vẫn tất định (ngoại lệ của Nguyên tắc 9 cho vòng GAO).
- Solver là min-cost flow viết bằng TS thuần trong `allocation/domain/`, không thêm thư viện. Kết quả kiểm bằng chứng chỉ đối ngẫu (`checkOptimality`) thay cho `checkStability` ở vòng GAO.
- DA giữ lại để replay vòng cũ (thuật toán đọc từ `configSnapshot`, thiếu thì DA) và làm phương án đối chứng.

**Rationale**: Trung tâm toàn quyền phân bổ thực tập, nên tổng mức phù hợp và số SV được xếp quan trọng hơn tính ổn định. Min-cost flow trên đồ thị thưa là cách giải chính xác bài toán Hungary có JD nhiều ghế, tất định, đủ nhanh cho NFR-8. Giá đối ngẫu cho một chứng chỉ kiểm được; lời giải thích thay cho "JD đầy, người điểm cao hơn" là mức giảm tổng S_final khi ép một cặp, tính chính xác bằng cách giải lại.

**Alternatives considered**:
- Gợi ý GAO trên ma trận S_cv ở GĐ4: người dùng không chọn.
- Cộng điểm theo thứ tự NV vào hàm mục tiêu: người dùng muốn bỏ qua NV.
- Ổn định có tổng điểm lớn nhất (LP): cần thư viện, khó hơn.
- Ràng buộc tối thiểu m_j mỗi JD: để sau.

**Impact**: Nguyên tắc 9 (AGENTS) và AD-7 đổi: "gọi `checkStability()` (DA) hoặc `checkOptimality()` (GAO)". Đợt GAO mất tính ổn định và thứ tự NV không còn tác dụng; màn chọn NV phải báo cho SV. Lý do giải thích mới `GLOBAL_OPTIMUM`. Báo cáo đóng đợt coi số cặp bất ổn định là chỉ số. Mô phỏng đối chiếu engine với CP-SAT. PRD › *Thuật toán phân bổ*, bảng tham số, FR-26; ARCH › *Allocation Engine*.

**Date**: 2026-12-15
