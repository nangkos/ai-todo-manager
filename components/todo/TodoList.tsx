"use client";

import * as React from "react";
import { TodoCard } from "./TodoCard";
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { Todo } from "@/lib/todo-types";

/**
 * TodoList 컴포넌트의 Props 인터페이스입니다.
 */
interface TodoListProps {
  /**
   * 표시할 할 일 목록입니다.
   */
  todos: Todo[];
  /**
   * 할 일 완료 상태를 토글하는 콜백 함수입니다.
   */
  onToggleComplete: (id: string) => Promise<void>;
  /**
   * 할 일을 삭제하는 콜백 함수입니다.
   */
  onDelete: (id: string) => Promise<void>;
  /**
   * 할 일을 편집하는 콜백 함수입니다.
   */
  onEdit?: (todo: Todo) => void;
  /**
   * 로딩 상태 여부입니다.
   */
  isLoading?: boolean;
  /**
   * 오류 메시지입니다.
   */
  error?: string | null;
}

/**
 * 할 일 목록을 렌더링하는 컴포넌트입니다.
 * 
 * @param props - TodoList 컴포넌트의 Props
 * @returns 할 일 목록을 렌더링하는 JSX 요소
 */
const TodoList = ({
  todos,
  onToggleComplete,
  onDelete,
  onEdit,
  isLoading = false,
  error = null,
}: TodoListProps): React.ReactElement => {
  // 로딩 상태 UI
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex flex-col items-center gap-4">
          <Spinner className="size-8" />
          <p className="text-sm text-muted-foreground">할 일을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  // 오류 상태 UI
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  // 빈 상태 UI
  if (todos.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>할 일이 없습니다</EmptyTitle>
          <EmptyDescription>새로운 할 일을 추가해보세요.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  // 할 일 목록 렌더링
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {todos.map((todo) => (
        <TodoCard
          key={todo.id}
          todo={todo}
          onToggleComplete={onToggleComplete}
          onDelete={onDelete}
          onEdit={onEdit}
          isLoading={isLoading}
        />
      ))}
    </div>
  );
};

export { TodoList };
