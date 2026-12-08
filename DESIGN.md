# DESIGN.md — Smart Recruit Match

Design system cho `apps/web` (AD-14, [CONTEXT D14, D26](docs/CONTEXT.md)). Mọi màn hình đọc file này trước khi code và ghi `Design applied: §…` vào *Implementation notes* của story. Cổng `design-first` của koni-harness kiểm tra dòng đó.

- Số mục (§1…§12) cố định để story và design spec trích dẫn. Thêm mục mới thì nối vào cuối, không đánh số lại.
- Đổi token, primitive hay quy tắc ở đây thì sửa cùng commit với code.
- Nguồn token: [`apps/web/src/index.css`](apps/web/src/index.css). File này mô tả ý nghĩa; giá trị nằm trong CSS.

## 1. Nguyên tắc

1. **Dùng shadcn/ui trước, tự viết sau.** Component có sẵn trong §6 thì dùng nó. Cần primitive mới thì thêm bằng `pnpm dlx shadcn@4.21.0 add <tên> --cwd apps/web`, đọc lại file sinh ra, ghim lại phiên bản các gói CLI vừa thêm ([LESSONS §8](docs/LESSONS.md)), rồi ghi vào §6.
2. **Chỉ dùng token ngữ nghĩa** (§2): `bg-primary`, `text-muted-foreground`, `border-border`… Không dùng màu thô (`bg-blue-500`, `#2563eb`, `bg-[#…]`), không tự viết `dark:`.
3. **`className` chỉ để bố cục** (`flex`, `gap-*`, `grid`, `w-*`, `p-*`). Kiểu dáng đến từ `variant`/`size` của component. Biến thể mới viết bằng `cva` trong file component, ghép lớp bằng `cn()`.
4. **Bố cục bằng `flex`/`grid` + `gap-*`**, không dùng `space-x-*`/`space-y-*`. Kích thước vuông dùng `size-*`.
5. **Mobile-first cho cổng sinh viên** (§5). HR và Trung tâm thiết kế cho màn ≥ 1024 px nhưng vẫn dùng được ở 768 px.
6. **Mỗi màn có đủ bốn trạng thái** (§7). Không có màn nào trắng trơn khi đang tải hay khi lỗi.
7. **Ẩn nút không phải là phân quyền.** Giao diện ẩn chức năng theo vai trò cho gọn, nhưng API mới là nơi kiểm tra quyền (CONTEXT D25).

## 2. Token màu ngữ nghĩa

Chỉ có giao diện sáng. Khối `.dark` trong `index.css` là mặc định của preset, giữ lại cho sau này nhưng chưa bật và chưa kiểm tra.

| Token (Tailwind) | Dùng cho | Giá trị sáng |
|---|---|---|
| `background` / `foreground` | Nền trang, chữ chính | trắng / `oklch(0.145 0 0)` |
| `card` / `card-foreground` | Nền `Card`, vùng nội dung | trắng / như `foreground` |
| `popover` / `popover-foreground` | Menu, tooltip, toast | trắng / như `foreground` |
| `primary` / `primary-foreground` | Nút chính, liên kết, mục menu đang chọn | xanh `oklch(0.488 0.243 264.376)` / trắng |
| `secondary` / `secondary-foreground` | Nút phụ | xám rất nhạt / xám đậm |
| `muted` / `muted-foreground` | Nền phụ; chữ phụ, mô tả, placeholder | `oklch(0.97 0 0)` / `oklch(0.5 0 0)` |
| `accent` / `accent-foreground` | Nền khi rê chuột, mục được chọn trong menu | như `muted` |
| `destructive` | Lỗi, hành động xóa, `aria-invalid` | đỏ `oklch(0.577 0.245 27.325)` |
| `border` | Viền trang trí: thẻ, đường ngăn | `oklch(0.922 0 0)` |
| `input` | Viền ô nhập (phải thấy được để nhận ra ô) | `oklch(0.65 0 0)`, đậm hơn preset |
| `ring` | Viền focus | như `primary` (6.8:1) |
| `sidebar-*` | Thanh bên của cổng HR, Trung tâm | `sidebar-primary` như `primary` |
| `chart-1…5` | Biểu đồ (EPIC-6) | thang xám của preset; đổi khi làm báo cáo |

Màu trạng thái nghiệp vụ (đạt, chờ, trượt…) chưa có token riêng. Story đầu tiên cần hiển thị trạng thái thì thêm token vào đây và vào `index.css`, kèm mức tương phản (§11). Không dùng màu thô thay thế.

Ô của heatmap NV/chỉ tiêu (US-6.1, [CONTEXT D68](docs/CONTEXT.md)) không thêm token: nền là `primary` pha `bg-primary/10`, `/25`, `/45` cho mức cạnh tranh Thấp / Trung bình / Cao, ô 0 không tô, chữ trong ô luôn `foreground` (không dùng `muted-foreground` trên nền pha, chỉ 2.9:1 trên `/45`). Ba mức viết bằng `cva` trong `features/center/dashboard/preference-heatmap.tsx`.

## 3. Chữ

- **Font:** Geist Variable (`@fontsource-variable/geist`, có subset tiếng Việt), qua token `font-sans`. Tiêu đề dùng `font-heading` (cùng font).
- **Cỡ chữ:**

| Vai trò | Lớp | Ghi chú |
|---|---|---|
| Tiêu đề trang | `text-xl font-semibold` (`md:text-2xl`) | Một tiêu đề `h1` mỗi trang |
| Tiêu đề mục, `CardTitle` | `text-base font-medium` | |
| Chữ thường | `text-sm` | Cỡ mặc định của primitive |
| Chữ phụ | `text-sm text-muted-foreground` | Mô tả, chú thích |
| Ô nhập | `text-base md:text-sm` | 16 px trên điện thoại để iOS không tự phóng to |

- Không dùng chữ nhỏ hơn `text-xs` (12 px). `text-xs` chỉ cho nhãn phụ, không cho nội dung cần đọc.
- Số liệu cần so sánh theo cột (điểm, chỉ tiêu) dùng `tabular-nums`.

## 4. Khoảng cách và bo góc

