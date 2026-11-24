import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import type { NextAuthOptions } from "next-auth";
import type { Session } from "next-auth";
import type { JWT } from "next-auth/jwt";
import { API_URL } from "./lib/apiUrl";
import { ACCESS_TOKEN_EXPIRED_ERROR } from "./lib/authSession";
import { withBasePath } from "./lib/basePath";


function getAccessTokenExpiry(accessToken: string): number | null {
  try {
    const [payloadSegment] = accessToken.split(".");
    const payload = JSON.parse(Buffer.from(payloadSegment, "base64url").toString("utf8")) as { exp?: unknown };
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("INVALID_INPUT");
        }

        try {
          const response = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: credentials.email,
              password: credentials.password,
            }),
          });

          if (!response.ok) {
            if (response.status === 401) {
              throw new Error("INVALID_CREDENTIALS");
            }

            if (response.status === 400) {
              throw new Error("INVALID_INPUT");
            }

            throw new Error("AUTH_UNAVAILABLE");
          }

          const data = (await response.json()) as {
            user?: { id?: number | string; email?: string | null };
            accessToken?: string;
          };

          if (!data.user?.id || !data.user.email || !data.accessToken) {
            throw new Error("AUTH_UNAVAILABLE");
          }

          return {
            id: String(data.user.id),
            email: data.user.email,
            accessToken: data.accessToken,
          };
        } catch (error) {
          console.error(error);
          throw error instanceof Error ? error : new Error("AUTH_UNAVAILABLE");
        }
      },
    }),
  ],
  pages: {
    signIn: withBasePath("/auth/signin"),
    signOut: withBasePath("/auth/signin"),
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.accessToken = user.accessToken;
        token.accessTokenExpires = getAccessTokenExpiry(user.accessToken) ?? undefined;
        token.error = undefined;
      }

      // next-auth renews its session, but the backend token has a fixed lifetime.
      if (token.accessTokenExpires !== undefined && Date.now() >= token.accessTokenExpires) {
        token.accessToken = undefined;
        token.error = ACCESS_TOKEN_EXPIRED_ERROR;
      }

      return token;
    },
    async session({ session, token }: { session: Session; token: JWT }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.email = token.email;
      }
      session.accessToken = token.accessToken;
      session.error = token.error;
      return session;
    },
  },
  session: {
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // 24 hours
  },
};

const auth = NextAuth(authOptions);

export { auth };
