/**
 * Staff Medical Emergency Response Page
 *
 * Comprehensive medical emergency alert and response coordination system
 * - Trigger medical emergencies (cardiac, respiratory, severe injury, etc.)
 * - View active emergencies and response status
 * - Access AED and first aid kit locations
 * - Find staff with medical training
 * - Retrieve patron medical information
 * - CPR/First Aid guides and defibrillator instructions
 */

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { StaffLayout } from '../components/staff/StaffLayout';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  Heart,
  Zap,
  Activity,
  Phone,
  Users,
  CheckCircle2,
  AlertCircle,
  Shield,
  BookOpen,
  Plus,
  X,
  Loader2,
  ChevronDown,
  ChevronUp,
  Droplet,
  Home,
} from 'lucide-react';
import { fetchApi } from '@/lib/api-client';

// Types
interface MedicalEmergencyAlert {
  id: number;
  emergency_type: string;
  location: string;
  severity: string;
  created_at: string;
  caller_description?: string;
  emergency_services_called: boolean;
}

interface ActiveEmergenciesResponse {
  total_active: number;
  life_threatening_count: number;
  emergencies: MedicalEmergencyAlert[];
}

interface ResponsePackage {
  patron_medical_info?: {
    allergies?: string;
    medical_conditions?: string;
    medications?: string;
  };
  nearest_aeds: Array<{
    id: number;
    location_description: string;
    access_instructions?: string;
  }>;
  trained_staff: Array<{
    id: number;
    name: string;
    qualifications: string[];
  }>;
}

interface TrainedStaff {
  id: number;
  name: string;
  phone?: string;
  qualifications: string[];
}

interface AEDLocation {
  id: number;
  location_description: string;
  room_number?: string;
  access_instructions?: string;
  visible_signage?: boolean;
  directional_signage?: boolean;
}

interface FirstAidKit {
  id: number;
  location_description: string;
  room_number?: string;
  kit_type: string;
  access_instructions?: string;
  staff_trained?: boolean;
}

// API client functions
const api = {
  triggerEmergency: async (data: any) => {
    return await fetchApi<MedicalEmergencyAlert>('/staff/medical-emergency', {
      method: 'POST',
      body: data,
    });
  },

  callEmergencyServices: async (alertId: number, etaMinutes?: number) => {
    return await fetchApi<MedicalEmergencyAlert>(`/api/v1/staff/medical-emergency/${alertId}/call-911`, {
      method: 'POST',
      body: { alert_id: alertId, eta_minutes: etaMinutes },
    });
  },

  getResponsePackage: async (alertId: number) => {
    return await fetchApi<ResponsePackage>(`/api/v1/staff/medical-emergency/${alertId}/response-package`);
  },

  getActiveEmergencies: async (branchId?: number) => {
    const params = new URLSearchParams();
    if (branchId) params.append('branch_id', String(branchId));
    const queryString = params.toString();
    return await fetchApi<ActiveEmergenciesResponse>(`/api/v1/staff/medical-emergency/active${queryString ? `?${queryString}` : ''}`);
  },

  getTrainedStaff: async (branchId?: number) => {
    const params = new URLSearchParams();
    if (branchId) params.append('branch_id', String(branchId));
    const queryString = params.toString();
    return await fetchApi<TrainedStaff[]>(`/api/v1/staff/medical-training/staff${queryString ? `?${queryString}` : ''}`);
  },

  getAEDLocations: async (branchId?: number) => {
    const params = new URLSearchParams();
    if (branchId) params.append('branch_id', String(branchId));
    const queryString = params.toString();
    return await fetchApi<AEDLocation[]>(`/api/v1/staff/aed-locations${queryString ? `?${queryString}` : ''}`);
  },

  getFirstAidKits: async (branchId?: number) => {
    const params = new URLSearchParams();
    if (branchId) params.append('branch_id', String(branchId));
    const queryString = params.toString();
    return await fetchApi<FirstAidKit[]>(`/api/v1/staff/first-aid-kit-locations${queryString ? `?${queryString}` : ''}`);
  },

  resolveEmergency: async (alertId: number, status: string) => {
    return await fetchApi<MedicalEmergencyAlert>(`/api/v1/staff/medical-emergency/${alertId}/resolve`, {
      method: 'POST',
      body: { status },
    });
  },

  recordAEDUsage: async (alertId: number, aedLocationId: number) => {
    return await fetchApi<void>(
      `/api/v1/staff/medical-emergency/${alertId}/record-aed-usage?aed_location_id=${aedLocationId}`,
      { method: 'POST' }
    );
  },
};

