import React, { useState, useEffect } from 'react';
import api from '../services/api';

interface PrintJob {
  id: number;
  job_name: string;
  pages: number;
  copies: number;
  release_code: string;
  status: string;
  cost: number;
}

export default function PrintReleaseStationPage() {
  const [releaseCode, setReleaseCode] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [printJob, setPrintJob] = useState<PrintJob | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cash'>('card');

  const handleReleasePrint = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      if (!releaseCode && !cardNumber) {
        throw new Error('Please enter release code or scan card');
      }

      // In a real implementation, this would look up the job by code or card
      // For now, we'll just show a simulated flow
      const response = await api.post('/print/release', {
        job_id: printJob?.id,
        release_station_id: 1, // Would be set by station hardware
        card_number_last_4: cardNumber.slice(-4),
      });

      setSuccess('Print job released successfully!');
      setPrintJob(null);
      setReleaseCode('');
      setCardNumber('');

      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to release print job');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Print Release Station</h1>
          <p className="text-gray-600">Retrieve your print jobs</p>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
            {success}
          </div>
        )}

        <form onSubmit={handleReleasePrint} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Release Code
            </label>
            <input
              type="text"
              value={releaseCode}
              onChange={(e) => setReleaseCode(e.target.value.toUpperCase())}
              placeholder="Enter 4-6 digit code"
              maxLength={6}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 text-center text-2xl font-mono tracking-widest"
            />
          </div>

          <div className="text-center text-gray-500">OR</div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Scan Library Card
            </label>
            <input
              type="text"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              placeholder="Scan card here..."
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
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
                <span className="ml-2">Pay with Cash</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 font-semibold text-lg"
          >
            {loading ? 'Processing...' : 'Release Prints'}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t">
          <p className="text-sm text-gray-600 text-center">
            💡 Tip: Your release code was provided via email or displayed when you submitted your print job.
          </p>
        </div>
      </div>
    </div>
  );
}
