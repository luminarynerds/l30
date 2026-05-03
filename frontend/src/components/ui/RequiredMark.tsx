export function RequiredMark({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`text-red-600 ${className}`}>
      *
    </span>
  )
}
