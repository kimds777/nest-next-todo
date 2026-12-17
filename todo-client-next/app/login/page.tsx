// 위치: app/login/page.tsx  →  주소 /login 으로 접속하면 이 페이지가 보임
// (Next.js App Router는 "폴더 이름 = URL 경로" 규칙. app/login/page.tsx → /login)

// 이 페이지는 useState, 클릭 이벤트, localStorage를 쓰므로 브라우저에서 실행되는 컴포넌트여야 함
"use client";

import { useEffect, useState } from "react";
import Link from "next/link"; // 페이지 이동용 링크 (새로고침 없이 이동)
import { useRouter } from "next/navigation"; // 코드에서 페이지를 이동시킬 때 사용 (App Router용은 next/navigation)
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { login, ApiError } from "@/lib/api"; // 4단계에서 만든 로그인 API 함수
import { getToken, setToken } from "@/lib/auth"; // 3단계에서 만든 토큰 유틸

export default function LoginPage() {
  const router = useRouter();

  // 입력값 state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // 화면에 보여줄 에러 메시지 (없으면 빈 문자열)
  const [error, setError] = useState("");

  // 요청 중인지 여부 → 버튼 비활성화 + "로그인 중..." 표시에 사용
  // (버튼을 여러 번 눌러 요청이 중복으로 가는 걸 막음)
  const [submitting, setSubmitting] = useState(false);

  // 이미 로그인된 상태(토큰 있음)로 /login에 들어오면 메인으로 보냄
  // localStorage는 브라우저에만 있으므로, 화면이 그려진 뒤 실행되는 useEffect 안에서 확인
  // (여기선 setState가 아니라 페이지 이동만 하므로 "setState in effect" 경고 대상이 아님)
  useEffect(() => {
    if (getToken()) router.replace("/");
  }, [router]);

  // 로그인 폼 제출 처리
  // React.FormEvent<HTMLFormElement> : "form에서 발생한 submit 이벤트"라는 타입
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    // form의 기본 동작(페이지 새로고침)을 막음. 이게 없으면 제출할 때마다 화면이 새로고침됨
    e.preventDefault();

    // 프론트에서 먼저 간단히 검사 → 서버에 쓸데없는 요청을 안 보내도 됨
    if (!email.trim() || !password) {
      setError("이메일과 비밀번호를 입력해 주세요.");
      return;
    }

    setError(""); // 이전 에러 메시지 지우기
    setSubmitting(true); // 버튼 잠금

    try {
      // POST /auth/login → 성공하면 { accessToken: "..." } 를 받음
      const { accessToken } = await login(email.trim(), password);

      // 받은 토큰을 localStorage에 저장 → 이후 apiFetch가 자동으로 헤더에 붙여 보냄
      setToken(accessToken);

      // 메인으로 이동
      // push가 아니라 replace를 쓰는 이유: 뒤로가기 했을 때 로그인 페이지로 다시 오지 않게
      // (방문 기록에서 /login을 / 로 "바꿔치기")
      router.replace("/");
    } catch (err) {
      // 비밀번호가 틀리면 서버가 401을 줌.
      // apiFetch는 "/auth" 요청의 401은 로그인 페이지로 튕기지 않고 그냥 throw 하도록 만들어 뒀음
      // → 여기서 서버 메시지를 화면에 보여줄 수 있음
      setError(
        err instanceof ApiError
          ? err.message // 서버 메시지 (예: "이메일 또는 비밀번호가 올바르지 않습니다.")
          : "서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.", // 네트워크 에러 등
      );
    } finally {
      // 성공·실패 상관없이 마지막에 항상 실행 → 버튼 잠금 해제
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-[15px] leading-normal text-fg">
      {/* 헤더: 메인과 같은 스타일 (검색창만 없음) */}
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[880px] items-center justify-between px-6 py-3.5">
          <Logo />
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex max-w-[400px] flex-col gap-6 px-6 pt-16 pb-16">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[28px] font-bold tracking-tight">로그인</h1>
          <p className="text-sm text-muted">
            내 할 일을 확인하려면 로그인해 주세요.
          </p>
        </div>

        {/* onSubmit을 form에 걸면 버튼 클릭과 Enter 키 둘 다 처리됨 */}
        <form
          onSubmit={handleSubmit}
          // noValidate: 브라우저 기본 검증 말풍선 대신 우리가 만든 에러 메시지를 보여주기 위함
          noValidate
          className="flex flex-col gap-4 rounded-[14px] border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(20,20,18,0.04)] dark:shadow-none"
        >
          <div className="flex flex-col gap-1.5">
            {/* htmlFor ↔ input의 id 연결 → 라벨을 눌러도 입력창에 포커스, 스크린리더 지원 */}
            <label htmlFor="email" className="text-sm font-medium">
              이메일
            </label>
            <input
              id="email"
              type="email" // 모바일에서 @가 있는 키보드가 뜸
              autoComplete="email" // 브라우저 자동완성 힌트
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
              type="password" // 입력값을 ●●●로 가림
              autoComplete="current-password" // 저장된 비밀번호 자동입력 힌트
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 rounded-[10px] border border-line bg-canvas px-3 outline-none focus:border-accent"
            />
          </div>

          {/* 에러가 있을 때만 표시 (&& : 왼쪽이 참이면 오른쪽을 렌더링) */}
          {/* role="alert": 스크린리더가 메시지가 나타나면 바로 읽어줌 */}
          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting} // 요청 중엔 클릭 불가
            className="h-11 cursor-pointer rounded-[10px] bg-accent font-semibold text-on-accent transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "로그인 중..." : "로그인"}
          </button>
        </form>

        <p className="text-center text-sm text-muted">
          계정이 없으신가요?{" "}
          {/* {" "} : JSX에서 줄바꿈 사이 공백이 사라지는 걸 막기 위한 공백 문자 */}
          {/* /signup 페이지는 6단계에서 만듦 (지금 누르면 404) */}
          <Link
            href="/signup"
            className="font-medium text-fg underline underline-offset-4"
          >
            회원가입
          </Link>
        </p>
      </main>
    </div>
  );
}
