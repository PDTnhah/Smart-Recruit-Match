import { type ApiError, type ApiErrorCode, ApiErrorSchema } from '@srm/shared';

/** A non-2xx API response. `body` is the parsed ApiError when the server sent one. */
export class ApiRequestError extends Error {
  readonly status: number;
  readonly body: ApiError | undefined;

  // No parameter properties: erasableSyntaxOnly (tsconfig.app.json).
  constructor(status: number, body: ApiError | undefined) {
    super(body?.message ?? `HTTP ${status}`);
    this.name = 'ApiRequestError';
    this.status = status;
    this.body = body;
  }

  static from(status: number, body: unknown): ApiRequestError {
    return new ApiRequestError(status, ApiErrorSchema.safeParse(body).data);
  }
}

// One message per API error code (DESIGN.md §7, §9). Typed against the shared list, so a new code
// fails typecheck until it has a message here.
const MESSAGES: Record<ApiErrorCode, string> = {
  INVALID_TRANSITION: 'Không thể chuyển sang trạng thái này.',
  TRANSITION_CONDITION_FAILED: 'Chưa đủ điều kiện để thực hiện thao tác này.',
  ROW_VERSION_CONFLICT: 'Dữ liệu vừa được người khác cập nhật. Tải lại trang rồi thử lại.',
  ENTITY_NOT_FOUND: 'Không tìm thấy dữ liệu, hoặc tài khoản không có quyền xem.',
  UNAUTHENTICATED: 'Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục.',
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng. Kiểm tra lại rồi thử lần nữa.',
  FORBIDDEN: 'Tài khoản không có quyền thực hiện thao tác này.',
  VALIDATION_FAILED: 'Dữ liệu chưa hợp lệ. Kiểm tra các ô được đánh dấu.',
  EMAIL_TAKEN: 'Email này đã có tài khoản.',
  STUDENT_CODE_TAKEN: 'Mã sinh viên này đã tồn tại.',
  ROLE_NOT_ALLOWED: 'Không thể tạo tài khoản với vai trò này.',
  CAMPAIGN_CONFIG_LOCKED: 'Giai đoạn hiện tại của đợt không cho sửa mục này nữa.',
  CAMPAIGN_PHASE_MISMATCH: 'Thao tác này không làm được ở giai đoạn hiện tại của đợt.',
  INVITATION_INVALID: 'Liên kết kích hoạt không hợp lệ, đã hết hạn hoặc đã được dùng. Dùng "Quên mật khẩu" ở trang đăng nhập hoặc liên hệ Trung tâm để nhận liên kết mới.',
  JD_NOT_EDITABLE: 'JD đã được nộp nên không sửa được nữa.',
  FILE_TOO_LARGE: 'File lớn hơn 5 MB. Chọn file nhỏ hơn rồi tải lại.',
  UNSUPPORTED_FILE_TYPE: 'Chỉ nhận file PDF hoặc DOCX. Nội dung file này không phải PDF hay DOCX.',
  CONSENT_REQUIRED: 'Cần đồng ý điều khoản xử lý dữ liệu của đợt này trước khi nộp CV.',
  TERMS_OUTDATED: 'Điều khoản vừa được cập nhật. Tải lại trang, đọc bản mới rồi đồng ý lại.',
  CV_SUBMISSION_CONFLICT: 'Một CV khác vừa được nộp cùng lúc. Tải lại trang để xem phiên bản mới nhất.',
  JD_REQUIREMENTS_NOT_EDITABLE: 'Yêu cầu chuẩn hóa của JD này hiện không sửa được.',
  SKILL_NAME_TAKEN: 'Tên này trùng với một kỹ năng đã có trong danh mục. Hãy gộp vào kỹ năng đó.',
  SKILL_IMPLICATION_CYCLE: 'Quan hệ kéo theo này tạo thành vòng lặp. Bỏ kỹ năng gây vòng lặp rồi lưu lại.',
  SKILL_NOT_APPROVED: 'Kỹ năng này hoặc kỹ năng được kéo theo chưa được duyệt. Tải lại trang rồi chọn lại.',
  CV_PROFILE_NOT_EDITABLE: 'Hồ sơ của phiên bản CV này hiện không sửa được. Tải lại trang để xem phiên bản mới nhất.',
  CV_NOT_REUSABLE: 'CV này không dùng lại được cho đợt đang xem. Chọn một CV đã xác nhận ở đợt khác.',
  MATCHING_RUN_IN_PROGRESS: 'Đợt này đang có một lượt chấm phù hợp chưa xong. Chờ lượt đó xong rồi chạy lại.',
  MATCHING_RUN_TOO_LARGE:
    'Lượt chấm này có quá nhiều cặp CV – JD cần AI chấm. Giảm "Số JD AI chấm cho mỗi CV (M)" trong cấu hình đợt rồi chạy lại.',
  AI_UNAVAILABLE: 'Chưa gửi được việc cho dịch vụ AI. Thử lại sau ít phút.',
  PREFERENCES_TOO_MANY: 'Số nguyện vọng vượt quá mức đợt này cho phép. Bỏ bớt nguyện vọng rồi lưu lại.',
  PREFERENCE_JD_NOT_OPEN: 'Có JD không còn tuyển trong đợt. Tải lại trang rồi chọn lại.',
  PREFERENCE_DUPLICATE_JD: 'Mỗi JD chỉ chọn được một lần.',
  PREFERENCE_RANK_NOT_CONTIGUOUS: 'Thứ tự nguyện vọng phải liên tục từ NV1. Tải lại trang rồi sắp lại.',
  PREFERENCES_INCOMPLETE: 'Đợt này yêu cầu chọn đủ số nguyện vọng. Chọn thêm rồi lưu lại.',
  JD_NOT_APPROVED: 'JD này chưa được duyệt nên chưa có ngân hàng câu hỏi.',
  QUESTION_BANK_LOCKED: 'Ngân hàng câu hỏi đã khóa nên không sửa được ma trận đề hay thêm câu.',
  QUESTION_GENERATION_RUNNING: 'AI đang sinh hoặc kiểm câu hỏi cho JD này. Chờ lượt chạy xong rồi thử lại.',
  NOTHING_TO_VALIDATE: 'Không còn câu nào chưa kiểm trong các ô của ma trận đề.',
  QUESTION_BANK_JD_OUTDATED: 'Yêu cầu của JD đã có phiên bản mới. Trung tâm cần lưu lại ma trận đề theo yêu cầu mới trước khi sinh câu, thêm câu hay khóa ngân hàng.',
  QUESTION_BANK_INCOMPLETE: 'Còn ô của ma trận đề chưa đủ câu nên chưa khóa được ngân hàng.',
  BANK_NOT_LOCKED: 'Bài test của JD này chưa sẵn sàng. Thử lại sau, hoặc liên hệ Trung tâm.',
  QUESTION_NOT_REVIEWABLE: 'Câu này vừa bị loại khỏi ngân hàng nên không duyệt được nữa. Tải lại mẫu để xem trạng thái mới.',
  QUESTION_NOT_REJECTABLE: 'Câu này đã bị loại khỏi ngân hàng. Danh sách câu đã được tải lại.',
  MANUAL_QUESTIONS_INVALID: 'Có câu không thêm được vào ngân hàng. Sửa các lỗi được đánh dấu rồi lưu lại.',
  QUESTION_IMPORT_FILE_INVALID: 'Không đọc được file câu hỏi. Dùng file mẫu (.xlsx hoặc .csv) rồi tải lên lại.',
  EXAM_ALREADY_TAKEN: 'Bạn đã làm bài test này. Mỗi bài chỉ làm một lần.',
  EXAM_CLOSED: 'Bài test đã đóng nên không lưu thêm được câu trả lời.',
  EXAM_ANSWER_INVALID: 'Có câu trả lời không hợp lệ. Tải lại trang rồi chọn lại.',
  EXAM_BANK_INCOMPLETE: 'Ngân hàng câu hỏi của JD này đang thiếu câu nên chưa rút đề được. Liên hệ Trung tâm.',
  PREFERENCE_NOT_PENDING_TEST: 'Nguyện vọng này không còn chờ làm bài test.',
  EXAM_NOT_CLOSED: 'Bài test chưa nộp nên chưa có kết quả.',
  EXAM_ANSWER_ALREADY_GRADED: 'Câu này đã được chấm xong. Điểm đã lưu chỉ sửa được qua phúc khảo.',
  APPEAL_WINDOW_CLOSED: 'Đã hết hạn phúc khảo và báo lỗi câu hỏi của bài test này, hoặc kết quả chưa được công bố.',
  APPEAL_NOT_ESSAY: 'Chỉ phúc khảo được câu tự luận. Câu trắc nghiệm do hệ thống chấm theo đáp án.',
  APPEAL_ALREADY_REQUESTED: 'Câu này đã được gửi phúc khảo. Mỗi câu chỉ phúc khảo một lần.',
  APPEAL_ALREADY_RESOLVED: 'Phúc khảo này đã được chấm lại. Tải lại để xem kết quả.',
  QUESTION_ALREADY_REPORTED: 'Bạn đã báo lỗi câu này. Trung tâm sẽ xem và trả lời.',
  QUESTION_REPORT_ALREADY_RESOLVED: 'Báo lỗi này đã được xử lý. Tải lại để xem kết quả.',
  QUESTION_NOT_COUNTED: 'Câu này đã bị loại khỏi đề và không còn tính điểm.',
  EXAM_NOTHING_TO_SCORE: 'Bài này không còn chờ tính lại, hoặc phần còn lại cũng không còn câu nào.',
  ALLOCATION_IN_PROGRESS: 'Một cán bộ khác đang chạy phân bổ cho đợt này. Chờ lượt đó xong rồi tải lại trang.',
  ALLOCATION_NOT_READY:
    'Chưa chạy được phân bổ vì còn bài test chưa có điểm cuối, còn trong hạn phúc khảo hoặc chưa có kết quả phù hợp theo bộ luật hiện tại.',
  ALLOCATION_ROUND_PUBLISHED: 'Vòng phân bổ đã được công bố nên không chạy lại hay điều chỉnh được nữa.',
  ALLOCATION_UNSTABLE: 'Kết quả phân bổ không qua bước kiểm tra ổn định nên chưa được lưu. Báo quản trị hệ thống.',
  ALLOCATION_NOT_OPTIMAL: 'Kết quả phân bổ không qua bước kiểm tra tối ưu nên chưa được lưu. Báo quản trị hệ thống.',
  NOMINATION_NOT_ELIGIBLE: 'Sinh viên chưa đủ điều kiện để được đề cử vào JD này (điều kiện cứng, ngưỡng điểm hoặc không phải nguyện vọng).',
  NOMINATION_OVER_CAPACITY: 'JD đã đủ số đề cử của vòng. Bớt một đề cử của JD này trước khi thêm người khác.',
  NOMINATION_STUDENT_ACTIVE: 'Sinh viên này đã có một đề cử đang chạy. Mỗi sinh viên chỉ có một đề cử tại một thời điểm.',
  NOMINATION_ALREADY_DECIDED: 'Đề cử này đã có quyết định. Tải lại danh sách để xem trạng thái hiện tại.',
  SUPPLEMENT_NOT_ALLOWED: 'Chưa gửi được yêu cầu bổ sung hồ sơ: đã đủ người được mời phỏng vấn, đã gửi yêu cầu ở vòng này, hoặc chưa có vòng phân bổ nào được công bố.',
  REVIEW_DEADLINE_NOT_LATER: 'Hạn mới phải sau hạn hiện tại và sau thời điểm này.',
  NOMINATION_NOT_IN_INTERVIEW: 'Hồ sơ này không còn ở bước phỏng vấn. Tải lại trang để xem trạng thái hiện tại.',
  INTERVIEW_ALREADY_SCHEDULED: 'Hồ sơ này đã có lịch phỏng vấn. Dùng "Đổi lịch" để đặt giờ khác.',
  INTERVIEW_RESCHEDULE_ALREADY_REQUESTED: 'Bạn đã xin đổi lịch một lần cho buổi phỏng vấn này.',
  INTERVIEW_TIME_NOT_FUTURE: 'Thời gian phỏng vấn phải sau thời điểm này.',
  INTERVIEW_RESERVE_PLACES_LEFT: 'JD còn suất trống nên không chọn được Dự bị. Chọn Đạt để gửi lời mời cho sinh viên.',
  OFFER_EXPIRED: 'Lời mời đã quá hạn trả lời.',
  OFFER_ALREADY_ANSWERED: 'Lời mời này đã có câu trả lời. Tải lại trang để xem trạng thái hiện tại.',
  SUPPLEMENTARY_ROUND_NOT_READY:
    'Chưa mở được vòng bổ sung: HR còn đề cử chưa phản hồi trong hạn, không còn sinh viên trong hàng chờ, không JD nào còn suất, hoặc vòng gần nhất chưa công bố.',
  SUPPLEMENTARY_ROUND_NOT_OPEN: 'Vòng bổ sung kế tiếp chưa mở. Mở vòng bổ sung trước khi chạy phân bổ.',
  R_MAX_REACHED: 'Đợt đã chạy đủ số vòng phân bổ tối đa (R_max). Sinh viên còn lại do Trung tâm xử lý thủ công.',
  CAMPAIGN_CLOSE_BLOCKED:
    'Chưa đóng được đợt: còn vòng phân bổ ở dạng dự thảo, hoặc còn hồ sơ đang chờ HR, phỏng vấn, chờ trả lời lời mời hay dự bị.',
  NOMINATION_PAIR_ENDED: 'Sinh viên đã được đề cử vào JD này ở vòng trước. Mỗi cặp sinh viên – JD chỉ được đề cử một lần trong đợt.',
  CAMPAIGN_HAS_DATA: 'Đợt đã có dữ liệu nên không xóa được. Hãy hủy đợt: dữ liệu được giữ lại.',
  RATE_LIMITED: 'Bạn thao tác quá nhanh. Chờ một lát rồi thử lại.',
  CURRENT_PASSWORD_WRONG: 'Mật khẩu hiện tại không đúng. Kiểm tra lại rồi thử lần nữa.',
  RESET_TOKEN_INVALID: 'Liên kết đặt lại mật khẩu không hợp lệ, đã hết hạn hoặc đã được dùng. Yêu cầu một liên kết mới.',
  ROSTER_IMPORT_INVALID: 'File danh sách sinh viên có lỗi; chưa ghi dòng nào. Sửa các dòng được báo rồi tải lên lại.',
  ROSTER_EMAIL_NOT_EDITABLE: 'Tài khoản đã kích hoạt nên không đổi email được.',
  ACCOUNT_ALREADY_ACTIVE: 'Tài khoản đã kích hoạt hoặc đã bị khóa, không cần gửi lại link kích hoạt.',
  CANNOT_LOCK_SELF: 'Không thể tự khóa tài khoản của chính mình.',
  LAST_ADMIN: 'Đây là tài khoản quản trị cuối cùng đang hoạt động; không khóa được.',
  INTERNAL_ERROR: 'Hệ thống đang gặp sự cố. Thử lại sau ít phút.',
};

function isApiErrorCode(code: string): code is ApiErrorCode {
  return Object.hasOwn(MESSAGES, code);
}

/** A Vietnamese sentence for any error thrown by an API call; never the server's English text. */
export function apiErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    const code = error.body?.code;
    if (code && isApiErrorCode(code)) return MESSAGES[code];
    // nginx refuses bodies over 6 MB before the API sees them, with an HTML 413 page.
    if (error.status === 413) return MESSAGES.FILE_TOO_LARGE;
    if (error.status >= 500) return 'Hệ thống đang gặp sự cố. Thử lại sau ít phút.';
    return 'Yêu cầu không thực hiện được. Thử lại sau.';
  }
  if (error instanceof TypeError) return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';
  return 'Đã có lỗi xảy ra. Thử lại sau.';
}
