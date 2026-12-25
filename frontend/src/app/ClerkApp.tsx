import { type ReactNode, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ClerkProvider, useClerk } from "@clerk/react";
import { shadcn } from "@clerk/themes";
import { useLocation } from "wouter";
import "@clerk/themes/shadcn.css";
import { basePath, clerkPubKey, stripBase } from "./config";

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const client = useQueryClient();
  const previousUserId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    return addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (previousUserId.current !== undefined && previousUserId.current !== userId) {
        client.clear();
      }
      previousUserId.current = userId;
    });
  }, [addListener, client]);

  return null;
}

export function ClerkApp({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      appearance={{
        theme: shadcn,
        cssLayerName: "clerk",
        options: {
          logoPlacement: "inside",
          logoLinkUrl: basePath || "/",
          logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
        },
        // The shadcn theme expects whole colours in these variables, but ours
        // hold only the numbers, so each colour it uses is set here.
        variables: {
          colorPrimary: "hsl(var(--primary))",
          colorPrimaryForeground: "hsl(var(--primary-foreground))",
          colorMuted: "hsl(var(--muted))",
          colorRing: "hsl(var(--ring))",
          colorForeground: "hsl(var(--foreground))",
          colorMutedForeground: "hsl(var(--muted-foreground))",
          colorBackground: "hsl(var(--card))",
          colorInput: "hsl(var(--card))",
          colorInputForeground: "hsl(var(--foreground))",
          colorDanger: "hsl(var(--destructive))",
          colorNeutral: "hsl(var(--foreground))",
          borderRadius: "10px",
          fontFamily: "var(--app-font-sans)",
          fontFamilyButtons: "var(--app-font-sans)",
        },
        elements: {
          rootBox: "!w-full flex justify-center",
          cardBox:
            "bg-card !w-[440px] !max-w-full overflow-hidden border border-border !shadow-none",
          card: "!shadow-none !border-0 !bg-transparent !rounded-none",
          footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
          headerTitle: "text-foreground",
          headerSubtitle: "text-muted-foreground",
          socialButtonsBlockButtonText: "text-foreground",
          formFieldLabel: "text-foreground",
          footerActionLink: "text-primary",
          footerActionText: "text-muted-foreground",
          dividerText: "text-muted-foreground",
          identityPreviewEditButton: "text-primary",
          formFieldSuccessText: "text-foreground",
          alertText: "text-foreground",
          logoImage: "max-h-12",
          socialButtonsBlockButton: "!rounded-full !border !border-input !shadow-none",
          formButtonPrimary: "!rounded-full",
          // Clerk draws a faint border as a shadow. These match the enquiry form.
          formFieldInput:
            "!border !border-input !shadow-none focus:!border-foreground aria-invalid:!border-destructive",
          dividerLine: "bg-border",
        },
      }}
      localization={{
        signIn: {
          start: {
            title: "Welcome back",
            subtitle: "Sign in to manage your profile and writing",
          },
        },
        signUp: {
          start: {
            title: "Join the Workspace",
            subtitle: "Create an account for owner approval",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <ClerkQueryClientCacheInvalidator />
      {children}
    </ClerkProvider>
  );
}