- Thang 4 px của Tailwind.
- **Lề trang:** `p-4` trên điện thoại, `md:p-6` từ 768 px.
- **Khoảng cách:** giữa các khối trong trang `gap-6`; giữa phần tử trong một khối `gap-4`; trong nhóm nhỏ (nhãn và ô nhập, icon và chữ) `gap-2`.
- **Chiều rộng nội dung:** form đứng một mình `max-w-sm`; trang đọc `max-w-3xl`; bảng dùng hết chiều rộng. Màn cổng SV đặt hai phần cạnh nhau (màn Hồ sơ: CV | hồ sơ năng lực, US-2.6; màn Nguyện vọng: JD của đợt | Nguyện vọng, US-3.3, US-3.7) chia hai cột từ `lg`, mọi khối cùng mép, không kéo riêng một khối tràn khỏi cột. Cổng SV: header và nội dung của `StudentLayout` chung một cột `max-w-7xl` (80rem) ở mọi màn, để tên hệ thống, liên kết và mép nội dung không nhảy chỗ khi SV chuyển màn; từ `lg` mỗi màn xếp khối thành hai cột thay vì kéo giãn một khối (Trang chủ: mỗi việc cần làm một thẻ rộng hết cột; Bài test: thẻ hai cột; Kết quả: kết quả | lý do trong thẻ; Kết quả bài test: điểm | tự luận và báo lỗi câu; Tài khoản: hai cột khi vùng nội dung rộng từ 56rem, dùng container query vì màn này chung cho mọi cổng). Phần dưới của màn Hồ sơ (dùng lại, nộp CV | lịch sử phiên bản) cũng thành hai cột từ `lg`, thẳng với hai cột phía trên.
- **Bo góc:** `--radius` = `0.625rem`. Nút, ô nhập dùng `rounded-lg`; `Card` dùng `rounded-xl` (mặc định của primitive). Không tự đặt bo góc khác.

## 5. Breakpoint và điện thoại

- **Breakpoint** (mặc định Tailwind, mobile-first): `sm` 640, `md` 768, `lg` 1024, `xl` 1280 px.
- Dưới `md` (768 px, `useIsMobile()`): thanh bên của HR/Trung tâm chuyển thành `Sheet`. Cổng sinh viên có thanh điều hướng dưới.
- **Vùng chạm ≥ 44 × 44 px trên thiết bị cảm ứng.** `Button` (cỡ `default`, `lg`, `icon`, `icon-lg`) và `Input` đã có biến thể `pointer-coarse:` cao 44 px. Mục của thanh điều hướng dưới cao 56 px. Phần tử tự viết có thể chạm thì thêm `pointer-coarse:min-h-11`.

**Checklist 360 px** (bắt buộc với mọi màn của cổng sinh viên; kiểm bằng chế độ thiết bị của trình duyệt, chọn thiết bị cảm ứng rộng 360 px):

1. Không có thanh cuộn ngang ở bất kỳ trạng thái nào (§7).
2. Không đặt chiều rộng cố định lớn hơn 328 px (360 trừ lề `p-4`). Dùng `w-full`, `max-w-*`, `min-w-0`.
3. Chuỗi dài (email, tên công ty, mã) dùng `truncate` hoặc `break-words`.
4. Bảng rộng nằm trong vùng `overflow-x-auto` riêng, hoặc chuyển thành danh sách `Card` dưới `md`.
5. Thanh điều hướng dưới không che nội dung: vùng nội dung có `pb-20`; thanh dưới có `pb-[env(safe-area-inset-bottom)]`.
6. Nút và ô nhập cao ≥ 44 px khi giả lập cảm ứng.
7. Hộp thoại trên điện thoại dùng `Sheet side="bottom"`, không dùng popup giữa màn.
8. Form một cột; nút gửi rộng hết hàng (`w-full`) dưới `sm`.

## 6. Primitive shadcn được dùng

Nền Radix, preset `radix-nova`, base color `neutral`, icon `lucide-react` (CONTEXT D26). File ở `apps/web/src/components/ui/`, được sửa trực tiếp khi cần; sửa thì ghi ở đây.

