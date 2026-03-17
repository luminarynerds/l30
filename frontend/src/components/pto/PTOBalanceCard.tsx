import React from 'react';
import { AlertCircle, CheckCircle, Calendar } from 'lucide-react';
import { useTranslation } from '@/i18n'

interface PTOBalance {
  id: number;
  pto_type: string;
  annual_allotment: number;
  accrued_days: number;
  used_days: number;
  pending_days: number;
  carryover_days: number;
  year: number;
}

interface Props {
  balance?: PTOBalance;
  isLoading?: boolean;
  onRequestClick?: () => void;
}

export const PTOBalanceCard: React.FC<Props> = ({ balance, isLoading, onRequestClick }) => {
  const { t } = useTranslation()
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6 animate-pulse">
        <div className="h-6 bg-earth-200 dark:bg-earth-600 rounded w-1/3 mb-4"></div>
        <div className="h-4 bg-earth-200 dark:bg-earth-600 rounded w-1/2"></div>
      </div>
    );
  }

  if (!balance) {
    return null;
  }

  const available = balance.accrued_days - balance.used_days - balance.pending_days;
  const utilizationPercent = ((balance.used_days + balance.pending_days) / balance.accrued_days) * 100;

  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg shadow-md border border-indigo-200 dark:border-indigo-800 p-6">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50 capitalize">
            {balance.pto_type.toLowerCase()} Days
          </h3>
          <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">{t('components.pto.pTOBalanceCard.availableDaysToUse')}</p>
        </div>
        <Calendar className="w-8 h-8 text-indigo-600" />
      </div>

      <div className="space-y-4">
        {/* Available Days - Main Metric */}
        <div className="bg-white dark:bg-earth-800 rounded-lg p-4 border-l-4 border-green-500">
          <p className="text-sm text-earth-600 dark:text-earth-300 mb-1">Days Available</p>
          <p className="text-3xl font-bold text-green-600">{available.toFixed(1)}</p>
          <p className="text-xs text-earth-600 dark:text-earth-300 mt-2">
            ✓ You have {available.toFixed(1)} days to use before year-end
          </p>
        </div>

        {/* Breakdown */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-white dark:bg-earth-800 rounded p-3">
            <p className="text-xs text-earth-600 dark:text-earth-300">Annual</p>
            <p className="text-lg font-semibold text-earth-900 dark:text-earth-50">{balance.annual_allotment}</p>
          </div>
          <div className="bg-white dark:bg-earth-800 rounded p-3">
            <p className="text-xs text-earth-600 dark:text-earth-300">Used</p>
            <p className="text-lg font-semibold text-earth-900 dark:text-earth-50">{balance.used_days}</p>
          </div>
          <div className="bg-white dark:bg-earth-800 rounded p-3">
            <p className="text-xs text-earth-600 dark:text-earth-300">Pending</p>
            <p className="text-lg font-semibold text-brand-accent dark:text-brand-accent-light">{balance.pending_days.toFixed(1)}</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-medium text-earth-700 dark:text-earth-200">Usage Progress</span>
            <span className="text-xs text-earth-600 dark:text-earth-300">{utilizationPercent.toFixed(0)}%</span>
          </div>
          <div className="w-full bg-earth-200 dark:bg-earth-600 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-indigo-500 to-blue-500 h-2 rounded-full transition-all"
              style={{ width: `${Math.min(utilizationPercent, 100)}%` }}
            ></div>
          </div>
        </div>

        {/* Messages */}
        {available > 0 && available <= 2 && (
          <div className="flex gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-amber-900 dark:text-amber-100">{t('components.pto.pTOBalanceCard.useYourTimeOff')}</p>
              <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                Only {available.toFixed(1)} days remaining. Taking time off refreshes you-don't let it expire!
              </p>
            </div>
          </div>
        )}

        {available > 2 && (
          <div className="flex gap-3 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-green-900 dark:text-green-100">{t('components.pto.pTOBalanceCard.timeOffIsnTWeakness')}</p>
              <p className="text-xs text-green-700 dark:text-green-300 mt-0.5">
                You deserve rest. Plan your vacation to come back refreshed and stronger!
              </p>
            </div>
          </div>
        )}

        {available <= 0 && balance.carryover_days > 0 && (
          <div className="flex gap-3 p-3 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg">
            <CheckCircle className="w-5 h-5 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-earth-900 dark:text-earth-200">Carryover Days Available</p>
              <p className="text-xs text-brand-accent dark:text-brand-accent-light mt-0.5">
                {balance.carryover_days.toFixed(1)} days carried over. Consider scheduling them soon.
              </p>
            </div>
          </div>
        )}

        {/* CTA Button */}
        <button
          onClick={onRequestClick}
          className="w-full mt-4 px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          Request Time Off
        </button>
      </div>
    </div>
  );
};
