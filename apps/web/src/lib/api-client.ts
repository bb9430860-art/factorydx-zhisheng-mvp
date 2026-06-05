const BASE_URL: string =
  (typeof process !== "undefined" && process.env?.NEXT_PUBLIC_API_BASE_URL) ||
  "http://localhost:3001/api";

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

function isFormDataBody(body: unknown): body is FormData {
  return typeof FormData !== "undefined" && body instanceof FormData;
}

async function request<T>(
  url: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
  const { body, headers: optionHeaders, ...restOptions } = options;
  const isFormData = isFormDataBody(body);

  const headers = new Headers(optionHeaders);
  if (body !== undefined && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const requestBody =
    body === undefined ? undefined : isFormData ? body : JSON.stringify(body);

  const res = await fetch(`${BASE_URL}${url}`, {
    ...restOptions,
    headers,
    body: requestBody,
  });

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
    return request<T>(url, { method: "POST", body });
  },
  put<T = unknown>(url: string, body?: unknown) {
    return request<T>(url, { method: "PUT", body });
  },
  patch<T = unknown>(url: string, body?: unknown) {
    return request<T>(url, { method: "PATCH", body });
  },
  delete<T = unknown>(url: string) {
    return request<T>(url, { method: "DELETE" });
  },
};
