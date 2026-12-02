import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({
  className,
  ...props
}) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-[96px] w-full py-2.5 leading-relaxed rounded-field bg-sunken px-3.5 text-[15px] text-ink ring-1 ring-inset ring-transparent transition-[box-shadow,background-color] duration-150 placeholder:text-ink-3 hover:bg-hover focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-2 aria-invalid:ring-danger",
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