| Primitive | Dùng cho | Quy ước |
|---|---|---|
| `button` | Mọi hành động | Hành động chính `variant="default"`, phụ `outline`/`secondary`, hủy/xóa `destructive`. Đang xử lý: `<Spinner data-icon="inline-start" />` + `disabled`; không có prop `isLoading`. Icon trong nút đặt `data-icon`, không đặt lớp kích thước. **Đã sửa:** thêm `pointer-coarse:` 44 px |
| `input`, `label` | Ô nhập | Luôn nằm trong `Field`. **Đã sửa:** `pointer-coarse:h-11` |
| `field` | Mọi form | Xem §8 |
| `card` | Nhóm nội dung | Đủ bộ `CardHeader`/`CardTitle`/`CardDescription`/`CardContent`/`CardFooter` |
| `alert` | Lỗi, cảnh báo, thông tin trong trang (CV nằm ở đợt khác, US-1.8) | Lỗi dùng `variant="destructive"`. `AlertAction` nằm ở góc phải và chỉ chừa 72 px, đủ cho nút ngắn như "Thử lại". Nút dài hơn đặt dưới đoạn chữ, trong `AlertDescription`, `w-full sm:w-auto` |
| `empty` | Trạng thái rỗng | Xem §7 |
| `skeleton` | Trạng thái đang tải | Xem §7 |
| `spinner` | Đang xử lý trong nút, tải cả trang | **Đã sửa:** `aria-label="Đang tải"` |
| `sonner` | Thông báo ngắn sau hành động (`toast()`) | **Đã sửa:** bỏ `next-themes`, theme sáng cố định |
| `sheet` | Hộp thoại trên điện thoại; thanh bên thu gọn; form sửa không phải hành động khó đảo ngược (họ, kéo theo của kỹ năng, US-2.7); xem chi tiết một mục (chi tiết JD ở cổng SV, US-3.7, thay sheet giải thích điểm của US-3.3: `side="right"` rộng tới `md:max-w-lg`, hai tab `variant="line"` Thông tin JD / Độ phù hợp, nội dung JD tải khi mở sheet, mô tả là chữ thuần `whitespace-pre-wrap`, nút `ViewFileButton` "Xem file JD gốc: tên file"); giải thích kết quả phân bổ của một sinh viên cho Trung tâm (US-5.2: cùng cỡ, mỗi NV xếp trên kết quả một mục có lý do, S_final và điểm thấp nhất JD giữ); chấm tay một câu tự luận (US-4.5: `side="right"` rộng tới `md:max-w-2xl`, câu đang mở nằm trong URL `?answer=`); chấm lại phúc khảo (US-4.6, `features/center/appeals/`: cùng cỡ và cùng phần đọc, mục "Yêu cầu phúc khảo" của SV đứng đầu, ô ghi chú là nhận xét gửi SV); thêm câu hỏi (US-4.13: `md:max-w-2xl`; `Select` loại câu, `Select` ô của ma trận có dòng phụ "Còn nhận n câu", ô đã đủ bị tắt; rubric là danh sách tiêu chí + điểm có nút "Thêm tiêu chí" và nút icon "Bỏ", dòng "Tổng: x điểm" chỉ để hiển thị); import câu hỏi từ file (US-4.13: `md:max-w-4xl`, ba bước đánh số trong một vùng cuộn: tải mẫu, chọn file kèm `Progress`, bảng xem trước; nút "Lưu N câu" ở `SheetFooter` chỉ bật khi không dòng nào có lỗi); hồ sơ đề cử của HR (US-5.3: `md:max-w-3xl`, đề cử đang mở trong `?nomination=`; ba tab `variant="line"` Đánh giá / Hồ sơ năng lực / CV gốc trong một vùng cuộn, CV và radar tải lười khi mở; `SheetFooter` có "Từ chối", "Mời phỏng vấn" khi đề cử chờ HR, và "Đóng"); tạo, đổi lịch phỏng vấn (US-5.4: `md:max-w-lg`; `DeadlineField` cho ngày giờ, `Select` hình thức, ô địa điểm hoặc link đổi nhãn theo hình thức; lý do xin đổi lịch của SV hiện bằng `Alert` trên form) | Luôn có `SheetTitle` (có thể `sr-only`). Form sửa: `side="right"` từ `md`, `side="bottom"` dưới `md` (§5 mục 7); `form` là cột `flex` với phần giữa cuộn được (`min-h-0 flex-1 overflow-y-auto`), `SheetFooter` có nút lưu và `SheetClose` "Hủy". Sheet có cả phần đọc lẫn form (chấm tay, US-4.5): phần đọc và các ô nhập nằm chung một vùng cuộn trong `form`, `SheetFooter` có "Lưu điểm" và "Đóng"; văn bản do người khác viết (đề, bài làm, đáp án mẫu) là chữ thuần `whitespace-pre-wrap break-words`, không render Markdown hay HTML. Khối tham khảo của cả bài (chỉ số tin cậy CV, US-4.8) đặt sau ô nhập điểm, ngăn bằng `Separator`, để không chen giữa người chấm và bài làm |
| `sidebar` | Khung cổng HR, Trung tâm | `SidebarProvider` + `Sidebar collapsible="icon"` + `SidebarInset` |
| `dropdown-menu` | Menu tài khoản | Mục nằm trong `DropdownMenuGroup` |
| `avatar` | Tài khoản trong menu | Luôn có `AvatarFallback` (chữ cái đầu) |
| `separator` | Ngăn cách | Không dùng `<hr>` hay `border-t` tự viết |
| `tooltip` | Nhãn của nút chỉ có icon | `TooltipProvider` đặt ở `app/providers.tsx` |
| `table` | Bảng dữ liệu ở cổng HR, Trung tâm (danh sách đợt); ma trận kỹ năng × độ khó (ma trận đề, US-4.1) | Primitive đã bọc `overflow-x-auto`. Cột thao tác có tiêu đề `sr-only`. Bảng cần sắp xếp, phân trang thì thêm TanStack Table. Hàng đợi chấm tay (US-4.5): mỗi bài một `TableBody`, dòng đầu của nhóm là `TableHead colSpan scope="rowgroup"` "Bài #id · JD · nộp lúc", mỗi câu một dòng; phân trang ở server bằng nút "Trang trước" / "Trang sau" kèm "Bài x–y / tổng", không cần TanStack Table. Ma trận: hàng là kỹ năng, cột là Dễ / Trung bình / Khó rồi Tổng, `TableFooter` là hàng tổng, `TableCaption` (`text-left`) giải thích cách đọc ô; ô độ phủ ghi "n câu mỗi đề", "Ngân hàng: x câu · cần ≥ y" (mức tối thiểu là sàn, không viết thành phân số; "≥" ẩn khỏi trình đọc màn hình, thay bằng `sr-only` "cần tối thiểu") rồi badge Đủ/Thiếu; ô nhập số trong ô bảng rộng `w-20`, mỗi ô có `aria-label` nêu kỹ năng và độ khó. Bảng xem trước import (US-4.13): cột Dòng, Loại, Kỹ năng, Độ khó, Đề, Lỗi; ô có lỗi có `aria-invalid`, chữ `text-destructive` kèm icon `CircleAlert` (không chỉ màu, §11); lỗi của cột không hiện trong bảng ghi ở cột Lỗi dạng "Cột: câu lỗi"; dòng hợp lệ ghi "Hợp lệ" + `CircleCheck`. Dự thảo phân bổ (US-5.2, `features/center/allocation/`): như hàng đợi chấm tay, mỗi JD một `TableBody` có dòng đầu `TableHead colSpan scope="rowgroup"` "tên JD · công ty · Chỉ tiêu · Sức chứa · n/C đề cử (x%)" kèm badge "Thiếu hồ sơ"; cột Hạng, Sinh viên (mã, họ tên `truncate`), NV, S_final, Ghi chú, thao tác (nút icon "Giải thích", "Chuyển", "Bỏ" khi còn dự thảo). Bảng "Sinh viên chưa có đề cử" ghi lý do từng NV thành danh sách trong một ô. Không cần TanStack Table vì không sắp xếp hay phân trang ở client. Danh sách đề cử của HR (US-5.3, `features/hr/nominations/`): TanStack Table, thứ tự mặc định của server (S_final rồi phá hòa), tiêu đề S_final / S_test / S_cv là nút sắp xếp (`ghost` + icon mũi tên, `aria-sort` trên `TableHead`); cột #, Sinh viên (họ tên `truncate`, mã), ba điểm `tabular-nums`, Trạng thái, Hạn phản hồi (ngày giờ + "còn …" hoặc "Quá hạn" chữ `text-destructive` kèm icon `Clock`), nút "Xem hồ sơ". Lịch và kết quả phỏng vấn (US-5.4, tab "Phỏng vấn"): thẻ "Suất thực tập" (Chỉ tiêu, Đã nhận, Chờ trả lời, Dự bị, `tabular-nums`) trên bảng; cột Sinh viên, S_final, Trạng thái, Lịch phỏng vấn (giờ, hình thức · địa điểm, badge, lý do xin đổi), Lời mời (badge, hạn kèm "còn …"), thao tác "Tạo lịch"/"Đổi lịch" `outline` và "Nhập kết quả"; không cần TanStack Table. Hạn phản hồi của HR ở màn *Phân bổ* (US-5.3): cột JD (tên, công ty), Chưa quyết định (n/tổng), Hạn phản hồi (badge `outline` "Đã gia hạn"), nút "Gia hạn" mở `AlertDialog` có `DeadlineField` và lý do bắt buộc. Dashboard đợt (US-6.1, `features/center/dashboard/`): bảng tỷ lệ lấp đầy dùng TanStack Table như danh sách đề cử của HR (nút sắp xếp ở mọi cột, thứ tự mặc định của server: tên công ty rồi id JD), cột JD (tên, công ty · trạng thái JD), Chỉ tiêu, Đã nhận, Đang trong quy trình, Tỷ lệ lấp đầy, `TableFooter` "Toàn đợt"; heatmap NV/chỉ tiêu là bảng thường, hàng là JD (`TableHead scope="row"`: tên, công ty · chỉ tiêu, badge "Thiếu nguyện vọng"), cột NV1…NV_n rồi Tổng; ô ghi số NV và "% chỉ tiêu", tô theo §2, ô Tổng thêm badge mức cạnh tranh; chú thích màu và `TableCaption` giải thích cách đọc. Báo cáo đóng đợt (US-6.5, `features/center/dashboard/close-report-card.tsx`): thẻ đầu dashboard, chỉ khi đợt đã đóng; nút "Xuất Excel" `default` và "Xuất PDF" `outline` (`w-full` dưới `sm`); bảng mới nhất trước, cột Định dạng (icon + chữ), Thời điểm xuất, Người xuất, Dung lượng, nút `outline` "Tải về" (Excel, trang giữ nguyên) hoặc "Mở" (PDF, tab mới); toast sau khi xuất có cùng nút đó. Không cần TanStack Table. Từ US-4.11 bảng ma trận có hai chế độ: "Độ phủ từng ô" ở mục Tổng quan (ô độ phủ như trên) và cấu trúc một đề ở mục Ma trận đề (ô chỉ ghi "n câu", caption nói đây là cấu trúc một đề rút từ ngân hàng) |
| `badge` | Trạng thái (đợt, JD, hồ sơ…), giá trị ngắn | Luôn có chữ. Trạng thái đợt dùng biến thể có sẵn: nháp `outline`, đang chạy `default`, đã đóng và đã hủy `secondary` (US-1.10; chữ phân biệt hai trạng thái). Trạng thái JD: nháp `outline`; đang chờ (chờ phân tích, chờ HR xác nhận, chờ duyệt) `secondary`; đã duyệt, đang tuyển `default`; đủ chỉ tiêu, đóng `secondary`. Trạng thái CV: đang phân tích, chờ xác nhận hồ sơ `secondary`; đã xác nhận `default`; lỗi phân tích `destructive` (US-2.4); cờ "Có chữ ẩn" `outline`; phiên bản đang dùng thêm nhãn `outline` "Đang dùng". Nhóm kỹ năng: `secondary`. Thông báo chưa đọc: `default` "Mới"; số chưa đọc trên chuông: `default`, tối đa "9+", `aria-hidden` vì nhãn của nút đã đọc số đó. Verdict kỹ năng (US-3.3): "Đáp ứng" `default`, "Một phần" `secondary`, "Không có bằng chứng" `outline`, luôn kèm icon; thứ tự nguyện vọng "NV1" `default`; "Chưa lưu" `outline`. Mức cạnh tranh (US-3.4): "Cạnh tranh: Thấp" `outline` + `SignalLow`, "Trung bình" `secondary` + `SignalMedium`, "Cao" `default` + `SignalHigh`, kèm chữ "x nguyện vọng / y chỉ tiêu" (`CompetitionSummary`); gợi ý "Phù hợp – ít cạnh tranh" `secondary` + `Sparkles`. Mức phù hợp của JD với hồ sơ (US-3.7, `FitBadge`): "Gợi ý cho bạn" `default` + `Star`, "Dưới ngưỡng gợi ý" `outline` + `CircleMinus`, "Chưa đạt điều kiện" `outline` + `TriangleAlert`, "Chưa có điểm phù hợp" `outline` + `CircleDashed`; JD có file gốc "Có file JD gốc" `outline` + `FileText`. Ngân hàng câu hỏi (US-4.1): lượt sinh "Đã sinh xong" `default`, "Sinh chưa đủ" `secondary`; lượt kiểm bằng AI (US-4.10) "Đã kiểm xong" `default`, "Kiểm chưa hết" `secondary` (đang chạy và lỗi của cả hai hiện bằng `Alert`, như "Đang phân tích JD"); ô ma trận (US-4.12) "Đủ" `secondary` + `CircleCheck` khi đạt mức tối thiểu, "Thiếu n" `outline` + `CircleAlert` khi còn thiếu n câu dùng được (chưa kiểm hoặc đã kiểm đạt, US-4.10); kỹ năng không còn trong yêu cầu "Không còn trong yêu cầu" `outline`; ngân hàng đã khóa "Đã khóa" `default` + `Lock` (US-4.2; JD có yêu cầu mới hiện bằng `Alert` + `TriangleAlert`). Câu của ngân hàng (US-4.11): "Chưa kiểm" `outline` + `CircleDashed`, "Đã kiểm đạt" `default` + `CircleCheck`, "Bị loại" `outline` + `CircleX` (AI hay Trung tâm loại; dòng chữ bên cạnh nói ai và lý do), "Ngừng dùng" `outline` + `CircleMinus`; nhóm câu của ô không còn trong ma trận "Không còn trong ma trận" `outline`. Câu thêm tay (US-4.13): "Thêm tay" `outline` + `UserPen` cạnh trạng thái; ở tab "Câu hỏi của công ty" của HR, câu dùng được (chưa kiểm hay đã kiểm) là "Đang dùng" `default` + `CircleCheck`, còn "Bị loại" `outline` + `CircleX` và "Ngừng dùng" `outline` + `CircleMinus`. Bài test (US-4.3): "Chưa làm" `outline`, "Đang làm" `default`, "Đã nộp" / "Hết giờ" / "Đã hủy" `secondary`; thứ tự NV khác NV1 `outline`. Lý do chuyển chấm tay (US-4.5): "Hai lượt AI lệch điểm", "AI không chắc chắn", "Có cờ cảnh báo", "AI không chấm được", "Sát ngưỡng điểm test", đều `outline`; cờ của AI trên một lượt chấm `outline`. Phần C – xác minh CV (US-4.8): "Không tính điểm" `outline` cạnh tiêu đề phần trong lưới câu và trên từng câu của phòng thi; chỉ số tin cậy CV "Tin cậy: Cao" `default` + `SignalHigh`, "Trung bình" `secondary` + `SignalMedium`, "Thấp" `outline` + `SignalLow`; nhận định từng câu "Khớp CV" `default` + `CircleCheck`, "Khớp một phần" `secondary` + `CircleDashed`, "Không khớp" `outline` + `CircleX`, "Bỏ trống" `outline` + `CircleMinus`. Vòng phân bổ (US-5.2): "Dự thảo" `outline` + `FilePen`, "Đã công bố" `default` + `Send`; JD có ít đề cử hơn C_j "Thiếu hồ sơ" `outline`; đề cử do Trung tâm thêm hoặc chuyển "Điều chỉnh tay" `outline`, lý do ghi ngay dưới; trạng thái đề cử ở cổng SV `default` theo nhãn của vòng đời hồ sơ. Đề cử ở cổng HR (US-5.3, `NOMINATION_STATUS_STYLE`): "Chờ HR duyệt" `outline` + `Clock`, "Mời phỏng vấn" `default` + `CalendarCheck`, "HR từ chối" `secondary` + `CircleX`, các trạng thái sau phỏng vấn theo nhãn của vòng đời hồ sơ. Lịch phỏng vấn (US-5.4, `features/hr/interviews/labels.ts`, dùng ở cả hai cổng): "Chưa có lịch" `outline` + `Clock`, "Chờ sinh viên xác nhận" `secondary` + `CalendarClock`, "Sinh viên đã xác nhận" `default` + `CalendarCheck`, "Sinh viên xin đổi lịch" `outline` + `CalendarX`, đã có kết quả ghi tên kết quả, `secondary` + `CircleCheck`; lời mời "Chờ sinh viên trả lời" `outline` + `Hourglass`, "Đã nhận" `default` + `CircleCheck`, "Đã từ chối" `secondary` + `CircleX`, "Quá hạn" `secondary` + `CircleMinus`. Dashboard đợt (US-6.1): JD có tổng NV ít hơn chỉ tiêu "Thiếu nguyện vọng" `outline` + `TriangleAlert`; ô Tổng của heatmap dùng badge mức cạnh tranh của US-3.4. Phúc khảo, báo lỗi câu hỏi (US-4.6, `features/exam/appeal-labels.ts`, giống nhau ở hai cổng): "Đang chờ chấm lại" `secondary` + `Hourglass`, "Đã chấm lại" `default` + `CircleCheck`; báo lỗi "Đang chờ Trung tâm xem" `secondary` + `Hourglass`, "Không xác nhận lỗi" `outline` + `CircleX`, "Đã xác nhận lỗi" `default` + `CircleCheck`; câu bị loại sau khi thi "Đã loại, không tính điểm" `outline` + `CircleMinus`; số SV cùng báo một câu "n sinh viên báo" `default` + `Users`. Badge có icon dùng `IconBadge` (`src/shared/ui/icon-badge.tsx`) với một bảng giá trị → biến thể + icon. Chưa thêm token màu trạng thái (§2) |
| `alert-dialog` | Xác nhận hành động khó đảo ngược (mở đợt; hủy, xóa đợt, US-1.10; duyệt, gộp, từ chối kỹ năng; khóa ngân hàng câu hỏi; kiểm câu bằng AI, US-4.10; loại câu, US-4.11: `Select` lý do + `Textarea` ghi chú, cảnh báo ô sẽ thiếu câu đặt ngay dưới mô tả; lưu điểm chấm tay, US-4.5; chạy lại, công bố vòng phân bổ, thêm/chuyển/bỏ đề cử có `Select` JD và `Textarea` lý do bắt buộc, US-5.2; nhập kết quả phỏng vấn, US-5.4: `RadioGroup` Đạt / Dự bị / Không đạt / Vắng theo mẫu thẻ lựa chọn, mỗi mục có câu hệ quả, mục Đạt nói "JD đã hết suất: hồ sơ sẽ chuyển Dự bị" khi không còn suất; SV xác nhận lịch, xin đổi lịch có `Textarea` lý do, nhận và từ chối lời mời nêu hệ quả theo `offer_decline_policy`; US-4.6: SV gửi phúc khảo, báo lỗi câu hỏi qua `ReasonDialog` (`features/exam/`, lý do bắt buộc); Trung tâm từ chối báo lỗi (ghi chú bắt buộc), xác nhận lỗi và loại câu (nút `destructive`), tính một bài theo phần còn lại) | Luôn có `AlertDialogTitle`. Nút xác nhận là `Button` thường để hộp thoại mở tới khi request xong và hiện lỗi bên trong. Hộp thoại gửi `rowVersion` của lúc mở ([LESSONS §25](docs/LESSONS.md)); gặp `409` thì đóng, `toast.error` và tải lại view, vì `rowVersion` đã cũ (khóa ngân hàng, US-4.2). Nút mở hộp thoại bị tắt thì danh sách lý do hiện ngay trên nút, không chỉ trong tooltip. Cần nhập thêm (tên, nhóm kỹ năng) thì đặt `form` trong `AlertDialogContent`, nút hủy `type="button"`; form dài thì `AlertDialogContent` có `max-h-[calc(100svh-2rem)] overflow-y-auto`. Cổng SV dùng `ConfirmActionDialog` (`features/student/profile/`): `Sheet side="bottom"` dưới `md` (§5 mục 7), `AlertDialog` từ `md`; ô cần nhập (lý do xin đổi lịch, US-5.4) truyền qua `children`, nằm dưới mô tả. Nút xác nhận cũng là "Hủy …" (hủy đợt) thì nút đóng ghi "Quay lại". Hai hộp thoại cùng đối tượng gợi ý nhau (xóa đợt có dữ liệu → hủy đợt, US-1.10) thì cha giữ `open` của cả hai, hộp thoại gặp lỗi đó vẫn mở và có nút chuyển trong `AlertDescription` |
| `tabs` | Hai phần của một màn trên điện thoại (CV / Hồ sơ năng lực, US-2.6; JD của đợt / Nguyện vọng, US-3.3, US-3.7); các phần của trang chi tiết ở cổng Trung tâm (Thông tin JD / Ngân hàng câu hỏi, US-4.1) | Từ `lg` hai phần thành hai cột trong cùng một cây: `TabsContent forceMount` + `data-[state=inactive]:hidden lg:data-[state=inactive]:block`, `TabsList` có `lg:hidden`. Nhờ vậy đổi tab hay xoay máy không mất phần đang sửa. Tab của trang chi tiết luôn là tab (không thành cột), cũng `forceMount` + `data-[state=inactive]:hidden`; tab đang mở nằm trong URL (`?tab=`) để tải lại hay gửi liên kết vẫn giữ. Trang JD của HR có năm tab (Thông tin JD / Duyệt đề mẫu / Câu hỏi của công ty, US-4.13 / Đề cử, US-5.3 / Phỏng vấn, US-5.4): `TabsList` có `max-w-full justify-start overflow-x-auto` để cuộn ngang ở 360 px thay vì tràn trang. Các mục bên trong một tab (Tổng quan / Câu hỏi (N) / Ma trận đề của tab "Ngân hàng câu hỏi", US-4.11) là `Tabs` lồng với `TabsList variant="line"` có `aria-label`, cũng `forceMount` + `data-[state=inactive]:hidden`, mục đang mở trong `?section=`; mục tự tải dữ liệu chỉ mount lần đầu khi được mở. **Đã sửa:** `pointer-coarse:` 44 px cho `TabsList` ngang |
| `radio-group` | Chọn một mục trong danh sách tìm được (kỹ năng đích khi gộp, US-2.5); phương án của câu trắc nghiệm (phòng thi, US-4.3: nút chọn đứng trước chữ cái A, B, C… theo thứ tự hiển thị, thẻ có `pointer-coarse:min-h-11`, nút "Bỏ chọn" `ghost`) | Mỗi mục là thẻ lựa chọn `FieldLabel` > `Field orientation="horizontal"` > `FieldContent` + `RadioGroupItem`; cả nhóm nằm trong `FieldSet` + `FieldLegend`. Dùng thay combobox của shadcn (cần `@base-ui/react`, ngoài stack). Chọn nhiều mục (kỹ năng kéo theo, US-2.7) thì dùng mẫu gợi ý ngay dưới ô nhập của `SkillInput` (`role="combobox"` + `listbox`); mục đã chọn là danh sách, mỗi dòng có nút icon "Bỏ" |
| `popover`, `calendar` | Chọn ngày (`react-day-picker`); danh sách thông báo của chuông trên desktop (US-1.7) | Chuông: `Popover` từ `md` trở lên, `Sheet side="bottom"` dưới `md` (§5 mục 7), cùng một `NotificationList`. Chọn ngày: `locale={vi}` của date-fns; giờ nhập bằng `Input type="time"` cạnh nút chọn ngày. **Đã sửa:** `calendar` thêm `pointer-coarse:[--cell-size:--spacing(11)]` cho ô ngày 44 px |
| `textarea` | Lý do, ghi chú nhiều dòng | Luôn nằm trong `Field` |
| `select` | Chọn một giá trị trong danh sách ngắn (hình thức làm việc, đợt) | Trong form thì nằm trong `Field`, `SelectTrigger` có `id` khớp `FieldLabel` và `aria-invalid`. Dùng làm bộ lọc thì có `aria-label`. Danh sách dài chia nhóm bằng `SelectGroup` + `SelectLabel` (họ kỹ năng theo vùng). Radix không nhận giá trị rỗng, nên "không chọn" hay "tất cả" dùng một giá trị riêng (`NONE`, `ALL`). Mục có dòng phụ (trạng thái CV của từng đợt ở màn Hồ sơ, US-1.8): con của `SelectItem` là một cột gồm tên `break-words` và dòng phụ `text-xs text-muted-foreground`, `textValue` là tên; trigger không lặp hai dòng mà dùng children của `SelectValue`: tên `truncate`, phần phụ `shrink-0`. **Đã sửa:** `pointer-coarse:` 44 px cho `SelectTrigger` cỡ `default` và cho `SelectItem` |
| `progress` | Tiến độ tải file lên (CV); độ phủ theo lĩnh vực của JD (US-3.3) | Luôn có `aria-label` và câu phần trăm bên cạnh (§11: không chỉ dùng màu). Tiến độ lấy từ `postFormWithProgress` (`src/shared/api/upload.ts`, XHR). **Đã sửa:** truyền `value` vào `Root` để Radix đặt `aria-valuenow` |
| `chart` | Biểu đồ (Recharts): radar bản đồ năng lực trong hồ sơ đề cử của HR (US-5.3, `features/hr/nominations/skill-radar.tsx`); "Sinh viên qua từng bước" (phễu) của dashboard đợt (US-6.1, `features/center/dashboard/funnel-chart.tsx`: cột ngang, mỗi bậc một cột, tên bậc canh trái thành một cột, nhãn số ở cuối cột; bên cạnh (từ `xl`, dưới thì xếp dưới) là bảng Bước / Sinh viên / So với bước trước, số canh phải `tabular-nums`) | Thêm ở US-5.3 (`recharts` 3.8.0 ghim chính xác). **Đã sửa:** đầu file tắt 5 luật lint kiểu vì Recharts khai payload là `any`; mã giữ như sinh ra. Màu qua `ChartConfig` bằng token (`var(--primary)`), không dùng màu thô. Biểu đồ `aria-hidden`; luôn có danh sách giá trị bằng chữ bên dưới (§11). Radar chỉ vẽ khi có ≥ 3 trục; component chứa Recharts tải lười (`lazy`) để không vào bundle chính |
| `collapsible` | Danh sách dài mà mỗi mục mở ra xem đủ (câu của ngân hàng, US-4.11) | Thêm ở US-4.11, không sửa. Mỗi mục là `Collapsible asChild` bọc `Card size="sm"`: `CollapsibleTrigger` là cả phần đầu thẻ (icon `ChevronRight` xoay 90° khi mở, đề `line-clamp-2` khi đóng, badge trạng thái), có `focus-visible:ring-*` và `pointer-coarse:min-h-11`; `CollapsibleContent` chứa `CardContent` và `CardFooter` nên phần nặng (hộp thoại, form) chỉ mount khi mở. Phần hiện nội dung câu cho cán bộ dùng chung `QuestionBody` (`features/jds/question-review/question-body.tsx`) với màn duyệt đề mẫu |

