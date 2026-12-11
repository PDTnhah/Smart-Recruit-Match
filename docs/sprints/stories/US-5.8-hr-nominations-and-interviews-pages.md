---
id: US-5.8
title: "Màn Ứng viên được đề cử và Phỏng vấn của HR, chọn theo đợt"
epic: EPIC-5
status: done
priority: P1
points: 8
sprint: sprint-2026-W50
version_shipped: 0.45.0
prd_ref: [FR-28, FR-29, FR-30, FR-31]
arch_ref: [AD-4]
depends_on: [US-5.3, US-5.4]
assignee: PDTnhah
commit: null
created: 2026-12-10
updated: 2026-12-11
---

## Goal

HR mở mục "Ứng viên được đề cử" và "Phỏng vấn" trên menu cổng doanh nghiệp và thấy mọi JD của công ty trong một đợt đã chọn, không phải mở từng JD. HR duyệt đề cử, xếp lịch, nhập kết quả ngay trên hai màn này.

## Background

US-5.3 và US-5.4 đặt danh sách đề cử và phỏng vấn ở tab "Đề cử", "Phỏng vấn" trong trang chi tiết từng JD (`/hr/job-descriptions/:id?tab=`). Menu của cổng HR vẫn còn hai mục `nominations`, `interviews` từ lúc dựng khung ([navigation.ts](../../../apps/web/src/app/navigation.ts)). Hai mục không có route nên rơi vào `ComingSoonPage` ("Chức năng đang được xây dựng"). Ngày 2026-12-10, khi test tay đợt tháng 12, người dùng muốn hai mục này thành màn thật, có chỗ chọn đợt ([CONTEXT D76](../../CONTEXT.md)).

API hiện có chỉ theo JD: `GET /api/jds/:id/nominations` (module `review`), `GET /api/jds/:id/interviews` (module `interview`). Hồ sơ chi tiết (`NominationSheet`), hộp thoại quyết định (`decision-dialogs.tsx`), hộp thoại phỏng vấn (`interview-dialogs.tsx`) đã có ở `apps/web/src/features/hr/`.

**Lessons applied**: §46 (link thông báo và đổi mặc định của màn: giữ `?campaign=`), §45 (`keepPreviousData` giữ dữ liệu của bộ lọc khác), §25 (form gửi `row_version` của lúc mở), §22 (integration test dùng chung DB: lọc theo đợt và công ty của test), §15, §21, §47.

## Acceptance criteria

- [x] **AC-1** — `GET /api/hr/nominations?campaignId=` (HR): mọi đề cử của các vòng đã công bố thuộc JD của công ty người gọi trong đợt đó. Mỗi dòng có các trường của `NominationListItem` cùng `jd: { jdId, title, quota }`. Kèm `jds[]` (mỗi JD: số đề cử, số đã mời / chỉ tiêu, hạn duyệt gần nhất) và đếm theo trạng thái. Đợt không có JD của công ty: danh sách rỗng, không lộ đợt có tồn tại hay không. Thứ tự: hạn duyệt tăng dần, rồi S_final giảm dần.
- [x] **AC-2** — `GET /api/hr/interviews?campaignId=` (HR): mọi đề cử HR đã mời của các JD đó, mỗi dòng như một dòng của `JdInterviewList` cùng `jd`, kèm `slots` của từng JD. Thứ tự: lịch phỏng vấn sắp tới trước (theo giờ), rồi dòng chưa xếp lịch, rồi dòng đã có kết quả.
- [x] **AC-3** — `GET /api/hr/campaigns` (HR): các đợt có JD của công ty, trừ đợt đã hủy (US-1.10 AC-7). Mỗi đợt có `id`, `name`, `status`, `hasPublishedRound`; đợt mới nhất trước.
- [x] **AC-4** — Phân quyền (Nguyên tắc 7, BR-11): HR công ty khác gọi hai route của AC-1, AC-2 với cùng `campaignId` không thấy dòng nào của công ty này. Vai trò khác HR nhận `403`. Mọi thao tác trên màn đi qua route sẵn có (quyết định, yêu cầu bổ sung, xếp lịch, kết quả), nên vẫn kiểm quyền theo JD như cũ.
- [x] **AC-5** — Web `/hr/nominations` ("Ứng viên được đề cử"): ô chọn đợt (mặc định theo AC-7, giữ trong `?campaign=`), thẻ tóm tắt (chờ duyệt, sắp hết hạn trong 1 ngày làm việc, quá hạn, đã mời / tổng chỉ tiêu), bộ lọc JD và trạng thái, ô tìm theo mã hoặc tên SV. Bảng: SV, JD, vòng, S_cv, S_test, S_final, trạng thái, hạn duyệt (tô màu khi sắp hết hoặc quá hạn). Bấm dòng mở `NominationSheet` sẵn có, quyết định ngay ở đó. Link "Yêu cầu bổ sung" theo từng JD.
- [x] **AC-6** — Web `/hr/interviews` ("Phỏng vấn"): ô chọn đợt như AC-5; thẻ tóm tắt (phỏng vấn hôm nay, sắp tới, chưa xếp lịch, chờ nhập kết quả, lời mời chờ SV trả lời); bộ lọc JD và nhóm (Chưa xếp lịch / Sắp tới / Chờ kết quả / Đã có kết quả); bảng theo thứ tự AC-2 với giờ, hình thức, địa điểm hoặc link, xác nhận của SV, yêu cầu đổi lịch, kết quả, lời mời. Nút xếp lịch, đổi lịch, nhập kết quả mở hộp thoại sẵn có. Suất của từng JD (đã nhận / chờ trả lời / dự bị / chỉ tiêu) ở đầu màn khi lọc một JD.
- [x] **AC-7** — Đợt mặc định: `?campaign=` nếu có và hợp lệ; không thì đợt mới nhất có vòng đã công bố; không có thì đợt mới nhất của AC-3. Không có đợt nào: trạng thái rỗng giải thích "Chưa có đợt nào có JD của công ty". Link thông báo `NOMINATIONS_PUBLISHED`, `INTERVIEW_RESCHEDULE_REQUESTED`, `OFFER_ANSWERED` của HR mở đúng màn và đúng đợt.
- [x] **AC-8** — Hai mục menu không còn rơi vào `ComingSoonPage`. Dùng tốt ở 768 và 1024 px; ở điện thoại bảng chuyển thành danh sách thẻ. Chuỗi tiếng Việt. Story ghi `Design applied:`.

