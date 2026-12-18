# Cơ chế Batch API trong AI Service

| | |
|---|---|
| Ngày | 11/12/2026, phiên bản 0.45.0 |
| Dùng cho | Chấm phù hợp CV–JD (`MATCH`) và chấm bài tự luận (`ESSAY_GRADE`) |
| Báo cáo liên quan | [Báo cáo phần AI Service](2026-12-11-ai-service-report.md), mục 4 |

## 1. Batch là gì

Có hai cách gọi LLM:

- **Gọi ngay (đồng bộ):** gửi một câu hỏi, chờ vài giây đến vài chục giây là có trả lời.
- **Batch:** gom hàng nghìn câu hỏi vào một **lô**, gửi một lần. Nhà cung cấp xử lý khi máy họ rảnh, chậm nhất 24–48 giờ. Đổi lại, **giá giảm 50%**.

Giống gửi đồ ở tiệm giặt: gửi cả túi, nhận phiếu hẹn rồi quay lại lấy sau. Muốn lấy ngay thì phải trả giá giặt nhanh, gấp đôi.

| | Gọi ngay | Batch |
|---|---|---|
| Khi nào có kết quả | Vài giây đến vài chục giây | Không biết trước; chậm nhất 24 giờ (Claude, OpenAI) hoặc 48 giờ (Gemini) |
| Giá | Giá thường | Rẻ hơn 50% |
| Hợp với | Việc có người đang chờ | Việc nhiều, không ai ngồi chờ |
| Job dùng trong hệ thống | Phân tích CV, phân tích JD, sinh và kiểm câu hỏi… (8 job) | Chấm phù hợp, chấm tự luận (2 job) |

## 2. Vì sao chỉ hai job này dùng batch

1. **Số lượng lớn.**
    - Một đợt 500 SV, mỗi SV được chấm với 10 JD hợp nhất, nên có khoảng 5.000 request chấm phù hợp.
    - Mỗi bài tự luận được chấm hai lượt độc lập, nên có khoảng 7.500 request (ước tính ở ARCHITECTURE).
2. **Không ai ngồi chờ.**
    - Chấm phù hợp chạy sau khi hết hạn nộp CV.
    - Chấm tự luận chạy sau khi hết giờ thi.
    - Kết quả được công bố sau, không hiện ra ngay trước mặt người dùng.
3. **Hai việc này tốn tiền nhất.** Theo ước tính ở ARCHITECTURE, hai việc này chiếm hơn một nửa chi phí LLM của một đợt (khoảng 250/440 USD nếu dùng Claude), nên giảm 50% ở đây tiết kiệm nhiều nhất.

Phân tích CV thì khác: SV đang chờ để xác nhận hồ sơ (yêu cầu dưới 30 giây), nên phải gọi ngay.

## 3. Luồng chạy từng bước

```mermaid
sequenceDiagram
    autonumber
    participant BE as Core Backend
    participant MQ as RabbitMQ
    participant W as ai-worker
    participant DB as Bảng ai.llm_batches
    participant LLM as Nhà cung cấp LLM
    BE->>MQ: Job MATCH (chỉ chứa ID các cặp CV–JD)
    MQ->>W: Giao job
    W->>W: Dựng 1 prompt cho mỗi cặp, gắn mã, sắp theo JD
    W->>DB: Ghi lô (PREPARING)
    W->>LLM: Gửi lô
    W->>DB: Ghi mã lô (SUBMITTED)
    W->>MQ: Ack job sau vài giây, worker rảnh tay
    loop Mỗi 60 giây
        W->>LLM: Lô xong chưa?
    end
    LLM-->>W: Kết quả từng request
    W->>W: Kiểm từng câu trả lời
    W->>MQ: ai.results (gói 500 cặp)
    W->>LLM: Request lỗi gửi lại thành lô vòng 2, 3
    W->>MQ: Message cuối (final = true)
    MQ->>BE: Backend tính S_cv hoặc điểm tự luận
```

**Bước 1. Backend lọc trước bằng code.**

- Trước khi nhờ LLM, backend tự lọc điều kiện cứng và tự chấm kỹ năng, ngoại ngữ, ngành.
- Mỗi CV chỉ gửi **10 JD hợp nhất** (`match_top_m`) cho LLM, để LLM chấm phần dự án và viết nhận xét.
- Job gửi qua RabbitMQ chỉ chứa ID, không chứa nội dung CV.

**Bước 2. Worker dựng request.**

