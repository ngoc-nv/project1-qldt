import { tokenStorage } from "../auth/tokenStorage";
import { ENDPOINTS } from "./endpoints";

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "/api").trim();

// Xây dựng đường dẫn URL (paramIds, queryParams)
export function buildUrl(path = "", { paramIds, queryParams } = {}) {
  const normalizedBase = RAW_BASE_URL.replace(/\/+$/, "");

  let resolvedPath = String(path || "");

  if (paramIds && typeof paramIds === "object") {
    resolvedPath = resolvedPath.replace(/:([a-zA-Z0-9_]+)/g, (_, key) => {
      const value = paramIds[key];
      if (value === undefined || value === null || value === "") {
        throw new Error(`Chưa có paramId cho ":${key}" của endpoint "${path}"`);
      }
      return encodeURIComponent(String(value));
    });
  }

  const normalizedPath = resolvedPath.startsWith("/")
    ? resolvedPath
    : `/${resolvedPath}`;

  // Tránh nhân đôi /api nếu BASE_URL đã kết thúc bằng /api
  const apiPrefix = normalizedBase.endsWith("/api") ? "" : "/api";
  const fullUrl = `${normalizedBase}${apiPrefix}${normalizedPath}`;

  if (!queryParams || typeof queryParams !== "object") {
    return fullUrl;
  }

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(queryParams)) {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  }

  const queryString = searchParams.toString();
  return queryString ? `${fullUrl}?${queryString}` : fullUrl;
}

async function parseResponseBody(response) {
  if (response.status === 204) {
    return {};
  }
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json();
  }
  window.alert("Res trả về không có định dạng Json");
  return {};
}

async function refreshAccessToken(userId) {
  const targetUserId = userId ?? tokenStorage.getActiveUserId();
  if (!targetUserId) {
    throw new Error("Missing active userId for refresh");
  }

  const refreshToken = tokenStorage.getRefreshToken(targetUserId);
  if (!refreshToken) {
    throw new Error("Missing refreshToken");
  }

  const response = await fetch(buildUrl(ENDPOINTS.AUTH.REFRESH_TOKEN), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ refreshToken }),
  });

  const payload = await parseResponseBody(response);
  if (!response.ok) {
    throw new Error(payload?.message || "Tái cấp phát refresh token thất bại");
  }

  const newAccessToken = payload?.data?.accessToken;
  const newRefreshToken = payload?.data?.refreshToken;

  if (!newAccessToken) {
    throw new Error("Không thấy access token trả về");
  }

  tokenStorage.setTokens(
    {
      accessToken: newAccessToken,
      ...(newRefreshToken ? { refreshToken: newRefreshToken } : {}),
    },
    targetUserId,
  );

  return newAccessToken;
}

// Hàng đợi refresh theo từng userId để tránh 2 tài khoản/2 request chặn lẫn nhau
const refreshStateByUser = new Map();

function getRefreshState(userId) {
  if (!refreshStateByUser.has(userId)) {
    refreshStateByUser.set(userId, {
      isRefreshing: false,
      failedQueue: [],
    });
  }
  return refreshStateByUser.get(userId);
}

const processQueue = (state, error, token = null) => {
  state.failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(token);
    }
  });
  state.failedQueue = [];
};

