const { pool } = require("../config/db-config");
const { Course, Major } = require("../models/academic-model");
const { LearningMaterial, Class } = require("../models/class-model");

/**
 * @typedef {Object} CourseQueryResult
 * @property {Array<Course>|null} result - Danh sách model `Course` hoặc `null` nếu không có dữ liệu.
 */

/**
 * Truy cập dữ liệu bảng `courses`, quan hệ `major_courses`, lớp học liên quan và tài liệu học tập.
 */
class CourseRepository {
  /**
   * Thêm môn học mới và liên kết với danh sách chuyên ngành (`major_courses`).
   *
   * @param {Object} data
   * @param {string} data.id - Mã môn học.
   * @param {string} data.name - Tên môn học.
   * @param {number} data.credit - Số tín chỉ.
   * @param {Array<string>} [data.majorIds=[]] - Danh sách mã chuyên ngành.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async create(data, db = pool) {
    const runner = db ?? pool;
    const { id, name, credit, majorIds = [] } = data;

    await runner.query(
      `INSERT INTO courses (id, name, credit) VALUES ($1, $2, $3);`,
      [id, name, credit],
    );

    if (Array.isArray(majorIds) && majorIds.length > 0) {
      for (const majorId of majorIds) {
        await runner.query(
          `INSERT INTO major_courses (major_id, course_id) VALUES ($1, $2);`,
          [majorId, id],
        );
      }
    }
  }

  /**
   * Tạo câu truy vấn `SELECT` môn học kèm danh sách ngành, lớp và tài liệu học tập dạng JSON.
   *
   * @param {string} [whereClause=""] - Mệnh đề `WHERE` nội bộ.
   * @returns {string}
   * @private
   */
  _buildSelectQuery(whereClause = "") {
    // Dùng correlated subqueries + DISTINCT để tổng hợp quan hệ mà không làm nhân bản dòng của bảng `courses`.
    return `
      SELECT
        c.id,
        c.name,
        c.credit,
        COALESCE(
          (
            SELECT json_agg(DISTINCT jsonb_build_object('id', mc.major_id))
            FROM major_courses mc
            WHERE mc.course_id = c.id
          ),
          '[]'::json
        ) AS majors,
        COALESCE(
          (
            SELECT json_agg(DISTINCT jsonb_build_object('id', cl.id))
            FROM classes cl
            WHERE cl.course_id = c.id
          ),
          '[]'::json
        ) AS classes,
        COALESCE(
          (
            SELECT json_agg(DISTINCT jsonb_build_object(
              'id', lm.id,
              'course_id', lm.course_id,
              'title', lm.title,
              'file_path', lm.file_path,
              'created_at', lm.created_at
            ))
            FROM learning_materials lm
            WHERE lm.course_id = c.id
          ),
          '[]'::json
        ) AS learning_materials
      FROM courses c
      ${whereClause}
      ORDER BY c.id ASC;
    `;
  }

  /**
   * Chuyển đổi các dòng kết quả SQL sang mảng instance `Course`.
   *
   * @param {Array<Object>} rows
   * @returns {Array<Course>}
   * @private
   */
  _mapRows(rows) {
    return rows.map(
      (row) =>
        new Course({
          id: row.id,
          name: row.name,
          credit: row.credit,
          majors: (row.majors || []).map((maj) => new Major({ id: maj.id })),
          classes: (row.classes || []).map((cl) => new Class({ id: cl.id })),
          learning_materials: (row.learning_materials || []).map(
            (item) =>
              new LearningMaterial({
                id: item.id,
                course_id: item.course_id,
                title: item.title,
                file_path: item.file_path,
                created_at: item.created_at,
              }),
          ),
        }),
    );
  }

  /**
   * Tìm môn học theo `id` chính xác.
   *
   * @param {string} id - Mã môn học.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<CourseQueryResult>}
   */
  async findById(id, db = pool) {
    const runner = db ?? pool;
    const query = this._buildSelectQuery(`WHERE c.id = $1`);
    const result = await runner.query(query, [id]);
    if (result.rows.length === 0) return { result: null };
    return { result: this._mapRows(result.rows) };
  }

