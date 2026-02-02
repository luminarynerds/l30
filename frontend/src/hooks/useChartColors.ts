import { useMemo } from 'react'
import { useThemeToggle } from './useThemeToggle'

/**
 * Theme-aware chart colors for Recharts components
 * Provides consistent colors that adapt to light/dark mode
 */
export interface ChartColorPalette {
  // Primary chart colors (for data series) - tuple type for proper typing
  primary: readonly [string, string, string, string, string, string, string, string]
  // Grid and axis colors
  grid: string
  axis: string
  // Tooltip styles
  tooltip: {
    background: string
    border: string
    text: string
  }
  // Status colors
  status: {
    success: string
    warning: string
    danger: string
    info: string
  }
  // Semantic colors for specific use cases
  orange: string
  brown: string
  teal: string
  coral: string
  darkTeal: string
  darkBlue: string
}

/**
 * Get a color from an array by index, wrapping if needed
 */
export function getColor(colors: readonly string[], index: number): string {
  return colors[index % colors.length] ?? colors[0] ?? '#E07A3A'
}

// Light mode colors
const LIGHT_COLORS: ChartColorPalette = {
  primary: [
    '#E07A3A', // lsc-orange
    '#6A4C3B', // lsc-brown
    '#2C2520', // lsc-dark
    '#86C5C1', // teal
    '#F4A261', // sandy
    '#E76F51', // coral
    '#2A9D8F', // dark teal
    '#264653', // dark blue
  ] as const,
  grid: '#e5e7eb',
  axis: '#6b7280',
  tooltip: {
    background: '#ffffff',
    border: '#e5e7eb',
    text: '#1f2937',
  },
  status: {
    success: '#22c55e',
    warning: '#eab308',
    danger: '#ef4444',
    info: '#3b82f6',
  },
  orange: '#E07A3A',
  brown: '#6A4C3B',
  teal: '#86C5C1',
  coral: '#E76F51',
  darkTeal: '#2A9D8F',
  darkBlue: '#264653',
}

// Dark mode colors - adjusted for better visibility
const DARK_COLORS: ChartColorPalette = {
  primary: [
    '#F59E0B', // brighter orange
    '#D4A574', // lighter brown
    '#E8D5C4', // light cream
    '#6EE7E7', // bright teal
    '#FCD34D', // bright sandy
    '#FB923C', // bright coral
    '#5EEAD4', // bright dark teal
    '#7DD3FC', // bright blue
  ] as const,
  grid: '#374151',
  axis: '#9CA3AF',
  tooltip: {
    background: '#1F2937',
    border: '#374151',
    text: '#F3F4F6',
  },
  status: {
    success: '#4ade80',
    warning: '#fbbf24',
    danger: '#f87171',
    info: '#60a5fa',
  },
  orange: '#F59E0B',
  brown: '#D4A574',
  teal: '#6EE7E7',
  coral: '#FB923C',
  darkTeal: '#5EEAD4',
  darkBlue: '#7DD3FC',
}

/**
 * Hook to get theme-aware colors for charts
 * @returns ChartColorPalette with colors appropriate for current theme
 */
export function useChartColors(): ChartColorPalette & { isDark: boolean } {
  const { isDark } = useThemeToggle()

  const colors = useMemo(() => {
    return isDark ? DARK_COLORS : LIGHT_COLORS
  }, [isDark])

  return { ...colors, isDark }
}

/**
 * Get tooltip content style object for Recharts Tooltip component
 */
export function useChartTooltipStyle(): React.CSSProperties {
  const { tooltip } = useChartColors()

  return useMemo(() => ({
    backgroundColor: tooltip.background,
    border: `1px solid ${tooltip.border}`,
    borderRadius: '8px',
    color: tooltip.text,
  }), [tooltip])
}

/**
 * Simplified arrays for common chart use cases
 */
export function useChartPrimaryColors(): readonly [string, string, string, string, string, string, string, string] {
  const { primary } = useChartColors()
  return primary
}

/**
 * Get colors for lost/damaged reports
 */
export function useLostDamagedColors(): readonly [string, string, string, string, string, string] {
  const { isDark } = useThemeToggle()

  return useMemo(() => {
    if (isDark) {
      return ['#F59E0B', '#D4A574', '#FB7185', '#E8D5C4', '#FCD34D', '#FDBA74'] as const
    }
    return ['#E07A2B', '#8B4513', '#D2691E', '#CD853F', '#DEB887', '#F4A460'] as const
  }, [isDark])
}

/**
 * Get colors for room reservation reports
 */
export function useRoomReservationColors(): {
  primary: string
  secondary: string
  danger: string
  success: string
  info: string
  warning: string
  purple: string
  pink: string
  grid: string
  axis: string
  tooltipBg: string
  tooltipBorder: string
} {
  const { isDark } = useThemeToggle()

  return useMemo(() => {
    if (isDark) {
      return {
        primary: '#F59E0B',
        secondary: '#6EE7B7',
        danger: '#F87171',
        success: '#4ADE80',
        info: '#60A5FA',
        warning: '#FBBF24',
        purple: '#A78BFA',
        pink: '#F472B6',
        grid: '#374151',
        axis: '#9CA3AF',
        tooltipBg: '#1F2937',
        tooltipBorder: '#374151',
      }
    }
    return {
      primary: '#D97706',
      secondary: '#4A6B5D',
      danger: '#DC2626',
      success: '#059669',
      info: '#3B82F6',
      warning: '#F59E0B',
      purple: '#7C3AED',
      pink: '#EC4899',
      grid: '#F0EDE8',
      axis: '#8B7B6A',
      tooltipBg: '#F9F7F4',
      tooltipBorder: '#E5E1DB',
    }
  }, [isDark])
}

/**
 * Get colors for makerspace reports
 */
export function useMakerspaceColors(): readonly [string, string, string, string, string, string] {
  const { isDark } = useThemeToggle()

  return useMemo(() => {
    if (isDark) {
      return ['#6EE7B7', '#F59E0B', '#F87171', '#A78BFA', '#4ADE80', '#FB923C'] as const
    }
    return ['#4A6B5D', '#D97706', '#DC2626', '#7C3AED', '#059669', '#EA580C'] as const
  }, [isDark])
}

/**
 * Get status color map for strategic analytics
 */
export function useStrategicStatusColors(): Record<string, string> {
  const { isDark } = useThemeToggle()

  return useMemo(() => {
    if (isDark) {
      return {
        completed: '#60a5fa',
        on_track: '#4ade80',
        at_risk: '#fbbf24',
        delayed: '#f87171',
        not_started: '#9ca3af',
      }
    }
    return {
      completed: '#3b82f6',
      on_track: '#22c55e',
      at_risk: '#eab308',
      delayed: '#ef4444',
      not_started: '#9ca3af',
    }
  }, [isDark])
}

/**
 * Get colors for usage statistics
 */
export function useUsageStatisticsColors(): {
  primary: string
  secondary: string
  grid: string
  axis: string
} {
  const { isDark } = useThemeToggle()

  return useMemo(() => {
    if (isDark) {
      return {
        primary: '#F59E0B',
        secondary: '#A78BFA',
        grid: '#374151',
        axis: '#9CA3AF',
      }
    }
    return {
      primary: '#E97D30',
      secondary: '#8884d8',
      grid: '#e5e7eb',
      axis: '#6b7280',
    }
  }, [isDark])
}

export default useChartColors
