import { Link } from "wouter";
import { pillButton } from "@/components/PublicPage";

// A page with nothing to show, and the way back to the tutors.
export function EmptyPage({
  title,
  message,
  testId = "page-not-found",
}: {
  title: string;
  message: string;
  testId?: string;
}) {
  return (
    <main
      className="flex-1 px-6 md:px-[30px] pt-[28px] md:pt-[48px] pb-[80px] md:pb-[120px]"
      data-testid={testId}
    >
      <div className="max-w-[1150px] mx-auto">
        <h1 className="display-title m-0">{title}</h1>
        <p className="page-lead mt-[20px] mb-[32px]">{message}</p>
        <Link href="/" className={pillButton}>
          See the tutors
        </Link>
      </div>
    </main>
  );
}

export default function NotFound() {
  return (
    <EmptyPage
      title="Page not found"
      message="This page doesn't exist or has moved. The tutors are all on the home page."
    />
  );
}
