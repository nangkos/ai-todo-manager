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
import { createClient } from "@/lib/supabase/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { Database } from "@/lib/supabase/types";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Todo,
  TodoFormData,
  TodoFilterOptions,
  TodoSortOption,
  TodoPriority,
  TodoStatus,
} from "@/lib/todo-types";

/**
 * Supabase todos 테이블의 Row 타입입니다.
 */
type TodoRow = Database["public"]["Tables"]["todos"]["Row"];

/**
 * Supabase todos 테이블의 Insert 타입입니다.
 */
type TodoInsert = Database["public"]["Tables"]["todos"]["Insert"];

/**
 * Supabase todos 테이블의 Update 타입입니다.
 */
type TodoUpdate = Database["public"]["Tables"]["todos"]["Update"];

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
    case "title": {
      return sorted.sort((a, b) => a.title.localeCompare(b.title, "ko"));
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
  const [todos, setTodos] = React.useState<Todo[]>([]);
  const [editingTodo, setEditingTodo] = React.useState<Todo | null>(null);
  const [filters, setFilters] = React.useState<TodoFilterOptions>({
    priority: "all",
    status: "all",
    category: "all",
    search: "",
  });
  const [sortOption, setSortOption] = React.useState<TodoSortOption>("created_date");
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [isLoadingTodos, setIsLoadingTodos] = React.useState<boolean>(true);
  const [isLoggingOut, setIsLoggingOut] = React.useState<boolean>(false);
  const [logoutError, setLogoutError] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  /**
   * 로그인하지 않은 사용자가 메인 페이지에 접근하면 로그인 페이지로 리다이렉트
   */
  React.useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  /**
   * 할 일 목록을 조회하는 함수입니다.
   */
  const fetchTodos = React.useCallback(async (): Promise<void> => {
    if (!user) return;

    try {
      setIsLoadingTodos(true);
      setError(null);

      const supabase = createClient();
      const { data: todosData, error: fetchError } = await supabase
        .from("todos")
        .select("*")
        .eq("user_id", user.id)
        .order("created_date", { ascending: false })
        .returns<TodoRow[]>();

      if (fetchError) {
        throw fetchError;
      }

      if (todosData) {
        // Supabase에서 가져온 데이터를 Todo 타입으로 변환
        const convertedTodos: Todo[] = todosData.map(
          (todo: TodoRow): Todo => ({
            id: todo.id,
            user_id: todo.user_id,
            title: todo.title,
            description: todo.description,
            created_date: todo.created_date,
            due_date: todo.due_date,
            priority: todo.priority,
            category: todo.category || [],
            completed: todo.completed,
            updated_at: todo.updated_at,
          })
        );

        setTodos(convertedTodos);
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "할 일 목록을 불러오는 중 오류가 발생했습니다.";
      setError(errorMessage);
      console.error("Fetch todos error:", err);
    } finally {
      setIsLoadingTodos(false);
    }
  }, [user]);

  /**
   * 사용자 정보가 로드되면 할 일 목록을 조회합니다.
   */
  React.useEffect(() => {
    if (user) {
      fetchTodos();
    }
  }, [user, fetchTodos]);

  // 필터링 및 정렬된 할 일 목록
  const filteredAndSortedTodos = React.useMemo(() => {
    const filtered = filterTodos(todos, filters);
    return sortTodos(filtered, sortOption);
  }, [todos, filters, sortOption]);

  /**
   * 할 일을 추가하는 핸들러입니다.
   */
  const handleAddTodo = async (data: TodoFormData): Promise<void> => {
    if (!user) {
      throw new Error("로그인이 필요합니다.");
    }

    try {
      setIsLoading(true);
      setError(null);

      const supabase = createClient();
      const insertData: TodoInsert = {
        user_id: user.id,
        title: data.title,
        description: data.description || null,
        due_date: data.due_date || null,
        priority: data.priority,
        category: data.category,
        completed: false,
      };
      // @ts-ignore - Supabase 타입 추론 문제로 인한 임시 처리
      // @ts-ignore - Supabase 타입 추론 문제로 인한 임시 처리
      const { data: newTodo, error: insertError } = await supabase
        .from("todos")
        // @ts-ignore
        .insert(insertData)
        .select()
        .single();

      if (insertError) {
        throw insertError;
      }

      if (newTodo) {
        // 목록을 다시 조회하여 최신 상태 반영
        await fetchTodos();
        setEditingTodo(null);
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "할 일을 추가하는 중 오류가 발생했습니다.";
      setError(errorMessage);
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
    if (!editingTodo || !user) {
      throw new Error("수정할 할 일이 없거나 로그인이 필요합니다.");
    }

    // 본인 소유 확인
    if (editingTodo.user_id !== user.id) {
      throw new Error("본인의 할 일만 수정할 수 있습니다.");
    }

    try {
      setIsLoading(true);
      setError(null);

      const supabase = createClient();
      const updateData: TodoUpdate = {
        title: data.title,
        description: data.description || null,
        due_date: data.due_date || null,
        priority: data.priority,
        category: data.category,
        updated_at: new Date().toISOString(),
      };
      // @ts-ignore - Supabase 타입 추론 문제로 인한 임시 처리
      const { error: updateError } = await supabase
        .from("todos")
        // @ts-ignore
        .update(updateData)
        .eq("id", editingTodo.id)
        .eq("user_id", user.id); // 본인 소유 확인

      if (updateError) {
        throw updateError;
      }

      // 목록을 다시 조회하여 최신 상태 반영
      await fetchTodos();
      setEditingTodo(null);
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "할 일을 수정하는 중 오류가 발생했습니다.";
      setError(errorMessage);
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
    if (!user) {
      throw new Error("로그인이 필요합니다.");
    }

    const todo = todos.find((t) => t.id === id);
    if (!todo) {
      throw new Error("할 일을 찾을 수 없습니다.");
    }

    // 본인 소유 확인
    if (todo.user_id !== user.id) {
      throw new Error("본인의 할 일만 수정할 수 있습니다.");
    }

    try {
      setIsLoading(true);
      setError(null);

      const supabase = createClient();
      const updateData: TodoUpdate = {
        completed: !todo.completed,
        updated_at: new Date().toISOString(),
      };
      // @ts-ignore - Supabase 타입 추론 문제로 인한 임시 처리
      const { error: updateError } = await supabase
        .from("todos")
        // @ts-ignore
        .update(updateData)
        .eq("id", id)
        .eq("user_id", user.id); // 본인 소유 확인

      if (updateError) {
        throw updateError;
      }

      // 목록을 다시 조회하여 최신 상태 반영
      await fetchTodos();
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "완료 상태를 변경하는 중 오류가 발생했습니다.";
      setError(errorMessage);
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
    if (!user) {
      throw new Error("로그인이 필요합니다.");
    }

    const todo = todos.find((t) => t.id === id);
    if (!todo) {
      throw new Error("할 일을 찾을 수 없습니다.");
    }

    // 본인 소유 확인
    if (todo.user_id !== user.id) {
      throw new Error("본인의 할 일만 삭제할 수 있습니다.");
    }

    // 삭제 확인
    if (!confirm("정말 이 할 일을 삭제하시겠습니까?")) {
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const supabase = createClient();
      const { error: deleteError } = await supabase
        .from("todos")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id); // 본인 소유 확인

      if (deleteError) {
        throw deleteError;
      }

      // 편집 중인 할 일이 삭제된 경우 편집 모드 해제
      if (editingTodo?.id === id) {
        setEditingTodo(null);
      }

      // 목록을 다시 조회하여 최신 상태 반영
      await fetchTodos();
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "할 일을 삭제하는 중 오류가 발생했습니다.";
      setError(errorMessage);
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
                  <SelectItem value="title">제목순</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <Separator className="mb-6" />

        {/* 오류 메시지 */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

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
              isLoading={isLoading || isLoadingTodos}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default HomePage;
