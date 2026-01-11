-- ============================================
-- AI 할 일 관리 서비스 - Supabase 스키마
-- ============================================

-- ============================================
-- 1. 사용자 프로필 테이블 (public.users)
-- ============================================

-- 사용자 프로필 테이블 생성
-- auth.users와 1:1 관계로 연결
CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  name text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- updated_at 자동 업데이트를 위한 트리거 함수
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- users 테이블의 updated_at 트리거
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- auth.users에 새 사용자가 생성될 때 public.users에 프로필 자동 생성
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- auth.users에 트리거 연결
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- 2. 할 일 테이블 (public.todos)
-- ============================================

-- 할 일 테이블 생성
CREATE TABLE IF NOT EXISTS public.todos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  created_date timestamp with time zone DEFAULT now(),
  due_date timestamp with time zone,
  priority text NOT NULL CHECK (priority IN ('high', 'medium', 'low')) DEFAULT 'medium',
  category text[] DEFAULT ARRAY[]::text[],
  completed boolean DEFAULT false,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT todos_title_length CHECK (char_length(title) <= 100),
  CONSTRAINT todos_description_length CHECK (char_length(description) <= 500)
);

-- todos 테이블의 updated_at 트리거
CREATE TRIGGER update_todos_updated_at
  BEFORE UPDATE ON public.todos
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 인덱스 생성 (성능 최적화)
CREATE INDEX IF NOT EXISTS idx_todos_user_id ON public.todos(user_id);
CREATE INDEX IF NOT EXISTS idx_todos_completed ON public.todos(completed);
CREATE INDEX IF NOT EXISTS idx_todos_due_date ON public.todos(due_date);
CREATE INDEX IF NOT EXISTS idx_todos_priority ON public.todos(priority);
CREATE INDEX IF NOT EXISTS idx_todos_created_date ON public.todos(created_date DESC);

-- ============================================
-- 3. Row Level Security (RLS) 활성화
-- ============================================

-- users 테이블 RLS 활성화
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- todos 테이블 RLS 활성화
ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 4. RLS 정책 - users 테이블
-- ============================================

-- users 테이블: 소유자만 자신의 프로필 조회 가능
CREATE POLICY "Users can view own profile"
  ON public.users
  FOR SELECT
  USING (auth.uid() = id);

-- users 테이블: 소유자만 자신의 프로필 수정 가능
CREATE POLICY "Users can update own profile"
  ON public.users
  FOR UPDATE
  USING (auth.uid() = id);

-- users 테이블: 소유자만 자신의 프로필 삽입 가능 (트리거로 자동 생성되지만 정책 필요)
CREATE POLICY "Users can insert own profile"
  ON public.users
  FOR INSERT
  WITH CHECK (auth.uid() = id);

-- ============================================
-- 5. RLS 정책 - todos 테이블
-- ============================================

-- todos 테이블: 소유자만 자신의 할 일 조회 가능
CREATE POLICY "Users can view own todos"
  ON public.todos
  FOR SELECT
  USING (auth.uid() = user_id);

-- todos 테이블: 소유자만 자신의 할 일 생성 가능
CREATE POLICY "Users can insert own todos"
  ON public.todos
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- todos 테이블: 소유자만 자신의 할 일 수정 가능
CREATE POLICY "Users can update own todos"
  ON public.todos
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- todos 테이블: 소유자만 자신의 할 일 삭제 가능
CREATE POLICY "Users can delete own todos"
  ON public.todos
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- 6. 주석 추가 (문서화)
-- ============================================

COMMENT ON TABLE public.users IS '사용자 프로필 테이블 - auth.users와 1:1 관계';
COMMENT ON TABLE public.todos IS '할 일 관리 테이블 - 사용자별 할 일 저장';

COMMENT ON COLUMN public.users.id IS 'auth.users의 id와 동일한 UUID';
COMMENT ON COLUMN public.users.email IS '사용자 이메일 주소';
COMMENT ON COLUMN public.users.name IS '사용자 이름';

COMMENT ON COLUMN public.todos.id IS '할 일 고유 ID';
COMMENT ON COLUMN public.todos.user_id IS '할 일 소유자 ID (auth.users.id 참조)';
COMMENT ON COLUMN public.todos.title IS '할 일 제목 (최대 100자)';
COMMENT ON COLUMN public.todos.description IS '할 일 설명 (최대 500자)';
COMMENT ON COLUMN public.todos.created_date IS '할 일 생성일시';
COMMENT ON COLUMN public.todos.due_date IS '할 일 마감일시';
COMMENT ON COLUMN public.todos.priority IS '우선순위: high, medium, low';
COMMENT ON COLUMN public.todos.category IS '카테고리 배열 (예: ["업무", "개인"])';
COMMENT ON COLUMN public.todos.completed IS '완료 여부';
COMMENT ON COLUMN public.todos.updated_at IS '마지막 수정일시';

