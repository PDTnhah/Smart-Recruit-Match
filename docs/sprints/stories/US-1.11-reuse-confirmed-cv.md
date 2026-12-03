---
id: US-1.11
title: "Dùng lại CV đã xác nhận ở đợt trước"
epic: EPIC-1
status: review
priority: P1
points: 3
sprint: sprint-2026-W49
version_shipped: 0.42.0
prd_ref: [FR-6, FR-12]
arch_ref: [AD-4, AD-8]
depends_on: [US-1.6, US-2.6]
assignee: PDTnhah
commit: 88f2a0b
created: 2026-12-03
updated: 2026-12-03
---

## Goal

Sinh viên đã có CV được xác nhận ở một đợt có thể dùng lại CV đó khi nộp vào đợt khác: không phải tải file lên lại và CV Parser (LLM) không chạy lại. Bản dùng lại vào đợt mới ở *Chờ SV xác nhận*. SV xem lại, sửa nếu cần, rồi xác nhận như US-2.6.

## Background

Hiện mỗi dòng `cvs` gắn với một đợt ([CONTEXT D30](../../CONTEXT.md)). Nộp CV ở đợt mới thì `POST /api/cvs` tạo một dòng mới và phát `cv.submitted`, nên CV Parser chạy lại (một lượt gọi LLM, trích văn bản, embedding) dù file không đổi. SV phải chờ phân tích và sửa lại hồ sơ từ đầu.

Code đã có một cơ chế chép không gọi AI: "Sửa lại" ([CONTEXT D40](../../CONTEXT.md), `CvProfileService.reopen`, `CvRepository.insertReopened`). Nó chép `file_key`, `file_name`, `profile`, `profile_masked`, `pii` (bytea, không giải mã), `masked_text`, `analysis_source`/`model`/`prompt_version`, `hidden_text_flag` sang version n+1 ở `PENDING_CONFIRMATION`. Story này dùng cùng cách chép, nhưng đích là một đợt khác.

Các module khác đọc CV theo `cv_id` + `cv_version` của đợt (`match_results`, `cv_verifications`, đề cử, báo cáo), nên bản chép đi qua matching, test xác minh CV, HR duyệt và báo cáo như một CV tải lên. Matching không đọc embedding của CV (khớp kỹ năng bằng code theo danh mục, [CONTEXT D42](../../CONTEXT.md)), nên bản chép không cần embedding.

Người dùng chốt ngày 2026-12-03 ([CONTEXT D72](../../CONTEXT.md)): dùng lại từ đợt trước, không làm kho CV cá nhân không gắn đợt; bản chép chờ SV xác nhận lại.

**Lessons applied**: §15 (dừng compose trước `pnpm test`), §21 (`--testPathPatterns` cho file integration), §22 (các file integration dùng chung DB: kiểm đúng dòng của mình), §46 (không đổi đợt mặc định của `/sv/cv`; link mang `?campaign=`), §47 (file CRLF trong working tree: đổi về LF trước khi stage).

## Acceptance criteria

