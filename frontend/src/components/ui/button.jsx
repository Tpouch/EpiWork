import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva } from "class-variance-authority";
import { ArrowUpRight } from "lucide-react"

import * as React from "react"

import { cn } from "@/lib/utils"

// --nub-bg / --nub-fg color the round arrow of <ButtonNub /> for each variant.
const buttonVariants = cva(
  "group/button inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-pill text-sm font-medium transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.98] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:stroke-[1.75] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-45 data-disabled:pointer-events-none data-disabled:opacity-45",
  {
    variants: {
      variant: {
        default: "bg-inverse text-on-inverse hover:bg-inverse/85 [--nub-bg:var(--color-brand)] [--nub-fg:var(--color-on-brand)]",
        accent: "bg-brand text-on-brand hover:brightness-95 [--nub-bg:var(--color-inverse)] [--nub-fg:var(--color-on-inverse)]",
        secondary: "bg-surface text-ink ring-1 ring-inset ring-line-strong hover:bg-hover [--nub-bg:var(--color-inverse)] [--nub-fg:var(--color-on-inverse)]",
        ghost: "text-ink hover:bg-hover [--nub-bg:var(--color-sunken)] [--nub-fg:var(--color-ink)]",
        danger: "bg-danger-soft text-danger hover:bg-danger hover:text-on-inverse [--nub-bg:var(--color-danger)] [--nub-fg:var(--color-on-inverse)]",
      },
      size: {
        default: "h-10 px-4",
        xs: "h-8 gap-1.5 px-3 text-xs [&_svg]:size-3.5",
        sm: "h-9 px-3.5",
        lg: "h-12 px-6 text-[15px]",
        icon: "size-10",
        "icon-xs": "size-8 [&_svg]:size-3.5",
        "icon-sm": "size-9",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

function Button({
  className,
  variant,
  size,
  ...props
}) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

// Trailing round arrow ("button in a button"). Put it last inside a Button and add pr-1.5 to the Button.
function ButtonNub({ icon: Icon = ArrowUpRight, className }) {
  return (
    <span
      aria-hidden="true"
      className={cn("ml-1 grid size-7 place-items-center rounded-pill bg-(--nub-bg) text-(--nub-fg) transition-transform duration-200 group-hover/button:translate-x-0.5", className)}
    >
      <Icon className="size-3.5" />
    </span>
  )
}

export { Button, ButtonNub, buttonVariants }
