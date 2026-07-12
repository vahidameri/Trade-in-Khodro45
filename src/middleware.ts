import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const { pathname } = req.nextUrl;

    if (token?.mustChangePassword && pathname !== "/change-password") {
      return NextResponse.redirect(new URL("/change-password", req.url));
    }

    if (!token?.mustChangePassword && pathname === "/change-password") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    return NextResponse.next();
  },
  {
    pages: {
      signIn: "/login",
    },
  }
);

// API routes enforce their own auth/RBAC (see src/lib/rbac.ts) and return JSON
// 401/403 responses, so they are excluded here to avoid an HTML redirect on fetch calls.
export const config = {
  matcher: ["/((?!api|login|_next/static|_next/image|fonts|favicon.ico).*)"],
};
