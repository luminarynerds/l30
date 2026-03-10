/** Page for public computer reservation. */

import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { ComputerReservationCard } from "../components/ComputerReservationCard";
import { Computer, ComputerType } from "../types/computer";
import { Monitor, Filter, Grid, List } from "lucide-react";
import { API_BASE } from '@/api/types'

export function ComputerReservationPage() {
  const [computerType, setComputerType] = useState<ComputerType | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedComputer, setSelectedComputer] = useState<number | null>(null);

  // Fetch computers
  const { data: computersData, isLoading: computersLoading } = useQuery<{
    total: number;
    items: Computer[];
  }>({
    queryKey: ["computers", computerType],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (computerType) params.append("computer_type", computerType);
      const response = await fetch(`${API_BASE}/computers?${params}`);
      return response.json();
    },
  });

  const handleReserve = async (
    computerId: number,
    startTime: Date,
    duration: number
  ) => {
    try {
      const response = await fetch(`${API_BASE}/computers/reservations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          computer_id: computerId,
          start_time: startTime.toISOString(),
          duration_minutes: duration,
          is_guest_pass: false,
        }),
      });

      if (response.ok) {
        const reservation = await response.json();
        alert(
          `Reservation confirmed! Your session starts at ${new Date(
            reservation.reserved_start_time
          ).toLocaleTimeString()}`
        );
      } else {
        alert("Reservation failed. Please try another time.");
      }
    } catch (error) {
      console.error("Reservation error:", error);
      alert("Error creating reservation");
    }
  };

  const computers = computersData?.items || [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-50 flex items-center gap-3 mb-2">
          <Monitor className="w-8 h-8" />
          Reserve a Public Computer
        </h1>
        <p className="text-earth-600 dark:text-earth-300">
          Book a computer for 1 hour (extendable if available). Fair access for everyone.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow-md p-4 mb-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-earth-600 dark:text-earth-300" />
            <span className="font-medium text-earth-700 dark:text-earth-200">Filter by type:</span>
          </div>

          <button
            onClick={() => setComputerType(null)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              computerType === null
                ? "bg-lsc-orange text-white"
                : "bg-earth-200 dark:bg-earth-600 text-earth-700 dark:text-earth-200 hover:bg-earth-300 dark:hover:bg-earth-500"
            }`}
          >
            All Types
          </button>

          {(["kids", "teen", "adult", "accessible"] as ComputerType[]).map(
            (type) => (
              <button
                key={type}
                onClick={() => setComputerType(type)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  computerType === type
                    ? "bg-lsc-orange text-white"
                    : "bg-earth-200 dark:bg-earth-600 text-earth-700 dark:text-earth-200 hover:bg-earth-300 dark:hover:bg-earth-500"
                }`}
              >
                {type === "kids"
                  ? "Children"
                  : type === "teen"
                    ? "Teen"
                    : type === "adult"
                      ? "Adult"
                      : "Accessible"}
              </button>
            )
          )}

          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-2 rounded-lg ${
                viewMode === "grid"
                  ? "bg-lsc-orange text-white"
                  : "bg-earth-200 dark:bg-earth-600 text-earth-700 dark:text-earth-200"
              }`}
            >
              <Grid className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-2 rounded-lg ${
                viewMode === "list"
                  ? "bg-lsc-orange text-white"
                  : "bg-earth-200 dark:bg-earth-600 text-earth-700 dark:text-earth-200"
              }`}
            >
              <List className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {computersLoading && (
        <div className="text-center py-12">
          <div className="inline-block animate-spin">
            <div className="w-8 h-8 border-4 border-earth-300 dark:border-earth-500 border-t-blue-600 rounded-full" />
          </div>
          <p className="text-earth-600 dark:text-earth-300 mt-2">Loading computers...</p>
        </div>
      )}

      {/* Computers Grid/List */}
      {!computersLoading && computers.length > 0 && (
        <div
          className={
            viewMode === "grid"
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              : "space-y-4"
          }
        >
          {computers.map((computer) => (
            <ComputerReservationCard
              key={computer.id}
              computer={computer}
              onReserve={handleReserve}
              isAvailable={true}
            />
          ))}
        </div>
      )}

      {/* No Computers */}
      {!computersLoading && computers.length === 0 && (
        <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-8 text-center">
          <Monitor className="w-12 h-12 text-earth-500 mx-auto mb-4 opacity-50" />
          <p className="text-earth-700 dark:text-earth-200 font-medium">No computers available</p>
          <p className="text-earth-600 dark:text-earth-300">
            Check back later or try a different computer type.
          </p>
        </div>
      )}

      {/* Info Section */}
      <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        <div className="bg-earth-50 dark:bg-earth-800/20 rounded-lg p-6 border border-earth-200 dark:border-earth-700">
          <h3 className="font-bold text-earth-900 dark:text-earth-50 mb-2">1 Hour Sessions</h3>
          <p className="text-sm text-earth-700 dark:text-earth-200">
            Each reservation gives you 1 hour of computer time. Arrive on time
            to check in.
          </p>
        </div>

        <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-6 border border-green-200 dark:border-green-800">
          <h3 className="font-bold text-earth-900 dark:text-earth-50 mb-2">Extendable</h3>
          <p className="text-sm text-earth-700 dark:text-earth-200">
            If no one is waiting, you can request a 1-hour extension during the
            last 5 minutes.
          </p>
        </div>

        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-6 border border-purple-200 dark:border-purple-800">
          <h3 className="font-bold text-earth-900 dark:text-earth-50 mb-2">Guest Passes</h3>
          <p className="text-sm text-earth-700 dark:text-earth-200">
            Non-cardholders can get a guest pass from staff at the desk to
            reserve a computer.
          </p>
        </div>
      </div>
    </div>
  );
}