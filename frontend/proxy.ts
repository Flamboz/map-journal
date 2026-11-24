import { withAuth } from "next-auth/middleware";

export const proxy = withAuth({
  pages: {
    // withAuth adds the basePath itself.
    signIn: "/auth/signin",
  },
});

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|auth/signin|auth/register).*)"],
};
