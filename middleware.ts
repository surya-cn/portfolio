import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    // If the user is trying to access an admin route and isn't authorized,
    // they will be redirected to the signIn page configured in authOptions.
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/sys-override/login",
    }
  }
);

export const config = {
  matcher: [
    // Guard the admin dashboard route
    "/sys-override/games/:path*",
    // Specifically ignore the login page itself to prevent redirect loops
    "/((?!sys-override/login).*sys-override/.*)"
  ]
};
