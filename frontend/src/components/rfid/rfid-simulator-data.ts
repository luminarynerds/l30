import { BarChart3, Cpu, Tag, AlertTriangle, RefreshCw, List } from "lucide-react"

export const TABS = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "readers", label: "Simulated Readers", icon: Cpu },
  { id: "tags", label: "Tag Simulation", icon: Tag },
  { id: "security", label: "Security Alerts", icon: AlertTriangle },
  { id: "autoscan", label: "Auto-Scan", icon: RefreshCw },
  { id: "results", label: "Test Results", icon: List },
]
