import React, { useState, useEffect, useMemo } from 'react';
import {
  Package,
  Plus,
  Minus,
  Trash2,
  Search,
  AlertTriangle,
  CheckCircle2,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Wrench,
  Wheat,
  Syringe,
  Download,
  RotateCcw,
  Clock,
  Check,
} from 'lucide-react';
import {
  BatchRemovalEvent,
  EquipmentCondition,
  InventoryCategory,
  InventoryItem,
  Language,
  PoultryBatch,
  RemovalActionType,
} from '../types';

interface InventoryViewProps {
  language?: Language;
}

const INVENTORY_STORAGE_KEY = 'surrey_poultry_inventory_v1';
const REMOVALS_STORAGE_KEY = 'surrey_poultry_removals_v1';
const BATCHES_STORAGE_KEY = 'surrey_poultry_batches_v1';

const getTodayIso = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const addDaysIso = (baseIso: string, offsetDays: number): string => {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + offsetDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
};

const createInitialInventory = (): InventoryItem[] => {
  const today = getTodayIso();
  return [
    {
      id: 'inv-1',
      name: 'PVC Water Supply Pipes (1-inch)',
      category: 'Equipment',
      subType: 'Pipes',
      runLocation: 'Run A & Run B',
      quantity: 42,
      unit: 'meters',
      minThreshold: 10,
      condition: 'Good',
      lastUpdated: today,
      notes: 'Main overhead water lines + spare elbows',
    },
    {
      id: 'inv-2',
      name: 'Automatic Nipple & Bell Drinkers',
      category: 'Equipment',
      subType: 'Drinkers',
      runLocation: 'Run A',
      quantity: 28,
      unit: 'pieces',
      minThreshold: 12,
      condition: 'Good',
      lastUpdated: today,
      notes: '24 active in Run A, 4 spare in store',
    },
    {
      id: 'inv-3',
      name: 'Galvanized Hanging Feed Troughs',
      category: 'Equipment',
      subType: 'Feed Troughs',
      runLocation: 'Run B',
      quantity: 18,
      unit: 'pieces',
      minThreshold: 8,
      condition: 'Needs Repair',
      lastUpdated: today,
      notes: '2 trough hangers need chain replacement',
    },
    {
      id: 'inv-4',
      name: 'Warm LED & Infrared Brooder Lights',
      category: 'Equipment',
      subType: 'Lights',
      runLocation: 'Brooder Run 1',
      quantity: 14,
      unit: 'bulbs',
      minThreshold: 6,
      condition: 'Good',
      lastUpdated: today,
      notes: 'Connected to relay lighting timer',
    },
    {
      id: 'inv-5',
      name: 'Broiler Starter Crumbs (50kg)',
      category: 'Feed',
      subType: 'Starter Feed',
      runLocation: 'Main Feed Store',
      quantity: 16,
      unit: '50kg bags',
      minThreshold: 6,
      lastUpdated: today,
      notes: 'Stored on raised wooden pallets',
    },
    {
      id: 'inv-6',
      name: 'Broiler Finisher Pellets (50kg)',
      category: 'Feed',
      subType: 'Finisher Feed',
      runLocation: 'Main Feed Store',
      quantity: 5,
      unit: '50kg bags',
      minThreshold: 8,
      lastUpdated: today,
      notes: 'Reorder needed before week 5 finish',
    },
    {
      id: 'inv-7',
      name: 'Newcastle (Lasota) Eye-Drop Vaccine',
      category: 'Medicine',
      subType: 'Vaccine',
      runLocation: 'Cold Fridge',
      quantity: 4,
      unit: '1000-dose vials',
      minThreshold: 2,
      lastUpdated: today,
      notes: 'Keep refrigerated at 2–8°C',
    },
    {
      id: 'inv-8',
      name: 'Amprolium 20% Soluble Powder',
      category: 'Medicine',
      subType: 'Treatment',
      runLocation: 'Vet Cabinet',
      quantity: 2,
      unit: '100g sachets',
      minThreshold: 3,
      lastUpdated: today,
      notes: 'Coccidiosis treatment stock running low',
    },
  ];
};

