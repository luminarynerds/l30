/* eslint-disable react-hooks/set-state-in-effect */
/**
 * Reduced Data Mode Hook
 *
 * Provides reduced data mode support for users on slow connections
 * or with data caps. Reduces image quality, disables autoplay,
 * and optimizes network requests.
 */

import { useState, useEffect, useCallback, useMemo } from 'react';

/**
 * Connection quality levels
 */
export type ConnectionQuality = 'fast' | 'moderate' | 'slow' | 'offline';

/**
 * Network information from Navigator API
 */
interface NetworkInformation {
  effectiveType: '4g' | '3g' | '2g' | 'slow-2g';
  downlink: number;
  rtt: number;
  saveData: boolean;
  type?: string;
}

/**
 * Reduced data mode state
 */
export interface ReducedDataState {
  /** Whether reduced data mode is active */
  isReducedData: boolean;
  /** Current connection quality */
  connectionQuality: ConnectionQuality;
  /** Whether user has data saver enabled in browser */
  saveDataEnabled: boolean;
  /** Whether currently offline */
  isOffline: boolean;
  /** Effective connection type */
  effectiveType: string;
  /** Estimated downlink speed in Mbps */
  downlink: number;
  /** Round-trip time in ms */
  rtt: number;
  /** Enable reduced data mode manually */
  enable: () => void;
  /** Disable reduced data mode */
  disable: () => void;
  /** Toggle reduced data mode */
  toggle: () => void;
  /** Get optimized image URL based on current mode */
  getOptimizedImageUrl: (url: string, options?: ImageOptimizeOptions) => string;
  /** Check if a resource should be loaded */
  shouldLoadResource: (type: ResourceType) => boolean;
}

interface ImageOptimizeOptions {
  /** Maximum width for reduced mode */
  maxWidth?: number;
  /** Quality percentage (1-100) */
  quality?: number;
  /** Format preference */
  format?: 'webp' | 'jpeg' | 'png' | 'auto';
}

type ResourceType =
  | 'image'
  | 'video'
  | 'audio'
  | 'font'
  | 'animation'
  | 'prefetch'
  | 'analytics';

/**
 * Get network information from browser
 */
function getNetworkInfo(): NetworkInformation | null {
  if (typeof navigator === 'undefined') return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const connection = (navigator as any).connection ||
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigator as any).mozConnection ||
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigator as any).webkitConnection;

  if (!connection) return null;

  return {
    effectiveType: connection.effectiveType || '4g',
    downlink: connection.downlink || 10,
    rtt: connection.rtt || 50,
    saveData: connection.saveData || false,
    type: connection.type,
  };
}

/**
 * Determine connection quality from network info
 */
function getConnectionQuality(info: NetworkInformation | null, isOffline: boolean): ConnectionQuality {
  if (isOffline) return 'offline';
  if (!info) return 'fast';

  // Check effective type
  if (info.effectiveType === 'slow-2g' || info.effectiveType === '2g') {
    return 'slow';
  }

  if (info.effectiveType === '3g') {
    return 'moderate';
  }

  // Check RTT (round-trip time)
  if (info.rtt > 500) return 'slow';
  if (info.rtt > 200) return 'moderate';

  // Check downlink speed
  if (info.downlink < 1) return 'slow';
  if (info.downlink < 5) return 'moderate';

  return 'fast';
}

/**
 * Storage key for manual preference
 */
const STORAGE_KEY = 'a11y-reduced-data-mode';

/**
 * Hook for reduced data mode
 *
 * @example
 * const { isReducedData, getOptimizedImageUrl, shouldLoadResource } = useReducedData();
 *
 * // Optimize images
 * <img src={getOptimizedImageUrl(originalUrl)} />
 *
 * // Conditionally load resources
 * {shouldLoadResource('video') && <video src={videoUrl} />}
 */
