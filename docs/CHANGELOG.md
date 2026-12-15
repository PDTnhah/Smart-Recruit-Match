# Changelog

Lịch sử phát hành của Smart Recruit Match. Mỗi commit ship code tăng `VERSION` và thêm một mục ở đây trong cùng commit (RULE-1); mục mới nhất ở trên cùng. Commit chỉ sửa tài liệu ghi vào `[Unreleased]` và không tăng version.

## [Unreleased]

### Changed
- **Thiết kế khớp kỹ năng CV–JD bằng code** ([CONTEXT D42](CONTEXT.md)), chỉ có tài liệu, chưa có code:
  - code chấm kỹ năng (cả kỹ năng mềm), ngoại ngữ và mức khớp ngành; Matching Agent chỉ chấm tiêu chí dự án và viết nhận xét;
  - danh mục kỹ năng có vùng, họ và quan hệ kéo theo; bậc bằng chứng T0–T4;
  - chứng chỉ ngoại ngữ khác loại quy về CEFR theo bảng của tổ chức thi;
  - lọc top-M theo `skill_fit`.
- Tài liệu cập nhật: PRD (GĐ1, GĐ3, *S_cv*, FR-39, FR-40, Glossary), ARCHITECTURE (pipeline Matching, bảng, AD-15), EPIC-2, EPIC-3, lộ trình, AGENTS (Nguyên tắc 2, 5).
- Story mới: US-2.7, US-3.5, US-3.6. *Story refresh* cho US-3.2, US-3.3, US-6.3.

---

## [0.46.0] — 2026-12-15 — Phân bổ bằng tối ưu phân công toàn cục, chọn theo đợt — v0.46.0

US-5.9 (FR-26, FR-27, NFR-4). Trung tâm chọn thuật toán phân bổ GĐ7 cho từng đợt: tối ưu phân công toàn cục (mặc định cho đợt mới, tổng S_final lớn nhất, không xét thứ tự nguyện vọng) hoặc Deferred Acceptance ([CONTEXT D77](CONTEXT.md)). Có migration `0056_allocation_algorithm`: mọi đợt đã có giữ Deferred Acceptance.

### Added
- Tham số đợt `allocation_algorithm` (`GLOBAL_OPTIMIZATION` | `DEFERRED_ACCEPTANCE`), không đổi được từ giai đoạn chọn nguyện vọng; ô chọn kèm mô tả đánh đổi ở form tham số đợt.
- Engine `globalAssignment` (TS thuần, không thêm thư viện): bài toán phân công có JD nhiều ghế, trọng số `(S_final, S_test)`, hai pha cho SV bị hạ ưu tiên (BR-16). Mỗi vòng được kiểm bằng chứng chỉ đối ngẫu `checkOptimality`; sai thì không lưu gì (`500 ALLOCATION_NOT_OPTIMAL`).
- Màn dự thảo vòng: tên thuật toán, tổng S_final; sau điều chỉnh tay thì cảnh báo tổng giảm bao nhiêu so với tối ưu (vòng tối ưu toàn cục không cảnh báo cặp bất ổn định).
- Lý do mới `GLOBAL_OPTIMUM`. Trung tâm thấy mức giảm tổng S_final nếu buộc xếp SV vào JD đó (tính chính xác bằng cách giải lại); SV chỉ thấy lý do và điểm của mình.
- Báo cáo đóng đợt: chỉ số `TOTAL_S_FINAL_R{n}` kèm thuật toán của vòng.
- Mô phỏng: phương án "Tối ưu toàn cục (engine)"; thực nghiệm dừng nếu tổng S_final của engine khác tối ưu của CP-SAT. Kết quả `prd-example`, `skew-sweep` chạy lại.

### Changed
- `replayRound` dùng thuật toán ghi trong snapshot của vòng; snapshot cũ không có khóa thì chạy lại bằng Deferred Acceptance (BR-17).
- Màn chọn nguyện vọng của đợt tối ưu toàn cục báo thứ tự nguyện vọng không ảnh hưởng kết quả, thay lời bảo đảm của Deferred Acceptance. Màn kết quả của SV giải thích mọi nguyện vọng khác, không chỉ nguyện vọng xếp trên.
- `GET /api/me/shortlist` (`campaign.allocationAlgorithm`), `GET /api/me/allocation-results` (`algorithm`), dự thảo vòng (`algorithm`, `totals`), giải thích (`loss`) trả thêm trường.
- Định nghĩa chỉ số cặp bất ổn định trong báo cáo đóng đợt không còn hứa bằng 0.

---

## [0.45.0] — 2026-12-11 — Màn Ứng viên được đề cử và Phỏng vấn của HR theo đợt — v0.45.0

US-5.8 (FR-28 – FR-31). Hai mục menu "Ứng viên được đề cử" và "Phỏng vấn" của cổng HR thành màn thật: gộp mọi JD của công ty trong một đợt HR chọn ([CONTEXT D76](CONTEXT.md)). Không có migration.

### Added
- **Ứng viên được đề cử** (`/hr/nominations?campaign=`): thẻ chờ duyệt, sắp hết hạn (24 giờ), quá hạn, đã mời / chỉ tiêu; lọc JD, trạng thái (có "Quá hạn duyệt"), tìm SV không cần dấu; bấm dòng mở hồ sơ đề cử để quyết định; "Yêu cầu bổ sung" khi lọc một JD.
- **Phỏng vấn** (`/hr/interviews?campaign=`): thẻ hôm nay, sắp tới, chưa xếp lịch, chờ nhập kết quả, lời mời chờ trả lời; nhóm theo việc cần làm (chờ kết quả → sắp tới → chưa xếp lịch → đã có kết quả); tạo, đổi lịch và nhập kết quả ngay trên màn; suất của JD khi lọc một JD.
- API chỉ đọc cho HR: `GET /api/hr/campaigns` (đợt có JD của công ty, không có đợt nháp hay đã hủy), `GET /api/hr/nominations?campaignId=`, `GET /api/hr/interviews?campaignId=` (chỉ JD của công ty người gọi, BR-11).

### Changed
- Thông báo `NOMINATIONS_PUBLISHED`, `HR_REVIEW_DUE_SOON`, `HR_REVIEW_OVERDUE`, `OFFER_ANSWERED` của HR mở màn mới đúng đợt và JD; thông báo lịch phỏng vấn vẫn mở tab của JD.
- Thao tác trên đề cử hay phỏng vấn làm mới cả tab trong trang JD lẫn hai màn tổng hợp.

---

## [0.44.0] — 2026-12-07 — Tài khoản tự phục vụ, quên mật khẩu, danh sách sinh viên, quản lý tài khoản — v0.44.0

US-1.12, US-1.13, US-1.14, US-1.15 (FR-43, FR-44). Sinh viên vào hệ thống bằng danh sách Trung tâm import và tự kích hoạt tài khoản qua email; người dùng tự sửa thông tin, đổi và lấy lại mật khẩu; HR sửa hồ sơ công ty; ADMIN quản lý tài khoản ([CONTEXT D74](CONTEXT.md)). Có migration `0054_account_profile`, `0055_password_reset_student_invite`.

### Added
- **Tài khoản của tôi** (`/sv/account`, `/hr/account`, `/admin/account`, mở từ menu người dùng): sửa họ tên hiển thị và số điện thoại (`GET`/`PATCH /api/me/profile`); SV xem hồ sơ học vụ chỉ đọc. Đổi mật khẩu (`POST /api/me/password`, 5 lần/phút) cấp phiên mới cho thiết bị đang dùng và đăng xuất mọi phiên khác.
- **Hồ sơ doanh nghiệp** của HR (`/hr/company`, `GET`/`PATCH /api/me/company`): lĩnh vực, địa chỉ, mô tả, website, người liên hệ; tên công ty chỉ Trung tâm sửa. SV thấy mô tả, lĩnh vực, website ở chi tiết JD.
- **Quên mật khẩu** (`/forgot-password`, `/reset-password`): `POST /api/auth/forgot-password` luôn trả 204 và gửi email `PASSWORD_RESET` có link dùng một lần, hạn 60 phút; tài khoản chưa kích hoạt nhận lại email mời. `POST /api/auth/reset-password` đặt mật khẩu mới và đăng xuất mọi phiên.
- **Danh sách sinh viên** của Trung tâm (`/admin/students`, `/api/students`): import `.xlsx`/`.csv` theo file mẫu, lỗi theo dòng, ghi tất cả hoặc không; SV mới có tài khoản chưa có mật khẩu và nhận email `STUDENT_INVITED`; SV đã có được cập nhật học vụ kèm lý do trong nhật ký. Thêm, sửa từng SV (sửa học vụ cần lý do, không tính lại S_cv đã chấm; đổi email khi chưa kích hoạt), gửi lại link kích hoạt. Trang kích hoạt dùng chung với lời mời HR.
- **Quản lý tài khoản** của ADMIN (`/admin/users`): tìm theo email hoặc tên, lọc vai trò và trạng thái, tạo tài khoản CENTER/ADMIN, khóa và mở khóa có lý do (`PATCH /api/admin/users/{id}/status`). Khóa thì mọi phiên bị thu hồi; không tự khóa mình, không khóa ADMIN cuối cùng đang hoạt động (`409 CANNOT_LOCK_SELF`, `409 LAST_ADMIN`).

### Changed
- `GET /api/admin/users` trả thêm `status` (`PENDING`/`ACTIVE`/`LOCKED`) cho mỗi tài khoản và `total`; nhận `query`, `status`.
- Đọc file import Excel/CSV tách thành `common/import/tabular-file.ts`, dùng chung cho câu hỏi (US-4.13) và danh sách SV.
- Refresh token ghi thêm vào set `auth:user-sessions:{userId}` để thu hồi cùng lúc, và mang thế hệ phiên `auth:user-session-gen:{userId}`: thu hồi tăng thế hệ, token thế hệ cũ bị từ chối. Nhờ vậy token cấp trước bản này và lượt refresh đang chạy dở lúc thu hồi cũng hết hiệu lực.

---

## [0.43.0] — 2026-12-07 — Sinh viên xem mọi JD của đợt và chọn nguyện vọng tự do — v0.43.0

US-3.7 (FR-14, FR-15, FR-16). Sinh viên thấy mọi JD đang tuyển của đợt, mở được nội dung và file JD gốc, và chọn nguyện vọng ở mọi JD, kể cả JD chưa đạt điều kiện bắt buộc hay dưới ngưỡng gợi ý. Hệ thống chỉ gợi ý và cảnh báo. Sửa BR-04, BR-07 ([CONTEXT D73](CONTEXT.md)). Có migration `0053_chosen_pairs_scored`.

### Changed
- `GET /api/me/shortlist` trả `jds[]` thay `items` / `ineligible`: mọi JD `APPROVED`/`RECRUITING` của đợt, mỗi JD có `fit` (`SUGGESTED`, `BELOW_THRESHOLD`, `INELIGIBLE`, `NOT_SCORED`, `PENDING`), lý do chưa đạt, phần giải thích S_cv khi đã chấm, mức cạnh tranh. JD gợi ý đứng đầu theo S_cv, các JD khác theo doanh nghiệp rồi tên JD.
- BR-04: `PUT /api/me/preferences` nhận mọi JD đang tuyển của đợt; JD ngoài danh sách đó trả `422 PREFERENCE_JD_NOT_OPEN` (thay `PREFERENCE_NOT_IN_SHORTLIST`). `require_full_preferences` tính trên min(N_NV, số JD đang tuyển). Q6 vẫn tự gán JD đầu danh sách gợi ý.
- BR-07: đề cử chỉ còn cần đã làm test và S_test ≥ θ_test; điều kiện bắt buộc và θ_cv không còn loại cặp khỏi phân bổ.
- Code tính verdict, kỹ năng còn thiếu và `skill_fit` cho mọi cặp, kể cả cặp trượt điều kiện bắt buộc. Migration nới ba CHECK của `match_results` và view `core.v_ai_match_pairs` để cặp đó có kết quả LLM và S_cv.
- Nhắc hạn chọn nguyện vọng gửi mọi sinh viên đã xác nhận hồ sơ mà chưa có nguyện vọng, khi đợt còn JD đang tuyển, kể cả sinh viên không có JD gợi ý.
- Màn *Nguyện vọng*: tab *JD của đợt* nhóm theo doanh nghiệp, có ô tìm (không phân biệt dấu) và bộ lọc Tất cả / Gợi ý cho bạn / Phù hợp – ít cạnh tranh. Thẻ JD có nhãn mức phù hợp, S_cv khi có, lý do chưa đạt. Nút *Chọn* có ở mọi JD; chọn JD ngoài gợi ý thì hỏi lại kèm cảnh báo. Danh sách nguyện vọng ghi rõ nguyện vọng ngoài gợi ý.

### Added
- `GET /api/me/jds/{id}`: nội dung JD doanh nghiệp đã đăng (chỉ tiêu, địa điểm, hình thức, thời gian, phụ cấp, mô tả, tên file); file gốc qua `GET /api/files/student-jd:{id}/url`. JD ngoài đợt của sinh viên, hoặc người gọi không phải sinh viên: `404`.
- Sheet *Xem chi tiết* hai tab: *Thông tin JD* (có nút mở file JD gốc) và *Độ phù hợp* (giải thích điểm).
- Tác vụ quét `preference-scoring` (10 phút, khóa advisory riêng): đợt ở pha chọn nguyện vọng hoặc pha test có nguyện vọng chưa có S_cv thì chạy lượt matching phạm vi `REQUESTED`, chỉ gửi các cặp đó cho Matching Agent. S_final được công bố khi S_cv về.

---

## [0.42.0] — 2026-12-03 — Dùng lại CV đã xác nhận ở đợt khác — v0.42.0

US-1.11 (FR-6, FR-12). Sinh viên nộp CV vào đợt mới bằng CV đã xác nhận ở đợt khác: không tải file lên lại, CV Parser không chạy lại. Người dùng chọn cách chép theo từng đợt thay vì kho CV cá nhân, và bản chép chờ sinh viên xác nhận lại ([CONTEXT D72](CONTEXT.md)). Không có migration.

### Added
- `GET /api/cvs/me/reusable?campaignId=` liệt kê CV đã xác nhận ở các đợt khác (bản mới nhất mỗi đợt). `POST /api/cvs/reuse` (`{ campaignId, sourceCvId }`, `201`) chép file, hồ sơ năng lực, bản đã che PII và thông tin phân tích (`model`, `prompt_version`) thành phiên bản mới của đợt, ở *Chờ SV xác nhận*. CV đang dùng ở đợt đó bị thay và vẫn nằm trong lịch sử. Không gửi job `CV_PARSE`. Audit `CV_REUSED`.
- Kiểm như lần nộp CV: đợt phải đang nhận CV, sinh viên đã đồng ý điều khoản của đợt. CV của sinh viên khác trả `404`; CV chưa xác nhận hoặc của chính đợt này trả `409 CV_NOT_REUSABLE`.
- Màn *Hồ sơ* của sinh viên có thẻ *Dùng lại CV đã xác nhận*: chọn CV theo tên đợt, phiên bản, tên file, mở file gốc, bấm *Dùng CV này*; đợt đã có CV thì hỏi lại trước khi thay.

---

## [0.41.0] — 2026-12-02 — Xuất báo cáo đóng đợt — v0.41.0

US-6.5 (FR-34, UC-08). Trung tâm xuất báo cáo Excel và PDF của đợt đã đóng. Người dùng chốt mẫu số các tỷ lệ, cách che tên sinh viên trong ghi chú của HR, cách lưu báo cáo và trường hợp đợt hủy ([CONTEXT D71](CONTEXT.md)). Migration `0052`.

### Added
- `POST /api/campaigns/{id}/reports` xuất báo cáo `xlsx` hoặc `pdf` (chỉ Trung tâm, chỉ đợt `CLOSED`). `GET /api/campaigns/{id}/reports` liệt kê các báo cáo đã xuất. `GET …/reports/{reportId}/url` cho URL tải có hạn 5 phút. File lưu ở bucket `reports` (mã hóa phía server), không thêm bảng.
- File Excel có năm sheet:
  - *Tổng quan*: mốc thời gian, tham số đợt, các vòng đã công bố, model và prompt theo snapshot.
  - *Chỉ số*: tỷ lệ lấp đầy, tỷ lệ SV có đề cử, NV1, top-3, độ lệch chuẩn NV/chỉ tiêu và đề cử/chỉ tiêu, số cặp bất ổn định mỗi vòng tính lại bằng `checkStability`, thời gian từng giai đoạn. Mỗi chỉ số in kèm định nghĩa, tử số và mẫu số.
  - *Theo JD*, *Theo sinh viên*, *Lý do từ chối*.
- File PDF có các phần trên trừ danh sách sinh viên. Font Roboto được nhúng, đủ dấu tiếng Việt.
- Job `REJECTION_SUMMARIZE` (hàng đợi `ai.report.summarize`, agent `rejection_summary`, prompt `rejection_summary/v1`, effort `low`). Job được gửi khi đợt đóng và chỉ viết đoạn văn tổng hợp lý do HR từ chối; số đếm theo lý do do code tính. AI Service đọc qua view `core.v_ai_hr_rejections`, view này thay họ tên và MSSV của sinh viên trong ghi chú bằng `[SV]`. Khi chưa có bản tổng hợp, báo cáo ghi "Chưa có bản tổng hợp tự động".
- Trang *Tổng quan đợt* của Trung tâm có thẻ *Báo cáo đóng đợt* khi đợt đã đóng: nút *Xuất Excel*, *Xuất PDF* và danh sách file đã xuất để tải về.
- Thư viện `pdfmake` 0.2.23.

---

## [0.40.0] — 2026-12-01 — Mô phỏng phân bổ so với baseline — v0.40.0

US-6.4 (FR-36). Có số liệu và biểu đồ cho chương thực nghiệm: Deferred Acceptance so với ba phương án đối chứng trên dữ liệu giả lập có nguyện vọng dồn vào vài JD "hot" ([CONTEXT D70](CONTEXT.md)). Không đổi gì trong sản phẩm.

### Added
- Mô phỏng phân bổ trong `simulation/` (Python 3.12, venv riêng): bộ sinh dữ liệu giả lập có tham số mức lệch về JD hot, so sánh Deferred Acceptance với tự do ứng tuyển, tham lam theo cặp và tối ưu toàn cục (OR-Tools CP-SAT, bật được ràng buộc mềm "mỗi JD tối thiểu m_j hồ sơ"). Cùng tham số và seed cho cùng từng byte.
- Runner Node `simulation/engine_runner/run_da.mjs` gọi đúng engine phân bổ của `allocation/domain/` (`deferredAcceptance`, `buildCompareAt`, `computeCapacity`, `checkStability`). Baseline dùng thứ tự xếp hạng của engine; số cặp bất ổn định của mọi phương án đếm bằng `checkStability`.
- Tám chỉ số đo bằng một hàm cho cả bốn phương án: tỷ lệ lấp đầy theo C_j và theo chỉ tiêu, tỷ lệ SV có đề cử, tỷ lệ vào NV1 và top-3, độ lệch chuẩn hồ sơ/chỉ tiêu, số cặp bất ổn định, tổng S_final.
- Mỗi lần chạy ghi `simulation/results/<scenario_id>/` (tham số, hash cấu hình, phiên bản bộ sinh dữ liệu, seed, số liệu JSON/CSV, `report.md`, biểu đồ PNG; commit của engine và thời gian chạy ở `run.json`). Notebook `compare_allocation.ipynb` chạy được không cần mở Jupyter (`python -m allocsim.notebook`). Kèm hai kết quả tham chiếu: ví dụ minh họa của PRD và quét mức lệch 500 SV × 50 JD.

---

## [0.39.0] — 2026-11-30 — Tập gán nhãn và bộ đánh giá AI — v0.39.0

US-6.3 (FR-35), phần code. Có số liệu chất lượng của từng agent trên tập gán nhãn để làm chương thực nghiệm, và là cổng chạy trước khi đổi prompt hay model. Chạy thật (TASK-6.3.8) chờ tập dữ liệu của Track B và API key, chưa làm.

### Added
- Bộ đánh giá `ai-service/evals/` (`python -m evals.run`): P/R/F1 từng trường cho CV Parser và JD Analyzer; verdict kỹ năng của code so với nhãn chuyên gia (accuracy, kappa ba mức, tách theo `EXACT`/`IMPLIED`/`FAMILY`) và điểm dự án của Matching Agent so với nhãn 0–4 (MAE, kappa có trọng số); Spearman, NDCG@k của xếp hạng S_cv với từng người đánh giá, với người trung bình và giữa các người đánh giá với nhau; tỷ lệ bằng chứng bịa bị hạ và đúng bị hạ nhầm; tỷ lệ câu hợp lệ, độ đồng thuận của Validator, độ khó thực tế, độ phân biệt của ngân hàng câu hỏi; MAE, kappa có trọng số, độ lệch hai lần chấm và tỷ lệ chuyển người chấm của Grader. Hàm chỉ số tự viết, có test trên giá trị biết trước.
- Tập dữ liệu có `manifest.json` (phiên bản, `sha256` từng file, nguồn, đồng ý, đã ẩn danh). Loader dừng khi file đổi mà phiên bản không đổi, khi mục thật thiếu đồng ý hoặc chưa ẩn danh, và khi mục đã ẩn danh còn email hay số điện thoại. Kèm bộ mẫu tổng hợp `sample-synthetic.2`. Thư mục `recording/` của báo cáo (trích văn bản CV) nằm trong `.gitignore`.
- Verdict code của cặp CV–JD (`judgePair`: điều kiện cứng, kỹ năng theo taxonomy, ngành, ngoại ngữ), S_cv và luật chuyển người chấm lấy từ code TypeScript của US-3.1, US-3.2 và US-4.4 qua cầu nối Node, không viết lại bằng Python. Báo cáo ghi phiên bản luật code (`matching-rules`, `language-cefr`).
- Mỗi lần chạy ghi `evals/reports/<run_id>/` (`report.json`, `summary.md`) kèm `dataset_version`, `model`, `prompt_version`, `effort`, commit, tham số, token và chi phí. Chế độ `--live` chỉ chạy khi gõ cờ này, có key, và không có biến `CI`; phản hồi được ghi lại (`RecordingProvider`) để `--replay <run_id>` ra đúng số liệu cũ mà không gọi API.

---

## [0.38.0] — 2026-11-30 — Phúc khảo và báo lỗi câu hỏi — v0.38.0

US-4.6. Sinh viên không phải chấp nhận một điểm tự luận mà họ cho là sai, và báo được câu hỏi sai; câu sai bị loại và mọi bài có câu đó được chấm lại ([CONTEXT D69](CONTEXT.md)). Code cộng điểm và tính lại, không gọi lại AI.

### Added
- Sinh viên phúc khảo từng câu tự luận trong `appeal_window_hours` (48 giờ) sau khi có kết quả, kèm lý do (FR-24); Cán bộ Trung tâm chấm lại theo tiêu chí trong màn *Phúc khảo* bằng form chấm tay của US-4.5. Điểm chấm lại là điểm cuối, có thể thấp hơn; S_test, điểm kỹ năng và S_final được tính lại trong cùng giao dịch, audit lưu điểm cũ và mới, sinh viên nhận thông báo trong app.
- Sinh viên báo lỗi một câu của đề mình (trong lúc làm bài hoặc trong hạn phúc khảo), mỗi câu một lần; câu trắc nghiệm chỉ hiện theo số câu ở màn kết quả. Trung tâm thấy số sinh viên cùng báo một câu, từ chối kèm ghi chú hoặc xác nhận lỗi: câu bị loại qua `retireQuestion()` (phiên bản ngân hàng tăng 1) và mọi báo lỗi mở của câu được đóng.
- Chấm lại khi loại câu: câu bị loại không tính ở cả tử và mẫu của phần chứa nó, ngay lúc công bố và qua tác vụ chấm lại mỗi 10 phút (cả câu loại qua duyệt mẫu US-4.9 hay loại tay US-4.11); chạy lại không đổi kết quả. Phần có tỷ trọng mà hết câu thì giữ điểm cũ, Trung tâm bấm "Tính theo phần còn lại"; đề hết sạch câu thì điểm giữ nguyên. Chỉ chấm lại bài của đợt chưa đóng hay hủy.
- Endpoint: `POST /api/exam-answers/{id}/appeal`, `POST /api/questions/{id}/reports` (sinh viên); `GET /api/campaigns/{id}/appeals`, `GET /api/exam-answers/{id}/appeal`, `POST /api/exam-answers/{id}/appeal/resolution`, `GET /api/campaigns/{id}/question-reports`, `POST /api/question-reports/{id}/reject|accept`, `POST /api/exam-sessions/{id}/score-remaining-part` (Trung tâm). Mã lỗi mới `APPEAL_WINDOW_CLOSED`, `APPEAL_NOT_ESSAY`, `APPEAL_ALREADY_REQUESTED`, `APPEAL_ALREADY_RESOLVED`, `QUESTION_ALREADY_REPORTED`, `QUESTION_REPORT_ALREADY_RESOLVED`, `QUESTION_NOT_COUNTED`, `EXAM_NOTHING_TO_SCORE`.
- Migration `0051_appeals_question_reports`: bảng `exam_appeals`, `question_reports`; cột `exam_sessions.excluded_question_ids`, `empty_part`, `empty_part_resolved_at`; thông báo `APPEAL_RESOLVED`, `QUESTION_REPORT_RESOLVED`, `EXAM_REGRADED` (chỉ trong app).

