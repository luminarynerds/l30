/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Heart, AlertTriangle, Droplet, AlertCircle, Activity, Shield } from 'lucide-react';

export function getEmergencyIcon(type: string) {
  const iconProps = { className: 'w-5 h-5' };
  switch (type) {
    case 'cardiac_event':
      return <Heart {...iconProps} className="w-5 h-5 text-red-600" />;
    case 'respiratory_distress':
      return <AlertTriangle {...iconProps} className="w-5 h-5 text-orange-600" />;
    case 'severe_injury':
      return <Droplet {...iconProps} className="w-5 h-5 text-red-500" />;
    case 'allergic_reaction':
      return <AlertCircle {...iconProps} className="w-5 h-5 text-purple-600" />;
    case 'unconscious_unresponsive':
      return <Activity {...iconProps} className="w-5 h-5 text-red-700 dark:text-red-300" />;
    case 'acute_mental_health':
      return <Shield {...iconProps} className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />;
    default:
      return <AlertTriangle {...iconProps} className="w-5 h-5 text-yellow-600" />;
  }
}

export function getSeverityColor(severity: string) {
  switch (severity) {
    case 'life_threatening':
      return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 border-red-300 dark:border-red-700';
    case 'urgent':
      return 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300 border-orange-300 dark:border-orange-700';
    case 'serious':
      return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 border-yellow-300 dark:border-yellow-700';
    default:
      return 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100 border-lsc-border dark:border-earth-700';
  }
}
