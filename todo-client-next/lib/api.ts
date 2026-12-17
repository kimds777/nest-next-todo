// lib/api.ts
import { getToken, removeToken } from "./auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL; // 실제 쓰는 환경변수 이름으로 맞추기

if (!API_URL) {
  throw new Error(
    "NEXT_PUBLIC_API_URL이 설정되지 않았습니다. .env.local을 확인하세요.",
  );
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// ─────────────────────────────────────────────────────────────
// apiFetch: 백엔드에 요청을 보내는 "공통 함수"
// fetch를 감싸서 토큰 첨부 · 에러 처리 · JSON 변환을 한 곳에서 처리
// ─────────────────────────────────────────────────────────────
export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  // Body가 존재하는데, Content-Type 미지정시 JSON이라고 서버에 알림
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  // localStorage에서 토큰을 꺼냄. 로그인 전이면 null.
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  // 로그인 상태에서 401 → 토큰 만료/위조 → 로그아웃 처리
  if (res.status === 401 && !path.startsWith("/auth")) {
    removeToken();
    window.location.href = "/login";
    throw new ApiError(401, "로그인이 필요합니다.");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    // Nest ValidationPipe는 message를 배열로 주기도 함
    const message = Array.isArray(body?.message)
      ? body.message[0]
      : body?.message;
    throw new ApiError(res.status, message ?? "요청에 실패했습니다.");
  }

  const text = await res.text(); // DELETE처럼 응답 바디가 비어 있을 수 있음
  return (text ? JSON.parse(text) : undefined) as T;
}

// ---- 인증 API ----
export function login(email: string, password: string) {
  return apiFetch<{ accessToken: string }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function signup(email: string, password: string) {
  return apiFetch<{ id: number; email: string }>("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}