### Changed
- NV có phúc khảo đang chờ, báo lỗi đang mở cho một câu của đề, câu bị loại chưa chấm lại, hoặc phần rỗng chờ Trung tâm chưa bị chuyển *Không đạt ngưỡng*, và vòng phân bổ chờ các bài này. Tác vụ chuyển dưới ngưỡng đọc lại S_test và điều kiện giữ dưới khóa của phiên; phúc khảo và báo lỗi được nhận dưới cùng khóa đó, và vòng phân bổ coi hạn phúc khảo mở tới hết đúng mốc hạn.
- Khi công bố kết quả, việc chuyển bài tự luận cho người chấm vì gần ngưỡng dựa trên S_test không tính câu đã loại; câu tự luận đã loại không chờ người chấm.
- Màn kết quả bài test hiện hạn phúc khảo còn lại, trạng thái phúc khảo từng câu, danh sách câu để báo lỗi; câu bị loại ghi "Đã loại, không tính điểm". Phòng thi có nút "Báo lỗi câu hỏi" ở phần A và B.

---

## [0.37.0] — 2026-11-29 — Dashboard đợt — v0.37.0

US-6.1. Cán bộ Trung tâm mở trang *Tổng quan* là thấy đợt đang ở đâu: phễu tuyển, tỷ lệ lấp đầy chỉ tiêu của từng JD và cả đợt, nguyện vọng dồn vào JD nào, JD nào thiếu ([CONTEXT D68](CONTEXT.md)). Mọi số liệu đếm bằng code, không dùng LLM.

### Added
- Dashboard đợt cho Trung tâm (FR-33): phễu tuyển 8 bậc, tỷ lệ lấp đầy chỉ tiêu theo JD và toàn đợt, heatmap NV/chỉ tiêu theo thứ tự nguyện vọng, danh sách JD thiếu nguyện vọng.
- Endpoint `GET /api/campaigns/{id}/dashboard` (chỉ vai trò `CENTER`); số liệu tính bằng code trong `reporting/domain/`, không dùng LLM. Phễu tính dồn theo số SV khác nhau (đề cử bị HR từ chối vẫn ở bậc "Đã được đề cử"), chỉ đếm đề cử của vòng đã công bố; tỷ lệ trả dạng tử số / mẫu số nguyên, `null` thay vì chia cho 0; mức cạnh tranh dùng chung hàm của US-3.4.
- Module `reporting`; luật dependency-cruiser `reporting-no-ai-no-tables` chặn module này gọi AI gateway, RabbitMQ hay đọc bảng của module khác.

### Changed
- Trang *Tổng quan* (`/admin`) của Cán bộ Trung tâm là dashboard đợt, có bộ chọn đợt (`?campaign=`) và nút "Làm mới"; Quản trị vẫn thấy trang chào.
- Thông báo và email "Có JD ít nguyện vọng hơn chỉ tiêu" (US-3.4) dẫn tới dashboard của đợt thay vì trang sửa đợt.

---

## [0.36.0] — 2026-11-29 — Vòng bổ sung và đóng đợt — v0.36.0

US-5.5. Sau vòng chính, Trung tâm mở vòng bổ sung khi HR đã phản hồi hoặc hết hạn; SV trong hàng chờ được xét lại với các nguyện vọng còn chờ, sức chứa bằng phần còn trống của từng JD; tối đa R_max vòng. Cuối cùng Trung tâm đóng đợt ([CONTEXT D67](CONTEXT.md)). SV thêm nguyện vọng mới và làm bài test ngắn ở vòng bổ sung tách sang US-5.7.

### Added
- `GET`/`POST /api/campaigns/{id}/supplementary-rounds` (CENTER): xem hàng chờ, JD còn suất kèm C_j(r) và cờ "HR yêu cầu bổ sung hồ sơ", số vòng còn lại; mở vòng bổ sung kế tiếp (đợt sang *Vòng bổ sung*, SV trong hàng chờ nhận thông báo trong app). Chưa đủ điều kiện → `409 SUPPLEMENTARY_ROUND_NOT_READY` kèm lý do; đủ R_max → `409 R_MAX_REACHED`.
- `POST /api/campaigns/{id}/allocation-rounds` chạy vòng r ≥ 2 sau khi mở: C_j(r) = ⌈(chỉ tiêu − đã nhận) × k⌉ − đang trong quy trình (gồm cả đề cử chờ HR), chỉ SV trong hàng chờ với NV *Chờ vòng sau*, hạ ưu tiên hoặc loại SV từ chối lời mời theo `offer_decline_policy` (BR-16); `input_snapshot` ghi hàng chờ, cặp đã kết thúc và lý do hạ ưu tiên. Vòng chưa mở → `409 SUPPLEMENTARY_ROUND_NOT_OPEN`.
- BR-12 ở DB: `unique(campaign_id, student_id, jd_id)` trên `nominations`; điều chỉnh tay đề cử lại một cặp → `409 NOMINATION_PAIR_ENDED`. Bảng `campaign_supplementary_rounds` (migration `0050`).
- `POST /api/campaigns/{id}/close` (CENTER): đóng đợt từ *Phân bổ & HR duyệt* hoặc *Vòng bổ sung* khi không còn vòng dự thảo hay hồ sơ đang chạy (`409 CAMPAIGN_CLOSE_BLOCKED` kèm danh sách); NV còn chờ đóng lại, trả danh sách SV chưa được phân bổ.

### Changed
- Màn *Phân bổ* của Trung tâm chọn được vòng (mặc định vòng mới nhất), có thẻ *Vòng bổ sung* và thẻ *Đóng đợt* với hộp thoại liệt kê SV chưa được phân bổ.
- Bảng chuyển trạng thái của đợt có thêm cạnh *Phân bổ & HR duyệt → Đã đóng*.

---

## [0.35.0] — 2026-11-29 — Phỏng vấn, Dự bị và lời mời thực tập — v0.35.0

US-5.4. HR lên lịch phỏng vấn và nhập kết quả; số SV Đạt không vượt chỉ tiêu còn lại, người dư vào Dự bị; SV Đạt nhận lời mời có hạn, nhận thì rời hàng chờ, từ chối hoặc quá hạn thì suất chuyển cho Dự bị ([CONTEXT D66](CONTEXT.md)).

### Added
- Module `interview` với bảng `interviews`, `offers` (mỗi đề cử một lịch và tối đa một lời mời, có `status` theo bảng chuyển và `row_version`; migration `0049`).
- `POST /api/interviews`, `PUT /api/interviews/{id}` (đổi lịch), `PUT /api/interviews/{id}/result` (Đạt / Dự bị / Không đạt / Vắng; Vắng xử lý như Không đạt), `GET /api/jds/{id}/interviews` (HR của công ty và Trung tâm); SV `POST /api/interviews/{id}/confirm`, `POST /api/interviews/{id}/reschedule-request` (một lần), `GET /api/me/interviews`.
- BR-14: PASSED khi đã nhận + đang chờ trả lời ≥ chỉ tiêu thì ghi Dự bị (`reservedForQuota`); hai HR nhập cùng lúc cho suất cuối chỉ một người Đạt (khóa suất theo JD). HR chọn Dự bị khi JD còn suất → `409 INTERVIEW_RESERVE_PLACES_LEFT`.
- Lời mời `expires_at = sent_at + T_offer` do server đặt; `POST /api/offers/{id}/accept` đóng mọi NV khác của SV, JD đủ chỉ tiêu thì `FILLED` và Dự bị còn lại đóng (BR-15); `POST /api/offers/{id}/decline` hoặc quá hạn thì đề cử `DECLINED` và Dự bị xếp cao nhất tự lên Đạt kèm lời mời mới (BR-16). Quá hạn → `409 OFFER_EXPIRED`.
- Tác vụ quét mỗi phút: lời mời quá hạn, Dự bị quá `reserve_ttl_days` hoặc của JD đã đủ.
- Tham số đợt `reserve_ttl_days` (mặc định 7 ngày) và `offer_decline_policy` (`DEMOTE` mặc định / `EXCLUDE`, Q4 chốt); form đợt của Trung tâm có hai ô mới.
- Thông báo trong app: lịch, đổi lịch, SV xin đổi lịch, kết quả và lời mời (kể cả Dự bị được lên), Dự bị đóng, SV nhận / từ chối / quá hạn (HR và Trung tâm).
- Giao diện: tab "Phỏng vấn" ở trang JD của HR (suất, tạo / đổi lịch, nhập kết quả); lịch phỏng vấn và lời mời có đếm ngược trên màn *Kết quả* của SV, hộp thoại từ chối nêu hệ quả theo Q4.

---

## [0.34.0] — 2026-11-24 — HR duyệt danh sách đề cử — v0.34.0

US-5.3. HR xem đề cử của JD công ty mình ở các vòng đã công bố, mở hồ sơ chi tiết có bằng chứng, mời phỏng vấn hoặc từ chối có lý do, yêu cầu bổ sung hồ sơ; hạn phản hồi được nhắc và Trung tâm gia hạn được ([CONTEXT D65](CONTEXT.md)).

### Added
- Module `review` với bảng `hr_reviews` (một quyết định mỗi đề cử; từ chối bắt buộc lý do thuộc danh mục và ghi chú), `supplement_requests`, `review_deadline_extensions` (migration `0048`). Đề cử vẫn thuộc `allocation`, đọc và chuyển qua `NominationService`.
- `GET /api/jds/{id}/nominations` (sắp theo S_final, phá hòa như US-5.1, kèm hạn phản hồi), `GET /api/nominations/{id}` (hồ sơ năng lực, bằng chứng S_cv, bản đồ năng lực, chỉ số tin cậy CV, cảnh báo của bài test; không có đáp án hay rubric), CV gốc qua `GET /api/files/nomination:{id}/url`.
- `POST /api/nominations/{id}/decision`: mời (`NOMINATED → INTERVIEW`) hoặc từ chối (`→ HR_REJECTED`), NV của cặp đi theo, audit cùng giao dịch; `409 NOMINATION_ALREADY_DECIDED` hoặc `ROW_VERSION_CONFLICT`. SV thấy lý do tổng quát qua `GET /api/me/nomination-reviews`, không thấy ghi chú.
- `POST /api/jds/{id}/supplement-requests` khi số người được mời dưới chỉ tiêu, một lần mỗi vòng; Trung tâm nhận thông báo `SUPPLEMENT_REQUESTED`.
- Hạn phản hồi = `published_at` + SLA_HR ngày làm việc (thứ Hai–thứ Sáu, giờ Việt Nam). Tác vụ quét gửi `HR_REVIEW_DUE_SOON` trước 2 ngày làm việc và `HR_REVIEW_OVERDUE` cho HR và Trung tâm, mỗi hạn một lần, chỉ trong app; Trung tâm xem hạn của vòng và gia hạn có lý do.
- Kiểm tra BR-11 bằng test IDOR; test duyệt mọi route của HR so với danh sách cho phép (Q5).
- Giao diện: tab "Đề cử" ở trang JD của HR (bảng TanStack Table, ngăn chi tiết có radar năng lực, CV, hộp thoại mời / từ chối, yêu cầu bổ sung hồ sơ); thẻ "Hạn phản hồi của HR" ở màn *Phân bổ*; lý do từ chối ở màn *Kết quả* của SV.
- Thư viện web: `@tanstack/react-table` 8.21.3, `recharts` 3.8.0 (shadcn Chart).

### Changed
- `GET /api/me/allocation-results` trả thêm `nominationId`. Trình xem CV chuyển sang `shared/files/cv-viewer.tsx`.
- Tóm tắt hồ sơ bằng AI cho HR tách thành US-5.6 (`backlog`, chưa quyết làm). Q5 chốt theo đề xuất.

---

## [0.33.0] — 2026-11-24 — Vòng phân bổ: dự thảo, điều chỉnh, công bố — v0.33.0

US-5.2. Trung tâm chạy vòng phân bổ 1 trên dữ liệu thật của đợt, xem dự thảo, điều chỉnh có lý do rồi công bố; HR và sinh viên chỉ thấy đề cử sau khi công bố ([CONTEXT D64](CONTEXT.md)).

### Added
- Module `allocation` sở hữu bảng `allocation_rounds`, `nominations` (migration `0047`): partial unique index BR-08 trên `nominations(campaign_id, student_id)` có hiệu lực từ dự thảo; bảng chuyển trạng thái vòng (`DRAFT → PUBLISHED`) và đề cử trong `packages/shared/states`.
- `POST /api/campaigns/{id}/allocation-rounds`: khóa Redis `lock:allocation:{campaignId}` rồi dòng đợt `FOR UPDATE`; lọc BR-07 (điều kiện cứng, θ_cv, θ_test), gọi engine của US-5.1, `checkStability` (lỗi thì rollback, `ALLOCATION_UNSTABLE`); lưu `input_snapshot` (NV hợp lệ, rank key, cặp bị loại kèm lý do, sức chứa, model + prompt của matching và Grader), `config_snapshot` (tham số đợt, version hệ thống) và kết quả gốc để `replayRound` chạy lại ra đúng kết quả. Chặn khi còn bài chưa có điểm cuối hoặc còn trong hạn phúc khảo; chạy lại dự thảo thì ghi đè và ghi nhật ký.
- Dự thảo theo JD (chỉ tiêu, C_j, số đề cử, tỷ lệ lấp đầy, JD thiếu hồ sơ), SV chưa có đề cử kèm lý do; điều chỉnh thêm / chuyển / bỏ bắt buộc lý do, ghi `audit_logs`, chặn cặp không đạt BR-07 hoặc vượt C_j (`422`), cặp bất ổn định do điều chỉnh hiện thành cảnh báo.
- Công bố: vòng chuyển `PUBLISHED`, NV được đề cử sang *Được đề cử*, NV còn lại sang *Chờ vòng sau*, thông báo `NOMINATIONS_PUBLISHED` trong app cho SV và HR từng JD, tất cả trong một giao dịch.
- "Vì sao tôi không vào được A?" (NFR-4): `GET /api/allocation-rounds/{id}/students/{studentId}/explanation` cho Trung tâm (kèm điểm thấp nhất JD giữ) và `GET /api/me/allocation-results` cho SV (chỉ lý do và điểm của chính mình).
- Màn *Phân bổ* của cổng Trung tâm và màn *Kết quả* của cổng SV.
- Đo NFR-8: 500 SV × 50 JD × 3 NV, chạy vòng (đọc dữ liệu, lọc, engine, kiểm tra ổn định, ghi DB) khoảng 1,3 giây.

---

## [0.32.0] — 2026-11-24 — Allocation Engine và property-based test — v0.32.0

US-5.1. Thuật toán phân bổ Deferred Acceptance (sinh viên đề xuất) là hàm TypeScript thuần, chưa có route hay giao diện. US-5.2 dựng đầu vào từ DB rồi gọi engine.

### Added
- `apps/api/src/modules/allocation/domain/`: `deferredAcceptance`, `checkStability` (báo `OVER_CAPACITY`, `NOT_IN_PREFERENCES`, `DUPLICATE_ASSIGNMENT`, `BLOCKING_PAIR`), `computeCapacity` cho C_j(r) của GĐ10, `toCentiScore` quy điểm `numeric(5,2)` về số nguyên ×100 mà không nhân số thực.
- Hàm so sánh chặt `compareRankKeys` / `buildCompareAt`: SV bị hạ ưu tiên (BR-16) xếp sau mọi người, rồi S_final → S_test → S_cv → GPA (SV thiếu GPA xếp sau) → nộp bài sớm hơn → mã SV nhỏ hơn ([CONTEXT D63](CONTEXT.md)).
- Property-based test (fast-check, 1 000 bộ mỗi tính chất) cho ba tính chất: ổn định, không vượt sức chứa, tất định kể cả khi hoán vị thứ tự chèn. Ví dụ minh họa của PRD là một test cố định. Bộ sinh `arbAllocationInput` dùng lại được cho US-5.2, US-5.5, US-6.4.
- Đo hiệu năng: 5 000 SV × 3 NV × 200 JD, engine cộng `checkStability` khoảng 50 ms (NFR-8 đặt mức dưới 1 giây).
- Luật dependency-cruiser `allocation-domain-self-contained` và luật ESLint cấm đồng hồ và số ngẫu nhiên trong `allocation/domain/`.

---

## [0.31.0] — 2026-11-23 — Trung tâm và HR tự thêm câu hỏi: điền form hoặc import file — v0.31.0

US-4.13. Trung tâm và doanh nghiệp đưa câu hỏi của mình vào ngân hàng của một JD trước khi khóa ([CONTEXT D62](CONTEXT.md)). Câu thêm tay qua cùng luật kiểm với câu AI sinh, dùng được ngay và được tính vào độ phủ; Test Generator chỉ sinh phần còn thiếu.

### Added
- "Thêm câu": form một câu trắc nghiệm (đề, 4 phương án, đáp án đúng, giải thích) hoặc tự luận (đề, rubric 1–10 tiêu chí điểm nguyên, đáp án mẫu, giải thích), chọn ô của ma trận đề kèm số câu ô còn nhận. Lỗi (ô không có trong ma trận, ô đã đủ 5×, ngân hàng đủ 1 000 câu, trùng đề) hiện ở đúng ô nhập.
- "Import file": tải file mẫu `.xlsx` (có sheet "Hướng dẫn" liệt kê các ô của ma trận và số câu đang có) hoặc `.csv` UTF-8, tải file đã điền lên để xem trước: mỗi dòng thành một câu, lỗi theo dòng và cột, ô chứa công thức bị báo lỗi và không bao giờ được tính. "Lưu N câu" chỉ bật khi không còn lỗi; server kiểm lại và lưu tất cả hoặc không câu nào.
- Tab "Câu hỏi của công ty" trên trang JD của HR (`?tab=questions`): câu do HR của công ty thêm, kèm trạng thái và lý do khi Trung tâm loại câu; cùng hai nút thêm câu.
- `GET /api/jds/{id}/question-bank/import-template?format=xlsx|csv`, `POST /api/jds/{id}/question-bank/import/preview` (multipart, ≤ 5 MB, ≤ 200 dòng; `400 QUESTION_IMPORT_FILE_INVALID`), `POST /api/jds/{id}/question-bank/questions` (`{ origin, fileName?, questions[1..200] }`; `400 MANUAL_QUESTIONS_INVALID` kèm lỗi từng câu), `GET /api/jds/{id}/question-bank/manual-questions`. HR của công ty sở hữu JD và Trung tâm; HR công ty khác `404`, sinh viên `403`. `409` khi ngân hàng đã khóa, ma trận đề cũ hơn yêu cầu của JD, đang có lượt sinh hoặc kiểm câu, hoặc đợt đã đóng hay hủy.

### Changed
- Danh sách câu của Trung tâm có nhãn "Thêm tay", người thêm (Trung tâm hoặc doanh nghiệp, có tên) và bộ lọc theo nguồn; nút "Thêm câu", "Import file" ở mục "Câu hỏi".
- Test Generator đếm câu thêm tay vào độ phủ và chỗ của ô, không sinh câu trùng nguyên văn hay gần nghĩa (cosine ≥ 0,9) với chúng, và đưa đề của chúng vào prompt như dữ liệu (prompt `test_generator/v4`).
- "Kiểm câu bằng AI" chỉ gửi câu AI sinh: câu thêm tay không có bản nháp ở AI Service.

### Migration
- `0046_question_manual_entry`: `core.questions.source` (`AI`/`MANUAL`), `created_by`; `draft_id`, `model`, `prompt_version` thành nullable; CHECK `questions_author_check` giữ hai nguồn tách biệt; view `core.v_ai_manual_questions` cho AI Service; `core.v_ai_question_rejections` chỉ còn câu AI.

### Dependencies
- `exceljs` 4.4.0 (API): đọc và tạo file câu hỏi.

### Not done
- Chưa kiểm tay giao diện ở 360 / 768 / 1024 px (AC-10, người dùng kiểm theo checklist trong story).

---

## [0.30.0] — 2026-11-20 — Xem toàn bộ câu và loại câu sai trong ngân hàng câu hỏi — v0.30.0

US-4.11. Trung tâm xem mọi câu AI đã sinh cho một JD và loại câu sai: bước kiểm bằng người thay cho Validator chạy tự động ([CONTEXT D60](CONTEXT.md)).

### Added
- Mục "Câu hỏi (N)" trong tab "Ngân hàng câu hỏi": mọi câu của ngân hàng ở mọi trạng thái, nhóm theo phần rồi theo ô (kỹ năng × độ khó); lọc theo phần, kỹ năng, độ khó, trạng thái và tìm theo nội dung đề. Mở một câu để xem phương án với đáp án đúng được tô sáng, giải thích, đáp án mẫu và rubric của câu tự luận, kết quả kiểm bằng AI (lý do loại, đáp án AI tự giải, độ khó ước lượng, ghi chú), người loại và lý do, model và prompt đã sinh câu.
- "Loại câu" (lý do hợp với loại câu, ghi chú tùy chọn, hộp thoại xác nhận): trước khi khóa, câu thành "Bị loại", không được tính vào độ phủ, và lần "Sinh câu còn thiếu" sau AI nhận lý do loại khi sinh câu thay; sau khi khóa, câu ngừng được rút và ngân hàng tăng phiên bản. Hộp thoại báo trước khi ô sẽ thiếu câu.
- `GET /api/question-banks/{id}/questions`, `POST /api/questions/{id}/reject` (`{ reason, note?, rowVersion }`), chỉ Trung tâm (HR, sinh viên `403`); `400` khi lý do không dùng cho loại câu; `409 QUESTION_NOT_REJECTABLE` khi câu đã bị loại, `409` khi đang có lượt sinh hoặc kiểm câu, hoặc lệch `rowVersion`.

### Changed
- Tab "Ngân hàng câu hỏi" chia thành Tổng quan (sinh câu, kiểm bằng AI, khóa, độ phủ từng ô), Câu hỏi và Ma trận đề (cấu trúc của một đề rút từ ngân hàng). Mục đang mở nằm trong URL (`?section=`).
- Test Generator không đếm câu Trung tâm đã loại vào độ phủ, và đưa lý do loại vào prompt của lượt sinh sau, như lý do Validator loại.
- Màn "Duyệt đề mẫu": câu bị loại ghi "Bị loại" thay vì "AI đã loại", vì câu có thể do Trung tâm loại.

### Migration
- `0045_question_manual_rejection`: cột `core.questions.manual_rejection`; CHECK: câu bị loại có verdict loại của Validator hoặc lý do Trung tâm loại; view `core.v_ai_question_rejections` cho AI Service; trigger của ngân hàng đã khóa cho ghi lý do loại cùng lúc câu ngừng dùng.

### Not done
- Chưa kiểm tay tab ở 360 / 768 / 1024 px (AC-2, người dùng kiểm theo checklist trong story).

---

## [0.29.0] — 2026-11-19 — Duyệt đề mẫu ngân hàng câu hỏi — v0.29.0

US-4.9. HR của doanh nghiệp (hoặc giảng viên qua tài khoản Trung tâm) duyệt một mẫu ngẫu nhiên của ngân hàng câu hỏi và báo lỗi câu sai trước khi câu đến tay sinh viên (FR-19, [CONTEXT D61](CONTEXT.md)). Bước này tùy chọn: khóa ngân hàng và phòng thi không chờ duyệt.

### Added
- Tab "Duyệt đề mẫu" trên trang JD đã duyệt, ở cổng HR (JD của công ty mình) và cổng Trung tâm: mẫu câu chọn ngẫu nhiên, chia đều theo các ô của ma trận đề, phần tự luận được lấy trước khi mẫu nhỏ hơn số ô. Mỗi câu có phương án với đáp án đúng được tô sáng, giải thích, hoặc đáp án mẫu và rubric của câu tự luận. Tải lại trang cho cùng mẫu.
- "Xác nhận đúng" và "Báo lỗi" (lý do bắt buộc, có hộp thoại xác nhận): câu bị báo lỗi bị loại ngay khỏi ngân hàng trong cùng giao dịch; ngân hàng đã khóa thì tăng phiên bản. Câu bị báo lỗi ở lại trong mẫu với nhãn "Đã loại" và lý do.
- `GET /api/jds/{id}/question-bank/sample`, `POST /api/jds/{id}/question-bank/sample/reviews` (HR của công ty và Trung tâm; HR công ty khác `404`, sinh viên `403`); `400` khi câu không thuộc mẫu hoặc báo lỗi thiếu lý do, `409 QUESTION_NOT_REVIEWABLE` khi câu đã bị loại.
- Tham số đợt "Số câu của mẫu duyệt đề" (`bank_review_sample_size`, mặc định 10, 1–50), sửa được tới khi đóng đợt.
- Tab "Ngân hàng câu hỏi" của ngân hàng đã khóa cảnh báo khi một ô còn ít hơn 3 lần số câu của một đề sau khi loại câu, và báo lỗi khi ô không còn đủ câu cho một đề.

### Changed
- Màn "Duyệt JD" của Trung tâm giữ JD đã duyệt: bộ lọc trạng thái (mặc định "Tất cả"), cột trạng thái, JD chờ duyệt xếp đầu. Trước đây JD biến mất sau khi duyệt và tab "Ngân hàng câu hỏi" của nó chỉ mở được qua link.

