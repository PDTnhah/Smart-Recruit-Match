import type { EmailNotificationType } from '@srm/shared';

// Email templates in Vietnamese (Handlebars, ARCHITECTURE › Thư viện chính). Kept as TS strings
// rather than .hbs files: tsc does not copy .hbs into dist (CONTEXT D31, same reason as
// packages/shared/consent/terms-v1.ts). `{{ }}` escapes HTML, so names typed by users are safe.
// Context fields are built by EmailRenderer; every field below must exist (strict mode).

export interface EmailTemplate {
  subject: string;
  /** Body inside the layout; `text` is the plain-text alternative. */
  html: string;
  text: string;
}

/** Wraps every HTML body. Inline styles only: many mail clients drop <style>. */
export const HTML_LAYOUT = `<!doctype html>
<html lang="vi">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{{subject}}</title></head>
<body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:8px;">
<tr><td style="padding:24px;font-size:15px;line-height:1.6;">
{{{body}}}
<p style="margin:24px 0 0;font-size:13px;color:#71717a;">Email này được gửi tự động từ hệ thống Smart Recruit Match của Trung tâm quan hệ doanh nghiệp. Vui lòng không trả lời email này.</p>
</td></tr>
</table>
</body>
</html>`;

const button = (label: string) =>
  `<p style="margin:24px 0;"><a href="{{link}}" style="display:inline-block;padding:10px 20px;background:#18181b;color:#ffffff;text-decoration:none;border-radius:6px;">${label}</a></p>
<p style="margin:0;font-size:13px;color:#71717a;">Nếu nút không mở được, sao chép đường dẫn sau vào trình duyệt: {{link}}</p>`;

const TEXT_FOOTER = `
--
Email này được gửi tự động từ hệ thống Smart Recruit Match. Vui lòng không trả lời email này.`;

