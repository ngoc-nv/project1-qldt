const { pool } = require("../config/db-config");
const {
  Assignment,
  AssignmentSubmission,
} = require("../models/assignment-model");
const { Class } = require("../models/class-model");
const { Student } = require("../models/user-model");

/**
 * Truy cập dữ liệu bảng `assignments` và `assignment_submissions`.
 */
class AssignmentRepository {
  /**
   * Tạo mới một bài tập cho lớp học.
   */
  async create(
    { classId, title, filePath = null, startTime, dueTime },
    db = pool,
  ) {
    const runner = db ?? pool;
    await runner.query(
      `INSERT INTO assignments (class_id, title, file_path, start_time, due_time)
       VALUES ($1, $2, $3, $4, $5);`,
      [classId, title, filePath, startTime, dueTime],
    );
  }

  /**
   * Xây dựng câu truy vấn `SELECT` bài tập kèm thông tin lớp học dưới dạng `jsonb`.
   *
   * @param {string} [whereClause=""] - Mệnh đề `WHERE` nội bộ.
   * @returns {string}
   */
  buildSelectQuery(whereClause = "") {
    return `
      SELECT
        a.id,
        a.title,
        a.file_path,
        a.start_time,
        a.due_time,
        jsonb_build_object(
          'id', cl.id,
          'course_id', cl.course_id,
          'classroom_id', cl.classroom_id
        ) AS class_obj
      FROM assignments a
      JOIN classes cl ON a.class_id = cl.id
      ${whereClause}
      ORDER BY a.due_time ASC, a.id ASC;
    `;
  }

  /**
   * Ánh xạ các bản ghi SQL sang mảng instance `Assignment`.
   *
   * @param {Array<Object>} rows
   * @returns {Array<Assignment>}
   */
  mapRows(rows) {
    return rows.map(
      (row) =>
        new Assignment({
          id: row.id,
          class: new Class(row.class_obj),
          title: row.title,
          file_path: row.file_path,
          start_time: row.start_time,
          due_time: row.due_time,
        }),
    );
  }

