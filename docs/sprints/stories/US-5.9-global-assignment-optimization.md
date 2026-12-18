---
id: US-5.9
title: "Phân bổ bằng tối ưu phân công toàn cục (Global Assignment Optimization), chọn theo đợt"
epic: EPIC-5
status: done
priority: P1
points: 8
sprint: sprint-2026-W51
version_shipped: 0.46.0
prd_ref: [FR-26, FR-27, NFR-4, NFR-8]
arch_ref: [AD-7]
depends_on: [US-5.1, US-5.2, US-5.5, US-6.4]
assignee: PDTnhah
commit: null
created: 2026-12-15
updated: 2026-12-15
---

## Goal

Trung tâm chọn thuật toán phân bổ cho từng đợt. Với **tối ưu phân công toàn cục (GAO)**, mỗi vòng ở GĐ7 cho danh sách đề cử có tổng S_final lớn nhất trên cả hệ thống, không xét thứ tự nguyện vọng. Deferred Acceptance (DA) vẫn còn để replay các vòng cũ và làm phương án đối chứng.

## Background

US-5.1 cài DA phía SV đề xuất (AD-7, D7). Mô phỏng của US-6.4 có sẵn baseline ILP ([global_optimum.py](../../../simulation/allocsim/baselines/global_optimum.py), OR-Tools CP-SAT). Kịch bản skew-sweep (500 SV × 50 JD, skew 0) cho kết quả:

| Chỉ số | DA | ILP |
|---|---|---|
| Tỷ lệ SV có đề cử | 90,2% | 93,9% |
| Lấp đầy sức chứa | 96,2% | 100% |
| Vào NV1 | 65% | 30% |
| Cặp bất ổn định | 0 | ~300 |

Ngày 2026-12-15 người dùng chọn GAO làm thuật toán phân bổ, theo tài liệu tham khảo [Global_Assignment_Optimization_CV_JD.md](../../Global_Assignment_Optimization_CV_JD.md): Hungary với JD tách thành ghế, tương đương min-cost flow ([CONTEXT D77](../../CONTEXT.md)).

**Lessons applied**:
- §48: nới bất biến "kết quả luôn ổn định". Chỗ dựa vào nó liệt kê ở *Dev notes*, rà hết ở phiên 2.
- §6: migration dữ liệu cho đợt cũ, một story sinh migration mỗi đợt.
- §22: integration test lọc theo đợt của test.
- §15, §21: chạy test.
- §47: CRLF.
- §2: `docs:sync` định dạng lại PRD.

**Design applied**: DESIGN.md §1 (primitive shadcn, token ngữ nghĩa), §8 (ô chọn `Select` trong `Field` như chính sách từ chối lời mời, gộp thành `ChoiceInput`), §9 (chuỗi tiếng Việt, không xưng "bạn"), §10 (`formatNumber`, `formatScore`); cảnh báo giảm tổng là `Alert` như cảnh báo cặp bất ổn định.

## Acceptance criteria

- [x] **AC-1** — `campaigns.config.allocation_algorithm` ∈ {`DEFERRED_ACCEPTANCE`, `GLOBAL_OPTIMIZATION`}.
  - Đợt mới mặc định `GLOBAL_OPTIMIZATION`.
  - Khóa từ pha `PREFERENCE_SELECTION` (`CAMPAIGN_CONFIG_USED_FROM`).
  - Migration gán `DEFERRED_ACCEPTANCE` cho mọi đợt đã có, để không đợt nào tự đổi thuật toán.
- [x] **AC-2** — Hàm thuần `globalAssignment(input)` ở `allocation/domain/`, cùng kiểu vào/ra với `deferredAcceptance`:
  - lời giải tối đa `Σ w_ij` với `w_ij = (sFinal, sTest)` (×100) so sánh theo thứ tự từ điển, chỉ trên cặp có trong `preferences`;
  - mỗi SV ≤ 1 JD, mỗi JD ≤ C_j;
  - không xét thứ tự NV;
  - tất định: kết quả chỉ phụ thuộc nội dung đầu vào;
  - mỗi danh sách `held` sắp theo `compareAt`.
