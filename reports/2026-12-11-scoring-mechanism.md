# Cơ chế chấm điểm CV–JD — Smart Recruit Match

| | |
|---|---|
| Ngày | 11/12/2026 |
| Phiên bản hệ thống | 0.45.0 |
| Phạm vi | Từ lúc CV và JD được đưa vào hệ thống đến khi có điểm phù hợp S_cv; tóm tắt phần sau (shortlist, S_final, phân bổ) |
| Nguồn | Code hiện tại là chuẩn. PRD › *Cơ chế chấm điểm* và CONTEXT D41–D46, D73 giải thích vì sao |
| Bộ luật đang dùng | `matching-rules/v1` + `language-cefr/v1` + `soft-skill-signals/v1`; prompt `cv_parser/v2`, `jd_analyzer/v2`, `matching/v1` |

## Tóm tắt

- **S_cv là tổng có trọng số của 5 tiêu chí** (thang 0–100): kỹ năng bắt buộc 40%, kỹ năng bổ trợ 15%, dự án/kinh nghiệm 20%, học vấn 15%, ngoại ngữ 10%. Code cộng điểm; LLM không bao giờ trả điểm tổng.
- **Code chấm 4 tiêu chí:** kỹ năng (gồm kỹ năng mềm), học vấn, ngoại ngữ, cùng với điều kiện cứng. **LLM chỉ chấm 1 tiêu chí** (dự án, rubric 0–4) và viết nhận xét.
- **Kỹ năng được chấm theo bằng chứng, không theo lời tự khai.** Chỉ ghi kỹ năng ở mục "Kỹ năng" thì đạt bậc T1, chưa đủ cho mức nào. Phải có dự án, kinh nghiệm hoặc chứng chỉ dùng kỹ năng đó mới đạt mức Cơ bản trở lên.
- **LLM dùng ở hai đầu vào:** CV Parser đọc CV thành hồ sơ có cấu trúc; JD Analyzer *đề xuất* yêu cầu của JD và HR xác nhận. Điểm chỉ tính trên hồ sơ đã được sinh viên xác nhận và yêu cầu đã được HR xác nhận.
- **Mỗi CV chỉ gửi LLM tối đa 10 JD** (`match_top_m`), chọn theo `skill_fit` do code tính, cộng thêm các JD sinh viên đã chọn làm nguyện vọng.
- **Đổi trọng số không cần gọi lại LLM:** mọi verdict được lưu, S_cv tính lại bằng code.

---

## 1. Toàn cảnh

```mermaid
flowchart TD
    CVF[File CV của sinh viên] --> CVP["CV Parser (LLM)<br/>→ hồ sơ có cấu trúc, che PII"]
    CVP --> SN1["Chuẩn hóa kỹ năng<br/>(code + embedding)"]
    SN1 --> SVX[Sinh viên xác nhận hồ sơ]
    JDF[Mô tả JD của doanh nghiệp] --> JDA["JD Analyzer (LLM)<br/>→ đề xuất yêu cầu"]
    JDA --> HRX[HR sửa và xác nhận yêu cầu<br/>Trung tâm duyệt JD]
    SVX --> PAIR
    HRX --> PAIR
    SR[(Hồ sơ học vụ:<br/>ngành, GPA)] --> PAIR
    PAIR["Mỗi cặp CV × JD (code)<br/>điều kiện cứng · verdict kỹ năng · ngoại ngữ · ngành · skill_fit"]
    PAIR --> TOP["Chọn top-M JD mỗi CV theo skill_fit<br/>+ JD đã chọn làm NV"]
    TOP --> MA["Matching Agent (LLM, batch)<br/>điểm dự án 0–4 + nhận xét"]
    MA --> SCV["Code tính S_cv = Σ wᵢ·sᵢ"]
    PAIR -->|cặp không gửi LLM| STORE
    SCV --> STORE[(core.match_results)]
    STORE --> SL["Shortlist gợi ý: đủ điều kiện cứng và S_cv ≥ θ_cv"]
    STORE --> SF["S_final = α·S_cv + β·S_test → phân bổ"]
```

| Bước | Ai làm | Kết quả |
|---|---|---|
| Đọc CV thành hồ sơ | LLM (CV Parser) | `profile`, `profile_masked` |
| Chuẩn hóa tên kỹ năng | Code + embedding (không LLM) | Kỹ năng gắn với danh mục |
| Đọc JD thành yêu cầu | LLM đề xuất, HR xác nhận | `requirements` |
| Điều kiện cứng | Code | `eligible`, `ineligible_reasons` |
| Verdict kỹ năng, ngoại ngữ, ngành | Code | `criteria` |
| Chọn cặp gửi LLM | Code (`skill_fit`, top-M) | Hành động cho từng cặp |
| Điểm dự án 0–4, nhận xét | LLM (Matching Agent) | `assessment` |
| Tính S_cv | Code | `scv`, `scv_breakdown` |

---

## 2. Phía CV: từ file đến hồ sơ năng lực

### 2.1. CV Parser

Code: [cv_parser/agent.py](../ai-service/app/agents/cv_parser/agent.py), prompt `cv_parser/v2`.

