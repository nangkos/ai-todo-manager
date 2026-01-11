/**
 * Supabase 클라이언트 export 인덱스 파일입니다.
 */

export { createClient as createClientServer } from "./server";
export { createClient as createClientBrowser } from "./client";
export type { Database } from "./types";
