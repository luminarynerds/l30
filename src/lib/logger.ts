/**
 * Simple logging utility for the LSC Library
 * Provides console-based logging with log level support
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const logger = {
  debug: (...args: any[]) => console.debug(...args),
  info: (...args: any[]) => console.info(...args),
  warn: (...args: any[]) => console.warn(...args),
  error: (...args: any[]) => console.error(...args),
};

export default logger;
