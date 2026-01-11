"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

/**
 * 사용자 정보 인터페이스입니다.
 */
export interface UserInfo {
  id: string;
  name: string;
  email: string;
}

/**
 * 인증 컨텍스트 타입입니다.
 */
interface AuthContextType {
  user: UserInfo | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

/**
 * 인증 컨텍스트입니다.
 */
const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

/**
 * 인증 컨텍스트 Provider Props 인터페이스입니다.
 */
interface AuthProviderProps {
  children: React.ReactNode;
}

/**
 * 인증 상태를 관리하는 Provider 컴포넌트입니다.
 * 
 * @param props - AuthProvider 컴포넌트의 Props
 * @returns 인증 컨텍스트를 제공하는 JSX 요소
 */
export const AuthProvider = ({ children }: AuthProviderProps): React.ReactElement => {
  const router = useRouter();
  const [user, setUser] = React.useState<UserInfo | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);

  /**
   * 사용자 정보를 로드하는 함수입니다.
   */
  const loadUser = React.useCallback(async (): Promise<void> => {
    try {
      setIsLoading(true);
      const supabase = createClient();
      const {
        data: { user: authUser },
        error,
      } = await supabase.auth.getUser();

      if (error) {
        console.error("Get user error:", error);
        setUser(null);
        return;
      }

      if (authUser) {
        const userName =
          (authUser.user_metadata?.name as string) ||
          authUser.email?.split("@")[0] ||
          "사용자";
        const userEmail = authUser.email || "";

        setUser({
          id: authUser.id,
          name: userName,
          email: userEmail,
        });
      } else {
        setUser(null);
      }
    } catch (err) {
      console.error("Load user error:", err);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * 사용자 정보를 새로고침하는 함수입니다.
   */
  const refreshUser = React.useCallback(async (): Promise<void> => {
    await loadUser();
  }, [loadUser]);

  /**
   * 로그아웃 함수입니다.
   */
  const signOut = React.useCallback(async (): Promise<void> => {
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error("Sign out error:", error);
        throw error;
      }

      setUser(null);
      router.push("/login");
      router.refresh();
    } catch (err) {
      console.error("Sign out error:", err);
      throw err;
    }
  }, [router]);

  /**
   * 초기 사용자 정보 로드 및 인증 상태 변경 감지
   */
  React.useEffect(() => {
    loadUser();

    // Supabase 인증 상태 변경 감지
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        loadUser();
      } else if (event === "SIGNED_OUT") {
        setUser(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [loadUser]);

  const value: AuthContextType = {
    user,
    isLoading,
    signOut,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

/**
 * 인증 컨텍스트를 사용하는 Hook입니다.
 * 
 * @returns 인증 컨텍스트 값
 * @throws AuthProvider 외부에서 사용 시 오류 발생
 */
export const useAuth = (): AuthContextType => {
  const context = React.useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