## Tasks

- [x] **TASK-5.8.1** — `packages/shared`: `HrCampaignListSchema`, `HrNominationListSchema` (dòng = `NominationListItem` + `jd`, `jds[]`, đếm), `HrInterviewListSchema` (AC: 1, 2, 3)
- [x] **TASK-5.8.2** — `company`: `JdService.listOfCompanyInCampaign(companyId, campaignId)` và các đợt có JD của công ty (đọc tên, trạng thái qua `CampaignService`) (AC: 1, 2, 3)
- [x] **TASK-5.8.3** — `review`: `NominationReviewService.listOfCompany(user, campaignId)` dùng lại phần dựng dòng của `jds/:id/nominations` cho nhiều JD, một truy vấn cho cả đợt (`NominationService` của `allocation`), hạn qua `ReviewDeadlineService.deadlinesOf`; route `GET /api/hr/nominations`, `GET /api/hr/campaigns` (AC: 1, 3, 4)
- [x] **TASK-5.8.4** — `interview`: `InterviewQueryService.listOfCompany(user, campaignId)` dùng lại dựng dòng của `jds/:id/interviews`, `slotCounts` theo JD; route `GET /api/hr/interviews` (AC: 2, 4)
- [x] **TASK-5.8.5** — Integration test, thêm vào `nomination-review` và file `interview` sẵn có: HR thấy đề cử, phỏng vấn của mọi JD công ty mình trong đợt; HR công ty khác không thấy; vai trò khác `403` (AC: 1, 2, 4)
- [x] **TASK-5.8.6** — Web `features/hr/campaign-picker.tsx` + `useHrCampaigns`, hàm chọn đợt mặc định (AC-7); `pnpm api:sync` (AC: 3, 7)
- [x] **TASK-5.8.7** — Web `features/hr/nominations/nominations-page.tsx`: thẻ, bộ lọc, bảng (TanStack Table), dùng lại `NominationSheet`, `decision-dialogs`; route `/hr/nominations`. Đọc `DESIGN.md` trước (AC: 5, 8)
- [x] **TASK-5.8.8** — Web `features/hr/interviews/interviews-page.tsx`: thẻ, nhóm, bảng, dùng lại `interview-dialogs`; route `/hr/interviews` (AC: 6, 8)
- [x] **TASK-5.8.9** — Link thông báo của HR sang hai màn mới, giữ `?campaign=` (AC: 7)
- [x] **TASK-5.8.10** — Tài liệu: ARCH (route API của HR); EPIC-5; VERSION + CHANGELOG (phiên 3)
- [ ] **TASK-5.8.11** — Kiểm tay (người dùng, trên compose): HR `hr.alpha@srm.local` ở đợt tháng 12 (đợt 9), đổi đợt, lọc, mời phỏng vấn, xếp lịch, nhập kết quả; 768 / 1024 px và điện thoại

## Dev notes