### Migration
- `0044_question_reviews`: bảng `core.question_reviews` (nhật ký duyệt; CHECK `ERROR` có lý do; mỗi câu tối đa một `ERROR`).

### Not done
- Chưa kiểm tay hai màn ở 768 / 1024 px (AC-6, AC-7, người dùng kiểm theo checklist trong story).
- Ô thiếu câu sau khi khóa chỉ được cảnh báo; chưa có thông báo qua chuông hay email.

---

## [0.28.0] — 2026-11-19 — Kiểm câu bằng AI khi Trung tâm yêu cầu — v0.28.0

US-4.10. Sinh ngân hàng câu hỏi tốn ít lượt gọi LLM hơn: job sinh câu không còn gọi Validator ở mỗi vòng, và Trung tâm chạy kiểm bằng AI khi cần (FR-18, [CONTEXT D60](CONTEXT.md)).

### Changed
- Job sinh câu hỏi (`QUESTIONS_GENERATE`) chỉ sinh câu và kiểm bằng code (định dạng, một đáp án đúng, rubric, trùng lặp). Mỗi vòng là một lượt gọi LLM; ngân hàng nhắm 3× số câu mỗi ô (trước là 4×), ngân sách token của job sinh trở lại 400K. Prompt mới `test_generator/v3`: không còn hứa với mô hình rằng mọi câu sẽ được kiểm lại.
- Câu qua kiểm bằng code dùng được ngay: một ô đủ khi có ít nhất 3 lần số câu mỗi đề chưa kiểm hoặc đã kiểm đạt. Khóa ngân hàng không chờ AI kiểm; phòng thi rút cả câu chưa kiểm của ngân hàng đã khóa.
- Câu chưa kiểm của ngân hàng đã khóa loại được như câu đã kiểm đạt (`DRAFT → RETIRED`, tăng phiên bản ngân hàng); trigger của ngân hàng đã khóa cho phép bước này.
- Tab "Ngân hàng câu hỏi": mô tả mới, ô ma trận đếm câu dùng được và ghi "Chưa kiểm n" thay cho "Chờ kiểm n"; hộp thoại khóa nêu số câu chưa được AI hay người kiểm; lý do không khóa được khi AI đang chạy ghi "AI đang sinh hoặc kiểm câu".

### Added
- Nút "Kiểm câu bằng AI" (thẻ riêng, có hộp thoại xác nhận): Trung tâm chạy Validator trên các câu chưa kiểm của ma trận đề như một job riêng (`POST /api/jds/{id}/question-bank/validate`, job `QUESTIONS_VALIDATE`, hàng đợi `ai.questions.validate`). Validator giữ cách kiểm của US-4.2: không kèm đáp án, mỗi lượt tối đa 15 câu trắc nghiệm hoặc 5 câu tự luận, code quyết định. Job không sinh bù; ô thiếu sau khi kiểm thì bấm "Sinh câu còn thiếu". Trạng thái lượt kiểm gần nhất hiện như lượt sinh.
- `409 NOTHING_TO_VALIDATE` khi không còn câu chưa kiểm; một ngân hàng chỉ có một lượt chạy (sinh hoặc kiểm) tại một thời điểm.

### Migration
- `0043_question_validate_job`: cột `question_generation_runs.kind` (`GENERATE` / `VALIDATE`); CHECK `ai.jobs.type`, `ai.llm_batches.job_type` thêm `QUESTIONS_VALIDATE`; `questions_validation_check` cho phép câu `RETIRED` không có kết quả kiểm; trigger của ngân hàng đã khóa cho phép `DRAFT → RETIRED`; `missing_cells` cũ thêm `usable`.

### Not done
- Chưa đo lại số lượt gọi và token bằng `evals/smoke_llm.py --bank` với key thật (AC-6, người dùng chạy).
- Chưa kiểm tay tab "Ngân hàng câu hỏi" ở 360 / 768 / 1024 px.

---

## [0.27.1] — 2026-11-19 — Ô độ phủ dễ đọc, phần xác minh CV thành phần C — v0.27.1

US-4.12. Sửa hai lỗi hiển thị mà người dùng báo khi xem ngân hàng câu hỏi của JD 5 (FR-18, FR-25, [CONTEXT D60](CONTEXT.md)). Cách tính độ phủ không đổi.

### Fixed
- Ô độ phủ của ma trận đề ghi "n câu mỗi đề", "Ngân hàng: x câu · cần ≥ y" và badge "Đủ" hoặc "Thiếu n", thay cho phân số "Đạt 4/3". Mức 3 lần số câu mỗi đề là mức tối thiểu, không phải tổng, nên trước đây tử số thường lớn hơn mẫu số. Caption của bảng giải thích lại cách đọc ô.

### Changed
- Phần xác minh CV đổi từ phần D thành phần C trên mọi màn (ma trận đề của Trung tâm, phòng thi, khối chỉ số tin cậy CV khi chấm tay) và trong mã `CV_VERIFICATION_PART`. Đề thi (`POST /api/preferences/{id}/exam/start`, `GET /api/exam-sessions/{id}`) ghi `part` của câu là `A`, `B` hoặc `C`. Không có dữ liệu đã lưu nào chứa chữ phần, nên không cần migration.
- Prompt `cv_verification/v1`, `cv_verification_check/v1` và mô tả `CvVerificationCheckItem` trong output schema vẫn ghi "part D", vì prompt đã phát hành không sửa được. Sẽ đổi ở phiên bản prompt kế tiếp.

### Not done
- Chưa kiểm tay ở 360 / 768 / 1024 px (AC-4).

---

## [0.27.0] — 2026-11-19 — Nhà cung cấp LLM OpenAI và DeepSeek — v0.27.0

US-2.9. AI Service chạy được với OpenAI hoặc DeepSeek khi không có key Gemini hay Claude, chọn bằng `LLM_PROVIDER` (NFR-11, NFR-12, [CONTEXT D58](CONTEXT.md)). Agent và lõi gọi LLM không đổi.

### Added
- **Hai nhà cung cấp mới**: `LLM_PROVIDER=openai` (`OPENAI_API_KEY`, mặc định `gpt-6.2-sol`) và `LLM_PROVIDER=deepseek` (`DEEPSEEK_API_KEY`, mặc định `deepseek-flash`). Cả hai gọi Chat Completions qua thư viện `openai` 3.46.0. **Chỉ dùng với dữ liệu giả**, cho tới khi điều khoản xử lý dữ liệu ghi tên hai nhà cung cấp này.
  - OpenAI: JSON theo `json_schema` (`strict` khi schema cho phép), `store: false`. CV bản scan gửi dạng part `file`.
  - DeepSeek chỉ có `json_object`, nên JSON Schema của agent nằm trong một system message cố định. Pydantic kiểm mọi câu trả lời như với các nhà cung cấp khác. DeepSeek không đọc được CV bản scan: CV đó báo "Lỗi phân tích".
  - Từ chối, hết token, lỗi thử lại được và hết hạn mức được phân loại như với Gemini, Claude. `ai.llm_calls` ghi token và chi phí theo bảng giá; giá DeepSeek lấy giờ cao điểm, nên là cận trên.
- **Chấm phù hợp hàng loạt**: với OpenAI chạy qua Batch API (giá giảm 50%). Với DeepSeek, `ai-worker` gửi từng request với giá thường, tối đa `LLM_INLINE_BATCH_CONCURRENCY` (mặc định 16) request cùng lúc. Câu trả lời được lưu ngay, nên đọc lại batch sau lỗi không trả tiền lần nữa cho câu đã có.
- Migration `0042`: CHECK `provider` của `ai.llm_calls`, `ai.llm_batches` nhận `OPENAI`, `DEEPSEEK`.

### Changed
- Bộ poll batch không đọc batch của nhà cung cấp hay model khác cấu hình hiện tại. Batch đó chờ tới khi đặt lại `LLM_PROVIDER`, `LLM_MODEL` ([CONTEXT D46](CONTEXT.md)).
- Tài liệu: ARCHITECTURE (*Tech stack*, *Chọn model*), AGENTS (*Stack*, *Gọi LLM*), DEPLOY.md, `deploy/.env.example`, PRD, EPIC-2.

### Not done
- Chưa chạy với key thật (TASK-2.9.9): `evals/smoke_llm.py` cho `openai` và `deepseek`, chấm phù hợp một đợt demo. Chưa kiểm được `prompt_cache_breakpoint` trong Chat Completions và Batch, và `json_object` khi DeepSeek đang suy luận.
- Người dùng cần chạy `db:migrate` cho `0042`.

---

## [0.26.0] — 2026-11-18 — Câu hỏi xác minh CV và chỉ số tin cậy — v0.26.0

US-4.8. Bài test có thêm phần D, tùy chọn theo JD: 2–3 câu hỏi về dự án, kinh nghiệm, kỹ năng mà sinh viên đã khai trong CV. Câu trả lời được đối chiếu với CV và quy thành chỉ số tin cậy CV để tham khảo, **không** tính vào S_test, S_final hay phân bổ (FR-25, AD-2, [CONTEXT D57](CONTEXT.md)).

### Added
- **Bật phần D theo JD**: form ma trận đề có ô "Phần D – Xác minh CV" (Không dùng / 2 câu / 3 câu), sửa được tới khi khóa ngân hàng câu hỏi. API `GET`/`PUT /api/jds/{id}/exam-blueprint` có khối `cvVerification`; request không gửi khối này thì giữ nguyên cấu hình. Migration `0040` thêm cột cho `question_banks`, bảng `cv_verifications`, `cv_verification_questions`, cột `exam_sessions.verification_question_ids`.
- **Sinh câu hỏi**: khi đợt sang giai đoạn làm test, tác vụ quét mỗi phút gửi một job `CV_VERIFY_GENERATE` cho mỗi nguyện vọng của JD bật phần D. Agent mới `cv_verification` (prompt `cv_verification/v1`, effort `medium`) chỉ đọc các mục của hồ sơ đã che PII (BR-03). Sinh lỗi thì nguyện vọng đó không có phần D, sinh viên vẫn thi bình thường.
- **Phòng thi**: câu phần D nằm trong nhóm riêng có nhãn "Không tính điểm", tự lưu như câu tự luận, làm trong thời gian của bài test. Câu sinh xong sau khi sinh viên bắt đầu thi thì không được thêm vào bài. Số câu khi nộp bài gồm cả phần D.
- **Đối chiếu và chỉ số**: phiên đóng thì job `CV_VERIFY_EVALUATE` (prompt `cv_verification_check/v1`, đọc view `v_ai_cv_verification_answers` của migration `0041`) cho mỗi câu một nhận định kèm trích dẫn và lý do.
  - Câu bỏ trống là "Bỏ trống" do code đặt, không gọi LLM.
  - "Khớp" hoặc "Khớp một phần" mà trích dẫn không có trong câu trả lời thì bị hạ thành "Không khớp" (Nguyên tắc 5).
  - Code tính chỉ số = trung bình 1 / 0,5 / 0 / 0, ×100, làm tròn half-up; Cao ≥ 75, Trung bình ≥ 40, còn lại Thấp.
- **Xem chỉ số**: Trung tâm đọc qua `GET /api/exam-sessions/{id}/cv-trust`, và trong khối "Chỉ số tin cậy CV" của Sheet chấm tay, đặt sau ô nhập điểm. HR và sinh viên nhận `403`. `CvTrustService.getForPreference` sẵn cho màn HR của US-5.3.

### Changed
- `IconBadge` (`apps/web/src/shared/ui/icon-badge.tsx`) dùng chung cho các badge có icon: nhận định kỹ năng, mức cạnh tranh, phần D.
- Tài liệu: ARCHITECTURE (*Agent*, *Hàng đợi*, *Các bảng chính*, *Tác vụ định kỳ*), PRD GĐ5, EPIC-4, DESIGN §6 (badge phần D, chỗ đặt khối tham khảo trong Sheet chấm tay).

### Not done
- Chưa kiểm tay ở 360 / 768 / 1024 px (AC-1, AC-4, AC-7).
- Người dùng cần chạy `db:migrate` cho `0040`–`0041`.
- Job đã thất bại không được thử lại. Khối chỉ số chỉ hiện với bài nằm trong hàng đợi chấm tay. Chất lượng nhận định của LLM chưa được đo (US-6.3).

---

## [0.25.1] — 2026-11-16 — Tìm kỹ năng khi ô tìm còn trống — v0.25.1

US-2.8. Sửa lỗi tìm thấy khi điều tra US-1.8: log ngày 13/11 có bốn lần `GET /api/skills?limit=6` trả `500` lúc ADMIN gộp kỹ năng (FR-13, [CONTEXT D55](CONTEXT.md)).

### Fixed
- Ô chọn kỹ năng (duyệt, gộp kỹ năng, taxonomy) hiện gợi ý ngay khi mở, chưa cần gõ gì. Trước đây `GET /api/skills` không có `query`, hoặc `query` chỉ có khoảng trắng, `.`, `-`, `_`, `/`, trả `500`. Truy vấn sắp theo hằng `0` khi không có từ khóa, và PostgreSQL hiểu `ORDER BY 0` là số thứ tự cột. Nay API trả các kỹ năng đã duyệt theo tên. Thứ tự khi có từ khóa không đổi.

### Changed
- Sprint: đóng `sprint-2026-W45`, `sprint-2026-W46`; mở `sprint-2026-W47`, chuyển sang các story còn `review` và US-5.1, US-6.4.
- PRD › *Epics & User Stories*: bảng trạng thái ghi `review` và phiên bản cho US-2.7, US-2.8, US-3.1…US-3.6, US-4.1…US-4.5 (trước đây còn ghi `backlog`).

### Not done
- Chưa kiểm tay trên compose: ở màn gộp kỹ năng, mở ô chọn kỹ năng đích khi chưa gõ gì.

---

## [0.25.0] — 2026-11-16 — Sửa, hủy và xóa đợt sau khi mở — v0.25.0

US-1.10. Trước đây đợt rời *Nháp* thì tên, đối tượng và tham số bị khóa, mốc chỉ lùi được, và không xóa được đợt. Người dùng yêu cầu ngày 2026-11-15: "chỉnh sửa đợt xét tuyển sau khi mở, có thể chỉnh sửa hoặc xóa cho trung tâm" (FR-41, AD-8, [CONTEXT D56](CONTEXT.md)).

### Added
- **Sửa đợt đã mở** (`PATCH /api/campaigns/{id}`, chỉ `CENTER`). Đợt `CLOSED`, `CANCELLED` không sửa được gì (`409`). Mọi lần sửa cần lý do và ghi audit `CAMPAIGN_UPDATED_AFTER_OPEN`. Pha tính theo mốc: mốc kết thúc pha đã qua thì coi như đã sang pha sau, dù tác vụ định kỳ chưa chạy (`actualCampaignPhase` ở `@srm/shared`, web và API dùng chung). Sửa được:
  - tên;
  - đối tượng: chỉ thêm khóa hoặc ngành, chỉ trong pha nhận CV. SV mới thuộc đối tượng nhận "Đợt thực tập đã mở";
  - tham số, tới khi pha dùng nó bắt đầu (`CAMPAIGN_CONFIG_USED_FROM`). Tham số đã khóa trả `409 CAMPAIGN_CONFIG_LOCKED` kèm tên trường và pha;
  - mốc chưa qua: dời muộn hơn, hoặc sớm hơn nhưng cách hiện tại ít nhất 24 giờ.
- **Tính lại S_cv** khi đổi trọng số trong pha nhận CV: code tính lại các cặp đã chấm từ verdict đã lưu, không gọi lại AI. Lượt matching lúc hết hạn nộp CV cũng tính lại trước khi chạy, phòng khi listener lỗi.
- **Hủy đợt** (`POST /api/campaigns/{id}/cancel`, lý do bắt buộc), từ mọi pha *Nhận CV*…*Vòng bổ sung*. Đợt đã hủy (`CANCELLED`, trạng thái cuối):
  - dừng mọi thao tác và tác vụ định kỳ;
  - ẩn với sinh viên và HR (`404`);
  - giữ nguyên CV, JD, nguyện vọng, bài test và nhật ký;
  - không duyệt JD, không sinh câu hỏi (không tốn lượt gọi AI). Hai chặn này cũng áp dụng cho đợt đã đóng.
  - Migration `0039` thêm `CANCELLED` vào CHECK `campaigns.status` và hai loại thông báo mới.
- **Xóa đợt chưa có dữ liệu** (`DELETE /api/campaigns/{id}?rowVersion=`), có audit `CAMPAIGN_DELETED`. Khóa ngoại của DB quyết định đợt có dữ liệu hay không; đợt có dữ liệu trả `409 CAMPAIGN_HAS_DATA`.
- **Thông báo** trong app và email cho SV thuộc đối tượng và HR của các công ty có JD trong đợt:
  - `CAMPAIGN_DEADLINES_CHANGED`: mốc trước và sau, lý do. Một lần sửa chỉ báo một lần; SV vừa được thêm trong cùng lần sửa chỉ nhận thông báo mở đợt;
  - `CAMPAIGN_CANCELLED`: lý do hủy.
- **Giao diện** trang đợt của cổng Trung tâm:
  - form theo pha thực tế: giá trị đối tượng cũ không có nút xóa; tham số đã khóa chỉ đọc, ghi "Đã dùng từ giai đoạn …"; lịch chặn ngày sớm hơn 24 giờ tới; một ô lý do;
  - khung "Hủy hoặc xóa đợt" cuối trang, hai `AlertDialog`. Đợt có dữ liệu thì hộp thoại xóa gợi ý "Hủy đợt thay vì xóa";
  - nhãn "Đã hủy". *CV cần xử lý*, *Duyệt JD*, *Chấm tay* không còn liệt kê đợt hủy, kể cả với "Tất cả đợt";
  - màn JD của HR ghi "Đợt đã hủy"; JD nháp của đợt hủy chỉ đọc.

### Changed
- `GET /api/me/exams` bỏ qua đợt đã hủy và hiện đợt gần nhất còn lại của SV.
- Trọng số S_cv được đọc trong giao dịch ghi S_cv (`FOR SHARE`), cả khi tính lại lẫn khi nhận kết quả Matching, nên một lần đọc cũ không ghi đè điểm theo trọng số mới.
- Tài liệu:
  - PRD: FR-41;
  - ARCHITECTURE: *Các module* (`campaign`, `notification`), *Các bảng chính* (`campaigns`), *API architecture*;
  - DESIGN §6: badge "Đã hủy", hộp thoại hủy/xóa, form sửa một phần theo giai đoạn;
  - AGENTS › *Mẫu có sẵn*: dòng chặn thao tác theo pha thêm `assertNotFinal`, `actualCampaignPhase`;
  - US-5.5, US-6.1, US-6.5 thêm ghi chú về đợt `CANCELLED`;
  - LESSONS: thêm §48.

### Not done
- Chưa kiểm tay AC-10 (360 / 768 / 1024 px) theo checklist trong story.
- Người dùng chạy `db:migrate` để áp `0039` trước khi thử.

---

## [0.24.1] — 2026-11-15 — Màn Hồ sơ mở đúng đợt — v0.24.1

US-1.8. Sửa lỗi người dùng báo ngày 2026-11-15: "CV của SV mất sau khi đăng nhập tài khoản khác". Dữ liệu không mất. Trung tâm vừa mở một đợt mới cùng khóa và ngành, và màn "Hồ sơ" mở đợt mới nhất đang nhận CV, nơi SV chưa nộp CV (FR-6, [CONTEXT D55](CONTEXT.md)).

### Fixed
- Màn "Hồ sơ" của sinh viên mở đợt có CV của mình thay vì đợt mới nhất đang nhận CV. Trước đây, khi Trung tâm mở thêm một đợt cùng khóa và ngành, CV trông như đã mất. Không có `?campaign=` hợp lệ thì màn chọn theo thứ tự:
  1. đợt đang nhận CV mà SV đã có CV;
  2. đợt đang nhận CV khác;
  3. đợt của CV mới nhất, chưa đóng (như "Nguyện vọng", D47);
  4. đợt mới nhất.

  Quy tắc là hàm thuần `pickProfileCampaign` ở `@srm/shared`, có unit test.
- Ô chọn đợt cho biết đợt nào đã có CV ("Đã có CV" / "Chưa nộp CV"). Đang xem một đợt chưa có CV trong khi một đợt khác chưa đóng đã có, màn chỉ ra đợt đó, kèm nút "Xem CV đã nộp" (nút Back của trình duyệt quay lại đợt đang xem).
- Thông báo trong app và email "Đợt thực tập đã mở", "Sắp hết hạn nộp CV" và "Chưa phân tích được CV" mở đúng đợt được nêu (`/sv/cv?campaign=<id>`), không còn phụ thuộc đợt mặc định.

### Changed
- `takesCvs` và quy tắc đợt của CV mới nhất (`campaignOfNewestActiveCv`) chuyển từ web sang `packages/shared/schemas/student-campaign.ts`; trang chủ SV dùng chung các hàm này.
- Tài liệu:
  - DESIGN §6: `select` có dòng phụ trong mục, `alert` có nút dài;
  - PRD › *Epics & User Stories*, EPIC-1, EPIC-2, lộ trình, AGENTS › *Trạng thái*: thêm US-1.8, US-1.9, US-2.8 (43 story);
  - mở `sprint-2026-W46` cho US-1.8, vì W45 đã qua ngày kết thúc; W45 vẫn mở với các story `review`;
  - LESSONS: thêm §46, §47.

### Not done
- Chưa kiểm tay AC-2 đến AC-6 (ca sự cố trên compose, `?campaign=999`, 360 / 768 / 1024 px).
- Bản CV nộp trùng vào đợt 6 trên DB dev vẫn còn; giữ hay bỏ do người dùng quyết.

---

## [0.24.0] — 2026-11-11 — Chấm tay câu tự luận — v0.24.0

US-4.5. Cán bộ Trung tâm chấm lại các câu tự luận mà Grader chuyển sang, theo từng tiêu chí của rubric, và không thấy danh tính sinh viên. Giảng viên chấm bằng tài khoản `CENTER`. Code cộng điểm, lưu điểm kèm audit, rồi công bố kết quả qua `finalizeIfReady` (FR-23, BR-03, BR-13, AD-2, AD-8, [CONTEXT D54](CONTEXT.md)).

### Added
- **API** (chỉ `CENTER`; `HR`, `STUDENT`, `ADMIN` nhận `403`):
  - `GET /api/campaigns/{id}/grading-queue?reason=&limit=&offset=`: các câu `needs_human` chưa có điểm, nhóm theo phiên ("Bài #id"). Lọc được theo lý do, phân trang theo phiên, có `totalSessions` và `totalAnswers`;
  - `GET /api/exam-answers/{id}/manual-grading`: đề, rubric, đáp án mẫu, bài làm, lý do chuyển và hai lượt chấm của Grader. Response là whitelist, không có trường nào của SV (BR-03). Câu đã chấm vẫn mở được, ở chế độ chỉ đọc;
  - `PUT /api/exam-answers/{id}/manual-grade`: gửi điểm nguyên cho từng tiêu chí, ghi chú (không bắt buộc) và `rowVersion`. Điểm sai luật thì `400` kèm `criteria.N.points` (`manualGradeCriteriaSchemaFor`). API khóa dòng; câu đã chấm thì `409 EXAM_ANSWER_ALREADY_GRADED`, lệch phiên bản thì `409 ROW_VERSION_CONFLICT`; mỗi lần chấm ghi audit `EXAM_ANSWER_GRADED_MANUALLY`. Sau commit, nếu phiên hết câu chờ thì API gọi `finalizeIfReady`. Response báo một trong `PUBLISHED`, `AFTER_TESTING_END`, `WAITING_OTHER_ANSWERS`, `NEXT_SWEEP`; lỗi xảy ra sau commit vẫn trả `200`.
- **Cột** (migration `0038`): `exam_answers` thêm `id` (identity, unique), `row_version`, `manual_grading` JSONB, `graded_by`, `graded_at`. Hai CHECK: ba cột chấm tay cùng có hoặc cùng không; `manual_grading` chỉ có ở câu `needs_human` đã có `final_score`.
- **Giao diện** `/admin/grading` (mục "Chấm tay"):
  - bảng hàng đợi nhóm theo bài, lọc theo đợt và lý do, phân trang;
  - `Sheet` chi tiết: một ô điểm cho mỗi tiêu chí, tổng tự cộng, `AlertDialog` xác nhận trước khi lưu;
  - nút Back của trình duyệt đóng `Sheet`.

### Changed
- Mọi lệnh UPDATE `exam_answers` của US-4.4 giờ tăng `row_version`.
- Tài liệu:
  - ARCHITECTURE: *API architecture*, *Các bảng chính* (`exam_answers`);
  - PRD: FR-23;
  - DESIGN: §6, §8;
  - AGENTS › *Mẫu có sẵn*: thêm dòng form chấm theo tiêu chí, sửa dòng bài test đã nộp;
  - LESSONS: thêm §43–§45.

---

## [0.23.0] — 2026-11-10 — Chấm bài, S_test và S_final — v0.23.0

US-4.4. Trắc nghiệm được chấm bằng code lúc đóng phiên; Grader chấm mỗi câu tự luận hai lần độc lập qua batch; code quyết định câu nào chuyển cán bộ chấm, tính S_test, điểm phần, bản đồ năng lực và S_final theo NV, rồi công bố kết quả sau `testing_end` (FR-22, BR-07, BR-13, AGENTS › Nguyên tắc 1, 2, 9, 12, [CONTEXT D53](CONTEXT.md)).

