import { AdminShell } from "../components/shells/AdminShell";
import { useState } from 'react';
import toast from 'react-hot-toast';

const safeInt = (val: string, fallback: number) => { const n = parseInt(val); return isNaN(n) ? fallback : n; };
import {
  BookOpen,
  Save,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  Info,
  Layers,
  Shield,
  X } from 'lucide-react';
import { useTranslation, t} from '@/i18n';
import { useConfigurationSection } from '@/hooks/useConfigurationSection';

const PATRON_TYPES = ['Adult', 'Juvenile', 'Teen', 'Senior'] as const;

const MATRIX_MATERIAL_TYPES = [
  'Books',
  'DVDs',
  'Audiobooks',
  'Magazines',
  'eBooks',
  'Equipment',
  'Hotspots',
  'Museum Passes',
] as const;

const ALL_MATERIAL_TYPES = [
  'Books',
  'DVDs',
  'Audiobooks',
  'Magazines',
  'Newspapers',
  'eBooks',
  'Equipment',
  'Hotspots',
  'Museum Passes',
  'Seeds',
  '3D Prints',
] as const;

interface DefaultRules {
  loanPeriodDays: number;
  renewalLimit: number;
  holdLimit: number;
  overdueFinePerDay: string;
  maxFine: string;
}

interface CellRule {
  loanDays: number;
  renewalLimit: number;
}

interface SpecialRule {
  id: number;
  description: string;
  active: boolean;
}

interface MaterialTypeConfig {
  name: string;
  defaultLoanPeriod: number;
  maxRenewals: number;
  holdable: boolean;
  renewable: boolean;
}

type EditingCell = { material: string; patron: string } | null;

interface CirculationRulesConfig extends Record<string, unknown> {
  defaults: DefaultRules;
  matrix: Record<string, Record<string, CellRule>>;
  special_rules: SpecialRule[];
  material_types: MaterialTypeConfig[];
}

function buildInitialMatrix(): Record<string, Record<string, CellRule>> {
  const matrix: Record<string, Record<string, CellRule>> = {};
  for (const mat of MATRIX_MATERIAL_TYPES) {
    matrix[mat] = {};
    for (const pat of PATRON_TYPES) {
      let loanDays = 21;
      let renewalLimit = 2;
      if (mat === 'DVDs') { loanDays = 7; renewalLimit = 1; }
      else if (mat === 'Magazines') { loanDays = 14; renewalLimit = 1; }
      else if (mat === 'Equipment') { loanDays = 7; renewalLimit = 0; }
      else if (mat === 'Hotspots') { loanDays = 14; renewalLimit = 0; }
      else if (mat === 'Museum Passes') { loanDays = 7; renewalLimit = 0; }
      if (pat === 'Juvenile' && (mat === 'Equipment' || mat === 'Hotspots')) {
        loanDays = 0;
        renewalLimit = 0;
      }
      if (pat === 'Senior') { renewalLimit = Math.min(renewalLimit + 1, 3); }
      matrix[mat]![pat] = { loanDays, renewalLimit };
    }
  }
  return matrix;
}

function buildInitialMaterialConfigs(): MaterialTypeConfig[] {
  return ALL_MATERIAL_TYPES.map((name) => {
    const configs: Record<string, Omit<MaterialTypeConfig, 'name'>> = {
      'Books': { defaultLoanPeriod: 21, maxRenewals: 2, holdable: true, renewable: true },
      'DVDs': { defaultLoanPeriod: 7, maxRenewals: 1, holdable: true, renewable: true },
      'Audiobooks': { defaultLoanPeriod: 21, maxRenewals: 2, holdable: true, renewable: true },
      'Magazines': { defaultLoanPeriod: 14, maxRenewals: 1, holdable: false, renewable: true },
      'Newspapers': { defaultLoanPeriod: 1, maxRenewals: 0, holdable: false, renewable: false },
      'eBooks': { defaultLoanPeriod: 21, maxRenewals: 1, holdable: true, renewable: true },
      'Equipment': { defaultLoanPeriod: 7, maxRenewals: 0, holdable: true, renewable: false },
      'Hotspots': { defaultLoanPeriod: 14, maxRenewals: 0, holdable: true, renewable: false },
      'Museum Passes': { defaultLoanPeriod: 7, maxRenewals: 0, holdable: true, renewable: false },
      'Seeds': { defaultLoanPeriod: 90, maxRenewals: 0, holdable: false, renewable: false },
      '3D Prints': { defaultLoanPeriod: 14, maxRenewals: 1, holdable: false, renewable: true },
    };
    return { name, ...configs[name]! };
  });
}

