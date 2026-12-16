// 위치: app/signup/page.tsx  →  주소 /signup
// 로그인 페이지(app/login/page.tsx)와 구조가 같음. 달라진 부분에 [회원가입] 표시

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { signup, login, ApiError } from "@/lib/api"; // [회원가입] signup 추가 (가입 후 자동 로그인용으로 login도 사용)
import { getToken, setToken } from "@/lib/auth";

// [회원가입] 비밀번호 최소 길이
// ⚠️ 백엔드 signup DTO의 규칙(@MinLength 등)과 반드시 같은 값으로 맞출 것
const PASSWORD_MIN_LENGTH = 8;

// [회원가입] 이메일 형식 간단 검사용 정규식: "글자@글자.글자" 모양인지
// (완벽한 검사는 아님. 최종 검사는 백엔드 DTO의 @IsEmail이 함)
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignupPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // [회원가입] 비밀번호 확인 입력값 (오타 방지용 — 서버로는 안 보냄)
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // 이미 로그인된 상태면 가입 페이지에 있을 이유가 없으므로 메인으로
  useEffect(() => {
    if (getToken()) router.replace("/");
  }, [router]);

  // [회원가입] 입력값 검사 함수
  // 문제가 있으면 에러 메시지(문자열)를, 없으면 null을 돌려줌
  const validate = (): string | null => {
    if (!email.trim() || !password || !passwordConfirm) {
      return "모든 항목을 입력해 주세요.";
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      return "올바른 이메일 형식이 아닙니다.";
    }
    if (password.length < PASSWORD_MIN_LENGTH) {
      return `비밀번호는 ${PASSWORD_MIN_LENGTH}자 이상이어야 합니다.`;
    }
    if (password !== passwordConfirm) {
      return "비밀번호가 일치하지 않습니다.";
    }
    return null; // 통과
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // [회원가입] 서버에 보내기 전에 프론트에서 먼저 검사
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setSubmitting(true);

    const trimmedEmail = email.trim();

    // ── 1) 회원가입 ──────────────────────────────────────
    try {
      // POST /auth/signup → 성공하면 { id, email } (토큰은 안 줌)
      await signup(trimmedEmail, password);
    } catch (err) {
      // 이미 가입된 이메일이면 서버가 409 등 에러를 줌 → 서버 메시지 표시
      setError(
        err instanceof ApiError
          ? err.message
          : "서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.",
      );
      setSubmitting(false);
      return; // 가입 실패 → 여기서 끝
    }

    // ── 2) [회원가입] 가입 성공 → 같은 정보로 바로 로그인 ──────────
    // signup 응답엔 토큰이 없어서, 사용자가 로그인 화면에서 다시 입력하지 않도록 자동 로그인
    try {
      const { accessToken } = await login(trimmedEmail, password);
      setToken(accessToken);
      router.replace("/"); // 메인으로
    } catch {
      // 가입은 됐는데 자동 로그인만 실패한 경우 → 로그인 페이지에서 직접 로그인하도록
      router.replace("/login");
    }
    // 성공하면 페이지가 바뀌므로 setSubmitting(false)를 하지 않음
    // (바뀌기 직전에 버튼이 다시 활성화되어 두 번 눌리는 걸 막음)
  };

  return (
    <div className="min-h-screen bg-canvas text-[15px] leading-normal text-fg">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[880px] items-center justify-between px-6 py-3.5">
          <Logo />
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex max-w-[400px] flex-col gap-6 px-6 pt-16 pb-16">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[28px] font-bold tracking-tight">회원가입</h1>
          <p className="text-sm text-muted">
            이메일로 가입하고 나만의 할 일을 관리하세요.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col gap-4 rounded-[14px] border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(20,20,18,0.04)] dark:shadow-none"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium">
              이메일
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 rounded-[10px] border border-line bg-canvas px-3 outline-none focus:border-accent"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-sm font-medium">
              비밀번호
            </label>
            <input
              id="password"
              type="password"
              // [회원가입] new-password: 브라우저가 "새 비밀번호 생성/저장"을 제안하게 하는 힌트
              // (로그인 페이지는 current-password)
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              // aria-describedby: 아래 안내 문구(id="password-hint")를 이 입력창 설명으로 연결
              aria-describedby="password-hint"
              className="h-11 rounded-[10px] border border-line bg-canvas px-3 outline-none focus:border-accent"
            />
            {/* [회원가입] 비밀번호 규칙 안내 */}
            <p id="password-hint" className="text-xs text-muted">
              {PASSWORD_MIN_LENGTH}자 이상 입력해 주세요.
            </p>
          </div>

          {/* [회원가입] 비밀번호 확인 입력창 */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="passwordConfirm" className="text-sm font-medium">
              비밀번호 확인
            </label>
            <input
              id="passwordConfirm"
              type="password"
              autoComplete="new-password"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              className="h-11 rounded-[10px] border border-line bg-canvas px-3 outline-none focus:border-accent"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-11 cursor-pointer rounded-[10px] bg-accent font-semibold text-on-accent transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "가입 중..." : "가입하기"}
          </button>
        </form>

        <p className="text-center text-sm text-muted">
          이미 계정이 있으신가요?{" "}
          <Link
            href="/login"
            className="font-medium text-fg underline underline-offset-4"
          >
            로그인
          </Link>
        </p>
      </main>
    </div>
  );
}
