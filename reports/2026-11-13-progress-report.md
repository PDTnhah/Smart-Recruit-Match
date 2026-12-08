# Báo cáo tiến độ đồ án tốt nghiệp — Smart Recruit Match

| | |
|---|---|
| Sinh viên thực hiện | … |
| Giảng viên hướng dẫn | … |
| Ngày báo cáo | 13/11/2026 (tuần 6 trong lộ trình 13 tuần) |
| Kỳ báo cáo | Thứ Sáu 30/10 – Thứ Năm 12/11/2026 |
| Phiên bản hệ thống | 0.24.0 |
| Phạm vi | 11 story: US-2.7, US-3.2…US-3.6, US-4.1…US-4.5; bản sửa 0.13.1 |
| Mã nguồn | <https://github.com/PDTnhah/Smart-Recruit-Match>. Nhánh `dev` có đến bản 0.24.0 (PR #30). `main` vẫn ở bản 0.12.0 |
| Báo cáo trước | [30/10/2026](2026-10-30-progress-report.md), bản 0.13.0 |

## Tóm tắt

- **Đã có code cho 25/40 story, tương đương 180/258 điểm (khoảng 70%).**
    - 13 story ở trạng thái `done` (88 điểm). 12 story ở trạng thái `review` (92 điểm): code đã merge, chỉ còn chờ kiểm tay giao diện hoặc chạy đo với key LLM thật ([mục 1.3](#13-trạng-thái-story)).
    - Lúc báo cáo 30/10: 14 story có code (13 `done`, US-3.1 `review`), 93/222 điểm (khoảng 42%).
    - Tổng điểm tăng từ 222 lên 258:
        - +21 điểm vì có thêm 3 story US-2.7, US-3.5, US-3.6 (CONTEXT D42);
        - +15 điểm vì 4 story được ước lượng lại khi bắt đầu: US-3.2 từ 8 lên 13, US-4.2 từ 5 lên 8, US-4.4 từ 8 lên 13, US-4.5 từ 3 lên 5.
- **Trong kỳ:**
    - Phát hành 12 phiên bản, từ 0.13.1 đến 0.24.0.
    - Làm xong 11 story mới, cộng 87 điểm.
    - Merge 11 PR vào `dev` (#19–#26, #28–#30).
    - Không story nào chuyển sang `done`, vì chưa kiểm tay. Số story `done` giữ nguyên từ 28/10.
- **So với lộ trình** ([sprints/README › Lộ trình](../docs/sprints/README.md#lộ-trình)):
    - Lộ trình cần 117 điểm khi hết tuần 6 (15/11). Đã có code cho 180 điểm, gần bằng mức lộ trình đặt cho hết tuần 10 (186 điểm, 13/12).
    - **M2** (15/11): đã có code mọi story, trừ US-6.2 (theo dõi chi phí LLM, 3 điểm).
    - **M3** (29/11): đã có code cả 5 story (US-3.2, US-3.3, US-3.4, US-4.1, US-4.2), sớm khoảng 2,5 tuần.
    - **M4** (13/12): đã có code US-4.3, US-4.4, US-4.5. Còn US-4.7, US-4.8, US-4.9, US-6.3.
    - **M1** (01/11) vẫn thiếu US-5.1 (Allocation Engine) và US-6.4 (mô phỏng), tổng 10 điểm. Hai story này trễ gần 2 tuần.
- **Hệ thống chạy được từ GĐ3 tới GĐ6 của PRD** ([mục 2](#2-luồng-nghiệp-vụ-mới), [mục 3](#3-chi-tiết-tính-năng-mới)):
    - **Khớp CV–JD bằng code.** Danh mục kỹ năng có vùng, họ và quan hệ kéo theo. Code chấm kỹ năng (cả kỹ năng mềm), ngoại ngữ (quy đổi CEFR) và mức khớp ngành. LLM chỉ chấm dự án và viết nhận xét.
    - **Chấm phù hợp hàng loạt** qua Batch API của Gemini hoặc Claude. Code tính S_cv.
    - **Sinh viên** xem shortlist có giải thích và mức cạnh tranh, chọn và sắp nguyện vọng trên điện thoại. Hết hạn mà chưa chọn thì hệ thống tự gán.
    - **Ngân hàng câu hỏi:** AI sinh câu theo ma trận đề, một lượt AI khác kiểm định, Trung tâm khóa ngân hàng.
    - **Phòng thi:** đề tương đương, hạn do server quyết định, tự lưu, tự nộp khi hết giờ.
    - **Chấm bài:** code chấm trắc nghiệm, AI chấm tự luận hai lượt, cán bộ chấm tay câu khó. Code tính S_test, S_final và công bố kết quả.
- **Quyết định:** 13 mục mới trong CONTEXT (D42–D54). Chốt câu hỏi mở Q1, Q6, Q7 và một phần Q2 của PRD ([mục 4](#4-quyết-định-được-chốt-trong-kỳ)).
- **Kiểm thử** ([mục 5](#5-kiểm-thử)):
    - 1429 unit test qua lúc viết báo cáo; ngày 29/10 là 774.
    - Khoảng 354 ca integration trong 50 file (đếm theo khai báo); ngày 29/10 là 242 ca trong 33 file.

---

## 1. Đã làm gì từ 30/10 đến 12/11

### 1.1. Theo ngày

| Ngày | Việc | Phiên bản / PR |
|---|---|---|
| T6 30/10 | Sửa lỗi xem file CV dạng PDF trên bản Docker. Cập nhật báo cáo 30/10 | 0.13.1 |
| T7 31/10 – CN 01/11 | Không có commit | – |
| T2 02/11 | Chốt thiết kế khớp CV–JD bằng code (CONTEXT D42). Thêm 3 story US-2.7, US-3.5, US-3.6; sửa PRD, ARCHITECTURE, EPIC-2, EPIC-3 | docs |
| T2 02/11 | **US-2.7** Vùng, họ và quan hệ kéo theo của kỹ năng | 0.14.0, PR #19 |
| T2 02/11 | **US-3.5** Bậc bằng chứng và khớp kỹ năng bằng code | 0.15.0, PR #20 |
| T3 03/11 | **US-3.6** Quy đổi ngoại ngữ CEFR và mức khớp ngành | 0.16.0, PR #21 |
| T3 03/11 | **US-3.2** Matching Agent chạy hàng loạt | 0.17.0, PR #22 |
| T4 04/11 | **US-3.3** Shortlist và chọn nguyện vọng | 0.18.0, PR #23 |
| T4 04/11 | **US-3.4** Mức cạnh tranh và gợi ý ít cạnh tranh | 0.19.0, PR #24 (merge 05/11) |
| T6 06/11 | **US-4.1** Ma trận đề và Test Generator | 0.20.0, PR #25 |
| T7 07/11 – CN 08/11 | **US-4.2** Validator và khóa ngân hàng câu hỏi | 0.21.0, PR #26 |
| CN 08/11 | **US-4.3** Phòng thi | 0.22.0, PR #28 |
| T3 10/11 | **US-4.4** Chấm bài, S_test và S_final | 0.23.0, PR #29 |
| T4 11/11 | **US-4.5** Chấm tay câu tự luận | 0.24.0, PR #30 (merge 11/11) |

Thứ Hai 09/11 và Thứ Năm 12/11 không có commit.

### 1.2. Các phiên bản trong kỳ

| Phiên bản | Ngày | Story | Điểm | Nội dung |
|---|---|---|---|---|
| 0.24.0 | 11/11 | US-4.5 | 5 | Hàng đợi chấm tay câu tự luận. Màn chấm ẩn danh theo từng tiêu chí của rubric. Chấm xong câu cuối thì công bố kết quả |
| 0.23.0 | 10/11 | US-4.4 | 13 | Code chấm trắc nghiệm; Grader chấm tự luận hai lượt qua batch; S_test, S_final theo nguyện vọng; trang kết quả của SV |
| 0.22.0 | 08/11 | US-4.3 | 8 | Phòng thi: rút đề tương đương, hạn do server quyết định, tự lưu qua Redis, tự đóng bài khi hết giờ |
| 0.21.0 | 07/11 | US-4.2 | 8 | Validator kiểm định câu hỏi; khóa ngân hàng; trigger DB chặn sửa ngân hàng đã khóa |
| 0.20.0 | 06/11 | US-4.1 | 8 | Ma trận đề mặc định; Test Generator sinh câu theo vòng lặp do code điều khiển |
| 0.19.0 | 04/11 | US-3.4 | 3 | Mức cạnh tranh của từng JD, cập nhật ngay; nhãn "Phù hợp – ít cạnh tranh"; báo Trung tâm JD thiếu nguyện vọng |
| 0.18.0 | 04/11 | US-3.3 | 8 | Shortlist có giải thích; chọn và sắp nguyện vọng; tự gán nguyện vọng khi SV không chọn (Q6) |
| 0.17.0 | 03/11 | US-3.2 | 13 | Chấm phù hợp mọi cặp SV × JD; Matching Agent qua Batch API; code tính S_cv |
| 0.16.0 | 03/11 | US-3.6 | 5 | Chứng chỉ ngoại ngữ khác loại so qua CEFR; ngoại ngữ ưu tiên của JD; mức khớp ngành |
| 0.15.0 | 02/11 | US-3.5 | 8 | Bậc bằng chứng T0–T4; khớp kỹ năng (cả kỹ năng mềm) bằng code; `skill_fit` |
| 0.14.0 | 02/11 | US-2.7 | 8 | 15 vùng, 70 họ, 81 quan hệ kéo theo cho danh mục kỹ năng; màn quản trị taxonomy |
| 0.13.1 | 30/10 | US-2.6 (sửa) | – | nginx trả worker của pdf.js sai kiểu MIME; PDF lỗi làm sập cả trang Hồ sơ |

Chi tiết từng phiên bản nằm ở [docs/CHANGELOG.md](../docs/CHANGELOG.md).

### 1.3. Trạng thái story

| Story | Trạng thái | Còn chờ |
|---|---|---|
| US-1.1…US-1.7, US-2.1…US-2.6 | `done` | – |
| US-3.1 | `review` | Kiểm tay form trọng số S_cv ở 360 / 768 / 1024 px (AC-13). Chờ từ 28/10 |
| US-2.7 | `review` | Kiểm tay màn `/admin/skills` (AC-5, AC-10) |
| US-3.5 | `review` | Duyệt bảng cụm từ nhận diện kỹ năng mềm. Chạy `cv_parser/v2` với key thật trên vài CV mẫu |
| US-3.6 | `review` | Kiểm tay form JD của HR (AC-9) |
| US-3.2 | `review` | Chạy `smoke_llm.py` cho batch với key thật. Đo thời gian và chi phí cho 500 SV × 50 JD |
| US-3.3 | `review` | Kiểm tay màn Nguyện vọng, cả thao tác cảm ứng (AC-14, AC-15, AC-19) |
| US-3.4 | `review` | Kiểm tay huy hiệu mức cạnh tranh và form đợt (AC-8, AC-9) |
| US-4.1 | `review` | Đo chi phí sinh một ngân hàng (`smoke_llm --bank`). Kiểm tay tab "Ngân hàng câu hỏi" (AC-11) |
| US-4.2 | `review` | Đo tỷ lệ câu bị Validator loại (`smoke_llm --bank`). Kiểm tay (AC-10) |
| US-4.3 | `review` | Kiểm tay phòng thi: mất mạng, tải lại, hết giờ (AC-13) |
| US-4.4 | `review` | Chạy `smoke_llm --grader` với key thật. Kiểm tay trang kết quả (AC-12) |
| US-4.5 | `review` | Kiểm tay màn chấm tay (AC-6) |
| US-5.1, US-6.4 | `backlog` | Thuộc mốc M1, chưa bắt đầu |
| 13 story còn lại | `backlog` | US-4.6…US-4.9, US-5.2…US-5.5, US-6.1…US-6.3, US-6.5, US-6.6 |

---

## 2. Luồng nghiệp vụ mới

### 2.1. Bức tranh chung

Báo cáo 30/10 dừng ở chỗ SV xác nhận hồ sơ năng lực và có các hàm tính S_cv. Trong kỳ này, luồng được nối tiếp từ lượt chấm phù hợp (GĐ3) tới lúc công bố điểm bài test (GĐ6). Phân bổ (EPIC-5) chưa làm.

```mermaid
flowchart TD
    A["INTAKE: SV nộp và xác nhận CV. HR đăng JD, Trung tâm duyệt"] --> B["Đợt chuyển sang PREFERENCE_SELECTION: tự chạy lượt chấm phù hợp"]
    A -.-> Q["JD được duyệt: tạo ngân hàng câu hỏi, AI sinh câu, Validator kiểm định"]
    B --> C["Code: điều kiện cứng, verdict kỹ năng, ngoại ngữ, ngành, skill_fit"]
    C --> D["Top-M JD của mỗi CV gửi Matching Agent qua batch: điểm dự án, nhận xét"]
    D --> E["Code tính S_cv, lập shortlist"]
    E --> F["SV xem shortlist và mức cạnh tranh, chọn và sắp nguyện vọng"]
    F --> G["Hết hạn: đợt sang TESTING. Q6 tự gán nguyện vọng. Báo Trung tâm JD thiếu nguyện vọng"]
    Q --> L["Trung tâm khóa ngân hàng"]
    L --> H
    G --> H["SV làm bài test cho từng nguyện vọng, mỗi bài một lần"]
    H --> I["Đóng bài: code chấm trắc nghiệm"]
    I --> J["Sau testing_end: Grader chấm tự luận hai lượt"]
    J --> K{"Cần người chấm?"}
    K -- "Có" --> M["Cán bộ chấm tay theo tiêu chí"]
    K -- "Không" --> N
    M --> N["Code tính S_test, S_final. Công bố, báo SV"]
    N --> O["Sau hạn phúc khảo: dưới θ_test thì BELOW_THRESHOLD"]
    O --> P["EPIC-5: phân bổ, HR duyệt, phỏng vấn (chưa làm)"]
```

### 2.2. Mỗi vai trò làm thêm được gì

| Vai trò | Làm thêm được | Màn hình |
|---|---|---|
| Sinh viên | Xem các JD được gợi ý kèm S_cv và giải thích: từng kỹ năng khớp kiểu gì, bậc mấy, nằm ở dự án nào của CV; ngoại ngữ quy về CEFR; mức khớp ngành; điểm mạnh và gợi ý cải thiện. Thấy mức cạnh tranh của từng JD, cập nhật ngay khi SV khác đổi nguyện vọng. Chọn và sắp tối đa N_NV nguyện vọng bằng kéo-thả hoặc nút lên/xuống. Làm bài test cho từng nguyện vọng trên điện thoại. Xem S_test, S_final, điểm từng kỹ năng và nhận xét từng tiêu chí của câu tự luận | `/sv/preferences` "Nguyện vọng"; `/sv/exams` "Bài test"; phòng thi `/sv/exam/:id`; `/sv/exams/:id/result` |
| Cán bộ Trung tâm | Lượt chấm phù hợp tự chạy khi chuyển pha; gọi lại được qua API. Nhận thông báo các JD có ít nguyện vọng hơn chỉ tiêu. Xem và sửa ma trận đề, sinh câu còn thiếu, xem số câu đạt / bị loại / chờ kiểm của từng ô, khóa ngân hàng. Gửi chấm tự luận sớm. Chấm tay câu tự luận mà không thấy danh tính SV. Đặt thêm 5 tham số cho đợt | Tab "Ngân hàng câu hỏi" ở trang JD; nút "Chấm tự luận" ở trang đợt; `/admin/grading` "Chấm tay"; form "Đợt thực tập" |
| Giảng viên chấm | Chấm tay bằng tài khoản `CENTER` do Trung tâm cấp, không có vai trò riêng (D54) | `/admin/grading` |
| Quản trị hệ thống | Chọn họ và kỹ năng kéo theo khi duyệt kỹ năng mới. Sửa họ, kéo theo của kỹ năng đã duyệt. Lọc danh mục theo vùng. Tạo chu trình kéo theo thì thấy lỗi kèm cả đường đi | `/admin/skills` "Danh mục kỹ năng" |
| HR doanh nghiệp | Nhập ngoại ngữ ưu tiên, tách khỏi ngoại ngữ bắt buộc. Thấy định nghĩa mức Cơ bản / Khá / Thành thạo ngay trên form | `/hr` › "JD của tôi" |
| Hệ thống (tự chạy) | Tự gán nguyện vọng (mỗi 10 phút), đóng bài quá giờ và hủy nguyện vọng không làm test (mỗi phút), gửi chấm tự luận và công bố kết quả (mỗi 5 phút), chuyển nguyện vọng dưới ngưỡng sau hạn phúc khảo (mỗi 10 phút). Nhắc hạn chọn nguyện vọng | – |

### 2.3. Vòng đời hồ sơ ứng tuyển

Mỗi nguyện vọng (`core.preferences`) là một hồ sơ ứng tuyển. Bảng chuyển trạng thái đủ 13 trạng thái và 17 cạnh theo PRD đã có ở `packages/shared/states/application.ts`. Trong kỳ này, các cạnh dưới đây đã được dùng; các cạnh còn lại thuộc EPIC-5.

```mermaid
stateDiagram-v2
    [*] --> PENDING_TEST: SV lưu nguyện vọng hoặc Q6 tự gán (US-3.3)
    PENDING_TEST --> CLOSED: Hết testing_end mà chưa làm test (US-4.3)
    PENDING_TEST --> TEST_GRADED: Công bố kết quả kèm S_cv, S_final (US-4.4)
    TEST_GRADED --> BELOW_THRESHOLD: S_test dưới θ_test, đã qua hạn phúc khảo (US-4.4)
    TEST_GRADED --> NOMINATED: EPIC-5
    TEST_GRADED --> WAITING_NEXT_ROUND: EPIC-5
```

Mọi chuyển trạng thái đi qua `transitionTo`, ghi audit trong cùng giao dịch và chống ghi đè bằng `row_version` (Nguyên tắc 10).

---

## 3. Chi tiết tính năng mới

### 3.1. Khớp CV–JD bằng code (US-2.7, US-3.5, US-3.6)

**Vì sao đổi thiết kế (CONTEXT D42).** Theo thiết kế cũ, Matching Agent trả verdict cho mọi tiêu chí, còn code chỉ cộng S_cv. Ngày 02/11, phần khớp kỹ năng, ngoại ngữ, ngành được chuyển sang code, vì:

- Danh mục kỹ năng chỉ chuẩn hóa tên. Nó không biết MySQL thay được PostgreSQL, hay Spring Boot kéo theo Java.
- Embedding không thay được các quan hệ này. Đo với bge-m3: React ~ React Native đạt 0,807, nhưng "Học máy" ~ "Machine Learning" chỉ đạt 0,664.
- Chưa có cách quy hồ sơ CV ra mức Cơ bản / Khá / Thành thạo để so với mức JD yêu cầu.
- Ngoại ngữ chỉ so chứng chỉ cùng loại: yêu cầu "TOEIC 550" loại SV có IELTS 6.5.

**Ai chấm tiêu chí nào của S_cv.** Công thức và 5 trọng số của US-3.1 giữ nguyên.

| Tiêu chí | Ai chấm | Cách chấm |
|---|---|---|
| Kỹ năng bắt buộc, kỹ năng bổ trợ (cả kỹ năng mềm) | Code | Bậc bằng chứng và luật khớp bên dưới |
| Ngoại ngữ | Code | Quy về CEFR theo bảng của tổ chức thi |
| Mức khớp ngành | Code | Bảng nhóm ngành × nhóm vị trí |
| Dự án / kinh nghiệm (rubric 0–4) | LLM | Mức liên quan, vai trò, độ phức tạp; trích dẫn được kiểm |
| Nhận xét, điểm mạnh, gợi ý cải thiện | LLM | Tiếng Việt, không ảnh hưởng điểm |

**Taxonomy kỹ năng (US-2.7, D43).** Lưu trong DB cùng danh mục, ADMIN quản lý:

- **15 vùng** là lĩnh vực công việc: FOUNDATION, BACKEND, FRONTEND, MOBILE, DATABASE, DATA_AI, DEVOPS_CLOUD, TESTING_QA, BUSINESS_ANALYSIS, PROCESS, SECURITY_NETWORK, EMBEDDED_IOT, GAME_DEV, BLOCKCHAIN, SOFT_SKILL.
- **70 họ**, mỗi họ thuộc đúng một vùng. Một họ gồm các kỹ năng thay được cho nhau, ví dụ `RELATIONAL_DB` = {MySQL, PostgreSQL, SQL Server, Oracle}. Có 58 họ kỹ thuật và 12 họ là năng lực chuẩn của kỹ năng mềm (giao tiếp, làm việc nhóm, lãnh đạo…).
- **Quan hệ kéo theo**, ví dụ Spring Boot ⇒ Java, Next.js ⇒ React ⇒ JavaScript. Seed có 81 cạnh, chỉ gồm cạnh chắc chắn đúng: không có React Native ⇒ React hay Gradle ⇒ Java. Mỗi kỹ năng kéo theo trực tiếp tối đa 5 kỹ năng.
- Đồ thị kéo theo không có chu trình. API kiểm trước; trigger DB chặn mọi đường ghi khác (Nguyên tắc 11).
- Thêm 5 kỹ năng mềm (Proactiveness, Responsibility, Adaptability, Stress Tolerance, Attention to Detail) kèm tên tiếng Việt.

**Bậc bằng chứng (US-3.5, D44).** Code đọc hồ sơ đã che PII (`profile_masked`) và xếp mỗi kỹ năng vào một bậc:

| Bậc | Điều kiện | Đáp ứng mức JD |
|---|---|---|
| T0 | Không có | – |
| T1 Đã nêu | Chỉ có ở mục kỹ năng | Chưa đáp ứng mức nào |
| T2 Đã dùng | ≥ 1 nguồn: dự án, kinh nghiệm hoặc chứng chỉ | Cơ bản |
| T3 Dùng nhiều | ≥ 2 nguồn là dự án hoặc kinh nghiệm | Khá |
| T4 Thành thạo | Các mục kinh nghiệm dùng kỹ năng này, tổng ≥ 6 tháng | Thành thạo |

- Thời gian chỉ đọc ở mục kinh nghiệm. Dự án học tập là thời gian học, không phải thời gian làm việc, nên ba đồ án không cộng thành "Thành thạo".
- Một mục CV là một nguồn: ghi Java nhiều lần trong cùng một dự án không làm tăng bậc.
- Mốc thời gian đọc được "09/2022", "T9/2022", "tháng 9 2022", "2022" (tính là tháng 6), "hiện tại", "đến nay"… "Hiện tại" cắt ở tháng hết hạn nộp CV, để kết quả tất định. Các khoảng chồng nhau chỉ tính một lần.
- Văn bản tự do (mô tả dự án, kinh nghiệm) được quét theo cụm 1–8 từ, cụm dài nhất trước, không vượt qua dấu hết câu. Từ thông dụng ("Go", "Spring", "Excel", "Oracle", "thống kê"…) chỉ khớp ở mục kỹ năng và mục công nghệ, để "Go to market" không thành kỹ năng Go.
- **Kỹ năng mềm** dùng bộ tín hiệu có phiên bản `soft-skill-signals/v1`, ví dụ "trưởng nhóm" cho lãnh đạo, "hackathon" cho giải quyết vấn đề. Tự khai là T1; tín hiệu ở 1, 2, ≥ 3 mục CV khác nhau là T2, T3, T4. Câu nói về người khác ("làm việc với trưởng nhóm") bị bỏ qua.

**Luật khớp.** Mỗi verdict lưu kiểu khớp, bậc, kỹ năng trung gian và các mục CV làm nguồn. Vì vậy bằng chứng luôn là trường có thật của CV (Nguyên tắc 5).

| Kiểu khớp | Khi nào | Verdict |
|---|---|---|
| `EXACT` | Chính kỹ năng có nguồn. Bậc tính trên hợp nguồn của nó và các kỹ năng kéo theo nó | Bậc ≥ mức JD: Đáp ứng. Từ T1 tới dưới mức JD: Một phần |
| `IMPLIED` | Chỉ kỹ năng kéo theo nó có nguồn (CV có Spring Boot, JD cần Java) | Như trên |
| `FAMILY` | Không có kỹ năng đó, nhưng có kỹ năng cùng họ đạt ≥ T2 | Tối đa Một phần |
| `NONE` | Còn lại | Không có bằng chứng |

Ví dụ:

- JD cần Java mức Khá. CV có dự án A dùng Spring Boot, dự án B ghi Java. Java có hai nguồn dự án (A qua Spring Boot ⇒ Java, và B), nên đạt T3, kiểu `EXACT`, verdict Đáp ứng.
- JD cần PostgreSQL mức Cơ bản. CV chỉ có MySQL trong một dự án. Hai kỹ năng cùng họ `RELATIONAL_DB`, nên kiểu `FAMILY`, verdict Một phần.
- Họ ngoại ngữ không áp luật cùng họ: tiếng Anh không thay được tiếng Nhật.

**Ngoại ngữ (US-3.6, D45).** Chứng chỉ khác loại nhưng cùng ngôn ngữ được quy về bậc CEFR rồi so, ở cả điều kiện cứng lẫn điểm. Chứng chỉ cùng loại vẫn so điểm gốc. Bảng `language-cefr/v1` lấy theo tài liệu của tổ chức thi, đọc ngày 03/11/2026:

| Chứng chỉ | A1 | A2 | B1 | B2 | C1 | C2 | Nguồn |
|---|---|---|---|---|---|---|---|
| TOEIC L&R (tổng) | 120 | 225 | 550 | 785 | 945 | – | ETS, 2025 |
| IELTS | – | – | 4.0 | 5.5 | 7.0 | 8.5 | ielts.org |
| TOEFL iBT 0–120 | 0 | 24 | 44 | 72 | 95 | 114 | ETS, 04/2026 |
| TOEFL iBT band 1–6 (thang mới từ 21/01/2026) | 1 | 2 | 3 | 4 | 5 | 6 | ETS, 04/2026 |
| TOEFL ITP | – | 343 | 433 | 543 | 627 | – | ETS, 2023 |
| VSTEP / CEFR | bậc 1 | bậc 2 | bậc 3 | bậc 4 | bậc 5 | bậc 6 | – |

- JLPT, TOPIK, HSK không có bảng, vẫn chỉ so cùng loại.
- JD có thêm **ngoại ngữ ưu tiên**, không phải điều kiện cứng. Mục ưu tiên thiếu một bậc CEFR, hoặc CV nêu ngôn ngữ mà không có chứng chỉ, là Một phần.
- Tiêu chí ngoại ngữ: mỗi mục bắt buộc hoặc ưu tiên có một verdict (Đáp ứng = 1, Một phần = 0,5). Trung bình ≥ 0,75 là Đáp ứng, ≥ 0,25 là Một phần.
- "Giấy phép lái xe B2" hay "DELF B2" không đạt "TOEIC 550", vì hai phía phải nêu cùng một ngôn ngữ.

**Mức khớp ngành (D45).** JD có nêu ngành thì cặp đã qua điều kiện cứng là khớp đúng. JD không nêu ngành thì tra bảng 7 nhóm ngành × nhóm vị trí:

| Nhóm vị trí | Khớp đúng | Khớp gần |
|---|---|---|
| Backend, Frontend, Mobile | Phần mềm | HTTT, Mạng và an toàn thông tin, Dữ liệu và AI, Toán, Điện tử |
| Dữ liệu và AI | Dữ liệu và AI, Phần mềm | Toán, HTTT |
| Tester / QA | Phần mềm, HTTT | Mạng và an toàn thông tin, Dữ liệu và AI, Toán, Điện tử |
| BA | HTTT | Phần mềm, Kinh doanh |
| DevOps | Phần mềm, Mạng và an toàn thông tin | HTTT, Điện tử |

Ngành không nhận ra được tính là "khác" và gắn cờ `major_unrecognized` để người xem biết.

**Lọc sơ bộ top-M.** Code tính `skill_fit` (điểm hai nhóm kỹ năng, cùng cách tính và làm tròn với S_cv) cho mọi cặp đạt điều kiện cứng. Chỉ M JD có `skill_fit` cao nhất của mỗi CV được gửi cho LLM (M mặc định 10). Thiết kế cũ dùng cosine của embedding; cách mới dùng cùng thước đo với S_cv và không phụ thuộc mô hình embedding.

**Phiên bản luật.** `rules_version` ghép `matching-rules/v1`, `language-cefr/v1`, `soft-skill-signals/v1` và được lưu cùng kết quả, giống `prompt_version` của LLM (Nguyên tắc 12). Đổi bảng hay ngưỡng thì tăng phiên bản.

### 3.2. Chấm phù hợp hàng loạt (US-3.2, D46)

```mermaid
sequenceDiagram
    actor C as Trung tâm
    participant API as Core Backend
    participant MQ as RabbitMQ
    participant W as ai-worker
    participant B as Batch API của Gemini hoặc Claude
    C->>API: Chuyển đợt sang PREFERENCE_SELECTION
    API->>API: Với mọi cặp SV × JD, tính điều kiện cứng, verdict của code, skill_fit
    API->>API: Lưu match_results (S_cv để trống), chọn top-M, ghi job_id
    API->>MQ: ai.match.run (job_id)
    MQ->>W: Giao job
    W->>W: Đọc v_ai_match_pairs, gồm hồ sơ đã che PII và verdict của code
    W->>B: Gửi một batch, prompt matching/v1
    W-->>MQ: Ack ngay, job vẫn PROCESSING
    loop Mỗi 60 giây
        W->>B: Bộ poll hỏi trạng thái batch
    end
    B-->>W: Điểm dự án 0–4, trích dẫn, nhận xét
    W->>W: Kiểm refusal, schema, trích dẫn bằng RapidFuzz
    W->>MQ: ai.results theo chunk, tối đa 500 cặp mỗi message
    MQ->>API: Kết quả
    API->>API: Ghép điểm dự án vào verdict của code, computeScv
```

- **Khi nào chạy.** Tự chạy khi đợt chuyển `INTAKE → PREFERENCE_SELECTION`. Trung tâm gọi lại được bằng `POST /api/campaigns/{id}/matching-runs` ở hai pha này. Mỗi đợt chỉ một lượt mỗi lúc; lượt thứ hai nhận `409`, chặn bằng partial unique index.
- **Batch cho cả hai nhà cung cấp.** Claude Message Batches và Gemini Batch API nằm sau cùng một lớp `StructuredBatchClient`, giá bằng một nửa gọi thường. Mỗi request vẫn được kiểm refusal và schema, ghi một dòng `ai.llm_calls` và một file log.
- **Ack sớm và bộ poll.** Batch có thể chạy nhiều giờ, nên worker ack message ngay sau khi gửi batch. Bộ poll trong worker nhận batch đến hạn bằng lease trên `ai.llm_batches`; nhiều worker không xử lý trùng, worker khởi động lại thì làm tiếp.
- **Lỗi.** Request lỗi, hết hạn hoặc sai schema được gửi lại ở batch vòng sau, tổng cộng tối đa 3 vòng. Cặp bị từ chối được gửi lại đồng bộ; vẫn bị từ chối thì cặp được đánh dấu `needs_review`.
- **Kiểm trích dẫn.** Mỗi trích dẫn dự án được so với văn bản CV đã che PII bằng RapidFuzz `partial_ratio`, ngưỡng 85, kết quả lưu ở `evidence_check`. **Tạm thời chưa hạ điểm dự án** khi trích dẫn không khớp; đây là ngoại lệ có ghi của Nguyên tắc 5 ([mục 6](#6-việc-tiếp-theo)).
- **Không chấm lại khi không cần.** Prompt được ghim theo đợt. Cặp đã chấm với cùng phiên bản CV, JD, luật và prompt thì không gửi lại. Đổi trọng số S_cv chỉ tính lại, không gọi LLM.
- **Năm học** đọc bằng code từ hồ sơ: cụm "sinh viên năm N", nếu không có thì tính từ năm bắt đầu của mục học vấn đang học.

### 3.3. Shortlist, nguyện vọng và mức cạnh tranh (US-3.3, US-3.4, D47, D48)

**Shortlist** (`GET /api/me/shortlist`). Gồm các JD đủ điều kiện có S_cv ≥ θ_cv, xếp S_cv giảm dần. Mỗi JD có:

- thành phần điểm;
- từng kỹ năng: verdict, kiểu khớp, bậc, nguồn trong CV;
- độ phủ theo vùng, ngoại ngữ kèm bậc CEFR, mức khớp ngành;
- điểm dự án và trích dẫn, kèm cảnh báo nếu trích dẫn không khớp CV;
- kỹ năng còn thiếu, điểm mạnh, gợi ý, nhận xét;
- mức cạnh tranh.

JD không đủ điều kiện được liệt kê kèm lý do. Trạng thái `NO_CONFIRMED_CV`, `SCORING`, `READY` cho giao diện phân biệt "chưa xác nhận hồ sơ", "đang chấm" và "đã chấm nhưng không JD nào đạt".

**Chọn nguyện vọng** (`PUT /api/me/preferences`):

1. SV chọn tối đa N_NV JD (mặc định 3) **từ shortlist** và sắp thứ tự (Q1).
2. API thay cả danh sách trong một giao dịch, dưới khóa theo SV, kèm audit trước/sau.
3. Lỗi có mã riêng: quá N_NV, JD ngoài shortlist, JD trùng, thứ tự có lỗ hổng, chưa chọn đủ khi đợt bắt buộc đủ. Ngoài pha hoặc qua hạn theo giờ server thì `409`.
4. DB có ràng buộc tương ứng (BR-04): unique theo (SV, thứ tự) và (SV, JD).

**Hết hạn chọn (Q6).** Khi đợt chuyển sang `TESTING`, SV có shortlist mà chưa chọn được gán các JD đầu shortlist, kèm audit và thông báo (tham số `no_preference_policy`, mặc định bật). Một tác vụ quét chạy mỗi 10 phút để gán bù khi lần chạy đầu lỗi hoặc API khởi động lại.

**Mức cạnh tranh** (biện pháp 1 và 4 của PRD › *Cơ chế hỗ trợ JD ít hồ sơ*). Toàn bộ là phép đếm, không dùng LLM:

- Mức Thấp / Trung bình / Cao theo tỷ lệ số nguyện vọng / chỉ tiêu, ngưỡng mặc định 1 và 3 (tham số đợt). Mọi thứ hạng nguyện vọng tính như nhau.
- Số đếm giữ trong Redis để đọc nhanh, đếm lại từ DB dưới khóa theo JD sau mỗi lần SV lưu. DB vẫn là nguồn sự thật.
- Sự kiện SSE `competition.updated` gửi trên kênh riêng của đợt. Huy hiệu trên màn của các SV khác đổi ngay, không cần tải lại. Sự kiện không chứa thông tin của SV gây ra thay đổi.
- Tab Gợi ý chia hai nhóm: "Phù hợp – ít cạnh tranh" ở trên, "JD gợi ý khác" ở dưới.
- Sau Q6, Trung tâm nhận thông báo `JD_LOW_PREFERENCES` (trong app và email) liệt kê các JD có ít nguyện vọng hơn chỉ tiêu.

**Giao diện** `/sv/preferences`: hai tab trên điện thoại, hai cột từ 1024 px. Danh sách nguyện vọng kéo-thả bằng cảm ứng, bàn phím hoặc nút lên/xuống. Có dấu "Chưa lưu" và hỏi lại khi rời trang. Sau hạn thì chỉ đọc.

### 3.4. Ngân hàng câu hỏi: sinh câu, kiểm định, khóa (US-4.1, US-4.2, D49, D50)

**Ma trận đề mặc định** (`buildDefaultBlueprint`, hàm thuần), tạo khi JD được duyệt:

- Phần A: 20 câu trắc nghiệm 4 phương án, chỉ cho kỹ năng bắt buộc, chia theo trọng số kỹ năng và theo độ khó Dễ / TB / Khó = 40 / 45 / 15.
- Phần B: 2 câu tự luận độ khó TB cho 2 kỹ năng có trọng số cao nhất.
- Tỷ trọng 60 / 40. Thời gian bằng `t_test_minutes` của đợt.
- Chia bằng phần dư lớn nhất, nên tổng hàng và tổng cột luôn đúng. Ví dụ ở PRD GĐ5 (trọng số 6/6/5/3) cho đúng bảng 2/3/1, 2/3/1, 2/2/1, 2/1/0.
- Trung tâm sửa được ma trận trước khi khóa (2–3 câu tự luận; không có phần C, Q7).

**Vòng sinh và kiểm định**, chạy trong một job `ai.questions.generate`:

```mermaid
flowchart TD
    A["JD được duyệt: tạo ngân hàng với ma trận mặc định, gửi job"] --> C{"Còn ô dưới 3 lần số câu VALIDATED?"}
    C -- "Còn" --> D["LLM sinh câu cho một nhóm ô: tối đa 15 trắc nghiệm hoặc 5 tự luận"]
    D --> E["Code kiểm từng câu, loại câu trùng (cosine ≥ 0,9)"]
    E --> F["Validator: lượt LLM riêng, không thấy đáp án, tự giải và trả checklist"]
    F --> G["Code quyết định VALIDATED hoặc REJECTED kèm mã lý do"]
    G --> C
    C -- "Hết ô thiếu, hoặc chạm 12 vòng hay 600 nghìn token" --> H["Gửi kết quả về backend"]
    H --> I["Trung tâm xem độ phủ, sửa ma trận, bấm Sinh câu còn thiếu"]
    I --> J["Trung tâm khóa ngân hàng. Trigger DB chặn sửa"]
```

- **Vòng lặp do code điều khiển**, không cho LLM tự gọi công cụ. Ba "công cụ" (xem độ phủ, tìm câu gần giống, nộp câu) là hàm code. LLM chỉ sinh câu cho các ô code chọn.
- **Code kiểm từng câu.** Câu sai bị loại kèm lý do riêng (không đúng một đáp án đúng, thiếu giải thích, rubric sai, quá dài, trùng…) và không làm hỏng cả lượt. Lý do loại được đưa vào prompt của vòng sau.
- **Validator không thấy đáp án.** Với trắc nghiệm, Validator tự giải và trả mọi phương án nó cho là đúng. Code so với đáp án đã lưu: không khớp là `ANSWER_MISMATCH`, từ hai phương án đúng là `MULTIPLE_CORRECT`. Các mục khác: lệch kỹ năng, lộ đáp án trong đề, phương án nhiễu yếu, đề không rõ, rubric không chấm được, trùng ý. Độ khó chỉ bị loại khi lệch 2 bậc (Dễ ↔ Khó).
- **Đủ câu.** Mỗi ô cần ít nhất 3× số câu đạt; vòng sinh nhắm 4×; quá 5× thì ngừng nhận.
- **Khóa ngân hàng** (`POST /api/question-banks/{id}/lock`, chỉ `CENTER`, bằng tay). Ngân hàng thiếu câu, đang sinh, hoặc JD đã có yêu cầu mới thì nhận `409` kèm lý do. Sau khi khóa, trigger DB không cho thêm, xóa hay sửa câu. Chỉ được loại câu (`VALIDATED → RETIRED`), mỗi lần loại tăng phiên bản ngân hàng và ghi audit.
- **JD đổi yêu cầu (BR-18).** Ngân hàng chưa khóa thì bị chặn tới khi Trung tâm lưu lại ma trận; câu của kỹ năng đã bỏ không được tính. Ngân hàng đã khóa giữ nguyên.
- **Đáp án tách khỏi đề.** Đáp án, giải thích, đáp án mẫu nằm ở `questions.answer_key`; đề gửi xuống client chỉ đọc từ `content` (Nguyên tắc 8).
- **Seed** `db:seed:question-bank`: một JD Backend Java đã duyệt và ngân hàng đã khóa có 66 câu đạt, không cần gọi LLM. Dùng cho test và demo.

### 3.5. Phòng thi (US-4.3, D51, D52)

```mermaid
sequenceDiagram
    actor SV as Sinh viên
    participant Web as Phòng thi
    participant API as Core Backend
    participant R as Redis
    participant DB as PostgreSQL
    SV->>Web: Bắt đầu bài test của một nguyện vọng
    Web->>API: POST /api/preferences/{id}/exam/start
    API->>DB: Khóa nguyện vọng, kiểm pha, ngân hàng đã khóa, rút đề, tạo exam_sessions
    API->>R: Tạo phiên gồm hạn nộp và mã phương án hợp lệ
    API-->>Web: Đề không kèm đáp án, hạn theo giờ server
    loop Tự lưu
        Web->>API: PUT /api/exam-sessions/{id}/answers
        API->>R: Script Lua kiểm chủ phiên, hạn cộng 10 giây, mã hợp lệ rồi ghi
    end
    SV->>Web: Nộp bài, hoặc hết giờ
    Web->>API: POST /api/exam-sessions/{id}/submit
    API->>R: Script Lua đóng phiên và đọc toàn bộ câu trả lời
    API->>DB: Ghi exam_answers, chấm trắc nghiệm, chuyển SUBMITTED
    Note over API: Tác vụ quét mỗi phút đóng phiên quá hạn thành EXPIRED
```

- **Đề tương đương (BR-05).** Hàm thuần `drawExam` rút đúng số câu mỗi ô từ câu đạt của ngân hàng đã khóa, xáo câu (phần A trước phần B) và xáo phương án theo `seed` lưu trong phiên. Property test kiểm mọi đề có cùng số câu mỗi ô và cùng thời lượng.
- **Mỗi bài một lần (BR-06).** Unique `(student_id, bank_id)` ở DB. Bắt đầu lần hai thì nhận lại phiên đang mở; đã nộp thì `409 EXAM_ALREADY_TAKEN`.
- **Hạn do server quyết định.** `deadline_at = min(giờ bắt đầu + T_test, testing_end)`. Trang bắt đầu cảnh báo khi hạn của pha còn ít hơn T_test. Lần lưu và nộp đến muộn được nhận trong 10 giây ân hạn, nhưng giờ nộp ghi nhận không vượt `deadline_at`.
- **Tự lưu không chạm PostgreSQL.** Script Lua trong Redis kiểm và ghi trong một bước. Khi nộp, Redis đóng phiên trước rồi mới đọc, nên không lần lưu nào lọt vào sau ảnh chụp.
- **Mất mạng.** Câu chưa lưu được giữ trong trình duyệt và gửi lại khi có mạng, kể cả sau khi tải lại trang. Hết giờ thì khóa ô nhập, gửi nốt phần còn chờ rồi nộp.
- **Giới hạn tần suất** theo user: bắt đầu 10, xem phiên 30, tự lưu 120, nộp 10 lần mỗi phút. Quá thì `429` kèm `Retry-After`.
- **Không làm test.** Sau `testing_end`, nguyện vọng chưa có bài chuyển `CLOSED` với lý do `TEST_NOT_TAKEN`; SV nhận thông báo trong app và email.
- **Bảo mật.** Đáp án không rời server. Mã phương án gửi xuống client lấy từ `crypto.randomInt`, không từ chuỗi ngẫu nhiên có seed: review phát hiện một mã là đủ để dò ngược seed và suy ra vị trí gốc của phương án (LESSONS §39, D52).

### 3.6. Chấm bài, S_test, S_final, chấm tay (US-4.4, US-4.5, D53, D54)

```mermaid
flowchart TD
    A["Đóng bài: code chấm trắc nghiệm trong cùng giao dịch"] --> B{"Có câu tự luận đã trả lời?"}
    B -- "Không" --> F
    B -- "Có" --> C["Sau testing_end, hoặc Trung tâm bấm Chấm tự luận: job ai.essay.grade"]
    C --> D["Grader chấm mỗi câu hai lượt độc lập qua batch"]
    D --> E{"Code xét có cần người chấm"}
    E -- "Hai lượt lệch quá 15%, độ tự tin thấp, bài có chỉ dẫn lạ, AI lỗi, S_test gần ngưỡng" --> M["Hàng đợi Chấm tay"]
    M --> N["Cán bộ chấm từng tiêu chí, không thấy danh tính SV"]
    N --> F
    E -- "Không" --> F["finalizeIfReady: S_test, điểm phần, điểm kỹ năng, S_final"]
    F --> G{"Đã qua testing_end?"}
    G -- "Chưa" --> W["Chờ tác vụ quét công bố sau"]
    G -- "Rồi" --> P["Nguyện vọng TEST_GRADED, thông báo cho SV"]
    P --> T["Sau 48 giờ: S_test dưới θ_test thì BELOW_THRESHOLD"]
```

**Cách tính điểm** (`assessment/domain/scoring.ts`, hàm thuần, phân số số nguyên lớn, làm tròn half-up một lần ở cuối):

- Mỗi câu có tỷ lệ đạt `r = điểm / điểm tối đa`. Trắc nghiệm đúng là 1, sai hoặc bỏ trống là 0.
- **Mọi câu trong một phần ngang nhau:** trọng số câu = tỷ trọng phần / số câu của phần. Với ma trận mặc định, mỗi câu trắc nghiệm đáng 3 điểm, mỗi câu tự luận đáng 20 điểm.
- `S_test = Σ trọng số câu × r`. Điểm từng kỹ năng tính cùng trọng số, nên bản đồ năng lực khớp với S_test.
- `S_final = α·S_cv + β·S_test`, tính cho **từng nguyện vọng**. S_cv dùng bản mới nhất đã chấm của cặp SV–JD và được lưu cùng S_final, nên trang kết quả luôn khớp công thức.

**Grader** (`ai-service/app/agents/grader/`, prompt `grader/v1`):

- Đọc view `core.v_ai_essay_answers` gồm đề, rubric, đáp án mẫu, bài làm; view không có cột nào của SV (BR-03).
- Mỗi câu được chấm **hai lượt độc lập** qua batch. Mỗi lượt trả điểm và lý do theo từng tiêu chí của rubric, độ tự tin và cờ. Điểm AI của câu là trung bình hai lượt.
- Đáp án mẫu chỉ là tham khảo; prompt nói rõ cách giải khác vẫn được điểm nếu đạt tiêu chí.
- Bài làm được bọc như dữ liệu không tin cậy. Bài có câu kiểu chỉ dẫn cho AI bị gắn cờ `INSTRUCTION_IN_ANSWER` và chuyển người chấm (Nguyên tắc 6).
- Đầu ra được kiểm hai lớp, ở AI Service và ở backend: số tiêu chí phải đúng, điểm trong khoảng cho phép.

**Chuyển người chấm** (`decideNeedsHuman`, hàm thuần, so bằng số nguyên). Một câu tự luận được chuyển khi có một trong các điều kiện:

| Mã | Điều kiện |
|---|---|
| `RUNS_DIVERGE` | Hai lượt lệch nhau quá 15% điểm tối đa của câu |
| `LOW_CONFIDENCE` | Một lượt có độ tự tin `LOW` |
| `FLAGGED` | Bài làm có chỉ dẫn gửi cho AI |
| `AI_FAILED` | Một lượt lỗi hoặc không có kết quả |
| `NEAR_THRESHOLD` | S_test tạm tính cách θ_test không quá 5 điểm: mọi câu tự luận của bài đều được chuyển |

Câu bỏ trống luôn được 0 điểm và không bao giờ chuyển.

**Chấm tay** (`/admin/grading`, US-4.5):

- Hàng đợi nhóm theo bài, mỗi bài hiện là "Bài #id" kèm tên JD và công ty. Lọc theo đợt và lý do, phân trang ở server.
- Màn chấm hiện lý do chuyển, đề, rubric, đáp án mẫu, bài làm và **cả hai lượt của Grader** (điểm, lý do từng tiêu chí, độ tự tin, mã lỗi). Không có trường nào của SV (BR-03).
- Người chấm nhập điểm nguyên cho **từng tiêu chí**, không nhập điểm tổng. Code cộng thành điểm câu (AD-2). Form và API dùng chung một luật kiểm ở `packages/shared`.
- Có hộp thoại xác nhận trước khi lưu, vì đây là điểm cuối của câu. Hai người chấm cùng một câu thì người lưu sau nhận `409`. Mỗi lần chấm ghi audit.
- Chấm xong câu cuối của bài thì API gọi `finalizeIfReady` và báo kết quả: đã công bố, sẽ công bố sau `testing_end`, bài còn câu chờ chấm, hoặc tác vụ quét sẽ thử lại.
- SV chỉ thấy tổng điểm của câu do cán bộ chấm. Điểm từng tiêu chí và ghi chú của người chấm lưu nội bộ, để US-4.6 (phúc khảo) dùng.

**Công bố** (`GradingService.finalizeIfReady`): một giao dịch tính điểm, chuyển nguyện vọng `PENDING_TEST → TEST_GRADED` kèm S_cv và S_final, ghi giờ công bố và gửi thông báo. Kết quả **chỉ công bố sau `testing_end`**: lý do theo tiêu chí do Grader viết khi đã thấy rubric, nên công bố sớm sẽ cho SV chưa làm bài biết câu tự luận cần gì.

**Tác vụ quét:** `GradingScheduler` mỗi 5 phút gửi job chấm, công bố bài đủ điểm và đóng lượt chấm quá 7 ngày. `ThresholdScheduler` mỗi 10 phút chuyển nguyện vọng dưới ngưỡng sau hạn phúc khảo (`appeal_window_hours`, mặc định 48).

### 3.7. Dữ liệu, API, cấu hình mới

| Loại | Thêm trong kỳ |
|---|---|
| Bảng | `core.skill_implications`; `core.match_results`, `core.match_runs`, `ai.llm_batches`; `core.preferences`; `core.question_banks`, `core.question_generation_runs`, `core.questions`, `ai.question_drafts`, `ai.question_validations`; `core.exam_sessions`, `core.exam_answers`, `core.exam_events`; `core.essay_grading_runs` |
| Cột đáng chú ý | `skills.family`; `preferences.s_cv`, `s_final`; `exam_sessions.s_test`, `score_a`, `score_b`, `skill_scores`; `exam_answers.ai_grading`, `needs_human`, `manual_grading` |
| View cho AI Service | `core.v_ai_match_pairs`, `core.v_ai_question_banks`, `core.v_ai_essay_answers` |
| Migration | 19 file mới, từ `0020_skill_taxonomy` đến `0038_exam_answer_manual_grading`; tổng cộng 39 file |
| Trigger DB | Chặn chu trình kéo theo; chặn sửa ngân hàng câu hỏi đã khóa |
| Hàng đợi | `ai.match.run`, `ai.questions.generate`, `ai.essay.grade`, mỗi hàng kèm `.dlq` |
| Agent AI | Mới: `matching/v1`, `test_generator/v1` → `v2`, `validator/v1`, `grader/v1`. Nâng: `cv_parser/v2` (liệt kê đủ công nghệ của dự án), `jd_analyzer/v2` (ngoại ngữ ưu tiên) |
| API | 18 endpoint mới, từ 48 lên 66. Gồm shortlist và nguyện vọng; lượt chấm phù hợp; ma trận đề, sinh câu, khóa ngân hàng; 5 endpoint phòng thi; kết quả bài test; gửi chấm tự luận; hàng đợi và chấm tay; sửa taxonomy kỹ năng |
| Tham số đợt | `match_top_m` (1–50, mặc định 10), `no_preference_policy` (mặc định tự gán), `require_full_preferences` (mặc định `false`), `competition_thresholds` (mặc định 1 và 3), `appeal_window_hours` (mặc định 48) |
| Tác vụ định kỳ | Tự gán nguyện vọng (10 phút), phòng thi (1 phút), chấm bài (5 phút), dưới ngưỡng (10 phút). Mỗi tác vụ có khóa advisory riêng nên nhiều bản API không chạy trùng |
| Redis | Bộ đếm cạnh tranh theo JD; phiên thi và câu trả lời; bộ đếm giới hạn tần suất |
| Thông báo mới | `PREFERENCES_AUTO_ASSIGNED`, `JD_LOW_PREFERENCES`, `EXAM_NOT_TAKEN`, `EXAM_RESULT_PUBLISHED`; sự kiện SSE `competition.updated` |
| Biến môi trường | `LLM_BATCH_POLL_SECONDS` (mặc định 60), `LLM_BATCH_PRICING` |
| Thư viện | `@dnd-kit` (kéo-thả nguyện vọng), `rapidfuzz` (kiểm trích dẫn) |

### 3.8. Chạy và demo phần mới

Cách dựng hệ thống giống [báo cáo 22/10, mục 2](2026-10-22-progress-report.md#2-chạy-hệ-thống-ở-local-bằng-docker). Build lại image: `docker compose -f deploy/docker-compose.yml up -d --build --wait`; dịch vụ `migrate` tự chạy migration `0020`–`0038`.

**Demo không cần key LLM** (compose mặc định `LLM_PROVIDER=fixture`):

1. **Taxonomy kỹ năng.** Đăng nhập `admin@srm.local`, vào "Danh mục kỹ năng". Lọc theo vùng; mở "Sửa họ, kéo theo" của Java, thêm kéo theo Spring Boot. Seed đã có Spring Boot ⇒ Spring Framework ⇒ Java, nên lỗi hiện cả chu trình "Java ⇒ Spring Boot ⇒ Spring Framework ⇒ Java".
2. **Form JD của HR.** Đăng nhập `hr.alpha@srm.local`, thêm ngoại ngữ ưu tiên. Nhập cùng ngôn ngữ ở cả hai danh sách thì lỗi hiện ở mục ưu tiên.
3. **Ngân hàng câu hỏi đã khóa.** Chạy `pnpm --filter @srm/api db:seed:question-bank` (đặt `DATABASE_URL` như khi chạy `db:seed`). Đăng nhập `center@srm.local`, mở JD Backend Java: tab "Ngân hàng câu hỏi" hiện ma trận, độ phủ từng ô, badge "Đã khóa".
4. **Phòng thi và chấm tay.** Theo checklist trong file [US-4.3](../docs/sprints/stories/US-4.3-exam-room.md) và [US-4.5](../docs/sprints/stories/US-4.5-manual-essay-grading.md): chuyển đợt mẫu sang `TESTING` và tạo một nguyện vọng cho `sv001@srm.local` bằng SQL. SV làm bài, thử tắt mạng, nộp bài. Ở chế độ `fixture`, Grader không có phản hồi cho bài làm thật, nên câu tự luận vào hàng đợi "Chấm tay" với lý do "AI không chấm được"; Trung tâm chấm từng tiêu chí.

    **Lưu ý:** nguyện vọng tạo bằng SQL không có S_cv, nên `finalizeIfReady` trả `NO_SCV` và **kết quả không được công bố**. Muốn demo tới trang kết quả, cần thêm dòng `core.match_results` có S_cv cho cặp đó, hoặc chạy cả luồng với key thật. Seed đủ chuỗi thuộc US-6.6.

**Demo cả luồng cần key thật** (`LLM_PROVIDER=gemini`, `GEMINI_API_KEY`; gói trả phí nếu dùng CV thật, free tier chỉ với CV giả): SV nộp và xác nhận CV → Trung tâm chuyển đợt sang chọn nguyện vọng → đợi batch xong (có thể vài phút tới vài giờ) → SV xem shortlist, chọn nguyện vọng → chuyển sang `TESTING` → làm bài → chấm → kết quả.

---

## 4. Quyết định được chốt trong kỳ

Các điểm dưới đây spec còn để mở hoặc còn mâu thuẫn. Mỗi điểm được hỏi và chốt ở phiên Plan hoặc Review của story, rồi ghi vào [CONTEXT](../docs/CONTEXT.md).

### 4.1. Câu hỏi mở đã chốt

| Câu hỏi | Chốt | Nguồn |
|---|---|---|
| Q1: SV chọn nguyện vọng từ đâu, bao nhiêu | Tối đa N_NV (mặc định 3) JD, chỉ từ shortlist | D47 |
| Q6: SV không chọn nguyện vọng thì sao | Tham số `no_preference_policy`. Mặc định tự gán các JD đầu shortlist theo S_cv khi hết hạn; chọn `NONE` thì không gán | D47 |
| Q7: Có phần C (bài lập trình chấm trong sandbox) không | Không. MVP chỉ có trắc nghiệm và tự luận | D49 |
| Q2: Dùng chung ngân hàng, bài thi giữa các JD cùng nhóm vị trí | Chốt một phần: mỗi JD một ngân hàng. Dùng chung để story sau; DB đã sẵn cho việc đó | D49, D51 |
| Câu hỏi ở báo cáo 30/10: quy đổi chứng chỉ ngoại ngữ khác loại | Quy về CEFR theo bảng của tổ chức thi (ETS, IELTS), không theo bảng của Bộ GD&ĐT | D42, D45 |

### 4.2. Khớp CV–JD

| Điểm | Trước | Hiện tại | Nguồn |
|---|---|---|---|
| Ai chấm kỹ năng, ngoại ngữ, ngành | Matching Agent (LLM) trả verdict cho mọi tiêu chí | Code chấm; LLM chỉ chấm dự án và viết nhận xét. Nguyên tắc "LLM không tính điểm tổng" giữ nguyên | D42 |
| Quan hệ giữa các kỹ năng | Chỉ có chuẩn hóa tên | 15 vùng, 70 họ, quan hệ kéo theo; lưu trong DB, ADMIN duyệt. Thêm 4 vùng so với đề xuất ban đầu cho bảo mật, nhúng/IoT, game, blockchain | D42, D43 |
| Mức độ kỹ năng | Chưa có cách quy từ CV | Bậc T0–T4 ứng với Cơ bản / Khá / Thành thạo. Thời gian chỉ tính ở mục kinh nghiệm, không cộng thời gian dự án | D42, D44 |
| Chứng chỉ được tính tới đâu | Chưa nói | Chứng chỉ chỉ đưa kỹ năng lên tối đa T2 | D44 |
| Mốc chỉ có năm | Chưa nói | Lấy tháng 6, để "2024 – 2024" không thành 12 tháng | D44 |
| Ngoại ngữ khác loại | Chỉ so cùng loại | Quy về CEFR; JLPT, TOPIK, HSK vẫn so cùng loại; JD có ngoại ngữ ưu tiên | D42, D45 |
| TOEFL iBT thang mới (band 1–6, từ 21/01/2026) | Chưa có | Hai thang tính như hai loại chứng chỉ, so với nhau qua CEFR | D45 |
| Mức khớp ngành | LLM đánh giá | Bảng 7 nhóm ngành × nhóm vị trí | D45 |
| Lọc sơ bộ top-M | Cosine embedding bge-m3 | `skill_fit` do code tính | D42 |
| Gộp kỹ năng có quan hệ kéo theo | Story yêu cầu chuyển cạnh khi gộp | Bỏ, vì chỉ kỹ năng chưa duyệt mới gộp được và chúng không có cạnh | D43 |

### 4.3. Chấm phù hợp và nguyện vọng

| Điểm | Trước | Hiện tại | Nguồn |
|---|---|---|---|
| Gọi LLM hàng loạt | Message Batches, chỉ cho Claude | Batch cho cả Gemini và Claude; worker ack sớm, bộ poll nền | D46 |
| Trích dẫn dự án không khớp CV | Nguyên tắc 5: hạ điểm | Tạm chỉ kiểm và lưu, chưa hạ điểm dự án. Xem lại khi US-6.3 đo được tỷ lệ không khớp, hoặc khi hội đồng yêu cầu | D46 |
| Đổi prompt giữa đợt | Chưa nói | Prompt ghim theo đợt; không đổi nhà cung cấp, model khi đợt đang chấm | D46 |
| Năm học của SV | Lấy từ khóa tuyển sinh | Đọc từ hồ sơ đã xác nhận | D46 |
| Bắt buộc chọn đủ nguyện vọng | Chưa nói | Tham số `require_full_preferences`, mặc định không bắt buộc | D47 |
| Ngưỡng mức cạnh tranh | PRD chưa có số | Tham số đợt, mặc định tỷ lệ nguyện vọng / chỉ tiêu dưới 1 là Thấp, từ 3 là Cao | D48 |
| Gợi ý "ít cạnh tranh" | Chưa nói | Mọi JD trong shortlist ở mức Thấp; không thêm ngưỡng S_cv | D48 |

### 4.4. Ngân hàng câu hỏi và phòng thi

| Điểm | Trước | Hiện tại | Nguồn |
|---|---|---|---|
| Cách chạy Test Generator | Agent gọi công cụ (tool-use) | Vòng lặp do code điều khiển; LLM chỉ sinh câu, không gọi công cụ | D49 |
| Nơi lưu ma trận đề | Cột của `job_descriptions` | `question_banks.blueprint`, do module `assessment` sở hữu | D49 |
| Tham số ma trận mặc định | Chưa có số | 20 trắc nghiệm, 2 tự luận, 60/40, độ khó 40/45/15; Trung tâm sửa trên từng ma trận | D49 |
| Validator thấy gì | Chưa nói | Không thấy đáp án, đáp án mẫu hay điểm tối đa; LLM tự giải, code quyết định | D50 |
| Độ khó lệch | Chưa nói | Chỉ loại khi lệch 2 bậc; lệch 1 bậc vẫn nhận và lưu ước lượng | D50 |
| Khóa ngân hàng | Chưa nói ai, khi nào | Trung tâm khóa bằng tay; trigger DB chặn sửa sau khi khóa | D50 |
| Hạn bài thi | Giờ bắt đầu + T_test | Không vượt `testing_end`; ân hạn 10 giây cho lần lưu, nộp đến muộn | D51 |
| Mã phương án gửi client | Sinh từ chuỗi ngẫu nhiên có seed | Lấy từ nguồn ngẫu nhiên mật mã, vì một mã đủ để dò ngược seed | D52 |
| Kiểm thử giao diện tự động | Playwright trong từng story | Kiểm tay ở 360 / 768 / 1024 px; Playwright cài ở US-6.6 | D51 |

### 4.5. Chấm bài

| Điểm | Trước | Hiện tại | Nguồn |
|---|---|---|---|
| Trọng số câu trong S_test | PRD chưa nói | Mọi câu trong một phần ngang nhau | D53 |
| Grader có thấy đáp án mẫu | Chưa nói | Có, làm tham khảo; cách giải khác vẫn được điểm nếu đạt tiêu chí | D53 |
| Số lượt chấm AI | Chưa nói | Hai lượt độc lập; điểm AI là trung bình | D53 |
| Khi nào chuyển người chấm | PRD nêu chung | 5 điều kiện cụ thể ở [mục 3.6](#36-chấm-bài-s_test-s_final-chấm-tay-us-44-us-45-d53-d54) | D53 |
| Lúc công bố kết quả | Chưa nói | Chỉ sau `testing_end`, kể cả khi đã chấm xong sớm | D53 |
| S_final | Chưa nói lưu ở đâu | Lưu theo từng nguyện vọng, kèm S_cv đã dùng | D53 |
| Chuyển dưới ngưỡng | Chưa nói lúc nào | Sau hạn phúc khảo, mặc định 48 giờ kể từ lúc công bố | D53 |
| Người chấm tay | Chưa có vai trò giảng viên | Giảng viên dùng tài khoản `CENTER`; không thêm vai trò | D54 |
| Cách nhập điểm chấm tay | Chưa nói | Điểm nguyên cho từng tiêu chí; code cộng tổng; người chấm thấy cả hai lượt AI | D54 |
| SV thấy gì ở câu chấm tay | Chưa nói | Chỉ tổng điểm của câu; chi tiết lưu nội bộ cho phúc khảo | D54 |

---

## 5. Kiểm thử

Quy trình kiểm thử không đổi so với [báo cáo 30/10, mục 3](2026-10-30-progress-report.md#3-quy-trình-kiểm-thử): unit, property-based, integration trên container thật, pytest với LLM ở chế độ `fixture`, kiểm tay giao diện, kiểm cấu trúc và CI.

### 5.1. Kết quả hiện tại

| Loại | 29/10 | 12/11 | Tăng | Chạy bằng |
|---|---|---|---|---|
| Unit `packages/shared` | 220 | 375 | +155 | `pnpm --filter @srm/shared test` |
| Unit `apps/api` | 254 | 593 | +339 | `pnpm --filter @srm/api test:unit` |
| `ai-service` (pytest) | 300, cộng 2 test `slow` | 461, cộng 2 test `slow` | +161 | `ai-service/.venv/Scripts/pytest ai-service` |
| **Tổng unit** | **774** | **1429** | **+655** | |
| Integration `apps/api` | 242 ca, 33 file | khoảng 354 ca, 50 file | khoảng +112 | `pnpm test`, cần Docker |

- 1429 unit test chạy lại và qua hết lúc viết báo cáo, ngày 12/11.
- Số ca integration ngày 12/11 đếm theo khai báo `it`/`test` trong file, không phải từ một lần chạy. Báo cáo này không chạy lại integration. Lần chạy đầy đủ cuối có ghi số là lúc đóng US-4.4 ngày 10/11: `pnpm test` của API qua 934/934 ca (unit và integration). CI chạy lại bộ này trên mỗi push.
- Web vẫn chưa có test component; giao diện được kiểm tay. Playwright dời sang US-6.6.

### 5.2. Kiểm thử mới đáng chú ý

| Phần | Kiểm gì |
|---|---|
| Property-based (fast-check) | Khớp kỹ năng: thêm nguồn không làm verdict giảm, bỏ quan hệ kéo theo không làm verdict tăng, `skill_fit` trong 0–10 000, tất định. CEFR: điểm cao hơn không cho bậc thấp hơn. Rút đề: mọi đề cùng số câu mỗi ô và cùng thời lượng (BR-05). Ma trận đề: tổng hàng, tổng cột luôn đúng. Đồ thị kéo theo: phát hiện chu trình, bao đóng |
| Ví dụ cố định của PRD | S_cv vẫn ra 58,80 sau khi đổi sang verdict của code. Ma trận ví dụ GĐ5 ra đúng bảng của PRD |
| E2E | 3 SV × 4 JD đi trọn lượt chấm phù hợp với AI worker thật ở chế độ `fixture` |
| Đồng thời | Hai lượt chấm chồng nhau; hai người chấm cùng một câu; khóa ngân hàng khi HR đang lưu yêu cầu JD (giao dịch thứ hai giữ khóa, test chờ tới khi `pg_locks` có khóa đang đợi) |
| Phân quyền, bảo mật | SV sửa nguyện vọng hay xem bài của SV khác nhận `404`; body gửi thừa trường (`studentId`, `finalScore`, `gradedBy`) bị bỏ qua; không response nào của phòng thi chứa trường đáp án; màn chấm tay không chứa trường của SV |
| Bộ poll batch (pytest) | Worker khởi động lại giữa chừng, hai bản worker cùng chạy, gia hạn lease |

### 5.3. Lỗi tìm ra nhờ test và review trong kỳ

Mỗi story chạy `/code-review` (mỗi lần nêu 13–15 điểm, phần lớn được sửa) và review bảo mật bằng skill koni-qc. Các bẫy được ghi vào [docs/LESSONS.md](../docs/LESSONS.md), từ §27 đến §45. Các lỗi đáng chú ý:

| Mục | Lỗi | Phát hiện | Cách sửa |
|---|---|---|---|
| §27, §28 | Bản Docker không hiện được file CV: nginx trả worker của pdf.js sai kiểu MIME, và lỗi tải PDF làm sập cả trang | Chạy bản Docker sau 30/10 | Khai báo MIME cho `.mjs`; tắt Suspense của react-pdf để lỗi chỉ hiện trong khung CV (0.13.1) |
| §33 | Kết quả AI về trước khi API kịp ghi `job_id`, nên lượt chấm kẹt `RUNNING` và chặn lượt sau. Message cuối đóng lượt chấm khi chunk trước chưa ghi xong | E2E đỏ và `/code-review` US-3.2 | Tạo `job_id`, ghi DB, commit rồi mới gửi job; đếm số kết quả thay vì tin message cuối |
| §34 | Việc tự gán nguyện vọng chỉ chạy trong listener chuyển pha, nên mất hẳn nếu API khởi động lại hay truy vấn lỗi một lần | `/code-review` US-3.3 | Thêm tác vụ quét định kỳ, việc viết idempotent |
| §37 | Nhóm câu làm LLM trả sai schema được gửi lại y nguyên mỗi vòng, không bao giờ có kết quả, và ô câu hỏi thiếu mãi nên ngân hàng không khóa được | `/code-review` US-4.2 | Chia đôi nhóm khi gửi lại; mỗi câu gửi tối đa 2 lần rồi nhường chỗ cho câu mới |
| §38 | Khóa ngân hàng đọc phiên bản JD ngoài giao dịch: HR lưu yêu cầu mới giữa hai bước thì ngân hàng bị khóa theo yêu cầu cũ, không sửa lại được | `/code-review` US-4.2 | Đọc trong cùng giao dịch, có khóa `FOR SHARE`; test mô phỏng giao dịch chen giữa |
| §39 | **Lộ đáp án:** mã phương án sinh từ chuỗi ngẫu nhiên có seed; từ một mã dò được seed và suy ra vị trí gốc của mọi phương án. Test "không có trường đáp án" vẫn xanh | Review bảo mật US-4.3 | Mã lấy từ `crypto.randomInt` (D52) |
| §41 | Tự lưu: SV gõ liên tục thì client gửi khoảng 300 request mỗi phút, vượt giới hạn 120 và làm hỏng lần nộp. Lô gửi lại sau khi mất mạng vượt giới hạn body 100 KB | `/code-review` US-4.3 | Hẹn lại debounce sau mỗi lượt gửi; cắt lô theo cả số câu và số byte |
| §42 | S_final tra S_cv theo phiên bản JD hiện hành. HR sửa JD trong pha thi thì phiên bản mới không bao giờ có S_cv, nguyện vọng kẹt mãi | `/code-review` US-4.4 | Dùng S_cv mới nhất đã có; lưu S_cv cùng S_final |
| §43 | Thêm `row_version` vào `exam_answers` nhưng 4 hàm ghi cũ không tăng nó, nên chống ghi đè khi chấm tay gần như không có tác dụng | `/code-review` US-4.5 | Mọi UPDATE của bảng tăng `row_version`; test đọc phiên bản từ DB |
| §44 | Lỗi ở bước chạy sau commit trả `500` cho điểm đã lưu; người chấm bấm lại thì nhận `409` "đã có người chấm" | `/code-review` US-4.5 | Đọc dữ liệu response trong giao dịch; lỗi sau commit thành kết quả `NEXT_SWEEP` |
| §29, §35, §45 | Giao diện, email: Esc trong ô gợi ý đóng cả hộp thoại và mất dữ liệu đã nhập; email văn bản dính các dòng; đổi bộ lọc mà bảng vẫn hiện dữ liệu cũ | `/code-review` US-2.7, US-3.4, US-4.5 | Sửa từng chỗ, thêm test hoặc mục kiểm tay |
| §30, §31, §32, §36, §40 | Bẫy của bộ test và hạ tầng: bảng mới làm đỏ test cũ; fixture LLM mất khóa khi nâng prompt; luật nghiệp vụ trên schema message làm kết quả AI vào DLQ; test sự kiện xanh mà không kiểm gì; key Redis hết hạn ngay vì giờ giả | Khi chạy test | Ghi cách tránh vào LESSONS |

---

## 6. Việc tiếp theo

**Còn chờ**

- **Kiểm tay giao diện cho 10 story** (US-2.7, US-3.1, US-3.3, US-3.4, US-3.6, US-4.1…US-4.5) ở 360 / 768 / 1024 px, theo checklist trong từng file story. Duyệt bảng tín hiệu kỹ năng mềm của US-3.5. Đây là việc tồn lớn nhất: số story `done` không tăng từ 28/10.
- **Chạy đo với key LLM thật**, dữ liệu giả: `smoke_llm.py` cho batch matching (US-3.2), `--bank` (US-4.1, US-4.2), `--grader` (US-4.4). Hiện chưa có số liệu thật về thời gian, chi phí, tỷ lệ câu bị loại.
- Merge `dev` vào `main`. `main` vẫn ở bản 0.12.0, chậm 12 phiên bản.

**Bước tiếp theo**

- **US-5.1 Allocation Engine** (Deferred Acceptance, property-based test cho ba tính chất ổn định, không vượt sức chứa, tất định) và **US-6.4 mô phỏng** so với các phương án đối chứng. Đây là lõi của đồ án và đang trễ mốc M1. Đầu vào đã đủ: S_final theo nguyện vọng, S_test, S_cv và giờ nộp bài để phá hòa.
- **US-6.2 Theo dõi chi phí LLM**, để đóng mốc M2 (15/11). Dữ liệu đã có ở `ai.llm_calls`.
- **EPIC-4 còn lại:** US-4.6 phúc khảo (điểm móc giữ nguyện vọng khỏi chuyển dưới ngưỡng đã có), US-4.7 tín hiệu gian lận (bảng `exam_events` đã có), US-4.8, US-4.9. **US-6.3** tập gán nhãn và đánh giá AI.
- **Việc ngoài code (Track B):** tập khoảng 50 CV và 20 JD gán nhãn cần xong trước tuần 9 (30/11) cho US-6.3.

**Giới hạn hiện tại**

- **Demo cả luồng cần key LLM thật.** Ở chế độ `fixture` (mặc định), CV thật nào cũng phân tích lỗi, và Matching, Grader không có phản hồi cho dữ liệu thật.
- **Chưa có seed demo cho cả chuỗi** CV → S_cv → nguyện vọng → bài test. Nguyện vọng tạo bằng SQL không có S_cv nên kết quả không được công bố. Việc này thuộc US-6.6.
- **Điểm dự án chưa bị hạ** khi trích dẫn không khớp CV; code chỉ kiểm và lưu.
- **Mỗi JD một ngân hàng câu hỏi**, chưa dùng chung giữa các JD cùng nhóm vị trí.
- **Chấm tay:** hai người chấm cùng lúc có thể làm một bài bị sót ở trang sau (phân trang theo offset); gửi lại sau khi mất response thì nhận `409` thay vì kết quả cũ.
- **Ngoại ngữ:** JLPT, TOPIK, HSK chỉ so cùng loại; chứng chỉ Cambridge chưa có trong bảng CEFR (để `language-cefr/v2`).
- Web chưa có test component tự động.

**Điểm cần xin ý kiến thầy/cô**

- **Trích dẫn dự án không khớp CV.** Hiện chỉ lưu kết quả kiểm và hiện cảnh báo, không hạ điểm dự án (D46). Có cần hạ điểm ngay trong bản bảo vệ không, hay đợi số liệu của US-6.3?
- **Giảng viên chấm bằng tài khoản Trung tâm**, không có vai trò riêng; SV chỉ thấy tổng điểm của câu tự luận do cán bộ chấm (D54). Như vậy có đủ cho quy trình của trường không, hay cần vai trò giảng viên và cho SV xem nhận xét theo tiêu chí?
- **FR-38** (Trung tâm xem CV phù hợp theo từng JD, cảnh báo JD có tỷ lệ CV phù hợp / chỉ tiêu dưới 1) vẫn chưa có story nhận. US-3.4 đã làm phần cảnh báo theo số nguyện vọng; phần theo CV phù hợp đề xuất đưa vào dashboard US-6.1.
- **Q2:** có cần dùng chung ngân hàng câu hỏi giữa các JD cùng nhóm vị trí trong bản bảo vệ không?
