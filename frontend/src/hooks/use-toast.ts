import { useCallback } from 'react';

interface ToastOptions {
  title?: string;
  description?: string;
  variant?: 'default' | 'destructive';
  duration?: number;
}

interface ToastReturn {
  toast: (options: ToastOptions) => void;
  dismiss: (id?: string) => void;
}

export function useToast(): ToastReturn {
  const toast = useCallback((options: ToastOptions) => {
    // Toast implementation placeholder
    console.log('Toast:', options.title, options.description);
  }, []);

  const dismiss = useCallback((_id?: string) => {
    // Dismiss implementation placeholder
  }, []);

  return { toast, dismiss };
}
