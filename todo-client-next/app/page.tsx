"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ListChecks, LogOut, Plus, Search } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FilterTabs, type Filter } from "@/components/FilterTabs";
import { TodoItem, type Todo } from "@/components/TodoItem";
import { Pagination } from "@/components/Pagination";
import { apiFetch, ApiError } from "@/lib/api";
import { getToken, removeToken } from "@/lib/auth";

// ─────────────────────────────────────────────────────────────
// 컴포넌트 밖으로 뺀 상수/함수들
// 컴포넌트 안에 있으면 렌더링마다 새로 만들어지고, useEffect 의존성 경고의 원인이 됨.
// state를 쓰지 않는 값·함수는 밖에 두면 의존성 배열에 넣을 필요가 없음.
// ─────────────────────────────────────────────────────────────

// 한 페이지에 보여줄 개수 (컴포넌트 안의 const limit → 밖으로)
const LIMIT = 10;

// 페이지 버튼 최대 개수
const MAX_PAGE_BUTTONS = 5;

// 정렬 옵션 → 백엔드 sort/order 파라미터 매핑 (fetchTodos 안에 있던 것)
const SORT_MAP = {
  latest: { sort: "createdAt", order: "DESC" },
  oldest: { sort: "createdAt", order: "ASC" },
  titleAsc: { sort: "title", order: "ASC" },
  titleDesc: { sort: "title", order: "DESC" },
} as const;

// 목록 응답 타입 — 여러 곳에서 쓰기 쉽게 이름 붙임
type TodoListResponse = { data: Todo[]; total: number };

// 목록 조회 함수 — setState를 하지 않고 "데이터만 돌려주는" 순수한 함수
// 필요한 값은 전부 인자로 받으므로 컴포넌트 밖에 둘 수 있음
function getTodos(params: {
  page: number;
  filter: Filter;
  sortName: string;
  appliedSearch: string;
}) {
  const { sort, order } = SORT_MAP[params.sortName as keyof typeof SORT_MAP];

  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(LIMIT),
    sort,
    order,
  });

  if (params.filter !== "all") query.set("completed", params.filter);
  if (params.appliedSearch) query.set("searchWord", params.appliedSearch);

  return apiFetch<TodoListResponse>(`/todo?${query.toString()}`);
}

// 공통 에러 처리 — 각 catch에서 같은 코드를 반복하지 않도록
function handleError(error: unknown, fallbackMessage: string) {
  // 401이면 apiFetch가 이미 /login으로 보내는 중 → alert 띄우지 않음
  if (error instanceof ApiError && error.status === 401) return;

  console.error(fallbackMessage, error);

  // 서버가 보낸 메시지가 있으면 그걸, 없으면(네트워크 에러 등) 기본 문구를 보여줌
  alert(error instanceof ApiError ? error.message : fallbackMessage);
}

