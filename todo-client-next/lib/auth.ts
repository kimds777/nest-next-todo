// lib/auth.ts
const TOKEN_KEY = "accessToken";

export function getToken(): string | null {
  if (typeof window === "undefined") return null; // 서버 렌더링 중엔 localStorage가 없음
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeToken() {
  localStorage.removeItem(TOKEN_KEY);
}
