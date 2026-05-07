/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-refresh/only-export-components */
/**
 * Plain Language Text Component
 *
 * Component wrapper that automatically transforms child text content
 * to plain language when enabled.
 *
 * @module PlainLanguageText
 */

import { ReactNode, useMemo } from 'react';
import { usePlainLanguage } from '../hooks/usePlainLanguage';

/**
 * Props for PlainLanguageText component
 */
export interface PlainLanguageTextProps {
  /** Text content to potentially transform */
  children: string;

  /** Whether to force transformation even if setting is disabled */
  forceTransform?: boolean;

  /** Custom transformation options */
  options?: {
    expandAcronyms?: boolean;
    simplifyPhrases?: boolean;
    replaceJargon?: boolean;
    preserveCase?: boolean;
  };

  /** Component to render (default: 'span') */
  as?: keyof JSX.IntrinsicElements;

  /** CSS classes */
  className?: string;

  /** Show reading level indicator (development only) */
  showReadingLevel?: boolean;
}

/**
 * Plain Language Text Component
 *
 * Automatically transforms text to plain language when enabled.
 * Useful for wrapping UI text that may contain jargon.
 *
 * @example
 * ```tsx
 * <PlainLanguageText>
 *   Please authenticate your credentials to access the circulation system.
 * </PlainLanguageText>
 * // When enabled, displays:
 * // "Please log in with your username and password to access the borrowing system."
 * ```
 */
export function PlainLanguageText({
  children,
  forceTransform = false,
  options,
  as: Component = 'span',
  className,
  showReadingLevel = false,
}: PlainLanguageTextProps) {
  const { isEnabled, transform, getReadingLevel } = usePlainLanguage();

  /**
   * Transformed text (memoized)
   */
  const transformedText = useMemo(() => {
    if (!isEnabled && !forceTransform) return children;
    return transform(children, options);
  }, [children, isEnabled, forceTransform, transform, options]);

  /**
   * Reading level (development only)
   */
  const readingLevel = useMemo(() => {
    if (!showReadingLevel || !import.meta.env.DEV) return null;
    return getReadingLevel(transformedText);
  }, [showReadingLevel, transformedText, getReadingLevel]);

  return (
    <>
      <Component className={className}>{transformedText}</Component>
      {readingLevel !== null && (
        <span className="ml-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70" title="Reading level">
          (Grade {readingLevel})
        </span>
      )}
    </>
  );
}

/**
 * Plain Language Heading Component
 */
export function PlainLanguageHeading({
  level = 2,
  children,
  className,
  ...props
}: {
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  children: string;
  className?: string;
} & Omit<PlainLanguageTextProps, 'as' | 'children'>) {
  const Component = `h${level}` as keyof JSX.IntrinsicElements;
  return (
    <PlainLanguageText as={Component} {...(className !== undefined ? { className } : {})} {...props}>
      {children}
    </PlainLanguageText>
  );
}

/**
 * Plain Language Paragraph Component
 */
export function PlainLanguageParagraph({
  children,
  className,
  ...props
}: {
  children: string;
  className?: string;
} & Omit<PlainLanguageTextProps, 'as' | 'children'>) {
  return (
    <PlainLanguageText as="p" {...(className !== undefined ? { className } : {})} {...props}>
      {children}
    </PlainLanguageText>
  );
}

/**
 * Higher-order component for plain language transformation
 *
 * @example
 * ```tsx
 * const SimplifiedButton = withPlainLanguage(Button);
 * <SimplifiedButton>Authenticate</SimplifiedButton>
 * // Displays: "Log in"
 * ```
 */
export function withPlainLanguage<P extends { children?: ReactNode }>(
  Component: React.ComponentType<P>
) {
  return function PlainLanguageWrapper(props: P) {
    const { children, ...rest } = props;
    const { isEnabled, transform } = usePlainLanguage();

    const transformedChildren = useMemo(() => {
      if (!children || typeof children !== 'string' || !isEnabled) {
        return children;
      }
      return transform(children);
    }, [children, isEnabled, transform]);

    return <Component {...(rest as P)}>{transformedChildren}</Component>;
  };
}

export default PlainLanguageText;
