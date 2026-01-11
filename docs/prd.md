# PRD – AI 기반 할 일 관리(To‑Do) 웹 서비스

## 1. 제품 개요

### 1.1 목적
본 제품은 **AI 기반 개인 할 일 관리 웹 서비스**로, 사용자가 할 일을 효율적으로 생성·관리하고 AI를 통해 요약 및 분석을 받을 수 있도록 한다. Supabase Auth를 이용한 인증과 Google Gemini API를 활용한 자연어 처리 기능을 핵심으로 한다.

### 1.2 핵심 가치
- 빠른 할 일 입력 (자연어 → 구조화 데이터)
- 명확한 우선순위 및 일정 관리
- 일/주 단위 작업 요약 및 생산성 인사이트 제공

---

## 2. 주요 기능 정의

### 2.1 사용자 인증
**기능 설명**  
Supabase Auth를 이용한 이메일/비밀번호 기반 인증

**세부 기능**
- 회원가입
- 로그인
- 로그아웃
- 인증 상태 유지(Session)

**비고**
- 비밀번호 재설정은 Supabase 기본 기능 활용

---

### 2.2 할 일 관리 (CRUD)

**기능 설명**  
사용자는 개인 할 일을 생성, 조회, 수정, 삭제할 수 있다.

**할 일 필드 정의**
| 필드명 | 타입 | 설명 |
|------|------|------|
| id | uuid | 할 일 고유 ID |
| user_id | uuid | 사용자 ID (FK) |
| title | text | 제목 |
| description | text | 설명 |
| created_date | timestamp | 생성일 |
| due_date | timestamp | 마감일 |
| priority | enum | high / medium / low |
| category | text[] | 업무, 개인, 학습 등 |
| completed | boolean | 완료 여부 |
| updated_at | timestamp | 수정일 |

---

### 2.3 검색 / 필터 / 정렬

#### 2.3.1 검색
- 제목(title), 설명(description) 기준 부분 검색

#### 2.3.2 필터
- 우선순위: 높음 / 중간 / 낮음
- 카테고리: 업무 / 개인 / 학습 등
- 진행상태
  - 진행중 (completed = false, due_date ≥ today)
  - 완료 (completed = true)
  - 지연 (completed = false, due_date < today)

#### 2.3.3 정렬
- 우선순위순
- 마감일순
- 생성일순

---

### 2.4 AI 할 일 생성

**기능 설명**  
사용자가 자연어로 입력한 문장을 AI가 분석하여 할 일 데이터로 변환한다.

**입력 예시**
```
내일 오전 10시에 팀 회의 준비
```

**출력 예시(JSON)**
```json
{
  "title": "팀 회의 준비",
  "description": "내일 오전 10시에 팀 회의를 위해 자료 작성하기",
  "created_date": "2026-01-04T09:00:00",
  "due_date": "2026-01-05T10:00:00",
  "priority": "high",
  "category": ["업무"],
  "completed": false
}
```

**처리 흐름**
1. 사용자 자연어 입력
2. Gemini API로 프롬프트 전달
3. 구조화 JSON 응답
4. 사용자 확인 후 저장

---

### 2.5 AI 요약 및 분석

#### 2.5.1 일일 요약
- 오늘 완료된 할 일 목록
- 미완료 작업 요약

#### 2.5.2 주간 요약
- 주간 전체 할 일 수
- 완료율(%)
- 가장 많이 사용된 카테고리
- 우선순위별 분포

**출력 형태**
- 텍스트 요약
- 이후 확장 시 차트 데이터 제공

---

## 3. 화면 구성

### 3.1 로그인 / 회원가입 화면
- 이메일 입력
- 비밀번호 입력
- 로그인 / 회원가입 버튼

---

### 3.2 할 일 관리 메인 화면

**구성 요소**
- 헤더: 사용자 정보, 로그아웃
- 할 일 추가 영역
- 할 일 목록(Table / Card)
- 검색 입력창
- 필터/정렬 옵션
- AI 할 일 생성 버튼
- AI 요약/분석 버튼

---

### 3.3 통계 및 분석 화면 (확장)

- 주간 활동량 그래프
- 완료율 차트
- 카테고리별 비중 시각화

---

## 4. 기술 스택

### 4.1 프론트엔드
- Next.js (App Router)
- TailwindCSS
- shadcn/ui

### 4.2 백엔드 / 인프라
- Supabase
  - Auth
  - PostgreSQL
  - Row Level Security(RLS)

### 4.3 AI
- Google Gemini API (AI SDK)

---

## 5. 데이터 구조 (Supabase)

### 5.1 users
- Supabase Auth 기본 users 테이블 사용

---

### 5.2 todos
```sql
create table todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  description text,
  created_date timestamp with time zone default now(),
  due_date timestamp with time zone,
  priority text check (priority in ('high','medium','low')),
  category text[],
  completed boolean default false,
  updated_at timestamp with time zone default now()
);
```

**보안 정책**
- RLS 활성화
- user_id = auth.uid() 조건으로 CRUD 제한

---

## 6. 비기능 요구사항

- 반응형 UI 지원 (모바일 / 데스크탑)
- 초기 로딩 시간 최소화
- AI 응답 실패 시 예외 처리 및 사용자 알림

---

## 7. 향후 확장 계획

- 알림 기능 (마감일 기반)
- 캘린더 연동
- 협업 할 일 공유
- 모바일 앱 확장

---

## 8. 성공 지표(KPI)

- 일간 활성 사용자(DAU)
- AI 할 일 생성 사용률
- 주간 완료율 평균

---

> 본 문서는 실제 개발을 바로 시작할 수 있는 기준 문서로 사용한다.

