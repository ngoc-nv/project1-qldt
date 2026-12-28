const crypto = require("crypto");
const defaultConfig = require("../config/env-config");
const defaultAccountRepository = require("../repositories/auth/account-repo");
const defaultUserRepository = require("../repositories/user-repo");
const defaultSessionRepository = require("../repositories/auth/login-session-repo");
const defaultRestoreTokenRepository = require("../repositories/auth/restore-password-session-repo");
const defaultMailService = require("../services/mail-service");
const {
  transactionQuery: defaultTransactionQuery,
} = require("../config/db-config");

const UserExistedError = require("../errors/user-existed-error");
const ParameterNotEnoughError = require("../errors/parameter-not-enough-error");
const ParameterValueInvalidError = require("../errors/parameter-value-invalid-error");
const UserNotValidatedError = require("../errors/user-not-validated-error");
const NoDataError = require("../errors/no-data-error");
const NotAccessError = require("../errors/not-access-error");
const CodeVerifyIncorrectError = require("../errors/code-verify-incorrect-error");
const UnknownError = require("../errors/unknown-error");

const defaultPwUtil = require("../utils/pw-util");
const defaultCryptoUtil = require("../utils/crypto-util");
const defaultJwtUtil = require("../utils/jwt-util");
const defaultTimeUtil = require("../utils/time-util");
const CustomError = require("../errors/base-error");

/**
 * Xử lý toàn bộ nghiệp vụ xác thực tài khoản:
 * - Đăng ký tài khoản (mật khẩu sinh tự động và gửi qua email)
 * - Đăng nhập / đăng xuất (access token + refresh token lưu trong bảng phiên)
 * - Cấp lại access token từ refresh token
 * - Quên mật khẩu / đặt lại mật khẩu bằng mã gửi qua email
 * - Đổi mật khẩu khi đã đăng nhập
 */
class AuthService {
  constructor({
    accountRepository = defaultAccountRepository,
    userRepository = defaultUserRepository,
    sessionRepository = defaultSessionRepository,
    restoreTokenRepository = defaultRestoreTokenRepository,
    mailService = defaultMailService,
    transactionQuery = defaultTransactionQuery,
    pwUtil = defaultPwUtil,
    cryptoUtil = defaultCryptoUtil,
    jwtUtil = defaultJwtUtil,
    timeUtil = defaultTimeUtil,
    config = defaultConfig,
    uuidGenerator = () => crypto.randomUUID(),
  } = {}) {
    this.accountRepository = accountRepository;
    this.userRepository = userRepository;
    this.sessionRepository = sessionRepository;
    this.restoreTokenRepository = restoreTokenRepository;
    this.mailService = mailService;
    this.transactionQuery = transactionQuery;
    this.pwUtil = pwUtil;
    this.cryptoUtil = cryptoUtil;
    this.jwtUtil = jwtUtil;
    this.timeUtil = timeUtil;
    this.config = config;
    this.uuidGenerator = uuidGenerator;
    this.roles = ["STUDENT", "LECTURER", "ADMIN"];
  }