1. Đọc file từ MinIO, lấy phần chữ nhìn thấy được. Chữ ẩn bị bỏ và gắn cờ, vì có thể là chỉ dẫn chèn vào để lừa LLM.
2. PDF không có chữ (bản scan) được gửi nguyên file cho model đọc.
3. Email và số điện thoại được thay bằng mã (`[EMAIL_1]`, `[PHONE_1]`) **trước khi** gửi LLM. Văn bản CV nằm trong thẻ `<cv_document>`, được coi là dữ liệu, không phải chỉ dẫn.
4. Gọi LLM một lần, nhận JSON đúng schema `CvExtraction`. CV dài quá 30.000 ký tự bị cắt.
5. Code ghép lại thông tin liên lạc, rồi chuẩn hóa tên kỹ năng (mục 2.2).
6. Code tách thông tin cá nhân (`pii`: họ tên, email, SĐT, địa chỉ, ngày sinh, giới tính, quê quán, tôn giáo, hôn nhân, ảnh), dựng `profile_masked`, rồi kiểm lại không còn dữ liệu cá nhân nào sót.
7. Embed `profile_masked` vào `ai.embeddings`. Hiện bước chấm điểm chưa dùng vector này.

Sinh viên xem và sửa hồ sơ, rồi xác nhận. **Chỉ bản đã xác nhận được đem chấm.**

Hồ sơ (`profile_masked`) gồm:

| Mục | Trường dùng khi chấm |
|---|---|
| `summary` | Câu "sinh viên năm N" (năm học) |
| `education[]` | Mốc thời gian của mục đang học (năm học) |
| `skills[]` | Tên kỹ năng, tên chuẩn trong danh mục |
| `projects[]` | Tên, vai trò, mô tả, `technologies[]` |
| `experience[]` | Tổ chức, vị trí, mô tả, thời gian bắt đầu và kết thúc |
| `languages[]` | Ngôn ngữ và trình độ ("Tiếng Anh", "TOEIC 650") |
| `certificates[]` | Tên chứng chỉ |

### 2.2. Chuẩn hóa tên kỹ năng

Code: [skill_normalizer.py](../ai-service/app/embedding/skill_normalizer.py). Không dùng LLM.

**Khóa so khớp** `skillMatchKey`: chuẩn hóa NFKC, viết thường, bỏ khoảng trắng, dấu chấm, gạch ngang, gạch dưới, gạch chéo. Vì vậy "ReactJS", "React.js" và "react js" cùng một khóa. Ký tự `+` và `#` được giữ ("C++", "C#").

Mỗi tên kỹ năng của CV được xử lý theo thứ tự:

| Bước | Điều kiện | Kết quả |
|---|---|---|
| 1. ALIAS | Khóa trùng tên chuẩn hoặc alias trong danh mục | Gắn vào kỹ năng đó |
| 2. EMBEDDING | Cosine với kỹ năng gần nhất (bge-m3) ≥ `SKILL_MATCH_THRESHOLD` = 0,85 | Gắn vào kỹ năng đó |
| 3. NEW | Không đạt cả hai | Giữ tên gốc; vào hàng chờ cho ADMIN duyệt |

Danh mục (`core.skills`) có thêm ba lớp thông tin, do ADMIN quản lý (CONTEXT D42):
- **Vùng** (lĩnh vực công việc): Backend, Frontend, CSDL, Kỹ năng mềm… Chỉ dùng để hiện độ phủ, không vào điểm.
- **Họ** (kỹ năng thay được cho nhau): ví dụ `RELATIONAL_DB` gồm MySQL, PostgreSQL, SQL Server, Oracle.
- **Quan hệ kéo theo**: ví dụ Spring Boot ⇒ Java, Next.js ⇒ React ⇒ JavaScript.

### 2.3. Những gì về sinh viên được đem chấm

Code: [student-facts.ts](../apps/api/src/modules/matching/domain/student-facts.ts).

| Dữ kiện | Lấy từ | Dùng cho |
|---|---|---|
| Ngành | **Hồ sơ học vụ** (`core.students`), không lấy từ CV | Điều kiện cứng, điểm học vấn |
| GPA (thang 4) | **Hồ sơ học vụ**, không lấy từ CV | Điều kiện cứng, điểm học vấn |
| Năm học | Hồ sơ CV đã xác nhận (mục 2.4) | Điều kiện cứng |
| Ngoại ngữ, chứng chỉ | `languages[]` (kèm trình độ) và tên `certificates[]` | Điều kiện cứng, điểm ngoại ngữ |
| Bằng chứng kỹ năng | `skills`, `projects`, `experience`, `certificates` | Verdict kỹ năng |

Ngoài các dữ kiện này, không bước chấm nào đọc ảnh, giới tính, ngày sinh, quê quán, tôn giáo hay tình trạng hôn nhân (BR-03).

### 2.4. Năm học

Code: [year-of-study.ts](../apps/api/src/modules/matching/domain/year-of-study.ts) (CONTEXT D46).

1. Ưu tiên cụm "sinh viên năm N" trong phần giới thiệu hoặc mục học vấn. N viết bằng số hoặc chữ ("năm ba"); "năm cuối" bị bỏ qua vì không cho biết số.
2. Không có cụm đó thì lấy mục học vấn đang học: (năm học chứa ngày chốt nhận CV) − (năm bắt đầu) + 1, giới hạn trong 1–6. Năm học bắt đầu từ tháng 9, tính theo giờ Việt Nam.
3. Không đọc được thì để trống, và điều kiện cứng về năm học (nếu JD có) báo `YEAR_MISSING`.

