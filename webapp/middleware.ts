// middleware.ts
import { NextRequest, NextResponse } from "next/server";

const REALM = "Secure Area";

function unauthorized() {
  const res = new NextResponse("Unauthorized", { status: 401 });
  res.headers.set("WWW-Authenticate", `Basic realm="${REALM}"`);
  return res;
}

export function middleware(req: NextRequest) {
  // Cho qua các assets và build outputs
  const { pathname } = req.nextUrl;
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/public") ||
    pathname.match(/\.(png|jpg|jpeg|gif|svg|ico|css|js|map|txt)$/)
  ) {
    return NextResponse.next();
  }

  // Đọc USER/PASS từ env (set trên v0/Vercel)
  // const USER = process.env.BASIC_AUTH_USER;
  // const PASS = process.env.BASIC_AUTH_PASS;

  // if (!USER || !PASS) {
  //   // Nếu chưa set env → khoá site để khỏi lộ
  //   return unauthorized();
  // }

  // const auth = req.headers.get("authorization");

  // if (!auth?.startsWith("Basic ")) {
  //   return unauthorized();
  // }

  // try {
  //   const b64 = auth.slice(6);
  //   const [user, pass] = Buffer.from(b64, "base64").toString("utf8").split(":");
  //   if (user === USER && pass === PASS) {
  //     return NextResponse.next();
  //   }
  //   return unauthorized();
  // } catch {
  //   return unauthorized();
  // }

  const response = NextResponse.next();

  // Prevent stale HTML/app-shell caching after rebuilds so the browser
  // always pulls the latest chunk manifest instead of requesting old JS files.
  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");

  return response;
}

// Áp dụng cho toàn bộ routes (bao gồm /api)
export const config = {
  matcher: ["/:path*"],
};
