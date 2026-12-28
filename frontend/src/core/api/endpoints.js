export const ENDPOINTS = {
  HEALTH: "/health",

  AUTH: {
    REGISTER: "/auth/register",
    LOGIN: "/auth/login",
    LOGOUT: "/auth/logout",
    LOGOUT_ALL: "/auth/logout-all",
    REFRESH_TOKEN: "/auth/refresh-token",
    FORGOT_PASSWORD: "/auth/forgot-password",
    CHECK_RESTORE_TOKEN: "/auth/check-restore-token",
    RESTORE_PASSWORD: "/auth/restore-password",
    CHANGE_PASSWORD: "/auth/change-password",
    DELETE_BULK: "/auth",
    LOCK_ACCOUNT: "/auth/lock-account/:id",
    LOCK_TEMPORARY: "/auth/lock-temporary/:id",
    UNLOCK: "/auth/unlock/:id",
  },

  MAJORS: {
    CREATE: "/majors",
    GET_ALL: "/majors",
    GET_BY_OPTIONS: "/majors/search",
    UPDATE: "/majors/:id",
    DELETE_BULK: "/majors",
  },

  CLASSROOMS: {
    CREATE: "/classrooms",
    GET_ALL: "/classrooms",
    GET_BY_OPTIONS: "/classrooms/search",
    UPDATE: "/classrooms/:id",
    DELETE_BULK: "/classrooms",
  },

  COURSES: {
    CREATE: "/courses",
    GET_ALL: "/courses",
    GET_BY_OPTIONS: "/courses/search",
    UPDATE: "/courses/:id",
    DELETE_BULK: "/courses",

    GET_MATERIALS: "/courses/:courseId/materials",
    ADD_MATERIAL: "/courses/:courseId/materials",
    UPDATE_MATERIAL: "/courses/:courseId/materials",
    DELETE_MATERIALS: "/courses/:courseId/materials",
  },

  SCHEDULES: {
    SET_CONFIG: "/schedules/config",
    GET_CONFIG: "/schedules/config",
    GET_SCHEDULES: "/schedules",
  },

  USERS: {
    ME: "/users/me",
    ME_CLASSMATES: "/users/me/:classId/classmates",
    ME_LECTURERS: "/users/me/:classId/lecturers",
    CLASS_STUDENTS: "/users/me/:classId/students",
    ME_STUDENTS: "/users/me/students",
    GET_STUDENTS: "/users/students",
    SEARCH_STUDENTS: "/users/students/search",
    GET_LECTURERS: "/users/lecturers",
    SEARCH_LECTURERS: "/users/lecturers/search",
    UPDATE: "/users/:id",
  },

  CLASSES: {
    CREATE: "/classes",
    GET_ALL: "/classes",
    GET_BY_ID: "/classes/:id",
    UPDATE: "/classes/:id",
    DELETE_BULK: "/classes",
    ADD_STUDENT: "/classes/:id/student",
    REMOVE_STUDENT: "/classes/:id/student/:studentId",
    ASSIGN_ASSISTANT: "/classes/:id/assistant",
    REMOVE_STAFF_BULK: "/classes/staff",
  },

  ATTENDANCES: {
    GET_SESSIONS_BY_CLASS: "/attendances/classes/:classId/sessions",
    CREATE_SESSION: "/attendances/classes/:classId/sessions",
    DELETE_SESSIONS_BULK: "/attendances/sessions",
    GET_SESSION_DETAILS:
      "/attendances/classes/:classId/sessions/:sessionId/details",
    RECORD_ATTENDANCE:
      "/attendances/classes/:classId/sessions/:sessionId/details",
    MY_HISTORY: "/attendances/classes/:classId/students/me",
    STUDENT_HISTORY: "/attendances/classes/:classId/students/:studentId",
  },

  ASSIGNMENTS: {
    GET_BY_CLASS: "/assignments/classes/:classId",
    GET_BY_ID: "/assignments/:id",
    CREATE: "/assignments",
    UPDATE: "/assignments/:id",
    DELETE_BULK: "/assignments",
    SUBMIT: "/assignments/:id/submissions",
    GET_SUBMISSIONS: "/assignments/:id/submissions",
    GRADE_SUBMISSION: "/assignments/:id/submissions/:studentId/grade",
  },

  COMMUNICATIONS: {
    CREATE_NOTIFICATION: "/communications/notifications",
    GET_SENT_NOTIFICATIONS: "/communications/notifications/sent",
    GET_RECEIVED_NOTIFICATIONS: "/communications/notifications/received",
    UPDATE_NOTIFICATION: "/communications/notifications/:id",
    UPDATE_NOTIFICATION_STATUS: "/communications/notifications/:id/status",
    DELETE_NOTIFICATIONS_BULK: "/communications/notifications",
    CREATE_ABSENCE_REQUEST: "/communications/absence-requests",
    GET_ABSENCE_REQUESTS: "/communications/absence-requests",
    RESPOND_ABSENCE: "/communications/absence-requests/:id/respond",
  },
};
