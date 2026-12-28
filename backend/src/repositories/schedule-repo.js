const { pool } = require("../config/db-config");
const {
  Schedule,
  ScheduleConfig,
  ClassSchedule,
} = require("../models/academic-model");
const {
  convertTimeToMinutes,
  convertMinutesToTime,
} = require("../utils/time-util");

/**
 * Một khung giờ ca học được sinh ra trong ngày.
 * @typedef {Object} GeneratedScheduleSlot
 * @property {string} startTime - Giờ bắt đầu ca (định dạng thời gian trả về từ `convertMinutesToTime`).
 * @property {string} endTime - Giờ kết thúc ca (định dạng thời gian trả về từ `convertMinutesToTime`).
 */

/**
 * Truy cập dữ liệu cấu hình khung giờ (`schedule_config`) và danh sách ca học (`schedules`).
 */
class ScheduleRepository {
  /**
   * Khởi tạo danh sách các thứ trong tuần áp dụng cho lịch học (`2` = Thứ 2 đến `8` = Chủ nhật).
   */
  constructor() {
    // 2: Thứ 2, 3: Thứ 3, ..., 7: Thứ 7, 8: Chủ nhật.
    this.weekdays = [2, 3, 4, 5, 6, 7, 8];
  }

  /**
   * Sinh các khung giờ ca học liên tiếp trong một buổi (`[startMinutes, endMinutes]`),
   * có chèn khoảng nghỉ giải lao sau mỗi `numScheduleToBreak` ca nếu cấu hình lớn hơn 0.
   *
   * @param {number} startMinutes - Thời điểm bắt đầu buổi tính theo phút từ 00:00.
   * @param {number} endMinutes - Thời điểm kết thúc buổi tính theo phút từ 00:00.
   * @param {number} duration - Thời lượng mỗi ca học (phút).
   * @param {number} numScheduleToBreak - Số ca học liên tiếp trước khi nghỉ giải lao (`0` nếu không nghỉ giữa buổi).
   * @param {number} breakDuration - Thời gian nghỉ giải lao (phút).
   * @returns {[Array<GeneratedScheduleSlot>, number]} Cặp gồm danh sách ca sinh được và số lượng ca.
   * @private
   */
  _generateSchedulesForPeriod(
    startMinutes,
    endMinutes,
    duration,
    numScheduleToBreak,
    breakDuration,
  ) {
    const schedules = [];
    let currentStart = startMinutes;

    while (currentStart + duration <= endMinutes) {
      const currentEnd = currentStart + duration;
      schedules.push({
        startTime: convertMinutesToTime(currentStart),
        endTime: convertMinutesToTime(currentEnd),
      });

      currentStart = currentEnd;

      // Chèn giờ nghỉ chỉ sau khi đủ số ca liên tiếp và có cấu hình nghỉ dương.
      if (
        numScheduleToBreak > 0 &&
        breakDuration > 0 &&
        schedules.length % numScheduleToBreak === 0
      ) {
        currentStart += breakDuration;
      }
    }

    return [schedules, schedules.length];
  }

  /**
   * Xóa toàn bộ ca học cũ, sinh lại danh sách ca cho các thứ trong tuần và lưu bản ghi `schedule_config` mới.
   *
   * @param {import("./schedule-service").ScheduleConfigInput} data - Dữ liệu cấu hình khung giờ.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool] - Client/pool để chạy query (hỗ trợ transaction).
   * @returns {Promise<void>}
   */
  async create(data, db = pool) {
    const {
      startTimeMorning,
      startTimeAfternoon,
      endTimeMorning,
      endTimeAfternoon,
      duration,
      numScheduleToBreak = 0,
      breakDuration = 0,
    } = data;
    const runner = db ?? pool;

    const startMorningMin = convertTimeToMinutes(startTimeMorning);
    const endMorningMin = convertTimeToMinutes(endTimeMorning);
    const startAfternoonMin = convertTimeToMinutes(startTimeAfternoon);
    const endAfternoonMin = convertTimeToMinutes(endTimeAfternoon);

    await runner.query("TRUNCATE TABLE schedule_config RESTART IDENTITY;");
    // Xóa toàn bộ ca cũ trước khi sinh lại theo cấu hình mới để tránh trùng lặp/lệch khung giờ.
    await runner.query("TRUNCATE TABLE schedules RESTART IDENTITY CASCADE;");

    const insertScheduleQuery = `
      INSERT INTO schedules (weekday, start_time, end_time)
      VALUES ($1, $2, $3);
    `;

    const [morningSchedules, morningScheduleCount] =
      this._generateSchedulesForPeriod(
        startMorningMin,
        endMorningMin,
        duration,
        numScheduleToBreak,
        breakDuration,
      );
    const [afternoonSchedules, afternoonScheduleCount] =
      this._generateSchedulesForPeriod(
        startAfternoonMin,
        endAfternoonMin,
        duration,
        numScheduleToBreak,
        breakDuration,
      );

    for (const weekday of this.weekdays) {
      for (const schedule of [...morningSchedules, ...afternoonSchedules]) {
        await runner.query(insertScheduleQuery, [
          weekday,
          schedule.startTime,
          schedule.endTime,
        ]);
      }
    }

    const insertConfigQuery = `
      INSERT INTO schedule_config (
        start_time_morning,
        end_time_morning,
        start_time_afternoon,
        end_time_afternoon,
        duration,
        num_schedule_to_break,
        break_duration,
        num_schedule_morning,
        num_schedule_afternoon
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9);
    `;

    await runner.query(insertConfigQuery, [
      startTimeMorning,
      endTimeMorning,
      startTimeAfternoon,
      endTimeAfternoon,
      duration,
      numScheduleToBreak,
      breakDuration,
      morningScheduleCount,
      afternoonScheduleCount,
    ]);
  }

  /**
   * Lấy bản ghi cấu hình lịch mới nhất từ `schedule_config`.
   *
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<{ result: ScheduleConfig|null }>}
   */
  async getConfig(db = pool) {
    const runner = db ?? pool;
    const query = `
      SELECT *
      FROM schedule_config
      ORDER BY id DESC
      LIMIT 1;
    `;
    const result = await runner.query(query);
    if (result.rows.length === 0) {
      return { result: null };
    }
    return { result: new ScheduleConfig(result.rows[0]) };
  }

  /**
   * Lấy toàn bộ danh sách ca học đã sinh, sắp xếp theo thứ trong tuần và giờ bắt đầu.
   *
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<{ result: Array<Schedule>|null }>}
   */
  async findAll(db = pool) {
    const runner = db ?? pool;
    const query = `
      SELECT id, weekday, start_time, end_time
      FROM schedules
      ORDER BY weekday ASC, start_time ASC;
    `;
    const result = await runner.query(query);
    if (result.rows.length === 0) {
      return { result: null };
    }
    return { result: result.rows.map((row) => new Schedule(row)) };
  }

  async findClassSchedule({ classId, scheduleId }, db = pool) {
    const runner = db ?? pool;
    const query = `
      SELECT *
      FROM class_schedules
      WHERE class_id = $1 AND schedule_id = $2;
    `;
    const result = await runner.query(query, [classId, scheduleId]);
    if (result.rows.length === 0) {
      return { result: null };
    }
    return { result: new ClassSchedule(result.rows[0]) };
  }
}

module.exports = new ScheduleRepository();
