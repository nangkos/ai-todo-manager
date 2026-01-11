/**
 * 할 일 관련 타입 정의 파일입니다.
 */

/**
 * 할 일 우선순위 타입입니다.
 */
export type TodoPriority = 'high' | 'medium' | 'low';

/**
 * 할 일 진행 상태 타입입니다.
 */
export type TodoStatus = '진행중' | '완료' | '지연';

/**
 * 할 일 인터페이스입니다.
 */
export interface Todo {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  created_date: string;
  due_date: string | null;
  priority: TodoPriority;
  category: string[];
  completed: boolean;
  updated_at: string;
}

/**
 * 할 일 생성 폼 데이터 인터페이스입니다.
 */
export interface TodoFormData {
  title: string;
  description?: string;
  due_date?: string;
  priority: TodoPriority;
  category: string[];
}

/**
 * 할 일 필터 옵션 인터페이스입니다.
 */
export interface TodoFilterOptions {
  priority?: TodoPriority | 'all';
  category?: string | 'all';
  status?: TodoStatus | 'all';
  search?: string;
}

/**
 * 할 일 정렬 옵션 타입입니다.
 */
export type TodoSortOption = 'priority' | 'due_date' | 'created_date' | 'title';
