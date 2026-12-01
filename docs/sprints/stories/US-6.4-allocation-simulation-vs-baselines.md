---
id: US-6.4
title: "Mô phỏng phân bổ so với baseline"
epic: EPIC-6
status: review
priority: P1
points: 5
sprint: sprint-2026-W47
version_shipped: 0.40.0
prd_ref: [FR-36]
depends_on: [US-5.1]
assignee:
commit:
created: 2026-10-07
updated: 2026-12-01
---

## Story refresh — 2026-12-01 (CONTEXT D70)

Người dùng chốt bốn điểm mở theo đề xuất; chi tiết ở D70:

- `simulation/` có `pyproject.toml` và `.venv` riêng. Code Python nằm trong gói `simulation/allocsim/`, nên đường dẫn thật khác tên file đề xuất ở Tasks.
- Cầu nối Python ↔ TS dùng cách của US-6.3: runner Node đọc bản build của `apps/api`. Runner chạy `checkStability` cho kết quả của cả bốn phương án.
- Baseline 1: hồ sơ nộp theo tham số `apply_to`, `all` (mặc định) hoặc `nv1`. AC-9 dùng `nv1`, vì ví dụ PRD ghi "tự do ứng tuyển theo NV1".
- Báo cả hai tỷ lệ lấp đầy: theo C_j và theo chỉ tiêu.

## Goal

Có số liệu và biểu đồ cho thấy Deferred Acceptance (DA) tốt hơn ba phương án đối chứng (tự do ứng tuyển, tham lam theo cặp, ILP) trên dữ liệu giả lập có nguyện vọng dồn vào vài công ty "hot". Đây là lõi của chương thực nghiệm và là bằng chứng định lượng cho vấn đề P1 (dồn hồ sơ). Làm ở Tuần 4 để có số liệu từ mốc M1 và viết chương báo cáo sớm.

## Background

FR-36 (P1) nằm trong mức "Nên có: thực nghiệm so sánh với các baseline" của PRD › *Phạm vi MVP cho đồ án*. PRD › *Phương án đối chứng cho phần thực nghiệm* định nghĩa ba phương án:

- **Baseline 1 – Tự do ứng tuyển:** mỗi sinh viên gửi hồ sơ cho tất cả NV, HR tự lọc.
- **Baseline 2 – Tham lam theo cặp:** sắp mọi cặp (SV, JD) theo S_final giảm dần, lần lượt gán nếu sinh viên chưa có đề cử và JD còn suất (bỏ qua thứ tự NV).
- **Tối ưu toàn cục (ILP / min-cost flow):** `max Σ S_final · x_ij` với `Σ_j x_ij ≤ 1`, `Σ_i x_ij ≤ C_j`, có thể thêm ràng buộc mềm "mỗi JD tối thiểu m_j hồ sơ".

So sánh theo hàng *Phân bổ* của PRD › *Chỉ số đánh giá hệ thống*: tỷ lệ lấp đầy chỉ tiêu; tỷ lệ sinh viên có đề cử; tỷ lệ vào NV1 / top-3; độ lệch chuẩn của tỷ lệ hồ sơ/chỉ tiêu giữa các JD; số cặp bất ổn định. Khi thiếu dữ liệu thật, PRD cho sinh dữ liệu giả lập với nguyện vọng lệch về vài công ty "hot". BRIEF › Success Criteria đặt mục tiêu khi bảo vệ: tỷ lệ lấp đầy và tỷ lệ SV có đề cử cao hơn, độ lệch hồ sơ/chỉ tiêu thấp hơn tự do ứng tuyển.

CONTEXT D7 giữ tham lam theo cặp và ILP làm phương án đối chứng, không dùng làm thuật toán chính. ARCH › *Allocation Engine* đặt ILP trong `simulation/` bằng Python + OR-Tools, chỉ để so sánh; ARCH › *Testing strategy* ghi công cụ mô phỏng là notebook trong `simulation/`. "Tối ưu ILP" ở mục Out of Scope của BRIEF và *Mở rộng* của PRD là ILP làm thuật toán phân bổ của sản phẩm; story này chỉ dùng ILP làm đối chứng (EPIC-5 › Out of scope).

