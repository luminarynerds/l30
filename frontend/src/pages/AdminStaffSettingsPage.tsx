import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Save, RefreshCw, Users, Building2, Lock, Calendar, GraduationCap, ChevronDown, ChevronRight, Plus, Shield, AlertTriangle, X } from 'lucide-react';
import { AdminShell } from '../components/shells/AdminShell'

const safeInt = (val: string, fallback: number) => { const n = parseInt(val); return isNaN(n) ? fallback : n; };

interface RolePermissions {
  // Circulation
  can_checkout: boolean;
  can_checkin: boolean;
  can_renew: boolean;
  can_waive_fines: boolean;
  // Cataloging
  can_create_records: boolean;
  can_edit_records: boolean;
  can_delete_records: boolean;
  can_import: boolean;
  // Patrons
  can_view_patrons: boolean;
  can_edit_patrons: boolean;
  can_create_patrons: boolean;
  can_merge_patrons: boolean;
  // Admin
  can_manage_staff: boolean;
  can_manage_settings: boolean;
  can_view_reports: boolean;
  can_manage_features: boolean;
}

interface Role {
  name: string;
  description: string;
  memberCount: number;
  active: boolean;
  permissions: RolePermissions;
}

interface Department {
  name: string;
  color: string;
  headCount: number;
  active: boolean;
}

interface StaffPolicies {
  require_2fa: boolean;
  session_timeout: number;
  max_concurrent_sessions: number;
  password_expiry_days: number;
  allow_remote_access: boolean;
  require_vpn: boolean;
  ip_whitelist_enabled: boolean;
}

interface SchedulingSettings {
  default_shift_duration: number;
  allow_shift_swaps: boolean;
  require_manager_approval: boolean;
  overtime_tracking: boolean;
  break_duration: number;
  max_hours_per_week: number;
}

interface TrainingSettings {
  require_onboarding: boolean;
  training_deadline_days: number;
  annual_ce_hours: number;
  track_certifications: boolean;
  allow_self_paced: boolean;
}

const defaultPermissions = (overrides: Partial<RolePermissions> = {}): RolePermissions => ({
  can_checkout: false,
  can_checkin: false,
  can_renew: false,
  can_waive_fines: false,
  can_create_records: false,
  can_edit_records: false,
  can_delete_records: false,
  can_import: false,
  can_view_patrons: false,
  can_edit_patrons: false,
  can_create_patrons: false,
  can_merge_patrons: false,
  can_manage_staff: false,
  can_manage_settings: false,
  can_view_reports: false,
  can_manage_features: false,
  ...overrides,
});

const allTrue: RolePermissions = defaultPermissions({
  can_checkout: true, can_checkin: true, can_renew: true, can_waive_fines: true,
  can_create_records: true, can_edit_records: true, can_delete_records: true, can_import: true,
  can_view_patrons: true, can_edit_patrons: true, can_create_patrons: true, can_merge_patrons: true,
  can_manage_staff: true, can_manage_settings: true, can_view_reports: true, can_manage_features: true,
});

