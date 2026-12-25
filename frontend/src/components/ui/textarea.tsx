import * as React from "react";
import { fieldStyles } from "@/components/ui/field";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          fieldStyles,
          "flex min-h-[80px] w-full resize-y py-2 leading-relaxed disabled:cursor-not-allowed disabled:opacity-50 md:text-sm md:leading-relaxed",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";

export { Textarea };
