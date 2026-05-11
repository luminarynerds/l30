/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/** React component for displaying and booking a computer. */

import { useState } from "react";
import { Computer, ComputerType } from "../types/computer";
import {
  Accessibility,
  Wifi,
  Printer,
  MapPin,
  Clock,
} from "lucide-react";

interface ComputerReservationCardProps {
  computer: Computer;
  onReserve: (computerId: number, startTime: Date, duration: number) => void;
  isAvailable: boolean;
}

export function ComputerReservationCard({
  computer,
  onReserve,
  isAvailable,
}: ComputerReservationCardProps) {
  const [selectedDuration, setSelectedDuration] = useState(60);
  const [selectedTime, setSelectedTime] = useState<Date | null>(null);

  const getComputerTypeLabel = (type: ComputerType): string => {
    const labels: Record<ComputerType, string> = {
      kids: "Children (5-12)",
      teen: "Teen (13-17)",
      adult: "Adult (18+)",
      accessible: "Accessible",
    };
    return labels[type];
  };

  const getTypeColor = (type: ComputerType): string => {
    const colors: Record<ComputerType, string> = {
      kids: "bg-category-100 dark:bg-category-900/30 text-category-800 dark:text-category-300",
      teen: "bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-rose-light",
      adult: "bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100",
      accessible: "bg-status-success-100 dark:bg-status-success-900/30 text-status-success-800 dark:text-status-success-300",
    };
    return colors[type];
  };

  const handleReserve = () => {
    if (selectedTime) {
      onReserve(computer.id, selectedTime, selectedDuration);
    }
  };

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            {computer.name}
          </h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{computer.computer_number}</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getTypeColor(computer.computer_type)}`}>
          {getComputerTypeLabel(computer.computer_type)}
        </span>
      </div>

      {/* Location */}
      {computer.location && (
        <div className="flex items-center gap-2 mb-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          <MapPin aria-hidden="true" className="w-4 h-4" />
          {computer.location}
        </div>
      )}

      {/* Features */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {computer.has_internet && (
          <div className="flex items-center gap-2 text-sm text-status-success-700 dark:text-status-success-300 bg-status-success-50 dark:bg-status-success-900/20 px-2 py-1 rounded">
            <Wifi aria-hidden="true" className="w-4 h-4" />
            Internet
          </div>
        )}
        {computer.has_print_release && (
          <div className="flex items-center gap-2 text-sm text-lsc-rose dark:text-lsc-rose-light bg-earth-50 dark:bg-earth-800/20 px-2 py-1 rounded">
            <Printer aria-hidden="true" className="w-4 h-4" />
            Printing
          </div>
        )}
        {(computer.has_screen_reader ||
          computer.has_magnifier ||
          computer.has_keyboard_options) && (
          <div className="flex items-center gap-2 text-sm text-category-700 dark:text-category-300 bg-category-50 dark:bg-category-900/20 px-2 py-1 rounded">
            <Accessibility aria-hidden="true" className="w-4 h-4" />
            Accessible
          </div>
        )}
        <div className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 bg-earth-50 dark:bg-earth-900 px-2 py-1 rounded">
          <Clock aria-hidden="true" className="w-4 h-4" />
          {computer.max_session_minutes}min max
        </div>
      </div>

      {/* Software */}
      {computer.installed_software && computer.installed_software.length > 0 && (
        <div className="mb-4">
          <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">Software:</p>
          <div className="flex flex-wrap gap-1">
            {computer.installed_software.slice(0, 4).map((software) => (
              <span
                key={software}
                className="bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 text-xs px-2 py-1 rounded"
              >
                {software}
              </span>
            ))}
            {computer.installed_software.length > 4 && (
              <span className="bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 text-xs px-2 py-1 rounded">
                +{computer.installed_software.length - 4} more
              </span>
            )}
          </div>
        </div>
      )}

      {/* Status */}
      <div className="mb-4 p-3 rounded-lg bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700">
        {isAvailable ? (
          <p className="text-sm text-status-success-700 dark:text-status-success-300 font-medium">✓ Available Now</p>
        ) : (
          <p className="text-sm text-status-warning-700 dark:text-status-warning-300 font-medium">Currently In Use</p>
        )}
      </div>

      {/* Reservation Controls */}
      {isAvailable && (
        <div className="space-y-3 border-t pt-4">
          <div>
            <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
              Session Duration
            </label>
            <select
              value={selectedDuration}
              onChange={(e) => setSelectedDuration(Number(e.target.value))}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light dark:bg-earth-800 dark:text-earth-50"
            >
              <option value={30}>30 minutes</option>
              <option value={60}>1 hour</option>
              {computer.is_extendable && <option value={120}>2 hours</option>}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
              Start Time
            </label>
            <input
              type="datetime-local"
              onChange={(e) => setSelectedTime(new Date(e.target.value))}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light dark:bg-earth-800 dark:text-earth-50"
            />
          </div>

          <button
            onClick={handleReserve}
            disabled={!selectedTime}
            className="w-full bg-lsc-rose hover:bg-lsc-rose/90 disabled:bg-earth-400 text-white font-medium py-2 rounded-lg transition-colors"
          >
            Reserve Computer
          </button>
        </div>
      )}
    </div>
  );
}
