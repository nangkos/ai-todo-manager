"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SparklesIcon, LogOutIcon, SearchIcon, UserIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { TodoForm } from "@/components/todo/TodoForm";
import { TodoList } from "@/components/todo/TodoList";
import { useAuth } from "@/contexts/auth-context";
import type {
  Todo,
  TodoFormData,
  TodoFilterOptions,
  TodoSortOption,
  TodoPriority,
  TodoStatus,
} from "@/lib/todo-types";

/**
 * Mock 할 일 데이터입니다.
 */
const MOCK_TODOS: Todo[] = [
  {
    id: "1",
    user_id: "user-1",
    title: "프로젝트 기획서 작성",
    description: "다음 주까지 완료해야 하는 프로젝트 기획서를 작성합니다.",
    created_date: new Date().toISOString(),
    due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    priority: "high",
    category: ["업무"],
    completed: false,
    updated_at: new Date().toISOString(),
  },
  {
    id: "2",
    user_id: "user-1",
    title: "운동하기",
    description: "매일 30분씩 운동하는 습관 만들기",
    created_date: new Date().toISOString(),
    due_date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
    priority: "medium",
    category: ["건강"],
    completed: false,
    updated_at: new Date().toISOString(),
  },
  {
    id: "3",
    user_id: "user-1",
    title: "Next.js 학습",
    description: "Next.js 16 App Router에 대해 학습하기",
    created_date: new Date().toISOString(),
    due_date: null,
    priority: "low",
    category: ["학습"],
    completed: true,
    updated_at: new Date().toISOString(),
  },
  {
    id: "4",
    user_id: "user-1",
    title: "팀 회의 준비",
    description: "내일 오전 10시에 팀 회의를 위해 자료 작성하기",
    created_date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    due_date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    priority: "high",
    category: ["업무"],
    completed: false,
    updated_at: new Date().toISOString(),
  },
];

/**
 * 할 일의 진행 상태를 계산하는 함수입니다.
 */
