import * as React from 'react';
import { cn } from '@/lib/utils';

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<'textarea'>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        'flex min-h-[80px] w-full resize-y rounded-[10px] border border-input bg-card px-3.5 py-2 text-base leading-relaxed transition-colors placeholder:text-muted-foreground outline-none focus:border-foreground disabled:cursor-not-allowed disabled:opacity-50 md:text-sm md:leading-relaxed',
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = 'Textarea';

export { Textarea };
