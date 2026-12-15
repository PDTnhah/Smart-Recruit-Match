# Global Assignment Optimization & ứng dụng ghép CV – JD

> Tài liệu tổng hợp: bài toán phân công, thuật toán Hungary, thuật toán Gale-Shapley, và cách áp dụng cho bài toán ghép **n CV** với **m JD** (mỗi JD tuyển **x** người).

---

## Mục lục

1. [Global Assignment Optimization là gì?](#1-global-assignment-optimization-là-gì)
2. [Tham lam và toàn cục](#2-tham-lam-và-toàn-cục)
3. [Thuật toán Hungary](#3-thuật-toán-hungary)
4. [Các biến thể thực tế](#4-các-biến-thể-thực-tế)
5. [Ghép ổn định: thuật toán Gale-Shapley](#5-ghép-ổn-định-thuật-toán-gale-shapley)
6. [Hungarian và Gale-Shapley: cái nào là GAO?](#6-hungarian-và-gale-shapley-cái-nào-là-gao)
7. [Áp dụng cho bài toán CV – JD](#7-áp-dụng-cho-bài-toán-cv--jd)
8. [JD tuyển x người](#8-jd-tuyển-x-người)
9. [Chọn thuật toán nào?](#9-chọn-thuật-toán-nào)
10. [Khi dữ liệu lớn](#10-khi-dữ-liệu-lớn)
11. [Tóm tắt](#11-tóm-tắt)

---

## 1. Global Assignment Optimization là gì?

**Global Assignment Optimization (GAO)**, hay *tối ưu phân công toàn cục*, là ghép nhiều "người làm" với nhiều "việc" sao cho **tổng chi phí của cả hệ thống nhỏ nhất** (hoặc **tổng lợi ích lớn nhất**). Nó không để từng cặp tự chọn phương án tốt nhất cho riêng mình.

Trong toán học đây là **Bài toán phân công (Assignment Problem)**. Thuật toán kinh điển để giải nó là **thuật toán Hungary (Hungarian Algorithm)**, còn gọi là Kuhn–Munkres.

**Phát biểu:** Cho ma trận chi phí `C` kích thước `n × n`, với `C[i][j]` là chi phí khi người `i` làm việc `j`. Tìm cách ghép mỗi người với đúng một việc (và ngược lại) sao cho tổng chi phí nhỏ nhất.

---

## 2. Tham lam và toàn cục

### Ví dụ: 3 tài xế, 3 đơn hàng

Bảng thời gian (phút) để mỗi tài xế tới lấy từng đơn:

|          | Đơn A | Đơn B | Đơn C |
|----------|:-----:|:-----:|:-----:|
| **An**   | 1     | 3     | 8     |
| **Bình** | 2     | 9     | 9     |
| **Chi**  | 6     | 4     | 3     |

**Cách tham lam (greedy):** mỗi lần chốt cặp có thời gian nhỏ nhất còn lại.

1. An – A = 1 (nhỏ nhất bảng)
2. Chi – C = 3
3. Bình bị dồn vào B = 9

→ **Tổng = 13 phút**

**Cách toàn cục:** Bình rất tệ với B và C nhưng rất tốt với A, nên An *nhường* đơn A cho Bình.

- Bình – A = 2, An – B = 3, Chi – C = 3

→ **Tổng = 8 phút** (giảm gần 40%)

> **Bài học:** Lựa chọn tốt nhất cho từng cá nhân chưa chắc tốt nhất cho cả tập thể.

### Vì sao không thử hết mọi cách?

Số cách ghép bằng `n!`, tăng rất nhanh:

| n  | Số cách ghép          |
|----|-----------------------|
| 3  | 6                     |
| 10 | 3.628.800             |
| 20 | ≈ 2,4 × 10¹⁸          |

Thuật toán Hungary chỉ tốn khoảng **O(n³)** bước.

---

## 3. Thuật toán Hungary

### 3.1. Mẹo then chốt

> **Trừ cùng một số khỏi mọi ô của một hàng (hoặc một cột) thì cách ghép tối ưu không đổi.**

Lý do: mọi cách ghép đều lấy **đúng một ô ở mỗi hàng và mỗi cột**. Trừ hàng `i` đi `k` thì **mọi** cách ghép đều giảm đúng `k`, nên thứ hạng giữa các cách ghép giữ nguyên.

Ví von: công ty tặng tài xế An một "voucher giảm 1 phút" cho mọi đơn. Tổng thời gian của mọi phương án đều giảm 1, nên phương án tốt nhất vẫn là phương án tốt nhất.

**Mục tiêu:** cứ trừ như vậy cho tới khi có đủ số **0** để ghép trọn bộ. Ô 0 nghĩa là "miễn phí" trong bảng đã biến đổi, nên một bộ ghép toàn số 0 chắc chắn là tối ưu.

### 3.2. Các bước

```
1. Với mỗi hàng: trừ đi giá trị nhỏ nhất của hàng
2. Với mỗi cột: trừ đi giá trị nhỏ nhất của cột
3. Phủ tất cả số 0 bằng ÍT đường kẻ (hàng/cột) nhất
     - Nếu số đường = n  → sang bước 5
4. Gọi k = số nhỏ nhất CHƯA bị phủ
     - Trừ k ở mọi ô chưa bị phủ
     - Cộng k ở mọi ô bị phủ HAI lần (giao điểm)
     → quay lại bước 3
5. Chọn n số 0 sao cho mỗi hàng, mỗi cột có đúng một → đáp án
```

### 3.3. Chạy tay trên ví dụ tài xế

**Bước 1: trừ theo hàng**

- An (min 1): `[1, 3, 8]` → `[0, 2, 7]`
- Bình (min 2): `[2, 9, 9]` → `[0, 7, 7]`
- Chi (min 3): `[6, 4, 3]` → `[3, 1, 0]`

**Bước 2: trừ theo cột** (cột B có min 1, các cột khác có min 0)

|          | A | B | C |
|----------|:-:|:-:|:-:|
| **An**   | 0 | 1 | 7 |
| **Bình** | 0 | 6 | 7 |
| **Chi**  | 3 | 0 | 0 |

**Bước 3: phủ số 0.** Chỉ cần 2 đường (cột A và hàng Chi). 2 < 3 nên chưa xong: An và Bình đang tranh nhau đơn A.

**Bước 4: tạo thêm số 0.** Số nhỏ nhất chưa bị phủ là 1. Trừ 1 ở các ô chưa phủ, cộng 1 ở giao điểm (Chi, A):

|          | A | B     | C |
|----------|:-:|:-----:|:-:|
| **An**   | 0 | **0** | 6 |
| **Bình** | 0 | 5     | 6 |
| **Chi**  | 4 | 0     | 0 |

Giờ cần 3 đường mới phủ hết số 0, nên dừng.

**Bước 5: ghép.** Bắt đầu từ hàng có ít số 0 nhất:

1. Bình chỉ có 0 ở cột A → **Bình – A**
2. An còn 0 ở cột B → **An – B**
3. Chi còn 0 ở cột C → **Chi – C**

Tra bảng gốc: 2 + 3 + 3 = **8** ✅

---

## 4. Các biến thể thực tế

| Tình huống                              | Cách xử lý                                                                 |
|-----------------------------------------|----------------------------------------------------------------------------|
| Số người ≠ số việc                      | Thêm hàng/cột "ảo" chi phí 0 cho bảng thành vuông                          |
| Muốn **tối đa hoá** (điểm, lợi nhuận)   | Đổi mỗi ô thành `max − giá trị`, rồi tối thiểu hoá                         |
| Cặp không được phép                     | Đặt chi phí = ∞ (một số rất lớn)                                           |
| Một bên nhận nhiều việc                 | Nhân bản thành nhiều hàng/cột ("ghế"), hoặc dùng min-cost flow             |

**Các thuật toán khác cho cùng bài toán:**

- **Auction Algorithm (Bertsekas):** mỗi người "trả giá" cho việc mình thích. Việc nào bị tranh nhiều thì "giá" tăng dần. Dễ chạy song song.
- **Min-Cost Flow:** mô hình hoá thành mạng luồng và tìm luồng rẻ nhất. Linh hoạt khi có sức chứa và nhiều ràng buộc.
- **Quy hoạch tuyến tính (LP):** ma trận ràng buộc là *totally unimodular*, nên giải LP thường vẫn ra nghiệm nguyên 0/1.

**Thư viện có sẵn:** `scipy.optimize.linear_sum_assignment` (Python), Google OR-Tools.

---

## 5. Ghép ổn định: thuật toán Gale-Shapley

### 5.1. Bài toán

Hai nhóm (ví dụ CV và JD), **mỗi bên có bảng xếp hạng riêng** về bên kia. Tìm một cách ghép **ổn định**, tức là **không có cặp "bỏ trốn" (blocking pair)**.

> **Cặp bỏ trốn:** một cặp (CV, JD) **chưa** được ghép với nhau, nhưng **cả hai** đều thích nhau hơn đối tác hiện tại. Hai bên có lý do để bỏ qua kết quả và tự đến với nhau.

### 5.2. Cơ chế: chấp nhận trì hoãn (Deferred Acceptance)

```
1. Mỗi CV nộp đơn vào JD mình thích nhất trong số chưa thử
2. Mỗi JD GIỮ TẠM những ứng viên tốt nhất (chưa chốt chính thức)
3. Có người tốt hơn nộp vào → JD loại người kém nhất trong danh sách giữ
   → người bị loại đi nộp tiếp nguyện vọng sau
4. Lặp đến khi không còn ai đi nộp → danh sách giữ tạm thành kết quả
```

### 5.3. Tính chất

- **Luôn tồn tại** một cách ghép ổn định, và thuật toán luôn tìm ra nó.
- Độ phức tạp khoảng **O(n·m)**, nhẹ hơn Hungarian.
- **Chỉ cần thứ hạng**, không cần điểm số.
- **Bên chủ động nộp có lợi hơn:**
  - CV nộp vào JD → kết quả tốt nhất có thể cho **ứng viên**
  - JD mời CV → kết quả tốt nhất có thể cho **nhà tuyển dụng**

  Đây là một **lựa chọn chính sách**, không chỉ là chi tiết kỹ thuật.

---

## 6. Hungarian và Gale-Shapley: cái nào là GAO?

**Hungarian thì có, Gale-Shapley thì không hẳn.**

Chữ quan trọng trong tên gọi là **"Global Optimization"**: có một **hàm mục tiêu chung** cho cả hệ thống, và mục tiêu là làm nó tốt nhất.

|                              | Hungarian                                      | Gale-Shapley                                         |
|------------------------------|------------------------------------------------|------------------------------------------------------|
| **Câu hỏi nó trả lời**       | Ghép thế nào để **tổng điểm** lớn nhất?        | Ghép thế nào để **không ai muốn phá** kết quả?       |
| **Hàm mục tiêu toàn cục**    | ✅ Có (tổng điểm)                              | ❌ Không (chỉ đảm bảo tính ổn định)                  |
| **Hình dung**                | Một **nhà quy hoạch** xếp từ trên xuống        | Một **thị trường**, kết quả là trạng thái cân bằng   |
| **Thuộc bài toán**           | **Global Assignment Optimization**             | **Stable Matching**                                  |
| **Đầu vào**                  | Ma trận điểm                                   | Hai bảng xếp hạng                                    |

**Hướng lai:** trong số các cách ghép ổn định, chọn cách có tổng điểm cao nhất. Đây là tối ưu toàn cục có ràng buộc ổn định, giải được bằng quy hoạch tuyến tính.

---

## 7. Áp dụng cho bài toán CV – JD

### 7.1. Bước 0: có thật sự cần phân công không?

Thuật toán phân công chỉ cần khi **tài nguyên là độc quyền**:

- Mỗi CV chỉ nhận **1 việc**
- Mỗi JD chỉ tuyển **x người**

Nếu chỉ cần **gợi ý** (mỗi JD xem top K CV, một CV có thể xuất hiện ở nhiều JD) thì **không cần** thuật toán phân công. Bảng xếp hạng đã là đáp án.

### 7.2. Bước 1: bạn có mấy ma trận điểm?

**Trường hợp A: cùng một điểm số.** Ví dụ `score(CV_i, JD_j)` là cosine similarity của embedding. Sắp xếp theo hàng ra "bảng của CV", theo cột ra "bảng của JD". Thực chất **chỉ có một ma trận `n × m`**.

**Trường hợp B: hai điểm khác nhau.**

- `S_jd[i][j]`: JD `j` đánh giá CV `i` đáp ứng yêu cầu tới đâu (kỹ năng, kinh nghiệm)
- `S_cv[i][j]`: CV `i` đánh giá JD `j` hợp mong muốn tới đâu (lương, địa điểm, ngành)

Gộp lại (cho Hungarian):

```
score = α · chuẩn_hoá(S_jd) + (1 − α) · chuẩn_hoá(S_cv)
```

- **Phải chuẩn hoá trước** (ví dụ min-max về [0, 1]) vì hai nguồn điểm thường khác thang đo.
- `α` là mức ưu tiên cho phía nhà tuyển dụng (ví dụ `α = 0.7` nghiêng về JD).
- Nếu chỉ có **thứ hạng**: đổi hạng sang điểm (hạng 1 → 1.0, hạng cuối → 0), hoặc dùng thẳng Gale-Shapley.

### 7.3. Bước 2: đưa ràng buộc vào ma trận

| Thực tế                          | Cách xử lý                                                             |
|----------------------------------|------------------------------------------------------------------------|
| n ≠ m                            | Ma trận chữ nhật vẫn giải được, hoặc thêm hàng/cột ảo                  |
| JD tuyển **x người**             | **Nhân bản cột** JD thành x "ghế" (xem mục 8)                          |
| Điểm quá thấp thì thà không tuyển | Đặt ô dưới ngưỡng = −∞ (cấm ghép)                                     |
| Cho phép CV không được ghép      | Thêm cột **"không ghép"** điểm 0, để CV không bị ép vào JD tệ          |

### 7.4. Ví dụ 1–1: Hungarian và Gale-Shapley cho kết quả khác nhau

|          | Backend | Data | Frontend |
|----------|:-------:|:----:|:--------:|
| **Lan**  | 90      | 85   | 40       |
| **Minh** | 88      | 50   | 45       |
| **Hoa**  | 60      | 80   | 75       |

| Thuật toán        | Kết quả                                                   | Tổng    | Người thấp nhất |
|-------------------|-----------------------------------------------------------|:-------:|:---------------:|
| **Hungarian**     | Minh → Backend (88), Lan → Data (85), Hoa → Frontend (75) | **248** | 75              |
| **Gale-Shapley**  | Lan → Backend (90), Hoa → Data (80), Minh → Frontend (45) | **215** | 45              |

Hungarian có tổng cao hơn, nhưng **Lan và Backend thích nhau nhất** (90 điểm, cả hai xếp nhau hạng 1). Đây là một **cặp bỏ trốn**: hai bên có thể bỏ qua kết quả và tự liên hệ với nhau.

---

## 8. JD tuyển x người

### Ví dụ: 4 CV, Backend tuyển 2, Data tuyển 1

|          | Backend (**x = 2**) | Data (**x = 1**) |
|----------|:-------------------:|:----------------:|
| **Lan**  | 90                  | 85               |
| **Minh** | 88                  | 40               |
| **Hoa**  | 75                  | 45               |
| **Tuấn** | 70                  | 50               |

Có 3 chỗ cho 4 người, nên 1 người sẽ không được ghép.

### 8.1. Hungarian: đổi "vị trí" thành "ghế"

Tách JD tuyển x người thành **x ghế giống hệt nhau**:

|          | Backend-ghế1 | Backend-ghế2 | Data-ghế1 |
|----------|:------------:|:------------:|:---------:|
| **Lan**  | 90           | 90           | 85        |
| **Minh** | 88           | 88           | 40        |
| **Hoa**  | 75           | 75           | 45        |
| **Tuấn** | 70           | 70           | 50        |

Mỗi CV ngồi tối đa 1 ghế, mỗi ghế tối đa 1 CV, tức là quay về bài toán 1–1. Chạy Hungarian rồi gộp các ghế lại theo JD.

Kích thước ma trận sau khi tách: `n × (x₁ + x₂ + … + xₘ)`.

**So sánh:**

| Cách          | Kết quả                                                         | Tổng    |
|---------------|-----------------------------------------------------------------|:-------:|
| Tham lam      | Lan, Minh → Backend; Tuấn → Data (chỉ 50)                       | 228     |
| **Hungarian** | Minh, Hoa → Backend; **Lan → Data**; Tuấn không được ghép       | **248** |

> **Ý chính:** Lan là tài nguyên **khan hiếm** của Data (người duy nhất hợp với Data), nhưng **không khan hiếm** với Backend. Nhìn toàn cục mới thấy được điều này.

### 8.2. Gale-Shapley: mỗi JD giữ "danh sách chờ" x chỗ

Biến thể này còn gọi là *Hospitals/Residents*. JD `j` giữ tạm tối đa `x_j` ứng viên tốt nhất và loại người kém nhất khi có người tốt hơn nộp vào.

Chạy với CV chủ động nộp (thứ hạng lấy từ bảng điểm):

- **Vòng 1:** cả 4 người đều thích Backend nhất nên cùng nộp vào. Backend giữ 2 người tốt nhất là **Lan, Minh**, loại Hoa và Tuấn.
- **Vòng 2:** Hoa và Tuấn nộp vào Data (1 chỗ). Data thích Tuấn (50) hơn Hoa (45), nên giữ **Tuấn**, loại Hoa.
- Hoa đã thử hết các JD nên không được ghép.

**Kết quả:** Lan, Minh → Backend; Tuấn → Data. **Tổng = 228.**

**Tại sao không chọn phương án 248?** Trong phương án đó Lan làm Data, nhưng Lan thích Backend hơn (90 > 85), và Backend cũng thích Lan hơn Hoa (90 > 75). Đó là một cặp bỏ trốn, nên Gale-Shapley không chấp nhận.

---

## 9. Chọn thuật toán nào?

|                    | Hungarian (GAO)                                        | Gale-Shapley (Stable)                                     |
|--------------------|--------------------------------------------------------|-----------------------------------------------------------|
| **Tối ưu cho**     | Tổng mức phù hợp của cả hệ thống                       | Không ai có lý do phá thoả thuận                          |
| **Hợp khi**        | Bạn **toàn quyền phân bổ**: điều chuyển nội bộ, xếp thực tập sinh, chia dự án | Hai bên **có quyền từ chối**: thị trường tuyển dụng mở, ứng viên có thể nhận offer khác |
| **Đầu vào**        | Ma trận điểm (cần gộp hai chiều)                       | Hai bảng xếp hạng (dùng trực tiếp)                        |
| **JD tuyển x người** | Tách thành x ghế                                     | Danh sách chờ x chỗ                                       |
| **Độ phức tạp**    | O(N³), với N = số ghế hoặc số CV                       | O(n·m)                                                    |
| **Rủi ro**         | Có thể có cặp bỏ trốn                                  | Tổng điểm có thể thấp hơn                                 |

---

## 10. Khi dữ liệu lớn

- **Vài nghìn CV/JD:** `linear_sum_assignment` của scipy chạy tốt trên ma trận dày.
- **Hàng chục nghìn trở lên:** ma trận dày quá nặng, nên **cắt bớt cạnh**. Mỗi CV chỉ giữ top K JD phù hợp nhất (ví dụ K = 50) để ma trận trở thành thưa, rồi giải bằng:
  - `scipy.sparse.csgraph.min_weight_full_bipartite_matching`
  - Min-cost flow của Google OR-Tools
- **Gale-Shapley** vốn nhẹ, chạy tốt với dữ liệu lớn. Cũng có thể giới hạn mỗi CV chỉ nộp top K nguyện vọng.

---

## 11. Tóm tắt

```
Đầu vào: n CV, m JD, JD j tuyển x_j người
         + bảng điểm / bảng xếp hạng hai chiều

HUNGARIAN (Global Assignment Optimization)
  1. Gộp điểm hai chiều thành 1 ma trận n × m (chuẩn hoá + trọng số α)
  2. Tách JD j thành x_j cột "ghế"  → ma trận n × (x_1 + ... + x_m)
  3. (tuỳ chọn) cấm ô dưới ngưỡng, thêm cột "không ghép"
  4. Chạy Hungarian (maximize) → gộp ghế về JD
  → Tổng phù hợp LỚN NHẤT, nhưng có thể có cặp "bỏ trốn"

GALE-SHAPLEY (Stable Matching)
  1. Dùng thẳng 2 bảng xếp hạng (không cần gộp điểm)
  2. CV nộp lần lượt theo nguyện vọng
  3. JD j giữ tạm x_j người tốt nhất, loại người kém nhất khi có người tốt hơn
  → KHÔNG AI muốn phá kết quả, nhưng tổng điểm có thể thấp hơn
```

**Một câu để nhớ:**

- **Hungarian** hỏi *"Cách ghép nào tốt nhất cho cả hệ thống?"*
- **Gale-Shapley** hỏi *"Có ai bất mãn đến mức muốn bỏ đi không?"*
