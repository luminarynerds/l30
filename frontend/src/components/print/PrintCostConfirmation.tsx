import React, { useState } from 'react';
import api from '../../api/api';

interface PrintCostConfirmationProps {
  onClose: () => void;
}

export default function PrintCostConfirmation({ onClose }: PrintCostConfirmationProps) {
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cash' | 'account_balance'>('card');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pendingJob = JSON.parse(localStorage.getItem('pendingPrintJob') || '{}');
  const totalCost = pendingJob.cost || 0;
  const releaseCode = pendingJob.release_code || 'N/A';

  const handlePayment = async () => {
    setLoading(true);
    setError(null);

    try {
      await api.post('/print/pay', {
        job_id: pendingJob.id,
        payment_method: paymentMethod,
        payment_reference: `PRINT-${pendingJob.id}-${Date.now()}`,
      });

      // Show success and redirect to release station
      alert(`Payment processed! Your release code is: ${releaseCode}\n\nPlease go to the print release station to collect your prints.`);
      localStorage.removeItem('pendingPrintJob');
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg max-w-md w-full mx-4 p-6">
        <h2 className="text-2xl font-bold mb-4">Confirm Print Payment</h2>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <div className="bg-earth-50 rounded-lg p-4 mb-6">
          <div className="mb-4">
            <p className="text-sm text-earth-600">Job Name</p>
            <p className="font-semibold">{pendingJob.job_name}</p>
          </div>
          <div className="mb-4">
            <p className="text-sm text-earth-600">Total Pages</p>
            <p className="font-semibold">{pendingJob.pages * pendingJob.copies}</p>
          </div>
          <div className="border-t pt-4">
            <div className="flex justify-between items-center">
              <span className="font-semibold">Total Cost:</span>
              <span className="text-2xl font-bold text-blue-600">${totalCost.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-earth-700 mb-3">
            Payment Method
          </label>
          <div className="space-y-2">
            <label className="flex items-center">
              <input
                type="radio"
                value="card"
                checked={paymentMethod === 'card'}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="rounded-full"
              />
              <span className="ml-2">Credit/Debit Card</span>
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                value="cash"
                checked={paymentMethod === 'cash'}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="rounded-full"
              />
              <span className="ml-2">Cash (at release station)</span>
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                value="account_balance"
                checked={paymentMethod === 'account_balance'}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="rounded-full"
              />
              <span className="ml-2">Account Balance</span>
            </label>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-6">
          <p className="text-sm text-blue-700">
            <strong>Your Release Code:</strong> <span className="font-mono font-bold text-lg">{releaseCode}</span>
          </p>
          <p className="text-sm text-blue-600 mt-2">
            Save this code to collect your prints at any print release station.
          </p>
        </div>

        <div className="flex gap-4">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-earth-300 rounded-lg text-earth-700 hover:bg-earth-50"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={handlePayment}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-earth-400"
          >
            {loading ? 'Processing...' : `Pay $${totalCost.toFixed(2)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
