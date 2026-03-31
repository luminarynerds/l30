import React from 'react';
import { EndOfShiftChecklist } from '@/components/staff/EndOfShiftChecklist';
import { StaffLayout } from '../../components/staff/StaffLayout'

/**
 * End-of-Shift Wrap-Up Page
 * Guides staff through completing their shift checklist and transition
 */
const EndOfShiftPage: React.FC = () => {
  return (

    <StaffLayout title="End Of Shift">    <div className="min-h-screen bg-gradient-to-br from-earth-50 to-earth-100 dark:from-earth-900 dark:to-earth-800 p-8">
      <div className="max-w-2xl mx-auto">
        <EndOfShiftChecklist />
      </div>
    </div>
  </StaffLayout>
  );
};

export default EndOfShiftPage;