### Added
- **Cách tính điểm** (`assessment/domain/scoring.ts`, hàm thuần, phân số bigint, làm tròn half-up một lần): mọi câu trong một phần ngang nhau (`w_q = tỷ trọng phần / số câu`), `S_test = Σ w_q · r_q`, điểm kỹ năng cùng trọng số (gộp theo `skillKey`), `S_final = α·S_cv + β·S_test`. `ratio.ts` chuyển sang `@srm/shared/scoring` cho các module dùng chung.
- **Chuyển cán bộ chấm** (`decideNeedsHuman`): hai lượt lệch > 15% thang điểm (`RUNS_DIVERGE`), độ tự tin `LOW`, cờ `INSTRUCTION_IN_ANSWER` (`FLAGGED`), lượt AI lỗi (`AI_FAILED`), S_test cách θ_test ≤ 5 điểm (`NEAR_THRESHOLD`). Câu chờ cán bộ chấm giữ NV ở `PENDING_TEST` cho US-4.5.
- **Grader** (`ai-service/app/agents/grader/`, prompt `grader/v1`): đọc `core.v_ai_essay_answers` (đề, rubric, đáp án mẫu, bài làm; không có cột nào của SV), hai request mỗi câu qua Message Batches, kiểm số tiêu chí và khoảng điểm (sai thì vào vòng batch sau, tối đa 3 vòng), refusal gửi lại đồng bộ. Bài làm bọc `untrusted("bai_lam")`. Hợp đồng `ESSAY_GRADE` (`ai.essay.grade`), 14 fixture, `evals/smoke_llm.py --grader`.
- **Backend**:
  - `EssayGradingService` gửi job theo đợt (≤ 5000 phiên mỗi run, `job_id` ghi trước khi gửi, ghim prompt theo đợt); `EssayResultsHandler` lưu từng lượt một lần vào `exam_answers.ai_grading`, kiểm lại điểm theo rubric;
  - `GradingService.finalizeIfReady`: một giao dịch tính điểm, chuyển NV `PENDING_TEST → TEST_GRADED` kèm S_final và S_cv đã dùng, ghi `results_published_at`, gửi thông báo `EXAM_RESULT_PUBLISHED` (trong app và email). Lệch `row_version` hay thiếu S_cv thì rollback, tác vụ quét thử lại;
  - `GradingScheduler` mỗi 5 phút (khóa `4401`): run quá 7 ngày chuyển `STALE`, gửi lại run chưa tới broker, gửi job khi đợt qua `testing_end` và không còn phiên mở, công bố phiên đủ điểm;
  - `ThresholdScheduler` mỗi 10 phút (khóa `4402`): NV `TEST_GRADED` có S_test < θ_test chuyển `BELOW_THRESHOLD` sau `appeal_window_hours` (mặc định 48) kể từ lúc công bố; điểm móc `THRESHOLD_HOLDS` cho US-4.6.
- **Bảng và cột** (migration `0034`–`0037`): điểm và cờ của `exam_sessions`, điểm và lượt chấm của `exam_answers`, bảng `essay_grading_runs`, `preferences.s_final` và `s_cv` (CHECK theo trạng thái), view `v_ai_essay_answers`, loại job và loại thông báo mới.
- **API**:
  - `GET /api/exam-sessions/{id}/result` (chỉ `STUDENT` chủ phiên; phiên của người khác là `404`, phiên đang làm là `409 EXAM_NOT_CLOSED`): `GRADING` hoặc điểm, NV, bản đồ năng lực, điểm và nhận xét từng tiêu chí của câu tự luận; không có đáp án, chữ của rubric hay đáp án mẫu;
  - `POST /api/campaigns/{id}/essay-grading` (chỉ `CENTER`, pha `TESTING`/`ALLOCATION_REVIEW`): gửi sớm các bài đã nộp;
  - `GET /api/me/exams` thêm `resultState`.
- **Giao diện**: trang kết quả `/sv/exams/:sessionId/result` (dùng tốt ở 360 px), nút "Xem kết quả" trên `/sv/exams`, nút "Chấm tự luận" kèm hộp thoại xác nhận trên trang đợt.

### Changed
- Đóng phiên chấm luôn trắc nghiệm trong một savepoint; chấm lỗi không giữ phiên mở.
- ARCHITECTURE: *Tác vụ định kỳ*, *Pipeline › Grader*, *Các bảng chính*, *Hàng đợi*. PRD: *Điểm test (S_test)*, FR-22. EPIC-3 (phá hòa thuộc US-5.1), EPIC-4. AGENTS › *Mẫu có sẵn*: `finalizeIfReady`, `PreferenceGradingService`, `@srm/shared/scoring`. LESSONS §42 mới, §12 và §33 thêm dòng 0.23.0.

---

## [0.22.0] — 2026-11-08 — Phòng thi — v0.22.0

US-4.3. Sinh viên làm bài test cho từng nguyện vọng trên điện thoại hoặc máy tính, mỗi bài một lần. Server rút đề, quyết định giờ hết hạn, tự lưu bài làm và tự đóng bài khi hết giờ; đáp án không rời server (FR-20, BR-05, BR-06, NFR-9, NFR-10, [CONTEXT D51, D52](CONTEXT.md)).

### Added
- **Rút đề** (`drawExam`, hàm thuần): đúng số câu mỗi ô của ma trận từ câu `VALIDATED` của ngân hàng đã khóa, xáo câu (phần A trước, phần B sau) và xáo phương án theo `seed` lưu trong phiên. Mã mờ của phương án lấy từ `crypto.randomInt`, khác nhau giữa các phiên. Property test: mọi đề cùng số câu mỗi ô và cùng thời lượng (BR-05); cùng seed cho cùng đề.
- **Bảng** `exam_sessions` (unique `(student_id, bank_id)` cho BR-06, CHECK hạn và `submitted_at`), `exam_answers`, `exam_events`; trạng thái `IN_PROGRESS → SUBMITTED | EXPIRED` (`packages/shared/states/exam-session.ts`). Migration `0032`, `0033`.
- **API** (chỉ `STUDENT`; NV, phiên của SV khác là `404`):
  - `GET /api/me/exams`: NV của đợt gần nhất kèm trạng thái bài test, thời lượng, số câu, thời gian còn lại nếu bắt đầu ngay;
  - `POST /api/preferences/{id}/exam/start`: bắt đầu lần hai thì trả lại phiên đang mở, đã nộp thì `409 EXAM_ALREADY_TAKEN`;
  - `GET /api/exam-sessions/{id}`: làm tiếp với đúng đề, thứ tự, câu đã lưu và hạn cũ;
  - `PUT /api/exam-sessions/{id}/answers`: một script Lua trong Redis kiểm chủ phiên, hạn theo đồng hồ server và mã phương án rồi ghi, không truy vấn PostgreSQL;
  - `POST /api/exam-sessions/{id}/submit`: Redis đóng phiên trước, rồi một giao dịch ghi `exam_answers` và chuyển trạng thái; phát `exam.session.closed` cho US-4.4.
- **Giờ hết hạn**: `deadline_at = min(started_at + T_test, testing_end)`; ân hạn 10 giây cho lần lưu và nộp đến muộn, `submitted_at` không vượt `deadline_at`.
- **Giới hạn tần suất** `@RateLimit` (`common/rate-limit`): bắt đầu 10, xem phiên 30, tự lưu 120, nộp 10, danh sách 30 lần mỗi phút; quá thì `429 RATE_LIMITED` kèm `Retry-After`.
- **Tác vụ quét** `ExamScheduler` mỗi phút (advisory lock `4301`): đóng phiên đã qua hạn và ân hạn thành `EXPIRED`; sau `testing_end`, hủy NV `PENDING_TEST` chưa làm test (`TEST_NOT_TAKEN`) và gửi thông báo `EXAM_NOT_TAKEN` trong app và email.
- **Giao diện**:
  - trang "Bài test" `/sv/exams`: mỗi NV một thẻ, cảnh báo "chỉ làm một lần" và khi hạn làm test còn ít hơn thời lượng bài, hộp thoại xác nhận trước khi bắt đầu;
  - phòng thi `/sv/exam/:sessionId` ngoài khung cổng SV: đồng hồ theo giờ server, chỉ báo "Đã lưu / Đang lưu / Mất kết nối – sẽ lưu lại", lưới số câu, hộp thoại nộp bài, hỏi trước khi rời phòng;
  - câu chưa lưu được giữ trong `localStorage` và gửi lại khi có mạng; hết giờ thì khóa ô nhập, gửi nốt phần còn chờ rồi nộp;
  - việc "Làm bài test" ở trang chủ SV.

### Changed
- `RedisModule` đóng kết nối đã đứt bằng `disconnect()` thay vì để `quit()` ném lỗi lúc tắt app.
- ARCHITECTURE: *Các bảng chính*, *Redis*, *Phòng thi*, *Tác vụ định kỳ*. PRD GĐ5: hạn phiên không vượt `testing_end`. DESIGN.md §6, §10 (`formatMinutes`, `formatCountdown`), §12 (phòng thi). AGENTS › *Mẫu có sẵn*: rate limit, Lua Redis, bài test đã nộp, loại thông báo mới.

---

## [0.21.0] — 2026-11-07 — Validator và khóa ngân hàng câu hỏi — v0.21.0

US-4.2. Chỉ câu đã qua Validator mới được dùng để rút đề. Khi mọi ô của ma trận đủ câu đạt, Trung tâm khóa ngân hàng; sau đó DB giữ nguyên ngân hàng, loại câu thì tăng phiên bản (FR-18, BR-05, BR-18, [CONTEXT D50](CONTEXT.md)).

### Added
- **Validator** (`ai-service/app/agents/validator/`), chạy trong job sinh câu:
  - mỗi lượt là một lời gọi LLM mới cho ≤ 15 câu trắc nghiệm hoặc ≤ 5 câu tự luận, `effort: high`, prompt `validator/v1`. Request không có đáp án, giải thích, đáp án mẫu hay điểm tối đa;
  - LLM tự giải và trả từng mục checklist; code so đáp án và quyết định `VALIDATED`/`REJECTED` kèm mọi mã lý do. Độ khó chỉ bị loại khi lệch 2 bậc;
  - nhóm bị từ chối thì gửi lại từng câu, câu vẫn bị từ chối thì loại với `VALIDATOR_REFUSAL`. Nhóm sai schema thì chia đôi gửi lại. Ngân sách token được kiểm trước mỗi lượt gửi lại;
  - kết quả lưu ở `ai.question_validations` và `questions.validation`, kèm `model` và `prompt_version`.
- **Test Generator đếm độ phủ theo câu đạt**: ô đủ khi có 3× câu `VALIDATED`. Draft chưa kiểm của run trước được kiểm trước vòng đầu, mỗi ô chỉ gửi số câu nó cần. Câu gửi hai lần vẫn chưa có kết quả thì ô sinh câu khác thay. Prompt `test_generator/v2` kèm lý do loại; `MAX_TOKENS_PER_JOB` 400K → 600K.
- **Trạng thái câu và ngân hàng** (`packages/shared/states`): `DRAFT → VALIDATED | REJECTED`, `VALIDATED → RETIRED`; `OPEN → LOCKED`. `transitionTo` có tùy chọn `set`, ghi cột khác của cùng dòng trong cùng lệnh UPDATE.
- **Khóa ngân hàng** `POST /api/question-banks/{id}/lock` `{ rowVersion }`, chỉ `CENTER`. Mã `409`: `QUESTION_BANK_INCOMPLETE` (kèm ô thiếu), `QUESTION_GENERATION_RUNNING`, `QUESTION_BANK_JD_OUTDATED`, `QUESTION_BANK_LOCKED`, lệch `row_version`. Phiên bản JD được đọc lại trong giao dịch khóa.
- **Migration** `0030` (`questions.validation`, `question_banks.status`, `ai.question_validations`) và `0031` (trigger). Sau khi khóa, DB không nhận thêm hay xóa câu, chỉ cho `VALIDATED → RETIRED`; ma trận, `locked_at` không đổi được, `version` chỉ tăng.
- **`QuestionBankService`**:
  - `getDrawableQuestions(bankId)` cho phòng thi: câu `VALIDATED` của các ô có trong ma trận; `answerKey` chỉ dùng phía server;
  - `retireQuestion()`: ngân hàng đã khóa thì tăng `version` và ghi audit.
- **Seed** `pnpm --filter @srm/api db:seed:question-bank` (hàm `seedLockedQuestionBank(db)` cho test): một JD Backend Java đã duyệt, ngân hàng đã khóa có 66 câu `VALIDATED`, không gọi LLM.
- **Tab "Ngân hàng câu hỏi"**:
  - mỗi ô hiện số câu Đạt / Bị loại / Chờ kiểm và lý do loại;
  - thẻ "Khóa ngân hàng" có hộp thoại xác nhận; nút tắt thì có lý do; đã khóa thì hiện giờ khóa và phiên bản;
  - banner khi JD có yêu cầu mới.

### Changed
- JD có phiên bản yêu cầu mới (BR-18): ngân hàng chưa khóa thì khóa và "Sinh câu còn thiếu" bị chặn tới khi lưu lại ma trận; câu của kỹ năng đã bỏ không được tính. Ngân hàng đã khóa giữ nguyên.
- `evals/smoke_llm.py --bank` chạy cả Validator và in số câu bị loại theo mã.
- ARCHITECTURE: bảng *Agent*, *Pipeline › Test Generator*, *Các bảng chính*. DESIGN.md §6: badge "Đã khóa", hộp thoại khóa ngân hàng.

---

## [0.20.0] — 2026-11-06 — Ma trận đề và Test Generator — v0.20.0

US-4.1. Mỗi JD đã duyệt có một ma trận đề và một ngân hàng câu hỏi nháp. AI sinh câu theo ma trận, gấp 3–5 lần số câu mỗi ô; code chọn ô, kiểm từng câu và loại câu trùng (FR-18, BR-05, [CONTEXT D49](CONTEXT.md)). Validator và khóa ngân hàng thuộc US-4.2.

### Added
- **Ma trận đề mặc định** (`buildDefaultBlueprint`, hàm thuần):
  - phần A 20 câu trắc nghiệm 4 phương án, chia cho kỹ năng `must_have` theo trọng số và theo độ khó Dễ/TB/Khó = 40/45/15;
  - phần B 2 câu tự luận độ khó TB cho 2 kỹ năng trọng số cao nhất;
  - tỷ trọng 60/40, thời gian bằng `t_test_minutes`.

  Tổng hàng, tổng cột luôn đúng và tất định (test cố định ví dụ GĐ5, property test).
- **`examBlueprintRequestSchema(requirements)`**: tổng ô bằng số câu, tỷ trọng cộng 100, phần B 2–3 câu, kỹ năng thuộc yêu cầu của JD, không có ô trùng. Không có phần C (Q7).
- **Module `assessment`**:
  - Duyệt JD thì tạo ngân hàng và gửi job `ai.questions.generate`; `job_id` được ghi trước khi gửi.
  - `GET`/`PUT /api/jds/{id}/exam-blueprint` và `POST /api/jds/{id}/question-bank/generate` ("Sinh câu còn thiếu"), chỉ cho `CENTER`.
  - Mã `409`: `QUESTION_BANK_LOCKED`, `QUESTION_GENERATION_RUNNING`, `JD_NOT_APPROVED`, lệch `row_version`.
  - Run không còn chờ được kết quả thì đóng `STALE`: chưa gửi sau 15 phút, hoặc chạy quá 24 giờ.
- **Bảng** `question_banks` (một ngân hàng mỗi JD, Q2 chốt một phần), `question_generation_runs`, `questions` (`answer_key` tách khỏi `content`), `ai.question_drafts`, view `core.v_ai_question_banks`. Migration `0028`, `0029`.
- **Test Generator** (`ai-service/app/agents/test_generator/`):
  - Vòng lặp do code điều khiển, tối đa 12 vòng và 400K token mỗi job, kể cả các lần chạy lại.
  - Ba công cụ là hàm code: `get_blueprint_coverage`, `find_similar_questions`, `submit_questions`.
  - Câu sai bị loại kèm lý do riêng; câu trùng (cùng nội dung hoặc cosine ≥ 0,9) bị loại kèm câu gần nhất.
  - Hai phần thay phiên nhau, ô ít được hỏi nhất đi trước.
  - Prompt `test_generator/v1`. `LLMResult.usage`. `evals/smoke_llm.py --bank` để đo chi phí một ngân hàng.
- **Tab "Ngân hàng câu hỏi"** ở trang duyệt JD:
  - trạng thái lượt sinh (tự cập nhật mỗi 5 giây khi đang sinh), độ phủ từng ô, danh sách ô còn thiếu, nút "Sinh câu còn thiếu";
  - bảng ma trận và form sửa kiểm bằng cùng schema với API.

### Changed
- ARCHITECTURE: Test Generator là workflow lặp do code điều khiển; ma trận đề nằm ở `question_banks.blueprint`, không còn ở `job_descriptions`.
- PRD: Q2 chốt một phần, Q7 chốt.
- DESIGN.md §6: tab trên trang chi tiết, bảng ma trận, badge ngân hàng câu hỏi. §8: resolver tự viết.

---

## [0.19.0] — 2026-11-04 — Mức cạnh tranh và gợi ý ít cạnh tranh — v0.19.0

US-3.4. Khi chọn nguyện vọng, sinh viên thấy mức cạnh tranh của từng JD, cập nhật ngay khi sinh viên khác đổi NV, và thấy nhãn "Phù hợp – ít cạnh tranh". Hết hạn chọn NV, Trung tâm được báo các JD có ít NV hơn chỉ tiêu. Đây là biện pháp 1 và 4 của PRD › *Cơ chế hỗ trợ JD ít hồ sơ*. Toàn bộ là phép đếm, không dùng LLM (FR-17, [CONTEXT D48](CONTEXT.md)).

### Added
- **Mức cạnh tranh** Thấp / Trung bình / Cao theo số NV / chỉ tiêu (`competitionLevel`, so số nguyên, tỷ lệ bằng ngưỡng rơi vào mức cao hơn).
  - Tham số đợt `competition_thresholds`, mặc định `{ low_below: 1, high_from: 3 }`. Form đợt có hai ô số; đợt cũ nhận mặc định khi đọc.
  - Mọi thứ hạng NV tính như nhau.
- **Bộ đếm Redis `competition:{jdId}`**, hết hạn ở `preference_end`. DB vẫn là nguồn sự thật.
  - Sau mỗi lần lưu hoặc tự gán NV, các JD bị thêm hoặc bỏ được đếm lại từ DB dưới khóa `pg_advisory_xact_lock(3401, hashtext(jdId))` rồi ghi đè.
  - Key bị mất được dựng lại ở lần đọc sau; ghi hoặc đếm lại lỗi thì key bị xóa để đọc lại từ DB.
  - Trong một process các lần đếm lại chạy lần lượt và gộp JD đang chờ.
- **Sự kiện SSE `competition.updated`** trên kênh mới theo đợt `notify:campaign:{campaignId}:students`. Chỉ SV có CV `active` trong đợt nhận; sự kiện không chứa thông tin của SV đã đổi NV.
- **`GET /api/me/shortlist`** thêm `competition: { nvCount, quota, level }` và `lowCompetitionSuggestion` cho mỗi JD.
- **Màn Nguyện vọng**: huy hiệu mức cạnh tranh (chữ kèm icon) trên thẻ gợi ý và từng dòng NV. Tab Gợi ý chia nhóm "Phù hợp – ít cạnh tranh" và "JD gợi ý khác", mỗi nhóm theo S_cv giảm dần. Mức cập nhật tại chỗ qua SSE.
- **Thông báo `JD_LOW_PREFERENCES`** (trong app + email) cho mọi tài khoản CENTER: các JD có NV < chỉ tiêu, đếm từ DB.
  - Gửi sau Q6 lúc đợt sang `TESTING` và ở mỗi lượt quét `preference-auto-assign`, khi Q6 không còn SV chờ gán.
  - `dedupe_key` chặn gửi trùng. Migration `0027` thêm loại thông báo.

### Changed
- `matching.preferences.replaced` chỉ mang các JD bị thêm hoặc bỏ; sắp lại thứ tự NV thì `jdIds` rỗng.
- Sửa tham số đã khóa của đợt so theo giá trị, nên gửi lại `competition_thresholds` không đổi không bị coi là sửa.

---

## [0.18.0] — 2026-11-04 — Shortlist và chọn nguyện vọng — v0.18.0

US-3.3. Sinh viên xem các JD được gợi ý, kèm S_cv và giải thích, rồi chọn và sắp tối đa N_NV nguyện vọng ngay trên điện thoại. Danh sách khóa khi hết hạn. Sinh viên không chọn được hệ thống tự gán (Q6) (FR-15, FR-16, BR-04, [CONTEXT D47](CONTEXT.md)).

### Added
- **`GET /api/me/shortlist`** (chỉ STUDENT). Lấy đợt có CV `active` mới nhất của SV.
  - JD đủ điều kiện có S_cv ≥ θ_cv, sắp giảm dần. Mỗi JD có:
    - thành phần điểm;
    - từng kỹ năng: verdict, kiểu khớp, bậc, nguồn trong CV;
    - độ phủ theo vùng, ngoại ngữ CEFR, ngành;
    - dự án, kèm trích dẫn không khớp CV;
    - kỹ năng còn thiếu, điểm mạnh, gợi ý, nhận xét.
  - JD không đủ điều kiện có lý do. `state` phân biệt `NO_CONFIRMED_CV`, `SCORING`, `READY`.
- **`PUT /api/me/preferences`**: thay cả danh sách NV trong một giao dịch, có audit `PREFERENCES_REPLACED`, dưới khóa advisory theo SV.
  - `422` có mã cho: quá N_NV, JD ngoài shortlist, JD trùng, `rank` hở, chưa đủ khi bắt buộc.
  - `409` ngoài pha hoặc sau `preference_end` theo giờ server.
- **Bảng `core.preferences`** (migration `0026`): ràng buộc DB cho BR-04, `CHECK rank ≥ 1`, `row_version`.
- **Vòng đời hồ sơ ứng tuyển** trong `packages/shared/states/application.ts`: 13 trạng thái, 17 chuyển theo PRD, nhãn tiếng Việt. Thêm `applicationLifecycle` cho `transitionTo`.
- **Tham số đợt** `no_preference_policy` (`AUTO_ASSIGN_TOP_SCV` mặc định | `NONE`) và `require_full_preferences` (mặc định `false`). Form đợt của Trung tâm có hai ô chọn cho chúng.
- **Q6**: SV có shortlist mà chưa có NV khi đợt sang `TESTING` được gán các JD đầu shortlist, kèm audit và thông báo `PREFERENCES_AUTO_ASSIGNED` (IN_APP + EMAIL).
  - Tác vụ quét `preference-auto-assign` (10 phút, khóa 3304) gán bù khi lần chạy đầu lỗi, khi API khởi động lại, hoặc khi kết quả chấm về muộn.
- **Nhắc hạn chọn NV** (nguồn `preference-selection`) cho SV có shortlist mà chưa chọn.
- Sự kiện `matching.preferences.replaced`, `matching.preferences.auto_assigned` cho US-3.4.
- **Màn "Nguyện vọng"** (`/sv/preferences`):
  - hai tab trên điện thoại, hai cột từ 1024 px; giải thích JD trong `Sheet`;
  - danh sách NV kéo-thả bằng dnd-kit (cảm ứng, bàn phím) và nút lên/xuống;
  - dấu "Chưa lưu", hỏi lại khi rời trang chưa lưu; chỉ đọc sau hạn.
  - Trang chủ SV có việc "Chọn nguyện vọng".
- **Test**:
  - unit: bảng chuyển trạng thái, luật danh sách NV, phân loại shortlist (thêm property test: bản đọc gọn của Q6 cho cùng kết quả);
  - integration: shortlist, lưu NV (IDOR, gán thừa trường, đồng thời, khóa sau hạn, `transitionTo`), Q6 và tác vụ quét, nhắc hạn.

### Changed
- Lời nhắn của `PREFERENCE_NOT_IN_SHORTLIST` bỏ "của bạn" (DESIGN §9).
- `lockEntityInTx` dùng chung cho khóa advisory hai khóa (email mời HR, NV của SV).
- DESIGN §6: mẫu danh sách sắp xếp được (dnd-kit), cách dùng `tabs`, `sheet`, `progress`, `badge` cho màn Nguyện vọng.
- PRD: FR-15, FR-16 sang `in-progress`; bảng tham số GĐ0 thêm hai khóa. ARCHITECTURE: bảng `preferences`, module `matching`, tác vụ định kỳ, body `PUT /api/me/preferences`.

### Upgrade notes
- Chạy `pnpm install` (thêm `@dnd-kit/core` 6.3.1, `@dnd-kit/sortable` 10.0.0, `@dnd-kit/utilities` 3.2.2) và `pnpm --filter @srm/api db:migrate` (`0026`). Build lại image `api` và `web`.
- Chưa kiểm tay giao diện ở 360 / 768 / 1024 px (AC-14, AC-15, AC-19).

**Commit**: cc22be2

---

## [0.17.0] — 2026-11-03 — Matching Agent chạy hàng loạt — v0.17.0

