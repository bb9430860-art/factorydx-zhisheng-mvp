const BASE_URL: string =
  (typeof process !== "undefined" && process.env?.NEXT_PUBLIC_API_BASE_URL) ||
  "http://localhost:3001/api";

async function request<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${url}`, { ...options, headers });

  if (res.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
      window.location.href = "/login";
    }
    throw new Error("未授权");
  }

  const json = await res.json();

  if (!res.ok) {
    throw new Error(json.message || "请求失败");
  }

  return json.data as T;
}

export const api = {
  get<T = unknown>(url: string) {
    return request<T>(url, { method: "GET" });
  },
  post<T = unknown>(url: string, body?: unknown) {
    return request<T>(url, { method: "POST", body: JSON.stringify(body) });
  },
  put<T = unknown>(url: string, body?: unknown) {
    return request<T>(url, { method: "PUT", body: JSON.stringify(body) });
  },
  patch<T = unknown>(url: string, body?: unknown) {
    return request<T>(url, { method: "PATCH", body: JSON.stringify(body) });
  },
  delete<T = unknown>(url: string) {
    return request<T>(url, { method: "DELETE" });
  },
};