const initialRoles: Role[] = [
  { name: 'Super Admin', description: 'Full system access with all permissions', memberCount: 2, active: true, permissions: { ...allTrue } },
  { name: 'Admin', description: 'Administrative access without system configuration', memberCount: 4, active: true, permissions: defaultPermissions({ can_checkout: true, can_checkin: true, can_renew: true, can_waive_fines: true, can_view_patrons: true, can_edit_patrons: true, can_create_patrons: true, can_merge_patrons: true, can_manage_staff: true, can_view_reports: true }) },
  { name: 'Director', description: 'Branch director with reporting and staff oversight', memberCount: 3, active: true, permissions: defaultPermissions({ can_checkout: true, can_checkin: true, can_renew: true, can_waive_fines: true, can_view_patrons: true, can_edit_patrons: true, can_manage_staff: true, can_view_reports: true }) },
  { name: 'Librarian', description: 'General librarian with circulation and patron access', memberCount: 12, active: true, permissions: defaultPermissions({ can_checkout: true, can_checkin: true, can_renew: true, can_view_patrons: true, can_edit_patrons: true, can_create_patrons: true, can_create_records: true, can_edit_records: true }) },
  { name: 'Circulation', description: 'Circulation desk staff', memberCount: 8, active: true, permissions: defaultPermissions({ can_checkout: true, can_checkin: true, can_renew: true, can_view_patrons: true, can_edit_patrons: true }) },
  { name: 'Cataloging', description: 'Cataloging and technical services staff', memberCount: 5, active: true, permissions: defaultPermissions({ can_create_records: true, can_edit_records: true, can_delete_records: true, can_import: true }) },
  { name: 'Reference', description: 'Reference desk and research assistance', memberCount: 6, active: true, permissions: defaultPermissions({ can_checkout: true, can_checkin: true, can_renew: true, can_view_patrons: true }) },
  { name: 'Volunteer', description: 'Limited access for library volunteers', memberCount: 15, active: false, permissions: defaultPermissions({ can_checkin: true, can_view_patrons: true }) },
];

const initialDepartments: Department[] = [
  { name: 'Administration', color: 'bg-blue-500', headCount: 6, active: true },
  { name: 'Circulation', color: 'bg-green-500', headCount: 12, active: true },
  { name: 'Reference', color: 'bg-purple-500', headCount: 8, active: true },
  { name: 'Youth Services', color: 'bg-pink-500', headCount: 5, active: true },
  { name: 'Technical Services', color: 'bg-orange-500', headCount: 7, active: true },
  { name: 'Digital Services', color: 'bg-cyan-500', headCount: 4, active: true },
  { name: 'Outreach', color: 'bg-amber-500', headCount: 3, active: false },
];

const permissionCategories: { label: string; keys: (keyof RolePermissions)[] }[] = [
  { label: 'Circulation', keys: ['can_checkout', 'can_checkin', 'can_renew', 'can_waive_fines'] },
  { label: 'Cataloging', keys: ['can_create_records', 'can_edit_records', 'can_delete_records', 'can_import'] },
  { label: 'Patrons', keys: ['can_view_patrons', 'can_edit_patrons', 'can_create_patrons', 'can_merge_patrons'] },
  { label: 'Admin', keys: ['can_manage_staff', 'can_manage_settings', 'can_view_reports', 'can_manage_features'] },
];

const formatPermissionLabel = (key: string): string => {
  return key
    .replace('can_', '')
    .split('_')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
};

