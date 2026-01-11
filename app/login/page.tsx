"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircleIcon, SparklesIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/auth-context";

/**
 * 로그인 폼 데이터 인터페이스입니다.
 */
interface LoginFormData {
  email: string;
  password: string;
}

/**
 * 로그인 페이지 컴포넌트입니다.
 * Supabase Auth를 이용한 이메일/비밀번호 기반 로그인을 제공합니다.
 * 
 * @returns 로그인 페이지를 렌더링하는 JSX 요소
 */
const LoginPage = (): React.ReactElement => {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [formData, setFormData] = React.useState<LoginFormData>({
    email: "",
    password: "",
  });
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  /**
   * 로그인된 사용자가 로그인 페이지에 접근하면 메인 페이지로 리다이렉트
   */
  React.useEffect(() => {
    if (!authLoading && user) {
      router.push("/");
    }
  }, [user, authLoading, router]);

  // 인증 상태 확인 중이거나 이미 로그인된 경우 로딩 표시
  if (authLoading || user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">로딩 중...</p>
        </div>
      </div>
    );
  }

  /**
   * 폼 필드 값을 업데이트하는 핸들러입니다.
   */
  const handleChange = (field: keyof LoginFormData, value: string): void => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    setError(null);
  };

  /**
   * 로그인 폼 제출 핸들러입니다.
   */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError(null);

    // 이메일 검증
    if (!formData.email.trim()) {
      setError("이메일을 입력해주세요.");
      return;
    }

    // 이메일 형식 검증
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("올바른 이메일 형식을 입력해주세요.");
      return;
    }

    // 비밀번호 검증
    if (!formData.password.trim()) {
      setError("비밀번호를 입력해주세요.");
      return;
    }

    if (formData.password.length < 6) {
      setError("비밀번호는 최소 6자 이상이어야 합니다.");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Supabase 클라이언트 생성
      const supabase = createClient();

      // Supabase Auth 로그인
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      });

      // 오류 처리
      if (signInError) {
        // 사용자 친화적인 오류 메시지로 변환
        let errorMessage = "이메일 또는 비밀번호가 올바르지 않습니다.";
        
        if (signInError.message.includes("Invalid login credentials")) {
          errorMessage = "이메일 또는 비밀번호가 올바르지 않습니다.";
        } else if (signInError.message.includes("Email not confirmed")) {
          errorMessage = "이메일 인증이 완료되지 않았습니다. 이메일을 확인해주세요.";
        } else if (signInError.message.includes("Too many requests")) {
          errorMessage = "너무 많은 로그인 시도가 있었습니다. 잠시 후 다시 시도해주세요.";
        } else {
          errorMessage = signInError.message || errorMessage;
        }
        
        setError(errorMessage);
        console.error("Login error:", signInError);
        return;
      }

      // 성공 처리
      if (data.user && data.session) {
        // 로그인 성공 시 메인 페이지로 이동
        // AuthProvider의 onAuthStateChange가 자동으로 사용자 정보를 갱신합니다.
        router.push("/");
        router.refresh(); // 세션 정보 갱신
      } else {
        setError("로그인에 실패했습니다. 다시 시도해주세요.");
      }
    } catch (err) {
      setError("로그인 중 예기치 않은 오류가 발생했습니다. 다시 시도해주세요.");
      console.error("Login error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-success/5 p-4">
      <div className="w-full max-w-md space-y-8">
        {/* 서비스 로고 및 소개 */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <div className="size-12 rounded-xl bg-primary flex items-center justify-center">
              <SparklesIcon className="size-6 text-primary-foreground" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">AI 할 일 관리</h1>
          </div>
          <p className="text-muted-foreground text-lg">
            AI 기반으로 할 일을 효율적으로 관리하세요
          </p>
          <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="size-4 text-success" />
              <span>빠른 할 일 입력</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="size-4 text-success" />
              <span>AI 요약 및 분석</span>
            </div>
          </div>
        </div>

        {/* 로그인 폼 카드 */}
        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">로그인</CardTitle>
            <CardDescription className="text-center">
              이메일과 비밀번호를 입력하여 로그인하세요
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* 이메일 입력 */}
              <div className="space-y-2">
                <Label htmlFor="email">이메일</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your@email.com"
                  value={formData.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  disabled={isLoading}
                  required
                  autoComplete="email"
                />
              </div>

              {/* 비밀번호 입력 */}
              <div className="space-y-2">
                <Label htmlFor="password">비밀번호</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="비밀번호를 입력하세요"
                  value={formData.password}
                  onChange={(e) => handleChange("password", e.target.value)}
                  disabled={isLoading}
                  required
                  autoComplete="current-password"
                />
              </div>

              {/* 오류 메시지 */}
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {/* 로그인 버튼 */}
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Spinner className="mr-2 size-4" />
                    로그인 중...
                  </>
                ) : (
                  "로그인"
                )}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <div className="text-sm text-center text-muted-foreground">
              계정이 없으신가요?{" "}
              <Link
                href="/signup"
                className="text-primary hover:underline font-medium"
              >
                회원가입
              </Link>
            </div>
            <div className="text-xs text-center text-muted-foreground">
              <Link
                href="/forgot-password"
                className="hover:underline"
              >
                비밀번호를 잊으셨나요?
              </Link>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default LoginPage;
