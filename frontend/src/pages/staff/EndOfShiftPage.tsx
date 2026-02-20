import React from 'react';
import { EndOfShiftChecklist } from '@/components/staff/EndOfShiftChecklist';

/**
 * End-of-Shift Wrap-Up Page
 * Guides staff through completing their shift checklist and transition
 */
const EndOfShiftPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-8">
      <div className="max-w-2xl mx-auto">
        <EndOfShiftChecklist />
      </div>
    </div>
  );
};

export default EndOfShiftPage;