const getTodoStatus = (todo: Todo): TodoStatus => {
  if (todo.completed) {
    return "완료";
  }

  if (todo.due_date) {
    const dueDate = new Date(todo.due_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    dueDate.setHours(0, 0, 0, 0);

    if (dueDate < today) {
      return "지연";
    }
  }

  return "진행중";
};

/**
 * 할 일 목록을 필터링하는 함수입니다.
 */
const filterTodos = (
  todos: Todo[],
  filters: TodoFilterOptions
): Todo[] => {
  return todos.filter((todo) => {
    // 우선순위 필터
    if (filters.priority && filters.priority !== "all") {
      if (todo.priority !== filters.priority) {
        return false;
      }
    }

    // 상태 필터
    if (filters.status && filters.status !== "all") {
      const status = getTodoStatus(todo);
      if (status !== filters.status) {
        return false;
      }
    }

    // 카테고리 필터
    if (filters.category && filters.category !== "all") {
      if (!todo.category.includes(filters.category)) {
        return false;
      }
    }

    // 검색 필터
    if (filters.search && filters.search.trim()) {
      const searchLower = filters.search.toLowerCase();
      const titleMatch = todo.title.toLowerCase().includes(searchLower);
      const descriptionMatch = todo.description
        ?.toLowerCase()
        .includes(searchLower);
      if (!titleMatch && !descriptionMatch) {
        return false;
      }
    }

    return true;
  });
};

/**
 * 할 일 목록을 정렬하는 함수입니다.
 */
const sortTodos = (todos: Todo[], sortOption: TodoSortOption): Todo[] => {
  const sorted = [...todos];

  switch (sortOption) {
    case "priority": {
      const priorityOrder: Record<TodoPriority, number> = {
        high: 3,
        medium: 2,
        low: 1,
      };
      return sorted.sort(
        (a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]
      );
    }
    case "due_date": {
      return sorted.sort((a, b) => {
        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
      });
    }
    case "created_date": {
      return sorted.sort(
        (a, b) =>
          new Date(b.created_date).getTime() -
          new Date(a.created_date).getTime()
      );
    }
    default:
      return sorted;
  }
};

/**
 * 메인 페이지 컴포넌트입니다.
 * 할 일 관리의 메인 화면을 제공합니다.
 * 
 * @returns 메인 페이지를 렌더링하는 JSX 요소
 */
const HomePage = (): React.ReactElement => {
  const router = useRouter();
  const { user, isLoading: authLoading, signOut } = useAuth();
  const [todos, setTodos] = React.useState<Todo[]>(MOCK_TODOS);
  const [editingTodo, setEditingTodo] = React.useState<Todo | null>(null);
  const [filters, setFilters] = React.useState<TodoFilterOptions>({
    priority: "all",
    status: "all",
    category: "all",
    search: "",
  });
  const [sortOption, setSortOption] = React.useState<TodoSortOption>("created_date");
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [isLoggingOut, setIsLoggingOut] = React.useState<boolean>(false);
  const [logoutError, setLogoutError] = React.useState<string | null>(null);

  /**
   * 로그인하지 않은 사용자가 메인 페이지에 접근하면 로그인 페이지로 리다이렉트
   */
  React.useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  // 필터링 및 정렬된 할 일 목록
  const filteredAndSortedTodos = React.useMemo(() => {
    const filtered = filterTodos(todos, filters);
    return sortTodos(filtered, sortOption);
  }, [todos, filters, sortOption]);

  /**
   * 할 일을 추가하는 핸들러입니다.
   */
  const handleAddTodo = async (data: TodoFormData): Promise<void> => {
    try {
      setIsLoading(true);
      const newTodo: Todo = {
        id: `todo-${Date.now()}`,
        user_id: "user-1",
        title: data.title,
        description: data.description || null,
        created_date: new Date().toISOString(),
        due_date: data.due_date || null,
        priority: data.priority,
        category: data.category,
        completed: false,
        updated_at: new Date().toISOString(),
      };
      setTodos((prev) => [newTodo, ...prev]);
      setEditingTodo(null);
    } catch (err) {
      console.error("Add todo error:", err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 할 일을 수정하는 핸들러입니다.
   */
  const handleUpdateTodo = async (data: TodoFormData): Promise<void> => {
    if (!editingTodo) return;

    try {
      setIsLoading(true);
      setTodos((prev) =>
        prev.map((todo) =>
          todo.id === editingTodo.id
            ? {
                ...todo,
                title: data.title,
                description: data.description || null,
                due_date: data.due_date || null,
                priority: data.priority,
                category: data.category,
                updated_at: new Date().toISOString(),
              }
            : todo
        )
      );
      setEditingTodo(null);
    } catch (err) {
      console.error("Update todo error:", err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 할 일 완료 상태를 토글하는 핸들러입니다.
   */
  const handleToggleComplete = async (id: string): Promise<void> => {
    try {
      setIsLoading(true);
      setTodos((prev) =>
        prev.map((todo) =>
          todo.id === id
            ? {
                ...todo,
                completed: !todo.completed,
                updated_at: new Date().toISOString(),
              }
            : todo
        )
      );
    } catch (err) {
      console.error("Toggle complete error:", err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 할 일을 삭제하는 핸들러입니다.
   */
  const handleDeleteTodo = async (id: string): Promise<void> => {
    try {
      setIsLoading(true);
      setTodos((prev) => prev.filter((todo) => todo.id !== id));
      if (editingTodo?.id === id) {
        setEditingTodo(null);
      }
    } catch (err) {
      console.error("Delete todo error:", err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 할 일을 편집하는 핸들러입니다.
   */
  const handleEditTodo = (todo: Todo): void => {
    setEditingTodo(todo);
  };

  /**
   * 폼 제출 핸들러입니다.
   */
  const handleFormSubmit = async (data: TodoFormData): Promise<void> => {
    if (editingTodo) {
      await handleUpdateTodo(data);
    } else {
      await handleAddTodo(data);
    }
  };

  /**
   * 폼 취소 핸들러입니다.
   */
  const handleFormCancel = (): void => {
    setEditingTodo(null);
  };

  /**
   * 로그아웃 핸들러입니다.
   */
  const handleLogout = async (): Promise<void> => {
    try {
      setIsLoggingOut(true);
      setLogoutError(null);

      await signOut();
      // signOut 함수가 이미 로그인 페이지로 리다이렉트하므로 추가 작업 불필요
    } catch (err) {
      setLogoutError("로그아웃 중 예기치 않은 오류가 발생했습니다.");
      console.error("Logout error:", err);
    } finally {
      setIsLoggingOut(false);
    }
  };

  /**
   * 검색어 변경 핸들러입니다.
   */
  const handleSearchChange = (value: string): void => {
    setFilters((prev) => ({ ...prev, search: value }));
  };

  /**
   * 필터 변경 핸들러입니다.
   */
  const handleFilterChange = (
    key: keyof TodoFilterOptions,
    value: string
  ): void => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  /**
   * 정렬 옵션 변경 핸들러입니다.
   */
  const handleSortChange = (value: TodoSortOption): void => {
    setSortOption(value);
  };

  // 인증 상태 확인 중이거나 로그인되지 않은 경우 로딩 표시
  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-lg bg-primary flex items-center justify-center">
              <SparklesIcon className="size-4 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold">AI 할 일 관리</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Avatar>
                <AvatarFallback>
                  {user.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="hidden md:block">
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>
            {logoutError && (
              <div className="text-xs text-destructive">{logoutError}</div>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              <LogOutIcon className="mr-2 size-4" />
              <span className="hidden sm:inline">
                {isLoggingOut ? "로그아웃 중..." : "로그아웃"}
              </span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {/* Toolbar */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            {/* 검색 입력창 */}
            <div className="relative flex-1 max-w-md">
              <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder="할 일 검색..."
                value={filters.search || ""}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* 필터 및 정렬 */}
            <div className="flex flex-wrap items-center gap-2">
              {/* 상태 필터 */}
              <Select
                value={filters.status || "all"}
                onValueChange={(value) =>
                  handleFilterChange("status", value)
                }
              >
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="상태" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">전체 상태</SelectItem>
                  <SelectItem value="진행중">진행중</SelectItem>
                  <SelectItem value="완료">완료</SelectItem>
                  <SelectItem value="지연">지연</SelectItem>
                </SelectContent>
              </Select>

              {/* 우선순위 필터 */}
              <Select
                value={filters.priority || "all"}
                onValueChange={(value) =>
                  handleFilterChange("priority", value)
                }
              >
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="우선순위" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">전체 우선순위</SelectItem>
                  <SelectItem value="high">높음</SelectItem>
                  <SelectItem value="medium">중간</SelectItem>
                  <SelectItem value="low">낮음</SelectItem>
                </SelectContent>
              </Select>

              {/* 정렬 기준 */}
              <Select
                value={sortOption}
                onValueChange={(value) =>
                  handleSortChange(value as TodoSortOption)
                }
              >
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="정렬" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="priority">우선순위순</SelectItem>
                  <SelectItem value="due_date">마감일순</SelectItem>
                  <SelectItem value="created_date">생성일순</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <Separator className="mb-6" />

        {/* Main Area */}
        <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
          {/* 좌측: TodoForm */}
          <div className="lg:sticky lg:top-20 lg:h-fit">
            <div className="rounded-lg border bg-card p-6">
              <h2 className="mb-4 text-lg font-semibold">
                {editingTodo ? "할 일 수정" : "새 할 일 추가"}
              </h2>
              <TodoForm
                todo={editingTodo}
                onSubmit={handleFormSubmit}
                onCancel={editingTodo ? handleFormCancel : undefined}
                isLoading={isLoading}
              />
            </div>
          </div>

          {/* 우측: TodoList */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                할 일 목록 ({filteredAndSortedTodos.length})
              </h2>
            </div>
            <TodoList
              todos={filteredAndSortedTodos}
              onToggleComplete={handleToggleComplete}
              onDelete={handleDeleteTodo}
              onEdit={handleEditTodo}
              isLoading={isLoading}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default HomePage;
