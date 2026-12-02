import { cn } from "@/lib/utils"

// Pill-shaped filter switch. options: [{ value, label, count? }].
function Segmented({ options, value, onChange, label, className }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex gap-0.5 rounded-pill bg-sunken p-1", className)}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill px-3.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-focus",
              active ? "bg-surface text-ink shadow-e1" : "text-ink-2 hover:text-ink",
            )}
          >
            {option.label}
            {option.count !== undefined && <span className="font-mono text-[11px] text-ink-3">{option.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

export { Segmented }