- Mỗi cặp CV–JD (hoặc mỗi lượt chấm một bài tự luận) thành một request.
- Mỗi request có một **mã** riêng, ví dụ mã của cặp "CV 457 bản 2 × JD 12 bản 1". Nhà cung cấp trả kết quả không theo thứ tự, nên phải dựa vào mã để ghép kết quả về đúng cặp.
- Request được **sắp theo JD**: các request cạnh nhau có chung phần đầu prompt (yêu cầu của JD, rubric). Nhà cung cấp có thể cache phần chung đó, nên tính tiền phần này rẻ hơn.

**Bước 3. Chia lô, gửi đi, trả job về ngay.**

- Mỗi nhà cung cấp giới hạn kích thước một lô (Gemini khoảng 20 MB). Lớn hơn thì chia thành nhiều phần.
- Nội dung prompt được lưu vào MinIO, để sau này có thể đọc lại và gửi lại nếu cần.
- Mỗi phần là một dòng trong bảng `ai.llm_batches`, đi qua các trạng thái `PREPARING` (chưa gửi) → `SUBMITTED` (đã gửi, có mã lô của nhà cung cấp) → `PROCESSED` hoặc `FAILED`.
- Gửi xong, worker **ack job ngay**. Worker không giữ job trong lúc nhà cung cấp xử lý, nên rảnh tay làm việc khác.

**Bước 4. Bộ poll hỏi định kỳ.**

- Mỗi worker có một vòng lặp chạy nền (*batch poller*).
- Cứ 60 giây, nó lấy một dòng đến hạn trong `ai.llm_batches` và hỏi nhà cung cấp lô đó xong chưa. Chưa xong thì hẹn 60 giây sau hỏi lại.

**Bước 5. Lô xong: kiểm từng câu trả lời.**

- Với mỗi request, code kiểm:
    - LLM có từ chối trả lời không;
    - JSON có đúng schema không;
    - với chấm phù hợp: câu trích dẫn LLM đưa ra có thật trong CV không (so mờ bằng RapidFuzz, ngưỡng 85).
- Mỗi request ghi một dòng `ai.llm_calls` gồm token, giá batch và mã lô, để tính chi phí thật.
- Câu trả lời hợp lệ được gửi về backend qua `ai.results`, mỗi gói tối đa 500 cặp.

**Bước 6. Gửi lại phần lỗi.**

- Câu trả lời sai schema, bị cắt giữa chừng, lỗi, hoặc lô hết hạn: các request đó được gom thành **lô vòng sau**, tối đa 3 vòng.
- LLM từ chối trả lời: request được gửi lại riêng bằng cách gọi ngay. Bị từ chối lần nữa thì đánh dấu cần người xem.

**Bước 7. Kết thúc.**

- Message cuối có `final = true` và trạng thái:
    - `SUCCEEDED` nếu mọi request đều có kết quả;
    - `PARTIAL` nếu còn request lỗi, kèm danh sách cặp lỗi.
- Backend nhận kết quả:
    - Chấm phù hợp: backend tính S_cv bằng công thức của mình.
    - Chấm tự luận: backend cộng điểm từng tiêu chí, so hai lượt chấm, rồi quyết định bài nào cần người chấm lại.
- **LLM không tính điểm tổng.**

## 4. Khi có sự cố

| Sự cố | Hệ thống xử lý thế nào |
|---|---|
| Worker bị tắt giữa chừng | Lô vẫn nằm trong `ai.llm_batches`. Quyền giữ dòng (*lease*) hết hạn sau 15 phút, rồi worker khác, hoặc chính nó khi bật lại, làm tiếp |
| Nhiều worker cùng chạy | Mỗi dòng chỉ một worker giữ tại một thời điểm (SQL `FOR UPDATE SKIP LOCKED` cộng lease 15 phút). Khi đọc lô lớn, worker gia hạn lease mỗi 5 phút |
| RabbitMQ giao lại cùng job lần hai | Worker thấy job đã có lô thì không gửi nữa, nên không mất tiền hai lần. DB cũng chặn trùng bằng ràng buộc unique `(job_id, round, part)` |
| Nhà cung cấp lỗi lúc gửi lô | Dòng giữ trạng thái `PREPARING`, lần poll sau gửi lại |
| Cả lô thất bại hoặc hết hạn | Mọi request của lô chuyển sang vòng sau |
| Đổi nhà cung cấp (`LLM_PROVIDER`) khi lô đang chạy | Dòng đó đứng chờ, vì Claude không đọc được mã lô của Gemini. Đặt lại cấu hình cũ thì chạy tiếp |
| Mãi không có kết quả | Backend đóng lượt chấm sau 7 ngày. Với chấm tự luận, các bài còn thiếu lượt chấm chuyển cho người chấm |
| Kết quả về trùng | Backend ghi kiểu upsert (có rồi thì cập nhật), không sai dữ liệu |

## 5. Các con số