"Hiện tại" luôn là ngày chốt nhận CV của đợt (`intake_end`), không phải đồng hồ máy chủ, nên chạy lại bao nhiêu lần cũng ra cùng kết quả.

---

## 3. Phía JD: từ mô tả đến yêu cầu chuẩn hóa

### 3.1. JD Analyzer đề xuất, HR xác nhận

Code: [jd_analyzer/agent.py](../ai-service/app/agents/jd_analyzer/agent.py), prompt `jd_analyzer/v2`, schema [contracts/jd.ts](../packages/shared/contracts/jd.ts).

LLM đọc mô tả JD (và file đính kèm, cắt ở 30.000 ký tự), rồi đề xuất:

| Trường | Nội dung |
|---|---|
| `must_have` | Kỹ năng bắt buộc ("yêu cầu", "cần có"…), ít nhất 1, tối đa 30 |
| `nice_to_have` | Kỹ năng ưu tiên ("là lợi thế"…), tối đa 30; không trùng nhóm bắt buộc |
| `hard_conditions.majors` | Ngành được nhận; rỗng nghĩa là nhận mọi ngành |
| `hard_conditions.min_study_year` | Năm học tối thiểu (1–6); "năm cuối" để trống |
| `hard_conditions.min_gpa` | GPA tối thiểu thang 4; JD ghi thang 10 thì để trống, không quy đổi |
| `hard_conditions.required_languages` | Ngoại ngữ bắt buộc kèm mức ("Tiếng Anh (TOEIC 550)") |
| `preferred_languages` | Ngoại ngữ ưu tiên; một ngôn ngữ chỉ nằm ở một trong hai danh sách |
| `position_group` | BACKEND, FRONTEND, MOBILE, DATA_AI, TESTER_QA, BA, DEVOPS, OTHER |

Mỗi kỹ năng có thêm:

- **Mức** (`level`), được định nghĩa bằng bằng chứng mà CV phải có. Cùng một định nghĩa dùng ở prompt, form của HR và code:

  | Mức | CV cần có |
  |---|---|
  | BASIC (Cơ bản) | Dùng trong ít nhất 1 dự án, kinh nghiệm hoặc chứng chỉ |
  | INTERMEDIATE (Khá) | Dùng trong ít nhất 2 dự án hoặc kinh nghiệm |
  | ADVANCED (Thành thạo) | Ít nhất 6 tháng kinh nghiệm làm việc hoặc thực tập dùng kỹ năng đó |

  JD không ghi mức thì mặc định BASIC, vì đây là vị trí thực tập.
- **Trọng số** (`weight`): độ quan trọng *trong nhóm của nó*. LLM đề xuất số nguyên 1–5; HR sửa được thành bất kỳ số nào lớn hơn 0 và không quá 10. Trọng số chỉ có nghĩa tương đối giữa các kỹ năng cùng nhóm.
- **Kỹ năng mềm** được viết dưới một trong 13 tên chuẩn: Communication, Teamwork, Problem Solving, Time Management, Presentation, Critical Thinking, Leadership, Self-learning, Proactiveness, Responsibility, Adaptability, Stress Tolerance, Attention to Detail. Các phẩm chất khác (vui vẻ, trung thực…) bị bỏ.

Tên kỹ năng được gắn vào danh mục như ở mục 2.2. Tên chưa có trong danh mục được giữ nguyên và báo cho ADMIN.

**HR xem, sửa và xác nhận** yêu cầu, sau đó Trung tâm duyệt JD. Chấm điểm luôn dùng yêu cầu đã xác nhận của phiên bản JD hiện tại; sửa JD thì có phiên bản mới, và các cặp với phiên bản mới được chấm lại.

---

## 4. Chấm một cặp CV × JD

Code chính: [judge-pair.ts](../apps/api/src/modules/matching/domain/judge-pair.ts). Mọi bước trong mục này là hàm thuần TypeScript, không gọi LLM, trừ mục 4.8.

### 4.1. Điều kiện cứng

Code: [hard-filter.ts](../apps/api/src/modules/matching/domain/hard-filter.ts).

| Điều kiện của JD | Trượt khi | Mã lý do |
|---|---|---|
| `majors` không rỗng | SV chưa có ngành | `MAJOR_MISSING` |
| | Ngành của SV không nằm trong danh sách (bỏ qua hoa thường, khoảng trắng hai đầu) | `MAJOR_NOT_ALLOWED` |
| `min_study_year` | Không đọc được năm học | `YEAR_MISSING` |
| | Năm học < mức tối thiểu | `YEAR_BELOW_MIN` |
| `min_gpa` | Không có GPA | `GPA_MISSING` |
| | GPA < mức tối thiểu (so số nguyên ×100) | `GPA_BELOW_MIN` |
| Mỗi `required_languages` | Không đạt (luật ở mục 4.5) | `LANGUAGE_NOT_MET`, mỗi ngôn ngữ một lý do |

Điều kiện JD không ghi thì luôn đạt.

**Sau CONTEXT D73 (07/12/2026):** trượt điều kiện cứng **không còn chặn** sinh viên. Sinh viên vẫn được chọn JD đó làm nguyện vọng, và phân bổ không loại cặp vì lý do này. Code vẫn tính đủ verdict cho mọi cặp, kể cả cặp trượt. Điều kiện cứng chỉ còn tác dụng ở hai chỗ: cặp trượt không được dành chỗ trong top-M, và không vào shortlist gợi ý.

