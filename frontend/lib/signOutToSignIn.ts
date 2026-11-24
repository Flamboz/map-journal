import { signOut } from "next-auth/react";
import { withBasePath } from "./basePath";

export function signOutToSignIn(): Promise<void> {
  return signOut({ callbackUrl: withBasePath("/auth/signin") });
}