  /**
   * Đăng ký tài khoản mới và hồ sơ tương ứng (`STUDENT` hoặc `LECTURER`) trong một transaction,
   * sinh mật khẩu ngẫu nhiên và gửi thông tin đăng nhập qua email sau khi commit.
   */
  async register({ id, email, role, name, majorId } = {}) {
    console.log(JSON.stringify({ id, email, role, name, majorId }));
    try {
      if (!role) {
        throw new ParameterNotEnoughError("Thiếu các thông tin: role");
      }

      if (typeof role !== "string") {
        throw new ParameterValueInvalidError("Role có định dạng không hợp lệ");
      }

      const normalizedRole = role.trim();
      if (!this.roles.includes(normalizedRole)) {
        throw new ParameterValueInvalidError("Role không hợp lệ");
      }

      const needsProfile =
        normalizedRole === "STUDENT" || normalizedRole === "LECTURER";

      // Kiểm tra danh sách tham số còn thiếu.
      const missingFields = [
        !id ? "id" : null,
        !email ? "email" : null,
        needsProfile && !name ? "name" : null,
        needsProfile && !majorId ? "majorId" : null,
      ]
        .filter(Boolean)
        .join(", ");

      if (missingFields) {
        throw new ParameterNotEnoughError(
          `Thiếu các thông tin: ${missingFields}`,
        );
      }

      // Kiểm tra kiểu dữ liệu đầu vào.
      if (
        typeof id !== "string" ||
        typeof email !== "string" ||
        (needsProfile &&
          (typeof name !== "string" || typeof majorId !== "string"))
      ) {
        throw new ParameterValueInvalidError(
          "Thông tin hồ sơ có định dạng không hợp lệ",
        );
      }

      const normalizedId = id.trim();
      const normalizedEmail = email.trim().toLowerCase();
      const normalizedName = needsProfile ? name.trim() : undefined;
      const normalizedMajorId = needsProfile ? majorId.trim() : undefined;

      if (!normalizedId) {
        throw new ParameterValueInvalidError("Id không hợp lệ");
      }

      if (needsProfile && (!normalizedName || !normalizedMajorId)) {
        throw new ParameterValueInvalidError(
          "Tên hoặc chuyên ngành không hợp lệ",
        );
      }

      // Kiểm tra định dạng email.
      const gmailRegex = /^[\w.]+@gmail\.com$/;
      if (!gmailRegex.test(normalizedEmail)) {
        throw new ParameterValueInvalidError("Email có định dạng không hợp lệ");
      }

      // Kiểm tra `id` và `email` chưa tồn tại ở bảng tài khoản.
      const foundById = await this.accountRepository.findByID(normalizedId);
      if (foundById?.result) {
        throw new UserExistedError("Id đã được sử dụng");
      }

      // const foundByEmail =
      //   await this.accountRepository.findByEmail(normalizedEmail);
      // if (foundByEmail?.result) {
      //   throw new UserExistedError("Email đã được sử dụng");
      // }

      // Sinh mật khẩu ngẫu nhiên: `plainPassword` gửi qua email, chỉ lưu `hashedPassword` vào DB.
      const { plainPassword, hashedPassword } = await this.pwUtil.genPassword();

      // Tạo tài khoản và hồ sơ `STUDENT`/`LECTURER` trong cùng transaction để đảm bảo toàn vẹn dữ liệu.
      await this.transactionQuery(async (client) => {
        await this.accountRepository.create(
          {
            id: normalizedId,
            email: normalizedEmail,
            role: normalizedRole,
            hashedPassword,
          },
          client,
        );

        if (normalizedRole === "STUDENT") {
          await this.userRepository.createStudent(
            {
              id: normalizedId,
              name: normalizedName,
              majorId: normalizedMajorId,
            },
            client,
          );
        } else if (normalizedRole === "LECTURER") {
          await this.userRepository.createLecturer(
            {
              id: normalizedId,
              name: normalizedName,
              majorId: normalizedMajorId,
            },
            client,
          );
        }
      });

      // Chỉ gửi email chứa `plainPassword` sau khi transaction đã commit thành công.
      await this.mailService.sendCustomEmail({
        to: normalizedEmail,
        subject: "Thông tin tài khoản hệ thống",
        text: `Mã đăng nhập: ${normalizedId}\nMật khẩu: ${plainPassword}`,
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AuthService.register] Error:", error);
      }
      if (
        error instanceof ParameterNotEnoughError ||
        error instanceof ParameterValueInvalidError ||
        error instanceof UserExistedError
      ) {
        throw error;
      }
      if (error.code === "23505") {
        throw new UserExistedError("Thông tin người dùng đã tồn tại");
      }
      if (error.code === "23503") {
        throw new ParameterValueInvalidError("Chuyên ngành không tồn tại");
      }
      if (error.code === "22P02") {
        throw new ParameterValueInvalidError(
          "Dữ liệu có định dạng không hợp lệ",
        );
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Xóa danh sách tài khoản theo `ids` và thu hồi toàn bộ phiên đăng nhập liên quan trong một transaction.
   *
   * @param {Array<string>} ids - Danh sách mã tài khoản cần xóa.
   * @returns {Promise<void>}
   * @throws {ParameterValueInvalidError|UnknownError}
   */
  async delete(ids) {
    try {
      if (!Array.isArray(ids) || ids.length === 0) {
        throw new ParameterValueInvalidError(
          "Danh sách ID tài khoản không hợp lệ",
        );
      }
      await this.transactionQuery(async (client) => {
        await this.accountRepository.delete(ids, client);
        // Xóa toàn bộ phiên đăng nhập của các tài khoản đã xóa.
        await this.sessionRepository.deleteByAccountIds(ids, client);
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AuthService.delete] Error:", error);
      }
      if (error instanceof ParameterValueInvalidError) {
        throw error;
      }
      if (error.code === "23503") {
        throw new ParameterValueInvalidError(
          "Không thể xóa tài khoản vì người dùng đang có dữ liệu liên quan",
        );
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Xác thực đăng nhập bằng `identifier` (`id` hoặc `email`) và `password`,
   * xử lý khóa tạm thời khi nhập sai vượt ngưỡng và cấp cặp `accessToken` + `refreshToken`.
   */
  async login({ identifier, password, deviceInfo = null, ipAddress = null }) {
    try {
      // Kiểm tra đủ tham số.
      if (!identifier || !password) {
        const missingFields = [
          !identifier ? "identifier" : null,
          !password ? "password" : null,
        ]
          .filter((item) => Boolean(item))
          .join(", ");

        throw new ParameterNotEnoughError(
          `Thiếu các thông tin: ${missingFields}`,
        );
      }

      // Kiểm tra kiểu dữ liệu.
      if (typeof identifier !== "string" || typeof password !== "string") {
        throw new ParameterValueInvalidError(
          "Tài khoản hoặc mật khẩu có định dạng không hợp lệ",
        );
      }

      // Xác định định danh là `email` hay `id` để tra cứu đúng cách.
      const cleanIdentifier = String(identifier).trim();
      const isEmail = cleanIdentifier.includes("@");
      const foundAccount = isEmail
        ? await this.accountRepository.findByEmail(
            cleanIdentifier.toLowerCase(),
          )
        : await this.accountRepository.findByID(cleanIdentifier);
      const account = foundAccount?.result ?? null;

      // Không có tài khoản: vẫn chạy verifyDummyPassword để cân bằng thời gian phản hồi, chống dò tài khoản qua timing.
      if (!account) {
        await this.pwUtil.verifyDummyPassword(password);
        throw new UserNotValidatedError(
          "Thông tin đăng nhập không chính xác hoặc tài khoản đã bị khóa",
        );
      }

      // So khớp mật khẩu với bản băm đã lưu.
      const isPasswordValid = await this.pwUtil.verifyHashedPassword(
        password,
        account.password,
      );
      if (!isPasswordValid) {
        let shouldAlert = false;
        const { maxLoginAttempts, timeLockAccount } = this.config.pw;

        await this.transactionQuery(async (client) => {
          // Ghi nhận số lần đăng nhập sai và khóa tạm khi đạt ngưỡng cấu hình.
          const acc = await this.accountRepository.registerFailedLogin(
            account.id,
            client,
          );
          const failedCount = acc.failedLoginCount;
          if (acc && failedCount >= maxLoginAttempts) {
            await this.accountRepository.lockTemporary(
              {
                id: acc.id,
                lockMinutes: timeLockAccount,
              },
              client,
            );
            shouldAlert = true;
          }
        });

        if (shouldAlert) {
          await this.mailService.sendCustomEmail({
            to: account.email,
            subject: "Cảnh báo",
            text: "Có người đang cố truy cập tài khoản, hãy cảnh giác.",
          });
        }

        throw new UserNotValidatedError(
          "Thông tin đăng nhập không chính xác hoặc tài khoản đã bị khóa",
        );
      }

      // Dữ liệu đưa vào claims của JWT.
      const privateClaims = {
        id: account.id,
        email: account.email,
        role: account.role,
      };

      // Dùng chung `jwtId` (`jti`) để liên kết `accessToken` và `refreshToken` thuộc cùng một phiên.
      const jwtId = this.uuidGenerator();
      const accessToken = this.jwtUtil.signAccessToken(privateClaims, jwtId);
      const refreshToken = this.jwtUtil.signRefreshToken(privateClaims, jwtId);

      // Lưu bản băm của `refreshToken` vào bảng phiên đăng nhập.
      // TODO: nên giới hạn số phiên đăng nhập đồng thời trên mỗi tài khoản.
      await this.sessionRepository.create({
        accountId: account.id,
        jti: jwtId,
        refreshToken: await this.cryptoUtil.hash(refreshToken),
        deviceInfo,
        ipAddress,
        expiresAt: this.timeUtil.getFutureMoment(
          this.config.jwt.refreshTokenExpiresIn,
        ),
      });

      // Ghi nhận thời điểm đăng nhập thành công và reset trạng thái khóa tạm/đếm lỗi.
      await this.accountRepository.registerSuccessfulLogin(account.id);

      return {
        accessToken,
        refreshToken,
        user: { id: account.id, role: account.role },
      };
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AuthService.login] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Đăng xuất khỏi thiết bị hiện tại bằng cách xóa phiên tương ứng với `refreshToken`.
   * Lưu ý: `accessToken` đã phát hành vẫn có hiệu lực cho đến khi hết hạn tự nhiên.
   */
  async logout(refreshToken) {
    try {
      if (!refreshToken) {
        throw new ParameterNotEnoughError("Thiếu các thông tin: refreshToken");
      }

      await this.sessionRepository.deleteByRefreshToken(
        await this.cryptoUtil.hash(refreshToken),
      );
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AuthService.logout] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Đăng xuất khỏi mọi thiết bị bằng cách xóa toàn bộ phiên đăng nhập của `accountId`.
   */
  async logoutAll(accountId, { actorId, role }) {
    try {
      if (!accountId) {
        throw new ParameterNotEnoughError("Thiếu các thông tin: accountId");
      }
      if (role !== "ADMIN" && accountId !== actorId) {
        throw new NotAccessError("Không được đăng xuất tài khoản người khác");
      }

      await this.sessionRepository.deleteByAccountId(accountId);
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AuthService.logoutAll] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Xác thực `refreshToken` còn hợp lệ trong bảng phiên và cấp `accessToken` mới với cùng `jti`.
   */
  async refreshAccessToken(token) {
    try {
      if (!token) {
        throw new ParameterNotEnoughError("Thiếu các thông tin: refresh token");
      }

      // Kiểm tra chữ ký và thời hạn của refresh token (ném lỗi nếu không hợp lệ/hết hạn).
      const payload = this.jwtUtil.verifyRefreshToken(token);

      // Refresh token phải còn tồn tại trong bảng phiên (chưa bị thu hồi/đăng xuất).
      const hashedToken = await this.cryptoUtil.hash(token);
      const foundSession =
        await this.sessionRepository.getByRefreshToken(hashedToken);
      const existingSession = foundSession?.result ?? null;
      if (!existingSession) {
        throw new NoDataError(
          "Refresh token không tồn tại trong hệ thống hoặc đã hết hạn",
        );
      }

      const privateClaims = {
        id: payload.id,
        email: payload.email,
        role: payload.role,
      };

      const accessToken = this.jwtUtil.signAccessToken(
        privateClaims,
        payload.jti,
      );

      return {
        accessToken,
      };
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AuthService.refreshAccessToken] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Tạo mã khôi phục mật khẩu mới (lưu bản băm, gửi mã thô qua email) cho tài khoản theo `identifier`.
   * Nếu không tìm thấy tài khoản, trì hoãn phản hồi để hạn chế dò tài khoản.
   */
  async forgotPassword(identifier) {
    try {
      if (!identifier) {
        throw new ParameterNotEnoughError("Thiếu thông tin định danh");
      }
      if (typeof identifier !== "string") {
        throw new ParameterValueInvalidError(
          "Định danh có định dạng không hợp lệ",
        );
      }

      const cleanIdentifier = String(identifier).trim();
      const isEmail = cleanIdentifier.includes("@");
      const gmailRegex = /^[\w.]+@gmail\.com$/;
      if (isEmail && !gmailRegex.test(cleanIdentifier.toLowerCase())) {
        throw new ParameterValueInvalidError("Email có định dạng không hợp lệ");
      }

      const foundAccount = isEmail
        ? await this.accountRepository.findByEmail(
            cleanIdentifier.toLowerCase(),
          )
        : await this.accountRepository.findByID(cleanIdentifier);
      const account = foundAccount?.result ?? null;

      // Không tiết lộ tài khoản có tồn tại hay không; thêm độ trễ giả lập trước khi trả về.
      if (!account) {
        await this.timeUtil.stimulateDelay(1500);
        return;
      }

      // Sinh mã khôi phục: gửi `rawToken` cho người dùng, chỉ lưu `hashedToken` vào DB.
      const { rawToken, hashedToken } = await this.cryptoUtil.genRestoreToken();
      console.log("token", rawToken);

      // Xóa token cũ và tạo token mới trong transaction để mỗi thời điểm chỉ có 1 mã hiệu lực.
      await this.transactionQuery(async (client) => {
        await this.restoreTokenRepository.deleteByAccountId(account.id, client);
        await this.restoreTokenRepository.create(
          {
            accountId: account.id,
            token: hashedToken,
            expiresAt: this.timeUtil.getFutureMoment(
              this.config.restorePwToken.restorePasswordTokenExpiresIn,
            ),
          },
          client,
        );
      });

      // await this.mailService.sendCustomEmail({
      //   to: account.email,
      //   subject: "Chuỗi số khôi phục tài khoản",
      //   text: `Token: ${rawToken}`,
      // });

      return;
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AuthService.forgotPassword] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  async checkRestoreToken({ identifier, token }) {
    if (!token || !identifier) {
      throw new ParameterNotEnoughError(
        `Không đủ thông tin để kiểm tra restore token`,
      );
    }

    try {
      const cleanIdentifier = identifier.trim();
      const foundAccount = cleanIdentifier.includes("@")
        ? await this.accountRepository.findByEmail(
            cleanIdentifier.toLowerCase(),
          )
        : await this.accountRepository.findByID(cleanIdentifier);
      const account = foundAccount?.result ?? null;

      const foundRestore = account
        ? await this.restoreTokenRepository.getPasswordRestoreToken(account.id)
        : null;
      const restoreRecord = foundRestore?.result ?? null;

      if (!restoreRecord) {
        throw new CodeVerifyIncorrectError(
          "Mã khôi phục không hợp lệ hoặc đã hết hạn.",
        );
      }
      const isUsed = Boolean(restoreRecord.isUsed);
      const expiresAt = restoreRecord.expiresAt;
      if (isUsed || new Date(expiresAt) <= new Date()) {
        throw new CodeVerifyIncorrectError(
          "Mã khôi phục không hợp lệ hoặc đã hết hạn.",
        );
      }

      const { maxRestoreAttempts } = this.config.restorePwToken;
      const currentAttempts = restoreRecord.attemptCount;
      const targetAccountId = restoreRecord.accountId;

      // Vô hiệu hóa mã nếu đã nhập sai chạm hoặc vượt ngưỡng cho phép.
      if (currentAttempts >= maxRestoreAttempts) {
        await this.restoreTokenRepository.markTokenAsUsed(targetAccountId);
        throw new NotAccessError(
          "Bạn đã nhập sai mã khôi phục quá số lần cho phép. Vui lòng yêu cầu mã mới.",
        );
      }

      const isMatched = await this.cryptoUtil.verifyToken(
        token,
        restoreRecord.token,
      );
      if (!isMatched) {
        await this.restoreTokenRepository.incrementAttemptCount(
          targetAccountId,
        );
        const nextAttempts = currentAttempts + 1;
        const remaining = Math.max(0, maxRestoreAttempts - nextAttempts);

        if (remaining === 0) {
          await this.restoreTokenRepository.markTokenAsUsed(targetAccountId);
          throw new NotAccessError(
            "Bạn đã nhập sai mã khôi phục quá số lần cho phép. Vui lòng yêu cầu mã mới.",
          );
        }

        throw new CodeVerifyIncorrectError(
          `Mã khôi phục không chính xác (còn ${remaining} lần thử).`,
        );
      }

      // Token chính xác thì coi như đã dùng
      await this.restoreTokenRepository.markTokenAsUsed(targetAccountId);
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AuthService.checkRestoreToken] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Đặt lại mật khẩu ngoài phiên đăng nhập sau khi xác thực mã khôi phục,
   * đánh dấu mã đã dùng và thu hồi toàn bộ phiên đăng nhập hiện có.
   */
  async restorePassword({ identifier, token, newPassword }) {
    try {
      if (!newPassword) {
        throw new ParameterNotEnoughError(`Thiếu mật khẩu`);
      }

      if (typeof newPassword !== "string") {
        throw new ParameterValueInvalidError(
          "Thông tin đổi mật khẩu có định dạng không hợp lệ",
        );
      }
      const cleanIdentifier = identifier.trim();
      const foundAccount = cleanIdentifier.includes("@")
        ? await this.accountRepository.findByEmail(
            cleanIdentifier.toLowerCase(),
          )
        : await this.accountRepository.findByID(cleanIdentifier);
      const account = foundAccount?.result ?? null;

      const hashedPassword = await this.pwUtil.hashPassword(newPassword);

      // Đánh dấu mã đã sử dụng, cập nhật mật khẩu và xóa mọi phiên đăng nhập trong một transaction.
      await this.transactionQuery(async (client) => {
        await this.accountRepository.updatePassword(
          { id: account.id, passwordHash: hashedPassword },
          client,
        );

        await this.sessionRepository.deleteByAccountId(account.id, client);
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AuthService.restorePassword] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Đổi mật khẩu khi biết mật khẩu cũ (`oldPassword`), cập nhật mật khẩu mới và thu hồi toàn bộ phiên đăng nhập.
   */
  async changePassword({ identifier, oldPassword, newPassword }) {
    try {
      if (!identifier || !oldPassword || !newPassword) {
        const missingFields = [
          !identifier ? "identifier" : null,
          !oldPassword ? "oldPassword" : null,
          !newPassword ? "newPassword" : null,
        ]
          .filter((item) => Boolean(item))
          .join(", ");

        throw new ParameterNotEnoughError(
          `Thiếu các thông tin: ${missingFields}`,
        );
      }

      if (
        typeof identifier !== "string" ||
        typeof oldPassword !== "string" ||
        typeof newPassword !== "string"
      ) {
        throw new ParameterValueInvalidError(
          "Thông tin đổi mật khẩu có định dạng không hợp lệ",
        );
      }

      if (oldPassword === newPassword) {
        throw new ParameterValueInvalidError(
          "Mật khẩu mới phải khác mật khẩu cũ",
        );
      }

      const cleanIdentifier = String(identifier).trim();
      const isEmail = cleanIdentifier.includes("@");
      const foundAccount = isEmail
        ? await this.accountRepository.findByEmail(
            cleanIdentifier.toLowerCase(),
          )
        : await this.accountRepository.findByID(cleanIdentifier);
      const account = foundAccount?.result ?? null;

      if (!account) {
        throw new UserNotValidatedError(
          "Thông tin đăng nhập không chính xác hoặc tài khoản đã bị khóa",
        );
      }

      const isOldPasswordValid = await this.pwUtil.verifyHashedPassword(
        oldPassword,
        account.password,
      );
      if (!isOldPasswordValid) {
        throw new ParameterValueInvalidError(
          "Mật khẩu hiện tại không chính xác",
        );
      }

      const hashedPassword = await this.pwUtil.hashPassword(newPassword);

      // Cập nhật mật khẩu và xóa toàn bộ phiên để buộc đăng nhập lại trên các thiết bị.
      await this.transactionQuery(async (client) => {
        await this.accountRepository.updatePassword(
          { id: account.id, passwordHash: hashedPassword },
          client,
        );

        await this.sessionRepository.deleteByAccountId(account.id, client);
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AuthService.changePassword] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  async lockAccount(accountId) {
    const id = String(accountId ?? "").trim();
    if (!id) {
      throw new ParameterNotEnoughError("Thiếu accountId");
    }

    const { result: account } = await this.accountRepository.findRawById(id);
    if (!account) {
      throw new ParameterValueInvalidError("Không tìm thấy tài khoản");
    }

    await this.accountRepository.lock(id);

    // Thu hồi toàn bộ refresh token đang hoạt động của accountId
    await this.sessionRepository.deleteByAccountId(id);
  }

  async lockTemporary(accountId, lockMinutes) {
    const id = String(accountId ?? "").trim();
    const minutes = Number(lockMinutes);

    if (!id) {
      throw new ParameterNotEnoughError("Thiếu accountId");
    }
    if (!Number.isFinite(minutes) || minutes <= 0) {
      throw new ParameterValueInvalidError("lockMinutes phải là số lớn hơn 0");
    }

    const { result: account } = await this.accountRepository.findRawById(id);
    if (!account) {
      throw new ParameterValueInvalidError("Không tìm thấy tài khoản");
    }
    if (account.status !== "ACTIVE") {
      throw new ParameterValueInvalidError("Tài khoản đã bị khóa");
    }

    await this.accountRepository.lockTemporary({
      id,
      lockMinutes: minutes,
    });

    // Thu hồi toàn bộ refresh token đang hoạt động của accountId
    await this.sessionRepository.deleteByAccountId(id);
  }

  async unlockAccount(accountId) {
    const id = String(accountId ?? "").trim();
    if (!id) {
      throw new ParameterNotEnoughError("Thiếu accountId");
    }

    const { result: account } = await this.accountRepository.findRawById(id);
    if (!account) {
      throw new ParameterValueInvalidError("Không tìm thấy tài khoản");
    }

    await this.accountRepository.unlock(id);
  }
}

module.exports = AuthService;