Epic đặt hai invariant cho story: mô phỏng dùng đúng engine của [US-5.1](US-5.1-allocation-engine-property-tests.md), không viết lại DA; mỗi số liệu ghi phiên bản dữ liệu và cấu hình. Story làm ở T4 (W44), làn B, ngay sau engine (T2). CONTEXT D20 đưa nó lên sớm vì không phụ thuộc DB hay AI.

**Lessons applied**: §47 (CRLF: kịch bản và kết quả ghi bằng byte với LF, `.gitattributes` đặt `eol=lf` để chạy lại cho cùng byte), §2 (không chạy `docs:sync`; sửa tay PRD, EPIC-6, W47), §49 (đối chiếu *Files modified* với `git status` trước khi commit).

## Acceptance criteria

- [x] **AC-1** — **Given** bộ tham số kịch bản (số SV, số JD, phân bố chỉ tiêu, `N_NV`, `k`, mức lệch về công ty "hot", phân bố điểm, `seed`), **When** chạy bộ sinh dữ liệu, **Then** ra file kịch bản JSON chứa nguyện vọng có thứ tự, S_final của từng cặp NV dạng số nguyên (×100), các trường phá hòa (S_test, S_cv, GPA, thời điểm nộp bài, mã SV) và sức chứa `C_j = ⌈chỉ tiêu_j × k⌉` **And** cùng tham số và `seed` cho file giống hệt từng byte.
- [x] **AC-2** — **Given** hai kịch bản chỉ khác mức lệch, **When** sinh dữ liệu với cùng `seed`, **Then** kịch bản có mức lệch lớn hơn có tỷ lệ NV1 rơi vào nhóm JD "hot" lớn hơn **And** mức lệch 0 cho NV1 phân bố đều giữa các JD; tỷ lệ thực tế được in trong báo cáo kịch bản.
- [x] **AC-3** — **Given** một file kịch bản, **When** chạy DA, **Then** kết quả lấy từ `deferredAcceptance` và hàm dựng `compareAt` do US-5.1 export, qua một runner Node đọc JSON và ghi JSON **And** `checkStability()` chạy sau mỗi kịch bản và qua **And** `simulation/` không chứa bản cài đặt DA thứ hai.
- [x] **AC-4** — Runner ở AC-3 xuất thêm thứ tự xếp hạng của các SV tại mỗi JD theo `compareAt` của US-5.1. Baseline 2, ILP và phép đếm cặp bất ổn định dùng thứ tự này; `simulation/` không viết lại quy tắc phá hòa.
- [x] **AC-5** — **Given** một kịch bản, **When** chạy Baseline 1, **Then** mỗi SV gửi hồ sơ tới mọi NV; mỗi JD nhận hồ sơ và chọn theo giả định mô hình hóa ghi ở Dev notes (đề xuất) **And** giả định đó được in trong báo cáo cùng số liệu.
- [x] **AC-6** — **Given** một kịch bản, **When** chạy Baseline 2, **Then** mọi cặp (SV, JD) trong tập NV được sắp theo S_final giảm dần (hòa thì theo thứ tự ở AC-4), lần lượt gán nếu SV chưa có đề cử và JD còn sức chứa, đúng định nghĩa của PRD.
- [x] **AC-7** — **Given** một kịch bản, **When** chạy phương án tối ưu toàn cục, **Then** lời giải tối đa hóa `Σ S_final · x_ij` với `Σ_j x_ij ≤ 1` và `Σ_i x_ij ≤ C_j` trên tập cặp NV **And** tham số `m_j` (ràng buộc mềm, mặc định tắt) bật được **And** trạng thái bộ giải (tối ưu / không tối ưu / hết giờ) được ghi; lời giải không tối ưu bị đánh dấu trong báo cáo **And** cùng kịch bản cho cùng lời giải.
- [x] **AC-8** — Cả bốn phương án được đo bằng cùng một hàm cho từng chỉ số: tỷ lệ lấp đầy, tỷ lệ SV có đề cử, tỷ lệ vào NV1 và top-3 (trên tổng số SV), độ lệch chuẩn của (số hồ sơ JD nhận / chỉ tiêu) giữa các JD, số cặp bất ổn định **And** DA luôn có 0 cặp bất ổn định, khớp với `checkStability()`.
- [x] **AC-9** — Ví dụ minh họa của PRD là một kịch bản cố định (4 SV, 3 JD, k = 1): DA cho **A – Bình; B – Chi, An; C – Dũng**; Baseline 1 nộp theo NV1 (`apply_to=nv1`, D70) cho A nhận 3 hồ sơ cho 1 suất, B nhận 1 hồ sơ cho 2 suất, C không có hồ sơ.
- [x] **AC-10** — Mỗi lần chạy ghi `simulation/results/<scenario_id>/` gồm tham số kịch bản, hash cấu hình, phiên bản bộ sinh dữ liệu, `seed`, commit git của engine, tham số từng phương án, số liệu (JSON/CSV) và biểu đồ **And** chạy lại cùng cấu hình cho cùng số liệu **And** mỗi biểu đồ ghi `scenario_id` và hash cấu hình trong chú thích.
- [x] **AC-11** — Notebook trong `simulation/` vẽ biểu đồ so sánh bốn phương án cho từng chỉ số ở AC-8 theo các mức lệch **And** có một kịch bản quy mô 500 SV × 50 JD, ghi thời gian chạy của engine để đối chiếu với ngân sách của US-5.1.

