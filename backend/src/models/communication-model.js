class Notification {
  constructor({
    id,
    actor = null,
    title,
    file_path = null,
    content = null,
    created_at,
  }) {
    this.id = id;
    this.actor = actor;
    this.title = title;
    this.filePath = file_path;
    this.content = content;
    this.createdAt = created_at;
  }
}

class NotificationReceiver {
  constructor({ notification_id, receiver_id, status = "UNREAD" }) {
    this.notificationId = notification_id;
    this.receiverId = receiver_id;
    this.status = status;
  }
}

class AbsenceRequest {
  constructor({
    id,
    student,
    class: classObj,
    approver = null,
    reason,
    status = "PENDING",
    created_at,
    responded_at = "00:00 1/1/1000",
  }) {
    this.id = id;
    this.student = student;
    this.class = classObj;
    this.approver = approver;
    this.reason = reason;
    this.status = status;
    this.createdAt = created_at;
    this.respondedAt = responded_at;
  }
}

module.exports = {
  Notification,
  NotificationReceiver,
  AbsenceRequest,
};
