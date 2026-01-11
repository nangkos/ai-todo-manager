"use client";

import * as React from "react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { CalendarIcon, Trash2Icon, EditIcon } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Todo, TodoPriority } from "@/lib/todo-types";

/**
 * TodoCard 컴포넌트의 Props 인터페이스입니다.
 */
interface TodoCardProps {
  /**
   * 표시할 할 일 객체입니다.
   */
  todo: Todo;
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
}

/**
 * 우선순위에 따른 배지 스타일을 반환하는 함수입니다.
 * 
 * @param priority - 할 일 우선순위
 * @returns 우선순위에 맞는 CSS 클래스명
 */
const getPriorityBadgeClass = (priority: TodoPriority): string => {
  switch (priority) {
    case 'high':
      return 'bg-[var(--priority-high)] text-white border-[var(--priority-high)]';
    case 'medium':
      return 'bg-[var(--priority-medium)] text-white border-[var(--priority-medium)]';
    case 'low':
      return 'bg-[var(--priority-low)] text-white border-[var(--priority-low)]';
    default:
      return '';
  }
};

/**
 * 우선순위 한글 표시명을 반환하는 함수입니다.
 * 
 * @param priority - 할 일 우선순위
 * @returns 우선순위 한글 표시명
 */
const getPriorityLabel = (priority: TodoPriority): string => {
  switch (priority) {
    case 'high':
      return '높음';
    case 'medium':
      return '중간';
    case 'low':
      return '낮음';
    default:
      return priority;
  }
};

/**
 * 할 일의 진행 상태를 계산하는 함수입니다.
 * 
 * @param todo - 할 일 객체
 * @returns 진행 상태 ('진행중' | '완료' | '지연')
 */
const getTodoStatus = (todo: Todo): '진행중' | '완료' | '지연' => {
  if (todo.completed) {
    return '완료';
  }
  
  if (todo.due_date) {
    const dueDate = new Date(todo.due_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    dueDate.setHours(0, 0, 0, 0);
    
    if (dueDate < today) {
      return '지연';
    }
  }
  
  return '진행중';
};

/**
 * 개별 할 일을 표시하는 카드 컴포넌트입니다.
 * 
 * @param props - TodoCard 컴포넌트의 Props
 * @returns 할 일 카드를 렌더링하는 JSX 요소
 */
const TodoCard = ({
  todo,
  onToggleComplete,
  onDelete,
  onEdit,
  isLoading = false,
}: TodoCardProps): React.ReactElement => {
  const [isProcessing, setIsProcessing] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  const status = getTodoStatus(todo);
  const isOverdue = status === '지연';
  const isCompleted = todo.completed;

  /**
   * 할 일 완료 상태를 토글하는 핸들러입니다.
   */
  const handleToggleComplete = async (): Promise<void> => {
    try {
      setIsProcessing(true);
      setError(null);
      await onToggleComplete(todo.id);
    } catch (err) {
      setError('완료 상태 변경 중 오류가 발생했습니다.');
      console.error('Todo toggle complete error:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * 할 일을 삭제하는 핸들러입니다.
   * 삭제 확인은 상위 컴포넌트에서 처리합니다.
   */
  const handleDelete = async (): Promise<void> => {
    try {
      setIsProcessing(true);
      setError(null);
      await onDelete(todo.id);
    } catch (err) {
      setError('할 일 삭제 중 오류가 발생했습니다.');
      console.error('Todo delete error:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * 할 일을 편집하는 핸들러입니다.
   */
  const handleEdit = (): void => {
    if (onEdit) {
      onEdit(todo);
    }
  };

  return (
    <Card
      className={cn(
        "transition-all hover:shadow-md",
        isCompleted && "opacity-75",
        isOverdue && !isCompleted && "border-priority-high border-2"
      )}
    >
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1">
            <Checkbox
              checked={isCompleted}
              onCheckedChange={handleToggleComplete}
              disabled={isProcessing || isLoading}
              className="mt-1"
            />
            <div className="flex-1 min-w-0">
              <CardTitle
                className={cn(
                  "text-lg font-semibold",
                  isCompleted && "line-through text-muted-foreground"
                )}
              >
                {todo.title}
              </CardTitle>
              {todo.description && (
                <CardDescription className="mt-2 line-clamp-2">
                  {todo.description}
                </CardDescription>
              )}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="flex flex-wrap items-center gap-2">
          <Badge className={getPriorityBadgeClass(todo.priority)}>
            {getPriorityLabel(todo.priority)}
          </Badge>
          
          {todo.category.length > 0 && (
            <>
              {todo.category.map((cat) => (
                <Badge key={cat} variant="outline">
                  {cat}
                </Badge>
              ))}
            </>
          )}

          {isOverdue && !isCompleted && (
            <Badge variant="destructive">지연</Badge>
          )}

          {isCompleted && (
            <Badge className="bg-success text-white border-success">
              완료
            </Badge>
          )}
        </div>

        {todo.due_date && (
          <div className="flex items-center gap-2 mt-4 text-sm text-muted-foreground">
            <CalendarIcon className="size-4" />
            <span>
              {format(new Date(todo.due_date), "yyyy년 MM월 dd일", {
                locale: ko,
              })}
            </span>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-md bg-destructive/10 text-destructive text-sm">
            {error}
          </div>
        )}
      </CardContent>

      <CardFooter className="flex items-center justify-end gap-2">
        {onEdit && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleEdit}
            disabled={isProcessing || isLoading}
          >
            <EditIcon className="size-4" />
            <span className="sr-only">편집</span>
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDelete}
          disabled={isProcessing || isLoading}
          className="text-destructive hover:text-destructive"
        >
          <Trash2Icon className="size-4" />
          <span className="sr-only">삭제</span>
        </Button>
      </CardFooter>
    </Card>
  );
};

export { TodoCard };