- [x] **AC-3** — BR-16: SV bị hạ ưu tiên chỉ được xếp vào sức chứa còn lại sau khi đã tối ưu cho SV không bị hạ (hai pha).
- [x] **AC-4** — `checkOptimality(input, result, duals)` kiểm độc lập với solver: khả thi + điều kiện đối ngẫu (`u, p ≥ 0`; `u_i + p_j ≥ w_ij`; dấu bằng ở cặp được xếp; `u_i = 0` nếu SV chưa được xếp; `p_j = 0` nếu JD còn suất). Vòng GAO sai thì `AllocationNotOptimalError` và không lưu gì. Vòng DA vẫn `checkStability` như cũ.
- [x] **AC-5** — Chạy vòng (`run`, kể cả vòng bổ sung r ≥ 2) dùng thuật toán của đợt. Thuật toán nằm trong `configSnapshot`. `replayRound` dùng thuật toán của snapshot; snapshot cũ thiếu khóa thì dùng DA (BR-17). `engineResult` lưu thêm Σ S_final và giá đối ngẫu.
- [x] **AC-6** — Giải thích (NFR-4), vòng GAO:
  - JD trong NV mà SV không được xếp có lý do `GLOBAL_OPTIMUM`;
  - Trung tâm thấy mức giảm tổng S_final nếu buộc xếp SV vào JD đó (giải lại với cặp bị ép);
  - SV chỉ thấy lý do và điểm của mình (Nguyên tắc 7);
  - các lý do khác giữ nguyên.
- [x] **AC-7** — Điều chỉnh tay một vòng GAO: cảnh báo "tổng S_final giảm X so với tối ưu" thay cảnh báo cặp bất ổn định; vượt C_j vẫn bị chặn khi điều chỉnh (BR-09) như cũ. Báo cáo đóng đợt ghi thuật toán, Σ S_final; số cặp bất ổn định là chỉ số, không còn được hứa bằng 0.
- [x] **AC-8** — Web:
  - form tham số đợt có ô chọn thuật toán kèm mô tả đánh đổi;
  - màn dự thảo hiện thuật toán, Σ S_final, cảnh báo và lý do mới;
  - màn chọn NV của đợt GAO báo "Thứ tự nguyện vọng không ảnh hưởng kết quả phân bổ";
  - chuỗi tiếng Việt; story ghi `Design applied:`.
- [x] **AC-9** — Mô phỏng:
  - engine runner chạy được GAO;
  - thực nghiệm có phương án "GAO (engine)";
  - Σ S_final của engine phải bằng `objective_x100` của CP-SAT ở mọi kịch bản, lệch thì báo lỗi;
  - chạy lại `skew-sweep` và `prd-example`.
- [x] **AC-10** — Hiệu năng: GAO + `checkOptimality` với 5.000 SV × 3 NV × 200 JD dưới NFR-8. Ngưỡng của perf test chốt sau khi đo, mục tiêu ≤ 1 giây như DA.

## Tasks

Phiên 2 chia ba nhóm: (a) TASK 1–3, (b) TASK 4–8, (c) TASK 9–11.

- [x] **TASK-5.9.1** — `domain/global-assignment.ts`: min-cost flow (source → SV cap 1; SV → JD cap 1, cost −w_ij; JD → sink cap C_j), successive shortest path với Dijkstra + potential. Dừng khi đường ngắn nhất không còn lợi. Hai pha cho BR-16. Trả `duals`. Export ở `index.ts` (AC: 2, 3)
- [x] **TASK-5.9.2** — `domain/check-optimality.ts` + lỗi `AllocationNotOptimalError` (`common/errors/domain-error.ts`) (AC: 4)
- [x] **TASK-5.9.3** — Test domain:
  - `global-assignment.spec.ts`: ví dụ 248 của tài liệu tham khảo (Lan → Data, Tuấn chưa được xếp), ví dụ PRD, BR-16, C_j = 0, rỗng;
  - `check-optimality.spec.ts`: mỗi điều kiện sai một ca;
  - property trong `allocation.property.spec.ts`: khả thi, tất định khi xáo Map, bằng vét cạn với ≤ 6 SV, chứng chỉ từ chối kết quả bị đổi;
  - biến thể GAO trong `multi-round.property.spec.ts`;
  - perf.

  (AC: 2, 3, 4, 10)
