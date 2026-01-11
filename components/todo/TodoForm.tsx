"use client";

import * as React from "react";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import type { Todo, TodoFormData, TodoPriority } from "@/lib/todo-types";

/**
 * TodoForm 컴포넌트의 Props 인터페이스입니다.
 */
interface TodoFormProps {
  /**
   * 편집할 할 일 객체입니다. 제공되면 편집 모드로 동작합니다.
   */
  todo?: Todo | null;
  /**
   * 폼 제출 핸들러입니다.
   */
  onSubmit: (data: TodoFormData) => Promise<void>;
  /**
   * 폼 취소 핸들러입니다.
   */
  onCancel?: () => void;
  /**
   * 로딩 상태 여부입니다.
   */
  isLoading?: boolean;
}

/**
 * 기본 카테고리 목록입니다.
 */
const DEFAULT_CATEGORIES = ['업무', '개인', '학습', '건강', '기타'];

/**
 * 할 일 추가/편집 폼 컴포넌트입니다.
 * 
 * @param props - TodoForm 컴포넌트의 Props
 * @returns 할 일 폼을 렌더링하는 JSX 요소
 */
const TodoForm = ({
  todo,
  onSubmit,
  onCancel,
  isLoading = false,
}: TodoFormProps): React.ReactElement => {
  const [formData, setFormData] = React.useState<TodoFormData>({
    title: todo?.title || '',
    description: todo?.description || '',
    due_date: todo?.due_date ? format(new Date(todo.due_date), 'yyyy-MM-dd') : '',
    priority: todo?.priority || 'medium',
    category: todo?.category || [],
  });

  const [error, setError] = React.useState<string | null>(null);
  const [selectedCategories, setSelectedCategories] = React.useState<string[]>(
    todo?.category || []
  );
  const [datePickerOpen, setDatePickerOpen] = React.useState<boolean>(false);

  /**
   * 폼 필드 값을 업데이트하는 핸들러입니다.
   */
  const handleChange = (
    field: keyof TodoFormData,
    value: string | TodoPriority
  ): void => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    setError(null);
  };

  /**
   * 카테고리 선택을 토글하는 핸들러입니다.
   */
  const handleCategoryToggle = (category: string): void => {
    setSelectedCategories((prev) => {
      const newCategories = prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category];
      
      setFormData((current) => ({
        ...current,
        category: newCategories,
      }));
      
      return newCategories;
    });
  };

  /**
   * 날짜 선택 핸들러입니다.
   */
  const handleDateSelect = (date: Date | undefined): void => {
    if (date) {
      // 날짜를 yyyy-MM-dd 형식으로 변환 (시간대 문제 방지를 위해 로컬 시간 사용)
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const formattedDate = `${year}-${month}-${day}`;
      
      setFormData((prev) => ({
        ...prev,
        due_date: formattedDate,
      }));
      setDatePickerOpen(false);
    } else {
      // 날짜가 undefined인 경우 (선택 해제)
      setFormData((prev) => ({
        ...prev,
        due_date: '',
      }));
    }
  };

  /**
   * 폼 제출 핸들러입니다.
   */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError(null);

    // 제목 필수 검증
    if (!formData.title.trim()) {
      setError('할 일 제목을 입력해주세요.');
      return;
    }

    try {
      await onSubmit({
        ...formData,
        category: selectedCategories,
      });
    } catch (err) {
      setError('할 일 저장 중 오류가 발생했습니다.');
      console.error('Todo form submit error:', err);
    }
  };

  /**
   * 선택된 날짜를 Date 객체로 변환합니다.
   * yyyy-MM-dd 형식의 문자열을 Date 객체로 변환합니다.
   */
  const selectedDate = React.useMemo(() => {
    if (!formData.due_date) {
      return undefined;
    }
    
    try {
      // yyyy-MM-dd 형식을 Date 객체로 변환 (로컬 시간대 사용)
      const [year, month, day] = formData.due_date.split('-').map(Number);
      if (year && month && day) {
        return new Date(year, month - 1, day);
      }
      return undefined;
    } catch (err) {
      console.error('Date parsing error:', err);
      return undefined;
    }
  }, [formData.due_date]);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 제목 입력 */}
      <div className="space-y-2">
        <Label htmlFor="title">
          제목 <span className="text-destructive">*</span>
        </Label>
        <Input
          id="title"
          type="text"
          placeholder="할 일 제목을 입력하세요"
          value={formData.title}
          onChange={(e) => handleChange('title', e.target.value)}
          disabled={isLoading}
          required
        />
      </div>

      {/* 설명 입력 */}
      <div className="space-y-2">
        <Label htmlFor="description">설명</Label>
        <Textarea
          id="description"
          placeholder="할 일에 대한 상세 설명을 입력하세요 (선택사항)"
          value={formData.description || ''}
          onChange={(e) => handleChange('description', e.target.value)}
          disabled={isLoading}
          rows={4}
        />
      </div>

      {/* 우선순위 선택 */}
      <div className="space-y-2">
        <Label htmlFor="priority">우선순위</Label>
        <Select
          value={formData.priority}
          onValueChange={(value) => handleChange('priority', value as TodoPriority)}
          disabled={isLoading}
        >
          <SelectTrigger id="priority" className="w-full">
            <SelectValue placeholder="우선순위를 선택하세요" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="high">높음</SelectItem>
            <SelectItem value="medium">중간</SelectItem>
            <SelectItem value="low">낮음</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* 마감일 선택 */}
      <div className="space-y-2">
        <Label>마감일</Label>
        <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className={cn(
                "w-full justify-start text-left font-normal",
                !selectedDate && "text-muted-foreground"
              )}
              disabled={isLoading}
            >
              <CalendarIcon className="mr-2 size-4" />
              {selectedDate ? (
                format(selectedDate, "yyyy년 MM월 dd일", { locale: ko })
              ) : (
                <span>마감일을 선택하세요</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={handleDateSelect}
              disabled={(date) => {
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const compareDate = new Date(date);
                compareDate.setHours(0, 0, 0, 0);
                return compareDate < today;
              }}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* 카테고리 선택 */}
      <div className="space-y-2">
        <Label>카테고리</Label>
        <div className="flex flex-wrap gap-3">
          {DEFAULT_CATEGORIES.map((category) => (
            <div key={category} className="flex items-center space-x-2">
              <Checkbox
                id={`category-${category}`}
                checked={selectedCategories.includes(category)}
                onCheckedChange={() => handleCategoryToggle(category)}
                disabled={isLoading}
              />
              <Label
                htmlFor={`category-${category}`}
                className="text-sm font-normal cursor-pointer"
              >
                {category}
              </Label>
            </div>
          ))}
        </div>
      </div>

      {/* 오류 메시지 */}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* 폼 액션 버튼 */}
      <div className="flex items-center justify-end gap-3">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isLoading}
          >
            취소
          </Button>
        )}
        <Button type="submit" disabled={isLoading}>
          {isLoading ? (
            <>
              <Spinner className="mr-2 size-4" />
              {todo ? '수정 중...' : '저장 중...'}
            </>
          ) : (
            todo ? '수정하기' : '추가하기'
          )}
        </Button>
      </div>
    </form>
  );
};

export { TodoForm };