- [x] **AC-1** — **Given** SV đã đồng ý điều khoản hiện hành của đợt B (đợt ở `INTAKE`, trước `intake_end`) và có CV `CONFIRMED` ở đợt A ≠ B, **When** SV dùng lại CV đó cho đợt B, **Then** đợt B có một phiên bản `active` mới ở `PENDING_CONFIRMATION`. Phiên bản này chép từ CV nguồn đúng các cột mà "Sửa lại" chép. Không có job `CV_PARSE` nào được gửi, và CV nguồn không đổi.
- [x] **AC-2** — Danh sách CV dùng lại được cho đợt B gồm, với mỗi đợt khác B, phiên bản `CONFIRMED` mới nhất của chính SV, kể cả bản đã bị "Sửa lại" thay. Mỗi mục có tên đợt, phiên bản, tên file và thời điểm tạo, mới nhất trước. Id SV lấy từ token (Nguyên tắc 7).
- [x] **AC-3** — Đợt B đã có CV `active` thì bản dùng lại thay nó như một lần tải lên. Bản cũ mất `active` (audit `CV_SUPERSEDED`), bản mới có `version` = phiên bản lớn nhất của SV trong đợt B + 1 (BR-01). Hai lần nộp hoặc dùng lại đồng thời: lần thua nhận `409 CV_SUBMISSION_CONFLICT`.
- [x] **AC-4** — Bị từ chối thì không ghi gì. Kiểm theo thứ tự: đợt B SV không thấy (404) → đợt B không ở `INTAKE` hoặc đã qua `intake_end` (`409 CAMPAIGN_PHASE_MISMATCH`) → chưa đồng ý điều khoản hiện hành của đợt B (`403 CONSENT_REQUIRED`) → CV nguồn không có hoặc của SV khác (404) → CV nguồn không ở `CONFIRMED` hoặc thuộc chính đợt B (`409 CV_NOT_REUSABLE`).
- [x] **AC-5** — Audit `CV_REUSED` trên bản mới ghi `campaignId`, `version`, `fromCvId`, `fromCampaignId`, `fromVersion`, `status`. Không ghi tên file hay nội dung hồ sơ (NFR-2).
- [x] **AC-6** — Bản dùng lại được sửa và xác nhận đúng như US-2.6. Lưu nháp và xác nhận chuẩn hóa lại kỹ năng theo danh mục hiện tại và che PII lại. Chỉ sau khi SV xác nhận, CV mới vào matching của đợt B (BR-01).
- [ ] **AC-7** — Web: ở đợt đang nhận CV, sau khi SV đã đồng ý điều khoản và có ít nhất một CV dùng lại được, màn Hồ sơ có mục "Dùng lại CV đã xác nhận". SV chọn CV (tên đợt, phiên bản, tên file), mở được file gốc, rồi bấm "Dùng CV này". Đợt đã có CV thì hộp xác nhận nói rõ CV hiện tại sẽ bị thay. Xong thì màn hiện phần xem lại hồ sơ. Đợt mặc định của `/sv/cv` không đổi. Dùng tốt ở 360 px.

## Tasks

- [x] **TASK-1.11.1** — `packages/shared`: `ReuseCvRequestSchema` (`campaignId`, `sourceCvId`), kiểu `ReusableCv` cho danh sách, mã lỗi `CV_NOT_REUSABLE` (409).
- [x] **TASK-1.11.2** — `CvRepository`: `listReusable(studentId, excludeCampaignId)` (bản `CONFIRMED` mới nhất mỗi đợt, `DISTINCT ON (campaign_id)`), `insertCopy(tx, fromId, { campaignId, version })`. Viết `insertReopened` lại thành `insertCopy` với đợt của chính nó.
- [x] **TASK-1.11.3** — `CvService.reuse(user, body)` theo thứ tự kiểm của AC-4. Giao dịch gồm: kiểm pha lại, đọc CV nguồn, khóa CV `active` của đợt B, `deactivate` + audit, `insertCopy`, `transitionTo('PENDING_CONFIRMATION')`, audit `CV_REUSED`. Tách bước "thay CV đang dùng" (`supersedeActive`) dùng chung với `submit`; `reopen` ở `CvProfileService` giữ nguyên (phiên bản cũ đã khóa sẵn), chỉ đổi sang `insertCopy`. Thêm `STUDENT_AUDIT_ACTIONS.CV_REUSED`.
- [x] **TASK-1.11.4** — Route `GET /api/cvs/me/reusable?campaignId=` và `POST /api/cvs/reuse` (`201`, trả `Cv`), chỉ cho `STUDENT`.
- [x] **TASK-1.11.5** — Integration test, thêm vào `cv-profile.int-spec.ts`: `FR-6 BR-01 US-1.11` ca thành công (AC-1, AC-3: cột chép đúng, bản cũ của B mất `active`, không có message `CV_PARSE`, AC-5), ca CV nguồn của SV khác → 404, ca nguồn chưa `CONFIRMED` → 409 `CV_NOT_REUSABLE`. Pha và đồng ý dùng chung hàm kiểm với lần nộp, đã có test.
- [x] **TASK-1.11.6** — Web (`features/student/profile/`): hook `useReusableCvs`, `useReuseCv`; thẻ `cv-reuse-card.tsx` cạnh `CvUploadCard`, `AlertDialog` khi thay CV, invalidate `profileKeys` khi xong. Đọc `DESIGN.md` trước, ghi `Design applied:`.
- [x] **TASK-1.11.7** — Tài liệu: ARCH › luồng nộp CV (đoạn sau sơ đồ) và bảng API của SV; EPIC-1 *FR Coverage* (xong ở phiên 2); VERSION 0.42.0 + CHANGELOG (phiên 3, sau `/code-review`).
- [ ] **TASK-1.11.8** — Kiểm tay (người dùng, trên compose): dùng lại CV của đợt cũ ở đợt mới, đợt chưa có CV và đợt đã có CV, ở 360 / 768 / 1024 px; trên RabbitMQ không có job `ai.cv.parse` mới.

