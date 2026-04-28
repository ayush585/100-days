import { SignUp } from "@clerk/nextjs";

import { clerkAuthPaths } from "@/lib/clerk-paths";

export default function SignUpPage() {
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
      <SignUp
        appearance={{ variables: { colorPrimary: "#f0c040" } }}
        path={clerkAuthPaths.signUp}
        routing="path"
        signInUrl={clerkAuthPaths.signIn}
        fallbackRedirectUrl={clerkAuthPaths.fallbackAfterSignIn}
      />
    </div>
  );
}