**Form sửa một phần theo giai đoạn** (đợt đã mở, US-1.10, `features/center/campaigns/running-campaign-form.tsx`): mục còn sửa được là ô nhập như form nháp; mục đã khóa giữ đúng chỗ trong lưới nhưng thành chữ: `Field` có `aria-labelledby` tới `FieldTitle` (tên), giá trị `text-sm font-medium tabular-nums`, `FieldDescription` nói vì sao ("Đã dùng từ giai đoạn …"). Không dùng ô `disabled` cho giá trị cần đọc (mờ, không focus được); mốc đã qua vẫn là ô `disabled` như trước. Danh sách chỉ được thêm (khóa, ngành): giá trị cũ là `Badge secondary` không có nút xóa, giá trị mới là nút xóa như form nháp. Một ô lý do chung và một nút lưu ở cuối form. Hành động không hoàn tác được của cả trang (hủy, xóa đợt) nằm trong `Card` riêng ở cuối trang, mỗi hành động một dòng: tên, câu mô tả khi nào dùng, nút `outline` mở `AlertDialog` có nút xác nhận `destructive`.

**Danh sách sắp xếp được** (dnd-kit, ngoài shadcn; danh sách nguyện vọng, US-3.3, mẫu ở `features/student/preferences/preference-list.tsx`): kéo bằng tay nắm là `Button` `size="icon"` có `touch-none` và `aria-label`; luôn có thêm nút lên, xuống, bỏ (`size="icon"`, 44 px khi cảm ứng) để không bắt buộc kéo. Cảm biến `MouseSensor` (khoảng cách) + `TouchSensor` (giữ ngắn, để cuộn trang không thành kéo) + `KeyboardSensor`; thông báo cho trình đọc màn hình bằng tiếng Việt qua `accessibility` của `DndContext` (§9). Có thay đổi chưa lưu thì hiện badge "Chưa lưu" và hỏi trước khi rời trang (`useBlocker` + `beforeunload`).

