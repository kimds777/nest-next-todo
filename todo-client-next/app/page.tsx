"use client";

import { useEffect, useState } from "react";
import { ListChecks, Plus, Search } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FilterTabs, type Filter } from "@/components/FilterTabs";
import { TodoItem, type Todo } from "@/components/TodoItem";
import { Pagination } from "@/components/Pagination";

export default function Home() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";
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

  const limit = 10;
  const totalPages = Math.ceil(total / limit);
  const maxPageButtons = 5;

  // 화면에 보여줄 페이지 번호의 시작
  const startPage =
    Math.floor((page - 1) / maxPageButtons) * maxPageButtons + 1;

  // 화면에 보여줄 페이지 번호의 마지막
  const endPage = Math.min(startPage + maxPageButtons - 1, totalPages);

  // todo 목록 조회
  // todo 완료, 미완료 조회
  const fetchTodos = async () => {
    const sortMap = {
      latest: { sort: "createdAt", order: "DESC" },
      oldest: { sort: "createdAt", order: "ASC" },
      titleAsc: { sort: "title", order: "ASC" },
      titleDesc: { sort: "title", order: "DESC" },
    } as const;
    const { sort, order } = sortMap[sortName as keyof typeof sortMap];

    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      sort,
      order,
    });

    if (filter !== "all") params.set("completed", filter);
    if (appliedSearch) params.set("searchWord", appliedSearch);

    const url = `${API_URL}/todo?${params.toString()}`;

    const res = await fetch(url);
    const result = await res.json();

    setTodos(result.data);
    console.log("실패원인 파악 ==>" + result.data);
    setTotal(result.total);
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
    if (!title) return;

    await fetch(`${API_URL}/todo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });

    setTitle("");
    fetchTodos();
  };

  useEffect(() => {
    fetchTodos();
  }, [page, filter, sortName, appliedSearch]);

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
      // 서버에 변경 요청
      const response = await fetch(`${API_URL}/todo/` + id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      });

      // HTTP 요청 자체가 실패한 경우
      if (!response.ok) {
        throw new Error("Todo 완료여부 수정 실패");
      }
    } catch (error) {
      // 서버 요청 실패 → 이전 상태로 롤백
      setTodos(previousTodos);

      console.error("Todo 완료여부 수정 실패:", error);
      alert("Todo 완료여부 수정에 실패했습니다.");
    }
  }

  // todo 삭제
  async function removeTodo(id: number) {
    if (!id) return;

    // 삭제하기 전 상태 저장
    const previousTodos = todos;

    // 낙관적 업데이트
    setTodos((prevTodos) => prevTodos.filter((todo) => todo.id !== id));

    try {
      const response = await fetch(`${API_URL}/todo/` + id, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });

      // HTTP 에러 처리
      if (!response.ok) {
        throw new Error("Todo 삭제 실패");
      }
    } catch (error) {
      console.error("Todo 삭제 실패:", error);

      // 롤백
      setTodos(previousTodos);

      alert("Todo 삭제에 실패했습니다.");
    }
  }

  // todo 수정
  async function editTodo(id: number) {
    if (!id || !editTitle.trim()) return;

    // 변경하기 전 상태를 저장
    const previousTodos = todos;

    // 낙관적 업데이트
    setTodos((prevTodos) =>
      prevTodos.map((todo) =>
        todo.id === id ? { ...todo, title: editTitle } : todo,
      ),
    );

    try {
      // 서버에 변경 요청
      const response = await fetch(`${API_URL}/todo/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: id, title: editTitle }),
      });

      // HTTP 요청 자체가 실패한 경우
      if (!response.ok) {
        throw new Error("Todo 제목 수정 실패");
      }
    } catch (error) {
      // 서버 요청 실패 → 이전 상태로 롤백
      setTodos(previousTodos);

      console.error("Todo 제목 수정 실패:", error);
      alert("Todo 제목 수정에 실패했습니다.");
    }

    setEditingId(null);
    setEditTitle("");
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

          {todos.length === 0 ? (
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