## Tasks

- [x] **TASK-6.4.1** — Hỏi người dùng về thư viện và cách đóng gói Python của `simulation/` trước khi cài; ghi mục D mới vào `docs/CONTEXT.md` nếu được duyệt (AC: 7, 10, 11). Chốt ở D70.
  - [x] Subtask 6.4.1.1 — Jupyter, numpy/pandas, matplotlib, OR-Tools không có trong ARCH › Tech stack hay *Thư viện chính* (OR-Tools chỉ được nhắc ở *Allocation Engine*).
- [x] **TASK-6.4.2** — Runner Node gọi engine của US-5.1 (AC: 3, 4, 11)
  - [x] Subtask 6.4.2.1 — Đề xuất `simulation/engine_runner/run_da.mjs`: đọc file kịch bản, dựng `AllocationInput`, gọi `deferredAcceptance`, `checkStability`, ghi đề cử và thứ tự xếp hạng tại mỗi JD ra JSON. Chạy trên bản build của `apps/api` theo script build của US-1.1; không thêm công cụ chạy TS mới khi chưa hỏi.
  - [x] Subtask 6.4.2.2 — Ghi thời gian chạy của `deferredAcceptance` vào JSON đầu ra.
- [x] **TASK-6.4.3** — Bộ sinh dữ liệu (AC: 1, 2, 9)
  - [x] Subtask 6.4.3.1 — `simulation/allocsim/generator.py`: tham số kịch bản, `seed`, mức lệch "hot", xuất JSON sắp khóa (`sort_keys`) để file tất định.
  - [x] Subtask 6.4.3.2 — `simulation/scenarios/prd_example.json`: ví dụ minh họa của PRD.
- [x] **TASK-6.4.4** — Ba phương án đối chứng (AC: 5, 6, 7)
  - [x] Subtask 6.4.4.1 — `simulation/allocsim/baselines/free_application.py` theo giả định ở Dev notes.
  - [x] Subtask 6.4.4.2 — `simulation/allocsim/baselines/greedy_pairs.py`.
  - [x] Subtask 6.4.4.3 — `simulation/allocsim/baselines/global_optimum.py`: OR-Tools; seed cố định và một luồng giải để kết quả tất định.