const DEFAULT_CONFIG: CirculationRulesConfig = {
  defaults: {
    loanPeriodDays: 21,
    renewalLimit: 2,
    holdLimit: 10,
    overdueFinePerDay: '0.25',
    maxFine: '10.00',
  },
  matrix: buildInitialMatrix(),
  special_rules: [
    { id: 1, description: 'New releases: 14-day loan, 0 renewals (all patron types)', active: true },
    { id: 2, description: 'Reference materials: In-library use only', active: true },
    { id: 3, description: 'Inter-library loans: 21-day loan, 0 renewals', active: true },
    { id: 4, description: 'Holiday extended: +7 days during Dec 15 - Jan 5', active: false },
  ],
  material_types: buildInitialMaterialConfigs(),
};

export default function AdminCirculationRulesPage() {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { t: _t } = useTranslation();
  const {
    value: config,
    setField,
    loading,
    saving,
    dirty,
    save,
    reset,
  } = useConfigurationSection<CirculationRulesConfig>('circulation_rules', DEFAULT_CONFIG, {
    successMessage: 'Circulation rules updated',
    errorMessage: 'Failed to update circulation rules',
    defaultReason: 'Admin update via circulation rules UI',
  });

  const defaults = config.defaults;
  const matrix = config.matrix;
  const specialRules = config.special_rules;
  const materialConfigs = config.material_types;

  const [editingCell, setEditingCell] = useState<EditingCell>(null);
  const [editLoanDays, setEditLoanDays] = useState(0);
  const [editRenewalLimit, setEditRenewalLimit] = useState(0);
  const [editingSpecialRuleId, setEditingSpecialRuleId] = useState<number | 'new' | null>(null);
  const [editRuleDescription, setEditRuleDescription] = useState('');
  const [editRuleActive, setEditRuleActive] = useState(true);

  const handleDefaultChange = (field: keyof DefaultRules, value: string) => {
    if (field === 'overdueFinePerDay' || field === 'maxFine') {
      setField('defaults', { ...defaults, [field]: value });
    } else {
      const numValue = parseInt(value);
      if (!isNaN(numValue)) {
        setField('defaults', { ...defaults, [field]: numValue });
      }
    }
  };

  const startEditingCell = (material: string, patron: string) => {
    const cell = matrix[material]?.[patron];
    if (!cell) return;
    setEditingCell({ material, patron });
    setEditLoanDays(cell.loanDays);
    setEditRenewalLimit(cell.renewalLimit);
  };

  const saveCell = () => {
    if (!editingCell) return;
    const { material, patron } = editingCell;
    setField('matrix', {
      ...matrix,
      [material]: {
        ...matrix[material],
        [patron]: { loanDays: editLoanDays, renewalLimit: editRenewalLimit },
      },
    });
    setEditingCell(null);
  };

  const cancelEditCell = () => {
    setEditingCell(null);
  };

  const cellDiffersFromDefault = (cell: CellRule): boolean => {
    return cell.loanDays !== defaults.loanPeriodDays || cell.renewalLimit !== defaults.renewalLimit;
  };

  const toggleSpecialRule = (id: number) => {
    setField('special_rules',
      specialRules.map((r) => (r.id === id ? { ...r, active: !r.active } : r))
    );
  };

  const deleteSpecialRule = (id: number) => {
    setField('special_rules', specialRules.filter((r) => r.id !== id));
    toast.success(t('toast.adminCirculationRules.ruleDeleted'));
  };

  const toggleMaterialConfig = (index: number, field: 'holdable' | 'renewable') => {
    setField('material_types',
      materialConfigs.map((c, i) => (i === index ? { ...c, [field]: !c[field] } : c))
    );
  };

  const updateMaterialConfig = (index: number, field: 'defaultLoanPeriod' | 'maxRenewals', value: string) => {
    const numValue = parseInt(value);
    if (isNaN(numValue)) return;
    setField('material_types',
      materialConfigs.map((c, i) => (i === index ? { ...c, [field]: numValue } : c))
    );
  };

  const startAddSpecialRule = () => {
    setEditingSpecialRuleId('new');
    setEditRuleDescription('');
    setEditRuleActive(true);
  };

  const startEditSpecialRule = (rule: SpecialRule) => {
    setEditingSpecialRuleId(rule.id);
    setEditRuleDescription(rule.description);
    setEditRuleActive(rule.active);
  };

  const saveSpecialRule = () => {
    const desc = editRuleDescription.trim();
    if (!desc) {
      toast.error(t('toast.adminCirculationRules.descriptionRequired'));
      return;
    }
    if (editingSpecialRuleId === 'new') {
      const nextId = specialRules.length > 0 ? Math.max(...specialRules.map((r) => r.id)) + 1 : 1;
      setField('special_rules', [...specialRules, { id: nextId, description: desc, active: editRuleActive }]);
      toast.success(t('toast.adminCirculationRules.ruleAdded'));
    } else if (editingSpecialRuleId !== null) {
      setField('special_rules',
        specialRules.map((r) =>
          r.id === editingSpecialRuleId ? { ...r, description: desc, active: editRuleActive } : r
        )
      );
      toast.success(t('toast.adminCirculationRules.ruleUpdated'));
    }
    setEditingSpecialRuleId(null);
  };

  const cancelEditSpecialRule = () => {
    setEditingSpecialRuleId(null);
  };

  if (loading) {
    return (
      <AdminShell title="Circulation Rules">
        <div className="max-w-5xl mx-auto p-6 flex items-center justify-center min-h-[200px]">
          <RefreshCw className="w-6 h-6 motion-safe:animate-spin text-yellow-600" />
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell title="Circulation Rules">
    <div className="max-w-5xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <BookOpen className="w-8 h-8 text-yellow-600" />
            <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
              Circulation Rules
            </h1>
          </div>
        </div>

        {/* Info Banner */}
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              Circulation rules define borrowing privileges by patron type and material type.
              Rules are evaluated from most specific to least specific, with the default rule
              used as a fallback.
            </p>
          </div>
        </div>

        {/* Default Rules */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Default Rules
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Loan Period (days)
              </label>
              <input
                type="number"
                min="1"
                max="365"
                value={defaults.loanPeriodDays}
                onChange={(e) => handleDefaultChange('loanPeriodDays', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Renewal Limit
              </label>
              <input
                type="number"
                min="0"
                max="10"
                value={defaults.renewalLimit}
                onChange={(e) => handleDefaultChange('renewalLimit', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Hold Limit
              </label>
              <input
                type="number"
                min="1"
                max="100"
                value={defaults.holdLimit}
                onChange={(e) => handleDefaultChange('holdLimit', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Overdue Fine / Day ($)
              </label>
              <input
                type="number"
                min="0"
                max="10"
                step="0.01"
                value={defaults.overdueFinePerDay}
                onChange={(e) => handleDefaultChange('overdueFinePerDay', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Max Fine ($)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={defaults.maxFine}
                onChange={(e) => handleDefaultChange('maxFine', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Rules Matrix */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Layers className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Rules Matrix
            </h2>
          </div>
          <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
            Click a cell to edit loan days and renewal limits. Cells highlighted in yellow differ from the default.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-earth-200 dark:border-earth-700">
                  <th className="text-left py-3 px-3 font-medium text-earth-700 dark:text-earth-300 sticky left-0 bg-white dark:bg-earth-800 z-10 min-w-[140px]">
                    Material Type
                  </th>
                  {PATRON_TYPES.map((patron) => (
                    <th
                      key={patron}
                      className="text-center py-3 px-3 font-medium text-earth-700 dark:text-earth-300 min-w-[120px]"
                    >
                      {patron}
                      <div className="text-xs font-normal text-earth-600 dark:text-earth-400">Loan / Renewals</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MATRIX_MATERIAL_TYPES.map((material) => (
                  <tr
                    key={material}
                    className="border-b border-earth-100 dark:border-earth-700"
                  >
                    <td className="py-3 px-3 font-medium text-earth-900 dark:text-white sticky left-0 bg-white dark:bg-earth-800 z-10">
                      {material}
                    </td>
                    {PATRON_TYPES.map((patron) => {
                      const cell = matrix[material]?.[patron];
                      if (!cell) return <td key={patron} />;
                      const isEditing =
                        editingCell?.material === material &&
                        editingCell?.patron === patron;
                      const differs = cellDiffersFromDefault(cell);

                      return (
                        <td key={patron} className="py-2 px-2 text-center">
                          {isEditing ? (
                            <div className="flex flex-col items-center gap-1">
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min="0"
                                  max="365"
                                  value={editLoanDays}
                                  onChange={(e) =>
                                    setEditLoanDays(safeInt(e.target.value, 0))
                                  }
                                  className="w-14 px-1 py-1 text-center border border-earth-300 dark:border-earth-500 rounded bg-white dark:bg-earth-700 text-earth-900 dark:text-white text-xs"
                                  autoFocus
                                />
                                <span className="text-xs text-earth-600">d</span>
                                <input
                                  type="number"
                                  min="0"
                                  max="10"
                                  value={editRenewalLimit}
                                  onChange={(e) =>
                                    setEditRenewalLimit(safeInt(e.target.value, 0))
                                  }
                                  className="w-14 px-1 py-1 text-center border border-earth-300 dark:border-earth-500 rounded bg-white dark:bg-earth-700 text-earth-900 dark:text-white text-xs"
                                />
                                <span className="text-xs text-earth-600">r</span>
                              </div>
                              <div className="flex gap-1">
                                <button
                                  onClick={saveCell}
                                  className="px-2 py-0.5 text-xs bg-yellow-600 text-white rounded hover:bg-yellow-700"
                                >
                                  OK
                                </button>
                                <button
                                  onClick={cancelEditCell}
                                  className="px-2 py-0.5 text-xs bg-earth-200 dark:bg-earth-600 text-earth-700 dark:text-earth-200 rounded hover:bg-earth-300 dark:hover:bg-earth-500"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              onClick={() => startEditingCell(material, patron)}
                              className={`inline-block px-3 py-1.5 rounded text-xs font-mono cursor-pointer transition-colors ${
                                differs
                                  ? 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200 hover:bg-yellow-100 dark:hover:bg-yellow-900/30'
                                  : 'bg-earth-50 dark:bg-earth-700 text-earth-700 dark:text-earth-300 hover:bg-earth-100 dark:hover:bg-earth-600'
                              }`}
                            >
                              {cell.loanDays === 0
                                ? 'N/A'
                                : `${cell.loanDays}d / ${cell.renewalLimit}r`}
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Special Rules */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-yellow-600" />
              <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
                Special Rules
              </h2>
            </div>
            <button
              onClick={startAddSpecialRule}
              className="flex items-center gap-1 px-3 py-1.5 text-sm bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Rule
            </button>
          </div>

          {editingSpecialRuleId === 'new' && (
            <div className="border border-yellow-300 dark:border-yellow-700 rounded-lg p-4 bg-yellow-50/50 dark:bg-yellow-900/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-earth-900 dark:text-white">{t('toast.adminCirculationRules.addRule')}</span>
                <button onClick={cancelEditSpecialRule} className="p-1 text-earth-500 hover:text-earth-700 dark:text-earth-400 dark:hover:text-earth-200">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                type="text"
                value={editRuleDescription}
                onChange={(e) => setEditRuleDescription(e.target.value)}
                placeholder={t('toast.adminCirculationRules.descriptionPlaceholder')}
                className="w-full px-3 py-2 text-sm border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white placeholder-earth-400 dark:placeholder-earth-500"
                autoFocus
              />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    role="switch" aria-checked={editRuleActive} aria-label="Rule active state" onClick={() => setEditRuleActive(!editRuleActive)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ${
                      editRuleActive ? 'bg-yellow-600' : 'bg-earth-200 dark:bg-earth-700'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                      editRuleActive ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </button>
                  <span className="text-sm text-earth-600 dark:text-earth-400">
                    {editRuleActive ? t('toast.adminCirculationRules.active') : t('toast.adminCirculationRules.inactive')}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button onClick={cancelEditSpecialRule} className="px-3 py-1.5 text-sm bg-earth-200 dark:bg-earth-600 text-earth-700 dark:text-earth-200 rounded-lg hover:bg-earth-300 dark:hover:bg-earth-500 transition-colors">
                    {t('toast.adminCirculationRules.cancel')}
                  </button>
                  <button onClick={saveSpecialRule} className="px-3 py-1.5 text-sm bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors">
                    {t('toast.adminCirculationRules.save')}
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {specialRules.map((rule) => (
              <div key={rule.id}>
                {editingSpecialRuleId === rule.id ? (
                  <div className="border border-yellow-300 dark:border-yellow-700 rounded-lg p-4 bg-yellow-50/50 dark:bg-yellow-900/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-earth-900 dark:text-white">{t('toast.adminCirculationRules.editRule')}</span>
                      <button onClick={cancelEditSpecialRule} className="p-1 text-earth-500 hover:text-earth-700 dark:text-earth-400 dark:hover:text-earth-200">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={editRuleDescription}
                      onChange={(e) => setEditRuleDescription(e.target.value)}
                      placeholder={t('toast.adminCirculationRules.descriptionPlaceholder')}
                      className="w-full px-3 py-2 text-sm border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white placeholder-earth-400 dark:placeholder-earth-500"
                      autoFocus
                    />
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          role="switch" aria-checked={editRuleActive} aria-label="Rule active state" onClick={() => setEditRuleActive(!editRuleActive)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ${
                            editRuleActive ? 'bg-yellow-600' : 'bg-earth-200 dark:bg-earth-700'
                          }`}
                        >
                          <span className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                            editRuleActive ? 'translate-x-6' : 'translate-x-1'
                          }`} />
                        </button>
                        <span className="text-sm text-earth-600 dark:text-earth-400">
                          {editRuleActive ? t('toast.adminCirculationRules.active') : t('toast.adminCirculationRules.inactive')}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={cancelEditSpecialRule} className="px-3 py-1.5 text-sm bg-earth-200 dark:bg-earth-600 text-earth-700 dark:text-earth-200 rounded-lg hover:bg-earth-300 dark:hover:bg-earth-500 transition-colors">
                          {t('toast.adminCirculationRules.cancel')}
                        </button>
                        <button onClick={saveSpecialRule} className="px-3 py-1.5 text-sm bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors">
                          {t('toast.adminCirculationRules.save')}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between py-3 px-4 border border-earth-200 dark:border-earth-700 rounded-lg">
                    <div className="flex items-center gap-3 flex-1">
                      <button
                        type="button"
                        role="switch" aria-checked={rule.active} aria-label={`Toggle rule: ${rule.description}`} onClick={() => toggleSpecialRule(rule.id)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ${
                          rule.active
                            ? 'bg-yellow-600'
                            : 'bg-earth-200 dark:bg-earth-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                            rule.active ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                      <span
                        className={`text-sm ${
                          rule.active
                            ? 'text-earth-900 dark:text-white'
                            : 'text-earth-600 dark:text-earth-400'
                        }`}
                      >
                        {rule.description}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 ml-3">
                      <button
                        onClick={() => startEditSpecialRule(rule)}
                        className="p-1.5 text-earth-600 hover:text-yellow-600 dark:text-earth-400 dark:hover:text-yellow-500 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteSpecialRule(rule.id)}
                        className="p-1.5 text-earth-600 hover:text-red-600 dark:text-earth-400 dark:hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Material Type Settings */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Layers className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Material Type Settings
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-earth-200 dark:border-earth-700">
                  <th className="text-left py-3 px-3 font-medium text-earth-700 dark:text-earth-300">
                    Material Type
                  </th>
                  <th className="text-center py-3 px-3 font-medium text-earth-700 dark:text-earth-300">
                    Default Loan Period
                  </th>
                  <th className="text-center py-3 px-3 font-medium text-earth-700 dark:text-earth-300">
                    Max Renewals
                  </th>
                  <th className="text-center py-3 px-3 font-medium text-earth-700 dark:text-earth-300">
                    Holdable
                  </th>
                  <th className="text-center py-3 px-3 font-medium text-earth-700 dark:text-earth-300">
                    Renewable
                  </th>
                </tr>
              </thead>
              <tbody>
                {materialConfigs.map((mtConfig, index) => (
                  <tr
                    key={mtConfig.name}
                    className="border-b border-earth-100 dark:border-earth-700"
                  >
                    <td className="py-3 px-3 font-medium text-earth-900 dark:text-white">
                      {mtConfig.name}
                    </td>
                    <td className="py-2 px-3 text-center">
                      <input
                        type="number"
                        min="0"
                        max="365"
                        value={mtConfig.defaultLoanPeriod}
                        onChange={(e) =>
                          updateMaterialConfig(index, 'defaultLoanPeriod', e.target.value)
                        }
                        className="w-20 px-2 py-1 text-center border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white text-sm"
                      />
                    </td>
                    <td className="py-2 px-3 text-center">
                      <input
                        type="number"
                        min="0"
                        max="10"
                        value={mtConfig.maxRenewals}
                        onChange={(e) =>
                          updateMaterialConfig(index, 'maxRenewals', e.target.value)
                        }
                        className="w-20 px-2 py-1 text-center border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white text-sm"
                      />
                    </td>
                    <td className="py-2 px-3 text-center">
                      <button
                        type="button"
                        role="switch" aria-checked={mtConfig.holdable} aria-label={`${mtConfig.name} holdable`} onClick={() => toggleMaterialConfig(index, 'holdable')}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          mtConfig.holdable
                            ? 'bg-yellow-600'
                            : 'bg-earth-200 dark:bg-earth-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                            mtConfig.holdable ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="py-2 px-3 text-center">
                      <button
                        type="button"
                        role="switch" aria-checked={mtConfig.renewable} aria-label={`${mtConfig.name} renewable`} onClick={() => toggleMaterialConfig(index, 'renewable')}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          mtConfig.renewable
                            ? 'bg-yellow-600'
                            : 'bg-earth-200 dark:bg-earth-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                            mtConfig.renewable ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Save / Reset Buttons */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 flex gap-3">
          <button
            onClick={() => save()}
            disabled={saving || !dirty}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors disabled:opacity-50 font-medium"
          >
            {saving ? (
              <RefreshCw className="w-5 h-5 motion-safe:animate-spin" />
            ) : (
              <Save className="w-5 h-5" />
            )}
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
          {dirty && (
            <button
              onClick={reset}
              disabled={saving}
              className="px-4 py-3 bg-earth-200 dark:bg-earth-600 text-earth-700 dark:text-earth-200 rounded-lg hover:bg-earth-300 dark:hover:bg-earth-500 transition-colors disabled:opacity-50 font-medium"
            >
              Reset
            </button>
          )}
        </div>
    </div>
    </AdminShell>
  );
}
