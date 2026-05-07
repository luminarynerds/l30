/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Hook to dynamically load OpenDyslexic font
 * Only loads when dyslexia mode is enabled for performance
 */

import { useEffect, useRef } from "react";

const FONT_CSS_ID = "opendyslexic-font-css";
const FONT_CSS_PATH = "/fonts/opendyslexic.css";
const DYSLEXIC_FONT_CDN = import.meta.env.VITE_DYSLEXIC_FONT_CDN_URL || "https://cdn.jsdelivr.net/gh/antijingoist/opendyslexic@master/compiled/";

/**
 * Dynamically load OpenDyslexic font stylesheet
 * Only loads once, removes when no longer needed
 */
export function useDyslexicFont(enabled: boolean) {
  const loadedRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      // Remove font stylesheet if it exists
      const existingLink = document.getElementById(FONT_CSS_ID);
      if (existingLink) {
        existingLink.remove();
        loadedRef.current = false;
      }
      return;
    }

    // Load font stylesheet if not already loaded
    if (!loadedRef.current) {
      const link = document.createElement("link");
      link.id = FONT_CSS_ID;
      link.rel = "stylesheet";
      link.href = FONT_CSS_PATH;
      link.type = "text/css";

      // Add to document head
      document.head.appendChild(link);
      loadedRef.current = true;

      // Preload fonts using working CDN path (GitHub CDN, .otf format)
      const fonts = [
        "OpenDyslexic-Regular.otf",
        "OpenDyslexic-Bold.otf",
      ];

      fonts.forEach((fontFile) => {
        const preload = document.createElement("link");
        preload.rel = "preload";
        preload.as = "font";
        preload.type = "font/otf";
        preload.href = `${DYSLEXIC_FONT_CDN}${fontFile}`;
        preload.crossOrigin = "anonymous";
        document.head.appendChild(preload);
      });
    }
  }, [enabled]);
}
