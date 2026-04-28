import { SignIn } from "@clerk/nextjs";

import { clerkAuthPaths } from "@/lib/clerk-paths";

export default function SignInPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0f0f0f",
      }}
    >
      <SignIn
        appearance={{ variables: { colorPrimary: "#f0c040" } }}
        path={clerkAuthPaths.signIn}
        routing="path"
        signUpUrl={clerkAuthPaths.signUp}
        fallbackRedirectUrl={clerkAuthPaths.fallbackAfterSignIn}
      />
    </div>
  );
}
