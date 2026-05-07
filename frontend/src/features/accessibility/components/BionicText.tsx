/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-refresh/only-export-components */
/**
 * Bionic Text Component
 *
 * Renders text with bionic reading formatting when enabled.
 * Bolds the first portion of each word to guide the eye and
 * improve reading speed for neurodivergent readers.
 */

import { useMemo } from 'react';
import { useBionicReading } from '../hooks/useBionicReading';

interface BionicTextProps {
  /** Text content to transform */
  children: string;
  /** HTML element to render as */
  as?: 'p' | 'span' | 'div' | 'li' | 'td' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  /** Additional CSS classes */
  className?: string;
  /** Override bionic reading setting */
  enabled?: boolean;
}

/**
 * Component that renders text with bionic reading formatting
 *
 * @example
 * <BionicText>This text will have bionic formatting when enabled</BionicText>
 *
 * @example
 * <BionicText as="h2" className="text-xl">Heading with bionic reading</BionicText>
 */
export function BionicText({
  children,
  as: Component = 'span',
  className = '',
  enabled,
}: BionicTextProps) {
  const { isEnabled, transformToJSX } = useBionicReading();
  const shouldTransform = enabled !== undefined ? enabled : isEnabled;

  const content = useMemo(() => {
    if (!shouldTransform || typeof children !== 'string') {
      return children;
    }
    return transformToJSX(children);
  }, [children, shouldTransform, transformToJSX]);

  return <Component className={className}>{content}</Component>;
}

/**
 * Higher-order component to wrap any component with bionic reading support
 *
 * @example
 * const BionicParagraph = withBionicReading('p');
 * <BionicParagraph>Text content here</BionicParagraph>
 */
export function withBionicReading<P extends { children?: React.ReactNode }>(
  WrappedComponent: React.ComponentType<P>
) {
  return function BionicWrapper(props: P) {
    const { children, ...rest } = props;
    const { isEnabled, transformToJSX } = useBionicReading();

    if (!isEnabled || typeof children !== 'string') {
      return <WrappedComponent {...props} />;
    }

    const transformedContent = transformToJSX(children);
    return <WrappedComponent {...(rest as P)}>{transformedContent}</WrappedComponent>;
  };
}

export default BionicText;