export default function AdminStaffSettingsPage() {
  const [saving, setSaving] = useState(false);
  const [expandedRole, setExpandedRole] = useState<string | null>(null);
  const [roles, setRoles] = useState<Role[]>(initialRoles);
  const [departments, setDepartments] = useState<Department[]>(initialDepartments);
  const [showAddDept, setShowAddDept] = useState(false);
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptColor, setNewDeptColor] = useState('bg-blue-500');

  const [policies, setPolicies] = useState<StaffPolicies>({
    require_2fa: false,
    session_timeout: 30,
    max_concurrent_sessions: 3,
    password_expiry_days: 90,
    allow_remote_access: true,
    require_vpn: false,
    ip_whitelist_enabled: false,
  });

  const [scheduling, setScheduling] = useState<SchedulingSettings>({
    default_shift_duration: 8,
    allow_shift_swaps: true,
    require_manager_approval: true,
    overtime_tracking: true,
    break_duration: 30,
    max_hours_per_week: 40,
  });

  const [training, setTraining] = useState<TrainingSettings>({
    require_onboarding: true,
    training_deadline_days: 30,
    annual_ce_hours: 20,
    track_certifications: true,
    allow_self_paced: true,
  });

  const handlePermissionChange = (roleIndex: number, key: keyof RolePermissions) => {
    setRoles(prev => {
      const updated = [...prev];
      const role = { ...updated[roleIndex]! };
      role.permissions = { ...role.permissions, [key]: !role.permissions[key] };
      updated[roleIndex] = role;
      return updated;
    });
  };

  const handleDepartmentToggle = (index: number) => {
    setDepartments(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index]!, active: !updated[index]!.active };
      return updated;
    });
  };

  const deptColorOptions = [
    'bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-pink-500',
    'bg-orange-500', 'bg-cyan-500', 'bg-amber-500', 'bg-red-500',
    'bg-teal-500', 'bg-indigo-500',
  ];

  const handleAddDepartment = () => {
    const trimmed = newDeptName.trim();
    if (!trimmed) {
      toast.error('Department name is required');
      return;
    }
    if (departments.some(d => d.name.toLowerCase() === trimmed.toLowerCase())) {
      toast.error('A department with that name already exists');
      return;
    }
    setDepartments(prev => [...prev, { name: trimmed, color: newDeptColor, headCount: 0, active: true }]);
    setNewDeptName('');
    setNewDeptColor('bg-blue-500');
    setShowAddDept(false);
    toast.success('Department added');
  };

  const handleSave = async () => {
    setSaving(true);
    await new Promise(resolve => setTimeout(resolve, 200));
    setSaving(false);
    toast('Preview only — changes not saved (backend pending)');
  };

  const toggleButton = (active: boolean, onClick: () => void) => (
    <button
      type="button"
      onClick={onClick}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
        active
          ? 'bg-yellow-600'
          : 'bg-earth-200 dark:bg-earth-700'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
          active ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );

  const inputClasses = "w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white";

  return (

    <AdminShell title="Staff Settings">    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-lg p-4 mb-6 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-medium text-amber-800 dark:text-amber-200">Preview Mode</p>
          <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">This page shows sample data. Changes are not saved. Backend integration is pending.</p>
        </div>
      </div>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-yellow-600" />
            <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
              Staff Settings
            </h1>
          </div>
        </div>

        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
          <p className="text-sm text-yellow-800 dark:text-yellow-200">
            Configure staff roles, permissions, department assignments, and workplace policies.
            Changes will apply to all staff members system-wide.
          </p>
        </div>

        {/* Roles & Permissions */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Roles & Permissions
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-earth-200 dark:border-earth-700">
                  <th className="text-left py-3 px-2 text-earth-700 dark:text-earth-300 font-medium">Role</th>
                  <th className="text-left py-3 px-2 text-earth-700 dark:text-earth-300 font-medium">Description</th>
                  <th className="text-center py-3 px-2 text-earth-700 dark:text-earth-300 font-medium">Members</th>
                  <th className="text-center py-3 px-2 text-earth-700 dark:text-earth-300 font-medium">Status</th>
                  <th className="text-center py-3 px-2 text-earth-700 dark:text-earth-300 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((role, index) => (
                  <React.Fragment key={role.name}>
                    <tr className="border-b border-earth-100 dark:border-earth-700">
                      <td className="py-3 px-2 font-medium text-earth-900 dark:text-white">{role.name}</td>
                      <td className="py-3 px-2 text-earth-600 dark:text-earth-300">{role.description}</td>
                      <td className="py-3 px-2 text-center text-earth-900 dark:text-white">{role.memberCount}</td>
                      <td className="py-3 px-2 text-center">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          role.active
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-earth-100 text-earth-600 dark:bg-earth-700 dark:text-earth-400'
                        }`}>
                          {role.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-center">
                        <button
                          onClick={() => setExpandedRole(expandedRole === role.name ? null : role.name)}
                          className="inline-flex items-center gap-1 px-3 py-1 text-sm text-yellow-600 hover:text-yellow-700 dark:text-yellow-500 dark:hover:text-yellow-400 font-medium"
                        >
                          {expandedRole === role.name ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                          Edit
                        </button>
                      </td>
                    </tr>
                    {expandedRole === role.name && (
                      <tr>
                        <td colSpan={5} className="py-4 px-2">
                          <div className="bg-earth-50 dark:bg-earth-900/50 rounded-lg p-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                              {permissionCategories.map(category => (
                                <div key={category.label}>
                                  <h4 className="font-medium text-earth-900 dark:text-white mb-3 text-sm uppercase tracking-wide">
                                    {category.label}
                                  </h4>
                                  <div className="space-y-2">
                                    {category.keys.map(key => (
                                      <label key={key} className="flex items-center gap-2 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={role.permissions[key]}
                                          onChange={() => handlePermissionChange(index, key)}
                                          className="w-4 h-4 rounded border-earth-300 dark:border-earth-500 text-yellow-600 focus:ring-yellow-500"
                                        />
                                        <span className="text-sm text-earth-700 dark:text-earth-300">
                                          {formatPermissionLabel(key)}
                                        </span>
                                      </label>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Department Configuration */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-yellow-600" />
              <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
                Department Configuration
              </h2>
            </div>
            <button
              onClick={() => setShowAddDept(v => !v)}
              className="inline-flex items-center gap-1 px-3 py-2 text-sm bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors font-medium"
            >
              {showAddDept ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {showAddDept ? 'Cancel' : 'Add Department'}
            </button>
          </div>

          {showAddDept && (
            <div className="bg-earth-50 dark:bg-earth-900/50 rounded-lg p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                    Department Name
                  </label>
                  <input
                    type="text"
                    value={newDeptName}
                    onChange={(e) => setNewDeptName(e.target.value)}
                    placeholder="e.g. Archives"
                    className={inputClasses}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleAddDepartment(); }}
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                    Color
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {deptColorOptions.map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewDeptColor(c)}
                        className={`w-7 h-7 rounded-full ${c} border-2 transition-all ${
                          newDeptColor === c
                            ? 'border-earth-900 dark:border-white scale-110'
                            : 'border-transparent hover:scale-105'
                        }`}
                        title={c.replace('bg-', '').replace('-500', '')}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  onClick={handleAddDepartment}
                  className="inline-flex items-center gap-1 px-4 py-2 text-sm bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors font-medium"
                >
                  <Plus className="w-4 h-4" />
                  Add Department
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {departments.map((dept, index) => (
              <div
                key={dept.name}
                className="flex items-center justify-between py-3 border-b border-earth-200 dark:border-earth-700 last:border-b-0"
              >
                <div className="flex items-center gap-3">
                  <span className={`w-3 h-3 rounded-full ${dept.color}`} />
                  <span className="font-medium text-earth-900 dark:text-white">{dept.name}</span>
                </div>
                <div className="flex items-center gap-6">
                  <span className="text-sm text-earth-600 dark:text-earth-300">
                    {dept.headCount} staff
                  </span>
                  {toggleButton(dept.active, () => handleDepartmentToggle(index))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Staff Policies */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Lock className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Staff Policies
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center pt-6">
              {toggleButton(policies.require_2fa, () => setPolicies(p => ({ ...p, require_2fa: !p.require_2fa })))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Require two-factor authentication</span>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Session Timeout (minutes)
              </label>
              <input
                type="number"
                min={5}
                max={480}
                value={policies.session_timeout}
                onChange={(e) => setPolicies(p => ({ ...p, session_timeout: safeInt(e.target.value, 5) }))}
                className={inputClasses}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Max Concurrent Sessions
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={policies.max_concurrent_sessions}
                onChange={(e) => setPolicies(p => ({ ...p, max_concurrent_sessions: safeInt(e.target.value, 1) }))}
                className={inputClasses}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Password Expiry (days)
              </label>
              <input
                type="number"
                min={0}
                max={365}
                value={policies.password_expiry_days}
                onChange={(e) => setPolicies(p => ({ ...p, password_expiry_days: safeInt(e.target.value, 0) }))}
                className={inputClasses}
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">0 = never expires</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-earth-200 dark:border-earth-700">
            <div className="flex items-center">
              {toggleButton(policies.allow_remote_access, () => setPolicies(p => ({ ...p, allow_remote_access: !p.allow_remote_access })))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Allow remote access</span>
            </div>

            <div className="flex items-center">
              {toggleButton(policies.require_vpn, () => setPolicies(p => ({ ...p, require_vpn: !p.require_vpn })))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Require VPN for remote access</span>
            </div>

            <div className="flex items-center">
              {toggleButton(policies.ip_whitelist_enabled, () => setPolicies(p => ({ ...p, ip_whitelist_enabled: !p.ip_whitelist_enabled })))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">IP whitelist enabled</span>
            </div>
          </div>
        </div>

        {/* Scheduling & Availability */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Scheduling & Availability
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Default Shift Duration (hours)
              </label>
              <input
                type="number"
                min={1}
                max={24}
                value={scheduling.default_shift_duration}
                onChange={(e) => setScheduling(s => ({ ...s, default_shift_duration: safeInt(e.target.value, 1) }))}
                className={inputClasses}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Break Duration (minutes)
              </label>
              <input
                type="number"
                min={0}
                max={120}
                value={scheduling.break_duration}
                onChange={(e) => setScheduling(s => ({ ...s, break_duration: safeInt(e.target.value, 0) }))}
                className={inputClasses}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Max Hours per Week
              </label>
              <input
                type="number"
                min={1}
                max={168}
                value={scheduling.max_hours_per_week}
                onChange={(e) => setScheduling(s => ({ ...s, max_hours_per_week: safeInt(e.target.value, 1) }))}
                className={inputClasses}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-earth-200 dark:border-earth-700">
            <div className="flex items-center">
              {toggleButton(scheduling.allow_shift_swaps, () => setScheduling(s => ({ ...s, allow_shift_swaps: !s.allow_shift_swaps })))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Allow shift swaps</span>
            </div>

            <div className="flex items-center">
              {toggleButton(scheduling.require_manager_approval, () => setScheduling(s => ({ ...s, require_manager_approval: !s.require_manager_approval })))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Require manager approval for swaps</span>
            </div>

            <div className="flex items-center">
              {toggleButton(scheduling.overtime_tracking, () => setScheduling(s => ({ ...s, overtime_tracking: !s.overtime_tracking })))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Overtime tracking enabled</span>
            </div>
          </div>
        </div>

        {/* Training & Development */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <GraduationCap className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Training & Development
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Training Completion Deadline (days)
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={training.training_deadline_days}
                onChange={(e) => setTraining(t => ({ ...t, training_deadline_days: safeInt(e.target.value, 1) }))}
                className={inputClasses}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Annual Continuing Education Hours
              </label>
              <input
                type="number"
                min={0}
                max={500}
                value={training.annual_ce_hours}
                onChange={(e) => setTraining(t => ({ ...t, annual_ce_hours: safeInt(e.target.value, 0) }))}
                className={inputClasses}
              />
            </div>

            <div className="flex items-center pt-6">
              {toggleButton(training.require_onboarding, () => setTraining(t => ({ ...t, require_onboarding: !t.require_onboarding })))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Require onboarding training</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-earth-200 dark:border-earth-700">
            <div className="flex items-center">
              {toggleButton(training.track_certifications, () => setTraining(t => ({ ...t, track_certifications: !t.track_certifications })))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Track certifications</span>
            </div>

            <div className="flex items-center">
              {toggleButton(training.allow_self_paced, () => setTraining(t => ({ ...t, allow_self_paced: !t.allow_self_paced })))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Allow self-paced training</span>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6">
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors disabled:opacity-50 font-medium"
          >
            {saving ? (
              <RefreshCw className="w-5 h-5 motion-safe:animate-spin" />
            ) : (
              <Save className="w-5 h-5" />
            )}
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
    </div>
  </AdminShell>
  );
}