US-3.2. Mọi cặp SV × JD của đợt được chấm phù hợp. Code lọc điều kiện cứng và chấm kỹ năng, ngoại ngữ, ngành; Matching Agent chỉ chấm dự án của top-M JD mỗi CV, qua batch của nhà cung cấp; backend tính S_cv (FR-14, AD-2, AD-12, [CONTEXT D46](CONTEXT.md)).

### Added
- **Lượt chấm phù hợp**: `POST /api/campaigns/{id}/matching-runs` (CENTER, trả `202`), và tự chạy khi đợt chuyển `INTAKE → PREFERENCE_SELECTION`.
  - Chạy được ở `INTAKE` và `PREFERENCE_SELECTION`. Mỗi đợt chỉ một lượt mỗi lúc: lượt thứ hai nhận `409 MATCHING_RUN_IN_PROGRESS`.
  - Cặp không đạt điều kiện cứng lưu lý do. Cặp đạt lưu verdict do code tính và `skill_fit`.
  - Chỉ top-M JD của mỗi CV được gửi qua `ai.match.run`. M là tham số đợt mới `match_top_m` (1–50, mặc định 10).
  - Cặp đã chấm với cùng phiên bản CV, JD, bộ luật và prompt thì không gửi lại. Prompt được ghim theo đợt.
- **Năm học** đọc bằng code từ hồ sơ đã xác nhận, cho điều kiện `min_study_year`: cụm "sinh viên năm N", nếu không có thì tính từ năm bắt đầu của mục học vấn đang học.
- **Matching Agent** (`matching/v1`): chấm dự án 0–4 theo mức liên quan, vai trò, độ phức tạp, kèm trích dẫn; viết điểm mạnh, gợi ý, tóm tắt bằng tiếng Việt. Yêu cầu JD nằm ở block `shared` của prompt (Claude gắn `cache_control`).
- **Kiểm trích dẫn** bằng RapidFuzz (`partial_ratio` ≥ 85 sau khi chuẩn hóa NFC, chữ thường, khoảng trắng), lưu ở `evidence_check`. Tạm chưa hạ điểm dự án khi trích dẫn không khớp.
- **Chế độ batch của `LLMClient`** cho Claude Message Batches, Gemini Batch API và fixture (`StructuredBatchClient`, `BatchProvider`).
  - Mỗi request được kiểm refusal và schema, ghi một dòng `ai.llm_calls` (cột mới `batch_id`) và một file `llm-logs`. Giá batch riêng, ghi đè bằng `LLM_BATCH_PRICING`.
  - Request lỗi, hết hạn, sai schema được gửi lại ở batch vòng sau, tối đa 3 vòng. Cặp bị từ chối được gửi lại đồng bộ; vẫn từ chối thì đánh dấu `needs_review`.
- **Bộ poll batch** trong `ai-worker`: job được ack ngay sau khi gửi batch. Batch chạy tiếp được khi worker khởi động lại hoặc có nhiều replica, nhờ lease trên `ai.llm_batches`, gia hạn trong lúc xử lý. Biến mới `LLM_BATCH_POLL_SECONDS` (mặc định 60).
- **Nhận kết quả**: backend ghép điểm dự án vào verdict của code và tự tính S_cv (AD-2), lưu kèm `rules_version`, `prompt_version`, `model` và bảng thành phần.
  - Kết quả về theo chunk tối đa 500 cặp. Nhận trùng không đổi dữ liệu.
  - `RecomputeScvService` tính lại S_cv khi đổi trọng số, không gọi LLM.
- Bảng `core.match_results`, `core.match_runs`, `ai.llm_batches`; view `core.v_ai_match_pairs` (migration `0024`, `0025`). Mã lỗi `MATCHING_RUN_IN_PROGRESS` và `MATCHING_RUN_TOO_LARGE` (409), `AI_UNAVAILABLE` (503).
- **Test**:
  - unit: năm học, top-M, kế hoạch lượt chấm, S_cv của một cặp;
  - integration: lượt chấm, nhận kết quả, nhận trùng, kết quả về trước khi API trả lời, JD đổi phiên bản, tính lại S_cv;
  - E2E: 3 SV × 4 JD với AI worker thật ở chế độ fixture;
  - pytest: request của hai nhà cung cấp, PII, trích dẫn, lỗi batch, bộ poll (khởi động lại, hai replica, gia hạn lease).

### Changed
- `AiGatewayService.dispatch` nhận `job_id` do bên gọi chọn.
- `ai.results` có kết quả loại `MATCH`; `MatchProjectRelevance` thêm `evidence`. JSON Schema và Pydantic sinh lại.
- AGENTS › Nguyên tắc 5 và *Mẫu có sẵn*; PRD › *Quy tắc bằng chứng*, guardrails; ARCH › pipeline Matching, *Chọn model*, *Các bảng chính*, *Hàng đợi*.

### Upgrade notes
- Chạy `pnpm --filter @srm/api db:migrate` (`0024`, `0025`). Build lại image `api` và `ai-worker` (`up -d --build`): worker cần `rapidfuzz` và prompt `matching/v1`.
- Chưa đo với key thật: `ai-service/evals/smoke_llm.py` cho batch, và thời gian, chi phí của 500 SV × 50 JD.

**Commit**: db5378c

---

## [0.16.0] — 2026-11-03 — Quy đổi ngoại ngữ CEFR và mức khớp ngành bằng code — v0.16.0

US-3.6. Chứng chỉ ngoại ngữ khác loại được so theo bậc CEFR, nên SV có IELTS không còn bị loại khỏi JD yêu cầu TOEIC. JD có thêm ngoại ngữ ưu tiên. Code chấm tiêu chí ngoại ngữ và mức khớp ngành; US-3.2 sẽ gọi các hàm này khi lưu kết quả (FR-40, AD-15, [CONTEXT D45](CONTEXT.md)).

### Added
- **Bảng `language-cefr/v1`** (`language-cefr.ts`): TOEIC (tổng hai phần), IELTS, TOEFL iBT cả thang 0–120 lẫn thang band 1–6 dùng từ 21/01/2026, TOEFL ITP, VSTEP/CEFR; nguồn ETS và ielts.org đọc ngày 03/11/2026. JLPT, TOPIK, HSK không có bảng.
- **So chứng chỉ khác loại qua CEFR** khi yêu cầu và mục của SV nêu cùng một ngôn ngữ, ở cả điều kiện cứng lẫn điểm; cùng loại vẫn so điểm gốc. Bậc CEFR ghi kèm điểm ("TOEIC 650 (B1)") chỉ là chú thích.
- **Ngoại ngữ ưu tiên** (`preferred_languages`) trong yêu cầu JD: ô riêng trên form HR, dòng riêng trong bản tóm tắt. Một ngôn ngữ không được nằm ở cả hai danh sách ("Tiếng Anh (TOEIC 550)" và "IELTS 7.0" là cùng ngôn ngữ); form và API báo lỗi ở mục ưu tiên.
- **Tiêu chí ngoại ngữ** (`scoreLanguage`): từng mục bắt buộc và ưu tiên có verdict; mục ưu tiên thiếu không quá một bậc, hoặc CV nêu ngôn ngữ mà không kèm chứng chỉ, là *Một phần*; trung bình từ 0,75 là *Đáp ứng*, từ 0,25 là *Một phần*. Kết quả kèm chuỗi yêu cầu và chứng chỉ của SV có bậc CEFR.
- **Mức khớp ngành** (`majorMatch`): 7 nhóm ngành với tên tiếng Việt, viết tắt và tên tiếng Anh (`packages/shared/schemas/majors.ts`), bảng đúng/gần theo nhóm vị trí; ngành không nhận ra là *khác* kèm cờ `major_unrecognized`.
- **Trợ giúp mức độ kỹ năng** trên form HR (Cơ bản / Khá / Thành thạo), lấy từ cùng hằng số với luật chấm bậc.
- **Prompt `jd_analyzer/v2`**: trích ngoại ngữ ưu tiên, định nghĩa ba mức theo khung bậc, ghi kỹ năng mềm bằng tên năng lực chuẩn của danh mục. `v1` giữ nguyên.
- **Test**: unit test ở mọi ngưỡng; property-based test (`fast-check`: `cefrOf` không giảm theo điểm, chứng chỉ cao hơn không trượt khi thấp hơn đã đạt, thêm một mục CV không làm verdict giảm, tất định); integration test cho lưu ngoại ngữ ưu tiên và bỏ mục trùng trong đề xuất AI; pytest cho prompt v2.

### Changed
- Bộ đọc ngôn ngữ và chứng chỉ chuyển từ `apps/api` sang `packages/shared/contracts/languages.ts`. Điểm IELTS và band TOEFL phải theo bước 0,5.
- `MatchEducation` thêm `major_unrecognized`; `MatchLanguageVerdict` thêm `required`, `held`. JSON Schema và Pydantic sinh lại.
- Tiêu chí ngoại ngữ của S_cv là rỗng khi JD không có ngoại ngữ bắt buộc lẫn ưu tiên.
- Đề xuất của JD Analyzer có mục ưu tiên trùng ngôn ngữ với mục bắt buộc: backend bỏ mục ưu tiên đó và ghi log, thay vì làm hỏng cả lần phân tích.
- Form HR hiện lỗi của từng mục trong ô danh sách (ngành, ngoại ngữ).
- PRD › *Quy đổi ngoại ngữ (CEFR)*, *Mức khớp ngành*; ARCH AD-15.

### Upgrade notes
- Migration `0023_jd_preferred_languages` điền `preferred_languages: []` cho yêu cầu JD đã có: chạy `pnpm --filter @srm/api db:migrate`. Build lại image `api`, `web` và `ai-worker`, để worker dùng `jd_analyzer/v2`.

**Commit**: ebe8c18

---

## [0.15.0] — 2026-11-02 — Hồ sơ kỹ năng chi tiết và khớp kỹ năng bằng code — v0.15.0

US-3.5. Code (không dùng LLM) ra verdict cho từng kỹ năng bắt buộc và bổ trợ của JD, kể cả kỹ năng mềm. Mỗi verdict kèm kiểu khớp, bậc bằng chứng T0–T4 và các mục CV làm nguồn, nên bằng chứng luôn chép từ CV. Đây là các hàm thuần trong `matching/domain/`; US-3.2 sẽ gọi chúng để lưu kết quả và lọc top-M (FR-40, AD-15, [CONTEXT D42, D44](CONTEXT.md)).

### Added
- **Bậc bằng chứng** (`skill-evidence.ts`, bộ luật `matching-rules/v1`):
  - nguồn lấy từ mục kỹ năng, công nghệ, tên, vai trò và mô tả của dự án, vị trí và mô tả của kinh nghiệm, tên chứng chỉ; một mục CV là một nguồn;
  - T1 chỉ có ở mục kỹ năng; T2 ≥ 1 dự án, kinh nghiệm hoặc chứng chỉ; T3 ≥ 2 dự án/kinh nghiệm; T4 các mục kinh nghiệm dùng kỹ năng, tổng ≥ 6 tháng;
  - bậc tính trên hợp nguồn của kỹ năng và mọi kỹ năng kéo theo nó (Spring Boot ⇒ Java);
  - quét văn bản tự do bằng n-gram 1–8 từ, cụm dài nhất trước, không vượt qua dấu hết câu; key ngắn và từ thông dụng ("Go", "Spring", "Excel", "Thống kê", "Oracle") chỉ khớp qua mục kỹ năng và công nghệ.
- **Mốc thời gian** (`period.ts`): đọc "09/2022", "T9/2022", "tháng 9 2022", "09/22", "2022-09-15", "2022" (tháng 6), "hiện tại", "đến nay"…; chỉ đọc ở mục kinh nghiệm; "hiện tại" là tháng của hạn nộp CV; các khoảng chồng nhau tính một lần.
- **Khớp kỹ năng** (`skill-match.ts`): EXACT hoặc IMPLIED theo bậc so với mức JD (Cơ bản T2, Khá T3, Thành thạo T4); không có thì kỹ năng cùng họ ≥ T2 cho *Một phần* (FAMILY), trừ ngoại ngữ; còn lại NOT_MET. Kỹ năng JD ngoài danh mục chỉ so theo key.
- **Kỹ năng mềm** (`soft-skill-signals.ts`, `soft-skill-signals/v1`): tín hiệu theo 12 năng lực chuẩn ("trưởng nhóm", "hackathon", "thuyết trình"…), đọc ở vai trò, vị trí, mô tả và chứng chỉ, bỏ qua câu nói về người khác ("làm việc với trưởng nhóm"); tự khai là T1; tín hiệu ở 1, 2, ≥ 3 mục là T2, T3, T4.
- **Độ phủ theo vùng** (`zone-profile.ts`) và **`skill_fit`** (`skill-fit.ts`) để xếp top-M, cùng cách tính và làm tròn với S_cv; hòa thì `jdId` tăng dần.
- **Prompt `cv_parser/v2`**: liệt kê đủ công nghệ của từng dự án (cả công nghệ chỉ có trong mô tả), ghi vai trò khi CV có, giữ kỹ năng mềm như CV viết. `v1` giữ nguyên; hồ sơ phân tích bằng v1 vẫn chấm được.
- **Test**: unit test, property-based test (`fast-check`: thêm nguồn không làm verdict giảm, bỏ cạnh kéo theo hoặc họ không làm verdict tăng, tất định, 0 ≤ `skill_fit` ≤ 10 000); ví dụ ở PRD vẫn ra S_cv 58,80; test quét mã nguồn để chắc domain chỉ nhận `CvProfileMasked`; pytest cho prompt v2 và fixture mới.

### Changed
- `MatchSkillVerdict` có thêm `match_kind` (`EXACT`, `IMPLIED`, `FAMILY`, `NONE`), `tier` (0–4), `via`, `sources` (tối đa 10). Refine: `NOT_MET` ⇔ `NONE` ⇔ bậc 0; FAMILY chỉ cho `PARTIAL`; `MET`/`PARTIAL` có ít nhất một nguồn. JSON Schema và Pydantic sinh lại.
- PRD › *Khung quy đổi mức bằng chứng*: thời lượng chỉ tính ở mục kinh nghiệm; T3, T4 theo D44. FR-40 chuyển *In progress* (phần ngoại ngữ, ngành ở US-3.6).
- `scv.ts` tách `ratio.ts` và hàm cộng có trọng số dùng chung với `skill_fit`; kết quả không đổi.

### Upgrade notes
- Không có migration. Build lại image `api` và `ai-worker`, để worker dùng `cv_parser/v2`. CV đã phân tích bằng v1 không cần phân tích lại.

**Commit**: 2a5d8b8

---

## [0.14.0] — 2026-11-02 — Vùng, họ và quan hệ kéo theo của kỹ năng — v0.14.0

US-2.7. Danh mục kỹ năng biết thêm kỹ năng thuộc vùng công việc nào, kỹ năng nào thay được cho nhau (cùng họ) và kỹ năng nào kéo theo kỹ năng nào. ADMIN gán khi duyệt và sửa cho kỹ năng đã duyệt. Module `matching` đọc qua `SkillCatalogService.taxonomy()`, để US-3.5 khớp kỹ năng CV–JD bằng code (FR-39, AD-15, [CONTEXT D42, D43](CONTEXT.md)).

### Added
- **Taxonomy** (`packages/shared/contracts/skills.ts`): 15 vùng, 70 họ (58 họ kỹ thuật, 12 năng lực chuẩn của kỹ năng mềm), bảng `FAMILY_ZONE`, `zoneOf`, `familyFitsGroup`; mỗi kỹ năng kéo theo trực tiếp tối đa 5 kỹ năng.
- **DB:**
  - cột `core.skills.family`, CHECK theo danh sách họ và CHECK kỹ năng mềm ⇔ họ mềm; bảng `core.skill_implications` (migration `0020`);
  - trigger `skill_implications_valid`, chạy lúc commit, chặn cạnh có đầu chưa duyệt và cạnh tạo chu trình (`0022`).
- **Seed** (`0021`): họ cho 174 kỹ năng có sẵn; 5 kỹ năng mềm mới (Proactiveness, Responsibility, Adaptability, Stress Tolerance, Attention to Detail) kèm alias tiếng Việt; alias "Ham học hỏi" cho Self-learning; 81 cạnh kéo theo.
- **API:**
  - `POST /api/admin/skills/{id}/approve` nhận thêm `family`, `impliesSkillIds`;
  - `PATCH /api/admin/skills/{id}/taxonomy` sửa họ và kéo theo của kỹ năng đã duyệt, phải gửi cả hai trường; audit `SKILL_TAXONOMY_UPDATED`;
  - `GET /api/admin/skills` trả thêm `family`, `zone`, `implies` và lọc được bằng `?zone=`;
  - mã lỗi `SKILL_IMPLICATION_CYCLE` (422, `details.path` là đường đi của chu trình) và `SKILL_NOT_APPROVED` (422).
- **`SkillCatalogService.taxonomy()`** cho module `matching`: mọi kỹ năng đã duyệt kèm bao đóng kéo theo (hàm thuần `implicationClosure`), sắp theo `skillId`.
- **Web `/admin/skills`:**
  - dialog duyệt có ô Họ (gom theo vùng) và Kéo theo (tìm trong danh mục);
  - nút "Sửa họ, kéo theo" mở sheet bên phải từ 768 px, từ dưới lên trên điện thoại;
  - bảng kỹ năng đã duyệt có cột Vùng, Họ, Kéo theo và bộ lọc vùng;
  - lỗi chu trình hiện cả đường đi, ví dụ "Java ⇒ Spring Boot ⇒ Spring Framework ⇒ Java".
- **Test:** unit và property-based test (`fast-check`) cho `findCycle`, `implicationClosure`; integration test cho seed, duyệt, PATCH, chu trình, ràng buộc DB và phân quyền.

### Fixed
- **Ô tìm kỹ năng trong hồ sơ SV** (`SkillInput`): ArrowUp khi chưa chọn gợi ý nào đi tới gợi ý cuối, không phải gợi ý áp cuối; gợi ý đang chọn bỏ đi khi kết quả tìm đổi, nên Enter không chọn nhầm.

### Changed
- **Tài liệu:** CONTEXT D43; LESSONS §10 (lỗi `abort`), §29, §30; DESIGN.md §6 (`sheet`, `select` gom nhóm, chọn nhiều kỹ năng); ARCHITECTURE (API, bảng `skill_implications`); AGENTS › *Mẫu có sẵn*.

### Upgrade notes
- Chạy migration `0020`–`0022`, rồi build lại image `api` và `web`.

**Commit**: 0d88d96

---

## [0.13.1] — 2026-10-30 — Sửa xem file CV dạng PDF qua nginx — v0.13.1

US-2.6. Trên bản Docker Compose (`:8080`), màn Hồ sơ của SV báo "Unexpected Application Error!" thay vì hiện file CV. Hai lỗi chồng lên nhau: nginx trả worker của pdf.js với MIME sai nên trình duyệt không nạp, và lỗi tải PDF làm sập cả route thay vì hiện nút mở file. Bản Vite dev (`:5173`) không bị.

### Fixed
- **nginx trả `.mjs` là `application/javascript`** (`deploy/nginx.conf`). `mime.types` của `nginx:1.30-alpine` không có đuôi `.mjs`, nên `pdf.worker.min-*.mjs` ra `application/octet-stream` và trình duyệt chặn module này (LESSONS §27).
- **PDF không tải được thì hiện thẻ "Không hiển thị được file CV"** kèm nút mở file, không làm sập trang. `CvViewer` đặt `suspense={false}` cho `Document`: react-pdf 11 mặc định dùng Suspense và ném lỗi lên error boundary gần nhất, ở đây là của route. Hai prop `loading` và `onLoadError` chỉ có tác dụng khi tắt Suspense (LESSONS §28).

### Changed
- **Tài liệu:** LESSONS §27, §28.

### Upgrade notes
- Build lại image `nginx`. Trình duyệt đã tải worker lỗi sẽ giữ bản cũ, vì tên file không đổi và có cache `immutable` một năm: xóa dữ liệu trang của `localhost:8080`, hoặc tải lại khi DevTools bật *Disable cache*.

**Commit**: 53def83

---

## [0.13.0] — 2026-10-28 — Lọc điều kiện cứng và công thức S_cv — v0.13.0

US-3.1. Phần tất định của GĐ3, dạng hàm TypeScript thuần trong `apps/api/src/modules/matching/domain/`: lọc điều kiện cứng trước khi gọi LLM, tính S_cv từ verdict từng tiêu chí của Matching Agent, và lập shortlist. LLM chỉ trả verdict kèm bằng chứng; code tính điểm, nên đổi trọng số không phải gọi lại LLM (FR-14, AD-2, BR-13). US-3.2 nối các hàm này vào lô chấm; chưa có bảng hay endpoint mới ([CONTEXT D41](CONTEXT.md)).

### Added
- **Lọc điều kiện cứng** (`checkHardFilters`): ngành, năm học tối thiểu, GPA tối thiểu, từng ngoại ngữ bắt buộc. Mỗi điều kiện không đạt cho đúng một lý do (`MAJOR_NOT_ALLOWED`, `MAJOR_MISSING`, `YEAR_BELOW_MIN`, `YEAR_MISSING`, `GPA_BELOW_MIN`, `GPA_MISSING`, `LANGUAGE_NOT_MET`) kèm `required` và `actual`. Đầu vào `HardFilterFacts` không có trường nhạy cảm nào (BR-03).
- **Đọc ngoại ngữ bằng code** (`meetsLanguageRequirement`), không dùng LLM:
  - chứng chỉ TOEIC, IELTS, TOEFL iBT và ITP, JLPT, TOPIK, HSK, VSTEP/CEFR, "bậc 1–6"; chỉ so chứng chỉ cùng loại, chưa quy đổi giữa các loại;
  - yêu cầu chỉ nêu tên ngôn ngữ thì cần một mục cùng ngôn ngữ; ngôn ngữ ngoài bảng chỉ khớp chính nó;
  - "hoặc" là các lựa chọn, "và" thì phải đạt hết; đọc được "HSK5", "TOEIC650đ", "TOEIC 4 kỹ năng 600".
- **S_cv** (`computeScv`): 5 tiêu chí (kỹ năng bắt buộc, bổ trợ, dự án, học vấn, ngoại ngữ), tính bằng phân số `bigint`, trả `scvX100` nguyên, làm tròn half-up một lần, kèm bảng thành phần. Đầu ra mẫu ở PRD cho 58,80.
  - Kỹ năng ghép với yêu cầu JD theo `skillKey`, theo trọng số của JD: LLM không thêm, bỏ hay đổi trọng số kỹ năng được. Kỹ năng LLM bỏ sót hoặc verdict thiếu bằng chứng tính `NOT_MET`.
  - Tiêu chí rỗng (JD không có kỹ năng bổ trợ, không yêu cầu ngoại ngữ) chia lại trọng số cho các tiêu chí còn lại theo tỷ lệ.
  - Học vấn = ngành (100 / 60 / 20) × 0,6 + GPA thang 4 × 25 × 0,4.
- **Shortlist** (`selectShortlist`): JD đủ điều kiện có S_cv ≥ θ_cv, sắp giảm dần, hòa thì theo `jdId`.
- **Trọng số S_cv trong cấu hình đợt:** 5 khóa `scv_weight_*`, mặc định 0,40 / 0,15 / 0,20 / 0,15 / 0,10, tổng bằng 1. Form tạo đợt có nhóm "Trọng số điểm phù hợp CV (S_cv)"; sau `DRAFT` chỉ đọc. Đợt cũ nhận giá trị mặc định.
- **Hợp đồng `MatchCriteria`** (`packages/shared/contracts/matching.ts`) cho Matching Agent của US-3.2: verdict `MET` / `PARTIAL` cần `evidence`; JSON Schema và Pydantic sinh bằng `contracts:gen`.
- **Test:** unit cho lọc điều kiện cứng, đọc ngoại ngữ, S_cv (ví dụ PRD, trọng số, làm tròn, tiêu chí rỗng), shortlist; property-based test bằng `fast-check` 4.10.2 (S_cv trong 0–100, không giảm khi nâng verdict, tất định).

### Changed
- **GPA sinh viên dùng thang 4**, cùng thang với `min_gpa` của JD: form nhập và CHECK `students_gpa_check` chỉ nhận 0–4 (migration `0019_student_gpa_scale_4`).
- **Ngành, khóa so khớp không phân biệt cách gõ dấu:** `normalizeAudienceValue` chuẩn hóa NFC và gộp khoảng trắng thừa.
- **Form đợt:** sửa một ô của tổng (α + β, 5 trọng số S_cv) thì lỗi tổng ở ô cuối được kiểm lại, không còn đứng yên khi tổng đã đúng.
- **Tài liệu:** CONTEXT D41; LESSONS §26 (lỗi tổng của form không mất khi sửa ô khác).

### Upgrade notes
- Migration `0019` **xóa GPA lớn hơn 4** (nhập theo thang 10 cũ) trước khi thêm CHECK mới, vì không có quy đổi chính xác sang thang 4. Nhập lại GPA thang 4 cho các SV này. Build lại image `api` và `web`.

**Commit**: 8d00d27

---

## [0.12.0] — 2026-10-27 — SV xác nhận hồ sơ năng lực — v0.12.0

