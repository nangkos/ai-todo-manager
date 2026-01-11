/**
 * 서버 컴포넌트용 Supabase 클라이언트 생성 파일입니다.
 */

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./types";

/**
 * 서버 컴포넌트에서 사용할 Supabase 클라이언트를 생성합니다.
 * 
 * @returns Supabase 클라이언트 인스턴스
 */
export const createClient = async (): Promise<
  ReturnType<typeof createServerClient<Database>>
> => {
  const cookieStore = await cookies();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Supabase 환경변수가 설정되지 않았습니다. NEXT_PUBLIC_SUPABASE_URL과 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY를 확인해주세요."
    );
  }

  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch (error) {
          // 서버 액션에서 호출되는 경우 쿠키 설정이 실패할 수 있습니다.
          // 이 경우 클라이언트에서 쿠키를 설정하도록 처리합니다.
          console.error("Cookie setting error:", error);
        }
      },
    },
  });
};
