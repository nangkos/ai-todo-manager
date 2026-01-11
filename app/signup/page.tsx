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

/**
 * 회원가입 폼 데이터 인터페이스입니다.
 */
interface SignupFormData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

/**
 * 회원가입 페이지 컴포넌트입니다.
 * Supabase Auth를 이용한 이메일/비밀번호 기반 회원가입을 제공합니다.
 * 
 * @returns 회원가입 페이지를 렌더링하는 JSX 요소
 */
const SignupPage = (): React.ReactElement => {
  const router = useRouter();
  const [formData, setFormData] = React.useState<SignupFormData>({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  /**
   * 폼 필드 값을 업데이트하는 핸들러입니다.
   */
  const handleChange = (field: keyof SignupFormData, value: string): void => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    setError(null);
  };

  /**
   * 회원가입 폼 제출 핸들러입니다.
   */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError(null);

    // 이름 검증
    if (!formData.name.trim()) {
      setError("이름을 입력해주세요.");
      return;
    }

    if (formData.name.trim().length < 2) {
      setError("이름은 최소 2자 이상이어야 합니다.");
      return;
    }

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

    // 비밀번호 확인 검증
    if (!formData.confirmPassword.trim()) {
      setError("비밀번호 확인을 입력해주세요.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      setSuccessMessage(null);

      // Supabase 클라이언트 생성
      const supabase = createClient();

      // Supabase Auth 회원가입
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            name: formData.name,
          },
        },
      });

      // 오류 처리
      if (signUpError) {
        // 사용자 친화적인 오류 메시지로 변환
        let errorMessage = "회원가입에 실패했습니다. 다시 시도해주세요.";
        
        if (signUpError.message.includes("already registered")) {
          errorMessage = "이미 등록된 이메일입니다. 로그인 페이지로 이동해주세요.";
        } else if (signUpError.message.includes("password")) {
          errorMessage = "비밀번호가 너무 약합니다. 더 강한 비밀번호를 사용해주세요.";
        } else if (signUpError.message.includes("email")) {
          errorMessage = "올바른 이메일 형식이 아닙니다.";
        } else {
          errorMessage = signUpError.message || errorMessage;
        }
        
        setError(errorMessage);
        console.error("Signup error:", signUpError);
        return;
      }

      // 성공 처리
      if (data.user) {
        // 이메일 확인이 필요한 경우 (session이 null인 경우)
        if (!data.session) {
          setSuccessMessage(
            "회원가입이 완료되었습니다. 이메일을 확인하여 계정을 활성화해주세요."
          );
          // 폼 초기화
          setFormData({
            name: "",
            email: "",
            password: "",
            confirmPassword: "",
          });
        } else {
          // 이메일 확인이 필요 없는 경우 (자동 로그인)
          router.push("/");
        }
      } else {
        setError("회원가입에 실패했습니다. 다시 시도해주세요.");
      }
    } catch (err) {
      setError("회원가입 중 예기치 않은 오류가 발생했습니다. 다시 시도해주세요.");
      console.error("Signup error:", err);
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

        {/* 회원가입 폼 카드 */}
        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">회원가입</CardTitle>
            <CardDescription className="text-center">
              이메일과 비밀번호를 입력하여 계정을 만드세요
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* 이름 입력 */}
              <div className="space-y-2">
                <Label htmlFor="name">
                  이름 <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="이름을 입력하세요"
                  value={formData.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  disabled={isLoading}
                  required
                  autoComplete="name"
                />
              </div>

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
                  placeholder="비밀번호를 입력하세요 (최소 6자)"
                  value={formData.password}
                  onChange={(e) => handleChange("password", e.target.value)}
                  disabled={isLoading}
                  required
                  autoComplete="new-password"
                />
              </div>

              {/* 비밀번호 확인 입력 */}
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">비밀번호 확인</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="비밀번호를 다시 입력하세요"
                  value={formData.confirmPassword}
                  onChange={(e) => handleChange("confirmPassword", e.target.value)}
                  disabled={isLoading}
                  required
                  autoComplete="new-password"
                />
              </div>

              {/* 성공 메시지 */}
              {successMessage && (
                <Alert className="border-success bg-success/10">
                  <AlertDescription className="text-success">
                    {successMessage}
                  </AlertDescription>
                </Alert>
              )}

              {/* 오류 메시지 */}
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {/* 회원가입 버튼 */}
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Spinner className="mr-2 size-4" />
                    회원가입 중...
                  </>
                ) : (
                  "회원가입"
                )}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <div className="text-sm text-center text-muted-foreground">
              이미 계정이 있으신가요?{" "}
              <Link
                href="/login"
                className="text-primary hover:underline font-medium"
              >
                로그인
              </Link>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default SignupPage;