- [x] **TASK-6.4.5** — Hàm đo chỉ số dùng chung cho mọi phương án (AC: 8)
  - [x] Subtask 6.4.5.1 — `simulation/allocsim/metrics.py`: năm chỉ số ở AC-8; định nghĩa từng chỉ số ghi ở docstring và in vào báo cáo.
- [x] **TASK-6.4.6** — Notebook, thư mục kết quả, biểu đồ (AC: 10, 11)
  - [x] Subtask 6.4.6.1 — `simulation/notebooks/compare_allocation.ipynb`: quét mức lệch, gọi bộ sinh dữ liệu, runner, baseline, `metrics.py`; vẽ biểu đồ.
  - [x] Subtask 6.4.6.2 — Ghi `simulation/results/<scenario_id>/` kèm siêu dữ liệu ở AC-10.
- [x] **TASK-6.4.7** — Test (AC: 1, 2, 3, 4, 6, 8, 9)
  - [x] Subtask 6.4.7.1 — `simulation/tests/test_generator.py`, `test_baselines.py`, `test_metrics.py`, `test_prd_example.py`.

## Dev notes

### Architecture constraints

- [AD-7](../../ARCHITECTURE.md#architecture-decisions): DA phía sinh viên đề xuất là hàm TS thuần trong `apps/api/src/modules/allocation/domain/`. Mô phỏng gọi đúng hàm đó (invariant của EPIC-6). Phương án bị loại: viết lại DA bằng Python cho tiện notebook — hai bản có thể lệch, và số liệu thực nghiệm sẽ không phản ánh hệ thống thật.
- AGENTS › Nguyên tắc 9: điểm quy về số nguyên (×100) trước khi so sánh; hàm so sánh luôn chặt. Bộ sinh dữ liệu xuất S_final dạng số nguyên ngay từ đầu; thứ tự tại mỗi JD lấy từ `compareAt` của US-5.1 (AC-4), nên baseline và phép đếm cặp bất ổn định không cần quy tắc phá hòa riêng.
- ARCH › *Allocation Engine*: ILP đặt trong `simulation/`, Python + OR-Tools, chỉ để so sánh. Cả khi tắt và khi bật `m_j` đều giải bằng CP-SAT; với cỡ bài này CP-SAT chứng minh được lời giải tối ưu.
- Bốn điểm cần hỏi (cầu nối Python ↔ TS, giả định Baseline 1, mẫu số của tỷ lệ lấp đầy, thư viện) đã chốt ở D70, xem *Story refresh*. Q1 đã chốt (D47, `N_NV` = 3); Q3 chưa chốt, kịch bản tạm dùng `k` = 1,5 và để `k` là tham số.
- Không dùng LLM, không chạm DB hay RabbitMQ.
- Story này không thêm AD mới.

### Cross-story dependencies

- Builds on [US-5.1](US-5.1-allocation-engine-property-tests.md) — `deferredAcceptance`, hàm dựng `compareAt` (phá hòa S_test → S_cv → GPA → nộp bài sớm → mã SV), `checkStability()`, kiểu `AllocationInput`; test cố định ví dụ PRD.
- Builds on [US-1.1](US-1.1-scaffold-monorepo-docker-compose-ci.md) — script build của `apps/api`.
- Required by [US-6.3](US-6.3-labeled-dataset-and-ai-evals.md) — dùng lại cách gọi hàm TS từ Python qua runner Node.
- Required by [US-6.6](US-6.6-demo-data-e2e-load-test.md) — kịch bản 500 SV × 50 JD dùng để đo lại NFR-8.
- Sibling [US-2.2](US-2.2-llm-client-versioned-prompts.md) — cùng T4, làn B; không sửa chung file.

### What we explicitly did NOT do

- Không mô phỏng vòng bổ sung hay quyết định của HR. Muốn vậy phải mô hình hóa HR từ chối và SV từ chối lời mời, mà spec không có số liệu. Mở lại nếu hội đồng hỏi về hiệu quả nhiều vòng.
- Không dùng dữ liệu đợt thật. Mở lại khi có một đợt thật đã đóng (dùng snapshot `input_snapshot` của US-5.2).
- Không đưa mô phỏng vào CI. Test nhỏ ở `simulation/tests/` chạy được bằng pytest; notebook chạy tay.

### References

- [Source: PRD › Success Criteria (Chỉ số đánh giá hệ thống)](../../PRD.md#success-criteria)
- [Source: PRD › Functional Requirements (FR-36)](../../PRD.md#functional-requirements)
- [Source: PRD › Thuật toán phân bổ (Ví dụ minh họa, Phương án đối chứng cho phần thực nghiệm)](../../PRD.md)
- [Source: BRIEF › Success Criteria](../../BRIEF.md#success-criteria)
- [Source: ARCHITECTURE › Component architecture (Allocation Engine)](../../ARCHITECTURE.md#component-architecture)
- [Source: ARCHITECTURE › Testing strategy (Mô phỏng)](../../ARCHITECTURE.md#testing-strategy)
- [Source: ARCHITECTURE › Project structure (`simulation/`)](../../ARCHITECTURE.md#project-structure)
- [Source: CONTEXT D7, D20](../../CONTEXT.md)
- [Source: EPIC-6](../epics/EPIC-6.md)

## Verification commands

Chạy trong `simulation/` sau `pnpm --filter @srm/api build` (Windows: `.venv/Scripts/`). `pytest` chạy cả bốn file test, 11 ca.

| AC | Command |
|---|---|
| AC-1 | `test_generator.py` › `test_same_params_and_seed_give_identical_bytes` |
| AC-2 | `test_generator.py` › `test_p1_higher_skew_concentrates_nv1_on_hot_jds`; bảng *Nguyện vọng thực tế theo mức lệch* trong `results/skew-sweep-*/report.md` |
| AC-3 | `test_prd_example.py` › `test_gd7_da_via_engine_runner_passes_check_stability` (kiểm cả việc không có hàm DA nào trong mã Python của `simulation/`) |
| AC-4 | `test_baselines.py` › `test_baselines_use_ts_rank_order_for_ties` |
| AC-5 | `test_baselines.py` › `test_free_application_follows_documented_assumption` |
| AC-6 | `test_baselines.py` › `test_greedy_pairs_ignores_preference_order` |
| AC-7 | `test_baselines.py` › `test_global_optimum_maximizes_total_score_and_is_deterministic` (so với vét cạn, bật `m_j`) |
| AC-8 | `test_metrics.py` › `test_gd7_da_has_zero_blocking_pairs`; `test_metrics_same_definition_for_all_methods` |
| AC-9 | `test_prd_example.py` › `test_gd7_prd_example_a_binh_b_chi_an_c_dung`; `test_free_application_prd_example_overloads_a` |
| AC-10 | `python -m allocsim.experiment all --results-dir <thư mục khác>` rồi `diff -r -x run.json results <thư mục khác>`: không khác byte nào, kể cả PNG |
| AC-11 | `python -m allocsim.notebook`: 7 ô chạy không lỗi; `results/skew-sweep-*/charts/` có biểu đồ cho mọi chỉ số; thời gian engine ở `run.json` |

## Changelog entry

### Added
- Mô phỏng phân bổ trong `simulation/` (FR-36): bộ sinh dữ liệu giả lập có nguyện vọng lệch về công ty "hot", so sánh Deferred Acceptance với tự do ứng tuyển, tham lam theo cặp và tối ưu toàn cục (OR-Tools).
- Runner Node gọi đúng engine phân bổ của `allocation/domain/`; mỗi kết quả ghi tham số kịch bản, `seed`, hash cấu hình và commit của engine.
- Notebook vẽ biểu đồ năm chỉ số: tỷ lệ lấp đầy, tỷ lệ SV có đề cử, tỷ lệ vào NV1/top-3, độ lệch hồ sơ/chỉ tiêu, số cặp bất ổn định.

**Commit**:

## Implementation notes

- **Luồng chạy** (`allocsim/experiment.py`): sinh kịch bản → runner `allocate` (DA, `checkStability`, thứ tự xếp hạng tại mỗi JD; DA đo 3 lần) → ba baseline trên thứ tự đó → runner `check` (`checkStability` cho kết quả của cả bốn phương án) → `measure`. Runner tự tính lại C_j bằng `computeCapacity` và dừng nếu lệch với file kịch bản.
- **Bộ sinh dữ liệu**: `skew` ∈ [0, 1). Một lượt rút rơi vào nhóm JD hot với xác suất h + skew · (1 − h), h là tỷ lệ JD hot. Điểm của cặp = năng lực SV (ρ = 0,7) + nhiễu, kẹp vào [θ, 100]. S_final = α·S_cv + β·S_test, làm tròn half-up. Mọi trường là số nguyên ×100.
- **Tối ưu toàn cục**: chỉ dùng CP-SAT, cả khi `m_j` tắt; bài toán gán 1 500 biến giải tối ưu trong khoảng 0,2 giây. Giới hạn là `max_deterministic_time`, không theo giờ máy, nên kết quả không phụ thuộc tốc độ máy. Thời gian giải thật ghi ở `run.json`.
- **Chỉ số thêm** ngoài AC-8: `total_s_final`, tổng S_final của các cặp được xếp (mục tiêu của ILP). Nó cho thấy ILP đổi tính ổn định và NV1 lấy tổng điểm.
- **Kết quả tham chiếu** (commit cùng story): `results/prd-example-5d7e5b18/`, `results/skew-sweep-2d01e054/` (500 SV × 50 JD, skew 0–0,8, 5 seed mỗi mức). DA luôn có 0 cặp bất ổn định và tỷ lệ vào NV1 cao nhất (65% → 22%; các phương án khác ≤ 32%). So với tự do ứng tuyển, DA có độ lệch hồ sơ/chỉ tiêu 0,13–0,47 (tự do ứng tuyển: 3,7–16,8) và tỷ lệ SV có đề cử cao hơn ở mọi mức lệch (90% so với 55% khi skew = 0). ILP lấp đầy nhiều hơn DA 4–11 điểm %, nhưng có 55–300 cặp bất ổn định. Báo cáo cần nêu rõ đánh đổi này, không chỉ ghi "DA tốt hơn mọi phương án".
- **Thời gian engine** (500 SV × 50 JD): `deferredAcceptance` tốt nhất 0,5–3,9 ms mỗi kịch bản, trong ngân sách < 1 giây của US-5.1 (NFR-8).
- Kịch bản sinh ra không lưu thành file. Mỗi dòng của `metrics.csv` ghi `scenario_sha256`, và sinh lại từ `config.json` + seed cho đúng các byte đó.

Lessons: none new — các bẫy gặp trong story (JSON notebook, dòng dài của ruff) là lỗi thường, đã sửa ngay; tính tất định của file kết quả theo §47.

## Files modified

- `simulation/` (mới): `pyproject.toml`; `allocsim/` (bộ sinh dữ liệu, cầu nối engine, ba baseline, chỉ số, thực nghiệm, biểu đồ, chạy notebook); `engine_runner/run_da.mjs`; `scenarios/prd_example.json`; `notebooks/compare_allocation.ipynb`; `tests/`; `results/` (hai kết quả tham chiếu).
- Tài liệu, cấu hình: story này, CONTEXT D70, ARCH › Tech stack, SETUP, AGENTS (*Lệnh*, *Mẫu có sẵn*), PRD, EPIC-6, W47, CHANGELOG, VERSION, `package.json`; `.gitattributes`.

## Cross-references

- [PRD FR-36](../../PRD.md#functional-requirements)
- [Epic EPIC-6](../epics/EPIC-6.md)
- [CHANGELOG](../../CHANGELOG.md)
- [CONTEXT D7, D20, D70](../../CONTEXT.md)
- [US-5.1 — Allocation Engine và property-based test](US-5.1-allocation-engine-property-tests.md)