export function useReducedData(): ReducedDataState {
  const [manualOverride, setManualOverride] = useState<boolean | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [networkInfo, setNetworkInfo] = useState<NetworkInformation | null>(null);

  // Load manual preference from storage
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== null) {
      setManualOverride(stored === 'true');
    }
  }, []);

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    setIsOffline(!navigator.onLine);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Monitor network changes
  useEffect(() => {
    const updateNetworkInfo = () => {
      setNetworkInfo(getNetworkInfo());
    };

    updateNetworkInfo();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const connection = (navigator as any).connection ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (navigator as any).mozConnection ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (navigator as any).webkitConnection;

    if (connection) {
      connection.addEventListener('change', updateNetworkInfo);
      return () => connection.removeEventListener('change', updateNetworkInfo);
    }
  }, []);

  // Calculate derived values
  const connectionQuality = useMemo(
    () => getConnectionQuality(networkInfo, isOffline),
    [networkInfo, isOffline]
  );

  const saveDataEnabled = networkInfo?.saveData || false;

  // Determine if reduced data mode should be active
  const isReducedData = useMemo(() => {
    // Manual override takes precedence
    if (manualOverride !== null) {
      return manualOverride;
    }

    // Auto-enable based on conditions
    if (saveDataEnabled) return true;
    if (isOffline) return true;
    if (connectionQuality === 'slow') return true;

    return false;
  }, [manualOverride, saveDataEnabled, isOffline, connectionQuality]);

  // Apply reduced data CSS class
  useEffect(() => {
    const html = document.documentElement;
    if (isReducedData) {
      html.classList.add('reduced-data');
    } else {
      html.classList.remove('reduced-data');
    }
  }, [isReducedData]);

  /**
   * Enable reduced data mode
   */
  const enable = useCallback(() => {
    setManualOverride(true);
    localStorage.setItem(STORAGE_KEY, 'true');
  }, []);

  /**
   * Disable reduced data mode
   */
  const disable = useCallback(() => {
    setManualOverride(false);
    localStorage.setItem(STORAGE_KEY, 'false');
  }, []);

  /**
   * Toggle reduced data mode
   */
  const toggle = useCallback(() => {
    const newValue = !isReducedData;
    setManualOverride(newValue);
    localStorage.setItem(STORAGE_KEY, String(newValue));
  }, [isReducedData]);

  /**
   * Get optimized image URL
   */
  const getOptimizedImageUrl = useCallback(
    (url: string, options: ImageOptimizeOptions = {}): string => {
      if (!isReducedData) return url;

      const {
        maxWidth = 800,
        quality = 60,
      } = options;

      // If it's already a data URL or blob, return as-is
      if (url.startsWith('data:') || url.startsWith('blob:')) {
        return url;
      }

      // Check if it's an image service URL that supports params
      // Common patterns: Cloudinary, Imgix, Cloudflare Images, etc.
      try {
        const urlObj = new URL(url);

        // Cloudinary
        if (urlObj.hostname.includes('cloudinary')) {
          // Insert transformation before /upload/
          return url.replace('/upload/', `/upload/w_${maxWidth},q_${quality},f_auto/`);
        }

        // Imgix
        if (urlObj.hostname.includes('imgix')) {
          urlObj.searchParams.set('w', String(maxWidth));
          urlObj.searchParams.set('q', String(quality));
          urlObj.searchParams.set('auto', 'format,compress');
          return urlObj.toString();
        }

        // Generic: add query params (may not work for all services)
        if (url.includes('?')) {
          return `${url}&w=${maxWidth}&q=${quality}`;
        }
        return `${url}?w=${maxWidth}&q=${quality}`;
      } catch {
        return url;
      }
    },
    [isReducedData]
  );

  /**
   * Check if a resource type should be loaded
   */
  const shouldLoadResource = useCallback(
    (type: ResourceType): boolean => {
      if (!isReducedData) return true;

      switch (type) {
        case 'image':
          // Load images but optimize them
          return true;

        case 'video':
        case 'audio':
          // Don't autoload media in reduced mode
          return false;

        case 'font':
          // Use system fonts instead
          return connectionQuality !== 'slow';

        case 'animation':
          // Disable animations
          return false;

        case 'prefetch':
          // Disable prefetching
          return false;

        case 'analytics':
          // Allow essential analytics only
          return connectionQuality !== 'slow';

        default:
          return true;
      }
    },
    [isReducedData, connectionQuality]
  );

  return {
    isReducedData,
    connectionQuality,
    saveDataEnabled,
    isOffline,
    effectiveType: networkInfo?.effectiveType || '4g',
    downlink: networkInfo?.downlink || 10,
    rtt: networkInfo?.rtt || 50,
    enable,
    disable,
    toggle,
    getOptimizedImageUrl,
    shouldLoadResource,
  };
}

/**
 * Image component props for reduced data mode
 */
export interface ReducedDataImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  /** High-quality source */
  src: string;
  /** Low-quality placeholder for reduced mode */
  lowQualitySrc?: string;
  /** Maximum width in reduced mode */
  reducedMaxWidth?: number;
}

export default useReducedData;