  /**
   * Lấy toàn bộ môn học.
   *
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<CourseQueryResult>}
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
   * Tìm kiếm gần đúng môn học theo tên.
   *
   * @param {string} name - Từ khóa tên môn học.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<CourseQueryResult>}
   */
  async searchByName(name, db = pool) {
    const runner = db ?? pool;
    const query = this._buildSelectQuery(`WHERE c.name ILIKE $1`);
    const result = await runner.query(query, [`%${name}%`]);
    if (result.rows.length === 0) return { result: null };
    return { result: this._mapRows(result.rows) };
  }

  /**
   * Tìm kiếm gần đúng môn học theo đồng thời `id` và `name`.
   *
   * @param {Object} params
   * @param {string} params.id - Từ khóa mã môn học.
   * @param {string} params.name - Từ khóa tên môn học.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<CourseQueryResult>}
   */
  async searchByIdAndName({ id, name }, db = pool) {
    const runner = db ?? pool;
    const query = this._buildSelectQuery(
      `WHERE c.id ILIKE $1 AND c.name ILIKE $2`,
    );
    const result = await runner.query(query, [`%${id}%`, `%${name}%`]);
    if (result.rows.length === 0) return { result: null };
    return { result: this._mapRows(result.rows) };
  }

  /**
   * Cập nhật tên và số tín chỉ của môn học theo `id`.
   *
   * @param {string} id - Mã môn học.
   * @param {Object} data
   * @param {string} data.name - Tên môn học.
   * @param {number} data.credit - Số tín chỉ.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async update(id, data, db = pool) {
    const runner = db ?? pool;
    const { name, credit } = data;
    await runner.query(
      `UPDATE courses SET name = $1, credit = $2 WHERE id = $3;`,
      [name, credit, id],
    );
  }

  /**
   * Đồng bộ danh sách chuyên ngành thuộc môn học (xóa liên kết cũ và chèn lại các mã ngành duy nhất).
   *
   * @param {string} id - Mã môn học.
   * @param {Array<string>} [majorIds=[]]
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async syncMajors(id, majorIds = [], db = pool) {
    const runner = db ?? pool;
    await runner.query(`DELETE FROM major_courses WHERE course_id = $1;`, [id]);

    if (Array.isArray(majorIds) && majorIds.length > 0) {
      const uniqueMajorIds = [...new Set(majorIds)];
      for (const majorId of uniqueMajorIds) {
        await runner.query(
          `INSERT INTO major_courses (major_id, course_id) VALUES ($1, $2);`,
          [majorId, id],
        );
      }
    }
  }

  /**
   * Xóa các môn học theo danh sách `ids`.
   *
   * @param {Array<string>} ids - Danh sách mã môn học.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async delete(ids, db = pool) {
    const runner = db ?? pool;
    await runner.query(`DELETE FROM courses WHERE id = ANY($1);`, [ids]);
  }

  /**
   * Thêm bản ghi tài liệu học tập vào bảng `learning_materials`.
   */
  async addMaterial(data, db = pool) {
    const runner = db ?? pool;
    const { courseId, title, filePath } = data;
    await runner.query(
      `INSERT INTO learning_materials (course_id, title, file_path)
       VALUES ($1, $2, $3);`,
      [courseId, title, filePath],
    );
  }

  async updateMaterial(data, db = pool) {
    const runner = db ?? pool;
    const { id, title, filePath } = data;
    await runner.query(
      `UPDATE learning_materials
       SET title = $2, file_path = $3
       WHERE id = $1;`,
      [id, title, filePath],
    );
  }

  async getAllMaterials(courseId, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT * 
       FROM learning_materials
       WHERE course_id = $1;`,
      [courseId],
    );
    if (result.rows.length == 0) return { result: null };
    return { result: result.rows.map((row) => new LearningMaterial(row)) };
  }

  /**
   * Xóa các tài liệu học tập theo danh sách `ids`.
   */
  async deleteMaterials(ids, db = pool) {
    const runner = db ?? pool;
    await runner.query(`DELETE FROM learning_materials WHERE id = ANY($1);`, [
      ids,
    ]);
  }
}

module.exports = new CourseRepository();