- [x] **TASK-5.9.4** — `packages/shared`: `ALLOCATION_ALGORITHMS`, field config + `CAMPAIGN_CONFIG_USED_FROM`; lý do `GLOBAL_OPTIMUM`; `algorithm`, `totals` trong schema dự thảo, `loss` trong giải thích (AC: 1, 6, 7)
- [x] **TASK-5.9.5** — Migration dữ liệu (`db:generate` rồi sửa SQL tay): đợt đã có gán `DEFERRED_ACCEPTANCE`. Unit test schema config (`campaign.spec.ts`) (AC: 1)
- [x] **TASK-5.9.6** — `application/engine.ts`: bảng engine theo thuật toán; `allocation-round.service.ts` (`run`, `replayRound`): chọn engine, `checkStability` hoặc `checkOptimality`; `snapshot.ts`: `algorithmOf(configSnapshot)`, `StoredEngineResult` thêm `objective`, `duals` (AC: 4, 5)
- [x] **TASK-5.9.7** — `explain.ts` (lý do `GLOBAL_OPTIMUM`, mức giảm tổng), `round-view.ts` (cảnh báo giảm tổng), `allocation-view.service.ts` (`publishedRoundFacts`), `reporting/domain/close-report.ts` (thuật toán, Σ S_final, câu chữ chỉ số ổn định) (AC: 6, 7)
- [x] **TASK-5.9.8** — Integration test, thêm vào file allocation sẵn có:
  - đợt GAO chạy, công bố, `replayRound` ra đúng kết quả;
  - snapshot cũ không khóa thuật toán replay bằng DA;
  - engine lỗi bị `checkOptimality` từ chối, không lưu gì;
  - SV không thấy giá của người khác.

  (AC: 4, 5, 6)
- [x] **TASK-5.9.9** — Web: ô chọn thuật toán (`parameter-fields.tsx`); màn dự thảo (`allocation-page.tsx`): thuật toán, Σ S_final, cảnh báo, lý do; màn chọn NV và màn kết quả của SV; `pnpm api:sync`. Đọc `DESIGN.md` trước (AC: 8)
- [x] **TASK-5.9.10** — Mô phỏng: `run_da.mjs` nhận `algorithm`; `experiment.py` thêm "GAO (engine)" và đối chiếu với CP-SAT; ca trong `simulation/tests/`; chạy lại `skew-sweep`, `prd-example` (AC: 9)
- [x] **TASK-5.9.11** — Tài liệu (phiên 3):
  - ARCH: *Allocation Engine*, module `allocation`, AD-7, bỏ câu "ILP chỉ dùng để so sánh";
  - AGENTS: Nguyên tắc 9 + một dòng *Mẫu có sẵn*;
  - EPIC-5;
  - VERSION + CHANGELOG.
- [ ] **TASK-5.9.12** — Kiểm tay (người dùng, trên compose): tạo đợt GAO, chạy vòng 1, xem dự thảo và giải thích, điều chỉnh tay, công bố, xem màn kết quả của SV.

## Dev notes

- **Người dùng chốt (2026-12-15):**
  1. GAO thay DA ở GĐ7, không phải gợi ý ở GĐ4.
  2. Hàm mục tiêu thuần Σ S_final, không xét thứ tự NV: NV chỉ quyết định SV làm test JD nào.
  3. Chọn thuật toán theo đợt; DA giữ cho replay và đối chứng.
  4. Không thêm ràng buộc mềm "tối thiểu m_j hồ sơ mỗi JD".