**Nhóm trong một danh sách cập nhật qua SSE** (tab "JD của đợt", US-3.7, thay hai nhóm theo mức cạnh tranh của US-3.4): mỗi doanh nghiệp một nhóm, tiêu đề nhóm (`h3` tên doanh nghiệp + số JD) nằm ngang hàng với các thẻ (`h4`) trong cùng một mảng có `key`, không bọc thẻ. Nhờ vậy thẻ rời khỏi bộ lọc khi có sự kiện thì các thẻ khác chỉ di chuyển, không mount lại, và `Sheet` đang mở không tự đóng. Trên danh sách là ô tìm (`Input type="search"` trong `Field`, nhãn `sr-only`, không phân biệt dấu) và `Select` bộ lọc có `aria-label` (Tất cả JD / Gợi ý cho bạn / Phù hợp – ít cạnh tranh); không có JD nào khớp thì hiện `Empty` có nút "Xem tất cả JD". Chọn JD không có nhãn gợi ý thì hỏi lại bằng `ConfirmActionDialog` nêu hệ quả (nút "Vẫn chọn").

## 7. Bốn trạng thái của mọi màn

Mỗi màn (và mỗi khối tự tải dữ liệu) có đủ bốn trạng thái. Design spec của story liệt kê bảng màn × trạng thái.

