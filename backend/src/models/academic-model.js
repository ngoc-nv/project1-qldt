const { Class } = require("./class-model");

class Classroom {
  constructor({ id, capacity = 0, classes = [] }) {
    this.id = id;
    this.capacity = capacity;
    this.classes = classes;
  }
}

class Major {
  constructor({ id, name = "", students = [], lecturers = [], courses = [] }) {
    this.id = id;
    this.name = name;
    this.students = students;
    this.lecturers = lecturers;
    this.courses = courses;
  }
}

class ScheduleConfig {
  constructor({
    id,
    start_time_morning = "00:00",
    end_time_morning = "00:00",
    start_time_afternoon = "00:00",
    end_time_afternoon = "00:00",
    duration = 0,
    num_schedule_to_break = 0,
    break_duration = 0,
    num_schedule_morning = 0,
    num_schedule_afternoon = 0,
  }) {
    this.id = id;
    this.startTimeMorning = start_time_morning;
    this.endTimeMorning = end_time_morning;
    this.startTimeAfternoon = start_time_afternoon;
    this.endTimeAfternoon = end_time_afternoon;
    this.duration = duration;
    this.numScheduleToBreak = num_schedule_to_break;
    this.breakDuration = break_duration;
    this.numScheduleMorning = num_schedule_morning;
    this.numScheduleAfternoon = num_schedule_afternoon;
  }
}

class Schedule {
  constructor({ id, weekday = 0, start_time = "00:00", end_time = "00:00" }) {
    this.id = id;
    this.weekday = weekday;
    this.startTime = start_time;
    this.endTime = end_time;
  }
}

class ClassSchedule {
  constructor({
    id,
    class_id = null,
    schedule_id = null,
    start_time,
    weekday,
    periods_count = 0,
  }) {
    this.id = id;
    this.class = new Class({ id: class_id });
    this.schedule = new Schedule({ id: schedule_id, start_time, weekday });
    this.periodsCount = periods_count;
  }
}

class Course {
  constructor({
    id,
    name = "",
    credit = 0,
    majors = [],
    classes = [],
    learning_materials = [],
  }) {
    this.id = id;
    this.name = name;
    this.credit = credit;
    this.majors = majors;
    this.classes = classes;
    this.learningMaterials = learning_materials;
  }
}

module.exports = {
  Classroom,
  Major,
  ScheduleConfig,
  Schedule,
  ClassSchedule,
  Course,
};
