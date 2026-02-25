import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/api';

interface Printer {
  id: number;
  name: string;
  location: string;
  status: string;
  black_toner_level?: number;
  paper_level?: number;
}

interface PrinterAlert {
  id: number;
  printer_name: string;
  printer_location: string;
  alert_type: string;
  severity: string;
  message: string;
}

interface PrintJob {
  id: number;
  job_name: string;
  pages: number;
  status: string;
  submitted_at: string;
}

export default function StaffPrintManagementPage() {
  const { user } = useAuth();
  const [printers, setPrinters] = useState<Printer[]>([]);
  const [alerts, setAlerts] = useState<PrinterAlert[]>([]);
  const [queue, setQueue] = useState<PrintJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('printers');

  useEffect(() => {
    if (user?.role !== 'staff' && user?.role !== 'admin') {
      return;
    }

    const fetchData = async () => {
      try {
        const [printersRes, alertsRes, queueRes] = await Promise.all([
          api.get('/print/printers'),
          api.get('/print/alerts'),
          api.get('/print/queue'),
        ]);

        setPrinters(printersRes.data);
        setAlerts(alertsRes.data);
        setQueue(queueRes.data.jobs || []);
      } catch (error: unknown) {
        console.error('Failed to fetch print management data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [user]);

  const handleResolveAlert = async (alertId: number) => {
    try {
      await api.post(`/print/alerts/${alertId}/resolve`);
      setAlerts(alerts.filter((a) => a.id !== alertId));
    } catch (error: unknown) {
      console.error('Failed to resolve alert:', error);
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4">
      <h1 className="text-3xl font-bold mb-6">Print Management Dashboard</h1>

      {/* Alerts Section */}
      {alerts.length > 0 && (
        <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4 mb-6 rounded">
          <h2 className="text-lg font-semibold text-red-800 dark:text-red-300 mb-3">Active Alerts ({alerts.length})</h2>
          <div className="space-y-2">
            {alerts.map((alert) => (
              <div key={alert.id} className="flex items-start justify-between bg-white dark:bg-earth-800 p-3 rounded">
                <div className="flex-1">
                  <p className="font-medium text-earth-800 dark:text-earth-100">{alert.printer_name}</p>
                  <p className="text-sm text-earth-600 dark:text-earth-400">{alert.message}</p>
                  <p className="text-xs text-earth-600 dark:text-earth-400 mt-1">{alert.printer_location}</p>
                </div>
                <button
                  onClick={() => handleResolveAlert(alert.id)}
                  className="ml-4 px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                >
                  Resolved
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-4 mb-6 border-b">
        <button
          onClick={() => setActiveTab('printers')}
          className={`px-4 py-2 font-semibold border-b-2 ${
            activeTab === 'printers' ? 'border-blue-600 text-blue-600' : 'border-transparent text-earth-600 dark:text-earth-400'
          }`}
        >
          Printers ({printers.length})
        </button>
        <button
          onClick={() => setActiveTab('queue')}
          className={`px-4 py-2 font-semibold border-b-2 ${
            activeTab === 'queue' ? 'border-blue-600 text-blue-600' : 'border-transparent text-earth-600 dark:text-earth-400'
          }`}
        >
          Print Queue ({queue.length})
        </button>
      </div>

      {loading ? (
        <div className="text-center py-8">Loading...</div>
      ) : (
        <>
          {/* Printers Tab */}
          {activeTab === 'printers' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {printers.map((printer) => (
                <div key={printer.id} className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-earth-800 dark:text-earth-100">{printer.name}</h3>
                      <p className="text-sm text-earth-600 dark:text-earth-400">{printer.location}</p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded text-xs font-semibold ${
                        printer.status === 'online'
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                          : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                      }`}
                    >
                      {printer.status.toUpperCase()}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {printer.black_toner_level !== undefined && (
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Black Toner</span>
                          <span>{printer.black_toner_level}%</span>
                        </div>
                        <div className="w-full bg-earth-200 dark:bg-earth-600 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${
                              printer.black_toner_level > 20 ? 'bg-earth-800' : 'bg-red-500'
                            }`}
                            style={{ width: `${printer.black_toner_level}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {printer.paper_level !== undefined && (
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Paper Level</span>
                          <span>{printer.paper_level}%</span>
                        </div>
                        <div className="w-full bg-earth-200 dark:bg-earth-600 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${
                              printer.paper_level > 15 ? 'bg-blue-500' : 'bg-orange-500'
                            }`}
                            style={{ width: `${printer.paper_level}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-4 border-t">
                    <button className="w-full px-3 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded hover:bg-blue-200 text-sm font-medium">
                      View Stats
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Queue Tab */}
          {activeTab === 'queue' && (
            <div className="bg-white dark:bg-earth-800 rounded-lg shadow overflow-hidden">
              <table className="w-full">
                <thead className="bg-earth-50 dark:bg-earth-900 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-earth-700 dark:text-earth-200">Job Name</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-earth-700 dark:text-earth-200">Pages</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-earth-700 dark:text-earth-200">Status</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-earth-700 dark:text-earth-200">Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-earth-600 dark:text-earth-400">
                        No jobs in queue
                      </td>
                    </tr>
                  ) : (
                    queue.map((job) => (
                      <tr key={job.id} className="border-b hover:bg-earth-50 dark:hover:bg-earth-800">
                        <td className="px-6 py-3 text-sm text-earth-900 dark:text-earth-50">{job.job_name}</td>
                        <td className="px-6 py-3 text-sm text-earth-900 dark:text-earth-50">{job.pages}</td>
                        <td className="px-6 py-3 text-sm">
                          <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded text-xs font-semibold">
                            {job.status}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-sm text-earth-600 dark:text-earth-400">
                          {new Date(job.submitted_at).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
