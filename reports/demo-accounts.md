# Tài khoản demo — Smart Recruit Match

> Chỉ dùng cho môi trường dev/test. Không dùng các tài khoản và mật khẩu này trên môi trường thật.

**Mật khẩu chung cho mọi tài khoản: `Srm-Dev-12345`** (giá trị mặc định của `SEED_PASSWORD`, xem [docs/SETUP.md](../docs/SETUP.md#tài-khoản-demo))

Đăng nhập tại web: `http://localhost:8080` (Docker Compose) hoặc `http://localhost:5173` (chạy `pnpm --filter @srm/web dev`).

Tạo lại dữ liệu: `db:seed` → `db:seed:people` → `db:seed:cvs-jds` (xem SETUP).

## Quản trị và Trung tâm

| Vai trò | Email | Họ tên | Cổng |
|---|---|---|---|
| `ADMIN` | `admin@srm.local` | Quản trị hệ thống | `/admin` |
| `CENTER` | `center@srm.local` | Cán bộ Trung tâm | `/admin` |

## HR doanh nghiệp

Mỗi HR chỉ thấy JD và đề cử của công ty mình. Cổng: `/hr`. Cột JD là các vị trí của công ty trong đợt 9 "Đợt thực tập tháng 12".

| Công ty | Email | Họ tên | JD trong đợt 9 |
|---|---|---|---|
| Công ty Cổ phần Công nghệ Minh Phát | `hr.alpha@srm.local` | Trần Thị Thanh Hương | Thực tập sinh Backend Java (APPROVED, 3 chỉ tiêu); Thực tập sinh Frontend ReactJS (APPROVED, 2 chỉ tiêu) |
| Công ty Cổ phần Công nghệ Minh Phát | `hr2.alpha@srm.local` | Đặng Thu Trang | Thực tập sinh Backend Java (APPROVED, 3 chỉ tiêu); Thực tập sinh Frontend ReactJS (APPROVED, 2 chỉ tiêu) |
| Công ty TNHH Phần mềm Bắc Hà | `hr.beta@srm.local` | Lê Văn Khải | Thực tập sinh Kiểm thử phần mềm (APPROVED, 3 chỉ tiêu); Thực tập sinh Lập trình .NET (APPROVED, 2 chỉ tiêu) |
| Công ty TNHH Phần mềm Bắc Hà | `hr2.beta@srm.local` | Dương Quang Huy | Thực tập sinh Kiểm thử phần mềm (APPROVED, 3 chỉ tiêu); Thực tập sinh Lập trình .NET (APPROVED, 2 chỉ tiêu) |
| Công ty Cổ phần Thanh toán Số An Phú | `hr.anphu@srm.local` | Nguyễn Thu Hằng | Thực tập sinh Backend Node.js (mảng thanh toán) (APPROVED, 3 chỉ tiêu); Thực tập sinh Phân tích nghiệp vụ (BA) (PENDING_APPROVAL, 2 chỉ tiêu) |
| Công ty Cổ phần Thanh toán Số An Phú | `hr2.anphu@srm.local` | Trần Quốc Việt | Thực tập sinh Backend Node.js (mảng thanh toán) (APPROVED, 3 chỉ tiêu); Thực tập sinh Phân tích nghiệp vụ (BA) (PENDING_APPROVAL, 2 chỉ tiêu) |
| Công ty TNHH Thương mại Điện tử Chợ Phố | `hr.chopho@srm.local` | Lê Thị Minh Châu | Thực tập sinh Frontend Vue.js (APPROVED, 2 chỉ tiêu); Thực tập sinh Lập trình Mobile Flutter (APPROVED, 2 chỉ tiêu) |
| Công ty Cổ phần Giải pháp Doanh nghiệp Hưng Thịnh | `hr.hungthinh@srm.local` | Phạm Ngọc Anh | Thực tập sinh Phân tích dữ liệu (APPROVED, 3 chỉ tiêu); Thực tập sinh Lập trình viên Java (ERP) (APPROVED, 2 chỉ tiêu) |
| Công ty Cổ phần Giải pháp Doanh nghiệp Hưng Thịnh | `hr2.hungthinh@srm.local` | Đỗ Hải Nam | Thực tập sinh Phân tích dữ liệu (APPROVED, 3 chỉ tiêu); Thực tập sinh Lập trình viên Java (ERP) (APPROVED, 2 chỉ tiêu) |
| Công ty TNHH Công nghệ Dữ liệu Tri Thức Mới | `hr.trithucmoi@srm.local` | Vũ Thanh Tâm | Thực tập sinh AI/Machine Learning (APPROVED, 2 chỉ tiêu); Thực tập sinh Kỹ sư dữ liệu (PENDING_APPROVAL, 2 chỉ tiêu) |
| Công ty Cổ phần An ninh Mạng Thành Đô | `hr.thanhdo@srm.local` | Bùi Đức Long | Thực tập sinh An toàn thông tin (APPROVED, 2 chỉ tiêu); Thực tập sinh DevOps (APPROVED, 2 chỉ tiêu) |
| Công ty TNHH Trò chơi và Ứng dụng Mây Hồng | `hr.mayhong@srm.local` | Hoàng Thị Gia Linh | Thực tập sinh Lập trình game Unity (APPROVED, 2 chỉ tiêu); Thực tập sinh Lập trình Android (APPROVED, 2 chỉ tiêu) |
| Công ty TNHH Trò chơi và Ứng dụng Mây Hồng | `hr2.mayhong@srm.local` | Ngô Bảo Khánh | Thực tập sinh Lập trình game Unity (APPROVED, 2 chỉ tiêu); Thực tập sinh Lập trình Android (APPROVED, 2 chỉ tiêu) |

## Sinh viên

Cổng: `/sv`. Cột CV là trạng thái CV trong đợt 9: `CONFIRMED` = đã xác nhận, `PENDING_CONFIRMATION` = chờ sinh viên xác nhận hồ sơ.

| Email | Mã SV | Họ tên | Ngành | Khóa | GPA | CV đợt 9 |
|---|---|---|---|---|---|---|
| `sv001@srm.local` | SV-DEMO-001 | Phạm Thành Công | Công nghệ thông tin | K66 | 3.20 | CONFIRMED |
| `sv002@srm.local` | SV-DEMO-002 | Lê Thị Minh Thư | Công nghệ thông tin | K66 | 3.60 | CONFIRMED |
| `sv003@srm.local` | SV-DEMO-003 | Nguyễn Minh Anh | Công nghệ thông tin | K66 | 2.00 | CONFIRMED |
| `sv004@srm.local` | SV-DEMO-004 | Trần Đức Huy | Công nghệ thông tin | K66 | 3.85 | PENDING_CONFIRMATION |
| `sv005@srm.local` | SV-DEMO-005 | Lê Thị Thu Trang | Khoa học máy tính | K67 | 3.70 | CONFIRMED |
| `sv006@srm.local` | SV-DEMO-006 | Phạm Quang Minh | Khoa học máy tính | K66 | 3.55 | CONFIRMED |
| `sv007@srm.local` | SV-DEMO-007 | Hoàng Ngọc Linh | Kỹ thuật phần mềm | K65 | 3.40 | CONFIRMED |
| `sv008@srm.local` | SV-DEMO-008 | Vũ Tuấn Kiệt | Hệ thống thông tin | K66 | 3.25 | CONFIRMED |
| `sv009@srm.local` | SV-DEMO-009 | Đặng Thị Hà My | An toàn thông tin | K66 | 3.10 | CONFIRMED |
| `sv010@srm.local` | SV-DEMO-010 | Bùi Văn Long | Công nghệ thông tin | K67 | 2.95 | CONFIRMED |
| `sv011@srm.local` | SV-DEMO-011 | Đỗ Phương Thảo | Công nghệ thông tin | K66 | 2.80 | PENDING_CONFIRMATION |
| `sv012@srm.local` | SV-DEMO-012 | Ngô Gia Bảo | Khoa học máy tính | K65 | 2.65 | CONFIRMED |
| `sv013@srm.local` | SV-DEMO-013 | Dương Thị Lan Anh | Khoa học máy tính | K66 | 2.50 | CONFIRMED |
| `sv014@srm.local` | SV-DEMO-014 | Lý Hoàng Phúc | Kỹ thuật phần mềm | K66 | 2.35 | CONFIRMED |
| `sv015@srm.local` | SV-DEMO-015 | Nguyễn Thị Hồng Nhung | Hệ thống thông tin | K67 | 2.20 | CONFIRMED |
| `sv016@srm.local` | SV-DEMO-016 | Trần Minh Quân | An toàn thông tin | K66 | 2.05 | CONFIRMED |
| `sv017@srm.local` | SV-DEMO-017 | Lê Khánh Vy | Công nghệ thông tin | K65 | 3.90 | CONFIRMED |
| `sv018@srm.local` | SV-DEMO-018 | Phạm Văn Hiếu | Công nghệ thông tin | K66 | 3.75 | PENDING_CONFIRMATION |
| `sv019@srm.local` | SV-DEMO-019 | Hoàng Thu Hà | Khoa học máy tính | K66 | 3.60 | CONFIRMED |
| `sv020@srm.local` | SV-DEMO-020 | Vũ Đình Khoa | Khoa học máy tính | K67 | 3.45 | CONFIRMED |
| `sv021@srm.local` | SV-DEMO-021 | Đặng Bảo Ngọc | Kỹ thuật phần mềm | K66 | 3.30 | CONFIRMED |
| `sv022@srm.local` | SV-DEMO-022 | Bùi Thanh Tùng | Hệ thống thông tin | K65 | 3.15 | CONFIRMED |
| `sv023@srm.local` | SV-DEMO-023 | Đỗ Thị Mai | An toàn thông tin | K66 | 3.00 | CONFIRMED |
| `sv024@srm.local` | SV-DEMO-024 | Ngô Đức Thắng | Công nghệ thông tin | K66 | 2.85 | CONFIRMED |
| `sv025@srm.local` | SV-DEMO-025 | Nguyễn Thùy Dương | Công nghệ thông tin | K67 | 2.70 | PENDING_CONFIRMATION |
| `sv026@srm.local` | SV-DEMO-026 | Trần Quốc Bảo | Khoa học máy tính | K66 | 2.55 | CONFIRMED |
| `sv027@srm.local` | SV-DEMO-027 | Lê Thị Ngọc Ánh | Khoa học máy tính | K65 | 2.40 | CONFIRMED |
| `sv028@srm.local` | SV-DEMO-028 | Phạm Hải Đăng | Kỹ thuật phần mềm | K66 | 2.25 | CONFIRMED |
| `sv029@srm.local` | SV-DEMO-029 | Hoàng Minh Châu | Hệ thống thông tin | K66 | 2.10 | CONFIRMED |
| `sv030@srm.local` | SV-DEMO-030 | Vũ Thị Yến | An toàn thông tin | K67 | 3.95 | CONFIRMED |
| `sv031@srm.local` | SV-DEMO-031 | Đinh Văn Sơn | Công nghệ thông tin | K66 | 3.80 | CONFIRMED |
| `sv032@srm.local` | SV-DEMO-032 | Trịnh Thu Hương | Công nghệ thông tin | K65 | 3.65 | PENDING_CONFIRMATION |
| `sv033@srm.local` | SV-DEMO-033 | Nguyễn Tiến Dũng | Khoa học máy tính | K66 | 3.50 | CONFIRMED |
| `sv034@srm.local` | SV-DEMO-034 | Trần Thị Kim Oanh | Khoa học máy tính | K66 | 3.35 | CONFIRMED |
| `sv035@srm.local` | SV-DEMO-035 | Lê Hoàng Long | Kỹ thuật phần mềm | K67 | 3.20 | CONFIRMED |
| `sv036@srm.local` | SV-DEMO-036 | Phan Thị Diệu Linh | Hệ thống thông tin | K66 | 3.05 | CONFIRMED |
| `sv037@srm.local` | SV-DEMO-037 | Mai Xuân Trường | An toàn thông tin | K65 | 2.90 | CONFIRMED |
| `sv038@srm.local` | SV-DEMO-038 | Nguyễn Ngọc Hân | Công nghệ thông tin | K66 | 2.75 | CONFIRMED |
| `sv039@srm.local` | SV-DEMO-039 | Cao Minh Tuấn | Công nghệ thông tin | K66 | 2.60 | PENDING_CONFIRMATION |
| `sv040@srm.local` | SV-DEMO-040 | Tạ Thị Quỳnh | Khoa học máy tính | K67 | 2.45 | CONFIRMED |
| `sv041@srm.local` | SV-DEMO-041 | Hồ Đức Anh | Khoa học máy tính | K66 | 2.30 | CONFIRMED |
| `sv042@srm.local` | SV-DEMO-042 | Lương Thị Thanh Tâm | Kỹ thuật phần mềm | K65 | 2.15 | CONFIRMED |
| `sv043@srm.local` | SV-DEMO-043 | Nguyễn Văn Nam | Hệ thống thông tin | K66 | 2.00 | CONFIRMED |
| `sv044@srm.local` | SV-DEMO-044 | Trần Hà Phương | An toàn thông tin | K66 | 3.85 | CONFIRMED |
| `sv045@srm.local` | SV-DEMO-045 | Kiều Minh Đức | Công nghệ thông tin | K67 | 3.70 | CONFIRMED |
| `sv046@srm.local` | SV-DEMO-046 | Đoàn Thị Hải Yến | Công nghệ thông tin | K66 | 3.55 | PENDING_CONFIRMATION |
| `sv047@srm.local` | SV-DEMO-047 | Chu Quang Vinh | Khoa học máy tính | K65 | 3.40 | CONFIRMED |
| `sv048@srm.local` | SV-DEMO-048 | Võ Thị Thanh Thủy | Khoa học máy tính | K66 | 3.25 | CONFIRMED |
| `sv049@srm.local` | SV-DEMO-049 | Lâm Gia Huy | Kỹ thuật phần mềm | K66 | 3.10 | CONFIRMED |
| `sv050@srm.local` | SV-DEMO-050 | Tô Thị Bích Ngọc | Hệ thống thông tin | K67 | 2.95 | CONFIRMED |
