/** Staff page for computer management and statistics. */

import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { GuestPassForm, GuestPassFormData } from "../components/GuestPassForm";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Activity, Users, Clock, TrendingUp, Ticket } from "lucide-react";
import { API_BASE } from '@/api/types'

export function StaffComputerManagementPage() {
  const [activeTab, setActiveTab] = useState<"overview" | "guest-passes" | "statistics">("overview");
  const [selectedDays, setSelectedDays] = useState(7);

  // Fetch system stats
  const { data: statsData } = useQuery({
    queryKey: ["computer-stats", selectedDays],
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/stats/system?days=${selectedDays}`);
      return response.json();
    },
  });

  const handleCreateGuestPass = async (data: GuestPassFormData) => {
    try {
      const response = await fetch(`${API_BASE}/computers/guest-passes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        const guestPass = await response.json();
        alert(`Guest pass created: ${guestPass.pass_code}`);
        // Reset form
      } else {
        alert("Failed to create guest pass");
      }
    } catch (error) {
      console.error("Error creating guest pass:", error);
      alert("Error creating guest pass");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-50 mb-2">
          Computer Management
        </h1>
        <p className="text-earth-600 dark:text-earth-300">Manage computers, issue guest passes, and view usage statistics.</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-earth-200 dark:border-earth-700 mb-6">
        <button
          onClick={() => setActiveTab("overview")}
          className={`px-4 py-3 font-medium border-b-2 transition-colors ${
            activeTab === "overview"
              ? "border-lsc-orange text-lsc-orange dark:text-lsc-orange-light"
              : "border-transparent text-earth-600 hover:text-earth-900 dark:text-earth-50 dark:hover:text-earth-100"
          }`}
        >
          <Activity className="inline w-5 h-5 mr-2" />
          Overview
        </button>
        <button
          onClick={() => setActiveTab("guest-passes")}
          className={`px-4 py-3 font-medium border-b-2 transition-colors ${
            activeTab === "guest-passes"
              ? "border-lsc-orange text-lsc-orange dark:text-lsc-orange-light"
              : "border-transparent text-earth-600 hover:text-earth-900 dark:text-earth-50 dark:hover:text-earth-100"
          }`}
        >
          <Ticket className="inline w-5 h-5 mr-2" />
          Guest Passes
        </button>
        <button
          onClick={() => setActiveTab("statistics")}
          className={`px-4 py-3 font-medium border-b-2 transition-colors ${
            activeTab === "statistics"
              ? "border-lsc-orange text-lsc-orange dark:text-lsc-orange-light"
              : "border-transparent text-earth-600 hover:text-earth-900 dark:text-earth-50 dark:hover:text-earth-100"
          }`}
        >
          <TrendingUp className="inline w-5 h-5 mr-2" />
          Statistics
        </button>
      </div>

      {/* Overview Tab */}
      {activeTab === "overview" && (
        <div>
          {/* Stats Summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white dark:bg-earth-800 rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-earth-600 dark:text-earth-300 text-sm">Total Reservations</p>
                  <p className="text-3xl font-bold text-earth-900 dark:text-earth-50">
                    {statsData?.total_reservations || 0}
                  </p>
                </div>
                <Activity className="w-8 h-8 text-earth-500 opacity-50" />
              </div>
            </div>

            <div className="bg-white dark:bg-earth-800 rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-earth-600 dark:text-earth-300 text-sm">Completed Sessions</p>
                  <p className="text-3xl font-bold text-earth-900 dark:text-earth-50">
                    {statsData?.total_completed_sessions || 0}
                  </p>
                </div>
                <Clock className="w-8 h-8 text-green-500 opacity-50" />
              </div>
            </div>

            <div className="bg-white dark:bg-earth-800 rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-earth-600 dark:text-earth-300 text-sm">Guest Sessions</p>
                  <p className="text-3xl font-bold text-earth-900 dark:text-earth-50">
                    {statsData?.guest_sessions || 0}
                  </p>
                </div>
                <Users className="w-8 h-8 text-purple-500 opacity-50" />
              </div>
            </div>

            <div className="bg-white dark:bg-earth-800 rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-earth-600 dark:text-earth-300 text-sm">No-Shows</p>
                  <p className="text-3xl font-bold text-earth-900 dark:text-earth-50">
                    {statsData?.no_show_count || 0}
                  </p>
                </div>
                <TrendingUp className="w-8 h-8 text-red-500 opacity-50" />
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-6">
            <h3 className="text-lg font-bold text-earth-900 dark:text-earth-50 mb-4">Quick Actions</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button className="bg-white dark:bg-earth-800 hover:bg-earth-50 dark:hover:bg-earth-800 border border-earth-300 dark:border-earth-600 rounded-lg p-4 text-left transition-colors">
                <p className="font-medium text-earth-900 dark:text-earth-50">View Active Sessions</p>
                <p className="text-sm text-earth-600 dark:text-earth-300">Monitor computers in use right now</p>
              </button>
              <button className="bg-white dark:bg-earth-800 hover:bg-earth-50 dark:hover:bg-earth-800 border border-earth-300 dark:border-earth-600 rounded-lg p-4 text-left transition-colors">
                <p className="font-medium text-earth-900 dark:text-earth-50">Manage Waitlist</p>
                <p className="text-sm text-earth-600 dark:text-earth-300">Notify patrons when computers become available</p>
              </button>
              <button className="bg-white dark:bg-earth-800 hover:bg-earth-50 dark:hover:bg-earth-800 border border-earth-300 dark:border-earth-600 rounded-lg p-4 text-left transition-colors">
                <p className="font-medium text-earth-900 dark:text-earth-50">Computer Maintenance</p>
                <p className="text-sm text-earth-600 dark:text-earth-300">Mark computers for maintenance</p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guest Passes Tab */}
      {activeTab === "guest-passes" && (
        <div className="max-w-2xl">
          <GuestPassForm onSubmit={handleCreateGuestPass} />
          <div className="mt-8 bg-white dark:bg-earth-800 rounded-lg shadow-md p-6">
            <h3 className="text-lg font-bold text-earth-900 dark:text-earth-50 mb-4">Recent Guest Passes</h3>
            <p className="text-earth-600 dark:text-earth-300 text-sm">
              Guest passes allow non-cardholders to reserve computers. Each pass is valid for 7 days.
            </p>
          </div>
        </div>
      )}

      {/* Statistics Tab */}
      {activeTab === "statistics" && (
        <div>
          {/* Time Period Selector */}
          <div className="mb-6 flex gap-2">
            {[7, 30, 90].map((days) => (
              <button
                key={days}
                onClick={() => setSelectedDays(days)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  selectedDays === days
                    ? "bg-lsc-orange text-white"
                    : "bg-earth-200 dark:bg-earth-600 text-earth-700 dark:text-earth-200 hover:bg-earth-300 dark:hover:bg-earth-500"
                }`}
              >
                Last {days} days
              </button>
            ))}
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-white dark:bg-earth-800 rounded-lg shadow-md p-6">
              <h3 className="font-bold text-earth-900 dark:text-earth-50 mb-4">Average Session Duration</h3>
              <p className="text-4xl font-bold text-lsc-orange dark:text-lsc-orange-light">
                {statsData?.average_session_minutes || 0} min
              </p>
            </div>

            <div className="bg-white dark:bg-earth-800 rounded-lg shadow-md p-6">
              <h3 className="font-bold text-earth-900 dark:text-earth-50 mb-4">Cancellation Rate</h3>
              <p className="text-4xl font-bold text-orange-600">
                {statsData?.total_reservations > 0
                  ? Math.round(
                      (statsData.cancelled_reservations /
                        statsData.total_reservations) *
                        100
                    )
                  : 0}
                %
              </p>
            </div>
          </div>

          {/* Chart Placeholders */}
          <div className="grid grid-cols-1 gap-6">
            <div className="bg-white dark:bg-earth-800 rounded-lg shadow-md p-6">
              <h3 className="font-bold text-earth-900 dark:text-earth-50 mb-4">Usage Over Time</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={[]}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="sessions" stroke="#3b82f6" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white dark:bg-earth-800 rounded-lg shadow-md p-6">
              <h3 className="font-bold text-earth-900 dark:text-earth-50 mb-4">Computer Type Distribution</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={[]}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="sessions" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}