- **Không thêm thư viện:** min-cost flow viết bằng TS thuần trong `domain/` (Nguyên tắc 9). OR-Tools chỉ ở `simulation/` để đối chiếu.
- **Trọng số:** cặp `(sFinal, sTest)` so sánh theo thứ tự từ điển (kiểu `Price`), không gộp thành một số. Lý do: gộp thành `sFinal × 10 001 + sTest` (cách ghi ở phiên Plan) sai, vì chênh lệch *tổng* S_test giữa hai cách xếp có thể vượt 10 001, khi đó S_test lấn S_final. Hòa còn lại (GPA, giờ nộp, mã SV) phá bằng thứ tự cố định của nút.
- **Chỗ dựa vào bất biến "kết quả ổn định" (LESSONS §48):** đã rà ở phiên 2b, 2c: `run`, `replayRound`, `publishedRoundFacts`, `stabilityWarnings`, `explain.ts`, `countBlockingPairs`, `close-report.ts`, lỗi `AllocationUnstableError`, màn dự thảo, chuỗi lỗi web, schema `allocation.ts`, runner và chỉ số của mô phỏng. Màn chọn NV (lời bảo đảm của DA ở GĐ4) cũng dựa vào nó.
- **Ngoài phạm vi:** gợi ý GAO trên ma trận S_cv ở GĐ4; ràng buộc tối thiểu m_j; ổn định có trọng số (hướng lai ở mục 6 của tài liệu tham khảo).

## Implementation notes

**Phiên 2a (2026-12-15), TASK 1–3:**

- `domain/global-assignment.ts`: bài toán Hungary có JD nhiều ghế trên đồ thị thưa. Mỗi JD là một cột C_j ghế; mỗi SV có thêm một cột "không đề cử" (trọng số 0). Thêm SV lần lượt (cạnh tốt nhất trước, nhanh hơn khoảng 2,5 lần), Dijkstra trên reduced cost rồi lật đường. Potential chính là giá đối ngẫu; cột trống không bao giờ đổi potential, nên JD còn suất có giá 0. Khi hòa khoảng cách, heap lấy cột trống trước.
- GAO cần điểm, không chỉ thứ hạng: `GlobalAssignmentInput = AllocationInput + rankKeyAt`. Phần kiểm đầu vào tách sang `validate-input.ts`, dùng chung cho hai engine. `checkOptimality` kiểm riêng từng pha; JD không còn ghế trong pha thì bỏ qua cặp.
- **Perf** (5.000 × 3 × 200, GAO + `checkOptimality`): khoảng 260 ms dưới Jest, khoảng 110 ms với Node trực tiếp. Ngưỡng giữ 1 giây (AC-10).
- **Bẫy đã gặp (ứng viên LESSONS, quyết ở phiên 3):** dưới Jest, mỗi lần đọc biến global (`Number.POSITIVE_INFINITY`) trong vòng lặp nóng đi qua vm context nên rất chậm: 1,3 giây so với 110 ms với Node trực tiếp. Sửa bằng hằng cấp module `INFINITY`.

**Phiên 2b (2026-12-15), TASK 4–8:**