async function request(
  method,
  path,
  {
    paramIds,
    queryParams,
    body,
    headers = {},
    skipAuth = false,
    retry = false,
    userId,
  } = {},
) {
  const requestUserId = userId ?? tokenStorage.getActiveUserId();
  const url = buildUrl(path, { paramIds, queryParams });

  const requestHeaders = {
    "Content-Type": "application/json",
    ...headers,
  };

  if (!skipAuth && !requestHeaders.Authorization) {
    const token = tokenStorage.getAccessToken(requestUserId);
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const fetchOptions = {
    method,
    headers: requestHeaders,
  };

  if (body !== undefined && body !== null) {
    fetchOptions.body = typeof body === "string" ? body : JSON.stringify(body);
  }

  const response = await fetch(url, fetchOptions);
  const status = response.status;
  const { message, data } = await parseResponseBody(response);

  const isAuthEndpoint =
    path.includes(ENDPOINTS.AUTH.LOGIN) ||
    path.includes(ENDPOINTS.AUTH.REFRESH_TOKEN);

  if (!isAuthEndpoint && status === 401 && !retry && !skipAuth) {
    if (!requestUserId) {
      window.dispatchEvent(
        new CustomEvent("logout", { detail: { userId: null } }),
      );
      throw new Error(message || "Phiên đăng nhập không hợp lệ");
    }

    const state = getRefreshState(requestUserId);

    if (state.isRefreshing) {
      return new Promise((resolve, reject) => {
        state.failedQueue.push({ resolve, reject });
      }).then((newToken) =>
        request(method, path, {
          paramIds,
          queryParams,
          body,
          headers: { ...headers, Authorization: `Bearer ${newToken}` },
          skipAuth,
          retry: true,
          userId: requestUserId,
        }),
      );
    }

    state.isRefreshing = true;

    try {
      const newToken = await refreshAccessToken(requestUserId);
      processQueue(state, null, newToken);

      return request(method, path, {
        paramIds,
        queryParams,
        body,
        headers: { ...headers, Authorization: `Bearer ${newToken}` },
        skipAuth,
        retry: true,
        userId: requestUserId,
      });
    } catch (refreshError) {
      processQueue(state, refreshError, null);
      window.dispatchEvent(
        new CustomEvent("logout", { detail: { userId: requestUserId } }),
      );
      throw refreshError;
    } finally {
      state.isRefreshing = false;
      if (state.failedQueue.length === 0) {
        refreshStateByUser.delete(requestUserId);
      }
    }
  }

  if (!response.ok) {
    const error = new Error(message || `Request thất bại với status ${status}`);
    error.status = status;
    throw error;
  }

  return { message, data };
}

export const httpClient = {
  get: (path, config) => request("GET", path, config),
  post: (path, body, config) => request("POST", path, { ...config, body }),
  put: (path, body, config) => request("PUT", path, { ...config, body }),
  patch: (path, body, config) => request("PATCH", path, { ...config, body }),
  delete: (path, body, config) => request("DELETE", path, { ...config, body }),
};

export default httpClient;

// import { tokenStorage } from "../auth/tokenStorage";
// import { ENDPOINTS } from "./endpoints";

// const BASE_URL = import.meta.env.VITE_API_BASE_URL;

// // Xây dựng đường dẫn URL (paramI)
// export function buildUrl(path, { paramIds, queryParams } = {}) {
//   const normalizedBase = BASE_URL.endsWith("/")
//     ? BASE_URL.slice(0, -1)
//     : BASE_URL;

//   let fullUrl;

//   // Xử lí paramIds nếu cần
//   if (paramIds && typeof paramIds == "object") {
//     // :userId --> match là :userId, key là userId
//     const resolvedPath = path.replace(/:([a-zA-Z]+)/g, (match, key) => {
//       const value = paramIds[key];
//       if (value === undefined || value === null || value === "") {
//         throw new Error(`Chưa có paramId cho ":${key}" của endpoint "${path}"`);
//       }
//       return encodeURIComponent(String(value));
//     });
//     const normalizedPath = resolvedPath.startsWith("/")
//       ? resolvedPath
//       : `/${resolvedPath}`;
//     fullUrl = `${normalizedBase}/api${normalizedPath}`;
//   } else {
//     fullUrl = `${normalizedBase}/api${path}`;
//   }

//   // Xử lí queryParams nếu cần
//   if (!queryParams || typeof queryParams !== "object") {
//     return fullUrl;
//   }
//   const searchParams = new URLSearchParams();
//   Object.entries(queryParams).forEach(([key, value]) => {
//     if (value !== undefined && value !== null && value !== "") {
//       searchParams.append(key, String(value));
//     }
//   });

//   const queryString = searchParams.toString();
//   return queryString ? `${fullUrl}?${queryString}` : fullUrl;
// }

// async function parseResponseBody(response) {
//   const contentType = response.headers.get("content-type") || "";
//   if (contentType.includes("application/json")) {
//     return response.json();
//   }
//   window.alert("Res trả về không có định dạng Json");
//   return {};
// }

// async function refreshAccessToken() {
//   const refreshToken = tokenStorage.getRefreshToken();
//   if (!refreshToken) {
//     throw new Error("Missing refreshToken");
//   }

//   const response = await fetch(buildUrl(ENDPOINTS.AUTH.REFRESH_TOKEN), {
//     method: "POST",
//     headers: {
//       "Content-Type": "application/json",
//     },
//     body: JSON.stringify({ refreshToken }),
//   });

//   const payload = await parseResponseBody(response);
//   if (!response.ok) {
//     throw new Error(payload?.message || "Tái cấp phát refresh token thất bại");
//   }

//   const newAccessToken = payload.data.accessToken;

//   if (!newAccessToken) {
//     throw new Error("Không thấy access token trả về");
//   }

//   tokenStorage.setTokens({
//     accessToken: newAccessToken,
//   });
// }

// // Cờ đánh dấu đang có tiến trình gọi refresh token (tránh gọi trùng nhiều lần cùng lúc)
// let isRefreshing = false;

// // Hàng đợi chứa các promise của những request bị 401 trong lúc đang chờ refresh token
// let failedQueue = [];

// // Giải quyết toàn bộ request đang nằm chờ trong failedQueue sau khi refresh kết thúc.
// const processQueue = (error, token = null) => {
//   failedQueue.forEach((promise) => {
//     if (error) {
//       promise.reject(error);
//     } else {
//       promise.resolve(token);
//     }
//   });
//   failedQueue = [];
// };

// async function request(
//   method,
//   path,
//   {
//     paramIds,
//     queryParams,
//     body,
//     headers = {},
//     skipAuth = false,
//     retry = false,
//   } = {},
// ) {
//   // Ghép path, paramIds và queryParams thành URL hoàn chỉnh
//   const url = buildUrl(path, { paramIds, queryParams });

//   // Thiết lập header mặc định và gộp thêm header truyền vào
//   const requestHeaders = {
//     "Content-Type": "application/json",
//     ...headers,
//   };

//   // Tự động đính kèm Bearer token nếu không bỏ qua auth và chưa tự truyền Authorization
//   if (!skipAuth && !requestHeaders.Authorization) {
//     const token = tokenStorage.getAccessToken();
//     if (token) {
//       requestHeaders.Authorization = `Bearer ${token}`;
//     }
//   }

//   // Khởi tạo cấu hình fetch cơ bản
//   const fetchOptions = {
//     method,
//     headers: requestHeaders,
//   };

//   if (body !== undefined && body !== null) {
//     fetchOptions.body = typeof body === "string" ? body : JSON.stringify(body);
//   }

//   const response = await fetch(url, fetchOptions);
//   const status = response.status;
//   const { message, data } = await parseResponseBody(response);
//   console.log(message);

//   const isAuthEndpoint =
//     path.includes(ENDPOINTS.AUTH.LOGIN) ||
//     path.includes(ENDPOINTS.AUTH.REFRESH_TOKEN);

//   // Xử lý khi gặp 401 (token hết hạn/không hợp lệ) cho request có xác thực và chưa retry
//   if (!isAuthEndpoint && status === 401 && !retry && !skipAuth) {
//     // Đẩy request vào failedQueue.
//     if (isRefreshing) {
//       return new Promise((resolve, reject) => {
//         failedQueue.push({ resolve, reject });
//       }).then((newToken) =>
//         request(method, path, {
//           paramIds,
//           queryParams,
//           body,
//           headers: { ...headers, Authorization: `Bearer ${newToken}` },
//           skipAuth,
//           retry: true,
//         }),
//       );
//     }

//     // Đánh dấu bắt đầu quá trình làm mới access token
//     isRefreshing = true;

//     try {
//       const newToken = await refreshAccessToken();

//       // Trả token mới cho tất cả request đang xếp hàng chờ
//       processQueue(null, newToken);

//       // Gửi lại request hiện tại với access token mới
//       return request(method, path, {
//         paramIds,
//         queryParams,
//         body,
//         headers: { ...headers, Authorization: `Bearer ${newToken}` },
//         skipAuth,
//         retry: true,
//       });
//     } catch (refreshError) {
//       // Từ chối các request đang chờ và phát sự kiện logout toàn cục nếu refresh thất bại
//       processQueue(refreshError, null);
//       window.dispatchEvent(new Event("logout"));
//       throw refreshError;
//     } finally {
//       isRefreshing = false;
//     }
//   }

//   if (!response.ok) {
//     const error = new Error(message || `Request thất bại với status ${status}`);
//     error.status = status;
//     throw error;
//   }

//   return { message, data };
// }

// export const httpClient = {
//   get: (path, config) => request("GET", path, config),
//   post: (path, body, config) => request("POST", path, { ...config, body }),
//   put: (path, body, config) => request("PUT", path, { ...config, body }),
//   patch: (path, body, config) => request("PATCH", path, { ...config, body }),
//   delete: (path, body, config) => request("DELETE", path, { ...config, body }),
// };

// export default httpClient;
