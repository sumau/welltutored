import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth, useClerk } from "@clerk/react";
import { useGetWorkspaceSession } from "@/client";
import { FileText, Inbox, LayoutDashboard, UserRound, UsersRound } from "lucide-react";
import { Toaster } from "sonner";
import { LogoMark } from "./LogoMark";

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const [location] = useLocation();
  const { data: session } = useGetWorkspaceSession({
    query: {
      enabled: isLoaded && isSignedIn,
      retry: false,
    },
  });
  const navigation = [
    { href: "/workspace", label: "Overview", icon: LayoutDashboard },
    { href: "/workspace/enquiries", label: "Enquiries", icon: Inbox },
    { href: "/workspace/profile", label: "Tutor profile", icon: UserRound },
    { href: "/workspace/resources/new", label: "Write resource", icon: FileText },
    ...(session?.role === "owner"
      ? [
          { href: "/workspace/tutors", label: "Tutor profiles", icon: UserRound },
          { href: "/workspace/accounts", label: "Accounts", icon: UsersRound },
        ]
      : []),
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col font-sans bg-background text-foreground overflow-x-hidden selection:bg-primary/20 selection:text-foreground">
      <nav className="min-h-[64px] w-full px-6 py-3 flex items-center justify-between border-b border-border bg-card">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-bold text-[17px] tracking-tight hover:text-primary-border transition-colors"
        >
          <div
            aria-hidden="true"
            className="w-[32px] h-[32px] rounded-full bg-primary text-primary-foreground"
          >
            <LogoMark />
          </div>
          well tutored
        </Link>
        <div className="flex items-center gap-4 text-[14px] font-medium text-muted-foreground">
          <Link href="/" className="hidden sm:inline hover:text-foreground transition-colors">
            Back to Site
          </Link>
          <span className="hidden sm:inline-block w-1 h-1 rounded-full bg-border" />
          <button
            type="button"
            onClick={() => signOut()}
            className="hover:text-foreground transition-colors"
            data-testid="workspace-sign-out"
          >
            Sign out
          </button>
        </div>
      </nav>
      <div className="border-b border-border bg-card px-6 overflow-x-auto">
        <div className="-ml-3.5 flex items-center gap-1 py-2 min-w-max">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/workspace"
                ? location === "/workspace"
                : location.startsWith(href.replace("/new", ""));
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-[14px] font-medium transition-colors ${active ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                data-testid={`workspace-nav-${label.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <Icon size={16} strokeWidth={1.8} /> {label}
              </Link>
            );
          })}
        </div>
      </div>
      <div className="flex-1 flex flex-col">{children}</div>
      <Toaster position="bottom-right" richColors />
    </div>
  );
}
