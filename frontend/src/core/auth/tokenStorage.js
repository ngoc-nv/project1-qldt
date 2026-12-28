// const ACCESS_TOKEN_KEY = "access_token";
// const REFRESH_TOKEN_KEY = "refresh_token";
// const USER_INFO_KEY = "user_info";

// export const tokenStorage = {
//   getAccessToken: () => localStorage.getItem(ACCESS_TOKEN_KEY),
//   getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),
//   setTokens: ({ accessToken, refreshToken }) => {
//     if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
//     if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
//   },
//   clearTokens: () => {
//     localStorage.removeItem(ACCESS_TOKEN_KEY);
//     localStorage.removeItem(REFRESH_TOKEN_KEY);
//   },
//   getUser: () => {
//     const raw = localStorage.getItem(USER_INFO_KEY);
//     if (!raw) return null;
//     try {
//       return JSON.parse(raw);
//     } catch {
//       return null;
//     }
//   },
//   setUser: (user) => {
//     localStorage.setItem(USER_INFO_KEY, JSON.stringify(user));
//   },
// };
const ACCESS_TOKEN_KEY = "access_token";
const REFRESH_TOKEN_KEY = "refresh_token";
const USER_INFO_KEY = "user_info";
const TAB_USER_KEY = "active_user_id";

function readTabUserId() {
  return sessionStorage.getItem(TAB_USER_KEY);
}

function writeTabUserId(userId) {
  if (userId === null || userId === undefined || userId === "") {
    sessionStorage.removeItem(TAB_USER_KEY);
  } else {
    sessionStorage.setItem(TAB_USER_KEY, String(userId));
  }
}

function keyFor(prefix, userId = readTabUserId()) {
  if (!userId) return null;
  return `${prefix}_${userId}`;
}

export const tokenStorage = {
  getActiveUserId: () => readTabUserId(),
  setActiveUserId: (userId) => writeTabUserId(userId),

  getAccessToken: (userId) => {
    const k = keyFor(ACCESS_TOKEN_KEY, userId);
    return k ? localStorage.getItem(k) : null;
  },

  getRefreshToken: (userId) => {
    const k = keyFor(REFRESH_TOKEN_KEY, userId);
    return k ? localStorage.getItem(k) : null;
  },

  setTokens: ({ accessToken, refreshToken }, userId) => {
    const targetId = userId ?? readTabUserId();
    if (!targetId) {
      throw new Error(
        "Thiếu userId (hoặc chưa setActiveUserId) trước khi lưu token",
      );
    }
    if (accessToken) {
      localStorage.setItem(`${ACCESS_TOKEN_KEY}_${targetId}`, accessToken);
    }
    if (refreshToken) {
      localStorage.setItem(`${REFRESH_TOKEN_KEY}_${targetId}`, refreshToken);
    }
  },

  clearTokens: (userId) => {
    const targetId = userId ?? readTabUserId();
    if (!targetId) return;
    localStorage.removeItem(`${ACCESS_TOKEN_KEY}_${targetId}`);
    localStorage.removeItem(`${REFRESH_TOKEN_KEY}_${targetId}`);
  },

  getUser: (userId) => {
    const k = keyFor(USER_INFO_KEY, userId);
    if (!k) return null;
    const raw = localStorage.getItem(k);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  setUser: (user, { setAsActive = true } = {}) => {
    if (!user?.id) throw new Error("User phải có id");
    const id = String(user.id);
    localStorage.setItem(`${USER_INFO_KEY}_${id}`, JSON.stringify(user));
    if (setAsActive) {
      writeTabUserId(id);
    }
  },

  clearSession: (userId) => {
    const targetId = userId ?? readTabUserId();
    if (!targetId) return;
    localStorage.removeItem(`${ACCESS_TOKEN_KEY}_${targetId}`);
    localStorage.removeItem(`${REFRESH_TOKEN_KEY}_${targetId}`);
    localStorage.removeItem(`${USER_INFO_KEY}_${targetId}`);
    if (readTabUserId() === String(targetId)) {
      writeTabUserId(null);
    }
  },
};
