export interface StreamingFeatureCarrier {
  configuration?: Record<string, unknown> | null
}

/**
 * Streaming can be disabled via organization feature configuration without schema changes.
 * Supports either a top-level `streaming_enabled` flag or nested `streaming.enabled`.
 */
export function isStreamingEnabled(features: StreamingFeatureCarrier | null): boolean {
  const config = features?.configuration
  if (!config || typeof config !== 'object') return true

  const topLevel = config.streaming_enabled
  if (typeof topLevel === 'boolean') {
    return topLevel
  }

  const nestedStreaming = config.streaming
  if (nestedStreaming && typeof nestedStreaming === 'object' && !Array.isArray(nestedStreaming)) {
    const nestedEnabled = (nestedStreaming as Record<string, unknown>).enabled
    if (typeof nestedEnabled === 'boolean') {
      return nestedEnabled
    }
  }

  return true
}