// ============================================================================
// Emergency Type Badge
// ============================================================================

function getEmergencyIcon(type: string) {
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

function getSeverityColor(severity: string) {
  switch (severity) {
    case 'life_threatening':
      return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 border-red-300 dark:border-red-700';
    case 'urgent':
      return 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300 border-orange-300 dark:border-orange-700';
    case 'serious':
      return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 border-yellow-300 dark:border-yellow-700';
    default:
      return 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100 border-earth-300 dark:border-earth-500';
  }
}

// ============================================================================
// CPR Guide Component
// ============================================================================

function CPRGuideSection() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-6">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between w-full font-semibold text-lg text-earth-900 hover:text-lsc-orange dark:text-lsc-orange-light"
      >
        <div className="flex items-center gap-3">
          <Heart className="w-6 h-6" />
          CPR Guide - Chest Compressions & Rescue Breathing
        </div>
        {expanded ? <ChevronUp /> : <ChevronDown />}
      </button>

      {expanded && (
        <div className="mt-4 space-y-4 text-sm">
          <div>
            <h4 className="font-semibold text-earth-900 dark:text-lsc-orange-light/80 mb-2">STEP 1: Check Responsiveness</h4>
            <ul className="list-disc list-inside space-y-1 text-earth-800 dark:text-lsc-orange-light">
              <li>Tap shoulders and shout "Are you okay?"</li>
              <li>Check for normal breathing (max 10 seconds)</li>
              <li>If no response → begin CPR</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-earth-900 dark:text-lsc-orange-light/80 mb-2">STEP 2: Position the Person</h4>
            <ul className="list-disc list-inside space-y-1 text-earth-800 dark:text-lsc-orange-light">
              <li>Place on firm, flat surface</li>
              <li>Ensure airway is clear (remove obstructions)</li>
              <li>Tilt head back slightly to open airway</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-earth-900 dark:text-lsc-orange-light/80 mb-2">STEP 3: Hand Position for Compression</h4>
            <ul className="list-disc list-inside space-y-1 text-earth-800 dark:text-lsc-orange-light">
              <li>Place heel of one hand on center of chest</li>
              <li>Place other hand on top, fingers interlaced</li>
              <li>Keep arms straight, elbows locked</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-earth-900 dark:text-lsc-orange-light/80 mb-2">STEP 4: Chest Compressions</h4>
            <ul className="list-disc list-inside space-y-1 text-earth-800 dark:text-lsc-orange-light">
              <li>Push hard and fast at least 2 inches deep</li>
              <li>Rate: 100-120 compressions per minute (think "Stayin' Alive" beat)</li>
              <li>Allow chest to fully recoil between compressions</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-earth-900 dark:text-lsc-orange-light/80 mb-2">STEP 5: Rescue Breathing (30:2 Ratio)</h4>
            <ul className="list-disc list-inside space-y-1 text-earth-800 dark:text-lsc-orange-light">
              <li>After 30 compressions, give 2 rescue breaths</li>
              <li>Pinch nose, seal mouth, blow for 1 second</li>
              <li>Watch for chest rise, repeat cycle</li>
              <li>Continue until: AED is applied, professional arrives, or person responds</li>
            </ul>
          </div>

          <div className="bg-earth-100 dark:bg-earth-800/30 p-3 rounded border-l-4 border-lsc-orange mt-4">
            <p className="font-semibold text-earth-900 dark:text-lsc-orange-light/80">⏱️ Continue CPR until:</p>
            <ul className="list-disc list-inside mt-2 text-earth-800 dark:text-lsc-orange-light text-xs">
              <li>Person starts breathing/moving</li>
              <li>AED arrives and is applied</li>
              <li>Emergency responders take over</li>
              <li>You are exhausted (rotate with another trained person)</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Defibrillator (AED) Guide Component
// ============================================================================

function AEDGuideSection() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between w-full font-semibold text-lg text-yellow-900 hover:text-yellow-700 dark:text-yellow-300"
      >
        <div className="flex items-center gap-3">
          <Zap className="w-6 h-6" />
          AED Defibrillator Instructions
        </div>
        {expanded ? <ChevronUp /> : <ChevronDown />}
      </button>

      {expanded && (
        <div className="mt-4 space-y-4 text-sm">
          <div>
            <h4 className="font-semibold text-yellow-900 dark:text-yellow-200 mb-2">STEP 1: Retrieve the AED</h4>
            <ul className="list-disc list-inside space-y-1 text-yellow-800 dark:text-yellow-300">
              <li>Locate nearest AED (see locations on this page)</li>
              <li>Check signage - public AEDs are clearly marked</li>
              <li>If locked, break glass or use access code (on this page)</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-yellow-900 dark:text-yellow-200 mb-2">STEP 2: Prepare the Person</h4>
            <ul className="list-disc list-inside space-y-1 text-yellow-800 dark:text-yellow-300">
              <li>Remove clothing from chest (cut if needed)</li>
              <li>Dry chest if wet/sweaty (for pad adhesion)</li>
              <li>Remove any medication patches or jewelry</li>
              <li>If person has pacemaker/defibrillator, place pads on opposite side</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-yellow-900 dark:text-yellow-200 mb-2">STEP 3: Apply Pads</h4>
            <ul className="list-disc list-inside space-y-1 text-yellow-800 dark:text-yellow-300">
              <li>Turn on AED (opens automatically or press power button)</li>
              <li>Remove pad backing and apply firmly:</li>
              <li>Right pad: Upper right chest below collarbone</li>
              <li>Left pad: Lower left side, midaxillary line</li>
              <li>Press firmly to ensure contact</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-yellow-900 dark:text-yellow-200 mb-2">STEP 4: Analyze & Shock</h4>
            <ul className="list-disc list-inside space-y-1 text-yellow-800 dark:text-yellow-300">
              <li>Don't touch person while AED analyzes rhythm</li>
              <li>If "SHOCK ADVISED" displayed:</li>
              <li>Say "CLEAR!" - ensure no one touches person</li>
              <li>Press SHOCK button firmly</li>
              <li>Continue CPR immediately after shock</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-yellow-900 dark:text-yellow-200 mb-2">STEP 5: Continue Protocol</h4>
            <ul className="list-disc list-inside space-y-1 text-yellow-800 dark:text-yellow-300">
              <li>Follow AED voice prompts</li>
              <li>Continue CPR between shocks (2 minutes)</li>
              <li>AED will prompt to check rhythm periodically</li>
              <li>Don't remove pads until ambulance arrives</li>
            </ul>
          </div>

          <div className="bg-yellow-100 dark:bg-yellow-900/30 p-3 rounded border-l-4 border-yellow-600 mt-4">
            <p className="font-semibold text-yellow-900 dark:text-yellow-200">⚡ Critical Points:</p>
            <ul className="list-disc list-inside mt-2 text-yellow-800 dark:text-yellow-300 text-xs space-y-1">
              <li>AED is easy to use - voice prompts guide you</li>
              <li>Doesn't harm if person is breathing</li>
              <li>Should NOT be used on wet surface (dry first)</li>
              <li>Call 911 BEFORE applying AED if possible</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// First Aid Kit Basics Component
// ============================================================================

function FirstAidBasicsSection() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between w-full font-semibold text-lg text-green-900 hover:text-green-700 dark:text-green-300"
      >
        <div className="flex items-center gap-3">
          <Home className="w-6 h-6" />
          First Aid Kit Essentials
        </div>
        {expanded ? <ChevronUp /> : <ChevronDown />}
      </button>

      {expanded && (
        <div className="mt-4 space-y-4 text-sm">
          <div>
            <h4 className="font-semibold text-green-900 dark:text-green-200 mb-2">Basic First Aid Kit Contents</h4>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-start gap-2">
                <span className="text-green-600">✓</span>
                <div>
                  <p className="font-semibold text-green-900 dark:text-green-200">Bandages & Gauze</p>
                  <p className="text-green-700 dark:text-green-300 text-xs">Multiple sizes for wound covering</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-green-600">✓</span>
                <div>
                  <p className="font-semibold text-green-900 dark:text-green-200">Antiseptic Wipes</p>
                  <p className="text-green-700 dark:text-green-300 text-xs">Clean and disinfect wounds</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-green-600">✓</span>
                <div>
                  <p className="font-semibold text-green-900 dark:text-green-200">Elastic Bandages</p>
                  <p className="text-green-700 dark:text-green-300 text-xs">For sprains and strains</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-green-600">✓</span>
                <div>
                  <p className="font-semibold text-green-900 dark:text-green-200">Pain Relievers</p>
                  <p className="text-green-700 dark:text-green-300 text-xs">Ibuprofen, acetaminophen</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-green-600">✓</span>
                <div>
                  <p className="font-semibold text-green-900 dark:text-green-200">Antihistamines</p>
                  <p className="text-green-700 dark:text-green-300 text-xs">For allergic reactions</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-green-600">✓</span>
                <div>
                  <p className="font-semibold text-green-900 dark:text-green-200">Gloves & Masks</p>
                  <p className="text-green-700 dark:text-green-300 text-xs">Protection for responder</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-green-900 dark:text-green-200 mb-2">Common Procedures</h4>
            <ul className="space-y-2 text-green-800 dark:text-green-300">
              <li>
                <strong>Severe Bleeding:</strong> Apply direct pressure, elevate limb, use tourniquet if needed
              </li>
              <li>
                <strong>Choking:</strong> Perform Heimlich maneuver (abdominal thrusts)
              </li>
              <li>
                <strong>Shock:</strong> Lay flat, elevate legs, keep warm, monitor breathing
              </li>
              <li>
                <strong>Fracture/Sprain:</strong> RICE protocol (Rest, Ice, Compress, Elevate)
              </li>
            </ul>
          </div>

          <div className="bg-green-100 dark:bg-green-900/30 p-3 rounded border-l-4 border-green-600 mt-4">
            <p className="font-semibold text-green-900 dark:text-green-200">📍 First Aid Kit Locations:</p>
            <p className="text-green-700 dark:text-green-300 text-xs mt-1">
              See "First Aid Kit Locations" section above for staff-trained access points and supplies
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Emergency Trigger Form
// ============================================================================

function EmergencyTriggerForm({ onSuccess }: { onSuccess: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [emergencyType, setEmergencyType] = useState('medical_emergency');
  const [location, setLocation] = useState('');
  const [patronId, setPatronId] = useState('');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [consciousness, setConsciousness] = useState('alert');
  const [notes, setNotes] = useState('');

  const triggerMutation = useMutation({
    mutationFn: () =>
      api.triggerEmergency({
        emergency_type: emergencyType,
        location,
        patron_id: patronId ? parseInt(patronId) : null,
        medical_context: {
          symptoms,
          consciousness_level: consciousness,
          ...(notes && { notes }),
        },
      }),
    onSuccess: () => {
      toast.success('Medical emergency alert triggered!');
      setIsOpen(false);
      onSuccess();
    },
    onError: () => {
      toast.error('Failed to trigger emergency alert');
    },
  });

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700 flex items-center gap-2"
      >
        <Plus className="w-5 h-5" />
        Trigger Medical Emergency
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-earth-800 rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold text-red-700 dark:text-red-300">Trigger Medical Emergency Alert</h3>
          <button
            onClick={() => setIsOpen(false)}
            className="text-earth-600 hover:text-earth-700 dark:text-earth-200 dark:hover:text-earth-200"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block font-semibold text-earth-700 dark:text-earth-200 mb-2">Emergency Type</label>
            <select
              value={emergencyType}
              onChange={(e) => setEmergencyType(e.target.value)}
              className="w-full border rounded px-3 py-2"
            >
              <option value="medical_emergency">General Medical Emergency</option>
              <option value="cardiac_event">Cardiac Event (Heart Attack, Arrhythmia)</option>
              <option value="respiratory_distress">Respiratory Distress (Choking, Asthma)</option>
              <option value="severe_injury">Severe Injury (Trauma, Bleeding)</option>
              <option value="allergic_reaction">Allergic Reaction</option>
              <option value="unconscious_unresponsive">Unconscious/Unresponsive</option>
              <option value="acute_mental_health">Acute Mental Health Crisis</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-earth-700 dark:text-earth-200 mb-2">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Main Branch - Reading Room 3A"
              className="w-full border rounded px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-semibold text-earth-700 dark:text-earth-200 mb-2">Patron ID (if known)</label>
            <input
              type="number"
              value={patronId}
              onChange={(e) => setPatronId(e.target.value)}
              placeholder="Leave blank if unknown"
              className="w-full border rounded px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-semibold text-earth-700 dark:text-earth-200 mb-2">Consciousness Level</label>
            <select
              value={consciousness}
              onChange={(e) => setConsciousness(e.target.value)}
              className="w-full border rounded px-3 py-2"
            >
              <option value="alert">Alert & Responsive</option>
              <option value="responsive">Responsive to Pain/Voice</option>
              <option value="unresponsive">Unresponsive</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-earth-700 dark:text-earth-200 mb-2">Observed Symptoms</label>
            <div className="space-y-2">
              {['Chest pain', 'Difficulty breathing', 'Bleeding', 'Severe injury', 'Loss of consciousness'].map(
                (symptom) => (
                  <label key={symptom} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={symptoms.includes(symptom)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSymptoms([...symptoms, symptom]);
                        } else {
                          setSymptoms(symptoms.filter((s) => s !== symptom));
                        }
                      }}
                      className="rounded"
                    />
                    {symptom}
                  </label>
                )
              )}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-earth-700 dark:text-earth-200 mb-2">Additional Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any other relevant information for responders..."
              className="w-full border rounded px-3 py-2 h-20"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => triggerMutation.mutate()}
              disabled={!location || triggerMutation.isPending}
              className="flex-1 bg-red-600 text-white py-2 rounded font-semibold hover:bg-red-700 disabled:opacity-50"
            >
              {triggerMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin inline mr-2" />
                  Triggering...
                </>
              ) : (
                '🚨 TRIGGER EMERGENCY ALERT'
              )}
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="px-4 py-2 border rounded hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Active Emergency Card
// ============================================================================

function ActiveEmergencyCard({ alert, onRefresh }: { alert: any; onRefresh: () => void }) {
  const [showPackage, setShowPackage] = useState(false);
  const [showResolve, setShowResolve] = useState(false);

  const { data: responsePackage, isLoading } = useQuery({
    queryKey: ['emergencyResponsePackage', alert.id],
    queryFn: () => api.getResponsePackage(alert.id),
    enabled: showPackage,
  });

  const call911Mutation = useMutation({
    mutationFn: () => api.callEmergencyServices(alert.id, 5),
    onSuccess: () => {
      toast.success('911 called - ETA 5 minutes');
      onRefresh();
    },
    onError: () => toast.error('Failed to call 911'),
  });

  const resolveMutation = useMutation({
    mutationFn: (status: string) => api.resolveEmergency(alert.id, status),
    onSuccess: () => {
      toast.success('Emergency resolved');
      setShowResolve(false);
      onRefresh();
    },
    onError: () => toast.error('Failed to resolve emergency'),
  });

  return (
    <div className={`border-2 rounded-lg p-4 ${getSeverityColor(alert.severity)}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-start gap-3">
          {getEmergencyIcon(alert.emergency_type)}
          <div>
            <h4 className="font-semibold capitalize">{alert.emergency_type.replace(/_/g, ' ')}</h4>
            <p className="text-sm opacity-75">{alert.location}</p>
          </div>
        </div>
        <span className="text-xs font-semibold px-2 py-1 bg-white dark:bg-earth-800/50 rounded">
          {new Date(alert.created_at).toLocaleTimeString()}
        </span>
      </div>

      {alert.caller_description && (
        <p className="text-sm mb-3 italic">"{ alert.caller_description}"</p>
      )}

      <div className="flex gap-2 flex-wrap mb-3">
        {!alert.emergency_services_called && (
          <button
            onClick={() => call911Mutation.mutate()}
            disabled={call911Mutation.isPending}
            className="flex items-center gap-1 bg-red-600 text-white text-sm px-3 py-1 rounded font-semibold hover:bg-red-700"
          >
            <Phone className="w-4 h-4" />
            {call911Mutation.isPending ? 'Calling...' : 'Call 911'}
          </button>
        )}

        {alert.emergency_services_called && (
          <span className="flex items-center gap-1 bg-red-600 text-white text-sm px-3 py-1 rounded font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            911 Called
          </span>
        )}

        <button
          onClick={() => setShowPackage(!showPackage)}
          className="flex items-center gap-1 bg-lsc-orange text-white text-sm px-3 py-1 rounded hover:bg-lsc-orange/90"
        >
          <BookOpen className="w-4 h-4" />
          Response Package
        </button>

        <button
          onClick={() => setShowResolve(!showResolve)}
          className="flex items-center gap-1 bg-green-600 text-white text-sm px-3 py-1 rounded hover:bg-green-700"
        >
          <CheckCircle2 className="w-4 h-4" />
          Resolve
        </button>
      </div>

      {showResolve && (
        <div className="mt-3 p-3 bg-white dark:bg-earth-800/50 rounded space-y-2">
          <button
            onClick={() => resolveMutation.mutate('stabilized')}
            className="w-full bg-yellow-600 text-white py-1 rounded hover:bg-yellow-700 text-sm"
          >
            Stabilized
          </button>
          <button
            onClick={() => resolveMutation.mutate('transferred')}
            className="w-full bg-lsc-orange text-white py-1 rounded hover:bg-lsc-orange/90 text-sm"
          >
            Transferred to Hospital
          </button>
          <button
            onClick={() => resolveMutation.mutate('resolved')}
            className="w-full bg-green-600 text-white py-1 rounded hover:bg-green-700 text-sm"
          >
            Resolved / No Longer Needed
          </button>
        </div>
      )}

      {showPackage && isLoading && (
        <div className="mt-3 flex items-center justify-center gap-2 text-sm">
          <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
          Loading response package...
        </div>
      )}

      {showPackage && responsePackage && (
        <div className="mt-3 space-y-3 text-sm bg-white dark:bg-earth-800/50 p-3 rounded">
          {responsePackage.patron_medical_info && (
            <div className="border-b pb-2">
              <h5 className="font-semibold mb-1">⚠️ Patron Medical Info:</h5>
              {responsePackage.patron_medical_info.allergies && (
                <p><strong>Allergies:</strong> {responsePackage.patron_medical_info.allergies}</p>
              )}
              {responsePackage.patron_medical_info.medical_conditions && (
                <p><strong>Conditions:</strong> {responsePackage.patron_medical_info.medical_conditions}</p>
              )}
              {responsePackage.patron_medical_info.medications && (
                <p><strong>Medications:</strong> {responsePackage.patron_medical_info.medications}</p>
              )}
            </div>
          )}

          {responsePackage.nearest_aeds.length > 0 && (
            <div className="border-b pb-2">
              <h5 className="font-semibold mb-1">⚡ Nearest AEDs:</h5>
              {responsePackage.nearest_aeds.slice(0, 2).map((aed: any) => (
                <p key={aed.id}><strong>{aed.location_description}</strong> {aed.access_instructions}</p>
              ))}
            </div>
          )}

          {responsePackage.trained_staff.length > 0 && (
            <div className="border-b pb-2">
              <h5 className="font-semibold mb-1">👥 Trained Staff Available:</h5>
              {responsePackage.trained_staff.slice(0, 3).map((staff: any) => (
                <p key={staff.id}>{staff.name} - {staff.qualifications.join(', ')}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Main Page
// ============================================================================

export default function StaffMedicalEmergencyPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<'emergencies' | 'resources' | 'guides'>('emergencies');

  const { data: activeEmergencies, isLoading: emergenciesLoading, refetch: refetchEmergencies } = useQuery({
    queryKey: ['activeEmergencies'],
    queryFn: () => api.getActiveEmergencies(undefined),
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  const { data: trainedStaff, isLoading: staffLoading } = useQuery({
    queryKey: ['trainedStaff'],
    queryFn: () => api.getTrainedStaff(undefined),
    enabled: activeTab === 'resources',
  });

  const { data: aeds, isLoading: aedsLoading } = useQuery({
    queryKey: ['aedLocations'],
    queryFn: () => api.getAEDLocations(undefined),
    enabled: activeTab === 'resources',
  });

  const { data: firstAidKits, isLoading: kitsLoading } = useQuery({
    queryKey: ['firstAidKits'],
    queryFn: () => api.getFirstAidKits(undefined),
    enabled: activeTab === 'resources',
  });

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin" />
      </div>
    );
  }

  return (
    <StaffLayout title="Medical Emergency Response System">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-50 mb-2">Medical Emergency Response System</h1>
            <p className="text-earth-600 dark:text-earth-300">
              Coordinated medical emergency response with staff training, equipment locations, and patron medical info
            </p>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6 border-b">
            {(['emergencies', 'resources', 'guides'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 font-semibold border-b-2 transition ${
                  activeTab === tab
                    ? 'border-red-600 text-red-600'
                    : 'border-transparent text-earth-600 hover:text-earth-900 dark:text-earth-50 dark:hover:text-earth-100'
                }`}
              >
                {tab === 'emergencies' && '🚨 Active Emergencies'}
                {tab === 'resources' && '📍 Resources'}
                {tab === 'guides' && '📖 Guides & Training'}
              </button>
            ))}
          </div>

          {/* Tab: Active Emergencies */}
          {activeTab === 'emergencies' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-50 mb-1">Active Medical Emergencies</h2>
                  {activeEmergencies && (
                    <p className="text-earth-600 dark:text-earth-300">
                      {activeEmergencies.total_active} active
                      {activeEmergencies.life_threatening_count > 0 &&
                        ` (${activeEmergencies.life_threatening_count} life-threatening)`}
                    </p>
                  )}
                </div>
                <EmergencyTriggerForm onSuccess={() => refetchEmergencies()} />
              </div>

              {emergenciesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 motion-safe:animate-spin" />
                </div>
              ) : activeEmergencies && activeEmergencies.total_active > 0 ? (
                <div className="grid gap-4">
                  {activeEmergencies.emergencies.map((alert: any) => (
                    <ActiveEmergencyCard key={alert.id} alert={alert} onRefresh={() => refetchEmergencies()} />
                  ))}
                </div>
              ) : (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-8 text-center">
                  <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto mb-3" />
                  <p className="text-earth-600 dark:text-earth-300 font-semibold">No active medical emergencies</p>
                </div>
              )}
            </div>
          )}

          {/* Tab: Resources */}
          {activeTab === 'resources' && (
            <div className="space-y-6">
              {/* Trained Staff */}
              <div className="bg-white dark:bg-earth-800 rounded-lg border p-6">
                <h3 className="text-xl font-bold text-earth-900 dark:text-earth-50 mb-4 flex items-center gap-2">
                  <Users className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
                  Staff with Medical Training
                </h3>

                {staffLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                  </div>
                ) : trainedStaff && trainedStaff.length > 0 ? (
                  <div className="space-y-2">
                    {trainedStaff.map((staff: any) => (
                      <div key={staff.id} className="p-3 bg-earth-50 dark:bg-earth-800/20 rounded border border-earth-200 dark:border-earth-700">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-semibold text-earth-900 dark:text-earth-50">{staff.name}</p>
                            <div className="flex gap-2 flex-wrap mt-1">
                              {staff.qualifications.map((q: string) => (
                                <span key={q} className="bg-earth-200 text-earth-800 dark:text-lsc-orange-light text-xs px-2 py-1 rounded">
                                  {q}
                                </span>
                              ))}
                            </div>
                          </div>
                          <span className="text-xs text-earth-600 dark:text-earth-300">{staff.phone}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-earth-600 dark:text-earth-300">No staff with medical training currently</p>
                )}
              </div>

              {/* AED Locations */}
              <div className="bg-white dark:bg-earth-800 rounded-lg border p-6">
                <h3 className="text-xl font-bold text-earth-900 dark:text-earth-50 mb-4 flex items-center gap-2">
                  <Zap className="w-6 h-6 text-yellow-600" />
                  AED (Automated External Defibrillator) Locations
                </h3>

                {aedsLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                  </div>
                ) : aeds && aeds.length > 0 ? (
                  <div className="space-y-2">
                    {aeds.map((aed: any) => (
                      <div key={aed.id} className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded border border-yellow-200 dark:border-yellow-800">
                        <div>
                          <p className="font-semibold text-earth-900 dark:text-earth-50">{aed.location_description}</p>
                          {aed.room_number && <p className="text-sm text-earth-600 dark:text-earth-300">Room: {aed.room_number}</p>}
                          {aed.access_instructions && (
                            <p className="text-sm text-earth-700 dark:text-earth-200 mt-1">
                              <strong>Access:</strong> {aed.access_instructions}
                            </p>
                          )}
                          <div className="flex gap-2 mt-2 text-xs">
                            {aed.visible_signage && (
                              <span className="bg-yellow-200 text-yellow-800 dark:text-yellow-300 px-2 py-1 rounded">✓ Visible Signage</span>
                            )}
                            {aed.directional_signage && (
                              <span className="bg-yellow-200 text-yellow-800 dark:text-yellow-300 px-2 py-1 rounded">✓ Directional Signs</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-earth-600 dark:text-earth-300">No AED locations registered</p>
                )}
              </div>

              {/* First Aid Kit Locations */}
              <div className="bg-white dark:bg-earth-800 rounded-lg border p-6">
                <h3 className="text-xl font-bold text-earth-900 dark:text-earth-50 mb-4 flex items-center gap-2">
                  <Home className="w-6 h-6 text-green-600" />
                  First Aid Kit Locations
                </h3>

                {kitsLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                  </div>
                ) : firstAidKits && firstAidKits.length > 0 ? (
                  <div className="space-y-2">
                    {firstAidKits.map((kit: any) => (
                      <div key={kit.id} className="p-3 bg-green-50 dark:bg-green-900/20 rounded border border-green-200 dark:border-green-800">
                        <div>
                          <p className="font-semibold text-earth-900 dark:text-earth-50">{kit.location_description}</p>
                          {kit.room_number && <p className="text-sm text-earth-600 dark:text-earth-300">Room: {kit.room_number}</p>}
                          <p className="text-sm text-earth-600 dark:text-earth-300">Type: {kit.kit_type}</p>
                          {kit.access_instructions && (
                            <p className="text-sm text-earth-700 dark:text-earth-200 mt-1">
                              <strong>Access:</strong> {kit.access_instructions}
                            </p>
                          )}
                          {kit.staff_trained && (
                            <p className="text-xs text-green-700 dark:text-green-300 mt-1">✓ Staff trained on this kit</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-earth-600 dark:text-earth-300">No first aid kit locations registered</p>
                )}
              </div>
            </div>
          )}

          {/* Tab: Guides */}
          {activeTab === 'guides' && (
            <div className="space-y-6">
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 mb-6">
                <h3 className="text-lg font-bold text-red-900 dark:text-red-200 flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-6 h-6" />
                  Critical: Always Call 911 First
                </h3>
                <p className="text-red-800 dark:text-red-300">
                  In any serious medical emergency, immediately call 911. These guides are supplementary tools
                  while waiting for emergency responders. Professional medical care is always the priority.
                </p>
              </div>

              <CPRGuideSection />
              <AEDGuideSection />
              <FirstAidBasicsSection />
            </div>
          )}
        </div>

    </StaffLayout>
  );
}
