# skew-sweep-2d01e054

500 SV × 50 JD, 10% JD hot, N_NV = 3, k = 1,5; quét mức lệch NV về JD hot, 5 seed mỗi mức (AC-11).

- Hash cấu hình: `2d01e054c47f` (tham số đầy đủ ở `config.json`)
- Bộ sinh dữ liệu: `allocsim-generator/1`; seed: [1, 2, 3, 4, 5]
- Tham số kịch bản: `{"students": 500, "jds": 50, "quota_min": 2, "quota_max": 10, "n_nv": 3, "k": 1.5, "hot_fraction": 0.1, "skew": 0.0, "alpha": 0.4, "beta": 0.6, "theta_cv": 50.0, "theta_test": 40.0, "cv_mean": 70.0, "cv_sd": 12.0, "test_mean": 65.0, "test_sd": 15.0, "ability_weight": 0.7, "gpa_missing_rate": 0.05}`
- Tối ưu toàn cục: `{"min_per_jd": 0, "shortfall_penalty_x100": 10000, "max_deterministic_time": 60.0, "random_seed": 0}`
- Commit của engine, thời gian chạy: `run.json`

## Giả định mô hình hóa

- Tự do ứng tuyển: SV nộp hồ sơ cho mọi NV; mỗi JD chọn một lần C_j hồ sơ xếp hạng cao nhất trong số hồ sơ nhận được (thứ tự compareAt của engine), không biết JD khác chọn ai; SV được nhiều JD chọn giữ JD có NV cao nhất; suất bị bỏ không được lấp lại.
- Deferred Acceptance, tối ưu toàn cục (engine), thứ tự xếp hạng tại mỗi JD và số cặp bất ổn định lấy từ engine của `apps/api/src/modules/allocation/domain/` qua `engine_runner/run_da.mjs`.
- Tối ưu toàn cục (engine) là thuật toán GĐ7 của đợt chọn `GLOBAL_OPTIMIZATION` (US-5.9): kết quả qua `checkOptimality`, tổng S_final bằng tối ưu của ILP ở mọi kịch bản (lệch thì thực nghiệm dừng). Hai phương án có thể khác cặp khi nhiều lời giải cùng tổng.

## Nguyện vọng thực tế theo mức lệch

| skew | seed | NV1 vào JD hot | NV1 nhiều nhất / ít nhất một JD | Σ chỉ tiêu | Σ C_j |
|---|---|---|---|---|---|
| 0.0 | 1 | 10.4% | 15 / 5 | 290 | 445 |
| 0.0 | 2 | 9.0% | 16 / 0 | 323 | 492 |
| 0.0 | 3 | 11.2% | 18 / 4 | 315 | 484 |
| 0.0 | 4 | 8.2% | 18 / 5 | 294 | 454 |
| 0.0 | 5 | 10.4% | 17 / 3 | 308 | 472 |
| 0.2 | 1 | 28.2% | 33 / 3 | 290 | 445 |
| 0.2 | 2 | 28.6% | 33 / 1 | 323 | 492 |
| 0.2 | 3 | 28.6% | 32 / 3 | 315 | 484 |
| 0.2 | 4 | 28.4% | 38 / 3 | 294 | 454 |
| 0.2 | 5 | 29.6% | 37 / 2 | 308 | 472 |
| 0.4 | 1 | 47.4% | 49 / 1 | 290 | 445 |
| 0.4 | 2 | 47.8% | 53 / 0 | 323 | 492 |
| 0.4 | 3 | 47.8% | 55 / 0 | 315 | 484 |
| 0.4 | 4 | 43.6% | 55 / 2 | 294 | 454 |
| 0.4 | 5 | 45.4% | 58 / 1 | 308 | 472 |
| 0.6 | 1 | 63.8% | 67 / 1 | 290 | 445 |
| 0.6 | 2 | 62.2% | 72 / 0 | 323 | 492 |
| 0.6 | 3 | 65.0% | 68 / 0 | 315 | 484 |
| 0.6 | 4 | 65.6% | 88 / 1 | 294 | 454 |
| 0.6 | 5 | 66.8% | 74 / 1 | 308 | 472 |
| 0.8 | 1 | 81.0% | 90 / 0 | 290 | 445 |
| 0.8 | 2 | 81.0% | 89 / 0 | 323 | 492 |
| 0.8 | 3 | 81.4% | 95 / 0 | 315 | 484 |
| 0.8 | 4 | 82.6% | 101 / 0 | 294 | 454 |
| 0.8 | 5 | 83.8% | 95 / 0 | 308 | 472 |

## Kết quả

