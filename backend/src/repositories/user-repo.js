const { pool } = require("../config/db-config");
const { Student, Lecturer } = require("../models/user-model");
const { Major, Course, Classroom } = require("../models/academic-model");
const { Class } = require("../models/class-model");
const { Account } = require("../models/auth-model");

/**
 * @typedef {Object} StudentQueryResult
 * @property {Array<Student>|null} result
 */

/**
 * @typedef {Object} LecturerQueryResult
 * @property {Array<Lecturer>|null} result
 */

/**
 * Truy cập dữ liệu sinh viên (`students`) và giảng viên (`lecturers`) kèm thông tin chuyên ngành và lớp học liên quan.
 */
class UserRepository {
  // ================= STUDENTS =================
  async createStudent(data, db = pool) {
    const runner = db ?? pool;
    const { id, name, majorId } = data;
    const query = `INSERT INTO students (id, name, major_id) VALUES ($1, $2, $3);`;
    await runner.query(query, [id, name, majorId]);
  }

  /**
   * Xây dựng câu truy vấn `SELECT` sinh viên kèm chuyên ngành (`major`) và danh sách lớp đang học (`classes`).
   *
   * @param {string} [whereClause=""] - Mệnh đề `WHERE` nội bộ.
   * @returns {string}
   * @private
   */
  _buildStudentQuery(whereClause = "") {
    return `
      SELECT
        s.id,
        s.name,
        s.personal_info,
        jsonb_build_object(
          'id', acc.id,
          'email', acc.email,
          'role', acc.role,
          'status', acc.status,
          'last_login_at', acc.last_login_at,
          'created_at', acc.created_at
        ) AS account,
        jsonb_build_object('id', m.id, 'name', m.name) AS major,
        COALESCE(
          (
            SELECT json_agg(DISTINCT jsonb_build_object(
              'id', cl.id,
              'course_id', cl.course_id,
              'classroom_id', cl.classroom_id
            ))
            FROM class_students cs
            JOIN classes cl ON cs.class_id = cl.id
            WHERE cs.student_id = s.id
          ),
          '[]'::json
        ) AS classes
      FROM students s
      JOIN majors m ON s.major_id = m.id
      JOIN accounts acc ON s.id = acc.id
      ${whereClause}
      ORDER BY s.id ASC;
    `;
  }

  /**
   * Ánh xạ các bản ghi SQL sinh viên sang mảng instance `Student`.
   *
   * @param {Array<Object>} rows
   * @returns {Array<Student>}
   * @private
   */
  _mapStudentRows(rows) {
    return rows.map((row) => {
      return new Student({
        id: row.id,
        name: row.name,
        account: new Account(row.account),
        major: new Major(row.major),
        personal_info: row.personal_info,
        classes: (row.classes || []).map(
          (cl) =>
            new Class({
              id: cl.id,
              course: new Course({ id: cl.course_id }),
              classroom: new Classroom({ id: cl.classroom_id }),
            }),
        ),
      });
    });
  }