| Tham số | Giá trị |
|---|---|
| Chu kỳ hỏi trạng thái lô | 60 giây (`LLM_BATCH_POLL_SECONDS`) |
| Thời gian giữ dòng (lease) | 15 phút, gia hạn mỗi 5 phút |
| Số vòng gửi lại tối đa | 3 |
| Số JD mỗi CV gửi cho LLM | 10 (`match_top_m`) |
| Cỡ gói kết quả gửi về backend | 500 cặp |
| Giới hạn một lô | Gemini khoảng 20 MB request; Claude 100.000 request; OpenAI 50.000 request |
| Hạn xử lý của nhà cung cấp | Claude, OpenAI 24 giờ; Gemini 48 giờ |
| Giá | Bằng 50% giá gọi ngay |
| DeepSeek (không có Batch API) | Gửi từng request khi poll, tối đa 16 request cùng lúc, mỗi phần 200 request, giá thường |
| Backend đóng lượt chấm không có kết quả | Sau 7 ngày |

## 6. Ưu và nhược điểm

**Ưu điểm**

- Rẻ hơn một nửa ở hai việc tốn tiền nhất.
- Worker không bị giữ hàng giờ: job được ack sau vài giây.
- Chịu được sự cố: tắt worker, chạy nhiều worker, gửi trùng đều không làm sai dữ liệu hay mất tiền hai lần.
- Mọi request đều có log (token, giá, model, phiên bản prompt), truy vết được.

**Nhược điểm và việc còn mở**

- Không biết chắc bao giờ xong. Nhà cung cấp chỉ cam kết hạn tối đa 24–48 giờ. Thời gian thật **chưa đo**, cần đo ở lần chạy thật đầu tiên.
- Khó demo trước hội đồng, vì không chắc có kết quả ngay.
- Chưa biết cache của Gemini có hoạt động trong batch không. Sẽ kiểm bằng cột `cache_read_tokens` khi chạy thật.
- Batch của Claude không có model dự phòng khi bị từ chối, nên request bị từ chối phải gửi lại riêng bằng cách gọi ngay.

## 7. Code ở đâu

| Phần | File |
|---|---|
| Agent dựng request, giao cho batch | `ai-service/app/agents/matching/agent.py`, `ai-service/app/agents/grader/agent.py` |
| Điều phối: gửi lô, poll, gửi lại vòng sau | `ai-service/app/consumers/batch_poller.py` (`BatchCoordinator`) |
| Đọc ghi bảng `ai.llm_batches` | `ai-service/app/consumers/batches.py` |
| Phần chung: chia lô, kiểm từng kết quả, tính giá | `ai-service/app/llm/batch.py` (`StructuredBatchClient`) |
| Adapter từng nhà cung cấp | `ai-service/app/llm/providers/gemini_batch.py`, `anthropic_batch.py`, `openai_batch.py`, `inline_batch.py` (DeepSeek) |
| Xử lý kết quả khi lô xong | `ai-service/app/agents/matching/completion.py`, `ai-service/app/agents/grader/completion.py` |
| Khai báo bảng | `apps/api/src/db/schema/ai.ts` (`llm_batches`) |

## 8. Câu hỏi có thể gặp và cách trả lời

**Sao không gửi song song nhiều request gọi ngay cho nhanh?**

- Làm được, và với DeepSeek hệ thống đang làm đúng như vậy.
- Nhưng giá gấp đôi, và dễ chạm hạn mức số request, số token mỗi phút của nhà cung cấp.
- Chấm phù hợp và chấm tự luận không cần kết quả tức thì, nên batch hợp lý hơn.

**Batch tới 48 giờ thì lịch đợt thực tập có bị trễ không?**

- Đây là rủi ro có thật, chưa đo. Lịch đợt cần chừa khoảng đệm giữa hạn nộp CV và lúc SV chọn nguyện vọng.
- Nếu cần nhanh, có thể chạy chấm phù hợp bằng cách gọi ngay, chấp nhận giá gấp đôi.

**Làm sao biết kết quả nào của cặp nào?**

- Mỗi request mang một mã duy nhất (`custom_id` của Claude, `metadata` của Gemini), và kết quả trả về kèm mã đó.

**Nếu LLM bịa?**

- Code kiểm schema của câu trả lời, và kiểm câu trích dẫn có thật trong CV không.
- LLM chỉ chấm phần dự án theo thang 0–4. Kỹ năng, ngoại ngữ, ngành và điểm tổng S_cv đều do code tính.

**Sao phải sắp request theo JD?**

- Các request của cùng một JD có chung phần đầu prompt (yêu cầu JD, rubric).
- Nhà cung cấp có thể cache phần chung này, nên tính tiền phần đó rẻ hơn nhiều so với giá token thường.