US-2.6. Sinh viên xem file CV cạnh hồ sơ năng lực do AI trích xuất, sửa chỗ sai và xác nhận. Chỉ hồ sơ đã xác nhận mới vào view dữ liệu cho bước chấm, nên đầu vào của Matching (US-3.2) là dữ liệu SV đã kiểm (FR-12, BR-01). Mỗi lần lưu, Core Backend chuẩn hóa lại kỹ năng và che PII lại bằng bản port TS của `pii.py`, chạy cùng bộ ca với phía Python (BR-03, [CONTEXT D40](CONTEXT.md)).

### Added
- **Màn Hồ sơ của SV** (`features/student/profile/`):
  - từ 1024 px, file CV và hồ sơ nằm thành hai cột, rộng tới `80rem`; dưới đó là hai tab "CV" / "Hồ sơ năng lực". Hai cách hiển thị dùng chung một cây component, nên đổi tab hay xoay máy không mất phần đang sửa;
  - PDF hiện bằng react-pdf, tải riêng khi mở màn này; DOCX hoặc PDF không tải được thì có nút mở file;
  - form sửa từng phần (học vấn, kỹ năng, dự án, kinh nghiệm, ngoại ngữ, chứng chỉ), thêm và xóa từng mục, lỗi tiếng Việt cạnh ô sai;
  - ô kỹ năng gợi ý tên trong danh mục đã duyệt, tên ngoài danh mục có nhãn "Kỹ năng mới";
  - "Lưu nháp", "Xác nhận hồ sơ" (hỏi lại trước khi xác nhận; trên điện thoại hộp thoại mở từ dưới lên); đã xác nhận thì chỉ đọc, kèm nút "Sửa lại hồ sơ";
  - hồ sơ vừa đổi ở tab khác, đã xác nhận ở nơi khác hoặc đợt hết hạn nộp CV thì màn báo và cho tải bản mới nhất;
  - dòng giải thích thông tin cá nhân đã được tách và không dùng để chấm (BR-03).
- **API** (chỉ `STUDENT`, nhận `cvId` + `rowVersion`):
  - `GET /api/cvs/me/profile?campaignId=`: phiên bản CV đang dùng, kèm `editable`, `canReopen`;
  - `PUT /api/cvs/me/profile` (lưu nháp, CV vẫn ở *Chờ SV xác nhận*) và `PUT /api/cvs/me/profile/confirm` (chuyển *Đã xác nhận* bằng `transitionTo`);
  - `POST /api/cvs/me/profile/reopen` ("Sửa lại"): phiên bản mới chép file, hồ sơ và PII đã mã hóa, ở *Chờ SV xác nhận*, không gọi AI; cần SV đã đồng ý điều khoản hiện hành;
  - `row_version` cũ trả `409 ROW_VERSION_CONFLICT`; CV không sửa được trả `409 CV_PROFILE_NOT_EDITABLE`; quá hạn nộp CV trả `409 CAMPAIGN_PHASE_MISMATCH`; CV của SV khác trả 404;
  - ô vượt giới hạn độ dài sau khi PII được thay bằng nhãn trả 400 đúng ô đó.
- **Che PII bằng TypeScript** (`modules/student/domain/mask-profile.ts`): port 1:1 `mask_text`, `mask_profile`, `find_pii`, qua cả 13 ca của `pii-mask-cases.json`. PII được giải mã bằng `pgp_sym_decrypt` trong giao dịch; che, lưu, chuyển trạng thái và audit trong cùng giao dịch. Audit chỉ ghi số mục của từng phần, không ghi nội dung hồ sơ.
- **Kỹ năng trong hồ sơ SV sửa:** backend không tin `canonical_name`/`match` của client, khớp lại với danh mục (`SkillCatalogService.matchKeys`). Tên ngoài danh mục vào hàng chờ duyệt sau khi SV xác nhận (`NewSkillsService.proposeFromStudentProfile`, audit `source: 'CV_PROFILE'`), trừ tên có token che PII.
- **Test:** Jest cho schema form/API ở `packages/shared` (lỗi tiếng Việt, chuỗi rỗng thành null); unit cho che PII (bộ ca dùng chung) và quy tắc sửa hồ sơ; 12 ca integration (lưu nháp, xác nhận, view BR-01, 409, hết hạn, 401/403/404, sửa lại, kỹ năng mới vào hàng chờ).

### Changed
- **Hợp đồng `CvProfile`:** thông báo lỗi tiếng Việt; JSON Schema và Pydantic không đổi.
- **Web:** primitive `tabs` (shadcn, thêm `pointer-coarse:` 44 px); thêm `react-pdf` 11.0.0 và `pdfjs-dist` 6.3.289 (đúng bản react-pdf dùng, để Vite nạp worker). `CvAnalysisAlert` không còn hiện thông báo cho hồ sơ chờ xác nhận và đã xác nhận, vì màn Hồ sơ đã hiện trạng thái đó.
- **Tài liệu:** CONTEXT D40; LESSONS §25 (form gửi `row_version` của query mới nhất); ARCHITECTURE (API, luồng CV, che PII ở Core Backend, `pdfjs-dist`); DESIGN §4, §6 (`tabs`, `ConfirmActionDialog`), §12; AGENTS (*Mẫu có sẵn*).

### Upgrade notes
- Không có migration. Build lại image `api` và `web`.
- Sau "Sửa lại", hai phiên bản CV dùng chung một file trong MinIO. Việc xóa file khi hết hạn lưu (NFR-2) phải đếm tham chiếu trước khi xóa ([CONTEXT D40](CONTEXT.md)).

**Commit**: 5809cac

---

## [0.11.0] — 2026-10-27 — Embedding và danh mục kỹ năng — v0.11.0

US-2.5. Tên kỹ năng trong hồ sơ năng lực và yêu cầu JD được quy về một danh mục chung: "ReactJS", "React.js", "react js" đều thành `React`. Kỹ năng chưa có trong danh mục được giữ tên, đánh dấu là kỹ năng mới và chờ quản trị duyệt; AI chỉ gợi ý, không tự thêm vào danh mục (FR-13, AD-2). AI Service có dịch vụ embedding `BAAI/bge-m3` tự host và bảng `ai.embeddings` (pgvector) để US-3.2, US-4.1, US-4.7 dùng lại. Compose mặc định chạy embedding giả, tất định (`hashing`); bge-m3 bật bằng `EMBEDDING_PROVIDER` ([CONTEXT D39](CONTEXT.md)).

### Added
- **Embedding** (`ai-service/app/embedding/`):
  - `BgeM3Embedder`: nạp mô hình một lần lúc worker khởi động, chạy CPU, vector 1024 chiều đã chuẩn hóa;
  - `HashingEmbedder` (`hashing-v1`): embedding giả, tất định, không cần mô hình;
  - `PostgresEmbeddingStore`: upsert vào `ai.embeddings`, tìm kỹ năng gần nhất theo lô.
  - Embedding hồ sơ CV tính từ `profile_masked` (không từ PII), ghi theo (`cv`, `cv_id`, `cv_version`, model).
- **Chuẩn hóa kỹ năng** (`SkillNormalizer`, không dùng LLM), theo thứ tự:
  - khớp khóa tên `skillMatchKey` / `skill_match_key` (NFKC, chữ thường, bỏ khoảng trắng, `.`, `-`, `_`, `/`; giữ `+`, `#`) với tên chuẩn hoặc alias;
  - không khớp thì so cosine với kỹ năng gần nhất, gán khi ≥ `SKILL_MATCH_THRESHOLD` (mặc định 0,85);
  - còn lại là `NEW`.

  Áp cho CV Parser (`CvSkill` có `canonical_name`, `match`) và JD Analyzer (tên chuẩn ghi ngay trong `requirements`, hai tên của một kỹ năng gộp làm một). Kết quả CV và JD thêm `new_skills`, đã bỏ tên chứa token che PII.
- **Ngưỡng 0,85 đo với bge-m3 thật** (test `@slow`): không cặp kỹ năng khác nhau nào đạt ngưỡng (cao nhất 0,847); các biến thể cách viết thì khớp (ReactJS ~ React 0,857).
- **Danh mục kỹ năng** (`core.skills`, module `skills` mới):
  - trạng thái `PENDING → APPROVED | MERGED | REJECTED` qua `transitionTo`;
  - 10 nhóm cố định (`SKILL_GROUPS`);
  - seed 174 kỹ năng IT kèm alias;
  - view `core.v_ai_skills` (đã duyệt) và `core.v_ai_skill_candidates` (chờ duyệt) cho AI Service.
- **Kỹ năng mới vào hàng chờ:** backend nghe kết quả `CV_PARSE` và `JD_ANALYZE`, tạo một dòng chờ duyệt cho mỗi tên chưa gặp, rồi gửi job `SKILL_NORMALIZE` (queue `ai.skills.normalize`, tối đa 50 kỹ năng mỗi job).
- **Agent `skill_normalizer`:** gọi `LLMClient` với `effort: low`, prompt `skill_normalizer/v1`, gợi ý tên chuẩn, nhóm và kỹ năng có sẵn có thể trùng. Guardrail bỏ gợi ý cho kỹ năng ngoài job và bỏ tên không có trong danh mục. Gợi ý lưu kèm model và prompt.
- **API:**
  - `GET /api/skills?query=&limit=`: mọi vai trò đã đăng nhập, chỉ trả kỹ năng đã duyệt;
  - `GET /api/admin/skills?status=`;
  - `POST /api/admin/skills/{id}/approve | merge | reject`: chỉ ADMIN, có `rowVersion` và audit;
  - đổi tên khi duyệt thì tên gốc thành alias;
  - tên trùng kỹ năng có sẵn trả `409 SKILL_NAME_TAKEN`.
- **Màn "Danh mục kỹ năng"** (`/admin/skills`, chỉ ADMIN): bảng lọc theo trạng thái, kèm gợi ý của AI. Ba dialog duyệt (điền sẵn gợi ý, cho gộp ngay khi tên đã có), gộp (tìm trong danh mục) và từ chối. Có đủ trạng thái đang tải, rỗng, lỗi.
- **Test:**
  - pytest cho mô hình (kể cả bge-m3 thật, `@slow`), bộ chuẩn hóa, khóa tên dùng chung với TS, SQL khớp migration, agent gợi ý và guardrail;
  - Jest cho hợp đồng và integration: hàng chờ, gợi ý, duyệt, gộp, từ chối, 403, tra cứu, `ai.embeddings`, seed, ràng buộc khóa ở DB;
  - test trọn vòng kiểm embedding của CV.

### Changed
- **`ai.embeddings`** (migration `0013`–`0014`):
  - extension `vector`;
  - unique (`owner_type`, `owner_id`, `version`, `model`);
  - mỗi `owner_type` một index HNSW (`vector_cosine_ops`) một phần.

  Vector kỹ năng của phiên bản cũ hoặc của model khác bị xóa khi tính lại (LESSONS §24).
- **`core.skills`** (migration `0014`–`0017`):
  - cột `name_key`, `alias_keys`, `status`, `merged_into_id`, cột gợi ý;
  - trigger `skills_keys_distinct` giữ mỗi khóa tên cho một kỹ năng (Invariant 11);
  - CHECK `ai.jobs.type` thêm `SKILL_NORMALIZE`.
- **Hồ sơ CV đã lưu** (migration `0018`): kỹ năng của hồ sơ phân tích trước 0.11.0 nhận `canonical_name: null, match: "NEW"`.
- **Quy tắc kỹ năng trùng của yêu cầu JD** so bằng khóa của danh mục: HR không nhập được "React" cùng "React.js".
- **`CvParser`** nhận hai phụ thuộc `skills` và `embeddings`, thay chỗ cắm `profile_steps` của 0.10.0.
- **Image `ai-service`:** `ARG EMBEDDING_PROVIDER` (mặc định `hashing`). `bge-m3` thêm torch bản CPU và extra `embedding`, khoảng 1 GB. Mô hình nằm ở `/models` (`HF_HOME`).
- **Compose:** `EMBEDDING_PROVIDER` vừa là build arg vừa là env của `ai-worker`; thêm `SKILL_MATCH_THRESHOLD` và volume `hf-models`.
- **Tài liệu:**
  - CONTEXT D39;
  - LESSONS §23 (`HF_HUB_OFFLINE` đọc lúc import), §24 (HNSW lọc sau khi quét);
  - ARCHITECTURE (module `skills`, bảng, hàng đợi, pipeline CV, API, compose);
  - AGENTS (*Mẫu có sẵn*), DESIGN §6 (`radio-group`, badge nhóm kỹ năng);
  - DEPLOY, SETUP, `deploy/.env.example`.

### Upgrade notes
- Chạy migration `0013`–`0018`; dịch vụ `migrate` của compose tự chạy. Image PostgreSQL phải có pgvector (`pgvector/pgvector`).
- Build lại image `ai-service` và `api`: `docker compose … up -d --build`.
- Muốn dùng bge-m3: đặt `EMBEDDING_PROVIDER=bge-m3` trong `deploy/.env` rồi `up --build`. Mỗi bản sao `ai-worker` cần 2,5–3 GB RAM; lần đầu tải khoảng 4,5 GB vào volume `hf-models`. Đặt biến này mà không build lại thì worker dừng lúc khởi động và báo cần build lại.
- Kỹ năng trong hồ sơ phân tích trước 0.11.0 không được chuẩn hóa lại, và các CV đó chưa có embedding hồ sơ.

**Commit**: 9db0999

---

## [0.10.0] — 2026-10-25 — CV Parser: chữ ẩn, tách PII — v0.10.0

US-2.4. Sinh viên nộp CV thì AI Service biến CV (PDF có chữ, PDF scan, DOCX) thành hồ sơ năng lực có cấu trúc. Chữ ẩn bị loại khỏi dữ liệu gửi LLM và CV bị gắn cờ. Email, SĐT được che trước khi gửi. Thông tin cá nhân được tách riêng, Core Backend mã hóa bằng pgcrypto. Bản `profile_masked` dùng cho chấm điểm và văn bản CV đã che do code tạo, không nhờ LLM (BR-03, NFR-3). Phân tích lỗi thì CV chuyển "Lỗi phân tích", sinh viên được mời tải lại và Trung tâm thấy CV ở trang "CV cần xử lý". Điều khoản xử lý dữ liệu lên phiên bản 2, ghi tên Google ([CONTEXT D37](CONTEXT.md)).

### Added
- **Hợp đồng CV** (`packages/shared/contracts/cv.ts`): `CvProfile` (`summary`, học vấn, kỹ năng, dự án, kinh nghiệm, ngoại ngữ, chứng chỉ; không có trường cá nhân), `CvPii` (họ tên, email, SĐT, link, địa chỉ, ngày sinh, giới tính và tình trạng hôn nhân dạng enum, quê quán, tôn giáo, có ảnh), `CvExtraction` (đầu ra LLM), `CvSource`. `CvParseOutput` thêm `cv_id`, `cv_version`, `source`, `profile`, `pii`, `profile_masked`, `masked_text`, `hidden_text_detected`.
- **Agent `cv_parser`** (`ai-service/app/agents/cv_parser/`):
  - đọc file từ `cv-files`, loại chữ ẩn, phân loại `TEXT_PDF` / `SCANNED_PDF` / `DOCX`;
  - che email, SĐT bằng regex trước LLM (`CV_MASK_CONTACTS`, mặc định bật);
  - gọi `LLMClient` với `effort: low`, prompt `cv_parser/v1` (CV trong thẻ `<cv_document>`);
  - tách PII, tạo `profile_masked` và `masked_text`, kiểm sót lần cuối (`PII_MASK_FAILED`);
  - chỗ cắm `profile_steps` cho US-2.5.
  - Bản scan (không có lớp chữ, hoặc có ảnh mà chữ thấy được dưới 100 ký tự) gửi nguyên PDF cho model; bản scan có chữ ẩn bị từ chối (`CV_SCAN_WITH_HIDDEN_TEXT`); file không có chữ lỗi `CV_NO_TEXT`.
- **Che PII bằng code** (`ai-service/app/parsing/pii.py`): so khớp không phân biệt hoa thường và dấu, tên theo cả hai thứ tự và dạng viết liền, SĐT theo dãy số, ngày sinh nhiều định dạng, mọi URL/email/SĐT còn lại, dòng có nhãn cá nhân. Giới tính và tình trạng hôn nhân không thay theo chuỗi. Bộ ca dùng chung `packages/shared/contracts/fixtures/pii-mask-cases.json`.
- **Tài liệu đính kèm trong `LLMClient`:** `generate(documents=[Document(...)])`; Gemini nhận part `inline_data`, Claude nhận `document` block base64, fixture khớp theo `sha256`. Log `llm-logs` chỉ ghi tham chiếu, không chép file.
- **Module `student`** (`CvAnalysisService`):
  - gửi `CV_PARSE` sau khi nộp CV; gửi lỗi thì CV lỗi ngay (`DISPATCH_FAILED`);
  - nghe `ai.result.CV_PARSE`: mã hóa `pii` bằng `pgp_sym_encrypt`, lưu hồ sơ, văn bản đã che, nguồn, model, prompt, cờ chữ ẩn, chuyển `PENDING_CONFIRMATION` bằng `transitionTo`, audit chỉ có metadata; bỏ qua kết quả trùng, phiên bản cũ, CV không còn dùng;
  - kết quả lỗi, `PARTIAL` hoặc không khớp CV chuyển `ANALYSIS_FAILED`;
  - phát `cv.analysis.settled` sau commit.
  - `GET /api/cvs` cho Trung tâm và quản trị (lọc theo đợt và `attention`).
  - Lệnh `pnpm --filter @srm/api cv:redispatch [--campaign N] [--retry-failed]`.
- **Thông báo** (`CvAnalysisListener` ở `notification`): `CV_PROFILE_READY` (sinh viên, trong app), `CV_ANALYSIS_FAILED` (sinh viên, trong app và email), `CV_NEEDS_ATTENTION` (Trung tâm, trong app, khi lỗi hoặc có chữ ẩn); sự kiện SSE `cv.analysis`.
- **Màn hình:** trang "Hồ sơ" của sinh viên hiện "Đang phân tích CV…", "Không phân tích được CV này" (mời tải lại) hoặc "Hồ sơ năng lực sẵn sàng để xác nhận", tự cập nhật qua SSE. Trang "CV cần xử lý" của Trung tâm (`/admin/cvs`): lọc theo đợt, mã và tên SV, lý do, tải CV.
- **Điều khoản v2** (`packages/shared/consent/terms-v2.ts`): ghi Gemini API của Google (gói trả phí, lưu 55 ngày để chống lạm dụng, không dùng để cải thiện sản phẩm) và Claude API của Anthropic; bản scan gửi nguyên file.
- **CV mẫu tổng hợp** (`ai-service/tests/fixtures/cv/`, kèm `make_fixtures.py`) và fixture LLM `cv_parser`; `evals/perf_cv_parse.py` đo NFR-6; `smoke_llm.py --cv`.
- **Test:** pytest cho agent, che PII, chữ ẩn trong CV, tài liệu đính kèm ở ba provider; Jest cho hợp đồng, bảng trạng thái, `decideCvParseResult`, biến môi trường, và integration (dispatch, mã hóa và giải mã `pii`, audit không có PII, thông báo, SSE, trùng/cũ, lỗi, danh sách của Trung tâm và 403, lệnh chạy bù, đồng ý lại điều khoản). Test trọn vòng chạy parser thật trong container.

### Changed
- **`cvs`** (migration `0011_cv_analysis`): thêm `pii` (bytea), `masked_text`, `analysis_source`, `analysis_model`, `analysis_prompt_version`, `analysis_error_code`; CHECK nguồn, cặp model/prompt, CV đã phân tích có đủ dữ liệu, CV lỗi có mã lỗi. CHECK trạng thái thêm `ANALYSIS_FAILED`; CHECK loại thông báo thêm ba loại mới.
- **View `core.v_ai_cv_profile_masked`** (migration viết tay `0012_ai_cv_masked_text_view`): thêm `masked_text`.
- **Trạng thái CV:** `ANALYSIS_FAILED` ("Lỗi phân tích"); `PENDING_ANALYSIS` đổi nhãn thành "Đang phân tích".
- **Điều khoản hiện hành** là v2: sinh viên chỉ đồng ý v1 nhận `403 CONSENT_REQUIRED` khi nộp CV và phải đồng ý lại.
- **Trích văn bản DOCX** đọc thêm header và footer (có phát hiện chữ ẩn); `ExtractedText` có `has_images`.
- **Handler giả của CV bị bỏ.** Marker `__fake__/…` chỉ còn khi `AI_FAKE_FILE_KEYS=true` (chỉ test đặt).
- **Compose:** `api` bắt buộc `PII_ENCRYPTION_KEY`; `ai-worker` nhận `CV_MASK_CONTACTS`.
- **Tài liệu:** CONTEXT D37; ARCHITECTURE (pipeline CV Parser, module `student`, `cvs`, view, SSE, API, bảo mật); DESIGN §6 (badge "Lỗi phân tích"); DEPLOY, SETUP (biến mới, lệnh chạy bù); LESSONS §21 mới; AGENTS (*Trạng thái*); sprint W43 đóng, W44 mở.

### Security
- Thông tin cá nhân trích từ CV chỉ nằm ở `cvs.pii` đã mã hóa; khóa chỉ có ở Core Backend và đi dạng tham số. Audit, log lỗi và thông điệp lỗi không chứa giá trị PII. AI Service chỉ đọc `profile_masked` và `masked_text` qua view.

### Upgrade notes
- Đặt `PII_ENCRYPTION_KEY` (≥ 32 ký tự, `openssl rand -base64 48`) trong `deploy/.env` trước khi chạy compose; lưu bản sao khóa. API ngoài Docker cũng cần biến này.
- Chạy migration `0011`, `0012` (dịch vụ `migrate` của compose tự chạy).
- CV nộp trước 0.10.0 vẫn ở "Đang phân tích" mà không có job: chạy `pnpm --filter @srm/api cv:redispatch`.
- Sinh viên phải đồng ý điều khoản v2 trước khi nộp CV.
- Muốn phân tích CV thật: `LLM_PROVIDER=gemini` với gói trả phí. Để mặc định `fixture` thì mọi CV thật phân tích lỗi.
- Build lại image `ai-service` và `api` (`docker compose … up -d --build`).

**Commit**: 9e221cd

---

## [0.9.0] — 2026-10-22 — JD Analyzer và HR xác nhận yêu cầu chuẩn hóa — v0.9.0

US-2.3. HR nộp JD thì AI Service đọc JD (mô tả nhập tay và file PDF/DOCX), loại chữ ẩn, rồi đề xuất yêu cầu chuẩn hóa: kỹ năng bắt buộc và bổ trợ có mức độ và trọng số, điều kiện cứng, nhóm vị trí. HR xem đề xuất cạnh JD gốc, sửa trực tiếp rồi xác nhận; JD chuyển sang chờ Trung tâm duyệt. AI chỉ đề xuất: kết quả phân tích không chuyển trạng thái JD. Sửa yêu cầu của JD đã duyệt tạo phiên bản mới (BR-18). Đây là handler AI thật đầu tiên: worker dựng `LLMClient` lúc khởi động ([CONTEXT D35](CONTEXT.md)).

### Added
- **Hợp đồng `JdRequirements`** (`packages/shared/contracts/jd.ts`), dùng chung cho đầu ra LLM, form HR và API (AD-6):
  - `must_have[]` (ít nhất một), `nice_to_have[]`; mỗi kỹ năng có `skill`, `level` ∈ `BASIC`/`INTERMEDIATE`/`ADVANCED` (Cơ bản / Khá / Thành thạo), `weight` > 0 và ≤ 10;
  - `hard_conditions`: `majors[]`, `min_study_year` (1–6), `min_gpa` (thang 4), `required_languages[]`;
  - `position_group` ∈ `BACKEND`, `FRONTEND`, `MOBILE`, `DATA_AI`, `TESTER_QA`, `BA`, `DEVOPS`, `OTHER`;
  - một kỹ năng không được nằm hai lần (so sau khi trim, không phân biệt hoa thường).
  - `JdAnalyzeOutput` thêm `jd_id`, `jd_version`, `requirements`, `position_group`, `hidden_text_detected`. `AiJobError` thêm `hidden_text_detected` tùy chọn.
- **Trích văn bản và loại chữ ẩn** (`ai-service/app/parsing/`, PyMuPDF 1.28.2, python-docx 1.2.0):
  - PDF: loại chữ trùng màu nền, cỡ < 2pt, ngoài trang, trong suốt, hoặc bị hình đục vẽ sau che lấp; nền tính theo thứ tự vẽ, chữ trên ảnh không bị so màu; nhận ra PDF không có lớp chữ.
  - DOCX: loại chữ có thuộc tính ẩn, cỡ < 2pt, trùng màu với shading, highlight, ô bảng hoặc màu trang; thuộc tính giải theo style như Word; đọc cả bảng và text box.
  - Mọi nguồn bỏ ký tự định dạng vô hình; ký tự tag Unicode bị coi là chữ ẩn.
- **Agent `jd_analyzer`** (`ai-service/app/agents/jd_analyzer/`):
  - đọc JD qua view `core.v_ai_jd_source` và file gốc trong `jd-files`;
  - đặt tiêu đề, mô tả và văn bản file trong một thẻ `<jd_document>`;
  - gọi `LLMClient` với `effort: low`, prompt `jd_analyzer/v1` (đã phát hành trong manifest);
  - kiểm thêm như Zod (chuỗi trắng, kỹ năng trùng) để LLM được hỏi lại.
  - JD không có chữ nào (chỉ có file scan) thất bại `JD_NO_TEXT`, không gọi LLM.