/** In-app-only types have no template: `notify` refuses EMAIL for them (CONTEXT D35). */
export const EMAIL_TEMPLATES: Record<EmailNotificationType, EmailTemplate> = {
  CAMPAIGN_OPENED: {
    subject: 'Đợt thực tập "{{campaignName}}" đã mở',
    html: `<p>Chào {{recipientName}},</p>
<p>Đợt thực tập <strong>{{campaignName}}</strong> đã mở. Bạn có thể nộp CV trên hệ thống đến <strong>{{intakeEnd}}</strong> (giờ Việt Nam).</p>
${button('Nộp CV')}`,
    text: `Chào {{recipientName}},

Đợt thực tập "{{campaignName}}" đã mở. Bạn có thể nộp CV trên hệ thống đến {{intakeEnd}} (giờ Việt Nam).

Nộp CV tại: {{link}}
${TEXT_FOOTER}`,
  },
  HR_INVITED: {
    subject: 'Lời mời tham gia Smart Recruit Match',
    html: `<p>Chào {{recipientName}},</p>
<p>Trung tâm quan hệ doanh nghiệp mời bạn dùng hệ thống Smart Recruit Match với vai trò HR của doanh nghiệp. Bấm nút dưới đây để đặt mật khẩu và kích hoạt tài khoản.</p>
${button('Kích hoạt tài khoản')}
<p>Đường dẫn dùng được một lần và hết hạn lúc <strong>{{expiresAt}}</strong> (giờ Việt Nam). Nếu nhận được nhiều email mời, chỉ đường dẫn trong email mới nhất còn dùng được.</p>`,
    text: `Chào {{recipientName}},

Trung tâm quan hệ doanh nghiệp mời bạn dùng hệ thống Smart Recruit Match với vai trò HR của doanh nghiệp. Mở đường dẫn dưới đây để đặt mật khẩu và kích hoạt tài khoản:

{{link}}

Đường dẫn dùng được một lần và hết hạn lúc {{expiresAt}} (giờ Việt Nam). Nếu nhận được nhiều email mời, chỉ đường dẫn trong email mới nhất còn dùng được.
${TEXT_FOOTER}`,
  },
  STUDENT_INVITED: {
    subject: 'Kích hoạt tài khoản Smart Recruit Match',
    html: `<p>Chào {{recipientName}},</p>
<p>Trung tâm quan hệ doanh nghiệp đã tạo tài khoản sinh viên cho bạn trên hệ thống Smart Recruit Match, nơi bạn nộp CV, chọn nguyện vọng và làm bài test của các đợt thực tập. Bấm nút dưới đây để đặt mật khẩu và kích hoạt tài khoản.</p>
${button('Kích hoạt tài khoản')}
<p>Đường dẫn dùng được một lần và hết hạn lúc <strong>{{expiresAt}}</strong> (giờ Việt Nam). Nếu nhận được nhiều email kích hoạt, chỉ đường dẫn trong email mới nhất còn dùng được.</p>`,
    text: `Chào {{recipientName}},

Trung tâm quan hệ doanh nghiệp đã tạo tài khoản sinh viên cho bạn trên hệ thống Smart Recruit Match, nơi bạn nộp CV, chọn nguyện vọng và làm bài test của các đợt thực tập. Mở đường dẫn dưới đây để đặt mật khẩu và kích hoạt tài khoản:

{{link}}

Đường dẫn dùng được một lần và hết hạn lúc {{expiresAt}} (giờ Việt Nam). Nếu nhận được nhiều email kích hoạt, chỉ đường dẫn trong email mới nhất còn dùng được.
${TEXT_FOOTER}`,
  },
  PASSWORD_RESET: {
    subject: 'Đặt lại mật khẩu Smart Recruit Match',
    html: `<p>Chào {{recipientName}},</p>
<p>Hệ thống nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Bấm nút dưới đây để đặt mật khẩu mới.</p>
${button('Đặt lại mật khẩu')}
<p>Đường dẫn dùng được một lần và hết hạn lúc <strong>{{expiresAt}}</strong> (giờ Việt Nam). Nếu bạn không yêu cầu, hãy bỏ qua email này: mật khẩu hiện tại vẫn dùng được.</p>`,
    text: `Chào {{recipientName}},

Hệ thống nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Mở đường dẫn dưới đây để đặt mật khẩu mới:

{{link}}

Đường dẫn dùng được một lần và hết hạn lúc {{expiresAt}} (giờ Việt Nam). Nếu bạn không yêu cầu, hãy bỏ qua email này: mật khẩu hiện tại vẫn dùng được.
${TEXT_FOOTER}`,
  },
  DEADLINE_REMINDER: {
    subject: 'Nhắc hạn: {{task}} cho đợt "{{campaignName}}"',
    html: `<p>Chào {{recipientName}},</p>
<p>Hạn {{task}} của đợt thực tập <strong>{{campaignName}}</strong> là <strong>{{deadline}}</strong> (giờ Việt Nam). Hệ thống chưa ghi nhận việc này của bạn.</p>
${button('Mở hệ thống')}`,
    text: `Chào {{recipientName}},

Hạn {{task}} của đợt thực tập "{{campaignName}}" là {{deadline}} (giờ Việt Nam). Hệ thống chưa ghi nhận việc này của bạn.

Mở hệ thống: {{link}}
${TEXT_FOOTER}`,
  },
  CV_ANALYSIS_FAILED: {
    subject: 'Chưa phân tích được CV của bạn cho đợt "{{campaignName}}"',
    html: `<p>Chào {{recipientName}},</p>
<p>Hệ thống chưa phân tích được CV bạn nộp cho đợt thực tập <strong>{{campaignName}}</strong>, nên chưa có hồ sơ năng lực để bạn xác nhận.</p>
<p>Hãy tải lên lại CV trước hạn nộp, tốt nhất là file PDF xuất từ Word hoặc trình soạn CV (chọn được chữ trong file), hoặc file DOCX. Nếu vẫn không được, liên hệ Trung tâm quan hệ doanh nghiệp.</p>
${button('Tải lại CV')}`,
    text: `Chào {{recipientName}},

Hệ thống chưa phân tích được CV bạn nộp cho đợt thực tập "{{campaignName}}", nên chưa có hồ sơ năng lực để bạn xác nhận.

Hãy tải lên lại CV trước hạn nộp, tốt nhất là file PDF xuất từ Word hoặc trình soạn CV (chọn được chữ trong file), hoặc file DOCX. Nếu vẫn không được, liên hệ Trung tâm quan hệ doanh nghiệp.

Tải lại CV tại: {{link}}
${TEXT_FOOTER}`,
  },
  PREFERENCES_AUTO_ASSIGNED: {
    subject: 'Hệ thống đã chọn nguyện vọng cho bạn trong đợt "{{campaignName}}"',
    html: `<p>Chào {{recipientName}},</p>
<p>Đến hạn chọn nguyện vọng của đợt thực tập <strong>{{campaignName}}</strong>, bạn chưa chọn nguyện vọng nào. Theo quy định của đợt, hệ thống đã chọn cho bạn <strong>{{count}}</strong> JD phù hợp nhất trong danh sách gợi ý; JD có điểm phù hợp cao nhất là NV1.</p>
<p>Bạn sẽ làm bài test cho các nguyện vọng này.</p>
${button('Xem nguyện vọng')}`,
    text: `Chào {{recipientName}},

Đến hạn chọn nguyện vọng của đợt thực tập "{{campaignName}}", bạn chưa chọn nguyện vọng nào. Theo quy định của đợt, hệ thống đã chọn cho bạn {{count}} JD phù hợp nhất trong danh sách gợi ý; JD có điểm phù hợp cao nhất là NV1.

Bạn sẽ làm bài test cho các nguyện vọng này. Xem nguyện vọng tại: {{link}}
${TEXT_FOOTER}`,
  },
  JD_LOW_PREFERENCES: {
    subject: 'Đợt "{{campaignName}}": {{jdCount}} JD có ít nguyện vọng hơn chỉ tiêu',
    html: `<p>Chào {{recipientName}},</p>
<p>Đợt thực tập <strong>{{campaignName}}</strong> đã hết hạn chọn nguyện vọng. Các JD dưới đây có số nguyện vọng ít hơn chỉ tiêu, Trung tâm có thể liên hệ doanh nghiệp để trao đổi về yêu cầu hoặc chỉ tiêu:</p>
<ul>{{#each jds}}<li><strong>{{title}}</strong> – {{companyName}}: {{nvCount}} nguyện vọng / {{quota}} chỉ tiêu</li>{{/each}}</ul>
${button('Xem tổng quan đợt')}`,
    text: `Chào {{recipientName}},

Đợt thực tập "{{campaignName}}" đã hết hạn chọn nguyện vọng. Các JD dưới đây có số nguyện vọng ít hơn chỉ tiêu, Trung tâm có thể liên hệ doanh nghiệp để trao đổi về yêu cầu hoặc chỉ tiêu:
{{#each jds}}
- {{title}} – {{companyName}}: {{nvCount}} nguyện vọng / {{quota}} chỉ tiêu
{{/each}}

Xem tổng quan đợt tại: {{link}}
${TEXT_FOOTER}`,
  },
  EXAM_NOT_TAKEN: {
    subject: 'Nguyện vọng {{rank}} của bạn trong đợt "{{campaignName}}" đã bị hủy',
    html: `<p>Chào {{recipientName}},</p>
<p>Đợt thực tập <strong>{{campaignName}}</strong> đã hết hạn làm bài test, nhưng bạn chưa làm bài test cho nguyện vọng {{rank}}: <strong>{{jdTitle}}</strong> – {{companyName}}. Theo quy định, nguyện vọng này đã bị hủy và không được xét phân bổ.</p>
<p>Các nguyện vọng bạn đã làm bài test vẫn được xét bình thường.</p>
${button('Xem bài test')}`,
    text: `Chào {{recipientName}},

Đợt thực tập "{{campaignName}}" đã hết hạn làm bài test, nhưng bạn chưa làm bài test cho nguyện vọng {{rank}}: {{jdTitle}} – {{companyName}}. Theo quy định, nguyện vọng này đã bị hủy và không được xét phân bổ.

Các nguyện vọng bạn đã làm bài test vẫn được xét bình thường. Xem bài test tại: {{link}}
${TEXT_FOOTER}`,
  },
  CAMPAIGN_DEADLINES_CHANGED: {
    subject: 'Đợt thực tập "{{campaignName}}" đổi mốc thời gian',
    html: `<p>Chào {{recipientName}},</p>
<p>Trung tâm quan hệ doanh nghiệp đã đổi mốc thời gian của đợt thực tập <strong>{{campaignName}}</strong> (giờ Việt Nam):</p>
<ul>{{#each deadlines}}<li>{{label}}: <strong>{{after}}</strong> (trước đây {{before}})</li>{{/each}}</ul>
<p>Lý do: {{reason}}</p>
${button('Mở hệ thống')}`,
    text: `Chào {{recipientName}},

Trung tâm quan hệ doanh nghiệp đã đổi mốc thời gian của đợt thực tập "{{campaignName}}" (giờ Việt Nam):
{{#each deadlines}}
- {{label}}: {{after}} (trước đây {{before}})
{{/each}}

Lý do: {{reason}}

Mở hệ thống: {{link}}
${TEXT_FOOTER}`,
  },
  CAMPAIGN_CANCELLED: {
    subject: 'Đợt thực tập "{{campaignName}}" đã bị hủy',
    html: `<p>Chào {{recipientName}},</p>
<p>Trung tâm quan hệ doanh nghiệp đã hủy đợt thực tập <strong>{{campaignName}}</strong>. {{consequence}}</p>
<p>Lý do: {{reason}}</p>
${button('Mở hệ thống')}`,
    text: `Chào {{recipientName}},

Trung tâm quan hệ doanh nghiệp đã hủy đợt thực tập "{{campaignName}}". {{consequence}}

Lý do: {{reason}}

Mở hệ thống: {{link}}
${TEXT_FOOTER}`,
  },
  EXAM_RESULT_PUBLISHED: {
    subject: 'Đã có kết quả bài test nguyện vọng {{rank}} trong đợt "{{campaignName}}"',
    html: `<p>Chào {{recipientName}},</p>
<p>Bài test của bạn cho nguyện vọng {{rank}}: <strong>{{jdTitle}}</strong> – {{companyName}} (đợt <strong>{{campaignName}}</strong>) đã được chấm xong.</p>
<p>Bạn có thể xem điểm test, điểm theo từng kỹ năng, điểm tổng hợp và nhận xét cho từng câu tự luận trên hệ thống.</p>
${button('Xem kết quả')}`,
    text: `Chào {{recipientName}},

Bài test của bạn cho nguyện vọng {{rank}}: {{jdTitle}} – {{companyName}} (đợt "{{campaignName}}") đã được chấm xong.

Bạn có thể xem điểm test, điểm theo từng kỹ năng, điểm tổng hợp và nhận xét cho từng câu tự luận tại: {{link}}
${TEXT_FOOTER}`,
  },
};
