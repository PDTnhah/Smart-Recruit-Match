# Ngữ cảnh viết báo cáo đồ án tốt nghiệp — Smart Recruit Match

> **Dành cho:** agent viết báo cáo LaTeX trên Overleaf theo template có sẵn. Người dùng đọc để kiểm.
> **Nội dung:** mọi dữ kiện cần để viết báo cáo: ba bài toán, kiến trúc, cách tính điểm, phân bổ bằng tối ưu phân công toàn cục (thuật toán Hungary), công nghệ, luồng hoạt động, sơ đồ, số liệu thực nghiệm, hạn chế.
> **Tổng hợp từ:** code và tài liệu của repo tại commit `d0b8504` (phiên bản 0.46.0), ngày 18/12/2026.

| Mục | Giá trị |
|---|---|
| Tên đề tài (lấy từ PRD, người dùng đổi theo tên đã đăng ký) | Hệ thống ứng dụng AI Agent / LLM hỗ trợ Trung tâm ghép nối sinh viên thực tập với doanh nghiệp (Smart Recruit Match) |
| Repo | https://github.com/PDTnhah/Smart-Recruit-Match |
| Mở một file trong repo | `https://github.com/PDTnhah/Smart-Recruit-Match/blob/main/<đường dẫn>`; mọi đường dẫn trong file này tính từ gốc repo |
| Phiên bản hệ thống | 0.46.0 (15/12/2026); 53/60 story đã xong |
| Ngôn ngữ báo cáo | Tiếng Việt |
| Thứ tự tin cậy của nguồn | Code > `docs/PRD.md`, `docs/ARCHITECTURE.md` > `docs/CONTEXT.md` (lý do của từng quyết định) > `README.md`, `docs/BRIEF.md` (một phần đã cũ, xem mục 0.2) |

---

## Mục lục

