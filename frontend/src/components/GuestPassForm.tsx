/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/** React component for guest pass creation and usage. */

import React, { useState } from "react";
import { Users, Mail, Phone, Ticket } from "lucide-react";
import { clean } from '@/lib/utils';
import { t } from '@/i18n'

interface GuestPassFormProps {
  onSubmit: (data: GuestPassFormData) => void;
  isLoading?: boolean;
}

export interface GuestPassFormData {
  guest_name: string;
  guest_email?: string;
  guest_phone?: string;
  max_sessions: number;
  max_duration_minutes_per_session: number;
  allowed_computer_types?: string[];
}

export function GuestPassForm({ onSubmit, isLoading = false }: GuestPassFormProps) {
  const [formData, setFormData] = useState<GuestPassFormData>({
    guest_name: "",
    guest_email: "",
    guest_phone: "",
    max_sessions: 1,
    max_duration_minutes_per_session: 60,
    allowed_computer_types: [],
  });

  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);

  const computerTypes = [
    { value: "kids", label: "Children (5-12)" },
    { value: "teen", label: "Teen (13-17)" },
    { value: "adult", label: "Adult (18+)" },
    { value: "accessible", label: "Accessible" },
  ];

  const handleToggleComputerType = (type: string) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.guest_name.trim()) {
      alert("Please enter guest name");
      return;
    }

    onSubmit(clean({
      ...formData,
      allowed_computer_types: selectedTypes.length > 0 ? selectedTypes : undefined,
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-md p-6 max-w-md">
      <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-6 flex items-center gap-2">
        <Ticket className="w-6 h-6" />
        Issue Guest Pass
      </h2>

      {/* Guest Name */}
      <div className="mb-4">
        <label htmlFor="guest-name" className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
          Guest Name *
        </label>
        <div className="relative">
          <Users className="absolute left-3 top-3 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
          <input
            id="guest-name"
            type="text"
            value={formData.guest_name}
            onChange={(e) =>
              setFormData({ ...formData, guest_name: e.target.value })
            }
            placeholder={t('placeholder.guestPassForm.fullName')}
            className="w-full pl-10 pr-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light dark:bg-earth-700 dark:text-earth-100"
            required
          />
        </div>
      </div>

      {/* Email */}
      <div className="mb-4">
        <label htmlFor="guest-email" className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
          Email (optional)
        </label>
        <div className="relative">
          <Mail className="absolute left-3 top-3 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
          <input
            id="guest-email"
            type="email"
            value={formData.guest_email || ""}
            onChange={(e) =>
              setFormData({ ...formData, guest_email: e.target.value })
            }
            placeholder={t('placeholder.guestPassForm.emailexamplecom')}
            className="w-full pl-10 pr-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light dark:bg-earth-700 dark:text-earth-100"
          />
        </div>
      </div>

      {/* Phone */}
      <div className="mb-4">
        <label htmlFor="guest-phone" className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
          Phone (optional)
        </label>
        <div className="relative">
          <Phone className="absolute left-3 top-3 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
          <input
            id="guest-phone"
            type="tel"
            value={formData.guest_phone || ""}
            onChange={(e) =>
              setFormData({ ...formData, guest_phone: e.target.value })
            }
            placeholder={t('placeholder.guestPassForm.5551234567')}
            className="w-full pl-10 pr-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light dark:bg-earth-700 dark:text-earth-100"
          />
        </div>
      </div>

      {/* Max Sessions */}
      <div className="mb-4">
        <label htmlFor="guest-max-sessions" className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
          Max Sessions
        </label>
        <select
          id="guest-max-sessions"
          value={formData.max_sessions}
          onChange={(e) =>
            setFormData({
              ...formData,
              max_sessions: Number(e.target.value),
            })
          }
          className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light dark:bg-earth-700 dark:text-earth-100"
        >
          <option value={1}>1 session</option>
          <option value={3}>3 sessions</option>
          <option value={5}>5 sessions</option>
          <option value={10}>10 sessions</option>
        </select>
      </div>

      {/* Session Duration */}
      <div className="mb-4">
        <label htmlFor="guest-max-duration" className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
          Max Duration per Session
        </label>
        <select
          id="guest-max-duration"
          value={formData.max_duration_minutes_per_session}
          onChange={(e) =>
            setFormData({
              ...formData,
              max_duration_minutes_per_session: Number(e.target.value),
            })
          }
          className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light dark:bg-earth-700 dark:text-earth-100"
        >
          <option value={30}>30 minutes</option>
          <option value={60}>1 hour</option>
          <option value={120}>2 hours</option>
          <option value={180}>3 hours</option>
        </select>
      </div>

      {/* Computer Types */}
      <fieldset className="mb-6">
        <legend className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
          Allowed Computer Types (leave empty for all)
        </legend>
        <div className="space-y-2">
          {computerTypes.map((type) => (
            <label key={type.value} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={selectedTypes.includes(type.value)}
                onChange={() => handleToggleComputerType(type.value)}
                className="w-4 h-4 rounded border-lsc-border dark:border-earth-700 focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light"
              />
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{type.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-earth-400 dark:disabled:bg-earth-600 text-white font-medium py-2 rounded-lg transition-colors"
      >
        {isLoading ? "Creating..." : "Create Guest Pass"}
      </button>
    </form>
  );
}