export default function Home() {
  const router = useRouter();

  // 첫 목록을 받아오기 전인지 여부
  // true로 시작 → 토큰 확인·첫 응답 전에는 "할 일이 없어요" 대신 로딩 문구를 보여줌
  const [isLoading, setIsLoading] = useState(true);

  const [todos, setTodos] = useState<Todo[]>([]);
  const [title, setTitle] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [searchWord, setSearchWord] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortName, setSortName] = useState("latest");

  // "목록 다시 불러오기" 신호용 숫자
  // 등록·삭제 후 이 값을 +1 하면 아래 useEffect가 다시 실행되어 목록을 새로 받아옴
  // (기존처럼 fetchTodos()를 직접 부르는 대신 쓰는 방식)
  const [reloadKey, setReloadKey] = useState(0);

  // LIMIT (밖으로 뺀 상수 사용)
  const totalPages = Math.ceil(total / LIMIT);

  // 화면에 보여줄 페이지 번호의 시작
  // MAX_PAGE_BUTTONS
  const startPage =
    Math.floor((page - 1) / MAX_PAGE_BUTTONS) * MAX_PAGE_BUTTONS + 1;

  // 화면에 보여줄 페이지 번호의 마지막
  const endPage = Math.min(startPage + MAX_PAGE_BUTTONS - 1, totalPages);

  // fetchTodos 함수를 없애고, 조회 로직을 useEffect 안으로 옮김
  // → "setState in effect" 경고와 "missing dependency" 경고 둘 다 해결
  useEffect(() => {
    // 토큰이 없으면 요청을 보내지 않고 바로 로그인 페이지로
    // (setState 없이 페이지 이동만 하고 return → lint 경고 없음)
    if (!getToken()) {
      router.replace("/login");
      return;
    }

    // 이 effect가 아직 "유효한지" 표시하는 플래그
    // 페이지를 빠르게 1 → 2 → 3 누르면 요청 3개가 동시에 날아가는데,
    // 응답이 늦게 온 옛날 요청이 최신 결과를 덮어쓰는 걸 막아줌 (race condition 방지)
    let ignore = false;

    getTodos({ page, filter, sortName, appliedSearch })
      // setState를 .then() 안에서 함 → 응답이 온 "뒤에" 실행되므로 동기 setState가 아님
      .then((result) => {
        if (ignore) return; // 이미 다른 조건으로 바뀌었으면 이 결과는 버림
        setTodos(result.data);
        setTotal(result.total);
        setIsLoading(false);
      })
      // 기존엔 조회 실패 시 처리가 없어서 에러가 그대로 터졌음
      .catch((error) => {
        if (ignore) return;
        setTodos([]); // 실패해도 todos가 undefined가 되지 않도록 빈 배열로
        setTotal(0);
        setIsLoading(false);
        handleError(error, "목록을 불러오지 못했습니다.");
      });

    // cleanup 함수: 의존성이 바뀌어 effect가 다시 실행되기 직전에 호출됨
    // → 이전 요청의 결과를 무시하도록 플래그를 켬
    return () => {
      ignore = true;
    };
    // effect 안에서 쓰는 state를 전부 의존성에 넣음 (+ reloadKey)
  }, [page, filter, sortName, appliedSearch, reloadKey, router]);

  // 목록을 다시 불러오고 싶을 때 호출하는 함수
  const reloadTodos = () => setReloadKey((key) => key + 1);

  // 로그아웃: 토큰을 지우고 로그인 페이지로
  const handleLogout = () => {
    removeToken(); // localStorage에서 accessToken 삭제 (어제 손으로 하던 일)
    router.replace("/login"); // replace → 로그아웃 후 뒤로가기로 메인에 못 돌아오게
  };

  // filter 버튼 처리
  const handleFilter = (value: Filter) => {
    setFilter(value);
    setPage(1);
  };

  // 검색 버튼 처리
  const handleSearch = () => {
    setAppliedSearch(searchWord);
    setPage(1);
  };

  // 정렬 변경 처리
  const handleSort = (value: string) => {
    setSortName(value);
    setPage(1);
  };

  // todo 등록
  const addTodo = async () => {
    // 공백만 입력한 경우도 막음 ("   " 는 !title로 안 걸러짐)
    const trimmed = title.trim();
    if (!trimmed) return;

    // 기존엔 try/catch가 없어서 등록 실패 시 아무 안내 없이 에러만 발생했음
    try {
      await apiFetch<Todo>("/todo", {
        method: "POST",
        body: JSON.stringify({ title: trimmed }), // 앞뒤 공백 제거한 값 전송
      });

      setTitle("");
      // fetchTodos() → reloadTodos()
      // 최신순이 아닐 수도 있고 total도 바뀌므로 서버에서 다시 받아오는 게 정확함
      reloadTodos();
    } catch (error) {
      handleError(error, "Todo 등록에 실패했습니다.");
    }
  };

  // todo 완료여부 수정
  async function toggleTodo(id: number) {
    if (!id) return;

    // 변경하기 전 상태를 저장
    const previousTodos = todos;

    // 완료여부 낙관적 업데이트 처리
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo,
      ),
    );

    try {
      // const response = 삭제 → 응답을 안 쓰므로 받을 필요 없음 (unused 경고 원인)
      // headers 삭제 → body가 없어서 Content-Type 불필요, 필요하면 apiFetch가 자동으로 붙임
      await apiFetch(`/todo/${id}`, { method: "PATCH" });
    } catch (error) {
      // 서버 요청 실패 → 이전 상태로 롤백
      setTodos(previousTodos);
      // console.error + alert → 공통 함수로
      handleError(error, "Todo 완료여부 수정에 실패했습니다.");
    }
  }

  // todo 삭제
  async function removeTodo(id: number) {
    if (!id) return;

    // 삭제하기 전 상태 저장
    const previousTodos = todos;
    // 총 개수도 같이 저장 (롤백용)
    const previousTotal = total;

    // 낙관적 업데이트
    setTodos((prevTodos) => prevTodos.filter((todo) => todo.id !== id));
    // 화면의 "총 N개"도 바로 줄여줌 (기존엔 삭제해도 숫자가 그대로였음)
    setTotal((prev) => prev - 1);

    try {
      // const response = 삭제 (unused)
      await apiFetch(`/todo/${id}`, { method: "DELETE" });

      // 페이지의 마지막 1개를 지웠고 첫 페이지가 아니면 → 이전 페이지로
      // (안 그러면 빈 페이지가 남음. page가 바뀌면 useEffect가 알아서 다시 조회)
      if (previousTodos.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        // 다음 페이지의 항목이 한 칸 당겨져 와야 하므로 다시 조회 (9개 → 10개)
        reloadTodos();
      }
    } catch (error) {
      // 롤백
      setTodos(previousTodos);
      setTotal(previousTotal); // 개수도 롤백
      handleError(error, "Todo 삭제에 실패했습니다.");
    }
  }

  // todo 수정
  async function editTodo(id: number) {
    // 공백 제거한 값을 변수로 만들어 검사·화면·전송에 똑같이 사용
    const trimmed = editTitle.trim();
    if (!id || !trimmed) return;

    // 변경하기 전 상태를 저장
    const previousTodos = todos;

    // 낙관적 업데이트
    setTodos((prevTodos) =>
      prevTodos.map((todo) =>
        todo.id === id ? { ...todo, title: trimmed } : todo,
      ),
    );

    // 편집 모드 종료를 요청 "전"으로 옮김
    // 낙관적 업데이트라 화면은 이미 바뀌었으므로, 응답을 기다리는 동안 입력창이 남아 있을 이유가 없음
    setEditingId(null);
    setEditTitle("");

    try {
      // 서버에 변경 요청
      await apiFetch(`/todo`, {
        method: "PATCH",
        body: JSON.stringify({ id, title: trimmed }), // { id: id } → { id } 축약, trimmed 전송
      });
    } catch (error) {
      // 서버 요청 실패 → 이전 상태로 롤백
      setTodos(previousTodos);
      handleError(error, "Todo 제목 수정에 실패했습니다.");
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-[15px] leading-normal text-fg">
      {/* 헤더: 로고 · 검색 · 테마 전환 */}
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[880px] flex-wrap items-center gap-x-5 gap-y-3 px-6 py-3.5">
          <Logo />
          <div className="ml-auto flex flex-[1_1_260px] items-center justify-end gap-2 sm:max-w-[400px]">
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                handleSearch();
              }}
              className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-[10px] border border-line bg-canvas pr-1.5 pl-3"
            >
              <Search
                size={16}
                className="shrink-0 text-muted"
                aria-hidden="true"
              />
              <label htmlFor="searchWord" className="sr-only">
                검색어
              </label>
              <input
                id="searchWord"
                type="search"
                value={searchWord}
                onChange={(e) => setSearchWord(e.target.value)}
                placeholder="할 일 검색"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
              <button
                type="submit"
                className="h-[30px] shrink-0 cursor-pointer rounded-[7px] bg-subtle px-3 text-[13px] font-medium transition-colors hover:bg-line"
              >
                검색
              </button>
            </form>
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              aria-label="로그아웃"
              title="로그아웃" // 마우스를 올리면 툴팁 표시
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-line text-muted transition-colors hover:bg-subtle hover:text-fg"
            >
              <LogOut size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-[880px] flex-col gap-5 px-6 pt-9 pb-16">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-[28px] font-bold tracking-tight">내 할 일</h1>
          <span className="text-sm text-muted">총 {total}개</span>
        </div>

        {/* 할 일 추가 */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addTodo();
          }}
          className="flex gap-2 rounded-[14px] border border-line bg-surface p-1.5 shadow-[0_1px_2px_rgba(20,20,18,0.04)] dark:shadow-none"
        >
          <label htmlFor="todoInput" className="sr-only">
            새 할 일
          </label>
          <input
            id="todoInput"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="할 일을 입력하고 Enter"
            className="h-11 min-w-0 flex-1 bg-transparent px-3 outline-none"
          />
          <button
            type="submit"
            className="flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] bg-accent px-[18px] font-semibold text-on-accent transition-colors hover:bg-accent-hover"
          >
            <Plus size={16} strokeWidth={2.4} aria-hidden="true" />
            추가
          </button>
        </form>

        {/* 필터(데스크톱) · 정렬 — 모바일에서는 정렬만 오른쪽 위에 */}
        <div className="-mb-2 flex flex-wrap items-center justify-end gap-3 sm:mb-0 sm:justify-between">
          <FilterTabs
            variant="segmented"
            value={filter}
            onChange={handleFilter}
            className="hidden sm:flex"
          />
          <label className="flex items-center gap-2 text-sm text-muted">
            <span className="hidden sm:inline">정렬</span>
            <select
              id="sort"
              aria-label="정렬"
              value={sortName}
              onChange={(e) => handleSort(e.target.value)}
              className="h-[38px] cursor-pointer rounded-[10px] border border-line bg-surface px-3 text-sm text-fg"
            >
              <option value="latest">최신순</option>
              <option value="oldest">오래된순</option>
              <option value="titleAsc">제목 오름차순</option>
              <option value="titleDesc">제목 내림차순</option>
            </select>
          </label>
        </div>

        {/* 할 일 목록 */}
        <section
          aria-label="할 일 목록"
          className="overflow-hidden rounded-[14px] border border-line bg-surface shadow-[0_1px_2px_rgba(20,20,18,0.04)] dark:shadow-none"
        >
          {/* 모바일: 필터를 목록 상단에 붙임 */}
          <FilterTabs
            variant="underline"
            value={filter}
            onChange={handleFilter}
            className="sm:hidden"
          />

          {isLoading ? (
            <p className="px-6 py-14 text-center text-sm text-muted">
              불러오는 중...
            </p>
          ) : todos.length === 0 ? (
            <div className="flex flex-col items-center gap-1.5 px-6 py-14 text-center">
              <ListChecks
                size={40}
                strokeWidth={1.6}
                className="text-muted"
                aria-hidden="true"
              />
              <p className="mt-2 font-semibold">표시할 할 일이 없어요</p>
              <p className="text-sm text-muted">
                필터나 검색어를 바꾸거나 새 할 일을 추가해 보세요.
              </p>
            </div>
          ) : (
            <ul>
              {todos.map((todo) => (
                <TodoItem
                  key={todo.id}
                  todo={todo}
                  isEditing={editingId === todo.id}
                  editTitle={editTitle}
                  onEditTitleChange={setEditTitle}
                  onToggle={() => toggleTodo(todo.id)}
                  onStartEdit={() => {
                    setEditingId(todo.id);
                    setEditTitle(todo.title);
                  }}
                  onRemove={() => removeTodo(todo.id)}
                  onSave={() => editTodo(todo.id)}
                  onCancel={() => {
                    setEditingId(null);
                    setEditTitle("");
                  }}
                />
              ))}
            </ul>
          )}
        </section>

        <Pagination
          page={page}
          totalPages={totalPages}
          startPage={startPage}
          endPage={endPage}
          onChange={setPage}
        />
      </main>
    </div>
  );
}
