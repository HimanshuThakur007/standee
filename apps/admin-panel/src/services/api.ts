export const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");
export const SERVER_HOST = API_BASE.replace(/\/api\/?$/, "");

export function getMediaUrl(rawUrl?: string): string {
  if (!rawUrl) return "";
  if (rawUrl.startsWith("/uploads/")) return `${SERVER_HOST}${rawUrl}`;
  if (rawUrl.includes("/uploads/")) {
    const uploadPath = rawUrl.substring(rawUrl.indexOf("/uploads/"));
    return `${SERVER_HOST}${uploadPath}`;
  }
  return rawUrl;
}

export async function fetchApi<T>(
  endpoint: string,
  options?: RequestInit,
): Promise<T> {
  const isFormData = options?.body instanceof FormData;
  const savedUserStr = localStorage.getItem("standee_user");
  const savedToken = localStorage.getItem("standee_token");
  let userId = "";

  if (savedUserStr) {
    try {
      const user = JSON.parse(savedUserStr);
      userId = user.id || "";
    } catch (e) {
      userId = "";
    }
  }

  const headers: Record<string, string> = {
    ...(!isFormData ? { "Content-Type": "application/json" } : {}),
    ...(savedToken ? { Authorization: `Bearer ${savedToken}` } : {}),
    ...(userId ? { "x-user-id": userId } : {}),
    ...(options?.headers as Record<string, string>),
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    if (res.status === 401 && !endpoint.includes('/auth/login')) {
      localStorage.removeItem('standee_token');
      localStorage.removeItem('standee_user');
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    let errorMsg = `API Error ${res.status}: ${res.statusText}`;
    try {
      const errData = await res.json();
      if (errData.error) errorMsg = errData.error;
    } catch (e) {
      // fallback
    }
    throw new Error(errorMsg);
  }

  return res.json();
}