const createInitialRemovals = (): BatchRemovalEvent[] => {
  const today = getTodayIso();
  return [
    {
      id: 'rem-1',
      date: addDaysIso(today, -5),
      batchName: 'Batch #103 — Cobb 500 (Outbreak Recovery)',
      runName: 'Run B',
      birdsCount: 252,
      actionType: 'Harvest / Sale',
      completed: true,
      notes: 'Run B emptied; pipes flushed, drinkers and feed troughs sanitized.',
    },
    {
      id: 'rem-2',
      date: addDaysIso(today, 3),
      batchName: 'Batch #104 — Ross 308 Broilers',
      runName: 'Run A',
      birdsCount: 486,
      actionType: 'Harvest / Sale',
      completed: false,
      notes: 'Scheduled final harvest clearance; disconnect lights & clean feed troughs after removal.',
    },
    {
      id: 'rem-3',
      date: addDaysIso(today, 9),
      batchName: 'Batch #105 — Brooder Pullets',
      runName: 'Brooder Run 1',
      birdsCount: 300,
      actionType: 'Run Transfer',
      completed: false,
      notes: 'Move from Brooder Run 1 to Grower Run B; check drinker line pressure.',
    },
  ];
};

const PRESET_ITEMS: Array<{
  label: string;
  name: string;
  category: InventoryCategory;
  subType: string;
  unit: string;
  minThreshold: number;
  runLocation: string;
}> = [
  {
    label: '+ PVC Pipes',
    name: 'PVC Water Pipes (1-inch)',
    category: 'Equipment',
    subType: 'Pipes',
    unit: 'meters',
    minThreshold: 10,
    runLocation: 'Run A',
  },
  {
    label: '+ Drinkers',
    name: 'Poultry Bell / Nipple Drinkers',
    category: 'Equipment',
    subType: 'Drinkers',
    unit: 'pieces',
    minThreshold: 8,
    runLocation: 'Run A',
  },
  {
    label: '+ Feed Troughs',
    name: 'Hanging Feed Troughs',
    category: 'Equipment',
    subType: 'Feed Troughs',
    unit: 'pieces',
    minThreshold: 6,
    runLocation: 'Run B',
  },
  {
    label: '+ Run Lights',
    name: 'Brooder / Run LED Lights',
    category: 'Equipment',
    subType: 'Lights',
    unit: 'bulbs',
    minThreshold: 4,
    runLocation: 'Brooder Run 1',
  },
  {
    label: '+ Starter Feed',
    name: 'Broiler Starter Feed (50kg)',
    category: 'Feed',
    subType: 'Starter Feed',
    unit: '50kg bags',
    minThreshold: 6,
    runLocation: 'Main Feed Store',
  },
  {
    label: '+ Vaccine',
    name: 'Gumboro (IBD) Vaccine',
    category: 'Medicine',
    subType: 'Vaccine',
    unit: '1000-dose vials',
    minThreshold: 2,
    runLocation: 'Cold Fridge',
  },
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const InventoryView: React.FC<InventoryViewProps> = () => {
  const [items, setItems] = useState<InventoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(INVENTORY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as InventoryItem[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return createInitialInventory();
  });

  const [removals, setRemovals] = useState<BatchRemovalEvent[]>(() => {
    try {
      const saved = localStorage.getItem(REMOVALS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as BatchRemovalEvent[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return createInitialRemovals();
  });

  const knownBatchNames = useMemo(() => {
    const names = new Set<string>([
      'Batch #104 — Ross 308 Broilers',
      'Batch #103 — Cobb 500 (Outbreak Recovery)',
      'Batch #105 — Brooder Pullets',
    ]);
    try {
      const savedBatches = localStorage.getItem(BATCHES_STORAGE_KEY);
      if (savedBatches) {
        const parsed = JSON.parse(savedBatches) as PoultryBatch[];
        parsed.forEach((b) => {
          if (b.batchName) names.add(b.batchName);
        });
      }
    } catch {
      // ignore
    }
    removals.forEach((r) => {
      if (r.batchName) names.add(r.batchName);
    });
    return Array.from(names);
  }, [removals]);

  // Workspace view filter
  const [activeSection, setActiveSection] = useState<'all' | 'inventory' | 'calendar'>('all');

  // Inventory filter state
  const [categoryFilter, setCategoryFilter] = useState<'All' | InventoryCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyAlerts, setOnlyAlerts] = useState(false);

  // Add inventory form state
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<InventoryCategory>('Equipment');
  const [newSubType, setNewSubType] = useState('Pipes');
  const [newLocation, setNewLocation] = useState('Run A');
  const [newQuantity, setNewQuantity] = useState<number>(10);
  const [newUnit, setNewUnit] = useState('pieces');
  const [newMinThreshold, setNewMinThreshold] = useState<number>(5);
  const [newCondition, setNewCondition] = useState<EquipmentCondition>('Good');
  const [newNotes, setNewNotes] = useState('');

  // Calendar state
  const todayIso = getTodayIso();
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [calendarMonth, setCalendarMonth] = useState<{ year: number; month: number }>(() => {
    const [y, m] = todayIso.split('-').map(Number);
    return { year: y, month: m - 1 };
  });

  // Add removal event form state
  const [remBatchName, setRemBatchName] = useState('Batch #104 — Ross 308 Broilers');
  const [remRunName, setRemRunName] = useState('Run A');
  const [remBirdsCount, setRemBirdsCount] = useState<number>(450);
  const [remActionType, setRemActionType] = useState<RemovalActionType>('Harvest / Sale');
  const [remCompleted, setRemCompleted] = useState(false);
  const [remNotes, setRemNotes] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(REMOVALS_STORAGE_KEY, JSON.stringify(removals));
    } catch {
      // ignore
    }
  }, [removals]);

  const inventoryStats = useMemo(() => {
    const feedCount = items.filter((i) => i.category === 'Feed').length;
    const medicineCount = items.filter((i) => i.category === 'Medicine').length;
    const equipmentCount = items.filter((i) => i.category === 'Equipment').length;
    const attentionItems = items.filter(
      (i) =>
        i.quantity <= i.minThreshold ||
        (i.category === 'Equipment' && i.condition && i.condition !== 'Good')
    );
    return {
      total: items.length,
      feedCount,
      medicineCount,
      equipmentCount,
      attentionCount: attentionItems.length,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (onlyAlerts) {
        const needsAttention =
          item.quantity <= item.minThreshold ||
          (item.category === 'Equipment' && item.condition && item.condition !== 'Good');
        if (!needsAttention) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const haystack = `${item.name} ${item.subType} ${item.runLocation} ${item.notes || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [items, categoryFilter, onlyAlerts, searchQuery]);

  const handleApplyPreset = (preset: (typeof PRESET_ITEMS)[number]) => {
    setNewName(preset.name);
    setNewCategory(preset.category);
    setNewSubType(preset.subType);
    setNewUnit(preset.unit);
    setNewMinThreshold(preset.minThreshold);
    setNewLocation(preset.runLocation);
    if (preset.category === 'Equipment') {
      setNewCondition('Good');
    }
  };

  const handleAddInventoryItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created: InventoryItem = {
      id: `inv-${Date.now()}`,
      name: newName.trim(),
      category: newCategory,
      subType: newSubType.trim() || newCategory,
      runLocation: newLocation.trim() || 'Main Store',
      quantity: Math.max(0, Number(newQuantity) || 0),
      unit: newUnit.trim() || 'units',
      minThreshold: Math.max(0, Number(newMinThreshold) || 0),
      condition: newCategory === 'Equipment' ? newCondition : undefined,
      lastUpdated: getTodayIso(),
      notes: newNotes.trim() || undefined,
    };
    setItems((prev) => [created, ...prev]);
    setNewName('');
    setNewNotes('');
  };

  const handleAdjustQuantity = (id: string, delta: number) => {
    const today = getTodayIso();
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, quantity: Math.max(0, item.quantity + delta), lastUpdated: today }
          : item
      )
    );
  };

  const handleSetQuantity = (id: string, value: number) => {
    const today = getTodayIso();
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, quantity: Math.max(0, value), lastUpdated: today }
          : item
      )
    );
  };

  const handleConditionChange = (id: string, condition: EquipmentCondition) => {
    const today = getTodayIso();
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, condition, lastUpdated: today } : item
      )
    );
  };

  const handleDeleteInventoryItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleResetSampleInventory = () => {
    setItems(createInitialInventory());
    setRemovals(createInitialRemovals());
  };

  const handleExportInventoryCsv = () => {
    const rows: string[][] = [
      ['Sable Poultry — Farm Inventory Ledger'],
      ['Exported Date', getTodayIso()],
      [],
      ['Item Name', 'Category', 'Type', 'Run / Location', 'Quantity', 'Unit', 'Min Threshold', 'Condition', 'Last Updated', 'Notes'],
      ...items.map((i) => [
        i.name,
        i.category,
        i.subType,
        i.runLocation,
        String(i.quantity),
        i.unit,
        String(i.minThreshold),
        i.condition || 'N/A',
        i.lastUpdated,
        i.notes || '',
      ]),
      [],
      ['BATCH REMOVAL CALENDAR'],
      ['Removal Date', 'Batch Name', 'Run', 'Birds Removed', 'Action Type', 'Status', 'Notes'],
      ...removals.map((r) => [
        r.date,
        r.batchName,
        r.runName,
        String(r.birdsCount),
        r.actionType,
        r.completed ? 'Removed (Completed)' : 'Scheduled',
        r.notes || '',
      ]),
    ];

    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sable-poultry-inventory-${getTodayIso()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Calendar grid calculation
  const calendarDays = useMemo(() => {
    const { year, month } = calendarMonth;
    const firstDayWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ dateIso: string | null; dayNumber: number | null }> = [];
    for (let i = 0; i < firstDayWeekday; i++) {
      cells.push({ dateIso: null, dayNumber: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(month + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      cells.push({ dateIso: `${year}-${mStr}-${dStr}`, dayNumber: d });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ dateIso: null, dayNumber: null });
    }
    return cells;
  }, [calendarMonth]);

  const removalsByDate = useMemo(() => {
    const map: Record<string, BatchRemovalEvent[]> = {};
    for (const evt of removals) {
      if (!map[evt.date]) map[evt.date] = [];
      map[evt.date].push(evt);
    }
    return map;
  }, [removals]);

  const selectedDateRemovals = removalsByDate[selectedDate] || [];

  const sortedRemovals = useMemo(
    () => [...removals].sort((a, b) => a.date.localeCompare(b.date)),
    [removals]
  );

  const handlePrevMonth = () => {
    setCalendarMonth((prev) =>
      prev.month === 0 ? { year: prev.year - 1, month: 11 } : { year: prev.year, month: prev.month - 1 }
    );
  };

  const handleNextMonth = () => {
    setCalendarMonth((prev) =>
      prev.month === 11 ? { year: prev.year + 1, month: 0 } : { year: prev.year, month: prev.month + 1 }
    );
  };

  const handleJumpToday = () => {
    const today = getTodayIso();
    const [y, m] = today.split('-').map(Number);
    setCalendarMonth({ year: y, month: m - 1 });
    setSelectedDate(today);
  };

  const handleJumpToEventDate = (dateIso: string) => {
    const [y, m] = dateIso.split('-').map(Number);
    setCalendarMonth({ year: y, month: m - 1 });
    setSelectedDate(dateIso);
  };

  const handleAddRemovalEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remBatchName.trim() || !remRunName.trim()) return;
    const created: BatchRemovalEvent = {
      id: `rem-${Date.now()}`,
      date: selectedDate,
      batchName: remBatchName.trim(),
      runName: remRunName.trim(),
      birdsCount: Math.max(0, Number(remBirdsCount) || 0),
      actionType: remActionType,
      completed: remCompleted,
      notes: remNotes.trim() || undefined,
    };
    setRemovals((prev) => [...prev, created]);
    setRemNotes('');
    setRemCompleted(false);
  };

  const handleToggleRemovalCompleted = (id: string) => {
    setRemovals((prev) =>
      prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r))
    );
  };

  const handleDeleteRemoval = (id: string) => {
    setRemovals((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-4 bg-black/50 backdrop-blur-xl px-6 py-5 rounded-3xl border border-white/15 shadow-2xl text-white">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 mb-1">
            <span>Farm Stock & Poultry Run Assets</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{inventoryStats.total} items logged</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{removals.length} removal dates</span>
          </div>
          <h2 className="text-4xl font-black text-white tracking-tighter uppercase leading-none">
            Inventory
          </h2>
          <p className="text-slate-300 font-medium text-sm mt-2">
            Log feed, medicine, and poultry run equipment (pipes, drinkers, feed troughs, lights) and mark batch removal dates on the calendar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-white/10 border border-white/10 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveSection('all')}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeSection === 'all' ? 'bg-red-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              All View
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('inventory')}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeSection === 'inventory' ? 'bg-red-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              Stock & Equipment
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('calendar')}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeSection === 'calendar' ? 'bg-red-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              Removal Calendar
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetSampleInventory}
            className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-white hover:bg-white/20 font-semibold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            title="Restore sample inventory and calendar"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleExportInventoryCsv}
            className="px-4 py-2.5 rounded-xl bg-red-600 text-white hover:bg-red-500 border border-red-400/30 font-bold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Feed Items</p>
            <Wheat className="w-4 h-4 text-red-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 font-mono tabular-nums mt-1">
            {inventoryStats.feedCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">Starter, grower & finisher bags</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Medicine & Vaccines</p>
            <Syringe className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 font-mono tabular-nums mt-1">
            {inventoryStats.medicineCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">Vials, treatments & vitamins</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Run Equipment</p>
            <Wrench className="w-4 h-4 text-slate-700" />
          </div>
          <p className="text-2xl font-black text-slate-900 font-mono tabular-nums mt-1">
            {inventoryStats.equipmentCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">Pipes, drinkers, troughs & lights</p>
        </div>

        <div
          className={`rounded-2xl border p-5 ${
            inventoryStats.attentionCount > 0
              ? 'bg-amber-50 border-amber-200'
              : 'bg-emerald-50 border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-700">Stock & Gear Alerts</p>
            {inventoryStats.attentionCount > 0 ? (
              <AlertTriangle className="w-4 h-4 text-amber-700" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            )}
          </div>
          <p
            className={`text-2xl font-black font-mono tabular-nums mt-1 ${
              inventoryStats.attentionCount > 0 ? 'text-amber-900' : 'text-emerald-900'
            }`}
          >
            {inventoryStats.attentionCount}
          </p>
          <p className="text-xs text-slate-700 mt-1">
            {inventoryStats.attentionCount > 0
              ? 'Low stock or equipment needing repair'
              : 'All stock and run hardware healthy'}
          </p>
        </div>
      </div>

      {/* SECTION 1: INVENTORY LEDGER */}
      {activeSection !== 'calendar' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <Package className="w-5 h-5 text-red-600" />
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Feed, Medicine & Poultry Run Equipment Log
                </h3>
                <p className="text-xs text-slate-500">
                  Add stock quantities, assign items to a poultry run, and track equipment condition.
                </p>
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl self-start md:self-auto">
              {(['All', 'Feed', 'Medicine', 'Equipment'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Quick-Add Presets */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">Quick Fill:</span>
            {PRESET_ITEMS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Add Inventory Item Form */}
          <form
            onSubmit={handleAddInventoryItem}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end bg-slate-50 p-4 rounded-xl border border-slate-200"
          >
            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Item Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Nipple Drinkers, PVC Pipes, Starter Feed"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
              <select
                value={newCategory}
                onChange={(e) => {
                  const cat = e.target.value as InventoryCategory;
                  setNewCategory(cat);
                  if (cat === 'Feed') {
                    setNewSubType('Starter Feed');
                    setNewUnit('50kg bags');
                  } else if (cat === 'Medicine') {
                    setNewSubType('Vaccine');
                    setNewUnit('vials');
                  } else {
                    setNewSubType('Pipes');
                    setNewUnit('pieces');
                  }
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="Equipment">Equipment</option>
                <option value="Feed">Feed</option>
                <option value="Medicine">Medicine</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Type / Sub-category
              </label>
              <input
                type="text"
                value={newSubType}
                onChange={(e) => setNewSubType(e.target.value)}
                placeholder="Pipes, Drinkers, Troughs, Lights..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Poultry Run / Store
              </label>
              <input
                type="text"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                placeholder="Run A, Run B, Main Store"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="lg:col-span-1">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Qty</label>
              <input
                type="number"
                min={0}
                step="1"
                value={newQuantity}
                onChange={(e) => setNewQuantity(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Unit</label>
              <input
                type="text"
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                placeholder="pieces, meters, bags"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Min Alert Level
              </label>
              <input
                type="number"
                min={0}
                value={newMinThreshold}
                onChange={(e) => setNewMinThreshold(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            {newCategory === 'Equipment' && (
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Equipment Condition
                </label>
                <select
                  value={newCondition}
                  onChange={(e) => setNewCondition(e.target.value as EquipmentCondition)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <option value="Good">Good</option>
                  <option value="Needs Repair">Needs Repair</option>
                  <option value="Out of Service">Out of Service</option>
                </select>
              </div>
            )}

            <div className={newCategory === 'Equipment' ? 'lg:col-span-6' : 'lg:col-span-8'}>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Batch note, pipe size, bulb wattage, or expiry info"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="lg:col-span-2 flex justify-end">
              <button
                type="submit"
                className="w-full px-4 py-2.5 rounded-xl bg-red-600 text-white hover:bg-red-700 font-bold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Log Item</span>
              </button>
            </div>
          </form>

          {/* Search & Alert Filter Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pipes, drinkers, feed troughs, lights, feed, or run..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyAlerts((v) => !v)}
              className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
                onlyAlerts
                  ? 'bg-amber-100 border-amber-300 text-amber-900'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
              <span>{onlyAlerts ? 'Showing Low Stock / Repairs Only' : 'Filter Low Stock & Repairs'}</span>
            </button>
          </div>

          {/* Inventory Table */}
          {filteredItems.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl space-y-2">
              <p className="text-sm font-semibold text-slate-700">No matching inventory items found.</p>
              <p className="text-xs text-slate-500">
                Clear filters or use the form above to log feed, medicine, pipes, drinkers, feed troughs, or lights.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-3 pr-4">Item & Notes</th>
                    <th className="py-3 px-3">Category · Type</th>
                    <th className="py-3 px-3">Run / Location</th>
                    <th className="py-3 px-3 text-right">Quantity</th>
                    <th className="py-3 px-3">Condition / Status</th>
                    <th className="py-3 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredItems.map((item) => {
                    const isOut = item.quantity === 0;
                    const isLow = item.quantity > 0 && item.quantity <= item.minThreshold;
                    const hasRepairIssue =
                      item.category === 'Equipment' &&
                      item.condition &&
                      item.condition !== 'Good';

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 pr-4">
                          <p className="font-bold text-slate-900">{item.name}</p>
                          {item.notes && <p className="text-xs text-slate-500 mt-0.5">{item.notes}</p>}
                        </td>
                        <td className="py-3.5 px-3 text-xs text-slate-600">
                          <span className="font-bold text-slate-800">{item.category}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{item.subType}</span>
                        </td>
                        <td className="py-3.5 px-3 text-slate-700 font-medium">{item.runLocation}</td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleAdjustQuantity(item.id, -1)}
                              aria-label={`Decrease ${item.name} quantity`}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              aria-label={`Quantity for ${item.name}`}
                              value={item.quantity}
                              onChange={(e) => handleSetQuantity(item.id, Number(e.target.value))}
                              className="w-16 px-2 py-1 text-right rounded-lg border border-slate-200 font-mono tabular-nums text-sm font-bold"
                            />
                            <button
                              type="button"
                              onClick={() => handleAdjustQuantity(item.id, 1)}
                              aria-label={`Increase ${item.name} quantity`}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-xs text-slate-500 min-w-[64px]">{item.unit}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex flex-col gap-1">
                            {item.category === 'Equipment' && (
                              <select
                                aria-label={`Condition for ${item.name}`}
                                value={item.condition || 'Good'}
                                onChange={(e) =>
                                  handleConditionChange(item.id, e.target.value as EquipmentCondition)
                                }
                                className={`px-2 py-1 rounded-lg border text-xs font-semibold w-fit ${
                                  item.condition === 'Needs Repair'
                                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                                    : item.condition === 'Out of Service'
                                    ? 'bg-red-50 border-red-300 text-red-800'
                                    : 'bg-white border-slate-200 text-slate-700'
                                }`}
                              >
                                <option value="Good">Condition: Good</option>
                                <option value="Needs Repair">Condition: Needs Repair</option>
                                <option value="Out of Service">Condition: Out of Service</option>
                              </select>
                            )}
                            <span
                              className={`text-xs font-semibold flex items-center gap-1 ${
                                isOut
                                  ? 'text-red-700'
                                  : isLow || hasRepairIssue
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                              }`}
                            >
                              {isOut || isLow || hasRepairIssue ? (
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>
                                {isOut
                                  ? 'Out of Stock'
                                  : isLow
                                  ? `Low Stock (Min ${item.minThreshold})`
                                  : hasRepairIssue
                                  ? 'Maintenance Required'
                                  : 'Stock Healthy'}
                              </span>
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteInventoryItem(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: BATCH REMOVAL CALENDAR */}
      {activeSection !== 'inventory' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <CalendarIcon className="w-5 h-5 text-red-600" />
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Batch Removal Calendar (Run Clearance Schedule)
                </h3>
                <p className="text-xs text-slate-500">
                  Select a calendar date to mark when and from which poultry run each chicken batch is removed.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 py-1.5 text-sm font-bold text-slate-900 min-w-[150px] text-center">
                {MONTH_NAMES[calendarMonth.month]} {calendarMonth.year}
              </span>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleJumpToday}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Today
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Monthly Calendar Grid */}
            <div className="lg:col-span-8">
              <div className="grid grid-cols-7 gap-1 mb-1">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="py-2 text-center text-xs font-bold text-slate-500"
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {calendarDays.map((cell, idx) => {
                  if (!cell.dateIso || cell.dayNumber === null) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="min-h-[92px] rounded-xl bg-slate-50/50 border border-slate-100"
                      />
                    );
                  }

                  const dayEvents = removalsByDate[cell.dateIso] || [];
                  const isSelected = cell.dateIso === selectedDate;
                  const isToday = cell.dateIso === todayIso;

                  return (
                    <button
                      key={cell.dateIso}
                      type="button"
                      onClick={() => setSelectedDate(cell.dateIso!)}
                      className={`min-h-[92px] p-2 rounded-xl border text-left flex flex-col justify-between transition-colors ${
                        isSelected
                          ? 'border-red-600 bg-red-50/80 ring-1 ring-red-600'
                          : isToday
                          ? 'border-red-400 bg-white hover:bg-slate-50'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`text-xs font-mono tabular-nums font-bold ${
                            isSelected
                              ? 'text-red-700'
                              : isToday
                              ? 'text-red-600'
                              : 'text-slate-700'
                          }`}
                        >
                          {cell.dayNumber}
                        </span>
                        {isToday && (
                          <span className="text-[10px] font-bold text-red-600">Today</span>
                        )}
                      </div>

                      <div className="space-y-1 w-full mt-1">
                        {dayEvents.slice(0, 2).map((evt) => (
                          <div
                            key={evt.id}
                            className={`px-1.5 py-1 rounded text-[10px] font-semibold truncate border ${
                              evt.completed
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                : 'bg-amber-50 border-amber-200 text-amber-950'
                            }`}
                            title={`${evt.batchName} — Removed from ${evt.runName}`}
                          >
                            {evt.completed ? '✓ ' : '• '}
                            {evt.runName}: {evt.batchName}
                          </div>
                        ))}
                        {dayEvents.length > 2 && (
                          <p className="text-[10px] font-semibold text-slate-500 px-1">
                            +{dayEvents.length - 2} more
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Date Removal Form & Day Details */}
            <div className="lg:col-span-4 space-y-5">
              <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Selected Date</p>
                  <p className="text-lg font-black text-slate-900 font-mono tabular-nums">
                    {selectedDate}
                  </p>
                </div>

                {/* Events already on selectedDate */}
                {selectedDateRemovals.length > 0 && (
                  <div className="space-y-2.5 pt-2 border-t border-slate-200">
                    <p className="text-xs font-bold text-slate-700">
                      Batch Removals on {selectedDate}
                    </p>
                    {selectedDateRemovals.map((evt) => (
                      <div
                        key={evt.id}
                        className="bg-white rounded-xl border border-slate-200 p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900">{evt.batchName}</p>
                            <p className="text-xs text-slate-600">
                              Run: <strong>{evt.runName}</strong> · {evt.birdsCount} birds ·{' '}
                              {evt.actionType}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteRemoval(evt.id)}
                            aria-label={`Delete removal for ${evt.batchName}`}
                            className="p-1 text-slate-400 hover:text-red-600 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {evt.notes && <p className="text-xs text-slate-500">{evt.notes}</p>}
                        <button
                          type="button"
                          onClick={() => handleToggleRemovalCompleted(evt.id)}
                          className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                            evt.completed
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                          }`}
                        >
                          {evt.completed ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Removed from Run (Completed)</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5" />
                              <span>Scheduled — Mark as Removed</span>
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Form to indicate a batch removal on selectedDate */}
                <form
                  onSubmit={handleAddRemovalEvent}
                  className="space-y-3 pt-3 border-t border-slate-200"
                >
                  <p className="text-xs font-bold text-slate-900">
                    Indicate Batch Removal for {selectedDate}
                  </p>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Batch Name
                    </label>
                    <input
                      type="text"
                      required
                      list="known-poultry-batches"
                      value={remBatchName}
                      onChange={(e) => setRemBatchName(e.target.value)}
                      placeholder="e.g. Batch #104 — Ross 308 Broilers"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                    <datalist id="known-poultry-batches">
                      {knownBatchNames.map((name) => (
                        <option key={name} value={name} />
                      ))}
                    </datalist>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Poultry Run
                      </label>
                      <input
                        type="text"
                        required
                        value={remRunName}
                        onChange={(e) => setRemRunName(e.target.value)}
                        placeholder="Run A, Run B..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Birds Count
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={remBirdsCount}
                        onChange={(e) => setRemBirdsCount(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Removal Type
                    </label>
                    <select
                      value={remActionType}
                      onChange={(e) => setRemActionType(e.target.value as RemovalActionType)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="Harvest / Sale">Harvest / Sale</option>
                      <option value="Run Transfer">Run Transfer</option>
                      <option value="Cleanout & Rest">Cleanout & Rest</option>
                      <option value="Quarantine">Quarantine</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Run / Equipment Note
                    </label>
                    <input
                      type="text"
                      value={remNotes}
                      onChange={(e) => setRemNotes(e.target.value)}
                      placeholder="e.g. Sanitize drinkers, troughs, flush pipes"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={remCompleted}
                      onChange={(e) => setRemCompleted(e.target.checked)}
                      className="rounded border-slate-300 text-black focus:ring-red-500"
                    />
                    <span>Batch already removed from run</span>
                  </label>

                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-xl bg-red-600 text-white hover:bg-red-700 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Save Removal Date</span>
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Chronological Removal Schedule Table */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h4 className="text-sm font-bold text-slate-900">
              All Scheduled & Completed Batch Removals
            </h4>
            {sortedRemovals.length === 0 ? (
              <p className="text-xs text-slate-500">
                No batch removal dates recorded yet. Click any day on the calendar to add one.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-4">Removal Date</th>
                      <th className="py-2.5 px-3">Batch Name</th>
                      <th className="py-2.5 px-3">Removed From</th>
                      <th className="py-2.5 px-3 text-right">Birds</th>
                      <th className="py-2.5 px-3">Reason</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 pl-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {sortedRemovals.map((evt) => (
                      <tr key={evt.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 pr-4">
                          <button
                            type="button"
                            onClick={() => handleJumpToEventDate(evt.date)}
                            className="font-mono tabular-nums font-bold text-slate-900 hover:underline"
                          >
                            {evt.date}
                          </button>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-slate-900">{evt.batchName}</p>
                          {evt.notes && <p className="text-xs text-slate-500">{evt.notes}</p>}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-700">{evt.runName}</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800">
                          {evt.birdsCount}
                        </td>
                        <td className="py-3 px-3 text-slate-600">{evt.actionType}</td>
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() => handleToggleRemovalCompleted(evt.id)}
                            className={`text-xs font-semibold flex items-center gap-1 ${
                              evt.completed ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {evt.completed ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Removed</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3.5 h-3.5" />
                                <span>Scheduled</span>
                              </>
                            )}
                          </button>
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteRemoval(evt.id)}
                            aria-label={`Delete removal event ${evt.batchName}`}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryView;