### 4.2. Tìm bằng chứng kỹ năng trong CV

Code: [skill-evidence.ts](../apps/api/src/modules/matching/domain/skill-evidence.ts), hằng số ở [matching-rules.ts](../apps/api/src/modules/matching/domain/matching-rules.ts).

Code đọc `profile_masked` và ghi lại mỗi mục CV nhắc tới kỹ năng nào. **Một mục CV (một dự án, một kinh nghiệm, một chứng chỉ) là một nguồn**, dù nó nhắc kỹ năng bao nhiêu lần.

| Chỗ tìm | Cách tìm |
|---|---|
| Mục kỹ năng | Theo tên chuẩn đã gắn ở mục 2.2, hoặc theo khóa của tên |
| Công nghệ của dự án (`technologies`) | Từng mục nguyên vẹn; không khớp thì quét như văn bản |
| Tên, vai trò, mô tả của dự án | Quét văn bản tự do |
| Vị trí, mô tả của kinh nghiệm | Quét văn bản tự do |
| Tên chứng chỉ | Quét văn bản tự do |

**Quét văn bản tự do** là so các cụm 1–8 từ liên tiếp (ưu tiên cụm dài nhất, từ trái sang) với khóa của tên và alias trong danh mục. Vì vậy "React Native" không bị tính thêm là "React". Một cụm không vượt qua dấu phẩy, ngoặc, cuối câu hay xuống dòng.

Có ba chặn để tránh khớp nhầm:
- Khóa ngắn hơn 3 ký tự không khớp trong văn bản tự do.
- Khóa trùng từ thông dụng (`go`, `r`, `c`, `spring`, `excel`, `word`, `rest`, `node`, `oracle`, `statistics`… — danh sách `COMMON_WORD_KEYS`) chỉ khớp ở mục kỹ năng và công nghệ của dự án. Nhờ vậy "học kỳ Spring 2024" hay "Microsoft Word" không thành bằng chứng.
- Kỹ năng mềm không bao giờ khớp trong văn bản tự do: chữ "làm việc nhóm" trong một đoạn mô tả không phải bằng chứng. Bằng chứng của kỹ năng mềm là *tín hiệu* (mục 4.3).

**Quan hệ kéo theo cũng là bằng chứng:** dự án dùng Spring Boot là một nguồn cho Java (Spring Boot ⇒ Java).

### 4.3. Bậc bằng chứng T0–T4

| Bậc | Điều kiện (code, `matching-rules/v1`) |
|---|---|
| T0 | CV không nhắc tới |
| T1 Đã nêu | Chỉ có ở mục kỹ năng |
| T2 Đã dùng | Có ít nhất 1 dự án, kinh nghiệm hoặc chứng chỉ |
| T3 Dùng nhiều | Có ít nhất 2 dự án hoặc kinh nghiệm (chứng chỉ không tính) |
| T4 Thành thạo | Các mục **kinh nghiệm** dùng kỹ năng đó cộng lại ≥ 6 tháng |

Cách đếm tháng ([period.ts](../apps/api/src/modules/matching/domain/period.ts)):
- Chỉ mục kinh nghiệm góp tháng; dự án học tập thì không.
- Tính cả tháng đầu và tháng cuối (06/2024 – 08/2024 là 3 tháng). Các khoảng chồng nhau chỉ tính một lần.
- "Hiện tại" là tháng của ngày chốt nhận CV.
- Năm không có tháng ("2023") được hiểu là tháng 6 năm đó.
- Mục thiếu ngày vẫn là một nguồn, chỉ không góp tháng.

**Kỹ năng mềm** ([soft-skill-signals.ts](../apps/api/src/modules/matching/domain/soft-skill-signals.ts), `soft-skill-signals/v1`):
- Tự khai ở mục kỹ năng: T1.
- Tín hiệu trong 1, 2, từ 3 mục CV khác nhau: lần lượt T2, T3, T4.
- Tín hiệu được tìm ở vai trò, vị trí, mô tả và tên chứng chỉ. Ví dụ: "trưởng nhóm", "chủ nhiệm CLB" là tín hiệu Lãnh đạo; "hackathon", "Olympic tin học" là tín hiệu Giải quyết vấn đề. Cụm có thể là tên tính năng của sản phẩm (như "hỗ trợ khách hàng") chỉ được tính khi nằm trong kinh nghiệm làm việc.

**Kỹ năng ngoài danh mục** chỉ được tìm theo khóa, ở mục kỹ năng và công nghệ của dự án. Nó không có quan hệ kéo theo hay họ, và không thể đạt T4.

### 4.4. Verdict từng kỹ năng của JD

Code: [skill-match.ts](../apps/api/src/modules/matching/domain/skill-match.ts).

Bậc cần có để **Đáp ứng** (MET): BASIC cần T2, INTERMEDIATE cần T3, ADVANCED cần T4.

Luật xét theo thứ tự:

| # | Trường hợp | Verdict | `match_kind` |
|---|---|---|---|
| 1 | CV nhắc chính kỹ năng đó | Bậc đủ → MET; từ T1 nhưng chưa đủ → PARTIAL | `EXACT` |
| 2 | CV không nhắc trực tiếp, nhưng có kỹ năng kéo theo nó | Như trên, theo bậc gộp | `IMPLIED` (ghi `via`) |
| 3 | Không có, nhưng một kỹ năng **cùng họ** đạt ≥ T2 | PARTIAL | `FAMILY` (ghi `via`) |
| 4 | Còn lại | NOT_MET | `NONE` |

