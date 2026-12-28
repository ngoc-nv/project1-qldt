const { pool } = require("../config/db-config");
const {
  Notification,
  NotificationReceiver,
  AbsenceRequest,
} = require("../models/communication-model");
const { Lecturer, Student } = require("../models/user-model");
const { Class } = require("../models/class-model");
const { Account } = require("../models/auth-model");

/**
 * Bản ghi thông báo kèm trạng thái đọc của người nhận.
 * @typedef {Object} UserNotificationItem
 * @property {Notification} notification
 * @property {NotificationReceiver} receiver
 */

/**
 * Truy cập dữ liệu thông báo (`notifications`, `notification_receivers`) và đơn xin nghỉ phép (`absence_requests`).
 */
class CommunicationRepository {
  /**
   * Tạo bản ghi thông báo mới trong bảng `notifications`.
   *
   * @param {Object} params
   * @param {string} params.title - Tiêu đề thông báo.
   * @param {string|null} [params.filePath=null] - Đường dẫn tệp đính kèm.
   * @param {string|null} [params.content=null] - Nội dung thông báo.
   * @param {string|null} [params.actorId=null] - ID tài khoản người gửi (`accounts.id`).
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<Notification>}
   */
  async createNotification(
    { title, filePath = null, content = null, actorId = null },
    db = pool,
  ) {
    const runner = db ?? pool;
    const result = await runner.query(
      `INSERT INTO notifications (title, file_path, content, actor_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title;`,
      [title, filePath, content, actorId],
    );
    return new Notification(result.rows[0]);
  }

  /**
   * Gán người nhận cho thông báo; nếu đã tồn tại cặp `(notification_id, receiver_id)` thì cập nhật trạng thái (`UPSERT`).
   *
   * @param {Object} params
   * @param {number} params.notificationId - ID thông báo.
   * @param {string} params.receiverId - ID tài khoản người nhận.
   * @param {"READ"|"UNREAD"} [params.status="UNREAD"]
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async addReceiver(
    { notificationId, receiverId, status = "UNREAD" },
    db = pool,
  ) {
    const runner = db ?? pool;
    await runner.query(
      `INSERT INTO notification_receivers (notification_id, receiver_id, status)
       VALUES ($1, $2, $3)
       ON CONFLICT (notification_id, receiver_id)
       DO UPDATE SET status = EXCLUDED.status`,
      [notificationId, receiverId, status],
    );
  }

  /**
   * Cập nhật trạng thái đọc (`READ` / `UNREAD`) của một người nhận đối với thông báo.
   *
   * @param {number} notificationId - ID thông báo.
   * @param {string} receiverId - ID tài khoản người nhận.
   * @param {"READ"|"UNREAD"} status - Trạng thái mới.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async updateReceiverStatus(notificationId, receiverId, status, db = pool) {
    const runner = db ?? pool;
    await runner.query(
      `UPDATE notification_receivers
       SET status = $1
       WHERE notification_id = $2 AND receiver_id = $3
       RETURNING notification_id, receiver_id, status;`,
      [status, notificationId, receiverId],
    );
  }

  /**
   * Lấy toàn bộ thông báo trong hệ thống (phục vụ quản trị/tra cứu tổng quan).
   *
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<{ result: Array<Notification> }>}
   */
  async findAllNotifications(db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT *
       FROM notifications n
       ORDER BY n.created_at DESC, n.id ASC;`,
    );

    return {
      result: result.rows.map(
        (row) =>
          new Notification({
            id: row.id,
            actor: row.actor_id ? new Account({ id: row.actor_id }) : null,
            title: row.title,
            file_path: row.file_path,
            content: row.content,
            created_at: row.created_at,
          }),
      ),
    };
  }

  async findNotificationById(id, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT *
       FROM notifications n
       WHERE n.id = $1;`,
      [id],
    );