| Trạng thái | Cách hiển thị |
|---|---|
| **Đang tải** | `Skeleton` cùng hình dạng với nội dung thật (dòng, thẻ, bảng). Cả trang chưa có gì để vẽ (khôi phục phiên) thì dùng `Spinner` giữa màn. Không để màn trắng |
| **Rỗng** | `Empty` gồm `EmptyHeader` (`EmptyMedia variant="icon"` + `EmptyTitle` + `EmptyDescription`), có `EmptyContent` với hành động tiếp theo nếu có |
| **Lỗi** | `Alert variant="destructive"`: tiêu đề nói chuyện gì xảy ra, mô tả nói người dùng làm gì tiếp, kèm nút "Thử lại" nếu gọi lại được. Lỗi API đổi sang chữ bằng `apiErrorMessage()` (`src/shared/api/errors.ts`), không hiện `code` hay thông điệp tiếng Anh của server |
| **Có dữ liệu** | Nội dung thật |

- Thông báo sau hành động (lưu, gửi) dùng `toast()` của sonner. Lỗi của form thì hiện trong form (§8), không chỉ trong toast.
- `401` được client tự xử lý (refresh một lần, rồi về `/login`). `403` và `404` hiện như trạng thái lỗi, không lộ bản ghi có tồn tại hay không.

