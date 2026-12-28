const AssignmentService = require("../services/assignment-service");

class AssignmentController {
  constructor(assignmentService = new AssignmentService()) {
    this.assignmentService = assignmentService;

    this.create = this.create.bind(this);
    this.getByClass = this.getByClass.bind(this);
    this.getById = this.getById.bind(this);
    this.update = this.update.bind(this);
    this.remove = this.remove.bind(this);
    this.submit = this.submit.bind(this);
    this.grade = this.grade.bind(this);
    this.getSubmissions = this.getSubmissions.bind(this);
  }

  async create(req, res, next) {
    try {
      const created = await this.assignmentService.createAssignment({
        classId: req.body.classId,
        title: req.body.title,
        filePath: req.body.filePath,
        startTime: req.body.startTime,
        dueTime: req.body.dueTime,
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(201).json({
        success: true,
        message: "Tạo bài tập thành công",
        data: created,
      });
    } catch (error) {
      next(error);
    }
  }

  async getByClass(req, res, next) {
    try {
      const assignments = await this.assignmentService.getAssignmentsByClass({
        classId: req.params.classId,
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Danh sách bài tập thỏa mãn",
        data: assignments,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const assignment = await this.assignmentService.getAssignmentById(
        req.params.id,
        {
          actorId: req.user.id,
          role: req.user.role,
        },
      );

      return res.status(200).json({
        success: true,
        message: "Danh sách bài tập thỏa mãn",
        data: assignment,
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      await this.assignmentService.updateAssignment(req.params.id, req.body, {
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Cập nhật bài tập thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async remove(req, res, next) {
    try {
      await this.assignmentService.deleteAssignments(req.body.ids, {
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Xóa bài tập thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async submit(req, res, next) {
    try {
      const submission = await this.assignmentService.submitAssignment({
        assignmentId: req.params.id,
        studentId: req.body.studentId,
        actorId: req.user.id,
        filePath: req.body.filePath,
        role: req.user.role,
      });

      return res.status(201).json({
        success: true,
        message: "Nộp bài tập thành công",
        data: submission,
      });
    } catch (error) {
      next(error);
    }
  }

  async grade(req, res, next) {
    try {
      const graded = await this.assignmentService.gradeSubmission({
        assignmentId: req.params.id,
        studentId: req.params.studentId,
        grade: req.body.grade,
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Chấm điểm bài tập thành công",
        data: graded,
      });
    } catch (error) {
      next(error);
    }
  }

  async getSubmissions(req, res, next) {
    try {
      const submissions = await this.assignmentService.getSubmissions({
        assignmentId: req.params.id,
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Danh sách các lượt nộp bài tập",
        data: submissions,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AssignmentController();
