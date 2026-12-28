const AuthService = require("../../../../../backend/src/services/auth-service");
const ParameterNotEnoughError = require("../../../../../backend/src/errors/parameter-not-enough-error");
const ParameterValueInvalidError = require("../../../../../backend/src/errors/parameter-value-invalid-error");
const UserNotValidatedError = require("../../../../../backend/src/errors/user-not-validated-error");
const UnknownError = require("../../../../../backend/src/errors/unknown-error");

describe("AuthService.changePassword (Unit Test)", () => {
  let accountRepository;
  let sessionRepository;
  let pwUtil;
  let transactionQuery;
  let mockClient;
  let authService;

  const sampleAccount = {
    id: "AD100",
    email: "alice@gmail.com",
    role: "ADMIN",
    password: "$2b$10$storedHashedPassword",
  };

  beforeEach(() => {
    mockClient = { query: jest.fn() };
    transactionQuery = jest.fn(async (works) => await works(mockClient));

    accountRepository = {
      findByEmail: jest.fn(),
      findByID: jest.fn(),
      updatePassword: jest.fn().mockResolvedValue(undefined),
    };

    sessionRepository = {
      deleteByAccountId: jest.fn().mockResolvedValue(undefined),
    };

    pwUtil = {
      verifyHashedPassword: jest.fn(),
      hashPassword: jest.fn().mockResolvedValue("$2b$10$newHashedPassword"),
    };

    authService = new AuthService({
      accountRepository,
      sessionRepository,
      pwUtil,
      transactionQuery,
      config: { app: { env: "test" } },
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test("Ném ParameterNotEnoughError khi thiếu identifier, oldPassword hoặc newPassword", async () => {
    await expect(
      authService.changePassword({
        identifier: "",
        oldPassword: "",
        newPassword: "",
      }),
    ).rejects.toThrow(ParameterNotEnoughError);

    expect(accountRepository.findByEmail).not.toHaveBeenCalled();
    expect(accountRepository.findByID).not.toHaveBeenCalled();
  });

  test("Ném ParameterValueInvalidError khi dữ liệu không phải string", async () => {
    const invalidPayloads = [
      {
        identifier: 12345,
        oldPassword: "OldPassword123!",
        newPassword: "NewPassword123!",
      },
      {
        identifier: "alice@gmail.com",
        oldPassword: { value: "OldPassword123!" },
        newPassword: "NewPassword123!",
      },
      {
        identifier: "alice@gmail.com",
        oldPassword: "OldPassword123!",
        newPassword: ["NewPassword123!"],
      },
    ];

    for (const payload of invalidPayloads) {
      await expect(authService.changePassword(payload)).rejects.toThrow(
        ParameterValueInvalidError,
      );
    }

    expect(transactionQuery).not.toHaveBeenCalled();
  });

  test("Ném ParameterValueInvalidError khi mật khẩu mới trùng mật khẩu cũ", async () => {
    await expect(
      authService.changePassword({
        identifier: "alice@gmail.com",
        oldPassword: "SamePassword123!",
        newPassword: "SamePassword123!",
      }),
    ).rejects.toThrow(ParameterValueInvalidError);

    expect(accountRepository.findByEmail).not.toHaveBeenCalled();
  });

  test("Ném UserNotValidatedError khi không tìm thấy tài khoản theo email", async () => {
    accountRepository.findByEmail.mockResolvedValue({ result: null });

    await expect(
      authService.changePassword({
        identifier: "  ALICE@GMAIL.COM  ",
        oldPassword: "OldPassword123!",
        newPassword: "NewPassword123!",
      }),
    ).rejects.toThrow(UserNotValidatedError);

    expect(accountRepository.findByEmail).toHaveBeenCalledWith(
      "alice@gmail.com",
    );
    expect(accountRepository.findByID).not.toHaveBeenCalled();
  });

  test("Ném UserNotValidatedError khi không tìm thấy tài khoản theo id", async () => {
    accountRepository.findByID.mockResolvedValue({ result: null });

    await expect(
      authService.changePassword({
        identifier: "  AD100  ",
        oldPassword: "OldPassword123!",
        newPassword: "NewPassword123!",
      }),
    ).rejects.toThrow(UserNotValidatedError);

    expect(accountRepository.findByID).toHaveBeenCalledWith("AD100");
    expect(accountRepository.findByEmail).not.toHaveBeenCalled();
  });

  test("Ném ParameterValueInvalidError khi mật khẩu hiện tại không đúng", async () => {
    accountRepository.findByEmail.mockResolvedValue({ result: sampleAccount });
    pwUtil.verifyHashedPassword.mockResolvedValue(false);

    await expect(
      authService.changePassword({
        identifier: "alice@gmail.com",
        oldPassword: "WrongOldPassword!",
        newPassword: "NewPassword123!",
      }),
    ).rejects.toThrow(ParameterValueInvalidError);

    expect(pwUtil.hashPassword).not.toHaveBeenCalled();
    expect(transactionQuery).not.toHaveBeenCalled();
  });

  test("Đổi mật khẩu thành công, cập nhật hash và xóa toàn bộ phiên trong transaction", async () => {
    accountRepository.findByID.mockResolvedValue({ result: sampleAccount });
    pwUtil.verifyHashedPassword.mockResolvedValue(true);

    await expect(
      authService.changePassword({
        identifier: "  AD100  ",
        oldPassword: "OldPassword123!",
        newPassword: "NewPassword123!",
      }),
    ).resolves.toBeUndefined();

    expect(accountRepository.updatePassword).toHaveBeenCalledWith(
      { id: sampleAccount.id, passwordHash: "$2b$10$newHashedPassword" },
      mockClient,
    );
    expect(sessionRepository.deleteByAccountId).toHaveBeenCalledWith(
      sampleAccount.id,
      mockClient,
    );
  });

  test("Ném UnknownError khi lỗi ngoài CustomError xảy ra trong transaction", async () => {
    accountRepository.findByEmail.mockResolvedValue({ result: sampleAccount });
    pwUtil.verifyHashedPassword.mockResolvedValue(true);
    accountRepository.updatePassword.mockRejectedValue(
      new Error("Update password failed"),
    );

    await expect(
      authService.changePassword({
        identifier: "alice@gmail.com",
        oldPassword: "OldPassword123!",
        newPassword: "NewPassword123!",
      }),
    ).rejects.toThrow(UnknownError);

    expect(sessionRepository.deleteByAccountId).not.toHaveBeenCalled();
  });
});
