import { withAuth } from "next-auth/middleware";
import { ACCESS_TOKEN_EXPIRED_ERROR } from "./lib/authSession";

export const proxy = withAuth({
  callbacks: {
    authorized: ({ token }) =>
      Boolean(token?.accessToken) &&
      token?.error !== ACCESS_TOKEN_EXPIRED_ERROR &&
      (token?.accessTokenExpires === undefined || Date.now() < token.accessTokenExpires),
  },
  pages: {
    // withAuth adds the basePath itself.
    signIn: "/auth/signin",
  },
});

export const config = {
  matcher: ["/", "/((?!api/auth|_next/static|_next/image|favicon.ico|auth/signin|auth/register).*)"],
};