Một số quy tắc đi kèm:
- Ngoại ngữ không thay được cho nhau qua họ: tiếng Anh không thay tiếng Nhật.
- Verdict kèm **bằng chứng** chép nguyên từ CV, nguồn mạnh trước (kinh nghiệm → dự án → chứng chỉ → mục kỹ năng), dài tối đa 1.000 ký tự. Ví dụ: `Dự án 'Quản lý thư viện' – Java, Spring Boot`. Vì chép từ CV nên bằng chứng luôn có thật (Nguyên tắc 5).
- Verdict không có bằng chứng bị tính như NOT_MET khi cộng điểm.
- Code cũng liệt kê **khoảng trống** (`gaps`): các kỹ năng PARTIAL hoặc NOT_MET, nhóm bắt buộc trước.
- Code cũng tính **độ phủ theo vùng** (`zones`), chỉ để hiện cho người xem, không vào điểm.

### 4.5. Ngoại ngữ

Code: [language-requirement.ts](../apps/api/src/modules/matching/domain/language-requirement.ts), [language-score.ts](../apps/api/src/modules/matching/domain/language-score.ts), bảng CEFR ở [language-cefr.ts](../apps/api/src/modules/matching/domain/language-cefr.ts) (`language-cefr/v1`, nguồn đọc ngày 03/11/2026).

| Chứng chỉ | A1 | A2 | B1 | B2 | C1 | C2 |
|---|---|---|---|---|---|---|
| TOEIC (Nghe + Đọc) | 120 | 225 | 550 | 785 | 945 | – |
| IELTS | – | – | 4.0 | 5.5 | 7.0 | 8.5 |
| TOEFL iBT 0–120 | 0 | 24 | 44 | 72 | 95 | 114 |
| TOEFL iBT band 1–6 | 1 | 2 | 3 | 4 | 5 | 6 |
| TOEFL ITP | – | 343 | 433 | 543 | 627 | – |
| VSTEP / CEFR | bậc 1 | 2 | 3 | 4 | 5 | 6 |

**So một yêu cầu với một mục của SV:**
- Cùng loại chứng chỉ thì so điểm gốc.
- Khác loại thì so bậc CEFR, và chỉ khi cả hai phía cùng nói về một ngôn ngữ. Nhờ vậy "Giấy phép lái xe B2" không bao giờ đạt "TOEIC 550".
- JLPT, TOPIK, HSK không có bảng CEFR, nên chỉ so với cùng loại.
- Yêu cầu chỉ ghi tên ngôn ngữ (không ghi chứng chỉ): SV có ghi ngôn ngữ đó là đạt.
- Yêu cầu nối bằng "và" thì lấy mức thấp nhất của các phần; nối bằng "hoặc" thì đạt một phần là đủ.

**Verdict từng mục yêu cầu:**

| Loại | MET | PARTIAL |
|---|---|---|
| Bắt buộc | Đạt hoặc vượt | Không có: hoặc đạt, hoặc trượt điều kiện cứng |
| Ưu tiên | Đạt hoặc vượt | Thiếu không quá 1 bậc CEFR (JLPT/TOPIK/HSK: 1 cấp), hoặc có ghi ngôn ngữ mà không kèm chứng chỉ |

**Verdict cả tiêu chí:** lấy trung bình các mục (MET = 1, PARTIAL = 0,5). Trung bình ≥ 0,75 là MET, ≥ 0,25 là PARTIAL, còn lại là NOT_MET. JD không có ngoại ngữ nào thì tiêu chí **rỗng** và trọng số của nó được chia lại (mục 4.9).

### 4.6. Mức khớp ngành

Code: [major-match.ts](../apps/api/src/modules/matching/domain/major-match.ts), bảng ở [majors.ts](../packages/shared/schemas/majors.ts).

- JD có danh sách ngành: **EXACT** (xem lưu ý ở mục 7).
- JD không nêu ngành: quy ngành của SV về 1 trong 7 nhóm (phần mềm, hệ thống thông tin, mạng và an toàn thông tin, dữ liệu và AI, toán, điện tử, kinh tế), rồi tra bảng theo nhóm vị trí của JD:

| Nhóm vị trí | Đúng ngành (EXACT) | Ngành gần (RELATED) |
|---|---|---|
| BACKEND, FRONTEND, MOBILE | Phần mềm | HTTT, mạng & ATTT, dữ liệu & AI, toán, điện tử |
| DATA_AI | Dữ liệu & AI, phần mềm | Toán, HTTT |
| TESTER_QA | Phần mềm, HTTT | Mạng & ATTT, dữ liệu & AI, toán, điện tử |
| BA | HTTT | Phần mềm, kinh tế |
| DEVOPS | Phần mềm, mạng & ATTT | HTTT, điện tử |
| OTHER | – | Mọi nhóm trừ kinh tế |

- Nhóm không có trong hàng của vị trí: **OTHER**.
- Ngành không nhận ra được, hoặc SV chưa có ngành: **OTHER**, kèm cờ `major_unrecognized` để Trung tâm kiểm.

### 4.7. `skill_fit` và chọn cặp gửi LLM