## 8. Form

- React Hook Form + `zodResolver(<schema trong packages/shared/schemas>)`. API validate bằng chính schema đó (AGENTS › Nguyên tắc 14).
- Bố cục: `FieldGroup` > `Field` > `FieldLabel` + `Input` + `FieldDescription`/`FieldError`.
- **Lỗi trường:** `data-invalid` trên `Field`, `aria-invalid` trên ô nhập, câu lỗi trong `FieldError` (`role="alert"`). Hiện lỗi sau khi người dùng rời ô hoặc bấm gửi, không hiện khi đang gõ lần đầu.
- **Lỗi cả form** (lỗi từ server): `Alert variant="destructive"` ở đầu form.
- **Đang gửi:** nút gửi `disabled` và có `Spinner`; các ô nhập vẫn hiện giá trị.
- Form mà ô nhập không trùng hình dạng với body của API (ma trận đề, US-4.1: ma trận số câu, còn API nhận danh sách ô) dùng resolver tự viết: dựng body từ giá trị form, chạy cùng schema dùng chung, rồi đặt từng lỗi về ô nhập tương ứng (`blueprintResolver` ở `features/center/question-bank/blueprint-form-values.ts`). Lỗi 400 của server đi cùng đường đó.
- **Form chấm theo tiêu chí** (chấm tay, US-4.5; phúc khảo, US-4.6): một `Input type="number" inputMode="numeric"` cho mỗi tiêu chí rubric, nhãn "Tiêu chí n: …", mô tả "Tối đa m điểm"; resolver là `manualGradeFormSchemaFor(rubric)` của `packages/shared`, cùng luật với API. Không có ô nhập tổng: dòng "Tổng: x / y điểm" (`tabular-nums`, `aria-live="polite"`) chỉ để hiển thị và không mang lỗi ([LESSONS §26](docs/LESSONS.md)). Nút "Lưu điểm" kiểm form rồi mở `AlertDialog` nêu tổng điểm; lỗi 400 của server về đúng ô (`criteria.N.points`).
- Ô nhập có `autoComplete` đúng chuẩn (`email`, `current-password`, `new-password`). Ô đầu tiên có `autoFocus` khi form là nội dung chính của trang.

## 9. Chuỗi tiếng Việt

