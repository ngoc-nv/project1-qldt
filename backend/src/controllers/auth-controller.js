const AuthService = require("../services/auth-service");

class AuthController {
  constructor(authService = new AuthService()) {
    this.authService = authService;

    this.register = this.register.bind(this);
    this.delete = this.delete.bind(this);
    this.login = this.login.bind(this);
    this.logout = this.logout.bind(this);
    this.logoutAll = this.logoutAll.bind(this);
    this.refreshAccessToken = this.refreshAccessToken.bind(this);
    this.forgotPassword = this.forgotPassword.bind(this);
    this.checkRestoreToken = this.checkRestoreToken.bind(this);
    this.restorePassword = this.restorePassword.bind(this);
    this.changePassword = this.changePassword.bind(this);
    this.lockAccount = this.lockAccount.bind(this);
    this.lockTemporary = this.lockTemporary.bind(this);
    this.unlockAccount = this.unlockAccount.bind(this);
  }

  // Đăng kí tài khoản mới
  async register(req, res, next) {
    try {
      await this.authService.register(req.body);

      return res.status(201).json({
        success: true,
        message: "Tạo tài khoản thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  // Xóa tài khoản
  async delete(req, res, next) {
    try {
      const ids = req.body.ids;
      await this.authService.delete(ids);

      return res.status(200).json({
        success: true,
        message: "Xóa tài khoản thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  // Đăng nhập
  async login(req, res, next) {
    try {
      const { identifier, password, deviceInfo = null } = req.body;
      // TODO: Cấu hình proxy lấy ip của req
      const ipAddress = null;

      const result = await this.authService.login({
        identifier,
        password,
        deviceInfo,
        ipAddress,
      });

      return res.status(200).json({
        success: true,
        message: "Đăng nhập thành công",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  // Đăng xuất khỏi một thiết bị
  async logout(req, res, next) {
    try {
      const refreshToken = req.body.refreshToken;
      await this.authService.logout(refreshToken);

      return res.status(200).json({
        success: true,
        message: "Đăng xuất thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  // Đăng xuất khỏi mọi thiết bị
  async logoutAll(req, res, next) {
    try {
      const accountId = req.body.accountId;
      await this.authService.logoutAll(accountId, {
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Đăng xuất khỏi mọi thiết bị thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  // Cấp Access Token mới cho phiên
  async refreshAccessToken(req, res, next) {
    try {
      const token = req.body.refreshToken;
      const result = await this.authService.refreshAccessToken(token);

      return res.status(200).json({
        success: true,
        message: "Làm mới access token thành công",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  // Xử lí yêu cầu quên mật khẩu
  async forgotPassword(req, res, next) {
    try {
      const { identifier } = req.body;
      await this.authService.forgotPassword(identifier);

      return res.status(200).json({
        success: true,
        message:
          "Nếu tài khoản tồn tại trong hệ thống, chuỗi số để đặt lại mật khẩu đã được gửi tới email của bạn.",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  // Kiểm tra restore token
  async checkRestoreToken(req, res, next) {
    try {
      const { identifier, token } = req.body;
      await this.authService.checkRestoreToken({ identifier, token });

      return res.status(200).json({
        success: true,
        message: "Restore token chính xác",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  // Đổi mật khẩu ngoài phiên đăng nhập
  async restorePassword(req, res, next) {
    try {
      const { identifier, token, newPassword } = req.body;
      await this.authService.restorePassword({
        identifier,
        token,
        newPassword,
      });

      return res.status(200).json({
        success: true,
        message: "Đặt lại mật khẩu thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  // Đổi mật khẩu trong phiên đăng nhập
  async changePassword(req, res, next) {
    try {
      const { identifier, oldPassword, newPassword } = req.body;
      await this.authService.changePassword({
        identifier,
        oldPassword,
        newPassword,
      });

      return res.status(200).json({
        success: true,
        message: "Đổi mật khẩu thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  // Khóa tài khoản
  async lockAccount(req, res, next) {
    try {
      await this.authService.lockAccount(req.params.id);

      return res.status(200).json({
        success: true,
        message: "Khóa tài khoản thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  //
  async lockTemporary(req, res, next) {
    try {
      await this.authService.lockTemporary(req.params.id, req.body.lockMinutes);

      return res.status(200).json({
        success: true,
        message: "Khóa tài khoản thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  //
  async unlockAccount(req, res, next) {
    try {
      await this.authService.unlockAccount(req.params.id);

      return res.status(200).json({
        success: true,
        message: "Mở khóa tài khoản thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AuthController();