| skew | phương án | fill_rate_capacity | fill_rate_quota | placed_rate | nv1_rate | top3_rate | received_ratio_std | blocking_pairs | total_s_final |
|---|---|---|---|---|---|---|---|---|---|
| 0.0 | Deferred Acceptance | 96.2% | 99.6% | 90.2% | 65.0% | 90.2% | 0.135 | 0 | 31609.4 |
| 0.0 | Tự do ứng tuyển | 58.3% | 84.1% | 54.7% | 31.6% | 54.7% | 3.740 | 821.6 | 21205.6 |
| 0.0 | Tham lam theo cặp | 95.0% | 99.6% | 89.2% | 28.5% | 89.2% | 0.149 | 232.6 | 32735.5 |
| 0.0 | Tối ưu toàn cục (ILP) | 100.0% | 100.0% | 93.9% | 30.2% | 93.9% | 0.056 | 300.8 | 34358 |
| 0.0 | Tối ưu toàn cục (engine) | 100.0% | 100.0% | 93.9% | 30.2% | 93.9% | 0.056 | 300.8 | 34358 |
| 0.2 | Deferred Acceptance | 93.8% | 99.2% | 88.0% | 56.1% | 88.0% | 0.175 | 0 | 30969.3 |
| 0.2 | Tự do ứng tuyển | 62.9% | 87.2% | 59.0% | 30.2% | 59.0% | 5.788 | 761.2 | 22498.2 |
| 0.2 | Tham lam theo cặp | 92.0% | 98.7% | 86.3% | 28.5% | 86.3% | 0.205 | 177.4 | 31564 |
| 0.2 | Tối ưu toàn cục (ILP) | 100.0% | 100.0% | 93.8% | 30.7% | 93.8% | 0.057 | 272.8 | 33977.8 |
| 0.2 | Tối ưu toàn cục (engine) | 100.0% | 100.0% | 93.8% | 30.7% | 93.8% | 0.057 | 272.8 | 33977.8 |
| 0.4 | Deferred Acceptance | 87.0% | 95.8% | 81.6% | 45.6% | 81.6% | 0.280 | 0 | 28821.1 |
| 0.4 | Tự do ứng tuyển | 66.9% | 90.2% | 62.8% | 29.5% | 62.8% | 9.376 | 769 | 23140.5 |
| 0.4 | Tham lam theo cặp | 85.6% | 95.7% | 80.3% | 25.7% | 80.3% | 0.283 | 128.2 | 29176.5 |
| 0.4 | Tối ưu toàn cục (ILP) | 97.7% | 99.8% | 91.7% | 29.1% | 91.7% | 0.110 | 238.4 | 32410.4 |
| 0.4 | Tối ưu toàn cục (engine) | 97.7% | 99.8% | 91.7% | 29.1% | 91.7% | 0.110 | 238.4 | 32410.4 |
| 0.6 | Deferred Acceptance | 79.1% | 92.5% | 74.2% | 34.3% | 74.2% | 0.341 | 0 | 26059.3 |
| 0.6 | Tự do ứng tuyển | 66.1% | 90.0% | 62.0% | 26.4% | 62.0% | 12.893 | 802.4 | 22256.8 |
| 0.6 | Tham lam theo cặp | 77.7% | 91.4% | 72.8% | 22.2% | 72.8% | 0.349 | 84.4 | 26137.6 |
| 0.6 | Tối ưu toàn cục (ILP) | 87.0% | 96.3% | 81.6% | 24.9% | 81.6% | 0.268 | 141.4 | 28729.8 |
| 0.6 | Tối ưu toàn cục (engine) | 87.0% | 96.3% | 81.6% | 24.9% | 81.6% | 0.268 | 141.4 | 28729.8 |
| 0.8 | Deferred Acceptance | 58.6% | 74.3% | 55.0% | 22.0% | 55.0% | 0.470 | 0 | 19438.4 |
| 0.8 | Tự do ứng tuyển | 53.9% | 74.0% | 50.5% | 19.2% | 50.5% | 16.784 | 885 | 17839.7 |
| 0.8 | Tham lam theo cặp | 58.0% | 74.0% | 54.4% | 17.0% | 54.4% | 0.469 | 35.6 | 19407.1 |
| 0.8 | Tối ưu toàn cục (ILP) | 62.1% | 78.4% | 58.2% | 17.4% | 58.2% | 0.450 | 55.4 | 20735.2 |
| 0.8 | Tối ưu toàn cục (engine) | 62.1% | 78.5% | 58.2% | 17.3% | 58.2% | 0.450 | 55.6 | 20735.2 |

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
