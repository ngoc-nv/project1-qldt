CREATE TABLE classrooms (
    id TEXT PRIMARY KEY,
    capacity INT NOT NULL CHECK (capacity > 0)
);

CREATE TABLE schedules (
    id SERIAL PRIMARY KEY,
    weekday INT NOT NULL CHECK (weekday BETWEEN 2 AND 8),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    CONSTRAINT chk_schedule_time CHECK (end_time > start_time)
);

CREATE TABLE schedule_config (
    id SERIAL PRIMARY KEY,
    start_time_morning TIME NOT NULL,
    end_time_morning TIME NOT NULL,
    start_time_afternoon TIME NOT NULL,
    end_time_afternoon TIME NOT NULL,
    duration INT NOT NULL CHECK (duration > 0),
    num_schedule_to_break INT NOT NULL CHECK (num_schedule_to_break >= 0),
    break_duration INT NOT NULL CHECK (break_duration >= 0),
    num_schedule_morning INT CHECK (num_schedule_morning >= 0),
    num_schedule_afternoon INT CHECK (num_schedule_afternoon >= 0),
    CONSTRAINT chk_schedule_config_morning CHECK (end_time_morning > start_time_morning),
    CONSTRAINT chk_schedule_config_afternoon CHECK (end_time_afternoon > start_time_afternoon)
);

CREATE TABLE majors (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE NOT NULL
);

CREATE TABLE courses (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    credit INT NOT NULL CHECK (credit > 0)
);