## Dev notes

- **Không gửi `cv.submitted`.** Listener `CV_ANALYSIS_SETTLED` của module `notification` cũng không chạy, vì kết quả có ngay trong response. Nhắc hạn nộp CV bỏ qua SV này như mọi CV `active` (`studentIdsWithActiveCv`).
- **Nguồn chỉ là `CONFIRMED`.** Trạng thái này không có cạnh đi ra (`cvMachine`), nên đọc CV nguồn trong giao dịch là đủ, không cần khóa. Đợt nguồn ở trạng thái nào cũng được (kể cả `CLOSED`, `CANCELLED`), miễn dòng còn đó. Khi có job xóa dữ liệu hết hạn (NFR-2), dòng đã xóa tự biến khỏi danh sách.
- **Tên đợt** cho danh sách lấy qua `CampaignService` (hoặc web ghép từ `useCampaigns`), không join bảng `campaigns` trong `CvRepository` (Nguyên tắc 13).
- **Đồng ý điều khoản** chỉ kiểm cho đợt B. Bản chép mang `pii` sang đợt B, nên đợt B cần đồng ý như lần tải lên và như "Sửa lại" (D40).
- **Chữ ẩn:** `hidden_text_flag` được chép, nên danh sách cần chú ý của Trung tâm (`GET /api/cvs?attention=true`) hiện cả bản chép. Đúng, vì cùng một file.
- **Embedding:** CV Parser lưu embedding hồ sơ theo (`cv_id`, `version`); bản chép không có. Hiện chưa có chỗ nào đọc embedding `owner_type = 'cv'`. Story sau cần thì tính từ `profile_masked`, như D40 đã ghi cho US-3.2.
- **Xóa file khi hết hạn lưu:** một `file_key` nay có thể được dòng của nhiều đợt tham chiếu. Chỉ xóa object khi không còn dòng nào trỏ tới (mở rộng lưu ý của D40).
- **Không thêm vào audit** tên file hay nội dung hồ sơ, như `CV_SUBMITTED`.
- **Route:** `POST /api/cvs/reuse` trả `201` (không phải `202` như tải lên), vì phiên bản được tạo xong ngay, không chờ job. Web sinh lại kiểu bằng `pnpm api:sync`.
- **Web:** thẻ ẩn khi đang tải, lỗi hoặc không có CV dùng lại được; tải CV lên vẫn là đường chính. Mặc định chọn CV mới nhất. Chỉ hỏi lại (`ConfirmActionDialog`, `Sheet` dưới `md`) khi đợt đã có CV.

## Verification commands

```bash
pnpm typecheck && pnpm lint && pnpm depcruise
pnpm --filter @srm/api exec jest --testPathPatterns 'test/integration/(cv-profile|cv-upload|cv-active-constraint)' --selectProjects integration
pnpm --filter @srm/api test:unit
```

## Changelog entry

