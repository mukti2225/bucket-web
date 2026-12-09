import { NextRequest } from "next/server";
import {
  clearAuthCookies,
  createSupabaseServerClient,
  extractAccessToken,
  jsonSuccess,
} from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const accessToken = extractAccessToken(request);
  if (accessToken) {
    try {
      const supabase = createSupabaseServerClient(accessToken);
      await supabase.auth.signOut();
    } catch {
      // Ignore signOut errors; cookies are still cleared
    }
  }

  const response = jsonSuccess(null);
  clearAuthCookies(response);
  return response;
}
