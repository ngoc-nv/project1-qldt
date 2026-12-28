const { pool } = require("../config/db-config");
const { Major, Course } = require("../models/academic-model");
const { Student, Lecturer } = require("../models/user-model");

/**
 * @typedef {Object} MajorQueryResult
 * @property {Array<Major>|null} result - Danh sách model `Major` hoặc `null` nếu không có bản ghi.
 */

/**
 * Truy cập dữ liệu bảng `majors` và tổng hợp các thực thể liên quan (`students`, `lecturers`, `courses`).
 */
class MajorRepository {
  /**
   * Thêm một chuyên ngành mới vào bảng `majors`.
   *
   * @param {Object} data
   * @param {string} data.id - Mã chuyên ngành.
   * @param {string} data.name - Tên chuyên ngành.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool] - Client/pool để chạy query (hỗ trợ transaction).
   * @returns {Promise<void>}
   */
  async create(data, db = pool) {
    const runner = db ?? pool;
    const { id, name } = data;
    const query = `INSERT INTO majors (id, name) VALUES ($1, $2);`;
    await runner.query(query, [id, name]);
  }

  /**
   * Tạo câu truy vấn `SELECT` lấy thông tin chuyên ngành kèm danh sách sinh viên, giảng viên và môn học dạng JSON.
   *
   * @param {string} [whereClause=""] - Mệnh đề `WHERE` tùy chọn (chỉ truyền chuỗi điều kiện nội bộ an toàn).
   * @returns {string} Câu lệnh SQL hoàn chỉnh.
   * @private
   */
  _buildSelectQuery(whereClause = "") {
    // Dùng subquery + DISTINCT để tránh nhân bản dòng khi join nhiều bảng quan hệ 1-nhiều / nhiều-nhiều.
    return `
      SELECT
        m.id,
        m.name,
        COALESCE(
          (
            SELECT json_agg(DISTINCT jsonb_build_object(
              'id', s.id
            ))
            FROM students s
            WHERE s.major_id = m.id
          ),
          '[]'::json
        ) AS students,
        COALESCE(
          (
            SELECT json_agg(DISTINCT jsonb_build_object(
              'id', l.id
            ))
            FROM lecturers l
            WHERE l.major_id = m.id
          ),
          '[]'::json
        ) AS lecturers,
        COALESCE(
          (
            SELECT json_agg(DISTINCT jsonb_build_object(
              'id', c.id
            ))
            FROM major_courses mc
            JOIN courses c ON mc.course_id = c.id
            WHERE mc.major_id = m.id
          ),
          '[]'::json
        ) AS courses
      FROM majors m
      ${whereClause}
      ORDER BY m.id ASC;
    `;
  }

  /**
   * Chuyển đổi các bản ghi thô từ PostgreSQL sang mảng instance `Major` kèm các model con.
   *
   * @param {Array<Object>} rows - Các dòng kết quả từ câu truy vấn.
   * @returns {Array<Major>}
   * @private
   */
  _mapRows(rows) {
    return rows.map((row) => {
      const major = new Major({
        id: row.id,
        name: row.name,
        students: (row.students || []).map(
          (st) =>
            new Student({
              id: st.id,
            }),
        ),
        lecturers: (row.lecturers || []).map(
          (lec) =>
            new Lecturer({
              id: lec.id,
            }),
        ),
        courses: (row.courses || []).map(
          (course) =>
            new Course({
              id: course.id,
            }),
        ),
      });

      return major;
    });
  }

  /**
   * Tìm chuyên ngành theo `id` chính xác.
   *
   * @param {string} id - Mã chuyên ngành cần tìm.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<MajorQueryResult>}
   */
  async findById(id, db = pool) {
    const runner = db ?? pool;
    const query = this._buildSelectQuery(`WHERE m.id = $1`);
    const result = await runner.query(query, [id]);
    if (result.rows.length === 0) {
      return { result: null };
    }
    return { result: this._mapRows(result.rows) };
  }

  /**
   * Lấy tất cả chuyên ngành.
   *
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<MajorQueryResult>}
   */
  async searchAll(db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(this._buildSelectQuery());
    if (result.rows.length === 0) {
      return { result: null };
    }
    return { result: this._mapRows(result.rows) };
  }

  /**
   * Tìm kiếm gần đúng chuyên ngành theo `id` (không phân biệt hoa thường).
   *
   * @param {string} id - Chuỗi hoặc mã chuyên ngành cần tìm.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<MajorQueryResult>}
   */
  async searchById(id, db = pool) {
    const runner = db ?? pool;
    const query = this._buildSelectQuery(`WHERE m.id ILIKE $1`);
    const result = await runner.query(query, [`%${id}%`]);
    if (result.rows.length === 0) {
      return { result: null };
    }
    return { result: this._mapRows(result.rows) };
  }

  /**
   * Tìm kiếm gần đúng chuyên ngành theo tên (không phân biệt hoa thường).
   *
   * @param {string} name - Từ khóa tên chuyên ngành.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<MajorQueryResult>}
   */
  async searchByName(name, db = pool) {
    const runner = db ?? pool;
    const query = this._buildSelectQuery(`WHERE m.name ILIKE $1`);
    const result = await runner.query(query, [`%${name}%`]);
    if (result.rows.length === 0) {
      return { result: null };
    }
    return { result: this._mapRows(result.rows) };
  }

  /**
   * Tìm kiếm gần đúng chuyên ngành theo đồng thời cả `id` và `name`.
   *
   * @param {string} id - Từ khóa mã chuyên ngành.
   * @param {string} name - Từ khóa tên chuyên ngành.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<MajorQueryResult>}
   */
  async searchByIdAndName(id, name, db = pool) {
    const runner = db ?? pool;
    const query = this._buildSelectQuery(
      `WHERE m.id ILIKE $1 AND m.name ILIKE $2`,
    );
    const result = await runner.query(query, [`%${id}%`, `%${name}%`]);
    if (result.rows.length === 0) {
      return { result: null };
    }
    return { result: this._mapRows(result.rows) };
  }

  /**
   * Cập nhật tên chuyên ngành theo `id`.
   *
   * @param {string} id - Mã chuyên ngành cần cập nhật.
   * @param {Object} data
   * @param {string} data.name - Tên chuyên ngành mới.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async update(id, data, db = pool) {
    const runner = db ?? pool;
    const { name } = data;
    const query = `UPDATE majors SET name = $1 WHERE id = $2;`;
    await runner.query(query, [name, id]);
  }

  /**
   * Xóa các chuyên ngành theo danh sách `ids`.
   *
   * @param {Array<string>} ids - Mảng ID cần xóa.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async delete(ids, db = pool) {
    const runner = db ?? pool;
    const text = `
      DELETE FROM majors
      WHERE id = ANY($1);`;
    await runner.query(text, [ids]);
  }
}

module.exports = new MajorRepository();
