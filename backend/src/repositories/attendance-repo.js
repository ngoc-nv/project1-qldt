const { pool } = require("../config/db-config");
const {
  AttendanceSession,
  AttendanceDetail,
} = require("../models/attendance-model");
const { ClassSchedule } = require("../models/academic-model");
const { Student } = require("../models/user-model");

/**
 * Truy cập dữ liệu phiên điểm danh (`attendance_session`) và chi tiết điểm danh (`attendance_detail`).
 */
class AttendanceRepository {
  /**
   * Tạo mới một phiên điểm danh theo lịch học của lớp và số tuần.
   */
  async createSession({ classScheduleId, weekNumber }, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `INSERT INTO attendance_sessions (class_schedule_id, week_number)
       VALUES ($1, $2)
       RETURNING *;`,
      [classScheduleId, weekNumber],
    );
    return { result: new AttendanceSession(result.rows[0]) };
  }

  /**
   * Tìm phiên điểm danh theo `sessionId` kèm thông tin `class_schedules`.
   *
   * @param {number} sessionId - ID phiên điểm danh.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<AttendanceSessionQueryResult>}
   */
  async findSessionById(sessionId, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT
         ats.id,
         ats.week_number,
         jsonb_build_object(
           'id', csc.id,
           'class_id', csc.class_id,
           'schedule_id', csc.schedule_id,
           'periods_count', csc.periods_count
         ) AS class_schedule
       FROM attendance_sessions ats
       JOIN class_schedules csc ON ats.class_schedule_id = csc.id
       WHERE ats.id = $1
       LIMIT 1;`,
      [sessionId],
    );

    if (result.rows.length === 0) return { result: null };

    return {
      result: result.rows.map(
        (row) =>
          new AttendanceSession({
            id: row.id,
            class_schedule: new ClassSchedule(row.class_schedule),
            week_number: row.week_number,
          }),
      ),
    };
  }

  /**
   * Tìm phiên điểm danh theo cặp `classScheduleId` và `weekNumber`.
   */
  async findSessionByScheduleAndWeek(
    { classScheduleId, weekNumber },
    db = pool,
  ) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT
         ats.id,
         ats.week_number,
         jsonb_build_object(
           'id', csc.id,
           'class_id', csc.class_id,
           'schedule_id', csc.schedule_id,
           'periods_count', csc.periods_count
         ) AS class_schedule
       FROM attendance_sessions ats
       JOIN class_schedules csc ON ats.class_schedule_id = csc.id
       WHERE ats.class_schedule_id = $1 AND ats.week_number = $2
       LIMIT 1;`,
      [classScheduleId, weekNumber],
    );

    if (result.rows.length === 0) return { result: null };

    return {
      result: result.rows.map(
        (row) =>
          new AttendanceSession({
            id: row.id,
            class_schedule: new ClassSchedule(row.class_schedule),
            week_number: row.week_number,
          }),
      ),
    };
  }

  /**
   * Lấy tất cả phiên điểm danh thuộc một lớp học (`classId`).
   */
  async findSessionsByClassId(classId, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT
         ats.id,
         ats.week_number,
         jsonb_build_object(
           'id', csc.id,
           'class_id', csc.class_id,
           'schedule_id', csc.schedule_id,
           'start_time', sc.start_time,
           'periods_count', csc.periods_count
         ) AS class_schedule
       FROM attendance_sessions ats
       JOIN class_schedules csc ON ats.class_schedule_id = csc.id
       JOIN schedules sc ON sc.id = csc.schedule_id
       WHERE csc.class_id = $1
       ORDER BY ats.week_number ASC, ats.id ASC;`,
      [classId],
    );

    if (result.rows.length === 0) return { result: null };

    return {
      result: result.rows.map(
        (row) =>
          new AttendanceSession({
            id: row.id,
            class_schedule: new ClassSchedule(row.class_schedule),
            week_number: row.week_number,
          }),
      ),
    };
  }

  /**
   * Lấy danh sách phiên điểm danh theo `classScheduleId`.
   *
   * @param {number} classScheduleId
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<AttendanceSessionQueryResult>}
   */
  async findSessionsByClassScheduleId(classScheduleId, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT
         ats.id,
         ats.week_number,
         jsonb_build_object(
           'id', csc.id,
           'class_id', csc.class_id,
           'schedule_id', csc.schedule_id,
           'periods_count', csc.periods_count
         ) AS class_schedule
       FROM attendance_sessions ats
       JOIN class_schedules csc ON ats.class_schedule_id = csc.id
       WHERE ats.class_schedule_id = $1
       ORDER BY ats.week_number ASC;`,
      [classScheduleId],
    );

    if (result.rows.length === 0) return { result: null };

    return {
      result: result.rows.map(
        (row) =>
          new AttendanceSession({
            id: row.id,
            class_schedule: new ClassSchedule(row.class_schedule),
            week_number: row.week_number,
          }),
      ),
    };
  }

  /**
   * Xóa các phiên điểm danh theo danh sách `ids`.
   *
   * @param {Array<number>} ids - Danh sách ID phiên điểm danh.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async deleteSessions(ids, db = pool) {
    const runner = db ?? pool;
    await runner.query(`DELETE FROM attendance_sessions WHERE id = ANY($1);`, [
      ids,
    ]);
  }

  /**
   * Thêm mới hoặc cập nhật trạng thái điểm danh của sinh viên trong một phiên (`UPSERT`).
   *
   * @param {Object} params
   * @param {number} params.attendanceSessionId - ID phiên điểm danh.
   * @param {string} params.studentId - Mã sinh viên (kiểu TEXT).
   * @param {"PRESENT"|"ABSENT"|"LATE"|"EXCUSED"} params.status - Trạng thái điểm danh.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async upsertDetail({ attendanceSessionId, studentId, status }, db = pool) {
    const runner = db ?? pool;
    await runner.query(
      `INSERT INTO attendance_details (attendance_session_id, student_id, status)
       VALUES ($1, $2, $3)
       ON CONFLICT (attendance_session_id, student_id)
       DO UPDATE SET status = EXCLUDED.status;`,
      [attendanceSessionId, studentId, status],
    );
  }

  /**
   * Lấy toàn bộ chi tiết điểm danh của một phiên điểm danh (`sessionId`).
   *
   * @param {number} sessionId - ID phiên điểm danh.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<AttendanceDetailQueryResult>}
   */
  async findDetailsBySessionId(sessionId, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT
         ad.status,
         jsonb_build_object(
           'id', ats.id,
           'class_schedule_id', ats.class_schedule_id,
           'week_number', ats.week_number
         ) AS attendance_session,
         jsonb_build_object(
           'id', s.id,
           'name', s.name
         ) AS student
       FROM attendance_details ad
       JOIN attendance_sessions ats ON ad.attendance_session_id = ats.id
       JOIN students s ON ad.student_id = s.id
       WHERE ad.attendance_session_id = $1
       ORDER BY s.id ASC;`,
      [sessionId],
    );

    if (result.rows.length === 0) return { result: null };

    return {
      result: result.rows.map(
        (row) =>
          new AttendanceDetail({
            attendance_session: new AttendanceSession({
              id: row.attendance_session.id,
              class_schedule: new ClassSchedule({
                id: row.attendance_session.class_schedule_id,
              }),
              week_number: row.attendance_session.week_number,
            }),
            student: new Student(row.student),
            status: row.status,
          }),
      ),
    };
  }

  /**
   * Lấy lịch sử điểm danh của một sinh viên trong một lớp học cụ thể.
   */
  async findDetailsByStudentAndClass({ studentId, classId }, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT
         ad.status,
         jsonb_build_object(
           'id', ats.id,
           'class_schedule_id', ats.class_schedule_id,
           'week_number', ats.week_number
         ) AS attendance_session,
         jsonb_build_object(
           'id', s.id,
           'name', s.name
         ) AS student,
         jsonb_build_object(
           'start_time', sc.start_time,
           'periods_count', csc.periods_count,
           'weekday', sc.weekday
         ) AS schedule
       FROM attendance_details ad
       JOIN attendance_sessions ats ON ad.attendance_session_id = ats.id
       JOIN class_schedules csc ON ats.class_schedule_id = csc.id
       JOIN schedules sc ON sc.id = csc.schedule_id
       JOIN students s ON ad.student_id = s.id
       WHERE ad.student_id = $1 AND csc.class_id = $2
       ORDER BY ats.week_number ASC, ats.id ASC;`,
      [studentId, classId],
    );

    if (result.rows.length === 0) return { result: null };

    return {
      result: result.rows.map(
        (row) =>
          new AttendanceDetail({
            attendance_session: new AttendanceSession({
              id: row.attendance_session.id,
              class_schedule: new ClassSchedule({
                id: row.attendance_session.class_schedule_id,
                start_time: row.schedule.start_time,
                periods_count: row.schedule.periods_count,
                weekday: row.schedule.weekday,
              }),
              week_number: row.attendance_session.week_number,
            }),
            student: new Student(row.student),
            status: row.status,
          }),
      ),
    };
  }
}

module.exports = new AttendanceRepository();