- **Người dùng chốt cả bốn điểm theo đề xuất (2026-12-10):**
  1. Bố cục: một bảng phẳng có cột JD và bộ lọc JD, không nhóm theo JD. Lý do: HR ít JD mỗi đợt, cần thấy hạn duyệt của cả công ty một lượt.
  2. Lọc JD, trạng thái, tìm kiếm làm ở client; API chỉ lọc theo đợt. Một công ty mỗi đợt có tối đa vài chục đề cử (chỉ tiêu × số vòng), không cần phân trang.
  3. Không thêm lịch dạng tháng/tuần (sẽ cần thư viện mới); màn Phỏng vấn là bảng sắp theo giờ, có nhóm "Hôm nay / Sắp tới".
  4. Giữ nguyên tab "Đề cử", "Phỏng vấn" trong trang JD (vẫn hữu ích khi đang xem một JD); hai màn mới dùng chung component.
- Nguyên tắc 13: `review` và `interview` không đọc bảng `job_descriptions`, `campaigns`; danh sách JD của công ty lấy qua `JdService`, tên và trạng thái đợt qua `CampaignService`.
- Mục "Tổng quan" của cổng HR vẫn là trang chào; ngoài phạm vi story này.

## Implementation notes

**Design applied**: DESIGN.md §6 (bảng, badge có chữ và icon, select đợt như dashboard Trung tâm), §7 (bốn trạng thái tải / lỗi / rỗng / không khớp bộ lọc), §5 mục 4 (dưới `md` bảng thành danh sách thẻ), §12 (route tĩnh của cổng `/hr` thay `:section`).

Khác chữ của AC, theo chốt 2 ở *Dev notes* (lọc, đếm ở client):

- AC-1: API trả `jds[]` gồm `quota`, `invitedCount`, `supplement` (để nút "Yêu cầu bổ sung" dùng lại `SupplementButton`); số theo trạng thái, sắp hết hạn, quá hạn do web đếm trên `items`. "Sắp hết hạn" là 24 giờ, không phải 1 ngày làm việc.
- AC-2: API giữ thứ tự S_final của từng JD; nhóm (Chờ nhập kết quả → Sắp tới → Chưa xếp lịch → Đã có kết quả) và thứ tự theo giờ làm ở web (`groupOf`, `ordered` trong `interviews-page.tsx`). Lịch đã qua giờ mà chưa có kết quả thành nhóm "Chờ nhập kết quả", đứng đầu.
- AC-3: lọc đợt nháp, đã hủy nhờ `CampaignService.list` (`canSeeCampaign` của HR); "có JD của công ty" lấy từ `JdService.list(user, {})`. TASK-5.8.2 không cần hàm mới ở `company`: `JdService.list(user, { campaignId })` đã giới hạn theo công ty.
- AC-7: thông báo `INTERVIEW_SCHEDULED` / `INTERVIEW_RESCHEDULE_REQUESTED` không có `campaignId` trong payload, nên vẫn mở tab "Phỏng vấn" của JD. `NOMINATIONS_PUBLISHED`, `HR_REVIEW_DUE_SOON`, `HR_REVIEW_OVERDUE`, `OFFER_ANSWERED` của HR mở màn mới với `?campaign=&jd=`.

Cấu trúc web: phần chung của hai màn ở `features/hr/overview/` (`campaigns.ts` cho hook và đợt mặc định, `campaign-select.tsx`, `overview-parts.tsx` cho khung trang, thẻ số, bộ lọc). Hook mutation của đề cử và phỏng vấn bỏ tham số `jdId`; sau thao tác thì invalidate cả hai họ query (`nominationKeys.all`, `interviewKeys.all`), nên tab trong trang JD và màn tổng hợp cùng làm mới. `searchKey` (bỏ dấu) chuyển sang `lib/search.ts`, dùng chung với màn Nguyện vọng.

Kiểm: `pnpm typecheck`, `pnpm lint`, `pnpm --filter @srm/web build`, `pnpm depcruise` sạch; integration `nomination-review` (10) và `interview` (12) xanh. Đã dựng lại `api` + `nginx` trên compose và gọi thử ba route với `hr.alpha` (đợt 9: 6 đề cử, 2 JD) và `hr.hungthinh` (5 đề cử, chỉ JD của mình). Review (2026-12-11): không có lỗi nghiêm trọng; sửa `now` của hai màn từ lúc mount sang `dataUpdatedAt` của query, để hàng quá hạn và lịch đã qua giờ tự chuyển nhóm khi refetch. Cả bộ `pnpm test` (người dùng chạy): 1 ca đỏ ở `route-guards` (Q5 liệt kê đủ route của HR), đã thêm ba route `hr/*` vào danh sách kèm lý do; chạy lại file đó xanh. Còn TASK-5.8.11 (người dùng kiểm tay).

Lessons: none new — làm theo mẫu sẵn có (route đọc qua service đã export, `?campaign=` theo LESSONS §46); lỗi lint fast-refresh khi export hook cùng component đã có luật ESLint bắt.
