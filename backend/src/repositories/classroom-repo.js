const { pool } = require("../config/db-config");
const { Classroom } = require("../models/academic-model");
const { Class } = require("../models/class-model");

/**
 * @typedef {Object} ClassroomQueryResult
 * @property {Array<Classroom>|null} result - Danh sách model `Classroom` hoặc `null` nếu không có bản ghi.
 */

/**
 * Truy cập dữ liệu bảng `classrooms` và danh sách lớp học liên quan từ bảng `classes`.
 */
class ClassroomRepository {
  /**
   * Thêm một phòng học mới vào bảng `classrooms`.
   *
   * @param {Object} data
   * @param {string} data.id - Mã phòng học (kiểu TEXT).
   * @param {number} data.capacity - Sức chứa tối đa.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async create(data, db = pool) {
    const runner = db ?? pool;
    const { id, capacity } = data;
    const query = `INSERT INTO classrooms (id, capacity) VALUES ($1, $2);`;
    await runner.query(query, [id, capacity]);
  }

  /**
   * Tạo câu truy vấn `SELECT` lấy thông tin phòng học kèm mảng `classes` dạng JSON.
   *
   * @param {string} [whereClause=""] - Mệnh đề `WHERE` nội bộ.
   * @returns {string}
   * @private
   */
  _buildSelectQuery(whereClause = "") {
    // Dùng correlated subquery để tổng hợp danh sách lớp mà không nhân bản dòng của bảng `classrooms`.
    return `
      SELECT
        c.id,
        c.capacity,
        COALESCE(
          (
            SELECT json_agg(DISTINCT jsonb_build_object('id', cl.id))
            FROM classes cl
            WHERE cl.classroom_id = c.id
          ),
          '[]'::json
        ) AS classes
      FROM classrooms c
      ${whereClause}
      ORDER BY c.id ASC;
    `;
  }

  /**
   * Ánh xạ các bản ghi SQL sang mảng instance `Classroom` và các `Class` liên quan.
   *
   * @param {Array<Object>} rows
   * @returns {Array<Classroom>}
   * @private
   */
  _mapRows(rows) {
    return rows.map((row) => {
      const classroom = new Classroom({
        id: row.id,
        capacity: row.capacity,
        classes: [],
      });

      classroom.classes = (row.classes || []).map(
        (cl) =>
          new Class({
            id: cl.id,
          }),
      );

      return classroom;
    });
  }

  /**
   * Lấy toàn bộ danh sách phòng học.
   *
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<ClassroomQueryResult>}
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
   * Tìm phòng học theo `id` chính xác.
   *
   * @param {string} id - Mã phòng học.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<ClassroomQueryResult>}
   */
  async findById(id, db = pool) {
    const runner = db ?? pool;
    const query = this._buildSelectQuery(`WHERE c.id = $1`);
    const result = await runner.query(query, [id]);
    if (result.rows.length === 0) {
      return { result: null };
    }
    return { result: this._mapRows(result.rows) };
  }

  /**
   * Tìm kiếm gần đúng phòng học theo mã phòng (`id`).
   *
   * @param {string} id - Từ khóa mã phòng học.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<ClassroomQueryResult>}
   */
  async searchById(id, db = pool) {
    const runner = db ?? pool;
    const query = this._buildSelectQuery(`WHERE c.id ILIKE $1`);
    const result = await runner.query(query, [`%${id}%`]);
    if (result.rows.length === 0) {
      return { result: null };
    }
    return { result: this._mapRows(result.rows) };
  }

  /**
   * Tìm kiếm phòng học có sức chứa lớn hơn hoặc bằng `capacity`.
   *
   * @param {number} capacity - Sức chứa tối thiểu.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<ClassroomQueryResult>}
   */
  async searchByMinCapacity(capacity, db = pool) {
    const runner = db ?? pool;
    const query = this._buildSelectQuery(`WHERE c.capacity >= $1`);
    const result = await runner.query(query, [capacity]);
    if (result.rows.length === 0) {
      return { result: null };
    }
    return { result: this._mapRows(result.rows) };
  }

  /**
   * Tìm kiếm phòng học theo từ khóa `id` và sức chứa tối thiểu `capacity`.
   *
   * @param {string} id - Từ khóa mã phòng học.
   * @param {number} capacity - Sức chứa tối thiểu.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<ClassroomQueryResult>}
   */
  async searchByIdAndMinCapacity(id, capacity, db = pool) {
    const runner = db ?? pool;
    const query = this._buildSelectQuery(
      `WHERE c.id ILIKE $1 AND c.capacity >= $2`,
    );
    const result = await runner.query(query, [`%${id}%`, capacity]);
    if (result.rows.length === 0) {
      return { result: null };
    }
    return { result: this._mapRows(result.rows) };
  }

  /**
   * Cập nhật sức chứa của phòng học theo `id`.
   *
   * @param {string} id - Mã phòng học.
   * @param {Object} data
   * @param {number} data.capacity - Sức chứa mới.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async update(id, data, db = pool) {
    const runner = db ?? pool;
    const { capacity } = data;
    await runner.query(`UPDATE classrooms SET capacity = $1 WHERE id = $2;`, [
      capacity,
      id,
    ]);
  }

  /**
   * Xóa các phòng học theo danh sách `ids`.
   *
   * @param {Array<string>} ids - Danh sách mã phòng học.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async delete(ids, db = pool) {
    const runner = db ?? pool;
    await runner.query(`DELETE FROM classrooms WHERE id = ANY($1);`, [ids]);
  }
}

module.exports = new ClassroomRepository();