- **Module `company`:**
  - nộp JD đặt `analysis_status = PENDING` trong cùng giao dịch, rồi gửi `JD_ANALYZE` sau commit; gửi lỗi thì phân tích thất bại ngay để HR nhập tay;
  - nghe `ai.result.JD_ANALYZE`: lưu `requirements`, `position_group`, `hidden_text_flag`, `analysis_model`, `analysis_prompt_version`, có audit (actor hệ thống); bỏ qua kết quả trùng, phiên bản cũ và kết quả đến sau khi HR đã nhập tay; báo HR trong app và đẩy SSE `jd.analysis`;
  - `GET /api/jds/{id}/requirements`, `PUT /api/jds/{id}/requirements`, `PUT /api/jds/{id}/requirements/confirm`. HR chỉ JD của công ty mình (404 với công ty khác), Trung tâm đọc được nhưng không xác nhận thay; `row_version` cũ trả 409; xác nhận ghi yêu cầu và chuyển `PENDING_APPROVAL` bằng `transitionTo` trong một giao dịch, audit có `before`/`after`.
  - Sửa yêu cầu của JD đã duyệt (HR hoặc Trung tâm) tạo `version + 1`, có hiệu lực ngay, phát `jd.requirements.versioned` và báo Trung tâm (BR-18).
  - Mã lỗi `JD_REQUIREMENTS_NOT_EDITABLE` (409, kèm `reasonCode`).
- **Màn hình:** trang chi tiết JD của HR và của Trung tâm đặt JD gốc cạnh khối yêu cầu chuẩn hóa: đang phân tích (cập nhật qua SSE, có nút nhập tay), phân tích lỗi (form trống), đề xuất của hệ thống, bảng kỹ năng sửa trực tiếp, điều kiện cứng, nhóm vị trí, hộp thoại xác nhận, báo xung đột 409 kèm "Tải bản mới nhất", sửa JD đã duyệt thành phiên bản mới, cảnh báo file có chữ ẩn.
- **Thông báo trong app:** `JD_REQUIREMENTS_READY`, `JD_ANALYSIS_FAILED` (HR của công ty), `JD_REQUIREMENTS_VERSIONED` (cán bộ Trung tâm). Ba loại này không gửi email.
- **Test:** pytest cho `parsing/` và agent (fixture LLM, bộ JD mẫu tổng hợp kèm script sinh lại); Jest cho hợp đồng, hai hàm quyết định thuần (`decideAnalysisResult`, `decideRequirementsEdit`) và 16 ca integration (dispatch, kết quả, trùng/cũ, lỗi, xác nhận, 409, IDOR, view BR-02, phiên bản BR-18, cờ chữ ẩn).

### Changed
- **`job_descriptions`** (migration `0009_jd_analysis`): thêm `analysis_status`, `analysis_model`, `analysis_prompt_version`, `hidden_text_flag`; CHECK cho `position_group`, `analysis_status` và cặp model/prompt. CHECK loại thông báo thêm ba loại mới.
- **View `core.v_ai_jd_source`** (migration viết tay `0010_ai_jd_source_view`): chỉ JD đang chờ phân tích, `SELECT` cho `ai_service`.
- **Worker:** dựng `LLMClient`, registry prompt (kiểm manifest) và MinIO lúc khởi động; handler đăng ký qua `build_handlers`. Thiếu fixture LLM là `PermanentError` (`LLM_FIXTURE_MISSING`), không thử lại.
- **Compose:** `ai-worker` nhận `LLM_PROVIDER` (mặc định `fixture`), `LLM_MODEL`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `LLM_FIXTURES_DIR`, `MINIO_*`.
- Nhãn JD: "Đang phân tích" khi chờ kết quả, "Chờ HR nhập yêu cầu" khi phân tích lỗi (thay "Chờ phân tích").
- `UserDirectory` (iam) thêm `hrUserIdsOfCompany`, `centerUserIds`.
- `submit` tăng `row_version` hai lần (chuyển trạng thái và cột phân tích).
- **Tài liệu:** CONTEXT D35; ARCHITECTURE (module `company`, `job_descriptions`, view, `ai.results`, endpoint); PRD › Thông báo (kênh của thông báo JD); AGENTS (*Trạng thái*); LESSONS §20 mới, §10 bổ sung; DEPLOY (bật LLM); US-2.4 (refresh: `parsing/` đã có).

### Upgrade notes
- Chạy migration `0009`, `0010` (dịch vụ `migrate` của compose tự chạy). JD đã nộp trước 0.9.0 có `analysis_status` rỗng: giao diện cho HR nhập yêu cầu bằng tay.
- `requirements` lưu trước 0.9.0 theo dạng cũ (dữ liệu seed) không đọc được theo `JdRequirements` và hiện như chưa có; chạy lại `pnpm --filter @srm/api db:seed` hoặc nhập lại.
- Muốn phân tích JD thật: đặt `LLM_PROVIDER=gemini` và `GEMINI_API_KEY` trong `deploy/.env` (free tier chỉ với dữ liệu giả, CONTEXT D34). Để mặc định `fixture` thì mọi JD phân tích lỗi và HR nhập tay.
- Image `ai-service` cài thêm PyMuPDF và python-docx: build lại (`docker compose … up -d --build`).

**Commit**: d16eec1 (chuỗi 8 commit d1f7c17…d16eec1)

## [0.8.0] — 2026-10-20 — LLMClient hai nhà cung cấp và prompt có phiên bản — v0.8.0

US-2.2. Mọi lượt gọi LLM của AI Service đi qua một lớp `LLMClient`. Lớp này chạy được với Gemini (mặc định, `gemini-3.8-flash`) hoặc Claude (`claude-opus-5-5`), chọn bằng biến môi trường mà không sửa agent ([CONTEXT D34](CONTEXT.md), NFR-12). Effort luôn tường minh, JSON lấy bằng structured output, refusal được kiểm trước khi đọc nội dung, sai schema thì thử lại tối đa 2 lần rồi chuyển người xử lý. Mỗi lần thử ghi token, chi phí, độ trễ, model và phiên bản prompt vào `ai.llm_calls`; request và phản hồi đầy đủ lưu trong bucket `llm-logs`. Chưa agent nào dùng lớp này: US-2.3 nối nó vào worker.

### Added
- **`LLMClient`** (`ai-service/app/llm/`):
  - `generate(prompt=, output_model=, effort=, job_id=)` trả object Pydantic đã kiểm kèm `model` (model thật sự trả lời) và `prompt_version`. `effort` không có giá trị mặc định; bảng effort theo agent khớp ARCH.
  - Lõi chung `StructuredLLMClient`: refusal → `NeedsHumanReview` (`LLM_REFUSED`, kèm category), không thử lại; sai schema, bị cắt ở `max_tokens` hoặc dừng giữa chừng → thử lại request y hệt, tối đa 3 lần rồi `NeedsHumanReview` (`LLM_INVALID_OUTPUT`); lỗi nhà cung cấp sau khi SDK đã thử lại → `RetryableError` (429, 5xx, mạng) hoặc `PermanentError` (`LLM_BAD_REQUEST`).
  - Adapter `GeminiProvider` (`generate_content`, `thinking_level`, `response_json_schema`, thử lại 3 lần) và `AnthropicProvider` (`output_config.effort/format`, `fallbacks="default"`). Không gửi `temperature`, không dùng `tool_choice`.
  - `strict_json_schema`: schema gửi đi là tập con cả hai bên nhận (inline `$ref`, `additionalProperties: false`); Pydantic vẫn kiểm đủ ràng buộc khi nhận.
  - Cấu hình `LLM_PROVIDER`, `LLM_MODEL`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `LLM_MAX_OUTPUT_TOKENS`, `LLM_PRICING`, `LLM_PROMPT_VERSIONS`, `LLM_FIXTURES_DIR`, `LLM_LOG_BUCKET`, `MINIO_*`. Chỉ key của nhà cung cấp được chọn là bắt buộc.
- **Bảng `ai.llm_calls`** (migration `0007_ai_llm_calls`): một dòng cho mỗi lần thử, gồm `provider`, `model`, `effort`, `attempt`, `outcome`, `stop_reason`, `raw_stop_reason`, token vào / cache đọc / cache ghi / ra, `cost_usd`, `latency_ms`, `log_key`. Có CHECK cho từng giá trị liệt kê. Chỉ ghi thêm: migration `0008_ai_llm_calls_append_only` thu hồi `UPDATE`, `DELETE` của `ai_service`; `api_service` chỉ đọc.
- **Chi phí:** `cost_usd` tính theo bảng giá paid tier cấu hình được: `gemini-3.8-flash` 0,75 / 3,75 / 0,075 USD, `claude-opus-5-5` 4 / 20 / 0,20 USD, cache ghi 5 USD, mỗi triệu token. Model không có giá thì `NULL`.
- **Log `llm-logs`:** file JSON `<agent>/<yyyy>/<mm>/<call_id>.json` chứa request, phản hồi thô và phản hồi chuẩn hóa, ghi trước dòng DB. Bucket do AI Service tạo ở lần ghi đầu, bật SSE-S3. Kết quả sẽ được dùng thì bắt buộc có log; log của lần thử thất bại không che lỗi gốc khi ghi hỏng.
- **Prompt có phiên bản** (`ai-service/app/prompts/`): file `<agent>/v<N>.md` với hai block Jinja `system` (không được chứa biến) và `user`; filter `tojson_sorted` và `untrusted("<thẻ>")` (vô hiệu hóa thẻ đóng lẫn trong dữ liệu). `manifest.json` ghim băm SHA-256 của prompt đã phát hành; `active.json` chọn phiên bản đang dùng. Registry production chỉ render prompt đã phát hành và chưa bị sửa, kể cả khi `LLM_PROMPT_VERSIONS` trỏ chỗ khác.
- **Chế độ fixture:** `FixtureProvider` tra phản hồi đã ghi theo băm của request, phát lần lượt cho các lần thử; thiếu fixture thì lỗi rõ ràng, không gọi API thật.
- **`evals/smoke_llm.py`:** kiểm tay `LLMClient` với API thật của Gemini hoặc Claude, ghi kết quả ra thư mục cục bộ hoặc vào PostgreSQL + MinIO.
- **Test:** pytest cho lõi chung (refusal, thử lại, lỗi API, log, kết quả), ánh xạ của hai adapter bằng đối tượng phản hồi thật của SDK, schema, chi phí, cấu hình, manifest prompt, đối chiếu cột và CHECK với migration, quy tắc import SDK, chặn mạng; `ai-service-role.int-spec.ts` thêm quyền và một dòng đủ cột của `ai.llm_calls`.

### Changed
- **AD-10 sửa theo [CONTEXT D34](CONTEXT.md):** một model cho mỗi nhà cung cấp, Gemini mặc định, Claude thay thế. PRD Q8 chốt một phần (API thương mại); mô hình tự host còn mở.
- **PRD › guardrails:** bỏ "temperature thấp". Tính nhất quán dựa vào cố định model, phiên bản prompt, structured output và cache kết quả.
- **AI Service** thêm phụ thuộc ghim chính xác: google-genai 2.28.0, anthropic 1.11.0, Jinja2 3.1.6, minio 7.2.20. Image đóng gói thêm file của `app/prompts`.
- `NeedsHumanReview` (lớp con của `PermanentError`) trong `app/consumers/errors.py`.
- `tests/conftest.py` xóa mọi key LLM, ép chế độ fixture và chặn kết nối ra ngoài máy (cả kết nối async).
- `.gitattributes`: prompt luôn dùng LF.
- **Tài liệu:** ARCHITECTURE (*Tech stack*, *Chọn model*, bảng effort, *Ước tính chi phí*, `ai.llm_calls`, `llm-logs`, kênh AI → LLM, AD-10, Q8); PRD (guardrails, Q8); AGENTS (*Gọi LLM*); CONTEXT D34; LESSONS §19; US-2.4 thêm ghi chú về điều khoản đồng ý.

### Upgrade notes
- Chưa cần biến môi trường mới khi chạy compose: worker chưa dùng `LLMClient`. US-2.3 thêm `LLM_PROVIDER`, `GEMINI_API_KEY`… vào compose.
- Trước khi gửi CV thật cho Gemini: cần `TERMS_V2` của điều khoản đồng ý và paid tier (CONTEXT D34).

**Commit**: 2cca379 (chuỗi 4 commit 0b073d4…2cca379)

## [0.7.0] — 2026-10-20 — Hạ tầng job AI và hợp đồng message — v0.7.0

US-2.1. Một job AI đi được trọn vòng: Core Backend gửi job qua RabbitMQ, AI Service nhận, xử lý và trả kết quả qua `ai.results`, Core Backend kiểm kết quả rồi giao cho module sở hữu. Nhận trùng không ghi trùng, lỗi tạm thời tự thử lại, lỗi lâu dài vào dead-letter queue. Quyền PostgreSQL bảo đảm AI Service chỉ đọc dữ liệu đã che PII và chỉ ghi schema `ai`. Chưa gọi LLM: handler của CV và JD trả kết quả giả cho tới US-2.3, US-2.4.

### Added
- **Hợp đồng message** (`packages/shared/contracts`, [CONTEXT D33](CONTEXT.md)):
  - Zod strict cho `ai.cv.parse` (`job_id`, `cv_id`, `cv_version`, `file_key`), `ai.jd.analyze` (`job_id`, `jd_id`, `jd_version`) và `ai.results` (`job_id`, `type`, `status`, `job`, `result`, `error`), kiểm chéo `status`/`result`/`error`.
  - `pnpm contracts:gen`: xuất JSON Schema vào `packages/shared/contracts/json-schema/`, sinh model Pydantic vào `ai-service/app/contracts/` (datamodel-code-generator 0.83.0), cùng `queues.json` cho tên queue, số lần thử, header DLQ.
  - CI sinh lại cả hai phía và báo lỗi khi lệch, kể cả khi sửa tay file đã sinh.
- **Module `aigateway`** ở Core Backend:
  - `AiGatewayService.dispatch(type, input)`: sinh `job_id`, kiểm payload, publish có confirm, phát `ai.job.dispatched`.
  - Consumer `ai.results`: message đúng thành sự kiện `ai.result.<TYPE>` cho module sở hữu, rồi `ai.job.settled`; message sai schema hoặc không phải JSON vào `ai.results.dlq`; listener lỗi được requeue một lần rồi vào DLQ.
  - Quy ước listener (upsert theo khóa tự nhiên, bỏ qua kết quả cũ, `suppressErrors: false`) và listener mẫu trong `test/helpers/ai-results.ts`.
- **Worker FastStream** (`ai-service/app/consumers`):
  - Nhận job bằng một câu SQL trên `ai.jobs`; job đã xong thì bỏ qua (idempotent theo `job_id`).
  - Lỗi tạm thời thử lại sau 2 s rồi 10 s; lần thứ 3 lỗi thì gửi `FAILED` và chuyển message sang `<queue>.dlq` kèm header lý do, số lần thử, queue gốc. `PermanentError` thất bại ngay với `needs_human`.
  - Mỗi worker chạy tối đa 8 job cùng lúc; chạy nhiều bản sao được.
- **FastAPI** của AI Service: `GET /health` trả 200 khi kết nối được PostgreSQL và RabbitMQ, ngược lại 503.
- **Cơ sở dữ liệu:**
  - Migration `0005_ai_jobs`: schema `ai`, bảng `ai.jobs` (CHECK `type`, `status`, `attempts`, `finished_at`).
  - Migration `0006_ai_views_roles`: view `core.v_ai_cv_profile_masked`, `core.v_ai_jd_requirements` (không cột PII, chỉ CV đã xác nhận và JD đã duyệt, `security_barrier`); role `api_service` (đọc ghi `core`, `audit_logs` chỉ thêm, chỉ đọc `ai`) và `ai_service` (chỉ đọc hai view, đọc ghi `ai`).
- **Docker Compose:** service `ai-worker` (FastStream, `--scale` được) và `ai-api` (`127.0.0.1:8000`), build từ `ai-service/Dockerfile`.
- **Biến môi trường:** `API_DB_PASSWORD`, `AI_DB_PASSWORD` (bắt buộc), `AI_API_HOST_PORT`; compose tự ghép `RABBITMQ_URL`, `AI_DATABASE_URL`.
- **Test:** `ai-service-role.int-spec.ts` (quyền DB, cột và bộ lọc của view theo bảng chuyển trạng thái), `ai-job-roundtrip.int-spec.ts` (RabbitMQ thật, worker build từ Dockerfile: trọn vòng, nhận trùng kết quả, nhận trùng job, 3 lần lỗi vào DLQ, lỗi không hồi phục, message sai schema), pytest cho runner, broker test của FastStream và health.

### Changed
- **API đăng nhập PostgreSQL bằng role `api_service`** thay cho tài khoản chủ; bước `migrate` vẫn dùng tài khoản chủ và đặt mật khẩu cho hai role mỗi lần chạy. Integration test cũng chạy app bằng `api_service`.
- **API cần `RABBITMQ_URL`.** Kết nối không chặn lúc khởi động; consumer gắn vào khi broker sẵn sàng.
- **AI Service** có phụ thuộc ghim chính xác: FastStream 0.7.7, FastAPI 0.142.2, uvicorn 0.54.0, Pydantic 2.13.5, psycopg 3.3.6 + psycopg-pool 3.3.3; dev: httpx 0.28.1, datamodel-code-generator 0.83.0.
- **Integration test** dựng thêm RabbitMQ và một Docker network chung (`postgres`, `rabbitmq`).
- `packages/shared/states`: thêm `reachableFrom(machine, state)`.
- `.gitattributes`: file sinh tự động và `*.sh` luôn dùng LF.
- **Tài liệu:**
  - ARCHITECTURE: *Tech stack*, *Các module*, *Thư viện chính*, *Phân vùng schema*, *Các bảng chính*, *Hàng đợi*, *Docker Compose*, *CI*.
  - DEPLOY, SETUP: biến mới, mục *AI Service và hàng đợi*, venv trên Windows.
  - CONTEXT D33; LESSONS §9 (bổ sung), §16, §17, §18.
- **Sprint:** đóng `sprint-2026-W42`, mở `sprint-2026-W43`.

### Upgrade notes
- `deploy/.env` cũ cần thêm `API_DB_PASSWORD` và `AI_DB_PASSWORD` (≥ 12 ký tự chữ, số, `-_.~`); `RABBITMQ_DEFAULT_PASS` phải an toàn trong URL.
- Chạy API ngoài Docker cần `RABBITMQ_URL`; `db:migrate` nên có hai biến mật khẩu trên để role đăng nhập được.

**Commit**: 7fbb833 (chuỗi 8 commit 9f66dcd…7fbb833)

## [0.6.0] — 2026-10-19 — Thông báo trong app, SSE, email, nhắc hạn — v0.6.0

US-1.7. Người dùng nhận thông báo theo sự kiện nghiệp vụ: trong ứng dụng ngay lúc xảy ra (Server-Sent Events, nhiều instance qua Redis pub/sub) và qua email (outbox trong PostgreSQL, tự thử lại). Sinh viên được báo khi đợt mở và được nhắc trước hạn nộp CV; HR được mời nhận email kích hoạt. Module khác báo tin bằng `NotificationService.notify` hoặc phát sự kiện. Không có lời gọi LLM nào.

### Added
- **Thông báo trong ứng dụng** (mọi vai trò, chỉ thấy của mình):
  - `GET /api/notifications`: mới nhất trước, phân trang `?before=<id>&limit=`, kèm `unreadCount`.
  - `POST /api/notifications/{id}/read` (`204`, thông báo của người khác trả `404`), `POST /api/notifications/read-all`.
- **SSE** `GET /api/events/stream`:
  - Mở bằng `fetch` kèm `Authorization: Bearer`; chưa xác thực thì `401`.
  - Sự kiện `ready`, `ping` mỗi 25 giây, `notification`; stream tự đóng khi access token hết hạn để client kết nối lại bằng token mới.
  - Redis pub/sub kênh `notify:user:{userId}`, nên nhiều instance API vẫn đẩy đúng người.
- **Email outbox:**
  - nodemailer 10.0.15 + Handlebars 4.7.10, template tiếng Việt, giờ Việt Nam, link tuyệt đối từ `WEB_ORIGIN`.
  - Worker 10 giây một lần, `FOR UPDATE SKIP LOCKED` nên hai instance không gửi trùng.
  - Lỗi SMTP thì thử lại sau 1 phút, rồi 5 phút, sau đó `FAILED` và ghi log; giao dịch nghiệp vụ không bị ảnh hưởng. Email nhắc hạn đã quá hạn lúc thử lại thì bị hủy.
  - SMTP dùng pool một kết nối, timeout ngắn (10/10/30 giây), tối đa 500 email mỗi lượt.
  - Môi trường dev xem email ở Mailpit (`http://localhost:8025`).
- **Thông báo của EPIC-1:**
  - `campaign.opened` → "Đợt thực tập đã mở" (trong app + email) cho sinh viên thuộc đối tượng của đợt.
  - `hr.invited` → email kèm link kích hoạt. Link được ký lúc gửi từ lời mời hiện tại, nên DB không lưu token và chỉ lời mời mới nhất được gửi. Mời lại thì email cũ còn chờ bị hủy; lời mời đã nhận thì không gửi.
- **Nhắc hạn nộp CV:**
  - Tác vụ 5 phút một lần (advisory lock 1701) nhắc sinh viên chưa có CV hiệu lực khi còn `reminder_hours_before` giờ trước `intake_end`.
  - Không nhắc trùng (unique `(user_id, dedupe_key)`); gia hạn mốc thì nhắc lại một lần.
  - `DeadlineReminderRegistry` cho story sau đăng ký hạn chọn NV, làm test, SLA.
- **Tham số đợt** `reminder_hours_before` (1–168 giờ, mặc định 24), có trong form cấu hình đợt.
- **Giao diện:**
  - Chuông kèm số chưa đọc ở header của cả ba cổng, cập nhật theo SSE.
  - Danh sách mở bằng popover trên desktop, sheet từ đáy màn hình trên điện thoại; đủ bốn trạng thái; bấm vào thông báo thì đánh dấu đã đọc và mở trang liên quan; "Đánh dấu tất cả đã đọc".
  - Hook `useServerEvent` (`src/shared/notifications/`) để EPIC-2, US-3.4 nghe sự kiện SSE.
- **Dữ liệu và tài liệu:**
  - Migration `0004_notifications_email_outbox`: bảng `notifications` (kênh, trạng thái email, số lần thử, lần thử sau, `dedupe_key`), CHECK, unique `(user_id, dedupe_key)`, index outbox.
  - Biến môi trường `WEB_ORIGIN`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`.
  - CONTEXT D31, D32 (sửa sau code review), LESSONS §14, §15.

### Changed
- **API:**
  - `CampaignService` export thêm `listSettingsInPhase` và hàm `isInTarget`; `CampaignSettings` có `name`.
  - `StudentService.listIdsInTarget`, `CvService.studentIdsWithActiveCv`.
  - `iam` export `UserDirectory`; `InvitationService.currentInvitationLink` ký link mới cho email mời.
  - `AccessTokenService.expiresAt`; helper `errorMessage` trong `common/errors`.
- **Web:** `expectOk` trong `src/shared/api/client.ts` cho endpoint trả `204`.
- **Compose:** service `api` nhận `WEB_ORIGIN` (mặc định `http://localhost:<NGINX_PORT>`) và `SMTP_*` (mặc định gửi vào `mailpit`). `deploy/.env` cũ chạy được mà không cần sửa.
- **Tài liệu:**
  - ARCHITECTURE: *Cập nhật thời gian thực*, *Các module*, *Tác vụ định kỳ*, *Thư viện chính*, *Các bảng chính*, *Redis*, *API architecture*.
  - PRD: bảng tham số GĐ0, cột *Kênh* của bảng *Thông báo*.
  - DESIGN.md §6 (`popover`, badge "Mới" và số chưa đọc).
  - SETUP: biến cho API chạy ngoài Docker, bổ sung cả `MINIO_*` còn thiếu.
  - LESSONS §9: gói khai `"type": "module"` vẫn có thể có bản CommonJS.
- **Sprint:** US-1.7 vào `sprint-2026-W42` (kéo sớm từ W44).

**Commit**: 665439d (chuỗi 13 commit 03d3118…665439d)

---

## [0.5.0] — 2026-10-14 — Đồng ý xử lý dữ liệu và nộp CV — v0.5.0

US-1.6. Sinh viên đọc và đồng ý điều khoản xử lý dữ liệu cá nhân (có phiên bản) cho từng đợt thực tập, rồi nộp và cập nhật CV PDF/DOCX trước hạn. Mỗi lần nộp là một phiên bản mới; mỗi sinh viên chỉ có một CV hiệu lực trong một đợt, bảo đảm bằng ràng buộc DB (BR-01). CV chờ phân tích ở US-2.4. Không có lời gọi LLM nào.