- Mọi chuỗi giao diện bằng tiếng Việt có dấu, viết trực tiếp trong component. Thông điệp lỗi của schema dùng chung nằm trong `packages/shared/schemas`.
- **Kiểu viết hoa câu:** chỉ viết hoa chữ đầu câu và tên riêng ("Đăng nhập", "Tin tuyển dụng", không viết "Tin Tuyển Dụng").
- **Xưng hô:** trung tính, lịch sự, không xưng "bạn/tôi" trong nhãn. Câu hướng dẫn dùng câu mệnh lệnh nhẹ ("Nhập email trường cấp").
- **Nút:** động từ + tân ngữ ngắn ("Lưu nguyện vọng", "Gửi bài", "Hủy"). Không dùng "OK", "Submit".
- **Thông báo lỗi:** nói chuyện gì xảy ra và cách xử lý ("Email hoặc mật khẩu không đúng. Kiểm tra lại rồi thử lần nữa."). Không đổ lỗi, không dùng dấu chấm than, không hiện mã kỹ thuật.
- **Thuật ngữ** giữ như nghiệp vụ dùng: CV, JD, HR, GPA, nguyện vọng (NV1…), đợt thực tập, đề cử, phỏng vấn. Không dịch tên vai trò trong code (`STUDENT`…) ra giao diện; dùng "Sinh viên", "Doanh nghiệp (HR)", "Cán bộ Trung tâm", "Quản trị".
- `index.html` có `lang="vi"`.

## 10. Ngày giờ và số

- Định dạng qua `src/lib/format.ts` (date-fns, locale `vi`). Không gọi `toLocaleString` hay `format` rời rạc trong component.

| Hàm | Ví dụ |
|---|---|
| `formatDate(d)` | `08/10/2026` |
| `formatDateTime(d)` | `08/10/2026 14:05` (24 giờ) |
| `formatRelative(d)` | `3 phút trước`, `2 ngày nữa` |
| `formatNumber(n, digits)` | `3,45` (dấu phẩy thập phân), `1.200` |
| `formatMinutes(m)` | `45 phút`, `1 giờ 30 phút` (thời lượng) |
| `formatCountdown(ms)` | `44:59`, `1:05:09` (đồng hồ đếm ngược, làm tròn lên) |

- API trả thời điểm dạng ISO 8601 UTC. Giao diện hiển thị theo múi giờ của trình duyệt; người dùng ở Việt Nam là `Asia/Ho_Chi_Minh`. Hạn chót (deadline) luôn hiện cả ngày lẫn giờ.

## 11. Tương phản và trợ năng

- Mục tiêu WCAG 2.2 AA:
  - chữ thường ≥ 4.5:1, chữ lớn (≥ 18.66 px đậm hoặc ≥ 24 px) ≥ 3:1;
  - viền ô nhập, viền focus và icon mang nghĩa ≥ 3:1 so với nền.
- Các cặp token đã tính theo công thức WCAG (oklch → sRGB):

| Cặp | Tương phản | Ghi chú |
|---|---|---|
| `foreground` / trắng | 19.8:1 | |
| `primary` / trắng (và trắng trên `primary`) | 6.8:1 | |
| `muted-foreground` / trắng | 6.0:1 | Preset là `oklch(0.556 0 0)` = 4.7:1, đã làm đậm |
| `muted-foreground` / `muted` | 5.5:1 | |
| `destructive` / trắng | 4.8:1 | Không đặt chữ `destructive` trên nền `muted` (4.4:1) |
| `input` (viền ô nhập) / trắng | 3.2:1 | Preset là `oklch(0.922 0 0)` = 1.3:1, đã làm đậm |
| `border` / trắng | 1.3:1 | Chỉ để trang trí; không dùng làm ranh giới duy nhất của phần tử tương tác |
| `foreground` / `primary` pha 10 %, 25 %, 45 % trên trắng | 16.9:1, 13.0:1, 8.9:1 | Ô heatmap (US-6.1); `muted-foreground` trên nền pha 45 % chỉ 2.9:1, không dùng |

- Token mới phải ghi mức tương phản vào bảng này trước khi dùng.
- Focus luôn thấy được (`focus-visible:ring-*` của primitive). Không xóa `outline` mà không thay bằng ring.
- Nút chỉ có icon có `aria-label` hoặc `sr-only`; `Sheet` và `Dialog` luôn có tiêu đề.
- Thứ tự tab theo thứ tự đọc. Mọi thao tác dùng được bằng bàn phím.
- Không chỉ dùng màu để truyền nghĩa: trạng thái có cả chữ hoặc icon.

## 12. Khung ba cổng

Một SPA, điều hướng theo vai trò (ARCH › *Frontend*, CONTEXT D25). Hàm `portalForRole` ở `packages/shared/schemas/portal.ts` ánh xạ vai trò → cổng. Route guard ở `apps/web/src/app/guards/`.

| Cổng | Vai trò | Khung | Điều hướng |
|---|---|---|---|
| `/sv` | `STUDENT` | `StudentLayout`: header (tên hệ thống + menu tài khoản) và nội dung chung một cột `max-w-7xl` ở mọi màn; từ `lg` các màn chia hai cột (§4) | Dưới `md`: thanh dưới cố định, tối đa 5 mục, icon + nhãn. Từ `md`: liên kết ngang trong header |
| `/hr` | `HR` | `PortalSidebarLayout`: `Sidebar` thu thành icon trên desktop; `SidebarInset` có header (nút thu gọn, tiêu đề trang, menu tài khoản) | Thanh bên; dưới `md` là `Sheet` |
| `/admin` | `CENTER`, `ADMIN` | Như `/hr` | Menu khác nhau theo vai trò |

- Menu của từng cổng khai trong `apps/web/src/app/navigation.ts`, mỗi mục có `roles`. Story thêm màn hình thì thêm mục ở đây và route trong `router.tsx`. Mục chưa có màn hiện trang "Sắp có" (`Empty`).
- Mở đường dẫn của cổng khác thì chuyển về cổng của mình. Chưa đăng nhập thì về `/login`, sau khi đăng nhập quay lại trang định mở nếu nó thuộc cổng của mình.
- Trang đăng nhập nằm ngoài ba cổng, là một `Card` `max-w-sm` giữa màn.
- **Phòng thi** (US-4.3) ở `/sv/exam/:sessionId`, nằm dưới `/sv` để đăng nhập lại giữa bài thì quay về đúng phòng, nhưng ngoài `StudentLayout`: `ExamLayout` (`features/exam/`) không có điều hướng của cổng, đầu trang dính chỉ có đồng hồ (`role="timer"`, `tabular-nums`, chữ `text-destructive` khi còn ≤ 5 phút, kèm toast lúc còn 5 và 1 phút), chỉ báo lưu (icon + chữ; chỉ đọc cho trình đọc màn hình khi lưu lỗi) và nút "Nộp bài". Một câu mỗi lần, câu đang xem nằm trong URL (`?q=`); lưới số câu theo phần, câu đã trả lời `default`, chưa trả lời `outline`, câu đang xem có viền `ring`. Rời phòng thi khi đang làm thì hỏi trước (`useBlocker`).
