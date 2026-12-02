import * as React from "react"

import { cn } from "@/lib/utils"

// variant="bezel": the card sits in a thin translucent shell (double bezel), for hero or summary cards.
function Card({
  className,
  size = "default",
  variant = "default",
  ...props
}) {
  const card = (
    <div
      data-slot="card"
      data-size={size}
      className={cn(
        "group/card flex flex-col gap-(--card-spacing) rounded-card bg-surface py-(--card-spacing) text-ink [--card-spacing:--spacing(6)] data-[size=sm]:[--card-spacing:--spacing(4)]",
        variant === "bezel" ? "shadow-[var(--shadow-bezel),var(--shadow-e1)]" : "ring-1 ring-line",
        variant === "default" && className,
      )}
      {...props}
    />
  )
  if (variant !== "bezel") return card
  return (
    <div data-slot="card-shell" className={cn("rounded-shell bg-shell p-1.5 ring-1 ring-hairline", className)}>
      {card}
    </div>
  )
}

function CardHeader({
  className,
  ...props
}) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-(--card-spacing)",
        className,
      )}
      {...props}
    />
  )
}

function CardTitle({
  className,
  ...props
}) {
  return (
    <div
      data-slot="card-title"
      className={cn("text-base font-semibold leading-snug tracking-tight", className)}
      {...props}
    />
  )
}

function CardDescription({
  className,
  ...props
}) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-sm text-ink-2", className)}
      {...props}
    />
  )
}

function CardAction({
  className,
  ...props
}) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className,
      )}
      {...props}
    />
  )
}

function CardContent({
  className,
  ...props
}) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-(--card-spacing)", className)}
      {...props}
    />
  )
}

function CardFooter({
  className,
  ...props
}) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center px-(--card-spacing) [.border-t]:pt-(--card-spacing)",
        className,
      )}
      {...props}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent,
  CardAction,
}
