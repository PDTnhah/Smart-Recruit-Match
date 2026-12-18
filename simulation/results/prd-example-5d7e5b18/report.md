# prd-example-5d7e5b18

Ví dụ minh họa của PRD › Thuật toán phân bổ: 4 SV, 3 JD, k = 1 (AC-9).

- Hash cấu hình: `5d7e5b1869f7` (tham số đầy đủ ở `config.json`)
- Kịch bản cố định: `scenarios/prd_example.json`
- Tối ưu toàn cục: `{"min_per_jd": 0, "shortfall_penalty_x100": 10000, "max_deterministic_time": 60.0, "random_seed": 0}`
- Commit của engine, thời gian chạy: `run.json`

## Giả định mô hình hóa

- Tự do ứng tuyển: SV nộp hồ sơ cho chỉ NV1; mỗi JD chọn một lần C_j hồ sơ xếp hạng cao nhất trong số hồ sơ nhận được (thứ tự compareAt của engine), không biết JD khác chọn ai; SV được nhiều JD chọn giữ JD có NV cao nhất; suất bị bỏ không được lấp lại.
- Deferred Acceptance, tối ưu toàn cục (engine), thứ tự xếp hạng tại mỗi JD và số cặp bất ổn định lấy từ engine của `apps/api/src/modules/allocation/domain/` qua `engine_runner/run_da.mjs`.
- Tối ưu toàn cục (engine) là thuật toán GĐ7 của đợt chọn `GLOBAL_OPTIMIZATION` (US-5.9): kết quả qua `checkOptimality`, tổng S_final bằng tối ưu của ILP ở mọi kịch bản (lệch thì thực nghiệm dừng). Hai phương án có thể khác cặp khi nhiều lời giải cùng tổng.

## Kết quả

| skew | phương án | fill_rate_capacity | fill_rate_quota | placed_rate | nv1_rate | top3_rate | received_ratio_std | blocking_pairs | total_s_final |
|---|---|---|---|---|---|---|---|---|---|
| 0.0 | Deferred Acceptance | 100.0% | 100.0% | 100.0% | 25.0% | 100.0% | 0.000 | 0 | 339 |
| 0.0 | Tự do ứng tuyển | 50.0% | 50.0% | 50.0% | 50.0% | 50.0% | 1.312 | 3 | 157 |
| 0.0 | Tham lam theo cặp | 100.0% | 100.0% | 100.0% | 25.0% | 100.0% | 0.000 | 0 | 339 |
| 0.0 | Tối ưu toàn cục (ILP) | 100.0% | 100.0% | 100.0% | 25.0% | 100.0% | 0.000 | 0 | 339 |
| 0.0 | Tối ưu toàn cục (engine) | 100.0% | 100.0% | 100.0% | 25.0% | 100.0% | 0.000 | 0 | 339 |

Trạng thái bộ giải của tối ưu toàn cục: mọi kịch bản `OPTIMAL`.

## Định nghĩa chỉ số

- `fill_rate_capacity`: Tỷ lệ lấp đầy theo sức chứa: Σ_j min(đề cử_j, C_j) / Σ_j C_j.
- `fill_rate_quota`: Tỷ lệ lấp đầy theo chỉ tiêu: Σ_j min(đề cử_j, chỉ tiêu_j) / Σ_j chỉ tiêu_j.
- `placed_rate`: Tỷ lệ SV có đề cử: số SV được xếp vào một JD / tổng số SV.
- `nv1_rate`: Tỷ lệ vào NV1: số SV được xếp vào NV1 của mình / tổng số SV.
- `top3_rate`: Tỷ lệ vào top-3: số SV được xếp vào NV1, NV2 hoặc NV3 / tổng số SV.
- `received_ratio_std`: Độ lệch chuẩn (tổng thể) của hồ sơ JD nhận / chỉ tiêu_j giữa các JD. Hồ sơ JD nhận: mọi hồ sơ nộp tới JD ở tự do ứng tuyển, số đề cử ở các phương án còn lại.
- `blocking_pairs`: Số cặp bất ổn định (SV a, JD x): a xếp x trên kết quả của mình (hoặc chưa có đề cử) và x còn suất hoặc đang giữ người xếp dưới a; đếm bằng checkStability() của engine.
- `total_s_final`: Tổng S_final của các cặp được xếp (điểm), mục tiêu của phương án tối ưu.

## Biểu đồ

- [fill_rate_capacity.png](charts/fill_rate_capacity.png)
- [fill_rate_quota.png](charts/fill_rate_quota.png)
- [placed_rate.png](charts/placed_rate.png)
- [nv1_rate.png](charts/nv1_rate.png)
- [top3_rate.png](charts/top3_rate.png)
- [received_ratio_std.png](charts/received_ratio_std.png)
- [blocking_pairs.png](charts/blocking_pairs.png)
- [total_s_final.png](charts/total_s_final.png)
- [overview.png](charts/overview.png)