    if (result.rowCount === 0) return { result: null };
    return {
      result: result.rows.map(
        (row) =>
          new Notification({
            id: row.id,
            actor: row.actor_id ? new Account({ id: row.actor_id }) : null,
            title: row.title,
            file_path: row.file_path,
            content: row.content,
            created_at: row.created_at,
          }),
      ),
    };
  }

  /**
   * Lấy danh sách thông báo của một người nhận (`receiverId`) kèm trạng thái đọc.
   *
   * @param {string} receiverId - ID tài khoản người nhận.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<{ result: Array<UserNotificationItem> }>}
   */
  async findNotificationsByReceiverId(receiverId, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT
         n.id,
         n.title,
         n.file_path,
         n.content,
         n.created_at,
         n.actor_id,
         nr.status AS receiver_status
       FROM notification_receivers nr
       JOIN notifications n ON nr.notification_id = n.id
       WHERE nr.receiver_id = $1
       ORDER BY n.created_at DESC, n.id ASC;`,
      [receiverId],
    );

    return {
      result: result.rows.map((row) => ({
        notification: new Notification({
          id: row.id,
          actor: row.actor_id ? new Account({ id: row.actor_id }) : null,
          title: row.title,
          file_path: row.file_path,
          content: row.content,
          created_at: row.created_at,
        }),
        receiver: new NotificationReceiver({
          notification_id: row.id,
          receiver_id: receiverId,
          status: row.receiver_status,
        }),
      })),
    };
  }

  async updateNotifications(id, data, db = pool) {
    const runner = db ?? pool;
    const { title, content, filePath } = data;
    await runner.query(
      `UPDATE notifications
       SET title = $2, content = $3, file_path = $4 
       WHERE id = $1;`,
      [id, title, content, filePath],
    );
  }

  async deleteNotifications(ids, db = pool) {
    const runner = db ?? pool;
    await runner.query(`DELETE FROM notifications WHERE id = ANY($1);`, [ids]);
  }

  /**
   * Tạo đơn xin nghỉ phép mới cho sinh viên trong một lớp học (trạng thái mặc định `PENDING`).
   */
  async createAbsenceRequest({ studentId, classId, reason }, db = pool) {
    const runner = db ?? pool;
    await runner.query(
      `INSERT INTO absence_requests (student_id, class_id, reason)
       VALUES ($1, $2, $3);`,
      [studentId, classId, reason],
    );
  }

  /**
   * Xây dựng câu truy vấn `SELECT` đơn xin nghỉ kèm thông tin sinh viên, lớp học và giảng viên duyệt.
   */
  buildAbsenceSelectQuery(whereClause = "") {
    return `
      SELECT
         ar.id,
         ar.reason,
         ar.status,
         ar.created_at,
         ar.responded_at,
         jsonb_build_object(
           'id', s.id,
           'name', s.name
         ) AS student,
         jsonb_build_object(
           'id', c.id,
           'course_id', c.course_id,
           'classroom_id', c.classroom_id
         ) AS class_obj,
         CASE
           WHEN l.id IS NOT NULL THEN jsonb_build_object(
             'id', l.id,
             'name', l.name
           )
           ELSE NULL
         END AS approver
       FROM absence_requests ar
       JOIN students s ON ar.student_id = s.id
       JOIN classes c ON ar.class_id = c.id
       LEFT JOIN lecturers l ON ar.approver_id = l.id
       ${whereClause}
       ORDER BY ar.created_at DESC, ar.id ASC;
    `;
  }

  /**
   * Ánh xạ các bản ghi SQL đơn xin nghỉ sang mảng instance `AbsenceRequest`.
   */
  mapAbsenceRows(rows) {
    return rows.map(
      (row) =>
        new AbsenceRequest({
          id: row.id,
          student: new Student(row.student),
          class: new Class(row.class_obj),
          approver: row.approver ? new Lecturer(row.approver) : null,
          reason: row.reason,
          status: row.status,
          created_at: row.created_at,
          responded_at: row.responded_at,
        }),
    );
  }

  /**
   * Tìm đơn xin nghỉ theo `id`.
   */
  async findAbsenceRequestById(id, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      this.buildAbsenceSelectQuery(`WHERE ar.id = $1`),
      [id],
    );
    if (result.rows.length === 0) return { result: null };
    return { result: this.mapAbsenceRows(result.rows) };
  }

  /**
   * Lấy toàn bộ danh sách đơn xin nghỉ trong hệ thống.
   */
  async findAllAbsenceRequests(db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(this.buildAbsenceSelectQuery());
    return { result: this.mapAbsenceRows(result.rows) };
  }

  /**
   * Phê duyệt hoặc từ chối đơn xin nghỉ và ghi nhận thời điểm phản hồi (`CURRENT_TIMESTAMP`).
   */
  async respondAbsenceRequest(id, { approverId, status }, db = pool) {
    const runner = db ?? pool;
    await runner.query(
      `UPDATE absence_requests
       SET approver_id = $1, status = $2, responded_at = CURRENT_TIMESTAMP
       WHERE id = $3;`,
      [approverId, status, id],
    );
  }
}

module.exports = new CommunicationRepository();
