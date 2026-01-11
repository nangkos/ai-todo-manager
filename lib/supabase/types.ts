/**
 * Supabase 데이터베이스 타입 정의 파일입니다.
 * 
 * 이 파일은 Supabase CLI를 사용하여 자동 생성할 수 있습니다:
 * npx supabase gen types typescript --project-id <project-id> > lib/supabase/types.ts
 * 
 * 현재는 기본 타입만 정의되어 있으며, 실제 데이터베이스 스키마에 맞게 업데이트해야 합니다.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      todos: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string | null;
          created_date: string;
          due_date: string | null;
          priority: "high" | "medium" | "low";
          category: string[];
          completed: boolean;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          created_date?: string;
          due_date?: string | null;
          priority?: "high" | "medium" | "low";
          category?: string[];
          completed?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          created_date?: string;
          due_date?: string | null;
          priority?: "high" | "medium" | "low";
          category?: string[];
          completed?: boolean;
          updated_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
  };
}