  /**
   * Tìm sinh viên theo mã `id` chính xác.
   *
   * @param {string} id - Mã sinh viên (`students.id`).
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<StudentQueryResult>}
   */
  async findStudentById(id, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      this._buildStudentQuery(`WHERE s.id = $1`),
      [id],
    );
    if (result.rows.length === 0) return { result: null };
    return { result: this._mapStudentRows(result.rows) };
  }

  /**
   * Lấy danh sách toàn bộ sinh viên.
   *
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<StudentQueryResult>}
   */
  async searchAllStudents(db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(this._buildStudentQuery());

    if (result.rows.length === 0) {
      return { result: null };
    }
    return { result: this._mapStudentRows(result.rows) };
  }

  /**
   * Tìm kiếm gần đúng sinh viên theo mã `id`.
   *
   * @param {string} id - Từ khóa mã sinh viên.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<StudentQueryResult>}
   */
  async searchStudentsById(id, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      this._buildStudentQuery(`WHERE s.id ILIKE $1`),
      [`%${id}%`],
    );
    if (result.rows.length === 0) return { result: null };
    return { result: this._mapStudentRows(result.rows) };
  }

  /**
   * Tìm kiếm gần đúng sinh viên theo tên (`name`).
   *
   * @param {string} name - Từ khóa tên sinh viên.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<StudentQueryResult>}
   */
  async searchStudentsByName(name, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      this._buildStudentQuery(`WHERE s.name ILIKE $1`),
      [`%${name}%`],
    );
    if (result.rows.length === 0) return { result: null };
    return { result: this._mapStudentRows(result.rows) };
  }

  /**
   * Tìm kiếm gần đúng sinh viên theo đồng thời `id` và `name`.
   *
   * @param {Object} params
   * @param {string} params.id - Từ khóa mã sinh viên.
   * @param {string} params.name - Từ khóa tên sinh viên.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<StudentQueryResult>}
   */
  async searchStudentsByIdAndName({ id, name }, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      this._buildStudentQuery(`WHERE s.id ILIKE $1 AND s.name ILIKE $2`),
      [`%${id}%`, `%${name}%`],
    );
    if (result.rows.length === 0) return { result: null };
    return { result: this._mapStudentRows(result.rows) };
  }

  /**
   * Cập nhật tên, chuyên ngành và thông tin cá nhân của sinh viên theo `id`.
   *
   * @param {string} id - Mã sinh viên.
   * @param {Object} data
   * @param {string} data.name - Tên sinh viên.
   * @param {string} data.majorId - Mã chuyên ngành (`majors.id`).
   * @param {Object} data.personalInfo - Thông tin cá nhân (`JSON`).
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async updateStudent(id, { name, majorId, personalInfo }, db = pool) {
    const runner = db ?? pool;
    await runner.query(
      `UPDATE students
       SET name = $1, major_id = $2, personal_info = $3
       WHERE id = $4;`,
      [name, majorId, personalInfo, id],
    );
  }

  // ================= LECTURERS =================
  async createLecturer(data, db = pool) {
    const runner = db ?? pool;
    const { id, name, majorId } = data;
    const query = `INSERT INTO lecturers (id, name, major_id) VALUES ($1, $2, $3);`;
    await runner.query(query, [id, name, majorId]);
  }

  /**
   * Xây dựng câu truy vấn `SELECT` giảng viên kèm chuyên ngành (`major`) và danh sách lớp phụ trách (`classes`).
   *
   * @param {string} [whereClause=""] - Mệnh đề `WHERE` nội bộ.
   * @returns {string}
   * @private
   */
  _buildLecturerQuery(whereClause = "") {
    return `
      SELECT
        l.id,
        l.name,
        l.personal_info,
        jsonb_build_object(
          'id', acc.id,
          'email', acc.email,
          'role', acc.role,
          'status', acc.status,
          'last_login_at', acc.last_login_at,
          'created_at', acc.created_at
        ) AS account,
        jsonb_build_object('id', m.id, 'name', m.name) AS major,
        COALESCE(
          (
            SELECT json_agg(DISTINCT jsonb_build_object(
              'id', cl.id,
              'course_id', cl.course_id,
              'classroom_id', cl.classroom_id
            ))
            FROM class_lecturers clec
            JOIN classes cl ON clec.class_id = cl.id
            WHERE clec.lecturer_id = l.id
          ),
          '[]'::json
        ) AS classes
      FROM lecturers l
      JOIN majors m ON l.major_id = m.id
      JOIN accounts acc ON l.id = acc.id
      ${whereClause}
      ORDER BY l.id ASC;
    `;
  }

  /**
   * Ánh xạ các bản ghi SQL giảng viên sang mảng instance `Lecturer`.
   *
   * @param {Array<Object>} rows
   * @returns {Array<Lecturer>}
   * @private
   */
  _mapLecturerRows(rows) {
    return rows.map(
      (row) =>
        new Lecturer({
          id: row.id,
          name: row.name,
          major: new Major(row.major),
          account: new Account(row.account),
          personal_info: row.personal_info,
          classes: (row.classes || []).map(
            (cl) =>
              new Class({
                id: cl.id,
                course: new Course({ id: cl.course_id }),
                classroom: new Classroom({ id: cl.classroom_id }),
              }),
          ),
        }),
    );
  }

  /**
   * Tìm giảng viên theo mã `id` chính xác.
   *
   * @param {string} id - Mã giảng viên (`lecturers.id`).
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<LecturerQueryResult>}
   */
  async findLecturerById(id, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      this._buildLecturerQuery(`WHERE l.id = $1`),
      [id],
    );
    if (result.rows.length === 0) return { result: null };
    return { result: this._mapLecturerRows(result.rows) };
  }

  /**
   * Lấy danh sách toàn bộ giảng viên.
   *
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<LecturerQueryResult>}
   */
  async searchAllLecturers(db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(this._buildLecturerQuery());
    return { result: this._mapLecturerRows(result.rows) };
  }

  /**
   * Tìm kiếm gần đúng giảng viên theo mã `id`.
   *
   * @param {string} id - Từ khóa mã giảng viên.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<LecturerQueryResult>}
   */
  async searchLecturersById(id, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      this._buildLecturerQuery(`WHERE l.id ILIKE $1`),
      [`%${id}%`],
    );
    if (result.rows.length === 0) return { result: null };
    return { result: this._mapLecturerRows(result.rows) };
  }

  /**
   * Tìm kiếm gần đúng giảng viên theo tên (`name`).
   *
   * @param {string} name - Từ khóa tên giảng viên.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<LecturerQueryResult>}
   */
  async searchLecturersByName(name, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      this._buildLecturerQuery(`WHERE l.name ILIKE $1`),
      [`%${name}%`],
    );
    if (result.rows.length === 0) return { result: null };
    return { result: this._mapLecturerRows(result.rows) };
  }

  /**
   * Tìm kiếm gần đúng giảng viên theo đồng thời `id` và `name`.
   *
   * @param {Object} params
   * @param {string} params.id - Từ khóa mã giảng viên.
   * @param {string} params.name - Từ khóa tên giảng viên.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<LecturerQueryResult>}
   */
  async searchLecturersByIdAndName({ id, name }, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      this._buildLecturerQuery(`WHERE l.id ILIKE $1 AND l.name ILIKE $2`),
      [`%${id}%`, `%${name}%`],
    );
    if (result.rows.length === 0) return { result: null };
    return { result: this._mapLecturerRows(result.rows) };
  }

  /**
   * Cập nhật tên, chuyên ngành và thông tin cá nhân của giảng viên theo `id`.
   *
   * @param {string} id - Mã giảng viên.
   * @param {Object} data
   * @param {string} data.name - Tên giảng viên.
   * @param {string} data.major_id - Mã chuyên ngành (`majors.id`).
   * @param {Object} data.personal_info - Thông tin cá nhân (`JSON`).
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async updateLecturer(id, { name, majorId, personalInfo }, db = pool) {
    const runner = db ?? pool;
    await runner.query(
      `UPDATE lecturers
       SET name = $1, major_id = $2, personal_info = $3
       WHERE id = $4;`,
      [name, majorId, personalInfo, id],
    );
  }
}

module.exports = new UserRepository();
