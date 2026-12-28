import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { tokenStorage } from "./tokenStorage";
import { authApi } from "../../features/auth/api/authApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStorage.getUser());
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    Boolean(tokenStorage.getAccessToken()),
  );

  // Đăng nhập
  const login = async (payload) => {
    const { message, data } = await authApi.login(payload);
    const { accessToken, refreshToken, user: loggedInUser } = data;

    if (loggedInUser) {
      const userId = String(loggedInUser.id);
      tokenStorage.setUser(loggedInUser, { setAsActive: true });
      tokenStorage.setTokens({ accessToken, refreshToken }, userId);
      setUser(loggedInUser);
      setIsAuthenticated(true);
    }

    return { message, user: loggedInUser };
  };

  const handleLogout = useCallback((targetUserId) => {
    const activeId = tokenStorage.getActiveUserId();
    const resolvedId = targetUserId ? String(targetUserId) : activeId;

    if (resolvedId) {
      tokenStorage.clearSession(resolvedId);
    }

    // Chỉ reset state của tab hiện tại nếu phiên bị xóa chính là active_user_id của tab này
    if (!resolvedId || resolvedId === activeId) {
      setUser(null);
      setIsAuthenticated(false);
    }
  }, []);

  useEffect(() => {
    const onLogoutEvent = (event) => {
      const eventUserId = event?.detail?.userId;
      const activeId = tokenStorage.getActiveUserId();

      // Bỏ qua nếu sự kiện logout thuộc về user khác ở tab khác
      if (eventUserId && activeId && String(eventUserId) !== activeId) {
        return;
      }

      handleLogout(eventUserId ?? activeId);
    };

    const onStorageChange = (event) => {
      const activeId = tokenStorage.getActiveUserId();
      if (!activeId) return;

      const activeAccessKey = `access_token_${activeId}`;
      const activeUserKey = `user_info_${activeId}`;

      if (event.key === activeAccessKey && !event.newValue) {
        setUser(null);
        setIsAuthenticated(false);
      } else if (event.key === activeUserKey) {
        if (!event.newValue) {
          setUser(null);
          setIsAuthenticated(false);
        } else {
          try {
            setUser(JSON.parse(event.newValue));
          } catch {
            setUser(null);
          }
        }
      }
    };

    window.addEventListener("logout", onLogoutEvent);
    window.addEventListener("storage", onStorageChange);

    return () => {
      window.removeEventListener("logout", onLogoutEvent);
      window.removeEventListener("storage", onStorageChange);
    };
  }, [handleLogout]);

  // Đăng xuất trên một thiết bị
  const logout = async () => {
    const activeId = tokenStorage.getActiveUserId();
    const refreshToken = tokenStorage.getRefreshToken(activeId);

    try {
      if (refreshToken) {
        await authApi.logout({ refreshToken }, { userId: activeId });
      }
    } finally {
      handleLogout(activeId);
    }
  };

  const logoutAll = async (accountId) => {
    const targetId = accountId ?? user?.id ?? tokenStorage.getActiveUserId();
    try {
      await authApi.logoutAll({ accountId: targetId }, { userId: targetId });
    } finally {
      handleLogout(targetId);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated,
        setIsAuthenticated,
        login,
        logout,
        logoutAll,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

// import {
//   createContext,
//   useContext,
//   useState,
//   useEffect,
//   useCallback,
// } from "react";
// import { tokenStorage } from "./tokenStorage";
// import { authApi } from "../../features/auth/api/authApi";

// const AuthContext = createContext(null);

// export function AuthProvider({ children }) {
//   const [user, setUser] = useState(() => tokenStorage.getUser());
//   const [isAuthenticated, setIsAuthenticated] = useState(() =>
//     Boolean(tokenStorage.getAccessToken()),
//   );

//   // Đăng nhập
//   const login = async (payload) => {
//     const { message, data } = await authApi.login(payload);
//     const { accessToken, refreshToken, user } = data;
//     if (user) {
//       tokenStorage.setUser(user);
//       setUser(user);
//       tokenStorage.setTokens({ accessToken, refreshToken });
//       setIsAuthenticated(true);
//     }

//     return { message, user };
//   };

//   const handleLogout = useCallback(() => {
//     tokenStorage.clearTokens();
//     setUser(null);
//     setIsAuthenticated(false);
//   }, []);

//   useEffect(() => {
//     window.addEventListener("logout", handleLogout);
//     return () => window.removeEventListener("logout", handleLogout);
//   }, [handleLogout]);

//   // Đăng xuất trên một thiết bị
//   const logout = async () => {
//     const refreshToken = tokenStorage.getRefreshToken();
//     try {
//       if (refreshToken) {
//         await authApi.logout({ refreshToken });
//       }
//     } finally {
//       handleLogout();
//     }
//   };

//   const logoutAll = async (accountId) => {
//     await authApi.logoutAll({ accountId });
//     handleLogout();
//   };

//   return (
//     <AuthContext.Provider
//       value={{
//         user,
//         setUser,
//         isAuthenticated,
//         setIsAuthenticated,
//         login,
//         logout,
//         logoutAll,
//       }}
//     >
//       {children}
//     </AuthContext.Provider>
//   );
// }

// export const useAuth = () => useContext(AuthContext);
