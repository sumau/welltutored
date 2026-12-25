import type * as React from "react";
import { ChevronDown } from "lucide-react";
import { fieldStyles } from "@/components/ui/field";

// The field on public pages: roomier than the Workspace's, with 16px text at
// every width.
export const publicField = `${fieldStyles} py-2.5 font-normal`;

// A dropdown on a public page. It is the browser's own <select>, which opens
// the phone's picker and is far less to download than the Workspace's Select.
export function PublicSelect({ className = "", ...props }: React.ComponentProps<"select">) {
  return (
    <span className="relative flex w-full items-center">
      <select className={`${publicField} appearance-none w-full pr-12 ${className}`} {...props} />
      <ChevronDown
        size={18}
        className="pointer-events-none absolute right-4 text-foreground"
        aria-hidden="true"
      />
    </span>
  );
}