### Added
- Sinh viên dùng lại CV đã xác nhận ở đợt khác khi nộp vào đợt đang nhận CV: hệ thống chép file và hồ sơ đã phân tích sang đợt mới, không chạy lại CV Parser. SV xác nhận lại trước khi CV được chấm (US-1.11, [CONTEXT D72](CONTEXT.md)).

**Commit**: `88f2a0b`

## Implementation notes

**Phiên 1 (2026-12-03): Plan.** Người dùng chọn "dùng lại từ đợt trước" thay vì kho CV cá nhân, và chọn bản chép chờ xác nhận lại. Nhánh `us-1.11` từ `dev` `36f2b06`.

**Phiên 2 (2026-12-03): Execute + Self-verify**, cùng phiên với Plan theo yêu cầu người dùng. TASK-1.11.1 → 1.11.6 xong, TASK-1.11.7 xong phần ARCH, EPIC. Hai ca integration mới trong `cv-profile.int-spec.ts` xanh cùng `cv-upload`, `cv-active-constraint` (24/24). Typecheck, lint, depcruise sạch; cả bộ `pnpm test` (đã dừng compose) xanh 151/151 suite, 1216 test. Còn lại: `/code-review`, VERSION + CHANGELOG, kiểm tay (TASK-1.11.8), AC-7 chờ kiểm tay.

**Design applied**: DESIGN.md §5 (checklist 360 px: nút `w-full` dưới `sm`, `break-words` cho tên đợt và tên file, thẻ chọn `pointer-coarse:min-h-11`), §6 `radio-group` (`FieldSet` + `FieldLegend`, mỗi mục `FieldLabel` > `Field orientation="horizontal"`), `alert-dialog` qua `ConfirmActionDialog` (`Sheet side="bottom"` trên điện thoại), §7 (lỗi API bằng `apiErrorMessage`, `toast` sau khi xong), §9 (nút "Dùng CV này", xưng hô trung tính).

**Phiên 3 (2026-12-03): Review + Doc/Version gate + Commit.** `/code-review` low trên phần code của diff: không có điểm nào. VERSION 0.42.0, CHANGELOG, story `review`. Còn chờ người dùng: TASK-1.11.8 và AC-7 (kiểm tay trên compose).

Lessons: none new — story làm theo mẫu sẵn có ("Sửa lại" của D40, `supersedeActive` tách từ `submit`), không gặp bẫy mới.

## Files modified

Phiên 1: story, CONTEXT (D72), PRD (FR-6, GĐ2, bảng story), EPIC-1, AGENTS.md (số story).

Phiên 2: `packages/shared/schemas/` (`cv.ts`, `errors.ts`); `apps/api/src/modules/student/` (`application/cv.service.ts`, `cv-profile.service.ts`, `infrastructure/cv.repository.ts`, `api/`, `domain/audit-actions.ts`), `apps/api/src/common/errors/`; `apps/api/test/integration/cv-profile.int-spec.ts`; `apps/web/src/features/student/profile/` (`api.ts`, `cv-reuse-card.tsx`, `cv-page.tsx`), `apps/web/src/shared/api/` (`errors.ts`, `openapi.json`, `schema.d.ts`); ARCH, EPIC-1.

Phiên 3: VERSION, `package.json` (gốc, api, web, shared), CHANGELOG, PRD và EPIC-1 (trạng thái story), STATUS; sprint W49 mới (`story-lint` chặn story mới trong W47 đã qua ngày kết thúc, người dùng chọn mở W49), `CLAUDE.md` `active_sprint`, `docs/sprints/README.md`.

## Cross-references

- [PRD FR-6, FR-12, BR-01](../../PRD.md#functional-requirements) · [EPIC-1](../epics/EPIC-1.md) · [CONTEXT D30, D40, D42, D72](../../CONTEXT.md)
- [US-1.6 Đồng ý xử lý dữ liệu và nộp CV](US-1.6-data-consent-and-cv-upload.md) · [US-2.6 SV xác nhận hồ sơ năng lực](US-2.6-student-profile-confirmation.md)
- [Sprint W49](../sprint-2026-W49.md)
