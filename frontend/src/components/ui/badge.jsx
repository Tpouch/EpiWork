import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils"

// Status pill. Always pair the color with a label (or the dot + label), never color alone.
const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-pill px-2.5 py-0.5 text-xs font-medium [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-sunken text-ink-2",
        neutral: "bg-sunken text-ink-2",
        live: "bg-inverse text-on-inverse",
        brand: "bg-brand-soft text-brand-ink",
        help: "bg-help-soft text-help",
        review: "bg-review-soft text-review",
        done: "bg-done-soft text-done",
        danger: "bg-danger-soft text-danger",
        warning: "bg-warning-soft text-warning",
        info: "bg-info-soft text-info",
        locked: "bg-sunken text-ink-3",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
)

const DOT_COLOR = {
  live: "bg-brand",
  brand: "bg-brand-ink",
  help: "bg-help",
  review: "bg-review",
  done: "bg-done",
  danger: "bg-danger",
  warning: "bg-warning",
  info: "bg-info",
}

function Badge({
  className,
  variant,
  dot = false,
  render,
  children,
  ...props
}) {
  return useRender({
    defaultTagName: "span",
    render,
    props: mergeProps({
      className: cn(badgeVariants({ variant }), className),
      children: (
        <>
          {dot && <span aria-hidden="true" className={cn("size-1.5 rounded-full", DOT_COLOR[variant] ?? "bg-ink-3")} />}
          {children}
        </>
      ),
    }, props),
    state: {
      slot: "badge",
      variant: variant ?? "default",
    },
  });
}

export { Badge, badgeVariants }
