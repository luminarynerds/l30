/* eslint-disable @typescript-eslint/no-empty-object-type */
 
import React from 'react';

interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {}

export function Label({ children, className, ...props }: LabelProps) {
  return <label className={className} {...props}>{children}</label>;
}
