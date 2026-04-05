import { Bug } from "lucide-react"
import { Link } from "react-router-dom"

export default function DemoBanner() {
  return (
    <div className="bg-amber-800 text-white text-center text-xs font-medium py-1.5 px-4 flex flex-col items-center gap-0.5">
      <span>Break something? <Link to="/contact" className="underline hover:text-amber-200">Report it.</Link></span>
      <span className="flex items-center gap-1">
        Earn a Bug Squasher badge. <Bug className="w-3 h-3" aria-hidden="true" />
      </span>
    </div>
  )
}