### Added
- **Điều khoản xử lý dữ liệu** `packages/shared/consent/` (`TERMS_V1`, `CURRENT_TERMS`):
  - CV được phân tích bằng Claude API của Anthropic. Theo chính sách hiện hành của Anthropic (đọc ngày 2026-10-14), dữ liệu bị xóa trong vòng 30 ngày và không dùng để huấn luyện.
  - CV được chia sẻ cho doanh nghiệp mà sinh viên được đề cử.
  - Thời hạn lưu: 12 tháng sau khi đóng đợt.
  - Unit test ghim SHA-256 của v1, nên sửa điều khoản thì phải ra phiên bản mới.
- **Đồng ý** (chỉ sinh viên): `GET /api/me/consents`, `POST /api/me/consents` (`campaignId`, `termsVersion`).
  - Ghi sinh viên, đợt, phiên bản điều khoản, SHA-256 của văn bản và thời điểm đồng ý, có audit.
  - Chỉ ghi được khi đợt ở `INTAKE`. Phiên bản cũ trả `409 TERMS_OUTDATED`. Đồng ý lại thì trả bản ghi cũ.
- **Nộp CV:** `POST /api/cvs` (multipart, `202 Accepted`).
  - Kiểm theo thứ tự: quá 5 MB (`413`), đợt sinh viên không thấy (`404`), sai pha hoặc quá `intake_end` (`409 CAMPAIGN_PHASE_MISMATCH`), chưa đồng ý (`403 CONSENT_REQUIRED`), nội dung không phải PDF/DOCX (`415`). Bị từ chối thì không ghi gì vào MinIO hay DB.
  - File lưu mã hóa SSE-S3 trong `cv-files`. Mỗi lần nộp tạo một dòng `cvs` mới ở `PENDING_ANALYSIS`, dòng cũ mất `active`, file cũ giữ nguyên.
  - Hai lần nộp đồng thời: một lần thắng, lần kia nhận `409 CV_SUBMISSION_CONFLICT`.
  - Sự kiện `cv.submitted` (`cvId`, `cvVersion`, `campaignId`, `studentId`).
- **Xem CV:**
  - `GET /api/cvs/me` trả mọi phiên bản của chính sinh viên.
  - `GET /api/files/cv:{id}/url` cho sinh viên chủ CV và Trung tâm. HR nhận `404` tới khi có đề cử (US-5.3).
- **Giao diện cổng sinh viên:**
  - Màn "Hồ sơ" (`/sv/cv`): chọn đợt, đọc và đồng ý điều khoản, tải CV có thanh tiến độ, nhãn "Chờ phân tích", lịch sử phiên bản, mở file; báo lỗi tiếng Việt cho sai loại, quá cỡ, quá hạn.
  - Trang chủ `/sv` nhắc việc cần làm: đồng ý điều khoản và nộp CV cho đợt đang nhận CV.
  - Primitive mới: `progress`.
- **Dữ liệu và tài liệu:**
  - Migration `0003_cv_consent`: bảng `consents`; cột `cvs.active`, `cvs.file_name`; partial unique index `cvs_student_campaign_active_key (student_id, campaign_id) WHERE active`; unique `(student_id, campaign_id, version)`.
  - CONTEXT D30.

### Changed
- `GET /api/files/{id}/url` nhận thêm vai trò `STUDENT`: sinh viên gọi URL file JD nhận `404` thay vì `403`.
- **Web:**
  - `ViewFileButton` và kiểm file PDF/DOCX chuyển sang `src/shared/files/`, dùng chung cho JD và CV.
  - Thêm `postFormWithProgress` (`src/shared/api/upload.ts`): upload bằng XHR có tiến độ, refresh token trước khi gửi.
- **API:** `StudentModule` được nạp ở `AppModule`, có controller riêng.
- **Test:**
  - Thêm helper `test/helpers/cv.ts`.
  - `objectKeys`/`headObject` trong `test/helpers/jd.ts` nhận bucket.
  - Factory `createCv` có `fileName`.
- **Tài liệu:**
  - ARCHITECTURE: *Các module* (`student`), *Các bảng chính*, *Lưu trữ file* (12 tháng), *API architecture*.
  - DESIGN.md §6: `progress`, badge trạng thái CV.
- **Sprint:** US-1.6 vào `sprint-2026-W42` (kéo sớm từ W44).

**Commit**: e76ed9f (chuỗi 7 commit b538e96…e76ed9f)

---

## [0.4.0] — 2026-10-13 — Doanh nghiệp, tài khoản HR, đăng và duyệt JD — v0.4.0

US-1.5. Trung tâm khai báo doanh nghiệp và mời HR. HR nhận lời mời, đăng JD bằng form hoặc file PDF/DOCX, rồi nộp. Trung tâm duyệt JD. File gốc lưu mã hóa trên MinIO, tải qua URL tạm 5 phút. Lớp lưu file và kiểm tra file tải lên dùng lại được cho CV (US-1.6). Không có lời gọi LLM nào.

### Added
- **Doanh nghiệp** (chỉ Trung tâm, có nhật ký thao tác): `POST`/`GET /api/companies`, `GET`/`PATCH /api/companies/{id}`. Doanh nghiệp do Trung tâm tạo coi như đã duyệt. PATCH người liên hệ gộp từng trường.
- **Mời HR:**
  - `POST /api/companies/{id}/hr-invitations` tạo tài khoản HR chưa có mật khẩu và trả đường dẫn mời `/accept-invitation#<token>` (JWT `aud = hr-invite`, hạn 7 ngày). Đường dẫn để Trung tâm gửi tay tới khi có email (US-1.7).
  - Mời lại một HR chưa kích hoạt thì cấp link mới, cập nhật họ tên, và link cũ hết hiệu lực (nonce trong `users.invitation_nonce`).
  - `GET /api/companies/{id}/hr-accounts`.
  - Sự kiện `hr.invited`.
- **Nhận lời mời:** `POST /api/auth/accept-invitation` đặt mật khẩu và đăng nhập luôn. Token đã dùng, đã bị thay, hết hạn hoặc sai chữ ký thì trả `422 INVITATION_INVALID`.
- **JD:**
  - HR tạo bằng `POST /api/jds`, có các trường FR-4: vị trí, chỉ tiêu, địa điểm, hình thức `ONSITE`/`HYBRID`/`REMOTE`, thời gian thực tập, phụ cấp, mô tả. `company_id` lấy từ token. Đợt phải ở `INTAKE` (`409 CAMPAIGN_PHASE_MISMATCH`); đợt HR không thấy thì `404`.
  - Sửa nháp bằng `PATCH /api/jds/{id}`: kiểm `row_version`; JD đã nộp thì `409 JD_NOT_EDITABLE`.
  - Nộp bằng `POST /api/jds/{id}/submit`: `DRAFT → PENDING_HR_CONFIRMATION` qua `transitionTo`; thiếu cả mô tả lẫn file thì `422`. Sự kiện `jd.submitted`.
  - `GET /api/jds` (HR chỉ thấy JD của công ty mình; Trung tâm lọc được theo đợt và trạng thái), `GET /api/jds/{id}`. JD ngoài phạm vi trả `404` (BR-11).
- **File JD:**
  - `PUT /api/jds/{id}/file` (multipart) nhận PDF hoặc DOCX tối đa 5 MB.
  - Loại file kiểm bằng magic bytes (`415 UNSUPPORTED_FILE_TYPE`). File quá cỡ bị chặn ở multer (`413 FILE_TOO_LARGE`), không ghi gì vào MinIO.
  - Object được mã hóa SSE-S3 trong bucket `jd-files`. Tên file tiếng Việt giữ nguyên.
- **Duyệt JD:** `POST /api/jds/{id}/approve` (Trung tâm): `PENDING_APPROVAL → APPROVED` qua `transitionTo`, có guard BR-02 (yêu cầu chuẩn hóa đã có). Hai lần duyệt đồng thời chỉ một lần thành công. Sự kiện `jd.approved`.
- **URL file:** `GET /api/files/{id}/url` (`id` = `jd:12`) trả URL ký sẵn hạn 5 phút, tải qua nginx (`/jd-files/`, `/cv-files/`). Quyền kiểm theo bản ghi chủ sở hữu, qua `FileAccessRegistry`.
- **Lớp lưu file dùng chung** `apps/api/src/common/storage/`: `StorageService` (bucket `jd-files`, `cv-files` tạo lúc khởi động, SSE-S3), `SingleFileUpload()`, `detectDocument()`, `FileAccessRegistry`.
- **Giao diện:**
  - Cổng Trung tâm: "Doanh nghiệp" (danh sách, tạo/sửa, mời HR, sao chép đường dẫn mời, tạo lại link mời) và "Duyệt JD" (lọc theo đợt, chi tiết, xem file gốc, duyệt có xác nhận).
  - Cổng HR: "JD của tôi" (danh sách kèm trạng thái và nhãn "Chờ phân tích", form nhập tay và tải file, nộp có xác nhận).
  - Trang nhận lời mời. Primitive mới: `select`.
- **Dữ liệu và tài liệu:**
  - Migration `0002_company_jd_invitations`: cột FR-4 và `file_name` của `job_descriptions` (CHECK `work_mode`, cặp `file_key`/`file_name`); `users.invitation_nonce`.
  - Seed dev có một JD của Alpha ở `PENDING_APPROVAL` để demo màn duyệt (mốc M1).
  - CONTEXT D28, D29; LESSONS §11 (`testTimeout` trong `projects` bị bỏ qua), §12 (`FOR UPDATE OF` với bảng có schema), §13 (multer đọc tên file theo latin1), bổ sung §9 (`file-type` chỉ có ESM).

### Changed
- `apps/api`: thêm `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner` 3.1142.0, `file-type` 16.5.4.
- **Cấu hình:**
  - Thêm `MINIO_KMS_SECRET_KEY` (bắt buộc với service `minio`) và `MINIO_PUBLIC_ENDPOINT` (mặc định là địa chỉ web); bỏ `MINIO_BUCKET`. `deploy/.env` cũ cần thêm `MINIO_KMS_SECRET_KEY`.
  - nginx chuyển `/jd-files/`, `/cv-files/` tới MinIO.
- **Test:**
  - Integration test có MinIO trong testcontainers (cùng digest với compose).
  - Timeout 120 giây của integration test nay mới có hiệu lực (đặt qua `setupFilesAfterEnv`).
  - `core-schema.int-spec.ts` đếm migration theo `_journal.json`.
- **Code:**
  - `CampaignService` dùng `emitSafely()` (`common/events`) và `userActor()` (`audit`).
  - `AuthService.issue` mở cho service trong module.
  - Builder Zod dùng chung ở `packages/shared/schemas/common.ts`.
- **Tài liệu:**
  - ARCHITECTURE: *Các module*, *Thư viện chính*, *Các bảng chính*, *Lưu trữ file*, *API architecture*, *Docker Compose*.
  - DESIGN.md §6 (`select`, badge trạng thái JD); DEPLOY.md, SETUP.md.
  - Menu đổi tên thành "JD của tôi" (HR) và "Duyệt JD" (Trung tâm).
  - *Story refresh* cho US-1.6, US-1.7, US-2.3 (US-2.3 AC-4 không chuyển trạng thái nữa).
- **Sprint:** US-1.5 vào `sprint-2026-W42` (kéo sớm từ W43).

**Commit**: c0ceee4 (chuỗi 10 commit 7b5b364…c0ceee4)

---

## [0.3.0] — 2026-10-12 — Tạo và cấu hình đợt thực tập — v0.3.0

US-1.4. Trung tâm tạo và cấu hình đợt thực tập, rồi mở đợt. Đợt tự chuyển giai đoạn khi qua mốc. Các story sau kiểm tra pha bằng một hàm của module `campaign` và đọc tham số qua service của nó.

### Added
- Trung tâm tạo và cấu hình đợt thực tập: đối tượng (khóa, ngành), ba mốc thời gian (`intake_end`, `preference_end`, `testing_end`) và tham số N_NV, θ_cv, θ_test, α, β, k, R_max, T_test, SLA_HR, T_offer. Tham số bỏ trống nhận giá trị mặc định theo PRD GĐ0. API `POST`/`GET /api/campaigns`, `GET`/`PATCH /api/campaigns/{id}`, `POST /api/campaigns/{id}/open`. Tạo, sửa, mở đợt đều ghi nhật ký thao tác. Sửa đợt kiểm `row_version` (lệch thì `409`).
- Schema dùng chung `packages/shared/schemas/campaign.ts` cho form và API: α + β = 1 so theo số nguyên ×100, θ trong [0, 100], số nguyên dương, k ≥ 1, mốc tăng dần; lỗi trả về theo từng trường.
- Khi đợt đã rời nháp: tên, đối tượng và tham số bị khóa (`409 CAMPAIGN_CONFIG_LOCKED`); chỉ được lùi các mốc chưa tới, kèm lý do. Mở đợt khi thiếu mốc hoặc có mốc đã qua thì trả `422`.
- Phạm vi đọc: Trung tâm và Quản trị thấy mọi đợt; HR thấy đợt đã mở; sinh viên thấy đợt đã mở có khóa và ngành của mình. Đợt ngoài phạm vi trả `404`.
- Tác vụ định kỳ chuyển pha theo mốc mỗi phút (`@nestjs/schedule` + `pg_try_advisory_lock`), qua `transitionTo` với actor `SYSTEM`, chạy lại không tạo thêm thay đổi. Sự kiện `campaign.opened` và `campaign.phase_changed` (`@nestjs/event-emitter`) phát sau khi commit.
- `CampaignService.assertPhase`: thao tác sai pha, hoặc sau mốc kết thúc pha, bị từ chối `409 CAMPAIGN_PHASE_MISMATCH`. US-1.5, US-1.6 dùng hàm này.
- Hạ tầng dùng lại: `Clock`/`FakeClock`, `withAdvisoryLock` + `ADVISORY_LOCK_KEYS`, biến môi trường `SCHEDULER_ENABLED`, option `configure` của `createAuthTestApp`, helper `parseOrFail` cho lỗi `400` theo trường.
- Màn "Đợt thực tập" ở cổng Trung tâm: danh sách kèm trạng thái và mốc kế tiếp, form ba phần (đối tượng, mốc thời gian, tham số), chọn ngày bằng Calendar locale `vi`, hộp thoại mở đợt, tham số chỉ đọc khi đã khóa. Primitive mới: `table`, `badge`, `alert-dialog`, `popover`, `calendar`, `textarea`.
- Seed dev có một đợt nháp mẫu.
- CONTEXT D27; LESSONS §9 (gói NestJS 12 chỉ có ESM), §10 (Zod 4 bỏ qua refine của object khi có lỗi trường).

### Changed
- `apps/api`: thêm `@nestjs/schedule` 6.1.3, `@nestjs/event-emitter` 3.1.0. `apps/web`: thêm `react-day-picker` 10.0.1.
- ARCHITECTURE › *Tech stack*, › *Các module*, › *Thư viện chính*, › *Tác vụ định kỳ*, › *Các bảng chính*, › API; DESIGN.md §6; DEPLOY.md, SETUP.md, `deploy/.env.example`, `deploy/docker-compose.yml` (`SCHEDULER_ENABLED`).
- Sprint `sprint-2026-W41` đóng; `sprint-2026-W42` mở với US-1.4 (kéo sớm từ W43), US-1.1 và US-1.3 chuyển sang.

**Commit**: 928c04c

---

## [0.2.0] — 2026-10-08 — Đăng nhập, phân quyền, DESIGN.md, khung giao diện — v0.2.0

US-1.3. Bốn vai trò đăng nhập được và chỉ vào được cổng của mình. Mỗi API kiểm tra vai trò bằng một guard mặc định từ chối, và kiểm tra quyền trên từng bản ghi qua một helper dùng chung. Web có design system (`DESIGN.md` + shadcn/ui) và khung ba cổng `/sv`, `/hr`, `/admin`; chưa có màn nghiệp vụ.

### Added
- Đăng nhập bằng email và mật khẩu (`POST /api/auth/login`): access token JWT HS256 15 phút; refresh token ngẫu nhiên trong cookie `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/auth`, Redis lưu hash, xoay vòng mỗi lần `POST /api/auth/refresh`; `POST /api/auth/logout` thu hồi; `GET /api/me`. Mật khẩu băm bằng `scrypt` của Node. Email sai và mật khẩu sai trả cùng một `401` (CONTEXT D25).
- Phân quyền theo vai trò `CENTER`, `STUDENT`, `HR`, `ADMIN`: guard global `AccessGuard` (`@Public()`, `@Roles()`, `@CurrentUser()`), route thiếu khai báo bị từ chối; helper `assertRecordAccess`/`recordScopeWhere` trả `404` cho bản ghi ngoài phạm vi (BR-11). Test duyệt mọi route bằng `DiscoveryService`.
- Quản trị tài khoản: `POST`/`GET /api/admin/users` (chỉ `ADMIN`) tạo tài khoản Trung tâm, Quản trị, Sinh viên với mật khẩu ban đầu; HR bị từ chối `422`, email trùng `409`. Module `student` với `StudentService.createStudent`.
- Seed dữ liệu dev `pnpm --filter @srm/api db:seed` (một tài khoản mỗi vai trò, hai công ty, hai sinh viên; chạy lại không tạo trùng). Helper test `createAuthTestApp`/`loginAs` và fixture hai công ty cho test IDOR.
- Mọi lỗi API cùng một dạng `{ code, message, details? }` qua `ApiExceptionFilter`; request validate bằng DTO nestjs-zod sinh từ schema dùng chung; mã lỗi mới trong `packages/shared/schemas/errors.ts`.
- OpenAPI từ `@nestjs/swagger` + nestjs-zod (`/api/docs` ngoài production); `pnpm api:sync` xuất `openapi.json` và sinh kiểu client (openapi-typescript). CI kiểm hai file này khớp với API.
- `DESIGN.md`: token màu đã kiểm tương phản, chữ, khoảng cách, breakpoint và checklist 360 px, primitive shadcn, bốn trạng thái của mọi màn, form, chuỗi tiếng Việt, ngày giờ với date-fns `vi`.
- Web: Tailwind CSS 4, shadcn/ui nền Radix (`components.json`, 16 primitive); React Router; TanStack Query; trang đăng nhập (React Hook Form + schema dùng chung); khung cổng sinh viên có thanh điều hướng dưới trên điện thoại, cổng HR và Trung tâm có thanh bên; access token chỉ giữ trong bộ nhớ, client tự refresh một lần khi gặp `401` (CONTEXT D26).
- Biến môi trường `JWT_ACCESS_SECRET` (bắt buộc), `REFRESH_TOKEN_TTL_DAYS`, `REDIS_URL`, `SEED_PASSWORD`; integration test có thêm container Redis.
- CONTEXT D25, D26; LESSONS §8.

### Changed
- `AppModule` không đọc biến môi trường lúc import; `main.ts` và test dùng chung `configureApp`. Log request che `Authorization`, `Cookie`, `Set-Cookie`.
- `GET /api/health` được đánh dấu `@Public()`.
- ARCHITECTURE › *Frontend*, › *Tech stack*, › *Thư viện chính* (bỏ passport-jwt), › *Redis* (khóa `auth:refresh:{sha256}`), › *Security architecture*, › *Open architecture questions* (đã chốt Radix).
- Sprint `sprint-2026-W41` kéo thêm US-1.3.

**Commit**: 340e62e

---

## [0.1.1] — 2026-10-08 — Lược đồ DB lõi, `transitionTo`, nhật ký thao tác — v0.1.1

US-1.2. Có lược đồ `core` đầu tiên và cơ chế chuyển trạng thái dùng chung: mọi thay đổi trạng thái của đợt, JD, CV đi qua `transitionTo`, có khóa lạc quan và nhật ký chỉ ghi thêm trong cùng giao dịch. Chưa có endpoint nghiệp vụ.

### Added
- Lược đồ `core` bằng Drizzle (`drizzle-orm` 0.45.3, `drizzle-kit` 0.31.11): `campaigns`, `companies`, `users`, `students`, `job_descriptions`, `cvs`, `audit_logs`, kèm migration SQL trong `apps/api/drizzle/`. Cột `status` có CHECK lấy từ bảng chuyển dùng chung; CHECK vai trò, HR ↔ `company_id`, STUDENT ↔ `student_id`, email chữ thường.
- `packages/shared/states`: bảng chuyển trạng thái của đợt, JD, CV dùng chung cho web và API; `packages/shared/schemas`: `ROLES`, `ACTOR_KINDS`, `ApiErrorSchema`. `packages/shared` có unit test riêng (Jest).
- `transitionTo` (`StateTransitionService`): khóa dòng, kiểm `row_version` (lệch thì trả `409`), kiểm bảng chuyển và điều kiện (sai thì trả `422`), ghi nhật ký trong cùng giao dịch. Exception filter trả body `{ code, message, details }`.
- Nhật ký thao tác chỉ ghi thêm: trigger `ENABLE ALWAYS` chặn `UPDATE`/`DELETE`/`TRUNCATE` trên `audit_logs` (BR-10); cột `reason`, `actor_kind` (CONTEXT D24).
- Docker Compose có service `migrate` chạy một lần trước `api`; biến `DATABASE_URL`; `GET /api/health` kiểm thêm kết nối DB.
- Helper test dùng lại cho các story sau (`apps/api/test/helpers/`); CI kiểm migration khớp schema (`db:generate` không sinh file mới).
- CONTEXT D24; LESSONS §6 (migrator bỏ qua migration có mốc thời gian cũ hơn), §7 (kiểu Drizzle cho hàm dùng chung nhiều bảng).

### Changed
- ARCHITECTURE › *Các bảng chính*, › *Các module* (`audit` ghi trong giao dịch, không dùng interceptor), › *Quản lý trạng thái*, › *Docker Compose*.
- Sprint `sprint-2026-W41` kéo thêm US-1.2.

**Commit**: b1f8b17

---

## [0.1.0] — 2026-10-08 — Scaffold monorepo, Docker Compose, CI — v0.1.0

Lần ship code đầu tiên (US-1.1). Repo có khung chạy được: monorepo pnpm, Docker Compose dựng cả hạ tầng bằng một lệnh, CI GitHub Actions và cổng commit koni-harness. Chưa có nghiệp vụ. Gộp luôn các thay đổi tài liệu trước đó, vốn nằm ở `[Unreleased]`.

### Added
- Monorepo pnpm 10: `apps/api` (NestJS 11, TypeScript strict, nestjs-pino, `GET /api/health` bằng @nestjs/terminus), `apps/web` (React 19 + Vite 8), `packages/shared` (Zod; `schemas/`, `states/`, `contracts/`), khung `ai-service` (Python 3.12+, ruff, pytest).
- `deploy/docker-compose.yml`: PostgreSQL 16 + pgvector, Redis 7, RabbitMQ 4 (management), MinIO (image Chainguard), Mailpit, API và nginx phục vụ web. Cả 7 service có healthcheck; dữ liệu nằm trong named volume. Chạy bằng `docker compose -f deploy/docker-compose.yml up -d --build --wait`.
- CI GitHub Actions (`.github/workflows/ci.yml`): typecheck, ESLint, test (có integration test dùng testcontainers), build web, kiểm tra ranh giới module bằng dependency-cruiser, ruff và pytest cho AI Service.
- Luật ranh giới module (`.dependency-cruiser.cjs`): `domain/` không import NestJS hay Drizzle; module chỉ dùng module khác qua `modules/<m>/index.ts`. Fixture vi phạm cố ý chứng minh luật có hiệu lực (`pnpm depcruise:fixture`).
- Hạ tầng integration test: global setup testcontainers khởi động PostgreSQL (cùng image với compose); test mẫu `db-smoke.int-spec.ts`.
- Cổng commit koni-harness (`.koni-harness/`, hook git `pre-commit`/`pre-push`, hook `PreToolUse` của Claude Code qua `scripts/claude-commit-gate.sh`).
- `DEPLOY.md`, `deploy/.env.example`; `docs/SETUP.md` và `AGENTS.md` có lệnh chạy thật.
- Sprint `sprint-2026-W41`; CONTEXT D22 (công cụ, phiên bản), D23 (image MinIO); LESSONS §3–§5.
- Bộ tài liệu theo cấu trúc koni-docs: `BRIEF.md`, `PRD.md` (từ đặc tả nghiệp vụ), `ARCHITECTURE.md` (từ tài liệu kiến trúc), `CONTEXT.md`, `LESSONS.md`, `SETUP.md`, `docs/README.md`, `docs/sprints/`.
- `AGENTS.md` làm nguồn chỉ dẫn chính cho agent; `CLAUDE.md` import `AGENTS.md`.
- PRD bổ sung bảng Functional Requirements (FR-1 – FR-37), Non-Functional Requirements (NFR-1 – NFR-13) và 6 epic theo lộ trình triển khai.
- 37 file story trong `docs/sprints/stories/` (US-1.1 … US-6.6), ở trạng thái `backlog`, có tiêu chí nghiệm thu, task và Dev notes theo template koni-docs (CONTEXT D21).

### Changed
- Frontend dùng shadcn/ui + Tailwind CSS thay cho Ant Design (CONTEXT D14).
- ARCHITECTURE › Docker Compose: service `minio` dùng `cgr.dev/chainguard/minio` vì `minio/minio` đã bị xóa khỏi Docker Hub (CONTEXT D23).

**Commit**: ae8c373

---

## [0.0.0] — 2026-10-04 — Khởi tạo repo — v0.0.0

Commit đầu tiên của repo, chỉ có `README.md`. Mốc gốc của `VERSION`.

**Commit**: a804da5
