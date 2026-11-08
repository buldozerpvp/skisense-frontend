import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE_S, LOCALE_HEADER, isAppLocale } from "@/i18n/config";
import { detectLocale } from "@/i18n/detectLocale";

export const proxy = async (request: NextRequest) => {
  if (isAppLocale(request.cookies.get(LOCALE_COOKIE)?.value)) return NextResponse.next();
  const locale = await detectLocale(request);
  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, locale);
  const response = NextResponse.next({ request: { headers } });
  response.cookies.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE_S,
    sameSite: "lax",
  });
  return response;
};

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
