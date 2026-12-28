const { pool } = require("../config/db-config");
const { Class } = require("../models/class-model");
const { Course, Classroom, Schedule } = require("../models/academic-model");
const { Student, Lecturer } = require("../models/user-model");

/**
 * Một mục lịch học của lớp kèm số tiết liên tiếp.
 * @typedef {Object} ClassScheduleSyncItem
 * @property {number} scheduleId - ID ca học bắt đầu (`schedules.id`).
 * @property {number} periodsCount - Số tiết học liên tiếp.
 */

/**
 * Tham số kiểm tra xung đột khung lịch.
 * @typedef {Object} ScheduleConflictParams
 * @property {number} scheduleId - ID ca học bắt đầu.
 * @property {number} periodsCount - Số tiết học liên tiếp.
 * @property {Array<string|number>} [excludedClass=[]] - Danh sách ID lớp loại trừ khi kiểm tra (dùng khi cập nhật chính lớp đó).
 */

/**
 * Truy cập dữ liệu lớp học (`classes`), phân công giảng viên/trợ giảng (`class_lecturers`),
 * danh sách sinh viên (`class_students`) và lịch học của lớp (`class_schedules`).
 */
class ClassRepository {
  /**
   * Tạo bản ghi lớp học mới và trả về `id` của lớp vừa tạo.
   *
   * @param {Object} params
   * @param {string} params.courseId - Mã môn học (`courses.id`).
   * @param {string} params.classroomId - Mã phòng học (`classrooms.id`).
   * @param {number} params.maxStudents - Sĩ số tối đa của lớp.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<string|number>} ID lớp học mới tạo.
   */
  async create({ courseId, classroomId, maxStudents }, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `INSERT INTO classes (course_id, classroom_id, max_students)
       VALUES ($1, $2, $3)
       RETURNING id;`,
      [courseId, classroomId, maxStudents],
    );
    return result.rows[0].id;
  }

  /**
   * Đồng bộ toàn bộ lịch học (`class_schedules`) của lớp theo danh sách `scheduleItems`,
   * tự động bỏ qua các `scheduleId` bị trùng trong cùng payload.
   *
   * @param {number} classId - ID lớp học.
   * @param {Array<ClassScheduleSyncItem>} [scheduleItems=[]]
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async syncSchedules({ classId, scheduleItems = [] }, db = pool) {
    const runner = db ?? pool;
    await runner.query(`DELETE FROM class_schedules WHERE class_id = $1;`, [
      classId,
    ]);

    if (Array.isArray(scheduleItems) && scheduleItems.length > 0) {
      for (const item of scheduleItems) {
        const { scheduleId, periodsCount } = item;
        await runner.query(
          `INSERT INTO class_schedules (class_id, schedule_id, periods_count)
           VALUES ($1, $2, $3);`,
          [classId, scheduleId, periodsCount],
        );
      }
    }
  }

  /**
   * Kiểm tra phòng học có bị trùng lịch với lớp khác trong khoảng `[scheduleId, scheduleId + periodsCount - 1]`
   * cùng thứ (`weekday`) hay không.
   *
   * @param {string} classroomId - Mã phòng học.
   * @param {ScheduleConflictParams} params
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<boolean>}
   */
  async isClassroomScheduleConflicts(
    classroomId,
    { scheduleId, periodsCount, excludedClass = [] },
    db = pool,
  ) {
    const runner = db ?? pool;
    const cleanExcluded = (excludedClass || []).filter(Boolean);
    const maxScheduleId = scheduleId + periodsCount - 1;
    const result = await runner.query(
      `SELECT 1
       FROM class_schedules cs
       JOIN classes cl ON cs.class_id = cl.id
       JOIN schedules s_exist ON cs.schedule_id = s_exist.id
       JOIN schedules s_target ON s_target.id = $3
       WHERE cl.classroom_id = $1
         AND NOT (cs.class_id = ANY($2))
         AND s_exist.weekday = s_target.weekday
         AND cs.schedule_id <= $4
         AND (cs.schedule_id + cs.periods_count - 1) >= $3
       LIMIT 1;`,
      [classroomId, cleanExcluded, scheduleId, maxScheduleId],
    );
    return result.rowCount > 0;
  }

  /**
   * Kiểm tra giảng viên có bị trùng lịch dạy ở lớp khác trong khoảng ca học yêu cầu hay không.
   *
   * @param {string} lecturerId - Mã giảng viên.
   * @param {ScheduleConflictParams} params
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<boolean>}
   */
  async isLecturerScheduleConflicts(
    lecturerId,
    { scheduleId, periodsCount, excludedClass = [] },
    db = pool,
  ) {
    const runner = db ?? pool;
    const cleanExcluded = (excludedClass || []).filter(Boolean);
    const maxScheduleId = scheduleId + periodsCount - 1;
    const result = await runner.query(
      `SELECT 1
       FROM class_schedules cs
       JOIN class_lecturers clec ON cs.class_id = clec.class_id
       JOIN schedules s_exist ON cs.schedule_id = s_exist.id
       JOIN schedules s_target ON s_target.id = $3
       WHERE clec.lecturer_id = $1
         AND clec.role = 'LECTURER'
         AND NOT (cs.class_id = ANY($2))
         AND s_exist.weekday = s_target.weekday
         AND cs.schedule_id <= $4
         AND (cs.schedule_id + cs.periods_count - 1) >= $3
       LIMIT 1;`,
      [lecturerId, cleanExcluded, scheduleId, maxScheduleId],
    );
    return result.rowCount > 0;
  }

  /**
   * Kiểm tra sinh viên (với vai trò học viên hoặc trợ giảng `ASSISTANT`) có bị trùng lịch ở lớp khác hay không.
   *
   * @param {string} studentId - Mã sinh viên.
   * @param {ScheduleConflictParams} params
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<boolean>}
   */
  async isStudentScheduleConflicts(
    studentId,
    { scheduleId, periodsCount, excludedClass = [] },
    db = pool,
  ) {
    const runner = db ?? pool;
    const cleanExcluded = (excludedClass || []).filter(Boolean);
    const maxScheduleId = scheduleId + periodsCount - 1;

    const result = await runner.query(
      `SELECT 1
       FROM class_schedules cs
       JOIN schedules s_exist ON cs.schedule_id = s_exist.id
       JOIN schedules s_target ON s_target.id = $3
       WHERE NOT (cs.class_id = ANY($2))
         AND s_exist.weekday = s_target.weekday
         AND cs.schedule_id <= $4
         AND (cs.schedule_id + cs.periods_count - 1) >= $3
         AND (
           EXISTS (
             SELECT 1
             FROM class_students cst
             WHERE cst.class_id = cs.class_id
               AND cst.student_id = $1
           )
           OR EXISTS (
             SELECT 1
             FROM class_lecturers clec
             WHERE clec.class_id = cs.class_id
               AND clec.assistant_id = $1
               AND clec.role = 'ASSISTANT'
           )
         )
       LIMIT 1;`,
      [studentId, cleanExcluded, scheduleId, maxScheduleId],
    );
    return result.rowCount > 0;
  }

  /**
   * Xây dựng câu truy vấn `SELECT` đầy đủ thông tin lớp học (môn học, phòng học, giảng viên,
   * trợ giảng, danh sách sinh viên và lịch học).
   *
   * @param {string} [whereClause=""] - Mệnh đề `WHERE` nội bộ.
   * @returns {string}
   */
  buildSelectQuery(whereClause = "") {
    return `
      SELECT
        cl.id,
        cl.max_students,
        jsonb_build_object(
          'id', c.id,
          'name', c.name
        ) AS course,
        jsonb_build_object(
          'id', cr.id,
          'capacity', cr.capacity
        ) AS classroom,
        (
          SELECT jsonb_build_object(
            'id', l.id,
            'name', l.name,
            'major_id', l.major_id,
            'personal_info', l.personal_info
          )
          FROM class_lecturers clec
          JOIN lecturers l ON clec.lecturer_id = l.id
          WHERE clec.class_id = cl.id AND clec.role = 'LECTURER'
          LIMIT 1
        ) AS lecturer,
        (
          SELECT jsonb_build_object(
            'id', s.id,
            'name', s.name,
            'major_id', s.major_id,
            'personal_info', s.personal_info
          )
          FROM class_lecturers clec
          JOIN students s ON clec.assistant_id = s.id
          WHERE clec.class_id = cl.id AND clec.role = 'ASSISTANT'
          LIMIT 1
        ) AS assistant,
        COALESCE(
          (
            SELECT json_agg(DISTINCT jsonb_build_object(
              'id', s.id,
              'name', s.name,
              'major_id', s.major_id,
              'personal_info', s.personal_info
            ))
            FROM class_students cs
            JOIN students s ON cs.student_id = s.id
            WHERE cs.class_id = cl.id
          ),
          '[]'::json
        ) AS students,
        COALESCE(
          (
            SELECT json_agg(DISTINCT jsonb_build_object(
              'id', sc.id,
              'weekday', sc.weekday,
              'start_time', sc.start_time,
              'end_time', sc.end_time,
              'periods_count', csc.periods_count
            ))
            FROM class_schedules csc
            JOIN schedules sc ON csc.schedule_id = sc.id
            WHERE csc.class_id = cl.id
          ),
          '[]'::json
        ) AS schedule
      FROM classes cl
      JOIN courses c ON cl.course_id = c.id
      JOIN classrooms cr ON cl.classroom_id = cr.id
      ${whereClause}
      ORDER BY cl.id ASC;
    `;
  }

  /**
   * Ánh xạ các bản ghi SQL lớp học sang mảng instance `Class`.
   */
  mapRows(rows) {
    return rows.map(
      (row) =>
        new Class({
          id: row.id,
          course: new Course(row.course),
          classroom: new Classroom(row.classroom),
          max_students: row.max_students,
          lecturer: row.lecturer ? new Lecturer(row.lecturer) : null,
          assistant: row.assistant ? new Student(row.assistant) : null,
          students: (row.students || []).map((st) => new Student(st)),
          schedules: (row.schedule || []).map((sc) => ({
            startSchedule: new Schedule(sc),
            periodsCount: sc.periods_count,
          })),
        }),
    );
  }

  /**
   * Lấy toàn bộ lớp học trong hệ thống.
   */
  async searchAll(db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(this.buildSelectQuery());
    if (result.rows.length === 0) return { result: null };
    return { result: this.mapRows(result.rows) };
  }

  /**
   * Tìm lớp học theo `id`.
   */
  async findById(id, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      this.buildSelectQuery(`WHERE cl.id = $1`),
      [id],
    );
    if (result.rows.length === 0) return { result: null };
    return { result: this.mapRows(result.rows) };
  }

  /**
   * Tìm kiếm lớp học theo mã môn học (`course_id` khớp gần đúng).
   *
   * @param {string} courseId - Từ khóa mã môn học.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<{ result: Array<Class>|null }>}
   */
  async searchByCourseId(courseId, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      this.buildSelectQuery(`WHERE cl.course_id ILIKE $1`),
      [`%${courseId}%`],
    );
    if (result.rows.length === 0) return { result: null };
    return { result: this.mapRows(result.rows) };
  }

  /**
   * Cập nhật môn học, phòng học và sĩ số tối đa của một lớp học.
   */
  async update(id, { courseId, classroomId, maxStudents }, db = pool) {
    const runner = db ?? pool;
    await runner.query(
      `UPDATE classes
       SET course_id = $1, classroom_id = $2, max_students = $3
       WHERE id = $4;`,
      [courseId, classroomId, maxStudents, id],
    );
  }

  /**
   * Xóa các lớp học theo danh sách `ids`.
   *
   * @param {Array<string|number>} ids - Danh sách ID lớp học.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async delete(ids, db = pool) {
    const runner = db ?? pool;
    await runner.query(`DELETE FROM classes WHERE id = ANY($1);`, [ids]);
  }

  /**
   * Thêm một sinh viên vào danh sách lớp (`class_students`).
   */
  async addStudent({ classId, studentId }, db = pool) {
    const runner = db ?? pool;
    await runner.query(
      `INSERT INTO class_students (class_id, student_id)
       VALUES ($1, $2);`,
      [classId, studentId],
    );
  }

  /**
   * Xóa một sinh viên khỏi lớp học (`class_students`).
   *
   * @param {number} classId
   * @param {string} studentId
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async removeStudent(classId, studentId, db = pool) {
    console.log(studentId, classId);
    const runner = db ?? pool;
    await runner.query(
      `DELETE FROM class_students WHERE class_id = $1 AND student_id = $2;`,
      [classId, studentId],
    );
  }

  /**
   * Gán giảng viên chính cho lớp học.
   *
   * @param {Object} params
   * @param {number} params.classId
   * @param {string} params.lecturerId
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async assignLecturer({ classId, lecturerId }, db = pool) {
    const runner = db ?? pool;
    await runner.query(
      `DELETE FROM class_lecturers
       WHERE class_id = $1 AND role = 'LECTURER';`,
      [classId],
    );
    await runner.query(
      `INSERT INTO class_lecturers (class_id, lecturer_id, assistant_id, role)
       VALUES ($1, $2, $3, $4);`,
      [classId, lecturerId, null, "LECTURER"],
    );
  }

  /**
   * Gán trợ giảng (`ASSISTANT`) cho lớp học.
   *
   * @param {Object} params
   * @param {number} params.classId
   * @param {string} params.assistantId
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async assignAssistant({ classId, assistantId }, db = pool) {
    const runner = db ?? pool;
    await runner.query(
      `DELETE FROM class_lecturers
       WHERE class_id = $1 AND role = 'ASSISTANT';`,
      [classId],
    );
    await runner.query(
      `INSERT INTO class_lecturers (class_id, lecturer_id, assistant_id, role)
       VALUES ($1, $2, $3, $4);`,
      [classId, null, assistantId, "ASSISTANT"],
    );
  }

  /**
   * Gỡ vai trò giảng viên hoặc trợ giảng theo danh sách mã nhân sự `ids`.
   *
   * @param {Array<string>} ids
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async removeStaff(ids, db = pool) {
    const runner = db ?? pool;
    await runner.query(
      `DELETE FROM class_lecturers
       WHERE lecturer_id = ANY($1) OR assistant_id = ANY($1);`,
      [ids],
    );
  }

  /**
   * Kiểm tra sinh viên có nằm trong danh sách học viên của lớp hay không.
   *
   * @param {number} classId
   * @param {string} studentId
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<boolean>}
   */
  async isStudentInClass(classId, studentId, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT 1
       FROM class_students
       WHERE class_id = $1 AND student_id = $2
       LIMIT 1;`,
      [classId, studentId],
    );
    return result.rowCount > 0;
  }

  async isStudentInManage({ studentId, lecturerId }, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT 1
       FROM class_students AS cs
       JOIN class_lecturers AS cl ON cs.class_id = cl.class_id
       WHERE cs.student_id = $1 AND cl.lecturer_id = $2
       LIMIT 1;`,
      [studentId, lecturerId],
    );
    return result.rowCount > 0;
  }

  /**
   * Kiểm tra giảng viên có được phân công vào lớp hay không.
   *
   * @param {number} classId
   * @param {string} lecturerId
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<boolean>}
   */
  async isLecturerInClass(classId, lecturerId, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT 1
       FROM class_lecturers
       WHERE class_id = $1 AND lecturer_id = $2
       LIMIT 1;`,
      [classId, lecturerId],
    );
    return result.rowCount > 0;
  }

  /**
   * Lấy danh sách mã tài khoản sinh viên (`student_id`) thuộc lớp học.
   *
   * @param {number} classId
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<Array<Student>>}
   */
  async findStudentAccountIdsByClassId(classId, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT DISTINCT cs.student_id AS id
       FROM class_students cs
       WHERE cs.class_id = $1;`,
      [classId],
    );
    return result.rows.map((row) => new Student(row));
  }

  /**
   * Lấy danh sách mã tài khoản giảng viên và trợ giảng của lớp học.
   *
   * @param {number} classId
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<Array<Lecturer>>}
   */
  async findLecturerAccountIdsByClassId(classId, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT DISTINCT id
       FROM (
         SELECT lecturer_id AS id FROM class_lecturers WHERE class_id = $1 AND lecturer_id IS NOT NULL
         UNION
         SELECT assistant_id AS id FROM class_lecturers WHERE class_id = $1 AND assistant_id IS NOT NULL
       ) AS staff;`,
      [classId],
    );
    return result.rows.map((row) => new Lecturer(row));
  }

  /**
   * Kiểm tra giảng viên đã từng dạy lớp thuộc môn học (`courseId`) hay chưa.
   */
  async hasLecturerInCourse({ courseId, lecturerId }, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT 1
       FROM class_lecturers clec
       JOIN classes cl ON clec.class_id = cl.id
       JOIN courses c ON cl.course_id = c.id
       WHERE c.id = $1 AND clec.lecturer_id = $2
       LIMIT 1;`,
      [courseId, lecturerId],
    );
    return result.rowCount > 0;
  }

  /**
   * Kiểm tra giảng viên có được phép dạy môn học (courseId) hay không.
   * Trả về boolean (true = được dạy, false = không được dạy).
   */
  async canTeachClass(lecturerId, courseId, db = pool) {
    const runner = db ?? pool;
    const query = `
      SELECT 1
        FROM lecturers l
        JOIN major_courses mc ON l.major_id = mc.major_id
        WHERE l.id = $1
          AND mc.course_id = $2;
    `;
    const result = await runner.query(query, [lecturerId, courseId]);
    return result.rowCount > 0;
  }

  /**
   * Kiểm tra sinh viên có đủ điều kiện học môn học (courseId) hay không:
   * - Thuộc ngành được phép học môn
   * Trả về boolean.
   */
  async canStudyClass(studentId, courseId, db = pool) {
    const runner = db ?? pool;
    const query = `
      SELECT 1
        FROM students s
        JOIN major_courses mc ON s.major_id = mc.major_id
        WHERE s.id = $1
          AND mc.course_id = $2;
    `;
    const result = await runner.query(query, [studentId, courseId]);
    return result.rowCount > 0;
  }

  /**
   * Kiểm tra sinh viên đã đăng ký (hoặc đang học) bất kỳ lớp nào
   * thuộc môn học (courseId) này chưa.
   * Trả về boolean (true = đã đăng ký môn này, false = chưa).
   */
  async isStudentEnrolledInCourse(studentId, courseId, db = pool) {
    const runner = db ?? pool;
    const query = `
      SELECT 1
        FROM class_students cs
        JOIN classes c ON c.id = cs.class_id
        WHERE cs.student_id = $1
          AND c.course_id = $2
    `;
    const result = await runner.query(query, [studentId, courseId]);
    return result.rowCount > 0;
  }

  //
  async findStudentsByTeacher(lecturerId, db = pool) {
    const runner = db ?? pool;
    const query = `
      SELECT DISTINCT s.id AS id, s.name AS name
      FROM class_students cs
      JOIN class_lecturers cl ON cl.class_id = cs.class_id
      JOIN students AS s ON cs.student_id = s.id
      WHERE cl.lecturer_id = $1
  `;
    const result = await runner.query(query, [lecturerId]);
    if (result.rows.length === 0) return { result: null };
    return { result: result.rows.map((row) => new Student(row)) };
  }
}

module.exports = new ClassRepository();