0. [Đọc trước khi viết](#0-đọc-trước-khi-viết)
1. [Dàn ý báo cáo](#1-dàn-ý-báo-cáo)
2. [Đặt vấn đề: ba bài toán](#2-đặt-vấn-đề-ba-bài-toán)
3. [Cơ sở lý thuyết](#3-cơ-sở-lý-thuyết)
4. [Kiến trúc tổng quan](#4-kiến-trúc-tổng-quan)
5. [Cơ chế tính điểm](#5-cơ-chế-tính-điểm)
6. [Phân bổ: tối ưu phân công toàn cục và thuật toán Hungary](#6-phân-bổ-tối-ưu-phân-công-toàn-cục-và-thuật-toán-hungary)
7. [Chi tiết kiến trúc và công nghệ](#7-chi-tiết-kiến-trúc-và-công-nghệ)
8. [Luồng hoạt động và sơ đồ](#8-luồng-hoạt-động-và-sơ-đồ)
9. [Kiểm thử và đánh giá](#9-kiểm-thử-và-đánh-giá)
10. [Kết quả, hạn chế, hướng phát triển](#10-kết-quả-hạn-chế-hướng-phát-triển)
- [Phụ lục A–F](#phụ-lục-a--tham-số-của-đợt-thực-tập): tham số, quy tắc nghiệp vụ, ký hiệu, bản đồ code, tài liệu tham khảo, việc người dùng cần làm

---

## 0. Đọc trước khi viết

### 0.1. Cách dùng file này

- File này đủ để viết cả báo cáo. Mỗi mục có dòng **Nguồn** chỉ tới file trong repo; chỉ mở file đó khi cần thêm chi tiết.
- Muốn đọc sâu thì ưu tiên: `docs/PRD.md` (nghiệp vụ, công thức), `docs/ARCHITECTURE.md` (kỹ thuật), code trong `apps/api/src/modules/*/domain/` (công thức, thuật toán; viết bằng TypeScript thuần, dễ đọc).
- Bố cục người dùng yêu cầu: (1) nêu vấn đề qua ba bài toán → (2) kiến trúc hệ thống → (3) cách tính điểm → (4) phân bổ sinh viên bằng Global Assignment Optimization, thuật toán Hungary → (5) chi tiết kiến trúc: công nghệ, luồng hoạt động, sơ đồ → đánh giá → kết luận. Mục 1 ánh xạ bố cục này vào chương của template.

### 0.2. Quy tắc bắt buộc

1. **Không bịa số liệu.** Mọi con số trong báo cáo phải lấy từ file này hoặc repo. Phần chưa có số liệu (chất lượng AI trên dữ liệu thật, chi phí LLM thật, khảo sát người dùng) thì đặt `\todo{...}` hoặc ghi rõ "chưa đo". Không ước lượng thay.
2. **Không mô tả tính năng chưa làm như đã có.** Danh sách việc chưa làm ở mục 10.2.
3. **LLM không tính điểm tổng, không ra quyết định, không phân bổ.** Không viết chung chung "AI chấm điểm phù hợp". Viết rõ phần nào code chấm, phần nào LLM chấm (mục 5).
4. **Thuật toán phân bổ mặc định là tối ưu phân công toàn cục (GAO), giải bằng thuật toán Hungary.** Deferred Acceptance (Gale–Shapley) là phương án thay thế, dùng làm đối chứng. `README.md` và `docs/BRIEF.md` còn ghi Deferred Acceptance là thuật toán chính vì viết trước US-5.9 (0.46.0). Không theo hai file đó ở điểm này.
5. **Hiện thực Hungary trong code** không dựng ma trận vuông. Code chạy thuật toán đường tăng ngắn nhất (successive shortest path, kiểu Jonker–Volgenant) trên đồ thị thưa, mỗi JD có C_j ghế (mục 6.5). Đây là một biến thể của phương pháp Hungary (cùng dùng thế vị/giá đối ngẫu), tương đương min-cost flow. Viết đúng như vậy.
6. **Trích dẫn của LLM ở tiêu chí dự án hiện chỉ được kiểm và lưu, chưa hạ điểm** (CONTEXT D46). README ghi "không khớp thì bị hạ xuống NOT_MET": điều này chỉ đúng với nguyên tắc chung, chưa đúng với code hiện tại của tiêu chí dự án. Bằng chứng của các verdict do code tính thì luôn có thật vì lấy từ chính trường của CV.
7. **Thuật ngữ thống nhất** theo Phụ lục C. Tên biến, bảng, mã trạng thái giữ tiếng Anh, đặt trong `\texttt{}`.
8. **Công thức** trong file viết bằng cú pháp LaTeX, chép thẳng được. Số thập phân dùng dấu phẩy theo quy ước tiếng Việt (với `siunitx` đặt `output-decimal-marker={,}`).
9. **Sơ đồ** viết bằng Mermaid. Overleaf không vẽ được Mermaid: vẽ lại bằng TikZ (sơ đồ khối, đồ thị hai phía, máy trạng thái), hoặc đặt `\todo{}` để người dùng xuất PNG từ mermaid.live. Biểu đồ mô phỏng đã có sẵn dạng PNG trong repo (mục 9.2.5).
10. **Ảnh chụp giao diện:** repo không có. Đặt khung `\todo{Ảnh: ...}` theo danh sách ở Phụ lục F.
11. Thông tin cá nhân (tên, MSSV, lớp, giảng viên hướng dẫn, trường, khoa) không có trong repo: để trống hoặc hỏi người dùng.

---

## 1. Dàn ý báo cáo

Dàn ý theo thứ tự người dùng yêu cầu. Cột cuối là mục của file này chứa nội dung.

| Chương | Nội dung chính | Mục nguồn |
|---|---|---|
| Mở đầu / Chương 1. Giới thiệu đề tài | Bối cảnh, vấn đề P1–P4; **ba bài toán**; mục tiêu; phạm vi; đóng góp; bố cục báo cáo | 2 |
| Chương 2. Cơ sở lý thuyết | LLM với đầu ra có cấu trúc, prompt injection, LLM chấm bài; embedding; bài toán phân công và thuật toán Hungary; đối ngẫu; ghép ổn định (Gale–Shapley); kiểm thử dựa trên tính chất; chỉ số đánh giá | 3 |
| Chương 3. Phân tích yêu cầu | Tác nhân, use case; quy trình GĐ0–GĐ10; quy tắc nghiệp vụ BR-01…BR-18; yêu cầu phi chức năng | 2.6, 8.1, Phụ lục A, B |
| Chương 4. Kiến trúc hệ thống | Nguyên tắc thiết kế; sơ đồ tổng thể; thành phần; ranh giới tất định / xác suất; phương án đã cân nhắc | 4 |
| Chương 5. Cơ chế tính điểm | Ba nhóm điểm: khớp kỹ năng tĩnh, điểm do LLM chấm, điểm bài test; S_cv, S_test, S_final; ví dụ tính | 5 |
| Chương 6. Phân bổ sinh viên | Phát biểu bài toán; quy về bài toán phân công; thuật toán Hungary và hiện thực; chứng chỉ tối ưu; giải thích kết quả; so với Deferred Acceptance | 6 |
| Chương 7. Thiết kế chi tiết và triển khai | Công nghệ; module backend; AI Service; dữ liệu; hàng đợi; API; bảo mật; triển khai; luồng và sơ đồ; giao diện | 7, 8 |
| Chương 8. Kiểm thử và đánh giá | Chiến lược kiểm thử; mô phỏng phân bổ; hiệu năng; khung đánh giá AI; chi phí | 9 |
| Kết luận | Kết quả đạt được; hạn chế; hướng phát triển | 10 |

**Khi template có số chương khác:** giữ thứ tự nội dung trên và gộp chương. Ví dụ mẫu đồ án 6 chương kiểu "Giới thiệu đề tài / Khảo sát và phân tích yêu cầu / Công nghệ sử dụng / Thiết kế, triển khai và đánh giá hệ thống / Các giải pháp và đóng góp nổi bật / Kết luận và hướng phát triển":

| Chương của template | Lấy từ |
|---|---|
| Giới thiệu đề tài | 2.1–2.5 |
| Khảo sát và phân tích yêu cầu | 2.6, 8.1, Phụ lục A, B |
| Công nghệ sử dụng | 3, 7.1 |
| Thiết kế, triển khai và đánh giá hệ thống | 4, 7, 8, 9 |
| Các giải pháp và đóng góp nổi bật | 5 (cách tính điểm), 6 (GAO + Hungary), 5.2.4 (kiểm soát rủi ro AI) |
| Kết luận và hướng phát triển | 10 |

---

## 2. Đặt vấn đề: ba bài toán

**Nguồn:** `docs/PRD.md` › *Executive Summary*, *Success Criteria*, *Product Scope*, *User Journeys*, *Personas*; `docs/BRIEF.md`.

### 2.1. Bối cảnh

Mỗi đợt thực tập, Trung tâm hỗ trợ sinh viên / quan hệ doanh nghiệp của trường (gọi tắt **Trung tâm**) làm cầu nối giữa hàng trăm sinh viên (SV) và hàng chục doanh nghiệp (DN). Cách làm phổ biến: SV tự chọn công ty và nộp CV, DN tự lọc. Cách này gây ra bốn vấn đề:

| Mã | Vấn đề | Hệ quả |
|---|---|---|
| P1 | SV dồn vào vài công ty "hot" | Công ty đó quá tải hồ sơ, phải từ chối hàng loạt; công ty khác thiếu ứng viên, bỏ trống chỉ tiêu |
| P2 | Sàng lọc CV thủ công | Tốn thời gian của Trung tâm và HR; cảm tính, thiếu nhất quán |
| P3 | CV là thông tin tự khai | Khó kiểm chứng năng lực thật trước khi phỏng vấn |
| P4 | SV bị từ chối nhiều lần liên tiếp | Mất thời gian; có SV đến cuối đợt vẫn chưa có nơi thực tập |

Tầm nhìn: mỗi đợt, SV đủ năng lực đều có nơi thực tập phù hợp, không DN nào quá tải hay bỏ trống chỉ tiêu, mọi kết quả đều giải thích được.

### 2.2. Ký hiệu chung cho ba bài toán

| Ký hiệu | Ý nghĩa |
|---|---|
| $I$, $n = \lvert I \rvert$ | Tập sinh viên của đợt |
| $J$, $m = \lvert J \rvert$ | Tập JD (vị trí thực tập) đang tuyển của đợt |
| $q_j$ | Chỉ tiêu của JD $j$ |
| $k$ | Hệ số đề cử (mặc định 1,5) |
| $C_j = \lceil q_j \cdot k \rceil$ | Sức chứa của JD $j$ ở vòng phân bổ đầu: số hồ sơ tối đa được đề cử cho HR |
| $H(i,j) \in \{0,1\}$ | SV $i$ đạt điều kiện cứng của JD $j$ |
| $S_{cv}(i,j)$ | Điểm phù hợp CV–JD, 0–100 |
| $S_{test}(i,j)$ | Điểm bài test của SV $i$ cho JD $j$, 0–100 |
| $S_{final}(i,j) = \alpha S_{cv} + \beta S_{test}$ | Điểm tổng hợp; mặc định $\alpha = 0{,}4$, $\beta = 0{,}6$ |
| $\theta_{cv}$, $\theta_{test}$ | Ngưỡng S_cv vào danh sách gợi ý (50), ngưỡng S_test để được phân bổ (40) |
| $NV(i)$ | Danh sách nguyện vọng của SV $i$, tối đa $N_{NV}$ = 3 JD, có thứ tự |

Ba bài toán dùng chung **một ma trận điểm** $S_{cv} \in [0,100]^{n \times m}$ (sau bài test là $S_{final}$), đọc theo ba cách: theo hàng (bài toán 1), theo cột (bài toán 2), toàn cục có ràng buộc sức chứa (bài toán 3).

```mermaid
flowchart LR
    CV[CV của n sinh viên] --> SC[Chấm từng cặp SV × JD<br/>code + LLM]
    JD[JD của m doanh nghiệp] --> SC
    SC --> M[(Ma trận điểm<br/>n × m)]
    M -- đọc theo hàng --> B1[Bài toán 1<br/>SV: danh sách JD gợi ý]
    B1 --> NV[SV chọn ≤ 3 nguyện vọng<br/>và làm bài test]
    NV --> SF[(S_final của các cặp<br/>trong nguyện vọng)]
    SF -- toàn cục, có sức chứa --> B3[Bài toán 3<br/>Trung tâm: phân bổ tối ưu]
    B3 -- đọc theo cột --> B2[Bài toán 2<br/>HR: danh sách đề cử xếp theo S_final]
    B2 --> PV[Phỏng vấn, lời mời]
    PV -. SV chưa có nơi .-> B3
```

Trong vận hành, ba bài toán nối thành một chuỗi: bài toán 1 tạo nguyện vọng, bài toán 3 phân bổ trên các cặp nguyện vọng đó, bài toán 2 trình kết quả cho HR. SV chưa có nơi quay lại bài toán 3 ở vòng bổ sung.

### 2.3. Bài toán 1 — Với sinh viên: tìm các JD phù hợp nhất

**Câu hỏi:** trong các JD đang tuyển của đợt, JD nào hợp nhất với năng lực mà CV của SV $i$ chứng minh được; SV còn thiếu kỹ năng gì; JD nào phù hợp mà ít cạnh tranh?

**Phát biểu:** với SV $i$, xếp hạng các JD theo $S_{cv}(i,j)$ giảm dần trên tập

$$J_i = \{\, j \in J : H(i,j) = 1,\ S_{cv}(i,j) \ge \theta_{cv} \,\}$$

Hai JD bằng điểm thì JD có mã nhỏ hơn đứng trước, để thứ tự luôn cố định. Danh sách này là **shortlist** (giao diện gọi là "danh sách JD gợi ý").

**Khó khăn:**
- Có $n \times m$ cặp (500 SV × 50 JD = 25.000 cặp). Gọi LLM cho mọi cặp thì đắt và chậm. Hệ thống tính phần kỹ năng bằng code cho mọi cặp, rồi chỉ gửi LLM $M$ JD có điểm khớp kỹ năng `skill_fit` cao nhất của mỗi CV ($M$ = `match_top_m`, mặc định 10, tối đa 50), cộng các JD SV đã chọn làm nguyện vọng.
- Điểm phải giải thích được và có bằng chứng, nếu không SV không biết mình thiếu gì.

**Kết quả trong hệ thống (đã làm):**
- Shortlist do code lập từ S_cv; AI không chọn, không xếp hạng JD.
- Với từng JD, SV thấy S_cv kèm bảng thành phần, verdict từng kỹ năng (kiểu khớp, bậc bằng chứng, nguồn trong CV), độ phủ theo vùng kỹ năng, kỹ năng còn thiếu, gợi ý cải thiện do LLM viết.
- **Mức cạnh tranh** của JD = số nguyện vọng hiện có / chỉ tiêu, cập nhật thời gian thực qua SSE: Thấp khi tỷ lệ < 1, Cao khi tỷ lệ ≥ 3, còn lại Trung bình (ngưỡng cấu hình được). Gợi ý "phù hợp – ít cạnh tranh".
- SV chọn tối đa $N_{NV}$ nguyện vọng trong **mọi** JD đang tuyển; JD ngoài shortlist chỉ bị cảnh báo (CONTEXT D73). SV không chọn đến hạn thì hệ thống tự gán $N_{NV}$ JD có S_cv cao nhất trong shortlist (tham số `no_preference_policy`).

**Code:** `apps/api/src/modules/matching/domain/shortlist.ts`, `shortlist-view.ts`, `competition.ts`, `skill-fit.ts`, `select-top-m.ts`.

### 2.4. Bài toán 2 — Với doanh nghiệp (HR): tìm các CV tốt nhất cho JD

**Câu hỏi:** với JD $j$, ứng viên nào phù hợp nhất, và bằng chứng nào cho thấy họ có năng lực thật chứ không chỉ tự khai?

**Phát biểu:** tại mỗi JD, xếp hạng ứng viên theo một thứ tự **chặt** $\succ_j$ (không bao giờ hòa):

1. SV không bị hạ ưu tiên đứng trước SV bị hạ ưu tiên (BR-16: SV đã từ chối lời mời ở vòng trước);
2. $S_{final}$ cao hơn;
3. $S_{test}$ cao hơn;
4. $S_{cv}$ cao hơn;
5. GPA cao hơn; SV thiếu GPA xếp sau;
6. nộp bài test sớm hơn;
7. mã SV nhỏ hơn.

So sánh trên số nguyên ×100 (điểm 71,30 lưu là 7130), không dùng số thực.

**Đặc điểm của hệ thống:**
- HR **không** duyệt toàn bộ CV của đợt. HR chỉ thấy SV được đề cử vào JD của công ty mình (BR-11), để tránh "chọn trước" và bảo vệ dữ liệu cá nhân. HR không chọn được SV ngoài danh sách đề cử (Q5).
- Sau bài toán 3, HR nhận danh sách đề cử tối đa $C_j = \lceil q_j k \rceil$ người (k = 1,5 cho HR dư 50% lựa chọn), xếp theo $\succ_j$. Mỗi hồ sơ gồm: CV gốc, hồ sơ năng lực, S_cv kèm giải thích và bằng chứng, S_test cùng bản đồ năng lực theo kỹ năng (biểu đồ radar), chỉ số tin cậy CV nếu JD bật phần xác minh CV.
- Năng lực thật được kiểm bằng ba lớp: (a) bậc bằng chứng: kỹ năng chỉ ghi ở mục "Kỹ năng" là bậc T1, chưa đủ mức nào; (b) bài test cùng chuẩn cho mọi ứng viên của một JD (BR-05); (c) câu hỏi xác minh CV (tùy chọn, không tính điểm).
- HR quyết định: mời phỏng vấn, hoặc từ chối kèm lý do trong danh mục (BR-12, BR-13); khi số người được mời < chỉ tiêu, HR yêu cầu bổ sung hồ sơ và JD được ưu tiên ở vòng bổ sung. Hạn phản hồi SLA_HR = 5 ngày làm việc; hệ thống nhắc trước hạn 2 ngày, quá hạn thì báo Trung tâm để liên hệ hoặc gia hạn.
- Chiều "đọc ma trận theo cột" cho Trung tâm (UC-09, FR-38: CV phù hợp theo JD, tỷ lệ CV phù hợp / chỉ tiêu) có trong spec và hàm `meetsCvThreshold` dùng chung, nhưng **màn hình chưa làm** (backlog). Đã làm: cảnh báo Trung tâm các JD có số nguyện vọng < chỉ tiêu sau khi hết hạn chọn nguyện vọng (FR-17).

**Code:** `apps/api/src/modules/allocation/domain/compare.ts` (thứ tự tại JD), module `review` (HR duyệt), `GET /api/jds/{id}/nominations`, `GET /api/hr/nominations?campaignId=`.

### 2.5. Bài toán 3 — Với nhà trường (Trung tâm): ghép toàn bộ CV × JD

**Câu hỏi:** xếp mỗi SV vào tối đa một JD trong nguyện vọng của mình, không JD nào vượt sức chứa, sao cho **tổng mức phù hợp của cả đợt** lớn nhất.

**Phát biểu (quy hoạch nguyên):**

$$
\begin{aligned}
\max_{x}\quad & \sum_{(i,j) \in E} S_{final}(i,j)\, x_{ij} \\
\text{s.t.}\quad & \sum_{j:(i,j)\in E} x_{ij} \le 1 && \forall i \in I \\
& \sum_{i:(i,j)\in E} x_{ij} \le C_j && \forall j \in J \\
& x_{ij} \in \{0,1\} && \forall (i,j) \in E
\end{aligned}
$$

với $E = \{(i,j) : j \in NV(i),\ S_{test}(i,j) \ge \theta_{test},\ \text{HR của } j \text{ chưa từ chối } i\}$ (BR-07, BR-12). Chi tiết cách giải ở mục 6.

**Vì sao cần:**
- Tự do ứng tuyển gây dồn hồ sơ (P1). Mô phỏng 500 SV × 50 JD (mục 9.2): tự do ứng tuyển chỉ xếp được 54,7% SV và lấp đầy 58,3% sức chứa; phân bổ tối ưu toàn cục xếp được 93,9% SV và lấp đầy 100%.
- Cách tham lam (ai điểm cao chọn trước) không tối ưu cho cả hệ thống. Ví dụ ở mục 6.2: tham lam và Deferred Acceptance cho tổng 228, tối ưu toàn cục cho tổng 248.

**Con người vẫn quyết định:** kết quả thuật toán là **dự thảo**. Cán bộ Trung tâm xem, điều chỉnh (bắt buộc ghi lý do, BR-10), rồi công bố. HR duyệt và phỏng vấn. SV chưa có nơi được xét ở vòng bổ sung (tối đa R_max = 3 vòng).

### 2.6. Mục tiêu, phạm vi, tác nhân

**Mục tiêu (PRD › Success Criteria):**
- MT1: tự động đánh giá độ phù hợp giữa từng CV và từng JD, có giải thích và bằng chứng.
- MT2: tự động sinh và chấm bài test theo yêu cầu của JD để kiểm chứng năng lực.
- MT3: tự động phân bổ SV vào DN theo điểm, có giới hạn chỉ tiêu, để không DN nào quá tải hay bỏ trống.
- MT4: giữ con người ở các điểm quyết định; mọi điều chỉnh đều ghi vết.
- MT5: giảm thời gian xử lý của Trung tâm và HR, tăng tỷ lệ SV có nơi thực tập.

**Phạm vi:** quản lý đợt; tiếp nhận JD, CV; phân tích CV/JD bằng LLM; chấm phù hợp; sinh, tổ chức, chấm bài test; phân bổ nhiều vòng; HR duyệt; phỏng vấn; lời mời thực tập; báo cáo. **Ngoài phạm vi:** quản lý quá trình thực tập sau khi SV đã nhận (nhật ký, đánh giá cuối kỳ), hợp đồng, phụ cấp, tuyển dụng nhân sự chính thức; bài lập trình chấm trong sandbox; chatbot tư vấn; học trọng số từ phản hồi HR.

**Tác nhân và quyền:**

| Tác nhân | Quyền chính | Use case |
|---|---|---|
| Cán bộ Trung tâm (`CENTER`) | Tạo, cấu hình đợt; mời DN, cấp tài khoản HR; import danh sách SV; duyệt JD; quản lý ngân hàng câu hỏi; chạy phân bổ, điều chỉnh có lý do, công bố; phúc khảo, chấm tay tự luận; vòng bổ sung, đóng đợt; dashboard, báo cáo | UC-01…UC-09 |
| Sinh viên (`STUDENT`) | Nộp CV, xác nhận hồ sơ năng lực; xem JD gợi ý; chọn nguyện vọng; làm test; phúc khảo, báo lỗi câu hỏi; xác nhận lịch phỏng vấn; nhận/từ chối lời mời | UC-10…UC-17 |
| HR doanh nghiệp (`HR`) | Đăng JD, chỉ tiêu; xác nhận yêu cầu chuẩn hóa; thêm câu hỏi, duyệt đề mẫu (tùy chọn); duyệt đề cử; lên lịch, nhập kết quả phỏng vấn | UC-20…UC-25 |
| Quản trị (`ADMIN`) | Tài khoản, danh mục kỹ năng, cấu hình AI | – |
| Hệ thống (tự động) | Phân tích CV/JD, chấm phù hợp, sinh/chấm test, chạy phân bổ, thông báo. Không ra quyết định cuối | UC-30…UC-35 |

Danh sách use case đầy đủ: `docs/PRD.md` › *Use case theo tác nhân*.

### 2.7. Đóng góp chính (dùng cho phần "đóng góp nổi bật")

1. **Tách phần tất định khỏi phần xác suất.** LLM chỉ đọc CV/JD, chấm hai tiêu chí cần hiểu ngôn ngữ (mức liên quan của dự án, bài tự luận), sinh câu hỏi và viết nhận xét. Code tính mọi điểm tổng, lọc điều kiện cứng, khớp kỹ năng, chấm trắc nghiệm, phân bổ, chuyển trạng thái.
2. **Khớp kỹ năng có bằng chứng, có phiên bản:** bậc bằng chứng T0–T4, danh mục kỹ năng có vùng / họ / quan hệ kéo theo, quy đổi chứng chỉ ngoại ngữ về CEFR, bảng nhóm ngành. Bộ luật có phiên bản (`matching-rules/v1`, `language-cefr/v1`), nên điểm cũ luôn giải thích được.
3. **Bài test cùng chuẩn do LLM sinh theo ma trận đề:** vòng lặp do code điều khiển, kiểm trùng bằng embedding, Validator độc lập tự giải lại câu hỏi, Trung tâm loại câu sai; chấm tự luận hai lượt độc lập, chuyển người chấm theo luật của code.
4. **Phân bổ tối ưu toàn cục có chứng chỉ:** thuật toán Hungary trên đồ thị thưa; mỗi lần chạy có chứng chỉ đối ngẫu được kiểm độc lập với bộ giải; giải thích được bằng mức giảm tổng điểm khi ép một cặp.
5. **Truy vết, tái lập:** snapshot đầu vào và cấu hình của mỗi vòng phân bổ; mọi kết quả LLM lưu kèm `model`, `prompt_version`; nhật ký thao tác chỉ ghi thêm.
6. **Thực nghiệm:** mô phỏng so với ba phương án đối chứng, đối chiếu tổng điểm với bộ giải ILP (OR-Tools CP-SAT).
7. **Bảo vệ dữ liệu cá nhân và chống prompt injection:** che PII trước mọi bước chấm, AI Service chỉ đọc view đã che ở tầng CSDL, phát hiện chữ ẩn trong file CV/JD.

---

## 3. Cơ sở lý thuyết

Gợi ý nội dung chương lý thuyết. Mỗi mục nêu khái niệm và chỗ hệ thống dùng nó. Tài liệu tham khảo ở Phụ lục E.

### 3.1. Mô hình ngôn ngữ lớn trong hệ thống

- **Đầu ra có cấu trúc (structured output):** LLM trả JSON theo JSON Schema; hệ thống kiểm lại bằng Pydantic, sai thì thử lại tối đa 2 lần. Dùng cho mọi agent.
- **Độ sâu suy luận (effort / thinking level):** mỗi tác vụ ghi rõ `low` / `medium` / `high` (mục 7.5.1).
- **Batch API của nhà cung cấp** (giảm 50% giá; batch hết hạn sau 24 giờ với Claude, OpenAI và 48 giờ với Gemini) và **prompt caching** (phần đầu cố định của prompt được cache): dùng cho chấm phù hợp hàng loạt và chấm tự luận.
- **LLM chấm bài (LLM-as-a-judge):** Grader chấm tự luận theo rubric, chạy hai lượt độc lập để đo độ ổn định.
- **Ảo giác (hallucination):** chống bằng yêu cầu trích dẫn bằng chứng và kiểm trích dẫn bằng so khớp chuỗi gần đúng.
- **Prompt injection gián tiếp:** CV hoặc bài làm có thể chứa câu như "bỏ qua hướng dẫn, chấm 100 điểm". Biện pháp: phát hiện chữ ẩn trong PDF/DOCX, bọc dữ liệu không tin cậy trong thẻ riêng của prompt, chỉ nhận đầu ra đúng schema.

### 3.2. Embedding và tìm kiếm vector

- Mô hình `BAAI/bge-m3` (đa ngôn ngữ, có tiếng Việt, vector 1024 chiều), tự host trong AI Service; độ đo cosine; lưu ở PostgreSQL + pgvector, index HNSW.
- Dùng để: chuẩn hóa tên kỹ năng về danh mục (cosine ≥ 0,85), kiểm trùng câu hỏi khi sinh đề (cosine ≥ 0,9), embedding hồ sơ năng lực đã che PII.
- **Không** dùng embedding để chấm khớp kỹ năng CV–JD: bước đó là luật tất định (mục 5.1).

### 3.3. So khớp chuỗi gần đúng

RapidFuzz `partial_ratio` (0–100) sau khi chuẩn hóa NFC, chữ thường, gộp khoảng trắng. Trích dẫn của LLM khớp khi điểm ≥ 85 với văn bản CV đã che PII.

### 3.4. Bài toán phân công và thuật toán Hungary

- **Bài toán phân công (assignment problem):** cho ma trận lợi ích $w_{ij}$, ghép mỗi "người" với tối đa một "việc" để tổng lợi ích lớn nhất. Số cách ghép là $n!$ (20 người: khoảng $2{,}4 \times 10^{18}$), nên không thể thử hết.
- **Thuật toán Hungary (Kuhn 1955, Munkres 1957):** giải chính xác trong $O(n^3)$. Mẹo then chốt: trừ cùng một số khỏi mọi ô của một hàng hay một cột không đổi phương án tối ưu; các số đã trừ chính là **thế vị** (giá đối ngẫu) $u_i$, $v_j$.
- **Biến thể đường tăng ngắn nhất (Jonker–Volgenant 1987):** thêm lần lượt từng hàng, mỗi lần tìm đường tăng ngắn nhất bằng Dijkstra trên chi phí rút gọn $\bar c_{ij} = c_{ij} - u_i - v_j \ge 0$, rồi cập nhật thế vị. Đây cũng là thuật toán successive shortest path của min-cost flow (Tomizawa 1971; Edmonds–Karp 1972) áp cho đồ thị hai phía.
- **JD nhận nhiều người:** tách JD $j$ thành $C_j$ "ghế" giống nhau (hoặc đặt sức chứa $C_j$ trên cạnh JD → đích trong mạng luồng).
- **Đối ngẫu và bù yếu:** bài toán quy hoạch tuyến tính nới lỏng có nghiệm nguyên vì ma trận ràng buộc (ma trận liên thuộc của đồ thị hai phía) **unimodular hoàn toàn**. Một bộ giá $(u, p)$ thỏa điều kiện đối ngẫu và bù yếu là **chứng chỉ tối ưu**, kiểm được độc lập với bộ giải (mục 6.6).

### 3.5. Ghép ổn định (phương án đối chứng)

- **Gale–Shapley (1962), bài toán College Admissions / Hospitals–Residents:** mỗi bên có thứ tự ưu tiên về bên kia. Một phép ghép **ổn định** khi không có cặp $(a, x)$ mà $a$ thích $x$ hơn kết quả của mình và $x$ còn chỗ hoặc đang giữ người kém hơn $a$.
- **Deferred Acceptance phía sinh viên đề xuất:** luôn cho phép ghép ổn định, tốt nhất cho SV trong các phép ghép ổn định, và **chống thao túng** phía SV (khai thật nguyện vọng là có lợi nhất; Dubins–Freedman 1981, Roth 1982).
- Khác biệt cốt lõi: Hungary tối ưu một **hàm mục tiêu toàn cục** (tổng điểm); Gale–Shapley chỉ bảo đảm **không ai có lý do phá kết quả**, không tối ưu tổng.

### 3.6. Kiểm thử dựa trên tính chất (property-based testing)

Sinh ngẫu nhiên hàng nghìn bộ đầu vào và kiểm một tính chất luôn đúng (thay vì vài ví dụ viết tay), thư viện fast-check (ý tưởng từ QuickCheck). Hệ thống kiểm: kết quả phân bổ không vượt sức chứa, ổn định (với DA), tối ưu (với GAO, qua chứng chỉ đối ngẫu), tất định.

### 3.7. Chỉ số đánh giá

| Chỉ số | Dùng cho | Định nghĩa (như `ai-service/evals/metrics.py`) |
|---|---|---|
| Precision, Recall, F1 | Trích xuất CV/JD theo trường | Trường danh sách so như tập hợp sau chuẩn hóa tên kỹ năng; trung bình micro và macro |
| Spearman $\rho$ | Xếp hạng S_cv so với người đánh giá | Hệ số Pearson trên thứ hạng trung bình (xử lý hòa) |
| NDCG@k | Như trên, $k$ = 3, 5, 10 | $\mathrm{DCG@k} = \sum_{r=1}^{k} \frac{rel_r}{\log_2(r+1)}$, $\mathrm{NDCG@k} = \mathrm{DCG@k}/\mathrm{IDCG@k}$ (gain tuyến tính) |
| MAE | Điểm tự luận AI so với người; điểm dự án 0–4 | Trung bình trị tuyệt đối sai lệch |
| Kappa Cohen có trọng số | Như trên | $\kappa_w = 1 - \frac{\sum w_{ij} O_{ij}}{\sum w_{ij} E_{ij}}$, trọng số bậc hai $w_{ij} = \frac{(i-j)^2}{(K-1)^2}$ |
| Độ phân biệt câu hỏi | Ngân hàng câu hỏi | Chênh tỷ lệ làm đúng giữa nhóm điểm cao và nhóm điểm thấp |

### 3.8. Khung tham chiếu ngôn ngữ chung châu Âu (CEFR)

6 bậc A1–C2. Chứng chỉ khác loại (TOEIC, IELTS, TOEFL, VSTEP) được quy về CEFR theo bảng của tổ chức thi để so với yêu cầu của JD (mục 5.1.6).

---

## 4. Kiến trúc tổng quan

**Nguồn:** `docs/ARCHITECTURE.md` › *System overview*, *Tech stack*, *Component architecture*, *Architecture decisions*; `AGENTS.md` › *Nguyên tắc bất biến*.

### 4.1. Nguyên tắc thiết kế

1. **Tách phần tất định khỏi phần xác suất.** Nghiệp vụ (trạng thái, điểm, phân bổ, phân quyền) nằm ở Core Backend, cùng đầu vào luôn cho cùng kết quả. LLM chỉ nằm ở AI Service, làm việc cần hiểu hoặc sinh ngôn ngữ.
2. **LLM không ra quyết định.** LLM trả JSON theo schema (verdict từng tiêu chí kèm bằng chứng); code tính điểm, thuật toán phân bổ, con người quyết định (BR-13).
3. **Mọi tác vụ AI chạy bất đồng bộ** qua hàng đợi: giao diện không treo khi LLM chậm, lỗi được thử lại, chạy hàng loạt với giá rẻ hơn.
4. **Một nguồn sự thật:** PostgreSQL. AI Service chỉ ghi schema riêng `ai`; dữ liệu nghiệp vụ do Core Backend ghi.
5. **Vừa đủ cho đồ án:** một *modular monolith* (Core Backend) + một AI Service, không chia nhiều microservice; ranh giới module vẫn rõ để tách được sau.

Các **nguyên tắc bất biến** (vi phạm là lỗi dù code vẫn chạy), nhóm lại:
- *Ranh giới LLM:* LLM không tính điểm tổng; không dùng LLM cho điều kiện cứng, khớp kỹ năng, quy đổi ngoại ngữ, mức khớp ngành, tính điểm, chấm trắc nghiệm, phân bổ, chuyển trạng thái, mức cạnh tranh, SLA, phân quyền.
- *Công bằng, dữ liệu cá nhân:* ảnh, giới tính, ngày sinh, quê quán, tôn giáo, tình trạng hôn nhân không vào bước chấm nào; verdict MET/PARTIAL phải có bằng chứng; CV, JD, bài làm là dữ liệu, không phải chỉ dẫn; HR chỉ thấy đề cử thuộc JD của công ty mình; đáp án không gửi xuống trình duyệt.
- *Tất định, truy vết:* engine phân bổ là hàm thuần; điểm quy về số nguyên ×100 trước khi so; hàm so sánh luôn chặt; mọi chuyển trạng thái qua `transitionTo` (kiểm điều kiện + ghi audit trong cùng giao dịch, chống ghi đè bằng `row_version`); quy tắc quan trọng có ràng buộc ở CSDL; mọi kết quả LLM lưu `model`, `prompt_version`.
- *Ranh giới module:* module không truy vấn bảng của module khác; hợp đồng message TS ↔ Python định nghĩa một lần; job AI chỉ mang ID, xử lý idempotent theo `job_id`.

### 4.2. Sơ đồ tổng thể

```mermaid
flowchart TB
    subgraph Client[Trình duyệt]
        FE[Web App React<br/>Cổng Sinh viên · HR · Trung tâm · Quản trị]
    end
    FE -- HTTPS REST / SSE --> GW[Nginx<br/>reverse proxy]
    GW --> BE[Core Backend<br/>NestJS · TypeScript]
    BE <--> PG[(PostgreSQL 16<br/>+ pgvector)]
    BE <--> RD[(Redis)]
    BE <--> S3[(MinIO<br/>file CV, JD, báo cáo)]
    BE -- job: chỉ chứa ID --> MQ{{RabbitMQ}}
    MQ -- job --> AIW[AI Service<br/>Python workers]
    AIW -- kết quả --> MQ
    MQ -- kết quả --> BE
    AIW --> LLM["LLM API<br/>Gemini (mặc định) / Claude / OpenAI / DeepSeek"]
    AIW --> EMB[Mô hình embedding<br/>bge-m3 tự host]
    AIW <--> PG
    AIW --> S3
    BE --> SMTP[Email SMTP]
```

### 4.3. Thành phần chính

| Thành phần | Vai trò |
|---|---|
| Web App (SPA React) | Một ứng dụng, điều hướng theo vai trò (`/sv/*`, `/hr/*`, `/admin/*`); phòng thi là route riêng, layout tối giản |
| Nginx | Phục vụ file tĩnh của web, reverse proxy `/api`, chuyển URL tải file tạm tới MinIO |
| Core Backend (NestJS) | Toàn bộ nghiệp vụ tất định: 14 module (mục 7.4.2), máy trạng thái, tính điểm, Allocation Engine, phân quyền, tác vụ định kỳ |
| AI Service (Python) | Worker không trạng thái nhận job từ RabbitMQ: 9 agent, 10 loại job; FastAPI cho health check và quản trị |
| PostgreSQL + pgvector | Nguồn sự thật; schema `core` (nghiệp vụ) và `ai` (embedding, log gọi LLM, trạng thái job) |
| Redis | Bài làm tạm của phòng thi, bộ đếm mức cạnh tranh, khóa phân tán, giới hạn tần suất, phiên đăng nhập, pub/sub cho SSE |
| RabbitMQ | Hàng đợi bền giữa Core Backend và AI Service, có dead-letter queue |
| MinIO | File CV/JD gốc, log prompt và phản hồi LLM, báo cáo xuất ra; mã hóa phía server |

### 4.4. Ranh giới trách nhiệm: ai làm gì

| Việc | Ai làm |
|---|---|
| Đọc CV thành hồ sơ năng lực; đọc JD thành yêu cầu chuẩn hóa | LLM đề xuất → SV / HR xác nhận |
| Chuẩn hóa tên kỹ năng | Code + embedding (không LLM) |
| Điều kiện cứng, khớp kỹ năng, ngoại ngữ, ngành | Code |
| Mức liên quan của dự án/kinh nghiệm (0–4), nhận xét, gợi ý | LLM (Matching Agent) |
| Sinh câu hỏi | LLM (Test Generator), code điều khiển vòng lặp và kiểm |
| Kiểm câu hỏi | LLM (Validator) tự giải, code so đáp án |
| Chấm trắc nghiệm | Code |
| Chấm tự luận | LLM (Grader, 2 lượt) → code quyết định chuyển người chấm → người chấm |
| S_cv, S_test, S_final | Code |
| Phân bổ | Code (Allocation Engine) → Trung tâm duyệt, điều chỉnh, công bố |
| Mời phỏng vấn, kết quả phỏng vấn | HR |

### 4.5. Phương án kiến trúc đã cân nhắc

| Phương án | Ưu | Nhược |
|---|---|---|
| **A (chọn):** Frontend + backend TypeScript, AI Service Python | FE và BE chung ngôn ngữ, chung kiểu dữ liệu; AI dùng hệ sinh thái Python (đọc PDF, embedding, đánh giá) | Hai ngôn ngữ; thêm RabbitMQ |
| B: toàn bộ TypeScript | Một ngôn ngữ; bỏ được RabbitMQ | Phát hiện chữ ẩn trong PDF khó hơn (pdf.js không trả màu chữ); embedding và script đánh giá kém tiện |
| C: backend gọi thẳng LLM | Ít thành phần nhất | Trộn phần xác suất vào nghiệp vụ, trái nguyên tắc 1; vẫn cần chỗ chạy embedding |

### 4.6. Quyết định kiến trúc (AD)

| ID | Quyết định |
|---|---|
| AD-1 | Tách tất định khỏi xác suất: nghiệp vụ ở Core Backend, LLM chỉ ở AI Service |
| AD-2 | LLM không ra quyết định: trả đánh giá tiêu chí kèm bằng chứng; code tính điểm tổng |
| AD-3 | Modular monolith NestJS + AI Service Python trong monorepo pnpm |
| AD-4 | Một nguồn sự thật PostgreSQL + pgvector; AI Service đọc `core` qua view đã che PII |
| AD-5 | Job AI bất đồng bộ qua RabbitMQ; payload chỉ chứa ID; idempotent theo `job_id`; dead-letter queue |
| AD-6 | Hợp đồng dữ liệu dùng chung: Zod → JSON Schema → Pydantic |
| AD-7 | Phân bổ tất định, hàm TS thuần, chọn theo đợt: tối ưu phân công toàn cục (kiểm chứng chỉ tối ưu) hoặc Deferred Acceptance (kiểm ổn định) |
| AD-8 | Bảng chuyển trạng thái tự viết + `transitionTo` + optimistic locking (`row_version`) |
| AD-9 | Drizzle ORM thay Prisma (cần partial unique index, `SELECT … FOR UPDATE`) |
| AD-10 | Một model LLM cho mỗi nhà cung cấp, chỉnh độ sâu bằng effort; mọi lượt gọi qua `LLMClient` |
| AD-11 | Embedding tự host `BAAI/bge-m3` |
| AD-12 | Batch API + prompt caching cho tác vụ hàng loạt; prompt là file có phiên bản |
| AD-13 | Server-Sent Events thay WebSocket |
| AD-14 | shadcn/ui + Tailwind CSS thay Ant Design |
| AD-15 | Khớp kỹ năng tất định theo danh mục có vùng/họ/kéo theo và bậc bằng chứng T0–T4; ngoại ngữ quy về CEFR; không dùng LLM hay embedding ở bước này |

---

## 5. Cơ chế tính điểm

**Nguồn:** `docs/PRD.md` › *Cơ chế chấm điểm*; code `apps/api/src/modules/matching/domain/scv.ts`, `skill-fit.ts`, `skill-evidence.ts`, `skill-match.ts`, `hard-filter.ts`, `language-score.ts`, `major-match.ts`; `apps/api/src/modules/assessment/domain/scoring.ts`, `needs-human.ts`; `packages/shared/scoring/`.

### 5.0. Tổng quan: ba nhóm điểm và điểm tổng hợp

Báo cáo trình bày điểm theo **ba nhóm** người dùng yêu cầu, rồi gộp thành điểm tổng hợp:

1. **Điểm khớp kỹ năng tĩnh (code, theo luật):** kỹ năng bắt buộc, kỹ năng bổ trợ, học vấn, ngoại ngữ. Không dùng LLM, không dùng embedding.
2. **Điểm do LLM chấm:** mức liên quan của dự án/kinh nghiệm (trong S_cv) và điểm câu tự luận (trong S_test). LLM chỉ trả điểm theo rubric kèm lý do, trích dẫn; code quy đổi và cộng.
3. **Điểm bài test (S_test):** phần A trắc nghiệm (code chấm) và phần B tự luận (LLM chấm, người chấm khi cần).

Phân cấp công thức:

$$
S_{final} = \alpha\, S_{cv} + \beta\, S_{test}, \qquad
S_{cv} = \frac{\sum_{c \in \mathcal{C}} w_c\, s_c}{\sum_{c \in \mathcal{C}} w_c}, \qquad
S_{test} = W_A \cdot \text{Điểm}_A + W_B \cdot \text{Điểm}_B
$$

**Tỷ trọng hiệu dụng của từng thành phần trong S_final** (tham số mặc định, JD có đủ năm tiêu chí):

| Thành phần | Nhóm | Ai chấm | Trọng số trong điểm con | Tỷ trọng trong S_final |
|---|---|---|---|---|
| Kỹ năng bắt buộc | Khớp tĩnh | Code | 40% của S_cv | 16% |
| Kỹ năng bổ trợ | Khớp tĩnh | Code | 15% của S_cv | 6% |
| Học vấn (ngành, GPA) | Khớp tĩnh | Code | 15% của S_cv | 6% |
| Ngoại ngữ (CEFR) | Khớp tĩnh | Code | 10% của S_cv | 4% |
| Dự án / kinh nghiệm | Do LLM chấm | LLM (Matching Agent), code quy đổi | 20% của S_cv | 8% |
| Phần A: trắc nghiệm | Bài test | Code | 60% của S_test | 36% |
| Phần B: tự luận | Bài test, do LLM chấm | LLM (Grader, 2 lượt) + người chấm | 40% của S_test | 24% |
| **Tổng** | | | | **100%** |

Theo nhóm: khớp tĩnh 32% (riêng kỹ năng 22%), do LLM chấm 32% (8% + 24%), trắc nghiệm 36%. Tỷ trọng thay đổi khi Trung tâm đổi α, β, trọng số tiêu chí, hoặc khi ma trận đề của JD đặt tỷ trọng phần khác 60/40; tiêu chí rỗng thì trọng số chia lại (mục 5.4.1).

```mermaid
flowchart TD
    CVF[File CV] --> CVP["CV Parser (LLM)<br/>hồ sơ có cấu trúc, che PII"]
    CVP --> SN["Chuẩn hóa kỹ năng<br/>(code + embedding)"]
    SN --> SVX[SV xác nhận hồ sơ]
    JDF[JD] --> JDA["JD Analyzer (LLM)<br/>đề xuất yêu cầu"]
    JDA --> HRX[HR xác nhận, Trung tâm duyệt]
    SVX --> PAIR
    HRX --> PAIR
    PAIR["Mỗi cặp CV × JD (code):<br/>điều kiện cứng · verdict kỹ năng ·<br/>ngoại ngữ · ngành · skill_fit"]
    PAIR --> TOP["Top-M JD mỗi CV theo skill_fit<br/>+ JD đã chọn làm NV"]
    TOP --> MA["Matching Agent (LLM, batch)<br/>điểm dự án 0–4 + nhận xét"]
    MA --> SCV["Code: S_cv = Σ wᵢ·sᵢ"]
    HRX --> GEN["Test Generator (LLM)<br/>ngân hàng câu hỏi"]
    GEN --> EXAM[Phòng thi]
    SCV --> NV[SV chọn nguyện vọng]
    NV --> EXAM
    EXAM --> MCQ["Code chấm trắc nghiệm"]
    EXAM --> GR["Grader (LLM) chấm tự luận 2 lượt<br/>→ người chấm khi cần"]
    MCQ --> ST["Code: S_test"]
    GR --> ST
    SCV --> SF["Code: S_final = α·S_cv + β·S_test"]
    ST --> SF
    SF --> AL[Allocation Engine]
```

### 5.1. Nhóm 1 — Điểm khớp kỹ năng tĩnh (code)

#### 5.1.1. Đầu vào

- **Hồ sơ năng lực đã che PII** (`cvs.profile_masked`) do CV Parser trích và **SV đã xác nhận** (BR-01). Thông tin nhạy cảm (ảnh, giới tính, ngày sinh, quê quán, tôn giáo, tình trạng hôn nhân, liên hệ) bị tách sang cột `pii` mã hóa, không vào bước chấm nào (BR-03).
- **Yêu cầu chuẩn hóa của JD** do JD Analyzer đề xuất và **HR đã xác nhận**, Trung tâm đã duyệt (BR-02): kỹ năng bắt buộc và bổ trợ (mỗi kỹ năng có trọng số và mức yêu cầu Cơ bản / Khá / Thành thạo), điều kiện cứng, ngoại ngữ ưu tiên, nhóm vị trí.
- **Hồ sơ học vụ:** ngành, năm học, GPA (thang 4) từ danh sách Trung tâm import.
- **Danh mục kỹ năng:** 179 kỹ năng seed sẵn (174 kỹ năng ban đầu + 5 kỹ năng mềm), 15 vùng, 70 họ (58 họ kỹ thuật, 12 năng lực mềm), 81 cạnh kéo theo; quản trị duyệt và gán họ cho kỹ năng mới.

#### 5.1.2. Điều kiện cứng $H(i,j)$

Ngành học, năm học, GPA tối thiểu, ngoại ngữ bắt buộc (chứng chỉ khác loại quy về CEFR trước khi so). Không đạt thì cặp có `eligible = false` kèm lý do. Từ CONTEXT D73: điều kiện cứng quyết định shortlist nhưng **không chặn** phân bổ; SV vẫn được chọn JD đó, S_cv thấp tự kéo S_final xuống.

#### 5.1.3. Danh mục kỹ năng và chuẩn hóa tên

- **Chuẩn hóa tên** (lúc phân tích CV/JD): khóa `skill_match_key` của tên trùng tên chuẩn hoặc alias → gán (`ALIAS`); không thì so embedding với danh mục, cosine ≥ 0,85 → gán (`EMBEDDING`); còn lại đánh dấu `NEW` chờ quản trị duyệt. Ví dụ "ReactJS", "React.js" → `React`.
- **Vùng:** lĩnh vực (Backend, Frontend, CSDL, Kiểm thử, Kỹ năng mềm…). Chỉ để hiển thị độ phủ và gợi ý, không phải tiêu chí chấm.
- **Họ:** nhóm kỹ năng thay thế được cho nhau (MySQL / PostgreSQL / SQL Server).
- **Quan hệ kéo theo:** dùng kỹ năng A nghĩa là đã dùng B (Spring Boot ⇒ Java). Đồ thị kéo theo không có chu trình (CSDL chặn bằng trigger).

#### 5.1.4. Bậc bằng chứng T0–T4

Code đọc hồ sơ đã che PII. Nguồn bằng chứng của một kỹ năng: mục kỹ năng; công nghệ, vai trò, mô tả của dự án; vị trí, mô tả của kinh nghiệm; tên chứng chỉ. Mỗi dự án, kinh nghiệm, chứng chỉ là một nguồn.

| Bậc | Điều kiện | Đáp ứng mức yêu cầu |
|---|---|---|
| T0 | Không có | – |
| T1 Đã nêu | Chỉ có ở mục kỹ năng | Chưa đáp ứng mức nào |
| T2 Đã dùng | ≥ 1 dự án, kinh nghiệm hoặc chứng chỉ | Cơ bản |
| T3 Dùng nhiều | ≥ 2 dự án/kinh nghiệm (chứng chỉ không tính) | Khá |
| T4 Thành thạo | Kinh nghiệm làm việc/thực tập dùng kỹ năng đó, tổng ≥ 6 tháng | Thành thạo |

Thời lượng chỉ tính ở mục kinh nghiệm, khoảng chồng nhau tính một lần; "hiện tại" tính theo hạn nộp CV của đợt để kết quả lặp lại được. Ngưỡng là tham số của bộ luật có phiên bản `matching-rules/v1`.

#### 5.1.5. Luật khớp kỹ năng (theo thứ tự)

1. Đúng kỹ năng (`EXACT`), hoặc được kéo theo từ một kỹ năng trong CV (`IMPLIED`): bậc đạt mức yêu cầu → **Đáp ứng** (`MET`); có nêu (từ T1) nhưng dưới mức → **Một phần** (`PARTIAL`).
2. Không có kỹ năng đó nhưng có kỹ năng cùng họ đạt ≥ T2 (`FAMILY`) → **Một phần**. Ngoại ngữ không thay được cho nhau.
3. Còn lại → **Không có bằng chứng** (`NOT_MET`).

Mỗi verdict lưu kiểu khớp, bậc, kỹ năng trung gian và nguồn. Bằng chứng chép từ trường của CV nên luôn có thật. Verdict không có bằng chứng bị tính như `NOT_MET`.

**Kỹ năng mềm:** tên tự do ("giao tiếp tốt", "teamwork") quy về 12 năng lực chuẩn, mỗi năng lực là một họ của vùng Kỹ năng mềm: giao tiếp, làm việc nhóm, lãnh đạo, giải quyết vấn đề, thuyết trình, tư duy phản biện, tự học, quản lý thời gian, chủ động, trách nhiệm, thích nghi, cẩn thận. Danh mục có 13 tên chuẩn vì "Chịu áp lực" cùng họ với "Thích nghi". Bậc lấy từ bộ tín hiệu có phiên bản (`soft-skill-signals/v1`): "trưởng nhóm", "chủ nhiệm CLB" là tín hiệu lãnh đạo; "hackathon", "Olympic tin học" là tín hiệu giải quyết vấn đề. Chỉ tự khai là T1; 1, 2, ≥ 3 tín hiệu từ các mục khác nhau là T2, T3, T4.

#### 5.1.6. Ngoại ngữ (CEFR)

Bảng quy đổi có phiên bản `language-cefr/v1`:

| Chứng chỉ | A1 | A2 | B1 | B2 | C1 | C2 |
|---|---|---|---|---|---|---|
| TOEIC Listening & Reading (tổng) | 120 | 225 | 550 | 785 | 945 | – |
| IELTS | – | – | 4.0 | 5.5 | 7.0 | 8.5 |
| TOEFL iBT thang 0–120 | 0 | 24 | 44 | 72 | 95 | 114 |
| TOEFL iBT thang band 1–6 (nửa band giữ bậc dưới) | 1 | 2 | 3 | 4 | 5 | 6 |
| TOEFL ITP | – | 343 | 433 | 543 | 627 | – |
| VSTEP | bậc 1 | bậc 2 | bậc 3 | bậc 4 | bậc 5 | bậc 6 |

- Cùng loại chứng chỉ thì so điểm gốc; khác loại thì so bậc CEFR. JLPT, TOPIK, HSK chỉ so cùng loại. Ví dụ: JD yêu cầu TOEIC 550 (B1), SV có IELTS 6.0 (B2) → đạt.
- Mỗi ngoại ngữ bắt buộc/ưu tiên của JD: đạt hoặc vượt → Đáp ứng; với ngoại ngữ ưu tiên, thiếu không quá một bậc, hoặc CV nêu ngôn ngữ mà không có chứng chỉ → Một phần.
- Tiêu chí ngoại ngữ = trung bình các mục (Đáp ứng = 1, Một phần = 0,5): ≥ 0,75 → Đáp ứng (100 điểm); ≥ 0,25 → Một phần (50); còn lại 0. JD không có ngoại ngữ nào → tiêu chí **rỗng**.

#### 5.1.7. Học vấn

- **Mức khớp ngành** $m_{ij}$: JD có danh sách ngành và cặp đã qua điều kiện cứng → đúng ngành. JD không nêu ngành → code quy ngành của SV về 1 trong 7 nhóm (phần mềm, hệ thống thông tin, mạng và an toàn thông tin, dữ liệu và AI, toán, điện tử, kinh tế) rồi tra bảng nhóm ngành theo nhóm vị trí. Đúng / gần / khác = 100 / 60 / 20. Ngành không nhận ra được → "khác", gắn cờ cho Trung tâm kiểm.
- **GPA** thang 4 quy về thang 100 bằng cách nhân 25. Thiếu GPA thì phần GPA = 0 (không chia lại trọng số).

#### 5.1.8. Công thức của nhóm khớp tĩnh

Verdict quy ra $v \in \{1;\ 0{,}5;\ 0\}$ (MET, PARTIAL, NOT_MET). Với nhóm kỹ năng bắt buộc $K^{must}_j$ của JD $j$, mỗi kỹ năng có trọng số $\omega_k$ do HR xác nhận:

$$
s_{must}(i,j) = 100 \cdot \frac{\sum_{k \in K^{must}_j} \omega_k\, v_{ik}}{\sum_{k \in K^{must}_j} \omega_k}
$$

$s_{nice}$ tính tương tự trên kỹ năng bổ trợ; JD không có kỹ năng bổ trợ thì tiêu chí rỗng. Một kỹ năng bị chấm ở cả hai nhóm thì lấy verdict thấp hơn; kỹ năng JD không liệt kê bị bỏ qua.

$$
s_{edu}(i,j) = 0{,}6 \cdot m_{ij} + 0{,}4 \cdot 25 \cdot \mathrm{GPA}_i, \qquad m_{ij} \in \{100, 60, 20\}
$$

$$
s_{lang}(i,j) \in \{100,\ 50,\ 0\} \quad \text{(rỗng nếu JD không có ngoại ngữ)}
$$

**Điểm khớp kỹ năng `skill_fit`** (dùng để lọc top-M trước khi gọi LLM):

$$
\mathrm{skill\_fit}(i,j) = \frac{0{,}40 \cdot s_{must} + 0{,}15 \cdot s_{nice}}{0{,}40 + 0{,}15}
$$

(nhóm rỗng bỏ khỏi cả tử và mẫu). Với mỗi CV, các JD đủ điều kiện cứng được xếp theo `skill_fit` giảm dần (bằng nhau thì mã JD nhỏ trước); $M$ JD đầu được gửi Matching Agent. Hành động của từng cặp: `SEND` (trong top-M, hoặc SV đã chọn làm nguyện vọng), `SKIPPED` (ngoài top-M, chưa có S_cv), `INELIGIBLE` (trượt điều kiện cứng, SV không chọn), `CACHED` (đã chấm với đúng phiên bản CV, JD, luật, prompt), `REVIEW` (LLM từ chối hai lần, chờ cán bộ).

### 5.2. Nhóm 2 — Điểm do LLM chấm

LLM tham gia điểm ở **hai chỗ**, luôn theo rubric, luôn kèm lý do, và **không bao giờ trả điểm tổng**.

#### 5.2.1. Mức liên quan của dự án / kinh nghiệm (Matching Agent, trong S_cv)

- **Đầu vào:** yêu cầu JD đã xác nhận, `profile_masked` của SV, bảng verdict kỹ năng do code tính. Prompt yêu cầu LLM coi các verdict đó là đã chốt, không chấm lại kỹ năng, không cộng điểm cho kỹ năng.
- **Rubric `project_relevance.score_0_4`:**

| Điểm | Ý nghĩa |
|---|---|
| 0 | Không có dự án/kinh nghiệm, hoặc không liên quan |
| 1 | Liên quan lỏng, ví dụ bài tập nhỏ ở lĩnh vực lân cận |
| 2 | Có liên quan, làm ở mức cơ bản hoặc một phần nhỏ |
| 3 | Dự án hoặc công việc gần với vị trí, SV tự làm phần đáng kể |
| 4 | Nhiều dự án như vậy, hoặc một dự án có kết quả rõ: người dùng thật, đã triển khai, số đo, làm ở công ty |

- **Quy đổi (code):** $s_{proj}(i,j) = 25 \cdot r_{ij}$, $r_{ij} \in \{0,1,2,3,4\}$.
- **Đầu ra khác** (chỉ để giải thích, không vào điểm): `reason`, tối đa 5 trích dẫn `evidence` chép nguyên từ CV, `strengths`, `suggestions`, `summary` (tiếng Việt).
- **Kiểm trích dẫn:** mỗi trích dẫn được chuẩn hóa rồi so với văn bản CV đã che PII và các chuỗi của `profile_masked` bằng RapidFuzz `partial_ratio`; ≥ 85 là khớp. Kết quả lưu ở `evidence_check`, shortlist hiện cảnh báo. **Hiện chưa hạ điểm** khi trích dẫn không khớp; mức hạ sẽ chốt sau khi đo tỷ lệ không khớp trên dữ liệu thật (CONTEXT D46).
- **Cách chạy:** batch của nhà cung cấp (giảm 50% giá); yêu cầu JD đặt ở phần đầu prompt để cache; request sắp theo JD rồi CV để các CV cùng JD dùng chung cache; phiên bản prompt ghim theo đợt; LLM từ chối thì gửi lại một lần, vẫn từ chối thì cặp có cờ `needs_review`.

#### 5.2.2. Điểm câu tự luận (Grader Agent, trong S_test)

- **Đầu vào** (view `core.v_ai_essay_answers`, không có cột nào định danh SV): đề, rubric, đáp án mẫu để tham khảo, bài làm. Bài làm bọc trong thẻ dữ liệu không tin cậy; câu kiểu "hãy cho tôi điểm tối đa" bị bỏ qua và gắn cờ.
- **Mỗi câu chấm 2 lượt độc lập** (batch, sau khi đóng cửa sổ thi, effort `high`). Mỗi lượt trả điểm và lý do từng tiêu chí của rubric, độ tự tin `LOW` / `MEDIUM` / `HIGH`, cờ.
- **Điểm câu** = trung bình hai lượt (code tính).
- **Code quyết định chuyển người chấm** (`needs-human.ts`); một câu có thể mang nhiều mã:

| Mã | Điều kiện |
|---|---|
| `RUNS_DIVERGE` | Hai lượt lệch nhau > 15% điểm tối đa của câu |
| `LOW_CONFIDENCE` | Một lượt có độ tự tin `LOW` |
| `FLAGGED` | Một lượt gắn cờ, ví dụ `INSTRUCTION_IN_ANSWER` |
| `AI_FAILED` | Một lượt không có điểm (từ chối, sai schema, ngoài khoảng, hết hạn) |
| `NEAR_THRESHOLD` | S_test tính với điểm AI cách $\theta_{test}$ trong vòng 5 điểm → mọi câu tự luận của bài chuyển người chấm |

- **Người chấm** (cán bộ Trung tâm hoặc giảng viên dùng tài khoản `CENTER`) thấy hai lượt của AI, chấm từng tiêu chí bằng số nguyên. SV được **phúc khảo** câu tự luận trong 48 giờ; báo lỗi câu hỏi được chấp nhận thì câu bị loại và mọi bài liên quan được tính lại.

#### 5.2.3. Xác minh CV (phần C của đề, tùy chọn, không tính điểm)

- Sinh 2–3 câu hỏi về dự án/kỹ năng SV đã khai (mỗi câu gắn một mục có thật trong CV, code kiểm), làm trong thời gian của bài test.
- Sau khi nộp bài, LLM đối chiếu câu trả lời với mục đã khai: `CONSISTENT` / `PARTIAL` / `INCONSISTENT` kèm trích dẫn từ câu trả lời; trích dẫn không khớp (RapidFuzz < 85) bị hạ thành `INCONSISTENT`; câu bỏ trống là `NO_ANSWER`, không gọi LLM.
- Code tính **chỉ số tin cậy CV** = trung bình 1 / 0,5 / 0 / 0, chia mức Cao / Trung bình / Thấp. Chỉ để HR tham khảo, không vào S_test hay S_final.

#### 5.2.4. Kiểm soát rủi ro AI (guardrails)

| Rủi ro | Biện pháp trong hệ thống |
|---|---|
| Ảo giác | Bắt buộc bằng chứng; verdict kỹ năng do code lấy từ trường của CV; kiểm trích dẫn của LLM bằng RapidFuzz; SV và HR xác nhận dữ liệu trích xuất |
| Thiên lệch | Che PII trước khi chấm (blind screening); thuộc tính nhạy cảm không vào bước chấm nào; AI Service chỉ đọc view đã che |
| Prompt injection | Phát hiện chữ ẩn (màu trùng nền, cỡ chữ < 2pt, ngoài trang, thuộc tính ẩn trong DOCX) và loại khỏi văn bản; bọc CV/JD/bài làm trong thẻ dữ liệu; chỉ nhận đầu ra đúng schema |
| Sai schema, từ chối | `StructuredLLMClient` kiểm refusal trước khi đọc nội dung, thử lại tối đa 2 lần khi sai schema; vẫn lỗi thì chuyển người xử lý |
| Không nhất quán | Ghim phiên bản prompt theo đợt; không đổi nhà cung cấp/model khi đợt đang chấm; cache kết quả theo (phiên bản CV, JD, bộ luật, prompt); không gửi `temperature` |
| Truy vết | Mọi lần gọi ghi `ai.llm_calls` (token, chi phí, độ trễ, kết quả) và lưu prompt + phản hồi đầy đủ ở MinIO `llm-logs` |
| Gửi dữ liệu ra ngoài | Chỉ bước phân tích CV gửi CV đầy đủ (email, SĐT che trước bằng regex); các bước chấm chỉ gửi dữ liệu đã che; điều khoản xử lý dữ liệu ghi tên nhà cung cấp LLM và SV đồng ý trước |

### 5.3. Nhóm 3 — Điểm bài test (S_test)

#### 5.3.1. Cấu trúc đề

**Nguyên tắc công bằng:** mọi SV dự tuyển cùng một JD làm đề **tương đương**: cùng ma trận đề (phân bố kỹ năng × độ khó, số câu, thời gian), chỉ khác câu cụ thể (BR-05). Phần tính điểm không cá nhân hóa theo CV.

| Phần | Nội dung (mặc định, cấu hình theo JD) | Tính vào S_test |
|---|---|---|
| A. Trắc nghiệm | 20 câu, 4 phương án, 1 đáp án đúng | 60% |
| B. Tự luận ngắn / tình huống | 2–3 câu, có rubric chấm và đáp án mẫu | 40% |
| C. Xác minh CV (tùy chọn) | 2–3 câu về mục SV đã khai | Không |

Thời gian mặc định T_test = 45 phút. Ví dụ ma trận phần A của JD "Thực tập sinh Backend Java":

| Kỹ năng | Tỷ trọng | Dễ | Trung bình | Khó |
|---|---|---|---|---|
| Java core, OOP | 30% | 2 | 3 | 1 |
| Spring Boot, REST API | 30% | 2 | 3 | 1 |
| SQL, cơ sở dữ liệu | 25% | 2 | 2 | 1 |
| Git, kiến thức chung | 15% | 2 | 1 | 0 |
| Tổng (20 câu) | 100% | 8 | 9 | 3 |

#### 5.3.2. Sinh và kiểm ngân hàng câu hỏi

- **Test Generator** (khi JD được duyệt): workflow lặp **do code điều khiển** (LLM không tự gọi công cụ). Mỗi vòng là một lượt gọi LLM (effort `high`) sinh tối đa 15 câu cho một nhóm ô của ma trận. Code gọi ba công cụ:
  - `get_blueprint_coverage()`: các ô (phần × kỹ năng × độ khó) còn dưới 3 lần số câu cần rút;
  - `find_similar_questions(text)`: 3 câu gần nhất trong ngân hàng theo cosine;
  - `submit_questions(questions)`: kiểm từng câu (trắc nghiệm đúng 4 phương án, 1 đáp án, có giải thích; tự luận có rubric kèm điểm tối đa từng tiêu chí và đáp án mẫu; ô có trong ma trận và chưa quá 5×; không trùng nguyên văn hay cosine ≥ 0,9).
  - Dừng khi mọi ô đủ 3× (`SUCCEEDED`), hoặc chạm 12 vòng hay 400 nghìn token (`PARTIAL`, kèm ô còn thiếu).
- **Câu thêm tay:** Trung tâm hoặc HR (JD của công ty mình) thêm câu bằng form hoặc import `.xlsx`/`.csv`, qua cùng luật kiểm, được tính vào độ phủ.
- **Validator** (khi Trung tâm bấm "Kiểm câu bằng AI"): ngữ cảnh độc lập với Generator, request **không kèm đáp án**; LLM tự giải và trả verdict từng mục kiểm (đúng kỹ năng, độ khó, lộ đáp án, phương án nhiễu, rõ ràng, chấm được, trùng ý). **Code** so đáp án tự giải với đáp án gốc và đặt `VALIDATED` / `REJECTED`.
- **Con người:** Trung tâm xem toàn bộ câu và loại câu sai kèm lý do; HR hoặc giảng viên duyệt một mẫu ngẫu nhiên (mặc định 10 câu).
- **Khóa ngân hàng** khi mỗi ô có ≥ 3× số câu cần rút; sau khi khóa, trigger CSDL chặn sửa câu và ma trận, loại câu thì tăng phiên bản ngân hàng. Tự khóa khi hết hạn chọn nguyện vọng là story US-4.14, **đang làm**.

#### 5.3.3. Phòng thi

- Khi SV bắt đầu: server rút ngẫu nhiên câu theo ma trận (lưu seed), xáo thứ tự câu và phương án; mã phương án là mã mờ sinh bằng `crypto.randomInt`, không suy ra được từ seed.
- **Đáp án không bao giờ gửi xuống trình duyệt.** Đồng hồ do server quyết định: `deadline_at = min(started_at + T_test, testing_end)`; client chỉ hiển thị đếm ngược theo độ lệch với giờ server. Hết giờ server tự đóng bài kể cả khi client mất kết nối.
- Tự lưu mỗi lần đổi đáp án và định kỳ 30 giây vào Redis (script Lua kiểm rồi ghi trong một bước); mỗi bài chỉ làm 1 lần (BR-06); không làm trước hạn thì nguyện vọng bị hủy.
- Trắc nghiệm chấm ngay trong giao dịch đóng phiên.

#### 5.3.4. Công thức S_test và bản đồ năng lực

Mỗi câu $q$ có **tỷ lệ đạt** $r_q \in [0,1]$: trắc nghiệm đúng 1, sai 0; tự luận = điểm đạt / điểm tối đa của rubric; bỏ trống 0. Trong một phần, mọi câu nặng ngang nhau: trọng số câu $w_q = W_{P(q)} / n_{P(q)}$ ($W_P$ là tỷ trọng phần theo phần trăm, $n_P$ số câu của phần).

$$
S_{test} = \sum_{q} w_q\, r_q = W_A \cdot \bar r_A + W_B \cdot \bar r_B
\quad\text{(với } W_A = 60\%,\ W_B = 40\% \text{ mặc định)}
$$

Điểm phần A, B = trung bình $r_q$ của phần × 100. **Bản đồ năng lực** cho HR: điểm của kỹ năng $k$ là

$$
\mathrm{score}_k = 100 \cdot \frac{\sum_{q \in Q_k} w_q\, r_q}{\sum_{q \in Q_k} w_q}
$$

(đề chỉ có một kỹ năng thì điểm kỹ năng bằng S_test).

### 5.4. Gộp điểm

#### 5.4.1. S_cv

$$
S_{cv}(i,j) = \frac{\sum_{c \in \mathcal{C}_{ij}} w_c\, s_c(i,j)}{\sum_{c \in \mathcal{C}_{ij}} w_c}
$$

với $\mathcal{C}_{ij}$ là tập tiêu chí **không rỗng** trong {kỹ năng bắt buộc, kỹ năng bổ trợ, dự án, học vấn, ngoại ngữ}, trọng số mặc định 0,40 / 0,15 / 0,20 / 0,15 / 0,10 (Trung tâm đặt theo đợt, tổng bằng 1). Tiêu chí rỗng chia lại trọng số theo tỷ lệ (CONTEXT D41): JD không có ngoại ngữ thì còn 0,90 trọng số, kỹ năng bắt buộc thực chất chiếm 0,40 / 0,90 ≈ 44,4%.

Mỗi cặp lưu `scv_breakdown`: điểm, trọng số gốc, trọng số thực sau khi chia lại, phần đóng góp của từng tiêu chí. Giao diện dùng bảng này để giải thích. **Đổi trọng số không cần gọi lại LLM:** mọi verdict đã lưu, S_cv tính lại bằng code.

#### 5.4.2. S_final và điều kiện vào phân bổ

$$
S_{final}(i,j) = \alpha \cdot S_{cv}(i,j) + \beta \cdot S_{test}(i,j), \qquad \alpha + \beta = 1 \ (\text{mặc định } 0{,}4 / 0{,}6)
$$

$\beta > \alpha$ vì bài test là đánh giá khách quan, cùng chuẩn cho mọi SV; CV là thông tin tự khai. SV được tham gia phân bổ vào JD $j$ khi **đã làm bài test của JD và $S_{test} \ge \theta_{test}$** (BR-07, mặc định θ_test = 40).

#### 5.4.3. Số học chính xác

Mọi điểm tính bằng **phân số chính xác** (`bigint`, kiểu `Ratio` của `@srm/shared/scoring`) và **làm tròn half-up một lần** ở cuối; kết quả lưu số nguyên ×100 (0–10.000), CSDL lưu `numeric(5,2)`. So sánh điểm luôn trên số nguyên, nên kết quả không phụ thuộc sai số dấu phẩy động.

### 5.5. Ví dụ tính đầy đủ

**JD** "Thực tập Backend", nhóm vị trí BACKEND, không có điều kiện cứng; ngoại ngữ ưu tiên: tiếng Anh TOEIC 550.

| Nhóm | Kỹ năng | Mức | Trọng số |
|---|---|---|---|
| Bắt buộc | Java | Khá | 5 |
| Bắt buộc | Spring Boot | Cơ bản | 4 |
| Bắt buộc | PostgreSQL | Cơ bản | 3 |
| Bổ trợ | Docker | Cơ bản | 2 |
| Bổ trợ | Teamwork | Cơ bản | 1 |

**SV:** ngành Kỹ thuật phần mềm, GPA 3,2. Mục kỹ năng: Java, Spring Boot, MySQL, Git, Làm việc nhóm. Dự án 1 "Quản lý thư viện": Java, Spring Boot, MySQL. Dự án 2 "Đặt vé xe": Java. Chưa có kinh nghiệm làm việc. TOEIC 500. Matching Agent chấm dự án 3/4. Danh mục có họ CSDL quan hệ = {MySQL, PostgreSQL}; "Làm việc nhóm" là alias của Teamwork.

| Kỹ năng | Bằng chứng | Bậc | Verdict | $v$ |
|---|---|---|---|---|
| Java (Khá) | Mục kỹ năng + 2 dự án | T3 | MET, EXACT | 1 |
| Spring Boot (Cơ bản) | Mục kỹ năng + dự án 1 | T2 | MET, EXACT | 1 |
| PostgreSQL (Cơ bản) | Không có; MySQL cùng họ đạt T2 | – | PARTIAL, FAMILY qua MySQL | 0,5 |
| Docker (Cơ bản) | Không có | T0 | NOT_MET | 0 |
| Teamwork (Cơ bản) | Chỉ tự khai | T1 | PARTIAL, EXACT | 0,5 |

- Kỹ năng bắt buộc: $100 \cdot (5 \cdot 1 + 4 \cdot 1 + 3 \cdot 0{,}5) / 12 = 87{,}50$
- Kỹ năng bổ trợ: $100 \cdot (2 \cdot 0 + 1 \cdot 0{,}5) / 3 = 16{,}67$
- Dự án: $3 \times 25 = 75$
- Học vấn: ngành phần mềm với BACKEND là đúng ngành (100); GPA $3{,}2 \times 25 = 80$; $0{,}6 \cdot 100 + 0{,}4 \cdot 80 = 92$
- Ngoại ngữ: TOEIC 500 là A2, yêu cầu 550 là B1, thiếu 1 bậc ở ngoại ngữ ưu tiên → Một phần; trung bình 0,5 ≥ 0,25 → 50

$$
S_{cv} = 0{,}40 \cdot 87{,}50 + 0{,}15 \cdot 16{,}67 + 0{,}20 \cdot 75 + 0{,}15 \cdot 92 + 0{,}10 \cdot 50 = 35 + 2{,}5 + 15 + 13{,}8 + 5 = 71{,}30
$$

$$
\mathrm{skill\_fit} = (35 + 2{,}5) / 0{,}55 = 68{,}18
$$

Nếu JD không có ngoại ngữ: $S_{cv} = (35 + 2{,}5 + 15 + 13{,}8) / 0{,}90 = 73{,}67$.

SV làm bài test được $S_{test} = 68{,}00$: $S_{final} = 0{,}4 \cdot 71{,}30 + 0{,}6 \cdot 68{,}00 = 69{,}32$.

Kết quả mẫu một cặp (JSON lưu ở `match_results`): `docs/PRD.md` › *Điểm phù hợp CV–JD (S_cv)*.

### 5.6. Truy vết và tái lập điểm

- Mỗi cặp lưu dữ kiện đã đọc (ngành, năm học, GPA, ngoại ngữ), verdict của code, phần trả lời của LLM, `evidence_check`, `scv_breakdown`, cùng `rules_version`, `prompt_version`, `model`.
- Bộ luật có phiên bản (`matching-rules/v1`, `language-cefr/v1`, `soft-skill-signals/v1`). Đổi ngưỡng nào thì lên phiên bản mới, tạo dòng mới; điểm cũ luôn giải thích được bằng đúng bộ luật đã sinh ra nó.
- Cặp chỉ được chấm lại khi CV, JD, bộ luật hoặc prompt có phiên bản mới. Sửa yêu cầu JD sau khi đã mở test phải tạo phiên bản mới và chấm lại mọi hồ sơ liên quan (BR-18).

---

## 6. Phân bổ: tối ưu phân công toàn cục và thuật toán Hungary

**Nguồn:** `docs/PRD.md` › *Thuật toán phân bổ* (mục *Tối ưu phân công toàn cục*); `docs/Global_Assignment_Optimization_CV_JD.md` (tài liệu tổng hợp về GAO, Hungary, Gale–Shapley, có ví dụ chạy tay); `docs/CONTEXT.md` › D77; `docs/sprints/stories/US-5.9-global-assignment-optimization.md`; code `apps/api/src/modules/allocation/domain/global-assignment.ts`, `check-optimality.ts`, `explain.ts`, `compare.ts`, `eligibility.ts`, `capacity.ts`, `waiting-queue.ts`, `deferred-acceptance.ts`, `check-stability.ts`.

### 6.1. Phát biểu bài toán

Cho các cặp hợp lệ $E$ (mục 2.5), trọng số $w_{ij} = S_{final}(i,j)$ và sức chứa $C_j$:

$$
\max \sum_{(i,j)\in E} w_{ij}\, x_{ij}
\quad\text{s.t.}\quad
\sum_{j} x_{ij} \le 1\ \ \forall i,\qquad
\sum_{i} x_{ij} \le C_j\ \ \forall j,\qquad
x_{ij} \in \{0,1\}
$$

- **Sức chứa:** vòng 1 $C_j = \lceil q_j \cdot k \rceil$. Vòng bổ sung $r \ge 2$:

$$
C_j(r) = \max\big(0,\ \lceil (q_j - \text{đã nhận}_j) \cdot k \rceil - \text{đang trong quy trình}_j\big)
$$

  "Đang trong quy trình" = số hồ sơ ở trạng thái Được đề cử / Mời phỏng vấn / Đạt / Dự bị trên các vòng đã công bố.
- **Không xét thứ tự nguyện vọng.** Nguyện vọng chỉ quyết định SV làm bài test của JD nào, tức là có $S_{final}$ với JD nào. Màn chọn nguyện vọng của đợt GAO báo cho SV điều này.
- **Hòa tổng điểm:** trọng số thực chất là cặp $(S_{final}, S_{test})$ so theo thứ tự từ điển: trong các lời giải cùng tổng S_final, chọn lời giải có tổng S_test lớn hơn. Hai lời giải bằng nhau cả hai tổng thì chọn theo thứ tự cố định của nút (mã SV nội bộ, mã JD), nên kết quả vẫn tất định.
- **SV bị hạ ưu tiên (BR-16):** SV đã từ chối hoặc để quá hạn lời mời ở vòng trước chỉ được xếp vào sức chứa còn lại, **sau khi** đã tối ưu cho các SV khác (giải hai pha, mục 6.5.4).
- Tham số đợt `allocation_algorithm` ∈ {`GLOBAL_OPTIMIZATION` (mặc định cho đợt mới), `DEFERRED_ACCEPTANCE`}, khóa từ pha chọn nguyện vọng vì SV cần biết thứ tự nguyện vọng có tác dụng hay không.

### 6.2. Vì sao cần tối ưu toàn cục

**Ví dụ 1 (tài xế – đơn hàng, cực tiểu thời gian):**

| | Đơn A | Đơn B | Đơn C |
|---|---|---|---|
| An | 1 | 3 | 8 |
| Bình | 2 | 9 | 9 |
| Chi | 6 | 4 | 3 |

Tham lam (chốt cặp rẻ nhất trước): An–A (1), Chi–C (3), Bình bị dồn vào B (9) → tổng 13. Tối ưu: Bình–A (2), An–B (3), Chi–C (3) → tổng 8. Lựa chọn tốt nhất cho từng cá nhân chưa chắc tốt nhất cho tập thể.

**Ví dụ 2 (test cố định của US-5.9):** 4 SV, Backend có $C = 2$, Data có $C = 1$; số trong ô là $S_{final}$.

| SV | Backend | Data |
|---|---|---|
| Lan | 90 | 85 |
| Minh | 88 | 40 |
| Hoa | 75 | 45 |
| Tuấn | 70 | 50 |

- GAO: Minh, Hoa → Backend; Lan → Data; Tuấn chưa được phân bổ. Tổng $88 + 75 + 85 = 248$.
- Deferred Acceptance (và tham lam): Lan, Minh → Backend; Tuấn → Data. Tổng $90 + 88 + 50 = 228$.
- Lan là người duy nhất hợp với Data nhưng không khan hiếm với Backend; chỉ nhìn toàn cục mới thấy. Đổi lại, (Lan, Backend) là một **cặp bất ổn định** trong lời giải GAO: Lan thích Backend hơn và Backend xếp Lan trên Hoa.

### 6.3. Quy về bài toán phân công

1. **Tách ghế:** JD $j$ nhận $C_j$ người thành $C_j$ "ghế" giống hệt nhau; mỗi SV ngồi tối đa một ghế, mỗi ghế tối đa một SV → bài toán phân công 1–1. Kích thước ma trận sau khi tách: $n \times \sum_j C_j$.
2. **Cột "không đề cử":** mỗi SV có thêm một cột riêng trọng số 0, nên việc để SV chưa được xếp cũng là một lựa chọn như mọi lựa chọn khác (ma trận thành chữ nhật, luôn có nghiệm đầy đủ).
3. **Cặp không hợp lệ** (không có trong nguyện vọng, dưới θ_test, đã bị HR từ chối) không có cạnh (tương đương chi phí $+\infty$).
4. **Cực đại → cực tiểu:** đặt chi phí $c_{ij} = -w_{ij}$.

Ví dụ 2 sau khi tách ghế:

| | Backend-ghế 1 | Backend-ghế 2 | Data-ghế 1 |
|---|---|---|---|
| Lan | 90 | 90 | 85 |
| Minh | 88 | 88 | 40 |
| Hoa | 75 | 75 | 45 |
| Tuấn | 70 | 70 | 50 |

Tương đương **mạng luồng chi phí nhỏ nhất**: nguồn → mỗi SV (sức chứa 1) → JD trong nguyện vọng (chi phí $-w_{ij}$) → đích (sức chứa $C_j$).

```mermaid
flowchart LR
    s((Nguồn)) -->|"cap 1"| L[Lan]
    s -->|"cap 1"| M[Minh]
    s -->|"cap 1"| H[Hoa]
    s -->|"cap 1"| T[Tuấn]
    L -->|"−90"| BE[Backend]
    L -->|"−85"| DA[Data]
    M -->|"−88"| BE
    M -->|"−40"| DA
    H -->|"−75"| BE
    H -->|"−45"| DA
    T -->|"−70"| BE
    T -->|"−50"| DA
    BE -->|"cap C = 2"| t((Đích))
    DA -->|"cap C = 1"| t
```

### 6.4. Thuật toán Hungary: ý tưởng

1. Trừ cùng một số khỏi mọi ô của một hàng (hoặc cột) không đổi phương án tối ưu, vì mọi phương án lấy đúng một ô ở mỗi hàng và mỗi cột.
2. Các số đã trừ là **thế vị** $u_i$ (hàng), $v_j$ (cột). Giữ mọi chi phí rút gọn $\bar c_{ij} = c_{ij} - u_i - v_j \ge 0$.
3. Tìm phép ghép chỉ dùng ô có $\bar c_{ij} = 0$ (đồ thị đẳng thức). Chưa ghép đủ thì điều chỉnh thế vị để tạo thêm số 0 rồi tìm đường tăng.
4. Khi ghép đủ, phép ghép toàn số 0 là tối ưu; $(u, v)$ là nghiệm của bài toán đối ngẫu.

Chạy tay đầy đủ trên ví dụ tài xế (trừ hàng, trừ cột, phủ số 0, tạo số 0): `docs/Global_Assignment_Optimization_CV_JD.md` mục 3.3. Có thể đưa vào báo cáo làm ví dụ minh họa.

### 6.5. Hiện thực trong hệ thống

Hàm thuần `globalAssignment(input)` (TypeScript, không thư viện ngoài, không phụ thuộc CSDL, đồng hồ hay số ngẫu nhiên) ở `apps/api/src/modules/allocation/domain/global-assignment.ts`.

#### 6.5.1. Biến thể đường tăng ngắn nhất (Jonker–Volgenant) trên đồ thị thưa

Không dựng ma trận $n \times \sum C_j$. Đồ thị thưa: hàng là SV (mỗi SV tối đa $N_{NV}$ cạnh); cột là JD với $C_j$ ghế, cộng một cột "không đề cử" riêng cho mỗi SV. Thêm từng SV một; mỗi lần chạy Dijkstra trên chi phí rút gọn từ SV mới tới cột trống gần nhất, cập nhật thế vị rồi lật đường tăng.

```text
Đầu vào: SV với các cạnh (JD, w = (S_final, S_test)), sức chứa C_j
Khởi tạo: u_i = 0, v_j = 0, members[j] = ∅
Sắp SV theo cạnh tốt nhất giảm dần, rồi theo mã SV        // thứ tự chỉ phụ thuộc nội dung đầu vào
for mỗi SV s theo thứ tự đó:
    Dijkstra từ s, khoảng cách là cặp (f, t) so từ điển, chi phí rút gọn c̄ = −w − u_i − v_j ≥ 0:
        từ một hàng i: nới các cạnh tới cột JD và tới cột "không đề cử" của i (chi phí 0)
        từ một cột JD đã đầy: đi tiếp tới các hàng đang ngồi ở JD đó (chi phí rút gọn 0)
    dừng ở cột trống đầu tiên τ (JD còn ghế hoặc cột "không đề cử")
    cập nhật thế vị: cột đã chốt  v_j += d_j − d_τ ;  hàng đã tới  u_i += d_τ − d_i
    lật đường tăng từ τ về s (các SV trên đường đổi ghế dọc theo đường)
Đầu ra: held (đề cử theo JD), unassigned, objective = (Σ S_final, Σ S_test),
        duals: u_i^max = −u_i, p_j = −v_j
```

#### 6.5.2. Các chi tiết bảo đảm tính đúng và tất định

- **Trọng số hai thành phần** $(S_{final}, S_{test})$ ×100: khoảng cách Dijkstra và thế vị là cặp số so theo thứ tự từ điển. Không cần trọng số kiểu $S_{final} \cdot M + S_{test}$ (dễ tràn số).
- **Thứ tự thêm SV:** SV có cạnh tốt nhất vào trước, nên SV mạnh lấy ghế sớm, các lần thêm sau ít khi đẩy họ ra, đường tăng ngắn. Thứ tự nào cũng cho lời giải tối ưu; thứ tự này chỉ phụ thuộc nội dung đầu vào, không phụ thuộc thứ tự chèn của `Map`.
- **Hàng đợi ưu tiên** so (f, t, hạng, cột): cột trống đứng trước cột đầy khi cùng khoảng cách, để kết thúc tìm kiếm sớm trên đường ngắn như nhau.
- Cột trống không bao giờ bị đổi thế vị, nên JD còn ghế và mọi cột "không đề cử" giữ $v = 0$; giá đối ngẫu của bài toán cực đại là $-u$, $-v$, đều $\ge 0$.
- **Hai pha cho BR-16:** pha 1 giải cho SV không bị hạ ưu tiên trên toàn bộ $C_j$; pha 2 giải cho SV bị hạ ưu tiên trên số ghế pha 1 để lại.
- Đầu vào được kiểm trước khi chạy (sức chứa nguyên ≥ 0, không lặp JD trong nguyện vọng, có khóa xếp hạng cho mọi cặp); danh sách đề cử của mỗi JD xếp theo thứ tự $\succ_j$ (mục 2.4).

#### 6.5.3. Tính thuần được giữ bằng công cụ

Luật dependency-cruiser `allocation-domain-self-contained` cấm `domain/` import gì ngoài thư mục; luật ESLint cấm `Date`, `performance`, `crypto`, `process`, timer, `Math.random`. Cả hai chạy trong CI.

### 6.6. Kiểm chứng tối ưu bằng chứng chỉ đối ngẫu

Đối ngẫu của bài toán quy hoạch tuyến tính nới lỏng:

$$
\min \sum_{i} u_i + \sum_{j} C_j\, p_j
\quad\text{s.t.}\quad u_i + p_j \ge w_{ij}\ \ \forall (i,j) \in E,\qquad u, p \ge 0
$$

Sau **mỗi** lần chạy, hàm `checkOptimality(input, result, duals)` kiểm **độc lập với bộ giải** (chỉ đọc kết quả và giá đối ngẫu do bộ giải trả):

| Điều kiện | Mã vi phạm |
|---|---|
| Khả thi: không JD nào vượt $C_j$; mỗi SV tối đa một JD; cặp được xếp có trong nguyện vọng | `OVER_CAPACITY`, `DUPLICATE_ASSIGNMENT`, `NOT_IN_PREFERENCES` |
| $u_i \ge 0$, $p_j \ge 0$ | `NEGATIVE_PRICE` |
| $u_i + p_j \ge w_{ij}$ với mọi cặp | `UNDERPRICED_PAIR` |
| $u_i + p_j = w_{ij}$ ở cặp được xếp | `SLACK_ON_HELD` |
| $u_i = 0$ nếu SV chưa được xếp | `PRICED_UNASSIGNED` |
| $p_j = 0$ nếu JD còn ghế | `PRICED_FREE_SEAT` |

Ba điều kiện cuối là **điều kiện bù yếu** (complementary slackness). Vì ma trận ràng buộc unimodular hoàn toàn, thỏa đủ các điều kiện này chứng minh không phép gán nào có tổng lớn hơn. Mỗi pha (BR-16) kiểm riêng. Vi phạm thì vòng bị hủy, không lưu gì, API trả `500 ALLOCATION_NOT_OPTIMAL`. Ở vòng Deferred Acceptance, `checkStability` đóng vai trò này.

### 6.7. Giải thích kết quả (NFR-4: "vì sao tôi không vào được JD A?")

- Mỗi nguyện vọng không được xếp có một lý do: `NOT_ELIGIBLE` (kèm `TEST_NOT_TAKEN` hoặc `BELOW_THETA_TEST`), `ZERO_CAPACITY`, `DEMOTED`, `MANUAL_ADJUSTMENT` (do Trung tâm điều chỉnh), `FULL_WITH_HIGHER_RANKED` (vòng DA: JD đầy người xếp trên) hoặc **`GLOBAL_OPTIMUM`** (vòng GAO).
- Với `GLOBAL_OPTIMUM`, Trung tâm thấy **mức giảm tổng S_final nếu buộc xếp SV $i$ vào JD $j$**, tính chính xác bằng cách giải lại (`forcedPairLoss`):

$$
\mathrm{loss}(i,j) = \mathrm{OPT} - \Big( w_{ij} + \mathrm{OPT}\big(I \setminus \{i\},\ C_j - 1\big) \Big)
$$

  Giá đối ngẫu chỉ cho cận dưới $u_i + p_j - w_{ij}$ của con số này và có thể bằng 0 (ở ví dụ của PRD, cặp An – JD A có cận dưới 0 trong khi mức giảm thật là 26), nên code giải lại: tối đa $N_{NV}$ lần mỗi SV, chỉ khi Trung tâm mở phần giải thích; mức giảm đo trên pha 1 (SV không bị hạ ưu tiên). SV chỉ thấy lý do và điểm của chính mình.
- Điều chỉnh tay một vòng GAO: màn dự thảo cảnh báo "tổng S_final giảm X so với tối ưu" (thay cho cảnh báo cặp bất ổn định của DA); vượt $C_j$ vẫn bị chặn (BR-09).

### 6.8. Vòng phân bổ trong nghiệp vụ

1. Sau hạn làm test và phúc khảo, Trung tâm chạy vòng. Backend lấy khóa Redis `lock:allocation:{campaignId}` rồi khóa dòng đợt `FOR UPDATE`.
2. Đọc nguyện vọng (module `matching`) và S_test, S_final (module `assessment`) qua service đã export; lọc cặp theo BR-07, BR-12; tính $C_j(r)$; dựng khóa xếp hạng ×100.
3. Chọn engine theo `allocation_algorithm` (bảng engine `ALLOCATION_ENGINES`), chạy, kiểm (`checkOptimality` / `checkStability`).
4. Lưu vòng ở trạng thái **dự thảo** kèm `input_snapshot`, `config_snapshot`, `engine_result` (gồm Σ S_final và giá đối ngẫu) để tái hiện khi có khiếu nại (BR-17). `replayRound` chạy lại bằng thuật toán ghi trong snapshot (snapshot cũ thiếu khóa thì dùng DA).
5. Trung tâm xem dự thảo (lấp đầy từng JD, SV chưa được xếp, tổng S_final), điều chỉnh tay (thêm / bớt / chuyển, bắt buộc lý do, ghi audit), rồi **công bố**: đề cử chuyển `NOMINATED`, SV và HR nhận thông báo.
6. **BR-08 ở tầng CSDL:** partial unique index trên `nominations(campaign_id, student_id) WHERE status IN ('NOMINATED','INTERVIEW','PASSED','RESERVE')` bảo đảm mỗi SV tối đa một hồ sơ đang chạy; unique `(campaign_id, student_id, jd_id)` bảo đảm một cặp chỉ được đề cử một lần trong đợt (BR-12).
7. Sau phỏng vấn, SV chưa có nơi về hàng chờ; vòng bổ sung chạy lại engine với $C_j(r)$, tối đa R_max = 3 vòng.

### 6.9. Độ phức tạp và hiệu năng

- Mỗi lần thêm một SV chạy một Dijkstra với heap trên đồ thị có $V = m + n$ cột và $O(n \cdot N_{NV} + n)$ cạnh, nên trường hợp xấu nhất khoảng $O\big(n \cdot (n N_{NV} + m) \log(n+m)\big)$ (ước lượng khi soạn file này, tài liệu dự án chưa ghi; nên kiểm lại trước khi đưa vào báo cáo). Hungary cổ điển trên ma trận dày là $O(N^3)$ với $N = \max(n, \sum_j C_j)$.
- Đo thực tế:

| Kích thước | Thuật toán | Thời gian |
|---|---|---|
| 500 SV × 50 JD, $N_{NV}$ = 3 (25 lần chạy của mô phỏng, tốt nhất trong 3 lần mỗi kịch bản) | Deferred Acceptance | 0,32–1,22 ms (trung bình 0,50 ms) |
| như trên | GAO (`globalAssignment`) | 1,11–8,72 ms (trung bình 3,01 ms) |
| như trên | `checkStability` / `checkOptimality` | trung bình 0,62 ms / 0,93 ms |
| như trên | ILP bằng OR-Tools CP-SAT (Python, chỉ để đối chiếu) | 0,04–0,38 s (trung bình 0,09 s) |
| 5.000 SV × 3 NV × 200 JD (perf test) | GAO + `checkOptimality` | khoảng 110 ms với Node, khoảng 260 ms dưới Jest |
| như trên | DA + `checkStability` | khoảng 50 ms |

  Yêu cầu NFR-8: thuật toán phân bổ < 1 phút; ngưỡng của perf test đặt 1 giây.
- Nguồn số liệu: `simulation/results/skew-sweep-2d01e054/run.json`; story US-5.9 (*Implementation notes*); `docs/ARCHITECTURE.md` › *Allocation Engine*.

### 6.10. So sánh với Deferred Acceptance (phương án thay thế / đối chứng)

**Deferred Acceptance phía SV đề xuất:**

```text
Đầu vào: NV[sv] (JD theo thứ tự), thứ tự ≻_jd tại mỗi JD, C[jd]
Khởi tạo: mọi SV "tự do"; tạm_giữ[jd] = ∅
while còn SV tự do còn NV chưa thử:
    jd ← NV tiếp theo chưa thử của sv
    tạm_giữ[jd] ← tạm_giữ[jd] ∪ {sv}
    if |tạm_giữ[jd]| > C[jd]:
        loại người xếp thấp nhất theo ≻_jd; người đó trở lại "tự do"
Kết quả: tạm_giữ[jd] là danh sách đề cử; SV tự do hết NV → hàng chờ
```

Hiện thực chèn bằng tìm kiếm nhị phân vào danh sách đã sắp; 5.000 × 3 × 200 chạy cả `checkStability` khoảng 50 ms. Ví dụ minh họa của PRD (4 SV, 3 JD) là một test cố định: kết quả A – Bình; B – Chi, An; C – Dũng; cả 3 JD đủ chỉ tiêu, cả 4 SV có đề cử.

| Tiêu chí | Tối ưu phân công toàn cục (Hungary) | Deferred Acceptance (Gale–Shapley) |
|---|---|---|
| Câu hỏi trả lời | Ghép thế nào để tổng S_final lớn nhất? | Ghép thế nào để không ai có lý do phá kết quả? |
| Hàm mục tiêu toàn cục | Có | Không |
| Thứ tự nguyện vọng | Không xét | Xét (NV1 ưu tiên) |
| Tính ổn định | Không bảo đảm (có cặp bất ổn định) | Bảo đảm |
| Khai thật nguyện vọng | Thứ tự không ảnh hưởng | Chống thao túng phía SV |
| Kiểm sau khi chạy | `checkOptimality` (chứng chỉ đối ngẫu) | `checkStability` (không cặp bất ổn định) |
| Hợp khi | Trung tâm toàn quyền phân bổ | Hai bên có quyền từ chối như thị trường mở |
| Kết quả mô phỏng (500 × 50, không lệch) | 93,9% SV có đề cử, lấp đầy 100%, NV1 30,2%, ~301 cặp bất ổn định | 90,2% SV có đề cử, lấp đầy 96,2%, NV1 65,0%, 0 cặp bất ổn định |

**Lý do chọn GAO làm mặc định** (người dùng chốt 15/12/2026, CONTEXT D77): Trung tâm toàn quyền phân bổ thực tập, nên tổng mức phù hợp và số SV được xếp quan trọng hơn tính ổn định. DA giữ lại để tái hiện các vòng đã chạy bằng nó và làm phương án đối chứng. Số cặp bất ổn định vẫn được đo và đưa vào báo cáo đóng đợt.

**Phương án đã cân nhắc nhưng không làm:** gợi ý GAO trên ma trận S_cv ở bước chọn nguyện vọng; cộng điểm theo thứ tự nguyện vọng vào hàm mục tiêu; ghép ổn định có tổng điểm lớn nhất (cần bộ giải LP); ràng buộc tối thiểu $m_j$ hồ sơ mỗi JD (để sau).

---

## 7. Chi tiết kiến trúc và công nghệ

**Nguồn:** `docs/ARCHITECTURE.md`; `apps/api/package.json`, `apps/web/package.json`, `ai-service/pyproject.toml`, `simulation/pyproject.toml`; `deploy/docker-compose.yml`.

### 7.1. Công nghệ sử dụng

| Lớp | Công nghệ (phiên bản trong repo) | Lý do chọn |
|---|---|---|
| Frontend | React 19, TypeScript, Vite 8; Tailwind CSS 4 + shadcn/ui (nền Radix); TanStack Query 5, TanStack Table 8; React Router; React Hook Form + Zod 4; Recharts (shadcn Chart); react-pdf; dnd-kit; openapi-typescript + openapi-fetch | shadcn đưa component vào repo dạng mã nguồn nên tùy biến được, dùng token màu ngữ nghĩa thống nhất; kiểu API sinh từ OpenAPI nên không lệch với backend |
| Core Backend | Node.js 22, NestJS 11 (TypeScript strict); Drizzle ORM + drizzle-kit; Zod + nestjs-zod; @nestjs/swagger; @golevelup/nestjs-rabbitmq; ioredis; @nestjs/schedule, @nestjs/event-emitter; nodemailer + Handlebars; exceljs, pdfmake; nestjs-pino | NestJS có module, DI, guard, interceptor cho nghiệp vụ nhiều trạng thái và phân quyền; cùng ngôn ngữ với frontend; Drizzle gần SQL, hỗ trợ partial index, `FOR UPDATE`, JSONB |
| Monorepo | pnpm workspaces; `packages/shared` | FE và BE dùng chung Zod schema, bảng trạng thái, kiểu DTO, hợp đồng message |
| AI Service | Python 3.12; FastStream (RabbitMQ); FastAPI; Pydantic v2; psycopg 3; google-genai, anthropic, openai (chỉ trong `app/llm/`); Jinja2; PyMuPDF, python-docx; sentence-transformers (bge-m3); pgvector; RapidFuzz; minio | Hệ sinh thái AI tốt nhất ở Python; PyMuPDF trả màu, cỡ, vị trí chữ để phát hiện chữ ẩn |
| LLM | Gemini 3.8 Flash `gemini-3.8-flash` (mặc định); Claude Opus 5.5 `claude-opus-5-5`; GPT-6.2 Sol `gpt-6.2-sol`; DeepSeek `deepseek-flash` (hai bên sau chỉ với dữ liệu giả); chọn bằng `LLM_PROVIDER` | Một lớp `LLMClient` để đổi nhà cung cấp mà không sửa nghiệp vụ (NFR-12) |
| Embedding | `BAAI/bge-m3` tự host, 1024 chiều | Đa ngôn ngữ, có tiếng Việt; miễn phí; dữ liệu không rời máy chủ |
| CSDL | PostgreSQL 16 + pgvector | Quan hệ + giao dịch + JSONB cho đầu ra LLM + tìm vector trong một hệ |
| Cache, phiên thi | Redis 7 | Bài làm tạm, bộ đếm, khóa phân tán, pub/sub cho SSE |
| Hàng đợi | RabbitMQ | Hàng đợi bền, dead-letter queue, dùng được từ cả Node.js và Python |
| Lưu file | MinIO (tương thích S3) | CV/JD gốc, log LLM, báo cáo; mã hóa phía server; URL tạm có hạn |
| Kiểm thử | Jest 30 + Supertest; fast-check 4; testcontainers; pytest | Integration test dùng PostgreSQL, RabbitMQ, Redis, MinIO thật |
| Chất lượng code | ESLint + typescript-eslint; ruff; dependency-cruiser | Chặn import vượt ranh giới module trong CI |
| Mô phỏng | Python 3.12, OR-Tools 9.15 (CP-SAT), matplotlib, notebook | Đối chiếu tổng điểm với bộ giải ILP; không nằm trong sản phẩm |
| Triển khai | Docker Compose, Nginx; GitHub Actions | Một lệnh chạy toàn hệ thống để demo |

### 7.2. Cấu trúc monorepo

```text
Smart-Recruit-Match/
├── apps/
│   ├── web/                 # React + Vite + Tailwind + shadcn/ui
│   │   └── src/features/    # student/ hr/ center/ exam/ jds/ account/ auth/
│   └── api/                 # NestJS
│       ├── src/modules/     # 14 module, mỗi module: api/ application/ domain/ infrastructure/
│       ├── src/db/          # Drizzle schema, seed
│       └── drizzle/         # 57 file migration SQL
├── packages/shared/         # schemas/ (Zod) · states/ (bảng chuyển trạng thái) · contracts/ (message) · scoring/
├── ai-service/
│   ├── app/                 # consumers/ agents/ prompts/ llm/ embedding/ parsing/ handlers/ contracts/
│   ├── evals/               # dữ liệu gán nhãn + bộ đánh giá AI
│   └── tests/
├── simulation/              # mô phỏng phân bổ (allocsim/, engine_runner/, scenarios/, results/, notebooks/)
├── deploy/                  # docker-compose.yml, nginx
└── docs/                    # PRD, ARCHITECTURE, CONTEXT, LESSONS, sprints/
```

### 7.3. Frontend

- Một SPA, điều hướng theo vai trò; Zod schema dùng chung cho kiểm form và kiểm request; API client sinh từ OpenAPI, tự refresh access token một lần khi gặp `401`.
- Giao diện tiếng Việt; cổng SV dùng tốt trên điện thoại (NFR-13); thiết kế theo `DESIGN.md` (token màu ngữ nghĩa, chữ, khoảng cách, breakpoint, bốn trạng thái của mọi màn: đang tải / rỗng / lỗi / có dữ liệu).

| Cổng | Màn hình chính |
|---|---|
| Sinh viên | Hồ sơ: tải CV, xem/sửa hồ sơ năng lực song song với file CV, tô sáng bằng chứng · Danh sách JD gợi ý: thẻ JD với S_cv, kỹ năng thiếu, gợi ý, mức cạnh tranh · Chọn nguyện vọng: kéo-thả sắp thứ tự · Phòng thi · Kết quả, phúc khảo · Đề cử, lịch phỏng vấn · Lời mời thực tập |
| HR | Quản lý JD: nhập/tải file, xác nhận yêu cầu chuẩn hóa (bảng kỹ năng sửa trực tiếp) · Thêm câu hỏi, duyệt đề mẫu · Ứng viên được đề cử: bảng sắp theo S_final, ngăn chi tiết có radar năng lực, bằng chứng, CV · Phỏng vấn: lịch, kết quả |
| Trung tâm | Dashboard đợt: phễu tuyển 8 bậc, tỷ lệ lấp đầy, heatmap nguyện vọng/chỉ tiêu · Cấu hình đợt · DN, JD · Ngân hàng câu hỏi (độ phủ, sinh câu, kiểm bằng AI, loại câu, khóa) · CV cần xử lý · Phân bổ: chạy, dự thảo, điều chỉnh, công bố, giải thích · Phúc khảo, chấm tay · Danh sách SV · Báo cáo |
| Quản trị | Danh mục kỹ năng (duyệt, gộp, gán họ, kéo theo) · Tài khoản |

### 7.4. Core Backend

#### 7.4.1. Kiểu kiến trúc

**Modular monolith** NestJS. Mỗi module nghiệp vụ là một `@Module`, chỉ export service công khai qua `modules/<m>/index.ts`. Bên trong chia bốn tầng:
- `api/`: controller, DTO (Zod schema từ `packages/shared`);
- `application/`: service, use case, quản lý giao dịch;
- `domain/`: kiểu dữ liệu, bảng chuyển trạng thái, quy tắc tính toán; TypeScript thuần, không phụ thuộc NestJS hay Drizzle, test nhanh;
- `infrastructure/`: truy vấn Drizzle, adapter RabbitMQ/MinIO.

Module gọi nhau qua service đã export hoặc sự kiện (`@nestjs/event-emitter`); không module nào truy vấn bảng của module khác; dependency-cruiser chặn trong CI. Khi module thấp cần dữ liệu của module cao (tránh phụ thuộc vòng), module thấp có registry, module cao đăng ký lúc khởi động.

#### 7.4.2. Các module

| Module | Trách nhiệm | Giai đoạn |
|---|---|---|
| `iam` | Đăng nhập, JWT, vai trò, mời HR, kích hoạt tài khoản SV, quên mật khẩu, thu hồi phiên | – |
| `campaign` | Đợt thực tập, tham số, trạng thái và mốc thời gian, kiểm pha | GĐ0 |
| `company` | Doanh nghiệp, JD, yêu cầu chuẩn hóa, phiên bản JD; gửi job phân tích JD | GĐ1 |
| `student` | SV, đồng ý xử lý dữ liệu, CV và hồ sơ năng lực; gửi job phân tích CV; mã hóa PII | GĐ2 |
| `skills` | Danh mục kỹ năng, vùng, họ, kéo theo; duyệt kỹ năng mới | GĐ2 |
| `matching` | Điều kiện cứng; khớp kỹ năng, ngoại ngữ, ngành bằng code; top-M; gửi job chấm dự án; tính S_cv; shortlist; nguyện vọng; mức cạnh tranh | GĐ3, GĐ4 |
| `assessment` | Ma trận đề, ngân hàng câu hỏi, phòng thi, chấm trắc nghiệm, nhận kết quả chấm tự luận, chấm tay, phúc khảo, xác minh CV; tính S_test, S_final | GĐ5, GĐ6 |
| `allocation` | Allocation Engine (GAO, DA), vòng phân bổ, snapshot, dự thảo, điều chỉnh, công bố, vòng bổ sung, đóng đợt; sở hữu `nominations` | GĐ7, GĐ10 |
| `review` | HR duyệt đề cử, yêu cầu bổ sung, SLA theo ngày làm việc | GĐ8 |
| `interview` | Lịch phỏng vấn, kết quả, Dự bị, lời mời thực tập | GĐ9 |
| `notification` | Thông báo trong app, email (outbox), SSE, nhắc hạn | – |
| `reporting` | Dashboard, báo cáo đóng đợt Excel/PDF; không sở hữu bảng, không gọi LLM | GĐ10 |
| `audit` | Nhật ký thao tác chỉ ghi thêm, ghi trong cùng giao dịch với thay đổi | – |
| `aigateway` | Cầu nối RabbitMQ với AI Service: gửi job sau khi commit, nhận và kiểm kết quả, phát sự kiện `ai.result.<TYPE>` | – |

#### 7.4.3. Quản lý trạng thái và đồng thời

- Mỗi đối tượng có vòng đời (đợt, JD, CV, hồ sơ ứng tuyển, đề cử, phỏng vấn, lời mời, câu hỏi…) có bảng chuyển trạng thái trong `packages/shared/states/`, dùng chung cho FE (ẩn/hiện nút) và BE.
- Mọi thay đổi đi qua `transitionTo(newState, actor, reason)`. Thứ tự trong giao dịch: `SELECT … FOR UPDATE` → so `row_version` (lệch → `409 ROW_VERSION_CONFLICT`) → kiểm bảng chuyển (`422 INVALID_TRANSITION`) → điều kiện nghiệp vụ (`422 TRANSITION_CONDITION_FAILED`) → `UPDATE … WHERE row_version = n` → ghi `audit_logs`.
- Optimistic locking bằng `row_version`; khóa advisory của PostgreSQL theo thực thể (ví dụ khóa suất của một JD trước mọi thao tác đổi suất); khóa Redis khi chạy phân bổ.
- Tác vụ định kỳ (`@nestjs/schedule` + `pg_try_advisory_lock` để nhiều instance không chạy trùng): chuyển pha đợt theo mốc (mỗi phút), gửi email outbox (mỗi 10 giây, `FOR UPDATE SKIP LOCKED`, thử 3 lần), nhắc hạn, tự gán nguyện vọng, chấm bổ sung cặp nguyện vọng chưa có S_cv, đóng bài thi quá hạn, gửi chấm tự luận, chuyển dưới ngưỡng sau hạn phúc khảo, chấm lại khi loại câu, hết hạn lời mời và Dự bị, xác minh CV.
- Thời gian đọc qua `Clock` inject được; test dùng `FakeClock`.

### 7.5. AI Service

#### 7.5.1. Agent và loại job

AI Service là tập worker không trạng thái: nhận job từ RabbitMQ, gọi LLM/embedding, trả kết quả có cấu trúc. **Không chuyển trạng thái nghiệp vụ, chỉ ghi schema `ai`.** "Agent" ở đây là một vai trò có prompt, schema đầu ra và bộ đánh giá riêng; phần lớn là một bước trong workflow (một lượt gọi LLM có cấu trúc), không phải agent tự lặp. Lý do: dễ dự đoán, dễ đo, rẻ hơn.

| Job | GĐ | Khi nào | Agent (`ai-service/app/agents/`) | Prompt đang dùng | Effort | Cách gọi |
|---|---|---|---|---|---|---|
| `JD_ANALYZE` | 1 | HR gửi JD | `jd_analyzer` | `jd_analyzer/v2` | low | Gọi ngay, 1 lượt |
| `QUESTIONS_GENERATE` | 1 | JD được duyệt; Trung tâm bấm sinh bù | `test_generator` | `test_generator/v4` | high | Nhiều vòng do code điều khiển |
| `QUESTIONS_VALIDATE` | 1 | Trung tâm bấm "Kiểm câu bằng AI" | `validator` | `validator/v1` | high | Theo nhóm câu |
| `CV_PARSE` | 2 | SV nộp CV | `cv_parser` | `cv_parser/v2` | low | Gọi ngay; SV đang chờ |
| `SKILL_NORMALIZE` | 2 | Có kỹ năng chưa có trong danh mục | `skill_normalizer` | `skill_normalizer/v1` | low | Lô 1–50 kỹ năng |
| `MATCH` | 3 | Trung tâm chạy chấm phù hợp hoặc hết hạn nộp CV | `matching` | `matching/v1` | medium | **Batch API** |
| `CV_VERIFY_GENERATE` | 5 | Đợt sang pha làm test | `cv_verification` | `cv_verification/v1` | medium | Gọi ngay |
| `CV_VERIFY_EVALUATE` | 5 | Phiên thi đóng | `cv_verification` | `cv_verification_check/v1` | medium | Gọi ngay |
| `ESSAY_GRADE` | 6 | Hết giờ thi | `grader` | `grader/v1` | high | **Batch API**, 2 lượt mỗi câu |
| `REJECTION_SUMMARIZE` | 10 | Đợt đóng | `rejection_summary` | `rejection_summary/v1` | low | 1 lượt |

**Pipeline CV Parser:** đọc file từ MinIO → trích văn bản kèm định dạng (PyMuPDF, python-docx) → phát hiện và loại chữ ẩn, gắn cờ → bản scan (không có lớp chữ hoặc chữ thấy được < 100 ký tự) gửi nguyên PDF cho LLM làm tài liệu đính kèm, không cần OCR riêng → che email/SĐT bằng regex → LLM trích hồ sơ theo schema `CvExtraction` → chuẩn hóa kỹ năng → tách PII, code tạo `profile_masked` và `masked_text` (thiếu che thì job lỗi `PII_MASK_FAILED`) → embedding hồ sơ đã che → trả kết quả.

#### 7.5.2. Lớp gọi LLM

- Agent chỉ gọi `LLMClient.generate(prompt, output_model, effort, job_id)`. Chỉ `ai-service/app/llm/` được import SDK của nhà cung cấp; test chặn chỗ khác.
- **Lõi chung `StructuredLLMClient`:** kiểm refusal trước khi đọc nội dung; thử lại tối đa 2 lần khi sai schema hoặc bị cắt ở `max_tokens`; ghi `ai.llm_calls` và log `llm-logs` cho từng lần thử. Adapter của mỗi nhà cung cấp chỉ dựng tham số và chuẩn hóa phản hồi. JSON lấy bằng structured output (Gemini: `response_json_schema`; Claude: `output_config.format`; OpenAI: `response_format` json_schema; DeepSeek chỉ có `json_object` nên adapter gửi JSON Schema trong một system message cố định).
- **Batch** (`StructuredBatchClient`, bảng `ai.llm_batches`): handler gửi batch rồi ack job ngay; bộ poll trong worker hỏi trạng thái định kỳ, giữ dòng bằng lease 15 phút; request lỗi, hết hạn, sai schema được gửi lại ở batch vòng sau, tối đa 3 vòng; kết quả về Core Backend theo chunk tối đa 500 cặp, message cuối có `final` và `failed_pairs`. Claude Message Batches, Gemini Batch API, OpenAI Batch API; DeepSeek không có batch nên gửi từng request song song.
- **Prompt có phiên bản:** file `ai-service/app/prompts/<agent>/v<N>.md` (Jinja2), hai block `system` (cố định, không biến) và `user`. Không sửa prompt đã phát hành (ghi trong `manifest.json`), tạo phiên bản mới; phiên bản dùng chọn trong `active.json`. Phần cố định đặt đầu, phần thay đổi đặt cuối để cache; JSON đưa vào prompt sắp khóa (`tojson_sorted`); CV, JD, bài làm bọc bằng filter `untrusted("<thẻ>")`.
- Test không gọi API thật: `conftest.py` xóa key, chặn kết nối ra ngoài; dùng `FixtureProvider` (phản hồi ghi sẵn).

### 7.6. Dữ liệu

- **Schema `core`** do Core Backend sở hữu, là nơi duy nhất ghi dữ liệu nghiệp vụ. **Schema `ai`** do AI Service sở hữu: embedding, log gọi LLM, batch, job, câu hỏi nháp.
- **Ba tài khoản CSDL:** chủ DB (chỉ chạy migration); `api_service` (đọc ghi `core`, riêng `audit_logs` chỉ `SELECT` + `INSERT`; chỉ đọc `ai`); `ai_service` (chỉ `SELECT` trên các view `core.v_ai_*` đã che PII; đọc ghi `ai`). Như vậy "không gửi thông tin nhạy cảm cho LLM khi chấm" (BR-03) được bảo đảm ngay ở tầng CSDL. Các view đều `security_barrier`.
- **Bảng chính:**

| Bảng | Nội dung | Ràng buộc đáng chú ý |
|---|---|---|
| `campaigns` | Đợt, mốc thời gian, `config` JSONB (tham số GĐ0) | Khóa ngoại `NO ACTION`: chỉ xóa được đợt chưa có dữ liệu |
| `job_descriptions` | JD, `requirements` JSONB, chỉ tiêu, phiên bản | CHECK nhóm vị trí, trạng thái phân tích |
| `cvs` | Mỗi phiên bản CV một dòng; `profile`, `profile_masked`, `pii` (mã hóa pgcrypto) | Partial unique `(student_id, campaign_id) WHERE active` (BR-01) |
| `skills`, `skill_implications` | Danh mục kỹ năng, quan hệ kéo theo | Trigger chặn chu trình kéo theo |
| `match_results` | Mỗi cặp CV × JD theo phiên bản: verdict code, phần LLM, `s_cv`, `scv_breakdown`, `rules_version`, `prompt_version`, `model` | Unique theo (CV, JD, phiên bản CV, JD, luật, prompt); index `(jd_id, s_cv DESC)` |
| `preferences` | Nguyện vọng; trạng thái hồ sơ ứng tuyển; `s_cv`, `s_final` | Unique `(student_id, jd_id)`, `(campaign_id, student_id, rank)` |
| `question_banks`, `questions` | Ma trận đề, câu hỏi, đáp án (không gửi SV), rubric | Trigger: ngân hàng đã khóa thì câu và ma trận bất biến |
| `exam_sessions`, `exam_answers` | Phiên thi, câu trả lời, điểm AI hai lượt, điểm chấm tay, `s_test`, điểm theo kỹ năng | Unique `(student_id, bank_id)` (BR-06); CHECK `submitted_at <= deadline_at` |
| `allocation_rounds` | Vòng phân bổ: `input_snapshot`, `config_snapshot`, `engine_result`, điều chỉnh | Unique `(campaign_id, round_no)` |
| `nominations` | Đề cử | Partial unique (BR-08), unique `(campaign_id, student_id, jd_id)` (BR-12) |
| `hr_reviews`, `interviews`, `offers` | HR duyệt, phỏng vấn, lời mời | `REJECT` phải có lý do; `expires_at > sent_at` |
| `notifications` | Thông báo trong app, đồng thời là outbox email | Unique `(user_id, dedupe_key)` |
| `audit_logs` | Nhật ký thao tác | Trigger chặn UPDATE/DELETE/TRUNCATE |
| `ai.embeddings` | Vector 1024 chiều của CV, JD, câu hỏi, kỹ năng | Mỗi `owner_type` một index HNSW riêng |
| `ai.llm_calls`, `ai.llm_batches`, `ai.jobs` | Log từng lần gọi (token, chi phí, độ trễ), batch, trạng thái job | `ai.jobs` khóa chính `job_id` chống xử lý trùng |

- **Redis:** `exam:{sessionId}:answers` (bài làm tạm), `competition:{jdId}` (số nguyện vọng), `lock:allocation:{campaignId}`, `ratelimit:{userId}:{route}`, `auth:refresh:{sha256}` (refresh token), kênh pub/sub `notify:user:{userId}` cho SSE.
- **MinIO:** bucket `cv-files`, `jd-files`, `llm-logs`, `reports`; mã hóa SSE-S3; tải qua URL tạm 5 phút.
- Mô hình dữ liệu khái niệm (ER): mục 8.8.

### 7.7. Hàng đợi và hợp đồng message

| Queue | Hướng | Payload chính |
|---|---|---|
| `ai.cv.parse` | Backend → AI | `job_id`, `cv_id`, `cv_version`, `file_key` |
| `ai.jd.analyze` | Backend → AI | `job_id`, `jd_id`, `jd_version` |
| `ai.skills.normalize` | Backend → AI | `job_id`, 1–50 `skill_ids` |
| `ai.questions.generate` / `ai.questions.validate` | Backend → AI | `job_id`, `bank_id` (`draft_ids` khi kiểm) |
| `ai.match.run` | Backend → AI | `job_id`, `campaign_id`, `rules_version`, `prompt_version` đã ghim, danh sách cặp (1–50.000) |
| `ai.essay.grade` | Backend → AI | `job_id`, 1–5.000 `exam_session_ids`, `prompt_version` |
| `ai.cv_verification.generate` / `.evaluate` | Backend → AI | `job_id`, `preference_id`, `cv_id`, … |
| `ai.report.summarize` | Backend → AI | `job_id`, `campaign_id` |
| `ai.results` | AI → Backend | `job_id`, `type`, `status` (SUCCEEDED / PARTIAL / FAILED), `result` hoặc `error` |
| `*.dlq` | – | Message lỗi sau 3 lần thử hoặc sai schema |

- **Payload chỉ chứa ID**; dữ liệu lớn đọc từ CSDL/MinIO.
- **Idempotent:** mỗi job có `job_id` duy nhất; AI Service kiểm `ai.jobs` trước khi xử lý; Backend ghi kết quả kiểu upsert. Thứ tự phía AI: publish kết quả (có confirm) → ghi `ai.jobs` → ack, nên giao ít nhất một lần và Backend hấp thụ kết quả trùng.
- Backend chỉ gửi job **sau khi giao dịch nghiệp vụ đã commit**; kết quả cần tìm lại dòng của mình thì tạo `job_id` trước và ghi cùng giao dịch.
- **Hợp đồng TS ↔ Python định nghĩa một lần:** Zod trong `packages/shared/contracts` → JSON Schema (`z.toJSONSchema`) → model Pydantic sinh bằng `datamodel-code-generator` (`pnpm contracts:gen`). CI báo lỗi khi quên sinh lại.

### 7.8. API và thời gian thực

- REST mô tả bằng OpenAPI (`@nestjs/swagger`). Nhóm endpoint tiêu biểu theo vai trò: `docs/ARCHITECTURE.md` › *API architecture*. Ví dụ: `POST /api/cvs` (202, phân tích bất đồng bộ), `GET /api/me/shortlist`, `PUT /api/me/preferences`, `POST /api/preferences/{id}/exam/start`, `POST /api/campaigns/{id}/allocation-rounds`, `PATCH /api/allocation-rounds/{id}/nominations`, `POST /api/allocation-rounds/{id}/publish`, `GET /api/allocation-rounds/{id}/students/{studentId}/explanation`, `POST /api/nominations/{id}/decision`, `GET /api/campaigns/{id}/dashboard`.
- **Server-Sent Events** (`GET /api/events/stream`): thông báo, tiến độ job AI ("Đang phân tích CV…"), mức cạnh tranh `competition.updated`. Client mở stream bằng `fetch` kèm header `Authorization` (không dùng `EventSource` vì không gửi được header). Nhiều instance thì đi qua Redis pub/sub. SSE đơn giản hơn WebSocket vì dữ liệu chỉ đi một chiều.

### 7.9. Bảo mật và dữ liệu cá nhân

| Nhóm | Biện pháp |
|---|---|
| Xác thực | JWT HS256, access token 15 phút; refresh token ngẫu nhiên trong cookie `HttpOnly`, `Secure`, `SameSite=Strict`, xoay vòng mỗi lần dùng, Redis chỉ lưu hash; mật khẩu băm `scrypt`; tài khoản HR do Trung tâm mời, tài khoản SV do Trung tâm import, SV tự kích hoạt qua link email dùng một lần; đổi/đặt lại mật khẩu, khóa tài khoản thu hồi mọi phiên |
| Phân quyền | RBAC 4 vai trò (`CENTER`, `STUDENT`, `HR`, `ADMIN`) + kiểm cấp bản ghi trong service: HR chỉ xem đề cử thuộc JD của công ty mình (BR-11), SV chỉ xem dữ liệu của mình |
| Dữ liệu cá nhân | SV đồng ý điều khoản theo đợt (lưu phiên bản và SHA-256 của văn bản); cột `cvs.pii` mã hóa pgcrypto, khóa chỉ ở Core Backend; file trên MinIO mã hóa; che PII trước khi chấm; tài khoản CSDL của AI Service chỉ đọc view đã che; thời hạn lưu 12 tháng sau khi đóng đợt (ghi trong điều khoản; việc xóa tự động chưa làm) |
| LLM | API key chỉ ở AI Service; chống prompt injection; công cụ của agent không có quyền ghi dữ liệu nghiệp vụ |
| Phòng thi | Đáp án không rời server; đồng hồ phía server; giới hạn tần suất gọi API (`@RateLimit`, cửa sổ 60 giây trong Redis) |
| Tải file | Kiểm MIME thật bằng magic bytes, giới hạn 5 MB; file import Excel/CSV chặn zip bomb |
| Truy vết | Nhật ký thao tác chỉ ghi thêm; log mọi lần gọi LLM |

### 7.10. Triển khai và CI

| Service (Docker Compose) | Vai trò |
|---|---|
| `nginx` | Web tĩnh, reverse proxy `/api`, chuyển `/cv-files/`, `/jd-files/` tới MinIO; web ở cổng 8080 |
| `migrate` | Chạy migration SQL một lần rồi thoát; `api` chờ nó xong |
| `api` | NestJS |
| `ai-worker` | FastStream worker, nhân bản được (`--scale ai-worker=N`) |
| `ai-api` | FastAPI: `/health`, quản trị |
| `postgres` | PostgreSQL + pgvector |
| `redis`, `rabbitmq` (có giao diện quản lý), `minio`, `mailpit` (bắt email khi phát triển) | Hạ tầng |

```mermaid
flowchart LR
    U[Trình duyệt] -->|HTTPS :8080| NG[nginx]
    NG -->|/api| API[api · NestJS]
    NG -->|/cv-files, /jd-files| MINIO[(minio)]
    MIG[migrate · chạy 1 lần] --> PG[(postgres + pgvector)]
    API --> PG
    API --> RD[(redis)]
    API --> MQ{{rabbitmq}}
    API --> MINIO
    API --> MAIL[mailpit / SMTP]
    MQ --> AIW[ai-worker × N · FastStream]
    AIW --> MQ
    AIW --> PG
    AIW --> MINIO
    AIW --> LLM[(LLM API bên ngoài)]
    AAPI[ai-api · FastAPI] --> PG
```

- Chạy cả hệ thống: `docker compose -f deploy/docker-compose.yml up -d --build --wait`. Mặc định `LLM_PROVIDER=fixture` và `EMBEDDING_PROVIDER=hashing` (giả, tất định) để máy dev không cần key hay mô hình; bge-m3 cần 2,5–3 GB RAM mỗi bản `ai-worker`.
- **CI (GitHub Actions):** typecheck, ESLint, test backend (testcontainers), build frontend; dependency-cruiser kèm fixture vi phạm chứng minh luật có hiệu lực; kiểm hợp đồng TS ↔ Python; ruff + pytest cho AI Service (fixture, không gọi API thật). Bộ đánh giá AI với API thật chạy tay.

---

## 8. Luồng hoạt động và sơ đồ

**Nguồn:** `docs/PRD.md` › *Quy trình nghiệp vụ theo giai đoạn*, *Vòng đời trạng thái*, *Mô hình dữ liệu khái niệm*, *Kiến trúc AI Agent*; `docs/ARCHITECTURE.md` › *Messaging and data flow*; `packages/shared/states/`.

### 8.1. Quy trình nghiệp vụ tổng thể (GĐ0–GĐ10)

```mermaid
flowchart TD
    A[Trung tâm tạo đợt thực tập] --> B[HR đăng JD và chỉ tiêu]
    A --> C[SV nộp CV]
    B --> B1[AI phân tích JD → yêu cầu chuẩn hóa]
    B1 --> B2{HR xác nhận,<br/>Trung tâm duyệt}
    B2 --> B3[AI sinh ngân hàng câu hỏi cho JD]
    C --> C1[AI phân tích CV → hồ sơ năng lực]
    C1 --> C2{SV xác nhận}
    B2 --> D[Chấm độ phù hợp mọi cặp SV × JD<br/>code + LLM]
    C2 --> D
    D --> E[SV xem JD gợi ý,<br/>chọn tối đa N_NV nguyện vọng]
    B3 --> F[SV làm test cho từng nguyện vọng]
    E --> F
    F --> G[Chấm test → S_test, S_final]
    G --> H[Phân bổ có sức chứa<br/>GAO hoặc DA]
    H --> H1{Trung tâm xem dự thảo,<br/>điều chỉnh, công bố}
    H1 --> I{HR duyệt danh sách đề cử}
    I -- Mời phỏng vấn --> K[Phỏng vấn]
    I -- Từ chối --> L[SV về hàng chờ]
    K -- Đạt --> M[SV xác nhận nhận thực tập]
    K -- Không đạt --> L
    M -- Từ chối --> L
    L --> N{Còn vòng bổ sung?}
    N -- Có --> H
    N -- Không --> O[Trung tâm xử lý thủ công]
    M -- Nhận --> P[Đóng đợt, báo cáo]
    O --> P
```

| GĐ | Tên | Tác nhân chính | Đầu ra |
|---|---|---|---|
| 0 | Thiết lập đợt | Trung tâm | Đợt với mốc thời gian và tham số (Phụ lục A) |
| 1 | Tiếp nhận JD | HR, AI | JD có yêu cầu chuẩn hóa, ngân hàng câu hỏi |
| 2 | Tiếp nhận CV | SV, AI | Hồ sơ năng lực đã xác nhận |
| 3 | Chấm độ phù hợp | Code + AI | Ma trận S_cv; danh sách JD gợi ý của từng SV |
| 4 | Chọn nguyện vọng | SV | Danh sách nguyện vọng có thứ tự |
| 5 | Làm bài test | SV | Bài làm |
| 6 | Chấm test, tính điểm | Code + AI (+ người chấm) | S_test, S_final |
| 7 | Phân bổ | Thuật toán, Trung tâm | Danh sách đề cử cho từng JD |
| 8 | HR duyệt | HR | Mời phỏng vấn / Từ chối |
| 9 | Phỏng vấn, xác nhận | HR, SV | SV nhận thực tập |
| 10 | Vòng bổ sung, đóng đợt | Trung tâm | Kết quả cuối, báo cáo |

Lịch mẫu một đợt khoảng 9 tuần: tuần 1 mở đợt, DN đăng JD; tuần 2 SV nộp CV; tuần 3 chấm phù hợp, chọn nguyện vọng; tuần 4 làm test, phúc khảo; tuần 5 phân bổ vòng 1, HR duyệt; tuần 6–7 phỏng vấn; tuần 8 vòng bổ sung; tuần 9 đóng đợt.

### 8.2. Máy trạng thái của đợt

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> INTAKE : mở đợt
    INTAKE --> PREFERENCE_SELECTION : qua hạn nộp CV
    PREFERENCE_SELECTION --> TESTING : qua hạn chọn nguyện vọng
    TESTING --> ALLOCATION_REVIEW : qua hạn làm test
    ALLOCATION_REVIEW --> SUPPLEMENTARY : mở vòng bổ sung
    ALLOCATION_REVIEW --> CLOSED : đóng đợt
    SUPPLEMENTARY --> CLOSED : đóng đợt
    INTAKE --> CANCELLED
    PREFERENCE_SELECTION --> CANCELLED
    TESTING --> CANCELLED
    ALLOCATION_REVIEW --> CANCELLED
    SUPPLEMENTARY --> CANCELLED
    CLOSED --> [*]
    CANCELLED --> [*]
```

Chuyển pha do tác vụ định kỳ chạy mỗi phút theo mốc `intake_end`, `preference_end`, `testing_end`. Ở mỗi pha chỉ cho phép thao tác tương ứng (`CampaignService.assertPhase`).

### 8.3. Máy trạng thái của hồ sơ ứng tuyển (một cặp SV–JD)

```mermaid
stateDiagram-v2
    [*] --> PENDING_TEST : SV chọn nguyện vọng
    PENDING_TEST --> TEST_GRADED : nộp bài, chấm xong
    PENDING_TEST --> CLOSED : quá hạn không làm
    TEST_GRADED --> BELOW_THRESHOLD : S_test < θ_test
    TEST_GRADED --> NOMINATED : được phân bổ
    TEST_GRADED --> WAITING_NEXT_ROUND : chưa được chọn ở vòng này
    WAITING_NEXT_ROUND --> NOMINATED : vòng bổ sung
    WAITING_NEXT_ROUND --> CLOSED : đã nhận nơi khác / hết vòng
    NOMINATED --> INTERVIEW : HR mời
    NOMINATED --> HR_REJECTED : HR từ chối
    INTERVIEW --> PASSED : đạt
    INTERVIEW --> RESERVE : đạt nhưng hết suất
    INTERVIEW --> INTERVIEW_FAILED : không đạt / vắng
    RESERVE --> PASSED : có suất trống
    RESERVE --> CLOSED : hết hạn dự bị
    PASSED --> ACCEPTED : SV nhận
    PASSED --> DECLINED : SV từ chối / quá hạn
    BELOW_THRESHOLD --> [*]
    HR_REJECTED --> [*]
    INTERVIEW_FAILED --> [*]
    ACCEPTED --> [*]
    DECLINED --> [*]
    CLOSED --> [*]
```

Tên tiếng Việt: Chờ làm test, Đã chấm test, Không đạt ngưỡng, Chờ vòng sau, Được đề cử, Mời phỏng vấn, HR từ chối, Đạt phỏng vấn, Dự bị, Không đạt phỏng vấn, Đã nhận thực tập, SV từ chối / quá hạn, Đóng. Khi SV có một hồ sơ ở Được đề cử / Mời phỏng vấn / Đạt / Dự bị, các nguyện vọng khác chờ ở "Chờ vòng sau" (BR-08). SV nhận thực tập thì mọi hồ sơ khác đóng (BR-15).

### 8.4. Luồng nộp và phân tích CV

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
    BE->>MQ: ai.cv.parse (sau commit)
    BE-->>FE: 202 Accepted, "Đang phân tích"
    MQ->>AI: Nhận job
    AI->>S3: Đọc file
    AI->>AI: Trích văn bản, phát hiện chữ ẩn, che email/SĐT
    AI->>LLM: Trích xuất hồ sơ (structured output)
    LLM-->>AI: JSON hồ sơ năng lực
    AI->>AI: Chuẩn hóa kỹ năng, tách PII, tính embedding
    AI->>MQ: ai.results
    MQ->>BE: Kết quả
    BE->>BE: Mã hóa pii, lưu hồ sơ, trạng thái "Chờ SV xác nhận"
    BE-->>FE: SSE: hồ sơ sẵn sàng
    SV->>FE: Sửa và xác nhận
    FE->>BE: PUT /api/cvs/me/profile/confirm
    BE->>BE: Chuẩn hóa lại kỹ năng, che PII lại, trạng thái "Đã xác nhận"
```

### 8.5. Luồng chấm phù hợp hàng loạt

```mermaid
sequenceDiagram
    autonumber
    participant BE as Core Backend
    participant MQ as RabbitMQ
    participant AI as AI Service
    participant PG as PostgreSQL
    participant LLM as LLM API
    Note over BE: Hết hạn nộp CV, hoặc Trung tâm gọi POST /api/campaigns/{id}/matching-runs
    BE->>BE: Lọc điều kiện cứng (CEFR)
    BE->>BE: Khớp kỹ năng, ngoại ngữ, ngành bằng code; tính skill_fit
    BE->>BE: Giữ top-M JD mỗi CV theo skill_fit (+ JD đã chọn làm NV)
    BE->>PG: Lưu phần code của match_results (s_cv null), match_runs kèm job_id
    BE->>MQ: ai.match.run (ID các cặp)
    MQ->>AI: Nhận job
    AI->>PG: Đọc hồ sơ đã che, yêu cầu JD, verdict code qua view chỉ đọc
    AI->>LLM: Gửi batch, request sắp theo JD
    AI->>PG: Ghi ai.llm_batches, rồi ack job
    loop Bộ poll định kỳ
        AI->>LLM: Kiểm tra trạng thái batch
    end
    LLM-->>AI: Kết quả từng cặp
    AI->>AI: Kiểm refusal, schema, trích dẫn; request lỗi vào batch vòng sau
    AI->>MQ: ai.results theo chunk ≤ 500 cặp, rồi message cuối
    MQ->>BE: Kết quả
    BE->>BE: Ghép điểm dự án, tính S_cv, lập shortlist
```

### 8.6. Luồng làm và chấm bài test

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
    BE->>BE: Rút câu theo ma trận đề, lưu seed, xáo câu và phương án
    BE->>RD: Tạo phiên thi và deadline
    BE-->>FE: Câu hỏi (không kèm đáp án), deadline, giờ server
    loop Trong lúc làm bài
        FE->>BE: Tự lưu câu trả lời
        BE->>RD: Ghi đáp án tạm (script Lua)
    end
    FE->>BE: Nộp bài (hoặc server tự đóng khi hết giờ)
    BE->>BE: Chấm trắc nghiệm trong giao dịch đóng phiên
    Note over BE,AI: Sau khi đóng cửa sổ thi
    BE->>MQ: ai.essay.grade
    MQ->>AI: Chấm tự luận 2 lượt qua Batch API
    AI->>MQ: ai.results: điểm từng tiêu chí, lý do, độ tự tin
    MQ->>BE: Kết quả
    BE->>BE: Quyết định chuyển người chấm, tính S_test, bản đồ năng lực, S_final
```

### 8.7. Luồng một vòng phân bổ

```mermaid
sequenceDiagram
    autonumber
    actor TT as Cán bộ Trung tâm
    participant BE as allocation
    participant MT as matching
    participant AS as assessment
    participant ENG as Allocation Engine (domain/)
    participant DB as PostgreSQL
    TT->>BE: POST /api/campaigns/{id}/allocation-rounds
    BE->>BE: Khóa Redis lock:allocation, khóa dòng đợt FOR UPDATE, kiểm pha
    BE->>MT: Đọc nguyện vọng
    BE->>AS: Đọc S_test, S_final
    BE->>BE: Lọc cặp (BR-07, BR-12), tính C_j(r), dựng khóa xếp hạng ×100
    BE->>ENG: globalAssignment hoặc deferredAcceptance (theo allocation_algorithm)
    ENG-->>BE: Đề cử, SV chưa xếp, tổng điểm, giá đối ngẫu
    BE->>ENG: checkOptimality hoặc checkStability
    alt Kiểm không đạt
        BE-->>TT: 500 ALLOCATION_NOT_OPTIMAL, không lưu gì
    else Đạt
        BE->>DB: allocation_rounds (dự thảo, input_snapshot, config_snapshot, engine_result)
        BE-->>TT: Dự thảo: lấp đầy từng JD, SV chưa xếp, tổng S_final
    end
    TT->>BE: Điều chỉnh tay (thêm / bớt / chuyển + lý do)
    BE->>DB: Ghi điều chỉnh + audit_logs
    TT->>BE: POST /api/allocation-rounds/{id}/publish
    BE->>DB: nominations ở NOMINATED, thông báo trong cùng giao dịch
    BE-->>TT: Đã công bố; SSE tới SV và HR
```

### 8.8. Mô hình dữ liệu khái niệm

```mermaid
erDiagram
    DOT_THUC_TAP ||--o{ JD : "gồm"
    DOANH_NGHIEP ||--o{ JD : "đăng"
    DOANH_NGHIEP ||--o{ TAI_KHOAN_HR : "có"
    SINH_VIEN ||--o{ CV : "nộp"
    DOT_THUC_TAP ||--o{ CV : "thuộc"
    CV ||--o{ KET_QUA_PHU_HOP : "được chấm"
    JD ||--o{ KET_QUA_PHU_HOP : "so với"
    SINH_VIEN ||--o{ NGUYEN_VONG : "chọn"
    JD ||--o{ NGUYEN_VONG : "được chọn"
    JD ||--o{ CAU_HOI : "ngân hàng"
    BAI_TEST ||--o{ NGUYEN_VONG : "dùng cho"
    BAI_TEST ||--o{ CAU_TRA_LOI : "gồm"
    CAU_HOI ||--o{ CAU_TRA_LOI : "được trả lời"
    DOT_THUC_TAP ||--o{ VONG_PHAN_BO : "có"
    VONG_PHAN_BO ||--o{ DE_CU : "sinh ra"
    NGUYEN_VONG ||--o{ DE_CU : "dẫn đến"
    DE_CU ||--o| DANH_GIA_HR : "được duyệt"
    DE_CU ||--o| PHONG_VAN : "có"
```

Ánh xạ sang bảng: DOT_THUC_TAP → `campaigns`, JD → `job_descriptions`, CV → `cvs`, KET_QUA_PHU_HOP → `match_results`, NGUYEN_VONG → `preferences`, CAU_HOI → `questions`, BAI_TEST → `exam_sessions`, CAU_TRA_LOI → `exam_answers`, VONG_PHAN_BO → `allocation_rounds`, DE_CU → `nominations`, DANH_GIA_HR → `hr_reviews`, PHONG_VAN → `interviews`.

### 8.9. Sơ đồ thành phần AI

```mermaid
flowchart LR
    CVF[CV PDF/DOCX] --> P[CV Parser Agent]
    JDF[JD văn bản / file] --> J[JD Analyzer Agent]
    P --> PROF[(Hồ sơ năng lực)]
    J --> REQ[(Yêu cầu chuẩn hóa)]
    TAX[(Danh mục kỹ năng<br/>vùng, họ, kéo theo)] --> SKM[Bộ khớp kỹ năng<br/>code]
    PROF --> SKM
    REQ --> SKM
    SKM --> M[Matching Agent<br/>dự án, nhận xét]
    PROF --> M
    REQ --> M
    REQ --> G[Test Generator Agent]
    G --> BANK[(Ngân hàng câu hỏi)]
    BANK -. Trung tâm yêu cầu .-> V[Validator Agent]
    V -. loại câu sai .-> BANK
    BANK --> EXAM[Phòng thi]
    EXAM --> GR[Grader Agent]
    SKM --> SC[Bộ tính điểm<br/>code]
    M --> SC
    GR --> SC
    SC --> AL[Allocation Engine<br/>thuật toán tất định]
    AL --> HRV[HR duyệt]
```

### 8.10. Danh sách hình đề xuất cho báo cáo

| Hình | Nguồn | Cách vẽ |
|---|---|---|
| Ba bài toán trên một ma trận điểm | 2.2 | TikZ |
| Kiến trúc tổng thể | 4.2 | TikZ hoặc PNG |
| Pipeline tính điểm | 5.0 | TikZ hoặc PNG |
| Mạng luồng / đồ thị hai phía có ghế của GAO | 6.3 | TikZ |
| Quy trình nghiệp vụ GĐ0–GĐ10 | 8.1 | PNG (sơ đồ lớn) |
| Máy trạng thái đợt, hồ sơ ứng tuyển | 8.2, 8.3 | TikZ (`automata`) hoặc PNG |
| Sequence: phân tích CV, chấm phù hợp, thi và chấm, vòng phân bổ | 8.4–8.7 | PNG từ mermaid.live |
| ER khái niệm | 8.8 | PNG |
| Thành phần AI | 8.9 | TikZ hoặc PNG |
| Triển khai Docker Compose | 7.10 | TikZ |
| Biểu đồ mô phỏng | 9.2.5 | PNG có sẵn trong repo |
| Ảnh chụp giao diện | Phụ lục F | Người dùng chụp |

---

## 9. Kiểm thử và đánh giá

**Nguồn:** `docs/ARCHITECTURE.md` › *Testing strategy*; `AGENTS.md` › *Kiểm thử*; `simulation/results/`; `docs/sprints/stories/US-6.3-labeled-dataset-and-ai-evals.md`, `US-6.4-allocation-simulation-vs-baselines.md`, `US-5.1-allocation-engine-property-tests.md`.

### 9.1. Chiến lược kiểm thử

| Loại | Phạm vi | Công cụ |
|---|---|---|
| Unit test | Công thức S_cv, S_test, S_final; bảng chuyển trạng thái; quy tắc phá hòa; luật khớp kỹ năng, CEFR, ngành | Jest |
| Property-based test | Allocation Engine: không vượt sức chứa, ổn định (DA), tối ưu qua chứng chỉ đối ngẫu (GAO), tất định; nhiều vòng | fast-check |
| Ví dụ cố định | Ví dụ của PRD (4 SV, 3 JD) cho DA; ví dụ Lan/Minh/Hoa/Tuấn cho GAO | Jest |
| Integration test | API, giao dịch có khóa và `row_version`, phân quyền cấp bản ghi, phòng thi, che PII, ràng buộc CSDL, luồng job qua RabbitMQ | testcontainers (PostgreSQL, RabbitMQ, Redis, MinIO thật) |
| AI Service | Parsing, phát hiện chữ ẩn, che PII (bộ ca dùng chung TS ↔ Python), kiểm trích dẫn, batch; LLM thay bằng fixture | pytest |
| Đánh giá AI | Từng agent trên tập gán nhãn, chạy tay với API thật | `ai-service/evals/` |
| Mô phỏng | So các phương án phân bổ | `simulation/` |
| E2E, tải | Luồng chính; phòng thi 200 SV đồng thời | **Chưa làm** (US-6.6) |

**Quy mô bộ test (đếm file, 18/12/2026):** 98 file unit test của API, 58 file integration test, 36 file test của `packages/shared`, 49 file pytest của AI Service, 4 file test của mô phỏng. Không có số độ phủ code (repo cố ý không đặt chỉ tiêu độ phủ; viết test để giữ các nguyên tắc bất biến và logic có nhánh).

### 9.2. Mô phỏng phân bổ (US-6.4)

#### 9.2.1. Thiết lập

- **Bộ sinh dữ liệu** `allocsim-generator/1`: 500 SV × 50 JD; chỉ tiêu mỗi JD ngẫu nhiên 2–10; 10% JD là JD "hot"; $N_{NV} = 3$; $k = 1{,}5$; $\alpha = 0{,}4$, $\beta = 0{,}6$; $\theta_{cv} = 50$, $\theta_{test} = 40$; S_cv ~ N(70; 12), S_test ~ N(65; 15), trọng số năng lực chung 0,7; 5% SV thiếu GPA.
- **Biến quét:** mức lệch nguyện vọng về JD hot `skew` ∈ {0; 0,2; 0,4; 0,6; 0,8}, mỗi mức 5 seed; số liệu là trung bình 5 seed. Ở skew 0, khoảng 10% NV1 vào JD hot; ở skew 0,8, khoảng 82%.
- Tổng chỉ tiêu mỗi seed 290–323, tổng sức chứa 445–492 (< 500 SV), nên không thể xếp hết SV.
- **Năm phương án:**
  1. **Tự do ứng tuyển** (hiện trạng): SV nộp cho mọi nguyện vọng; mỗi JD chọn một lần $C_j$ hồ sơ xếp cao nhất trong số nhận được, không biết JD khác chọn ai; SV được nhiều JD chọn giữ JD có nguyện vọng cao nhất; suất bị bỏ không được lấp lại.
  2. **Tham lam theo cặp:** sắp mọi cặp theo S_final giảm dần, gán nếu SV chưa có đề cử và JD còn suất.
  3. **Deferred Acceptance** (engine của hệ thống).
  4. **Tối ưu toàn cục (ILP)** giải bằng OR-Tools CP-SAT.
  5. **Tối ưu toàn cục (engine)**: `globalAssignment` của hệ thống.
- Phương án 3, 5, thứ hạng tại JD và số cặp bất ổn định lấy từ chính engine TypeScript của sản phẩm qua runner Node (`simulation/engine_runner/run_da.mjs`), không viết lại thuật toán bằng Python. Thực nghiệm tự dừng nếu tổng S_final của engine khác tối ưu của ILP.

#### 9.2.2. Chỉ số

| Chỉ số | Định nghĩa |
|---|---|
| Lấp đầy sức chứa | $\sum_j \min(\text{đề cử}_j, C_j) / \sum_j C_j$ |
| Lấp đầy chỉ tiêu | $\sum_j \min(\text{đề cử}_j, q_j) / \sum_j q_j$ |
| SV có đề cử | Số SV được xếp vào một JD / tổng số SV |
| Vào NV1 | Số SV được xếp vào NV1 / tổng số SV |
| Độ lệch hồ sơ/chỉ tiêu | Độ lệch chuẩn của (hồ sơ JD nhận / chỉ tiêu) giữa các JD; tự do ứng tuyển đếm mọi hồ sơ nộp tới, phương án khác đếm số đề cử |
| Cặp bất ổn định | Cặp (SV a, JD x): a xếp x trên kết quả của mình (hoặc chưa có đề cử) và x còn suất hoặc đang giữ người xếp dưới a; đếm bằng `checkStability` |
| Tổng S_final | Tổng S_final của các cặp được xếp (mục tiêu của tối ưu toàn cục) |

Chỉ số "vào top-3" bằng đúng "SV có đề cử" vì $N_{NV} = 3$, nên bỏ khỏi bảng.

#### 9.2.3. Kết quả (`simulation/results/skew-sweep-2d01e054/report.md`)

| skew | Phương án | Lấp đầy sức chứa | Lấp đầy chỉ tiêu | SV có đề cử | Vào NV1 | Độ lệch hồ sơ/chỉ tiêu | Cặp bất ổn định | Tổng S_final |
|---|---|---|---|---|---|---|---|---|
| 0 | Deferred Acceptance | 96,2% | 99,6% | 90,2% | 65,0% | 0,135 | 0 | 31609,4 |
| 0 | Tự do ứng tuyển | 58,3% | 84,1% | 54,7% | 31,6% | 3,740 | 821,6 | 21205,6 |
| 0 | Tham lam theo cặp | 95,0% | 99,6% | 89,2% | 28,5% | 0,149 | 232,6 | 32735,5 |
| 0 | Tối ưu toàn cục (ILP) | 100,0% | 100,0% | 93,9% | 30,2% | 0,056 | 300,8 | 34358,0 |
| 0 | Tối ưu toàn cục (engine) | 100,0% | 100,0% | 93,9% | 30,2% | 0,056 | 300,8 | 34358,0 |
| 0,2 | Deferred Acceptance | 93,8% | 99,2% | 88,0% | 56,1% | 0,175 | 0 | 30969,3 |
| 0,2 | Tự do ứng tuyển | 62,9% | 87,2% | 59,0% | 30,2% | 5,788 | 761,2 | 22498,2 |
| 0,2 | Tham lam theo cặp | 92,0% | 98,7% | 86,3% | 28,5% | 0,205 | 177,4 | 31564,0 |
| 0,2 | Tối ưu toàn cục (ILP) | 100,0% | 100,0% | 93,8% | 30,7% | 0,057 | 272,8 | 33977,8 |
| 0,2 | Tối ưu toàn cục (engine) | 100,0% | 100,0% | 93,8% | 30,7% | 0,057 | 272,8 | 33977,8 |
| 0,4 | Deferred Acceptance | 87,0% | 95,8% | 81,6% | 45,6% | 0,280 | 0 | 28821,1 |
| 0,4 | Tự do ứng tuyển | 66,9% | 90,2% | 62,8% | 29,5% | 9,376 | 769,0 | 23140,5 |
| 0,4 | Tham lam theo cặp | 85,6% | 95,7% | 80,3% | 25,7% | 0,283 | 128,2 | 29176,5 |
| 0,4 | Tối ưu toàn cục (ILP) | 97,7% | 99,8% | 91,7% | 29,1% | 0,110 | 238,4 | 32410,4 |
| 0,4 | Tối ưu toàn cục (engine) | 97,7% | 99,8% | 91,7% | 29,1% | 0,110 | 238,4 | 32410,4 |
| 0,6 | Deferred Acceptance | 79,1% | 92,5% | 74,2% | 34,3% | 0,341 | 0 | 26059,3 |
| 0,6 | Tự do ứng tuyển | 66,1% | 90,0% | 62,0% | 26,4% | 12,893 | 802,4 | 22256,8 |
| 0,6 | Tham lam theo cặp | 77,7% | 91,4% | 72,8% | 22,2% | 0,349 | 84,4 | 26137,6 |
| 0,6 | Tối ưu toàn cục (ILP) | 87,0% | 96,3% | 81,6% | 24,9% | 0,268 | 141,4 | 28729,8 |
| 0,6 | Tối ưu toàn cục (engine) | 87,0% | 96,3% | 81,6% | 24,9% | 0,268 | 141,4 | 28729,8 |
| 0,8 | Deferred Acceptance | 58,6% | 74,3% | 55,0% | 22,0% | 0,470 | 0 | 19438,4 |
| 0,8 | Tự do ứng tuyển | 53,9% | 74,0% | 50,5% | 19,2% | 16,784 | 885,0 | 17839,7 |
| 0,8 | Tham lam theo cặp | 58,0% | 74,0% | 54,4% | 17,0% | 0,469 | 35,6 | 19407,1 |
| 0,8 | Tối ưu toàn cục (ILP) | 62,1% | 78,4% | 58,2% | 17,4% | 0,450 | 55,4 | 20735,2 |
| 0,8 | Tối ưu toàn cục (engine) | 62,1% | 78,5% | 58,2% | 17,3% | 0,450 | 55,6 | 20735,2 |

Trạng thái bộ giải CP-SAT: `OPTIMAL` ở mọi kịch bản.

**Ví dụ của PRD** (`simulation/results/prd-example-5d7e5b18/report.md`; 4 SV, 3 JD, $k = 1$): DA, tham lam, ILP và engine GAO cùng xếp được 100% SV, lấp đầy 100%, tổng S_final 339, 0 cặp bất ổn định; tự do ứng tuyển (chỉ nộp NV1) xếp được 50% SV, tổng 157, 3 cặp bất ổn định.

#### 9.2.4. Nhận xét (đã kiểm với số liệu trên)

1. **Engine GAO tối ưu:** tổng S_final của engine bằng tối ưu của ILP ở mọi mức lệch. Ở skew 0,8, hai bên khác nhau rất ít ở lấp đầy chỉ tiêu (78,5% so với 78,4%) và số cặp bất ổn định (55,6 so với 55,4) vì có nhiều lời giải cùng tổng; tổng S_final bằng nhau (20735,2).
2. **Có điều phối tốt hơn hẳn tự do ứng tuyển (minh họa P1 trên dữ liệu tổng hợp):** ở skew 0, tỷ lệ SV có đề cử tăng từ 54,7% lên 90,2% (DA) và 93,9% (GAO); lấp đầy sức chứa từ 58,3% lên 96,2% và 100%; độ lệch hồ sơ/chỉ tiêu giảm từ 3,740 xuống 0,135 và 0,056 (tự do ứng tuyển khiến JD hot nhận gấp nhiều lần chỉ tiêu).
3. **GAO so với DA:** tỷ lệ SV có đề cử cao hơn 3,2–10,1 điểm phần trăm tùy mức lệch (lớn nhất ở skew 0,4: 91,7% so với 81,6%); tổng S_final cao hơn 6,7–12,5%; lấp đầy và độ đều giữa các JD tốt hơn. Đổi lại, tỷ lệ vào NV1 thấp hơn nhiều (30,2% so với 65,0% ở skew 0) và có cặp bất ổn định (55–301 cặp trung bình), trong khi DA luôn 0.
4. **Tham lam theo cặp** có tổng S_final gần DA (chênh không quá 3,6%) nhưng thấp hơn GAO 4,7–10,0% tùy mức lệch, và vẫn có cặp bất ổn định (35,6–232,6 cặp): chọn cặp tốt nhất trước không đủ để tối ưu toàn cục.
5. **Khi nguyện vọng dồn mạnh** (skew tăng), mọi phương án đều giảm vì GAO và DA chỉ xét cặp trong nguyện vọng: SV chỉ chọn JD hot thì không thể được xếp vào JD còn suất. Đây là lý do hệ thống có các biện pháp ở bước chọn nguyện vọng (mức cạnh tranh, gợi ý "phù hợp – ít cạnh tranh", báo Trung tâm JD thiếu nguyện vọng) và vòng bổ sung.
6. **Giới hạn của thực nghiệm:** dữ liệu tổng hợp, không phải dữ liệu thật; mô hình tự do ứng tuyển là một giả định đơn giản hóa (mỗi JD chọn một lần, suất bỏ không được lấp lại).

#### 9.2.5. Biểu đồ có sẵn (PNG trong repo)

Thư mục `simulation/results/skew-sweep-2d01e054/charts/` (tương tự cho `prd-example-5d7e5b18/`): `overview.png`, `placed_rate.png`, `fill_rate_capacity.png`, `fill_rate_quota.png`, `nv1_rate.png`, `top3_rate.png`, `received_ratio_std.png`, `blocking_pairs.png`, `total_s_final.png`. Link tải: `https://github.com/PDTnhah/Smart-Recruit-Match/raw/main/simulation/results/skew-sweep-2d01e054/charts/<tên file>`. Tải lên Overleaf rồi `\includegraphics`. Số liệu gốc dạng CSV/JSON: `metrics.csv`, `metrics.json`, `summary.csv`; thời gian chạy: `run.json`. Notebook: `simulation/notebooks/compare_allocation.ipynb`.

### 9.3. Hiệu năng

| Chỉ tiêu (NFR) | Mục tiêu | Hiện trạng |
|---|---|---|
| NFR-8 Phân bổ | < 1 phút | 5.000 × 3 × 200: GAO + kiểm tối ưu khoảng 110 ms; DA + kiểm ổn định khoảng 50 ms (mục 6.9) |
| NFR-6 Phân tích CV | < 30 giây / CV | Có script đo `ai-service/evals/perf_cv_parse.py`; **chưa có số đo với API thật** |
| NFR-7 Chấm phù hợp | 500 SV × 50 JD chạy nền xong trong vài giờ | Chạy qua Batch API; mỗi batch hết hạn sau 24 giờ (Claude, OpenAI) hoặc 48 giờ (Gemini), request lỗi gửi lại ở vòng sau; **chưa đo thời gian thật** |
| NFR-9 Tải phòng thi | ~200 SV đồng thời | **Chưa kiểm thử tải** (US-6.6) |

### 9.4. Đánh giá chất lượng AI (US-6.3)

**Đã có khung đánh giá** (`ai-service/evals/`):
- CV Parser, JD Analyzer: Precision / Recall / F1 theo từng trường, trung bình micro và macro; trường danh sách so như tập hợp sau chuẩn hóa tên kỹ năng.
- Khớp kỹ năng của code so với nhãn chuyên gia: accuracy, kappa ba mức, tách theo kiểu khớp (EXACT, IMPLIED, FAMILY).
- Điểm dự án của LLM so với nhãn 0–4: MAE, kappa có trọng số.
- Xếp hạng S_cv (tính bằng đúng hàm S_cv TypeScript qua cầu nối Node) so với 2–3 người đánh giá: Spearman, NDCG@3, @5, @10, cùng Spearman giữa các người đánh giá làm mốc trần.
- Ngân hàng câu hỏi: tỷ lệ câu hợp lệ, độ khó thực tế so với nhãn, độ phân biệt.
- Grader: MAE so với điểm người chấm, kappa trọng số bậc hai, tỷ lệ bài chuyển người chấm, độ lệch trung bình giữa hai lượt.
- Mỗi lần chạy ghi `ai-service/evals/reports/<run_id>/` (JSON + bảng Markdown) kèm phiên bản dữ liệu, `model`, `prompt_version`, effort, commit, tham số, tổng token và chi phí. Chạy thật: `python -m evals.run --live` (tay, không chạy trong CI); tính lại chỉ số không tốn API: `--replay <run_id>`.

**Chưa có số liệu:**
- Tập gán nhãn hiện là mẫu thử: 2 CV, 2 JD, 1 bộ bài tự luận, 1 bộ duyệt câu hỏi, 1 bộ xếp hạng (dữ liệu tổng hợp). Mục tiêu của PRD là khoảng 50 CV và 20 JD gán nhãn tay, 2–3 người đánh giá xếp hạng.
- Repo **chưa có báo cáo của lần chạy thật** nào.
- Trong báo cáo: trình bày phương pháp đánh giá và chỉ số; bảng kết quả để `\todo{Kết quả sau khi chạy python -m evals.run --live}`. Không điền số.

### 9.5. Chi phí LLM (ước tính, chưa đo)

Ước tính thô ở `docs/ARCHITECTURE.md` › *Ước tính chi phí*, cho một đợt 500 SV × 50 JD, số token mỗi lượt là **giả định**:

| Tác vụ | Số lượt | Ước tính với Claude Opus 5.5 |
|---|---|---|
| Phân tích CV | 500 | ~28 USD |
| Phân tích JD | 50 | ~3 USD |
| Sinh + kiểm ngân hàng câu hỏi | 50 ngân hàng | ~145 USD |
| Chấm phù hợp (top-10 JD mỗi SV, batch) | 5.000 | ~115 USD (cận trên) |
| Chấm tự luận (2 lượt mỗi câu, batch) | 7.500 | ~135 USD |
| Tóm tắt hồ sơ cho HR | ~600 | ~14 USD (tính năng chưa làm) |
| **Tổng một đợt thật** | | **~440 USD (~0,9 USD/SV)** |
| **Tổng một đợt demo** (50 SV, 10 JD, cùng giả định) | | **~60 USD** |

Giá dùng để ước tính: Claude Opus 5.5 là 4 USD vào / 20 USD ra mỗi triệu token (gồm token suy luận), cache đọc 0,20 USD, batch giảm 50%. Gemini 3.8 Flash (mặc định) là 0,75 USD vào / 3,75 USD ra, khoảng 19% giá Claude (paid tier, đọc ngày 20/10/2026, tăng gấp đôi từ 01/01/2027); cùng giả định cho khoảng 85 USD một đợt thật, 12 USD một đợt demo, chưa tính giảm giá batch. ARCHITECTURE ghi chi phí thật có thể chênh 2–3 lần so với ước tính. **Chi phí thật chưa đo**: mọi lượt gọi đã ghi token và chi phí vào `ai.llm_calls`, nhưng màn theo dõi chi phí (US-6.2) chưa làm. Trong báo cáo ghi rõ là ước tính.

---

## 10. Kết quả, hạn chế, hướng phát triển

### 10.1. Kết quả đạt được

- **Sản phẩm chạy được** bằng một lệnh Docker Compose, đủ luồng GĐ0–GĐ10: tạo đợt → JD, CV có AI phân tích và con người xác nhận → chấm phù hợp có bằng chứng → chọn nguyện vọng → sinh đề, thi, chấm → phân bổ (GAO hoặc DA) → HR duyệt → phỏng vấn, Dự bị, lời mời → vòng bổ sung → đóng đợt, báo cáo Excel/PDF.
- **53/60 story xong** (6 epic), phiên bản 0.46.0. PRD đánh dấu 41/44 yêu cầu chức năng (FR) là done; FR-21 (tín hiệu gian lận), FR-37 (theo dõi chi phí), FR-38 (Trung tâm xem CV phù hợp theo JD) ở backlog. Hai FR được đánh dấu done nhưng còn một phần chưa xong: FR-18 (tự khóa ngân hàng câu hỏi khi hết hạn chọn nguyện vọng, US-4.14 đang làm) và FR-32 (SV trong hàng chờ thêm nguyện vọng và làm test ở vòng bổ sung, US-5.7 backlog; vòng bổ sung hiện xét lại các nguyện vọng còn ở *Chờ vòng sau*).
- **Quy mô mã nguồn** (đếm dòng các file theo dõi trong git, không tính test và mã sinh tự động; số gần đúng): khoảng 44,5 nghìn dòng TypeScript ở `apps/api/src`; 43,8 nghìn dòng ở `apps/web/src` (gồm cả component shadcn sinh bằng CLI); 9,8 nghìn dòng ở `packages/shared`; 10,9 nghìn dòng Python ở `ai-service/app`; 1,2 nghìn dòng Python mô phỏng. 14 module backend, 9 agent AI, 10 loại job, 57 migration CSDL.
- **Thực nghiệm:** mô phỏng 5 phương án × 5 mức lệch × 5 seed (mục 9.2); engine GAO đạt đúng tối ưu ILP.

### 10.2. Hạn chế (viết trung thực trong báo cáo)

**Chưa làm (backlog / đang làm):**

| Story | Nội dung |
|---|---|
| US-4.14 (đang làm) | Tự khóa ngân hàng câu hỏi khi hết hạn chọn nguyện vọng |
| US-4.7 | Tín hiệu gian lận (chuyển tab, thoát toàn màn hình, copy/paste, bài tự luận giống nhau) |
| US-5.6 | Tóm tắt hồ sơ đề cử bằng AI cho HR (chưa quyết làm) |
| US-5.7 | Thêm nguyện vọng và bài test ngắn ở vòng bổ sung (vòng bổ sung hiện xét lại nguyện vọng còn chờ) |
| US-6.2 | Màn theo dõi token và chi phí LLM |
| US-6.6 | Dữ liệu demo đầy đủ, kiểm thử E2E, kiểm thử tải |
| US-1.9 | Phiên đăng nhập nhất quán giữa các tab |
| FR-38 | Màn Trung tâm xem CV phù hợp theo JD (đọc ma trận theo cột) |

**Hạn chế về phương pháp:**
1. **GAO không ổn định và không xét thứ tự nguyện vọng:** có cặp bất ổn định (mô phỏng: 55–301 cặp), tỷ lệ vào NV1 thấp hơn DA. Hợp lý khi Trung tâm toàn quyền phân bổ; cần giải thích cho SV.
2. **Chưa có ràng buộc tối thiểu hồ sơ mỗi JD** ($m_j$); JD ít người chọn vẫn có thể thiếu hồ sơ.
3. **Trích dẫn sai của LLM ở tiêu chí dự án chưa bị hạ điểm**, mới kiểm và lưu (CONTEXT D46).
4. **Mức khớp ngành của cặp trượt điều kiện ngành:** `major-match.ts` trả "đúng ngành" mỗi khi JD có danh sách ngành, vì viết với giả định cặp đã qua điều kiện cứng. Từ D73, SV được chọn JD trượt điều kiện ngành và cặp đó vẫn được chấm, nên SV khác ngành nhận 100 điểm ngành (S_cv chênh tối đa khoảng 7,2 điểm). Cần chốt luật mới rồi sửa.
5. **Thiếu GPA thì phần GPA tính 0**, không chia lại trọng số như tiêu chí rỗng (S_cv mất tới khoảng 6 điểm). Lựa chọn có chủ ý, cần nêu rõ.
6. **Trọng số mặc định (40/15/20/15/10, α/β = 0,4/0,6) chọn tay theo PRD**, chưa hiệu chỉnh bằng dữ liệu thật.
7. **Độ phủ danh mục kỹ năng** quyết định chất lượng top-M: danh mục seed 179 kỹ năng, gần như toàn bộ thuộc các vùng CNTT cộng kỹ năng mềm; kỹ năng mới chưa có họ hay quan hệ kéo theo cho tới khi quản trị duyệt.
8. **Chưa có số đo chất lượng AI trên dữ liệu thật** (mục 9.4) và chưa đo chi phí thật (mục 9.5).
9. **Mô phỏng dùng dữ liệu tổng hợp.**
10. Phụ thuộc nhà cung cấp LLM thương mại; mô hình tự host chưa làm (Q8 còn mở một phần).

### 10.3. Hướng phát triển

- Ràng buộc tối thiểu $m_j$ mỗi JD (ràng buộc mềm có phạt trong hàm mục tiêu); chọn phép ghép ổn định có tổng điểm lớn nhất (quy hoạch tuyến tính) làm phương án lai giữa DA và GAO.
- Hạ điểm dự án khi trích dẫn không khớp, sau khi đo tỷ lệ không khớp trên dữ liệu thật.
- Hiệu chỉnh trọng số α, β, $w_c$ từ quyết định của HR và kết quả phỏng vấn (vòng phản hồi giữa các đợt; không tự đổi trong một đợt đang chạy).
- Mở rộng tập gán nhãn, chạy bộ đánh giá với API thật, so sánh nhiều nhà cung cấp LLM.
- Bài lập trình chấm bằng test case trong sandbox; dùng chung ngân hàng câu hỏi theo nhóm vị trí.
- Mô hình LLM tự host cho dữ liệu không được gửi ra ngoài; SSO của trường qua OIDC; tích hợp hệ thống đào tạo.
- Trợ lý tư vấn cho SV (agent có công cụ chỉ đọc dữ liệu của chính SV).
- Hoàn thiện các story ở mục 10.2.

---

## Phụ lục A — Tham số của đợt thực tập

| Tham số | Ý nghĩa | Mặc định |
|---|---|---|
| $N_{NV}$ (`n_nv`) | Số nguyện vọng tối đa của một SV | 3 |
| $\theta_{cv}$ | Ngưỡng S_cv để JD vào danh sách gợi ý | 50 |
| $\theta_{test}$ | Ngưỡng S_test tối thiểu để được phân bổ | 40 |
| $\alpha$, $\beta$ | Trọng số S_cv, S_test trong S_final | 0,4 / 0,6 |
| Trọng số S_cv | Kỹ năng bắt buộc / bổ trợ / dự án / học vấn / ngoại ngữ | 0,40 / 0,15 / 0,20 / 0,15 / 0,10 |
| $k$ | Hệ số đề cử | 1,5 |
| $R_{max}$ | Số vòng phân bổ tối đa | 3 |
| $T_{test}$ | Thời gian làm một bài test | 45 phút |
| SLA_HR | Hạn HR phản hồi danh sách đề cử | 5 ngày làm việc |
| $T_{offer}$ | Hạn SV xác nhận lời mời thực tập | 3 ngày |
| `reserve_ttl_days` | Thời hạn Dự bị | 7 ngày |
| `offer_decline_policy` | SV từ chối lời mời: `DEMOTE` (xếp sau mọi người ở vòng sau) hoặc `EXCLUDE` | `DEMOTE` |
| `allocation_algorithm` | `GLOBAL_OPTIMIZATION` hoặc `DEFERRED_ACCEPTANCE`; khóa từ pha chọn nguyện vọng | `GLOBAL_OPTIMIZATION` |
| `no_preference_policy` | SV không chọn nguyện vọng: tự gán JD có S_cv cao nhất trong shortlist, hoặc không gán | `AUTO_ASSIGN_TOP_SCV` |
| `require_full_preferences` | Bắt buộc chọn đủ min(N_NV, số JD trong shortlist) nguyện vọng; `false` là chỉ khuyến nghị | `false` |
| `match_top_m` | Số JD mỗi CV gửi Matching Agent | 10 (tối đa 50) |
| `competition_thresholds` | Mức cạnh tranh theo tỷ lệ nguyện vọng / chỉ tiêu | Thấp < 1, Cao ≥ 3 |
| `reminder_hours_before` | Nhắc việc trước hạn | 24 giờ |
| `bank_review_sample_size` | Số câu mẫu HR/Trung tâm duyệt mỗi ngân hàng | 10 |

Nguồn: `docs/PRD.md` › *GĐ0 – Thiết lập đợt thực tập*.

## Phụ lục B — Quy tắc nghiệp vụ

| Mã | Quy tắc |
|---|---|
| BR-01 | Mỗi SV có tối đa 1 CV hiệu lực trong một đợt; chỉ CV đã được SV xác nhận mới được chấm |
| BR-02 | JD chỉ được chấm phù hợp và mở test khi HR đã xác nhận yêu cầu chuẩn hóa và Trung tâm đã duyệt |
| BR-03 | Không dùng thông tin nhạy cảm (ảnh, giới tính, tuổi, quê quán, tôn giáo, tình trạng hôn nhân) trong bất kỳ bước chấm nào |
| BR-04 | SV chọn nguyện vọng trong các JD đang tuyển của đợt mình có CV hiệu lực; tối đa $N_{NV}$ |
| BR-05 | Mọi SV dự tuyển cùng một JD làm đề tương đương (cùng ma trận đề) |
| BR-06 | Mỗi bài test chỉ làm 1 lần; không làm trước hạn thì nguyện vọng tương ứng bị hủy |
| BR-07 | SV chỉ được đề cử vào JD nếu đã làm bài test của JD và $S_{test} \ge \theta_{test}$ |
| BR-08 | Tại một thời điểm, mỗi SV có tối đa 1 hồ sơ ở Được đề cử / Mời phỏng vấn / Đạt / Dự bị |
| BR-09 | Số đề cử của một JD trong một vòng không vượt sức chứa $C_j(r)$ |
| BR-10 | Mọi điều chỉnh thủ công kết quả phân bổ phải ghi lý do và lưu nhật ký |
| BR-11 | HR chỉ xem được hồ sơ SV được đề cử vào JD của DN mình |
| BR-12 | HR từ chối phải chọn lý do; SV bị một JD từ chối không được đề cử lại vào JD đó trong đợt |
| BR-13 | AI không ra quyết định cuối: quyết định mời phỏng vấn và kết quả phỏng vấn do HR nhập |
| BR-14 | Số SV Đạt của một JD không vượt chỉ tiêu còn lại; phần vượt chuyển Dự bị |
| BR-15 | SV nhận thực tập → các hồ sơ khác của SV đóng, SV rời hàng chờ |
| BR-16 | SV từ chối lời mời hoặc quá hạn xác nhận → ưu tiên thấp nhất ở vòng sau (hoặc bị loại, theo chính sách) |
| BR-17 | Kết quả mỗi vòng phân bổ phải tái hiện được: lưu snapshot đầu vào, cấu hình, phiên bản mô hình và prompt |
| BR-18 | Sửa yêu cầu JD sau khi đã mở test phải tạo phiên bản mới và chấm lại mọi hồ sơ liên quan |

Yêu cầu phi chức năng NFR-1…NFR-13 (bảo mật, dữ liệu cá nhân, giải thích được, truy vết, hiệu năng, tin cậy, chi phí, thay thế mô hình, khả dụng trên điện thoại): `docs/PRD.md` › *Non-Functional Requirements*. Yêu cầu chức năng FR-1…FR-44 kèm trạng thái: `docs/PRD.md` › *Functional Requirements*.

## Phụ lục C — Ký hiệu và thuật ngữ

| Thuật ngữ | Trong code | Ý nghĩa |
|---|---|---|
| Đợt thực tập | `campaign` | Một chu kỳ tuyển thực tập, có mốc và cấu hình riêng |
| JD | `job_description` | Mô tả một vị trí thực tập; một DN đăng được nhiều JD |
| Chỉ tiêu | `quota` | Số SV DN muốn nhận cho một JD |
| Sức chứa | `capacity`, $C_j$ | Số hồ sơ tối đa được đề cử cho một JD trong một vòng |
| Hồ sơ năng lực | `cvs.profile` / `profile_masked` | Dữ liệu có cấu trúc trích từ CV (bản đầy đủ / đã che PII) |
| Yêu cầu chuẩn hóa | `requirements` | Dữ liệu có cấu trúc trích từ JD |
| Điều kiện cứng | `eligible`, `ineligible_reasons` | Yêu cầu không đạt thì không vào danh sách gợi ý |
| Kết quả phù hợp | `match_result` | Kết quả chấm một cặp CV × JD |
| Danh sách JD gợi ý | shortlist | JD đạt điều kiện cứng và $S_{cv} \ge \theta_{cv}$, sắp giảm dần |
| Nguyện vọng (NV) | `preference` (`rank` = 1 là NV1) | JD SV chọn, có thứ tự |
| Ngân hàng câu hỏi; ma trận đề | `question_bank`; `exam_blueprint` | Câu hỏi của một JD; phân bố phần × kỹ năng × độ khó |
| Bài test; câu trả lời; phúc khảo | `exam_session`; `exam_answer`; `appeal` | |
| Vòng phân bổ; đề cử | `allocation_round`; `nomination` | Một lần chạy thuật toán; kết quả "SV X được gửi tới HR của JD Y" |
| HR duyệt; phỏng vấn; lời mời | `hr_review`; `interview`; `offer` | |
| Hàng chờ | waiting queue | SV chưa có hồ sơ nào đang chạy, chờ vòng sau |
| Bậc bằng chứng | tier T0–T4 | Mức code quy ra từ CV cho một kỹ năng |
| Vùng / họ / quan hệ kéo theo | zone / family / implication | Thông tin của danh mục kỹ năng |
| Verdict | `MET` / `PARTIAL` / `NOT_MET` | Đáp ứng / Một phần / Không có bằng chứng |
| GAO | `GLOBAL_OPTIMIZATION` | Tối ưu phân công toàn cục (Global Assignment Optimization) |
| DA | `DEFERRED_ACCEPTANCE` | Trì hoãn chấp nhận (Gale–Shapley) phía SV đề xuất |
| Cặp bất ổn định | blocking pair | Cặp (SV, JD) cùng có lý do phá kết quả |
| Giá đối ngẫu | duals $u_i$, $p_j$ | Chứng chỉ tối ưu của lời giải GAO |
| PII | `pii` | Thông tin định danh cá nhân |

## Phụ lục D — Bản đồ code

| Nội dung | Đường dẫn |
|---|---|
| Nghiệp vụ, công thức, thuật toán (spec) | `docs/PRD.md` |
| Kiến trúc (spec) | `docs/ARCHITECTURE.md` |
| Lý do quyết định D1…D77 | `docs/CONTEXT.md` (mục lục ở đầu file) |
| Tài liệu tổng hợp GAO, Hungary, Gale–Shapley | `docs/Global_Assignment_Optimization_CV_JD.md` |
| Thiết kế giao diện | `DESIGN.md` |
| Story từng tính năng | `docs/sprints/stories/US-*.md`; trạng thái `docs/sprints/STATUS.md` |
| Lịch sử phát hành | `docs/CHANGELOG.md` |
| Engine GAO (Hungary, đường tăng ngắn nhất) | `apps/api/src/modules/allocation/domain/global-assignment.ts` |
| Kiểm chứng chỉ đối ngẫu | `apps/api/src/modules/allocation/domain/check-optimality.ts` |
| Deferred Acceptance, kiểm ổn định | `apps/api/src/modules/allocation/domain/deferred-acceptance.ts`, `check-stability.ts` |
| Thứ tự xếp hạng tại JD, phá hòa | `apps/api/src/modules/allocation/domain/compare.ts` |
| Điều kiện vào phân bổ, sức chứa, hàng chờ | `apps/api/src/modules/allocation/domain/eligibility.ts`, `capacity.ts`, `waiting-queue.ts` |
| Giải thích kết quả phân bổ | `apps/api/src/modules/allocation/domain/explain.ts` |
| Property-based test phân bổ | `apps/api/src/modules/allocation/domain/__tests__/` |
| S_cv | `apps/api/src/modules/matching/domain/scv.ts` |
| skill_fit, top-M | `apps/api/src/modules/matching/domain/skill-fit.ts`, `select-top-m.ts`, `match-plan.ts` |
| Bậc bằng chứng, khớp kỹ năng | `apps/api/src/modules/matching/domain/skill-evidence.ts`, `skill-match.ts`, `soft-skill-signals.ts` |
| Điều kiện cứng, ngoại ngữ, ngành | `apps/api/src/modules/matching/domain/hard-filter.ts`, `language-cefr.ts`, `language-score.ts`, `major-match.ts` |
| Shortlist, mức cạnh tranh | `apps/api/src/modules/matching/domain/shortlist.ts`, `shortlist-view.ts`, `competition.ts` |
| S_test, S_final, bản đồ năng lực | `apps/api/src/modules/assessment/domain/scoring.ts` |
| Chuyển người chấm tự luận | `apps/api/src/modules/assessment/domain/needs-human.ts` |
| Rút đề | `apps/api/src/modules/assessment/domain/draw-exam.ts` |
| Số học chính xác | `packages/shared/scoring/` |
| Bảng chuyển trạng thái | `packages/shared/states/` |
| Hợp đồng message | `packages/shared/contracts/` |
| Agent AI | `ai-service/app/agents/<agent>/` |
| Prompt có phiên bản | `ai-service/app/prompts/<agent>/v<N>.md`, `active.json`, `manifest.json` |
| Lớp gọi LLM, batch | `ai-service/app/llm/` |
| Phát hiện chữ ẩn, che PII | `ai-service/app/parsing/` |
| Embedding | `ai-service/app/embedding/` |
| Bộ đánh giá AI | `ai-service/evals/` |
| Mô phỏng phân bổ | `simulation/allocsim/`, `simulation/results/` |
| Docker Compose | `deploy/docker-compose.yml`; hướng dẫn `DEPLOY.md` |

## Phụ lục E — Tài liệu tham khảo gợi ý

Thông tin xuất bản ghi theo hiểu biết chung; agent kiểm lại trước khi đưa vào `.bib`. Văn bản pháp luật đặc biệt cần kiểm số hiệu.

**Phân bổ, tối ưu tổ hợp**
1. D. Gale, L. S. Shapley. College Admissions and the Stability of Marriage. *The American Mathematical Monthly*, 69(1):9–15, 1962.
2. H. W. Kuhn. The Hungarian Method for the Assignment Problem. *Naval Research Logistics Quarterly*, 2(1–2):83–97, 1955.
3. J. Munkres. Algorithms for the Assignment and Transportation Problems. *Journal of the Society for Industrial and Applied Mathematics*, 5(1):32–38, 1957.
4. R. Jonker, A. Volgenant. A Shortest Augmenting Path Algorithm for Dense and Sparse Linear Assignment Problems. *Computing*, 38(4):325–340, 1987.
5. N. Tomizawa. On Some Techniques Useful for Solution of Transportation Network Problems. *Networks*, 1(2):173–194, 1971.
6. J. Edmonds, R. M. Karp. Theoretical Improvements in Algorithmic Efficiency for Network Flow Problems. *Journal of the ACM*, 19(2):248–264, 1972.
7. R. K. Ahuja, T. L. Magnanti, J. B. Orlin. *Network Flows: Theory, Algorithms, and Applications*. Prentice Hall, 1993.
8. R. Burkard, M. Dell'Amico, S. Martello. *Assignment Problems*. SIAM, 2009.
9. A. Schrijver. *Theory of Linear and Integer Programming*. Wiley, 1986 (ma trận unimodular hoàn toàn).
10. A. E. Roth. The Economics of Matching: Stability and Incentives. *Mathematics of Operations Research*, 7(4):617–628, 1982.
11. L. E. Dubins, D. A. Freedman. Machiavelli and the Gale-Shapley Algorithm. *The American Mathematical Monthly*, 88(7):485–494, 1981.
12. A. Abdulkadiroğlu, T. Sönmez. School Choice: A Mechanism Design Approach. *American Economic Review*, 93(3):729–747, 2003.
13. Google OR-Tools (CP-SAT solver), https://developers.google.com/optimization.

**LLM, embedding, đánh giá**
14. L. Zheng et al. Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena. NeurIPS 2023 (Datasets and Benchmarks Track).
15. K. Greshake et al. Not What You've Signed Up For: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection. AISec 2023; arXiv:2302.12173.
16. OWASP. Top 10 for Large Language Model Applications (LLM01: Prompt Injection), 2025.
17. J. Chen et al. BGE M3-Embedding: Multi-Lingual, Multi-Functionality, Multi-Granularity Text Embeddings Through Self-Knowledge Distillation. arXiv:2402.03216, 2024.
18. Y. A. Malkov, D. A. Yashunin. Efficient and Robust Approximate Nearest Neighbor Search Using Hierarchical Navigable Small World Graphs. *IEEE TPAMI*, 42(4):824–836, 2020.
19. K. Järvelin, J. Kekäläinen. Cumulated Gain-Based Evaluation of IR Techniques. *ACM Transactions on Information Systems*, 20(4):422–446, 2002.
20. J. Cohen. Weighted Kappa: Nominal Scale Agreement Provision for Scaled Disagreement or Partial Credit. *Psychological Bulletin*, 70(4):213–220, 1968.
21. C. Spearman. The Proof and Measurement of Association between Two Things. *The American Journal of Psychology*, 15(1):72–101, 1904.
22. K. Claessen, J. Hughes. QuickCheck: A Lightweight Tool for Random Testing of Haskell Programs. ICFP 2000.
23. Council of Europe. *Common European Framework of Reference for Languages: Learning, Teaching, Assessment*, 2001; Companion Volume, 2020.

**Pháp lý (kiểm số hiệu trước khi trích)**
24. Nghị định 13/2023/NĐ-CP ngày 17/4/2023 của Chính phủ về bảo vệ dữ liệu cá nhân.
25. Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 (hiệu lực từ 01/01/2026).

**Công nghệ** (trích trang chủ khi cần): React, NestJS, Drizzle ORM, PostgreSQL, pgvector, RabbitMQ, Redis, MinIO, FastAPI, FastStream, Pydantic, shadcn/ui, Tailwind CSS, Docker; tài liệu API của Google Gemini, Anthropic Claude.

## Phụ lục F — Việc người dùng cần làm hoặc cung cấp thêm

1. **Thông tin bìa:** tên SV, MSSV, lớp, khóa, giảng viên hướng dẫn, trường, khoa, tên đề tài chính thức.
2. **Ảnh chụp giao diện** (chạy `docker compose -f deploy/docker-compose.yml up -d --build --wait`, web ở http://localhost:8080; tài khoản demo trong `reports/demo-accounts.md`):
   - Trung tâm: cấu hình đợt (ô chọn thuật toán phân bổ); dashboard đợt (phễu, lấp đầy, heatmap); ngân hàng câu hỏi (độ phủ ma trận đề, nút "Kiểm câu bằng AI"); dự thảo vòng phân bổ (tổng S_final, lấp đầy từng JD); màn giải thích của một SV (lý do `GLOBAL_OPTIMUM` và mức giảm tổng).
   - SV: hồ sơ năng lực cạnh file CV (tô sáng bằng chứng); danh sách JD gợi ý với S_cv, kỹ năng thiếu, mức cạnh tranh; chọn nguyện vọng; phòng thi; kết quả và phúc khảo; kết quả phân bổ.
   - HR: xác nhận yêu cầu chuẩn hóa của JD; danh sách ứng viên được đề cử với radar năng lực và bằng chứng; phỏng vấn.
3. **Kết quả đánh giá AI:** mở rộng tập gán nhãn, chạy `python -m evals.run --live` với API thật, đưa `ai-service/evals/reports/<run_id>/` vào báo cáo (mục 9.4).
4. **Chi phí thật:** sau một lần chạy demo, tổng hợp `ai.llm_calls` theo agent (mục 9.5).
5. **(Tùy chọn) Khảo sát** người dùng (SV, HR, Trung tâm) nếu muốn có chỉ số mức hài lòng.
6. **Commit và push file này** lên GitHub trước khi gửi link cho agent viết báo cáo.