Code: [skill-fit.ts](../apps/api/src/modules/matching/domain/skill-fit.ts), [match-plan.ts](../apps/api/src/modules/matching/domain/match-plan.ts).

**`skill_fit`** là điểm hai nhóm kỹ năng, tính như trong S_cv, với trọng số của hai nhóm co lại để tổng bằng 1:

```
skill_fit = (0,40 · s_bắt_buộc + 0,15 · s_bổ_trợ) / (0,40 + 0,15)
```

Nhóm bổ trợ rỗng thì `skill_fit` = `s_bắt_buộc`.

**Top-M:** với mỗi CV, xếp các JD **đủ điều kiện cứng** theo `skill_fit` giảm dần; bằng nhau thì `jd_id` nhỏ trước. M JD đầu tiên (mặc định `match_top_m` = 10, tối đa 50) được gửi Matching Agent. Mỗi cặp nhận một hành động:

| Hành động | Khi nào |
|---|---|
| `CACHED` | Đã chấm với đúng phiên bản CV, JD, bộ luật và prompt; giữ nguyên |
| `INELIGIBLE` | Trượt điều kiện cứng và SV không chọn; lưu verdict và lý do |
| `SKIPPED` | Ngoài top-M và SV không chọn; lưu verdict, không gửi LLM, chưa có S_cv |
| `REVIEW` | LLM từ chối 2 lần; cán bộ xem, lượt sau không gửi lại |
| `SEND` | Trong top-M, **hoặc** SV đã chọn làm nguyện vọng (CONTEXT D73) |

Cặp SV đã chọn luôn được gửi, dù nằm ngoài top-M hay trượt điều kiện cứng, và không chiếm chỗ trong top-M. Có một tác vụ quét chạy trong pha chọn nguyện vọng và pha test, để chấm bổ sung các nguyện vọng chưa có S_cv.

### 4.8. Matching Agent: điểm dự án (phần LLM duy nhất trong S_cv)

Code: [matching/agent.py](../ai-service/app/agents/matching/agent.py), prompt [matching/v1.md](../ai-service/app/prompts/matching/v1.md).

**Đầu vào** chỉ gồm: yêu cầu JD đã xác nhận, `profile_masked` của SV, và bảng verdict của code. Prompt bảo LLM coi các verdict đó là đã chốt và không chấm lại kỹ năng.

**Rubric `project_relevance.score_0_4`:**

| Điểm | Ý nghĩa |
|---|---|
| 0 | Không có dự án/kinh nghiệm, hoặc không liên quan |
| 1 | Liên quan lỏng, ví dụ bài tập nhỏ ở lĩnh vực lân cận |
| 2 | Có liên quan, làm ở mức cơ bản hoặc một phần nhỏ |
| 3 | Dự án hoặc công việc gần với vị trí, SV tự làm phần đáng kể |
| 4 | Nhiều dự án như vậy, hoặc một dự án có kết quả rõ: người dùng thật, đã triển khai, số đo, làm ở công ty |

LLM cân ba yếu tố: mức gần với lĩnh vực và công việc hằng ngày, vai trò của SV, độ phức tạp và kết quả. LLM được dặn không cộng điểm cho kỹ năng, vì kỹ năng đã được tính ở tiêu chí riêng.

LLM trả thêm `reason`, tối đa 5 trích dẫn `evidence` chép nguyên từ CV, `strengths`, `suggestions`, `summary` (tiếng Việt). Các phần chữ này chỉ để giải thích, không vào điểm.

**Kiểm trích dẫn** ([evidence.py](../ai-service/app/agents/matching/evidence.py)): mỗi trích dẫn được chuẩn hóa (NFC, chữ thường, gộp khoảng trắng), rồi so với văn bản CV đã che PII cộng các chuỗi của `profile_masked` bằng RapidFuzz `partial_ratio`. Từ 85 trở lên là khớp. Kết quả lưu ở `evidence_check`, nhưng **hiện chưa hạ điểm** khi trích dẫn không khớp (ngoại lệ tạm của Nguyên tắc 5, CONTEXT D46; mục 7).

**Cách chạy:**
- Gửi theo lô qua Batch API của Gemini hoặc Claude: rẻ hơn 50%, có thể mất tới 24–48 giờ.
- Yêu cầu JD đặt ở block `shared` của prompt để dùng cache.
- Phiên bản prompt được ghim theo đợt. Model và phiên bản prompt lưu kèm kết quả.
- LLM từ chối thì gửi lại một lần; vẫn từ chối thì cặp có cờ `needs_review`.

### 4.9. Công thức S_cv

Code: [scv.ts](../apps/api/src/modules/matching/domain/scv.ts).

```
S_cv = Σ wᵢ · sᵢ / Σ wᵢ        (chỉ tính các tiêu chí không rỗng; mỗi sᵢ trên thang 0–100)
```

| Tiêu chí | Trọng số mặc định | sᵢ |
|---|---:|---|
| Kỹ năng bắt buộc | 0,40 | `100 · Σ(w_k · h_k) / (2 · Σ w_k)`, với w_k là trọng số kỹ năng, h_k = 2 (MET), 1 (PARTIAL), 0 (NOT_MET hoặc không có bằng chứng) |
| Kỹ năng bổ trợ | 0,15 | Như trên; **rỗng** nếu JD không có kỹ năng bổ trợ |
| Dự án / kinh nghiệm | 0,20 | `score_0_4 × 25` (do LLM chấm) |
| Học vấn | 0,15 | `0,6 × ngành + 0,4 × GPA × 25`; ngành EXACT = 100, RELATED = 60, OTHER = 20; **không có GPA thì phần GPA = 0** |
| Ngoại ngữ | 0,10 | MET = 100, PARTIAL = 50, NOT_MET = 0; **rỗng** nếu JD không có ngoại ngữ nào |

