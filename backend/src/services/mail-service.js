const nodemailer = require("nodemailer");
const { mail } = require("../config/env-config");

/**
 * Tùy chọn gửi email tùy chỉnh.
 * @typedef {Object} SendCustomEmailOptions
 * @property {string} [from] - Địa chỉ người gửi; nếu bỏ trống sẽ dùng `mail.user`.
 * @property {string|Array<string>} to - Địa chỉ email người nhận.
 * @property {string} subject - Tiêu đề email.
 * @property {string} text - Nội dung email dạng văn bản thuần (`text/plain`).
 */

/**
 * Dịch vụ gửi email qua SMTP sử dụng `nodemailer`.
 */
class MailService {
  /**
   * Khởi tạo SMTP transporter từ cấu hình môi trường.
   */
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: mail.host,
      port: Number(mail.port),
      secure: mail.secure,
      auth: {
        user: mail.user,
        pass: mail.pass,
      },
    });
  }

  /**
   * Kiểm tra kết nối và xác thực thông tin đăng nhập với máy chủ SMTP.
   * Không ném lỗi ra ngoài; trả về `false` nếu xác thực thất bại.
   *
   * @returns {Promise<boolean>} `true` nếu kết nối và xác thực thành công, ngược lại `false`.
   */
  async verify() {
    try {
      await this.transporter.verify();
      console.log("[mail-service]: Kết nối & xác thực SMTP thành công!");
      return true;
    } catch (error) {
      console.error("[mail-service]: Xác thực SMTP thất bại:", error.message);
      return false;
    }
  }

  /**
   * Gửi email tùy chỉnh qua SMTP transporter.
   *
   * @param {SendCustomEmailOptions} options - Thông tin email cần gửi.
   * @returns {Promise<import("nodemailer").SentMessageInfo>} Thông tin phản hồi từ SMTP server sau khi gửi.
   * @throws {Error} Khi quá trình gửi email qua `nodemailer` gặp lỗi.
   */
  async sendCustomEmail({ from, to, subject, text }) {
    // Mặc định dùng địa chỉ cấu hình hệ thống nếu người gọi không chỉ định `from` riêng.
    const sender = from || mail.user;

    const message = await this.transporter.sendMail({
      from: sender,
      to,
      subject,
      text,
    });

    console.log("[mail-service]: Đã gửi messageId:", message.messageId);
    return message;
  }
}

module.exports = new MailService();
