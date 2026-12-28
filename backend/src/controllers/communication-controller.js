const CommunicationService = require("../services/communication-service");

class CommunicationController {
  constructor(communicationService = new CommunicationService()) {
    this.communicationService = communicationService;

    this.createNotification = this.createNotification.bind(this);
    this.getReceivedNotifications = this.getReceivedNotifications.bind(this);
    this.getSentNotifications = this.getSentNotifications.bind(this);
    this.removeNotifications = this.removeNotifications.bind(this);
    this.updateNotification = this.updateNotification.bind(this);
    this.updateNotificationStatus = this.updateNotificationStatus.bind(this);
    this.createAbsenceRequest = this.createAbsenceRequest.bind(this);
    this.getAbsenceRequests = this.getAbsenceRequests.bind(this);
    this.respondAbsenceRequest = this.respondAbsenceRequest.bind(this);
  }

  async createNotification(req, res, next) {
    try {
      await this.communicationService.createNotification({
        title: req.body.title,
        content: req.body.content ?? null,
        filePath: req.body.filePath ?? null,
        classId: req.body.classId ?? null,
        receiverIds: req.body.receiverIds ?? [],
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(201).json({
        success: true,
        message: "Gửi thông báo thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async getReceivedNotifications(req, res, next) {
    try {
      const notifications =
        await this.communicationService.getReceivedNotifications({
          actorId: req.user.id,
          role: req.user.role,
        });

      return res.status(200).json({
        success: true,
        message: "Lấy danh sách thông báo đã nhận thành công",
        data: notifications,
      });
    } catch (error) {
      next(error);
    }
  }

  async getSentNotifications(req, res, next) {
    try {
      const notifications =
        await this.communicationService.getSentNotifications({
          actorId: req.user.id,
          role: req.user.role,
        });

      return res.status(200).json({
        success: true,
        message: "Lấy danh sách thông báo đã gửi thành công",
        data: notifications,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateNotification(req, res, next) {
    const { title, content, filePath } = req.body;
    try {
      await this.communicationService.updateNotification(req.params.id, {
        title,
        content,
        filePath,
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Cập nhật thông báo thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateNotificationStatus(req, res, next) {
    try {
      await this.communicationService.updateNotificationStatus({
        notificationId: req.params.id,
        receiverId: req.body.receiverId,
        status: req.body.status,
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Cập nhật trạng thái thông báo thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async removeNotifications(req, res, next) {
    try {
      await this.communicationService.deleteNotifications(req.body.ids, {
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Xóa thông báo thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async createAbsenceRequest(req, res, next) {
    try {
      await this.communicationService.createAbsenceRequest({
        classId: req.body.classId,
        reason: req.body.reason,
        studentId: req.body.studentId,
        role: req.user.role,
        actorId: req.user.id,
      });

      return res.status(201).json({
        success: true,
        message: "Gửi đơn xin nghỉ thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAbsenceRequests(req, res, next) {
    try {
      const requests = await this.communicationService.getAbsenceRequests({
        classId: req.query.classId,
        actorId: req.user?.id,
        role: req.user?.role,
      });

      return res.status(200).json({
        success: true,
        message: "Lấy đơn xin nghỉ thành công",
        data: requests,
      });
    } catch (error) {
      next(error);
    }
  }

  async respondAbsenceRequest(req, res, next) {
    try {
      await this.communicationService.respondAbsenceRequest({
        requestId: req.params.id,
        status: req.body.status,
        lecturerId: req.body.lecturerId,
        actorId: req.user?.id,
        role: req.user?.role,
      });

      return res.status(200).json({
        success: true,
        message: "Phản hồi đơn xin nghỉ thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new CommunicationController();