Chi tiết tính toán:
- **Tiêu chí rỗng chia lại trọng số theo tỷ lệ** (CONTEXT D41). Ví dụ JD không có ngoại ngữ: còn 0,90 trọng số, nên kỹ năng bắt buộc thực chất chiếm 0,40 / 0,90 = 44,4%.
- Kỹ năng xuất hiện ở cả hai nhóm verdict thì lấy verdict thấp hơn. Kỹ năng JD không liệt kê thì bị bỏ qua, nên LLM không thể thêm hay đổi kỹ năng.
- Tính bằng **phân số chính xác** (bigint), chỉ làm tròn half-up **một lần** ở cuối. Kết quả lưu dạng số nguyên ×100 (0–10.000), nên không bao giờ lệch do làm tròn số thực.
- Trọng số do Trung tâm đặt trong cấu hình đợt, tổng phải bằng 1. Đổi trọng số trong pha nhận CV thì mọi S_cv được tính lại bằng code ([recompute-scv.ts](../apps/api/src/modules/matching/application/recompute-scv.ts)), không gọi LLM.
- Mỗi cặp lưu `scv_breakdown`: điểm, trọng số gốc, trọng số thực sau khi chia lại, và phần đóng góp của từng tiêu chí. Giao diện dùng bảng này để giải thích điểm.

### 4.10. Ví dụ tính đầy đủ

**JD** "Thực tập Backend". Nhóm vị trí BACKEND, không có điều kiện cứng.

| Nhóm | Kỹ năng | Mức | Trọng số |
|---|---|---|---:|
| Bắt buộc | Java | INTERMEDIATE | 5 |
| Bắt buộc | Spring Boot | BASIC | 4 |
| Bắt buộc | PostgreSQL | BASIC | 3 |
| Bổ trợ | Docker | BASIC | 2 |
| Bổ trợ | Teamwork | BASIC | 1 |

Ngoại ngữ ưu tiên: "Tiếng Anh (TOEIC 550)".

**Sinh viên:**
- Ngành Kỹ thuật phần mềm, GPA 3,2 (hồ sơ học vụ).
- Mục kỹ năng: Java, Spring Boot, MySQL, Git, Làm việc nhóm.
- Dự án 1 "Quản lý thư viện": Java, Spring Boot, MySQL. Dự án 2 "Đặt vé xe": Java.
- Chưa có kinh nghiệm làm việc. Tiếng Anh TOEIC 500.
- Matching Agent chấm dự án 3/4.

Giả sử danh mục có họ `RELATIONAL_DB` = {MySQL, PostgreSQL} và "Làm việc nhóm" là alias của Teamwork.

| Kỹ năng | Bằng chứng | Bậc | Verdict | h |
|---|---|---|---|---:|
| Java (INTERMEDIATE) | Mục kỹ năng + 2 dự án | T3 | MET, `EXACT` | 2 |
| Spring Boot (BASIC) | Mục kỹ năng + dự án 1 | T2 | MET, `EXACT` | 2 |
| PostgreSQL (BASIC) | Không có; MySQL cùng họ đạt T2 | – | PARTIAL, `FAMILY` qua MySQL | 1 |
| Docker (BASIC) | Không có | T0 | NOT_MET | 0 |
| Teamwork (BASIC) | Chỉ tự khai, không có tín hiệu | T1 | PARTIAL, `EXACT` | 1 |

Điểm từng tiêu chí:
- Bắt buộc = 100 × (5·2 + 4·2 + 3·1) / (2 × 12) = **87,50**
- Bổ trợ = 100 × (2·0 + 1·1) / (2 × 3) = **16,67**
- Dự án = 3 × 25 = **75**
- Học vấn: ngành phần mềm với BACKEND là EXACT (100); GPA 3,2 × 25 = 80. Vậy 0,6 × 100 + 0,4 × 80 = **92**
- Ngoại ngữ: TOEIC 500 là A2, yêu cầu 550 là B1, thiếu 1 bậc với yêu cầu ưu tiên nên PARTIAL. Trung bình 0,5 ≥ 0,25 nên tiêu chí là PARTIAL = **50**

Kết quả:
```
S_cv = 0,40·87,50 + 0,15·16,67 + 0,20·75 + 0,15·92 + 0,10·50
     = 35 + 2,5 + 15 + 13,8 + 5 = 71,30        (lưu 7130)

skill_fit = (35 + 2,5) / 0,55 = 68,18           (lưu 6818)
```

Nếu JD **không có ngoại ngữ**, tiêu chí ngoại ngữ rỗng: S_cv = (35 + 2,5 + 15 + 13,8) / 0,90 = **73,67**.

---

## 5. Sau S_cv

