/**
 * Application routes used by Clerk (`<SignIn />`, `<SignUp />`, redirects).
 * Matches App Router: `src/app/sign-in/[[...sign-in]]`, `src/app/sign-up/[[...sign-up]]`.
 */
export const clerkAuthPaths = {
  signIn: "/sign-in",
  signUp: "/sign-up",
  /** After OAuth / email verify when no `redirect_url` override */
  fallbackAfterSignIn: "/dashboard",
  /** After sign-out from <UserButton /> */
  afterSignOut: "/sign-in",
} as const;