- **Config:** `allocation_algorithm` mặc định `GLOBAL_OPTIMIZATION`, khóa từ `PREFERENCE_SELECTION`. Migration `0056` (custom) gán `DEFERRED_ACCEPTANCE` cho đợt đã có. `seedAllocationCampaign` mặc định DA (tùy chọn `algorithm`), nên các ca integration cũ giữ nguyên nghĩa.
- **Engine:** engine không trả giá thì `verifyEngineResult` coi như mọi cặp thiếu giá. `engineResult` lưu `objective` và `duals` (sắp theo id).
- **Dự thảo:** vòng GAO không có cảnh báo cặp bất ổn định; `totals { optimal, current }` là cảnh báo giảm tổng (web hiện chênh lệch). Vượt C_j đã bị chặn lúc điều chỉnh (422), nên không cần loại cảnh báo mới.
- **Giải thích:**
  - Mức giảm không lấy từ `u + p − w`. Giá đối ngẫu chỉ cho cận dưới và có thể bằng 0: ở ví dụ PRD, An tại A cho 0, trong khi giảm thật là 26.
  - `forcedPairLoss` giải lại không có SV đó, JD bớt một suất. Chỉ endpoint giải thích của Trung tâm gọi (`withLoss`, ≤ N_NV lần giải); màn dự thảo và màn của SV không tính.
  - SV bị hạ theo SV (có một cặp `demoted`), giống cách solver chia pha.
- **Báo cáo đóng đợt:** chỉ số `TOTAL_S_FINAL_R{n}` có nhãn kèm thuật toán. Câu định nghĩa cặp bất ổn định không còn hứa bằng 0.
- **Test:** unit `explain.spec` (ca GAO), `close-report.spec`, `campaign.spec`; integration `allocation-round`: đợt GAO (248, điều chỉnh, replay, snapshot cũ replay bằng DA, SV không thấy `loss`) và engine GAO lỗi bị từ chối.

**Phiên 2c (2026-12-15), TASK 9–11:**

- **Web:** ô chọn thuật toán; dự thảo hiện thuật toán, thẻ "Tổng S_final", cảnh báo giảm tổng (so ×100, không so số thực); giải thích có câu về `loss`. Màn chọn NV: đợt GAO thay lời bảo đảm của DA (sai với GAO) bằng câu "thứ tự không ảnh hưởng". Để vậy, `ShortlistCampaign` có thêm `allocationAlgorithm` và `MyAllocationResult` có thêm `algorithm`. Màn kết quả SV đổi tiêu đề thành "Vì sao không vào nguyện vọng khác".
- **Mô phỏng:** runner trả `global_assignment` trong mỗi `allocate` (không thêm tham số `algorithm`: thực nghiệm cần cả hai). Phương án `global_assignment` (màu slot 5, kiểm bằng `validate_palette`); `cross_check` dừng thực nghiệm khi tổng S_final khác CP-SAT. Kết quả: bằng nhau ở 25/25 kịch bản `skew-sweep`; các chỉ số khác lệch nhẹ ở skew 0,8 vì có nhiều lời giải cùng tổng.
- **Tài liệu:** ARCH (module, *Allocation Engine*, AD-7, mô phỏng), AGENTS (Nguyên tắc 9, *Mẫu có sẵn*), VERSION 0.46.0 + CHANGELOG.

**Phiên 3 (2026-12-15):** review (`/code-review`, mức high) ra hai lỗi, đã sửa, mỗi lỗi có test:
- vòng GAO đã điều chỉnh tay: JD có suất do điều chỉnh làm trống vẫn báo `GLOBAL_OPTIMUM`; giờ báo `MANUAL_ADJUSTMENT`;
- `forcedPairLoss` âm khi ép SV thường nhường ghế cho SV bị hạ ưu tiên; giờ đo trên pha 1 (BR-16).

Ngoại lệ phá hòa của vòng GAO ghi vào D77. Kiểm: `pnpm typecheck`, `pnpm lint`, `pnpm depcruise` sạch; `pnpm test` có 1.271 ca (1 ca đỏ là kỳ vọng cũ của chính lỗi thứ nhất, đã sửa; chạy lại file `allocation-round` xanh) và shared 419 ca; mô phỏng ruff, pytest 12 ca xanh. Còn TASK-5.9.12 (người dùng kiểm tay).

Lessons: none new — bẫy Jest vm (đọc biến global trong vòng lặp nóng) chỉ gặp ở perf test của allocation, đã ghi ở đây; bẫy `docs:sync` gặp lại đúng LESSONS §2 và đã hoàn tác theo hướng dẫn ở đó.