| Bước | Quy tắc | Code |
|---|---|---|
| Shortlist gợi ý | Đủ điều kiện cứng **và** S_cv ≥ θ_cv (mặc định 50), xếp S_cv giảm dần | [shortlist.ts](../apps/api/src/modules/matching/domain/shortlist.ts) |
| Chọn nguyện vọng | Tối đa N_NV = 3, ở **mọi** JD đang tuyển; JD dưới ngưỡng hoặc trượt điều kiện cứng chỉ bị cảnh báo (CONTEXT D73) | `preferences` |
| Mức cạnh tranh | Số nguyện vọng / chỉ tiêu → LOW / MEDIUM / HIGH, do code tính | [competition.ts](../apps/api/src/modules/matching/domain/competition.ts) |
| Điểm tổng hợp | `S_final = α·S_cv + β·S_test`, α = 0,4, β = 0,6, làm tròn half-up | [scoring.ts](../apps/api/src/modules/assessment/domain/scoring.ts) |
| Vào phân bổ | Đã làm test và S_test ≥ θ_test (mặc định 40). Điều kiện cứng và θ_cv không còn chặn (D73) | [eligibility.ts](../apps/api/src/modules/allocation/domain/eligibility.ts) |
| Phá hòa khi JD xếp SV | Không bị hạ ưu tiên (BR-16) → S_final → S_test → S_cv → GPA (thiếu GPA xếp sau) → nộp sớm hơn → mã SV | [compare.ts](../apps/api/src/modules/allocation/domain/compare.ts) |

Ví dụ tiếp mục 4.10: S_test = 68,00 thì S_final = 0,4 × 71,30 + 0,6 × 68,00 = **69,32**.

Chỉ số tin cậy CV (US-4.8) chỉ để cán bộ xem, không vào S_test hay S_final.

---

## 6. Truy vết và tái lập

- Mỗi cặp lưu trong `core.match_results`:
  - dữ kiện đã đọc (`facts`: ngành, năm học, GPA, ngoại ngữ);
  - verdict của code, phần trả lời của LLM (`assessment`), `evidence_check`, `scv_breakdown`;
  - `rules_version`, `prompt_version`, `model`.
- Bộ luật có phiên bản: `matching-rules/v1` (bậc, n-gram, từ thông dụng, ngưỡng ngoại ngữ), `language-cefr/v1`, `soft-skill-signals/v1`. Đổi bất kỳ ngưỡng nào thì lên phiên bản mới và tạo dòng mới, nên điểm cũ luôn giải thích được bằng đúng bộ luật đã sinh ra nó.
- Cặp chỉ được chấm lại khi CV, JD, bộ luật hoặc prompt có phiên bản mới.
- Mọi so sánh điểm dùng số nguyên ×100 (Nguyên tắc 9). Mọi thứ tự đều có khóa phá hòa cố định (`jd_id`, mã SV), nên cùng đầu vào luôn cho cùng kết quả.

---

## 7. Điểm cần lưu ý

1. **Điểm dự án chưa bị hạ khi trích dẫn không khớp CV** (CONTEXT D46). Đây là ngoại lệ tạm của Nguyên tắc 5. Code đã kiểm và lưu `evidence_check`; quyết định có hạ điểm không chờ số đo của bộ đánh giá (US-6.3) trên dữ liệu thật.
2. **Cặp trượt điều kiện ngành vẫn được tính "đúng ngành".** [major-match.ts](../apps/api/src/modules/matching/domain/major-match.ts) trả EXACT mỗi khi JD có danh sách ngành, vì hàm được viết với giả định cặp đã qua điều kiện cứng. Từ CONTEXT D73, cặp trượt (`MAJOR_NOT_ALLOWED`, `MAJOR_MISSING`) vẫn được chấm nếu SV chọn, nên SV khác ngành vẫn nhận 100 điểm ngành. Chênh lệch tới khoảng 7,2 điểm S_cv: (100 − 20) × 0,6 × 0,15, và hơn một chút khi JD có tiêu chí rỗng. Test hiện chỉ có ca trượt GPA ([judge-pair.spec.ts](../apps/api/src/modules/matching/domain/__tests__/judge-pair.spec.ts)). Đề xuất: với cặp trượt điều kiện ngành, tính mức khớp ngành theo bảng nhóm vị trí hoặc cho OTHER. Đây là thay đổi luật, cần chốt trước khi sửa.
3. **Thiếu GPA thì phần GPA tính 0**, không chia lại trọng số như tiêu chí rỗng. Học vấn khi đó tối đa 60, tức S_cv mất tới khoảng 6 điểm: 100 × 0,4 × 0,15, hơn một chút khi JD có tiêu chí rỗng. Đây là lựa chọn có chủ ý trong code; nên ghi rõ trong báo cáo vì nó khác cách xử lý tiêu chí rỗng.
4. **Trọng số mặc định (40/15/20/15/10) là số chọn tay theo PRD.** Chưa có số đo nào so xếp hạng của hệ thống với người chấm (bộ `rank-001` của evals mới có dữ liệu tổng hợp). Sau đợt demo, nên đo mức đóng góp thực tế của từng tiêu chí: tiêu chí gần như không đổi giữa các SV chỉ cộng một hằng số.
5. **Độ phủ của danh mục kỹ năng quyết định chất lượng top-M.** Seed ban đầu có khoảng 150 kỹ năng, chủ yếu IT. Kỹ năng của JD nằm ngoài danh mục chỉ khớp theo khóa, không có quan hệ kéo theo hay họ. Nếu một JD hợp bị đánh giá thấp vì thiếu từ đồng nghĩa, nó có thể rơi khỏi top-M trước khi LLM kịp xem.