  /**
   * Lấy danh sách bài tập theo `classId`.
   */
  async findByClassId(classId, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      this.buildSelectQuery(`WHERE a.class_id = $1`),
      [classId],
    );
    if (result.rows.length === 0) return { result: null };
    return { result: this.mapRows(result.rows) };
  }

  /**
   * Tìm bài tập theo `id`.
   *
   * @param {number} id - ID bài tập.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<AssignmentQueryResult>}
   */
  async findById(id, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      this.buildSelectQuery(`WHERE a.id = $1`),
      [id],
    );
    if (result.rows.length === 0) return { result: null };
    return { result: this.mapRows(result.rows) };
  }

  /**
   * Cập nhật thông tin bài tập theo `id`.
   *
   * @param {number} id - ID bài tập.
   * @param {Object} data
   * @param {string} data.title
   * @param {string|null} data.filePath
   * @param {Date} data.startTime
   * @param {Date} data.dueTime
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async update(id, { title, filePath, startTime, dueTime }, db = pool) {
    const runner = db ?? pool;
    await runner.query(
      `UPDATE assignments
       SET title = $1, file_path = $2, start_time = $3, due_time = $4
       WHERE id = $5;`,
      [title, filePath, startTime, dueTime, id],
    );
  }

  /**
   * Xóa các bài tập theo danh sách `ids`.
   *
   * @param {Array<number>} ids - Danh sách ID bài tập.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async delete(ids, db = pool) {
    const runner = db ?? pool;
    await runner.query(`DELETE FROM assignments WHERE id = ANY($1);`, [ids]);
  }

  /**
   * Thêm mới hoặc cập nhật bài nộp của sinh viên cho một bài tập (`UPSERT` theo `(assignment_id, student_id)`).
   *
   * @param {Object} submission
   * @param {number} submission.assignmentId - ID bài tập.
   * @param {string} submission.studentId - Mã sinh viên (kiểu TEXT).
   * @param {"NOT_SUBMITTED"|"SUBMITTED"|"LATE"|"GRADED"} submission.status - Trạng thái nộp bài.
   * @param {string} submission.filePath - Đường dẫn tệp nộp bài.
   * @param {number|null} [submission.grade=null] - Điểm số (nếu có).
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async upsertSubmission(
    { assignmentId, studentId, status, filePath, grade },
    db = pool,
  ) {
    const runner = db ?? pool;
    // Dùng COALESCE để bảo toàn file_path hoặc grade hiện có nếu tham số truyền vào là null.
    await runner.query(
      `INSERT INTO assignment_submissions (assignment_id, student_id, status, file_path, grade)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (assignment_id, student_id)
       DO UPDATE SET
         status = EXCLUDED.status,
         file_path = COALESCE(EXCLUDED.file_path, assignment_submissions.file_path),
         grade = COALESCE(EXCLUDED.grade, assignment_submissions.grade);`,
      [assignmentId, studentId, status, filePath, grade],
    );
  }

  /**
   * Chấm điểm và cập nhật trạng thái cho bài nộp của sinh viên.
   *
   * @param {Object} params
   * @param {number} params.assignmentId - ID bài tập.
   * @param {string} params.studentId - Mã sinh viên.
   * @param {"NOT_SUBMITTED"|"SUBMITTED"|"LATE"|"GRADED"} [params.status="GRADED"]
   * @param {number} params.grade - Điểm số (0 - 10).
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async gradeSubmission(
    { assignmentId, studentId, status = "GRADED", grade },
    db = pool,
  ) {
    const runner = db ?? pool;
    await runner.query(
      `UPDATE assignment_submissions
       SET status = $1, grade = $2
       WHERE assignment_id = $3 AND student_id = $4;`,
      [status, grade, assignmentId, studentId],
    );
  }

  /**
   * Tìm bài nộp theo cặp `assignmentId` và `studentId`.
   *
   * @param {Object} params
   * @param {number} params.assignmentId - ID bài tập.
   * @param {string} params.studentId - Mã sinh viên.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<SubmissionQueryResult>}
   */
  async findSubmissionByAssignmentAndStudent(
    { assignmentId, studentId },
    db = pool,
  ) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT
         sub.status,
         sub.file_path,
         sub.grade,
         jsonb_build_object(
           'id', a.id,
           'class_id', a.class_id,
           'title', a.title
         ) AS assignment,
         jsonb_build_object(
           'id', s.id,
           'name', s.name
         ) AS student
       FROM assignment_submissions sub
       JOIN assignments a ON sub.assignment_id = a.id
       JOIN students s ON sub.student_id = s.id
       WHERE sub.assignment_id = $1 AND sub.student_id = $2
       LIMIT 1;`,
      [assignmentId, studentId],
    );

    if (result.rows.length === 0) return { result: null };

    return {
      result: result.rows.map(
        (row) =>
          new AssignmentSubmission({
            assignment: new Assignment({
              id: row.assignment.id,
              class: new Class({ id: row.assignment.class_id }),
              title: row.assignment.title,
            }),
            student: new Student(row.student),
            status: row.status,
            file_path: row.file_path,
            grade: row.grade,
          }),
      ),
    };
  }

  /**
   * Lấy toàn bộ danh sách bài nộp của một bài tập (`assignmentId`).
   */
  async findSubmissionsByAssignmentId(assignmentId, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT
         sub.status,
         sub.file_path,
         sub.grade,
         jsonb_build_object(
           'id', a.id,
           'class_id', a.class_id,
           'title', a.title
         ) AS assignment,
         jsonb_build_object(
           'id', s.id,
           'name', s.name
         ) AS student
       FROM assignment_submissions sub
       JOIN assignments a ON sub.assignment_id = a.id
       JOIN students s ON sub.student_id = s.id
       WHERE sub.assignment_id = $1
       ORDER BY s.id ASC;`,
      [assignmentId],
    );

    if (result.rows.length === 0) return { result: null };

    return {
      result: result.rows.map(
        (row) =>
          new AssignmentSubmission({
            assignment: new Assignment({
              id: row.assignment.id,
              class: new Class({ id: row.assignment.class_id }),
              title: row.assignment.title,
            }),
            student: new Student(row.student),
            status: row.status,
            file_path: row.file_path,
            grade: row.grade,
          }),
      ),
    };
  }
}

module.exports = new AssignmentRepository();
