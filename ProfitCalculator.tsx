import React, { useState, useEffect, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import {
  Calculator,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Wheat,
  Syringe,
  DollarSign,
  Download,
  RotateCcw,
  Scale,
} from 'lucide-react';
import {
  CurrencyCode,
  FeedEntry,
  Language,
  MedicineEntry,
  PoultryBatch,
} from '../types';

interface ProfitCalculatorProps {
  language?: Language;
  onBatchProfitStatus?: (summary: {
    batchName: string;
    netProfit: number;
    currency: CurrencyCode;
    isLoss: boolean;
  }) => void;
}

const STORAGE_KEY = 'surrey_poultry_batches_v1';

const CURRENCY_CONFIG: Record<CurrencyCode, { symbol: string; label: string }> = {
  USD: { symbol: '$', label: 'USD ($)' },
  GBP: { symbol: '£', label: 'GBP (£)' },
  KES: { symbol: 'KSh ', label: 'KES (KSh)' },
  EUR: { symbol: '€', label: 'EUR (€)' },
};

const createInitialBatches = (): PoultryBatch[] => [
  {
    id: 'batch-104',
    batchName: 'Batch #104 — Ross 308 Broilers',
    breed: 'Ross 308',
    startDate: '2026-11-01',
    currency: 'USD',
    initialChicks: 500,
    chickCostPerBird: 0.95,
    mortalityCount: 14,
    pricingMode: 'per_bird',
    sellingPricePerBird: 7.25,
    avgWeightKg: 2.2,
    sellingPricePerKg: 3.4,
    otherOverheadCost: 185,
    otherIncome: 45,
    feedEntries: [
      {
        id: 'f-1',
        name: 'Broiler Starter Crumbs',
        stage: 'Starter',
        quantity: 10,
        unit: '50kg bag',
        unitCost: 34.0,
        dateAdded: '2026-11-01',
      },
      {
        id: 'f-2',
        name: 'Broiler Grower Pellets',
        stage: 'Grower',
        quantity: 22,
        unit: '50kg bag',
        unitCost: 31.5,
        dateAdded: '2026-11-15',
      },
      {
        id: 'f-3',
        name: 'Broiler Finisher Pellets',
        stage: 'Finisher',
        quantity: 24,
        unit: '50kg bag',
        unitCost: 30.0,
        dateAdded: '2026-11-28',
      },
    ],
    medicineEntries: [
      {
        id: 'm-1',
        name: 'Newcastle (Lasota) Eye Drop',
        category: 'Vaccination',
        dayOfBatch: 7,
        quantity: 1,
        unit: '1000-dose vial',
        unitCost: 14.0,
        notes: 'Routine Day 7 immunization',
      },
      {
        id: 'm-2',
        name: 'Gumboro (IBD) Oral Vaccine',
        category: 'Vaccination',
        dayOfBatch: 14,
        quantity: 1,
        unit: '1000-dose vial',
        unitCost: 16.5,
        notes: 'Administered via drinking water',
      },
      {
        id: 'm-3',
        name: 'Amprolium 20% (Coccidiosis)',
        category: 'Treatment',
        dayOfBatch: 19,
        quantity: 2,
        unit: '100g sachet',
        unitCost: 12.0,
        notes: 'Preventive/early litter wet-spot treatment',
      },
      {
        id: 'm-4',
        name: 'Electrolyte & Multivitamin Stress Pack',
        category: 'Supplement',
        dayOfBatch: 3,
        quantity: 3,
        unit: '100g pack',
        unitCost: 6.5,
        notes: 'Brooding arrival & post-vaccine support',
      },
    ],
  },
  {
    id: 'batch-103',
    batchName: 'Batch #103 — Cobb 500 (Outbreak Recovery)',
    breed: 'Cobb 500',
    startDate: '2026-09-18',
    currency: 'USD',
    initialChicks: 300,
    chickCostPerBird: 1.0,
    mortalityCount: 48,
    pricingMode: 'per_bird',
    sellingPricePerBird: 5.8,
    avgWeightKg: 1.85,
    sellingPricePerKg: 3.1,
    otherOverheadCost: 190,
    otherIncome: 20,
    feedEntries: [
      {
        id: 'f-103-1',
        name: 'Broiler Starter Crumbs',
        stage: 'Starter',
        quantity: 8,
        unit: '50kg bag',
        unitCost: 35.0,
        dateAdded: '2026-09-18',
      },
      {
        id: 'f-103-2',
        name: 'Broiler Grower & Finisher',
        stage: 'Finisher',
        quantity: 28,
        unit: '50kg bag',
        unitCost: 32.0,
        dateAdded: '2026-10-03',
      },
    ],
    medicineEntries: [
      {
        id: 'm-103-1',
        name: 'Newcastle + IB Combined Vaccine',
        category: 'Vaccination',
        dayOfBatch: 7,
        quantity: 1,
        unit: '500-dose vial',
        unitCost: 18.0,
        notes: 'Primary vaccination',
      },
      {
        id: 'm-103-2',
        name: 'Enrofloxacin 10% Oral Solution',
        category: 'Treatment',
        dayOfBatch: 21,
        quantity: 3,
        unit: '500ml bottle',
        unitCost: 26.0,
        notes: 'Respiratory infection course (5 days)',
      },
      {
        id: 'm-103-3',
        name: 'Toltrazuril Coccidiosis Treatment',
        category: 'Treatment',
        dayOfBatch: 25,
        quantity: 2,
        unit: '250ml bottle',
        unitCost: 34.0,
        notes: 'Acute bloody droppings intervention',
      },
    ],
  },
];

const formatMoney = (amount: number, currency: CurrencyCode): string => {
  const { symbol } = CURRENCY_CONFIG[currency];
  const absFormatted = Math.abs(amount).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-${symbol}${absFormatted}` : `${symbol}${absFormatted}`;
};

const getFeedWeightKg = (entry: FeedEntry): number => {
  if (entry.unit === '50kg bag') return entry.quantity * 50;
  if (entry.unit === '25kg bag') return entry.quantity * 25;
  return entry.quantity;
};

const computeBatchMetrics = (batch: PoultryBatch) => {
  const survivingBirds = Math.max(0, batch.initialChicks - batch.mortalityCount);
  const mortalityRate =
    batch.initialChicks > 0 ? (batch.mortalityCount / batch.initialChicks) * 100 : 0;

  const chickCost = Math.max(0, batch.initialChicks) * Math.max(0, batch.chickCostPerBird);

  const feedCost = batch.feedEntries.reduce(
    (sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.unitCost),
    0
  );
  const totalFeedKg = batch.feedEntries.reduce((sum, item) => sum + getFeedWeightKg(item), 0);

  const vaccinationCost = batch.medicineEntries
    .filter((m) => m.category === 'Vaccination')
    .reduce((sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.unitCost), 0);

  const treatmentCost = batch.medicineEntries
    .filter((m) => m.category === 'Treatment')
    .reduce((sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.unitCost), 0);

  const supplementCost = batch.medicineEntries
    .filter((m) => m.category === 'Supplement')
    .reduce((sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.unitCost), 0);

  const totalMedicineCost = vaccinationCost + treatmentCost + supplementCost;
  const overheadCost = Math.max(0, batch.otherOverheadCost);
  const totalExpenses = chickCost + feedCost + totalMedicineCost + overheadCost;

  const birdSalesRevenue =
    batch.pricingMode === 'per_bird'
      ? survivingBirds * Math.max(0, batch.sellingPricePerBird)
      : survivingBirds * Math.max(0, batch.avgWeightKg) * Math.max(0, batch.sellingPricePerKg);

  const totalRevenue = birdSalesRevenue + Math.max(0, batch.otherIncome);
  const netProfit = totalRevenue - totalExpenses;
  const profitMarginPct = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : netProfit < 0 ? -100 : 0;
  const roiPct = totalExpenses > 0 ? (netProfit / totalExpenses) * 100 : 0;
  const costPerSurvivingBird = survivingBirds > 0 ? totalExpenses / survivingBirds : 0;
  const profitPerBird = survivingBirds > 0 ? netProfit / survivingBirds : 0;

  const netCostToCoverByBirds = Math.max(0, totalExpenses - Math.max(0, batch.otherIncome));
  const breakEvenPricePerBird =
    survivingBirds > 0 ? netCostToCoverByBirds / survivingBirds : 0;
  const totalWeightKg = survivingBirds * Math.max(0, batch.avgWeightKg);
  const breakEvenPricePerKg =
    totalWeightKg > 0 ? netCostToCoverByBirds / totalWeightKg : 0;

  const costBreakdown = [
    { name: 'Feed', value: feedCost, share: totalExpenses > 0 ? (feedCost / totalExpenses) * 100 : 0, color: '#DC2626' },
    { name: 'Chicks', value: chickCost, share: totalExpenses > 0 ? (chickCost / totalExpenses) * 100 : 0, color: '#991B1B' },
    { name: 'Medicine & Vaccines', value: totalMedicineCost, share: totalExpenses > 0 ? (totalMedicineCost / totalExpenses) * 100 : 0, color: '#2563EB' },
    { name: 'Other Overhead', value: overheadCost, share: totalExpenses > 0 ? (overheadCost / totalExpenses) * 100 : 0, color: '#64748B' },
  ];

  const topCostDriver = [...costBreakdown].sort((a, b) => b.value - a.value)[0];

  return {
    survivingBirds,
    mortalityRate,
    chickCost,
    feedCost,
    totalFeedKg,
    vaccinationCost,
    treatmentCost,
    supplementCost,
    totalMedicineCost,
    overheadCost,
    totalExpenses,
    birdSalesRevenue,
    totalRevenue,
    netProfit,
    profitMarginPct,
    roiPct,
    costPerSurvivingBird,
    profitPerBird,
    breakEvenPricePerBird,
    breakEvenPricePerKg,
    totalWeightKg,
    costBreakdown,
    topCostDriver,
  };
};

const ProfitCalculator: React.FC<ProfitCalculatorProps> = ({ onBatchProfitStatus }) => {
  const [batches, setBatches] = useState<PoultryBatch[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as PoultryBatch[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback to sample batches
    }
    return createInitialBatches();
  });

  const [selectedBatchId, setSelectedBatchId] = useState<string>(() => batches[0]?.id || '');

  // New batch creation state
  const [isCreatingBatch, setIsCreatingBatch] = useState(false);
  const [newBatchName, setNewBatchName] = useState('');
  const [newBatchBreed, setNewBatchBreed] = useState('Ross 308');
  const [newBatchChicks, setNewBatchChicks] = useState(250);
  const [newBatchChickCost, setNewBatchChickCost] = useState(0.95);
  const [newBatchCurrency, setNewBatchCurrency] = useState<CurrencyCode>('USD');

  // New feed entry form state
  const [feedName, setFeedName] = useState('');
  const [feedStage, setFeedStage] = useState<FeedEntry['stage']>('Starter');
  const [feedQty, setFeedQty] = useState<number>(5);
  const [feedUnit, setFeedUnit] = useState<FeedEntry['unit']>('50kg bag');
  const [feedUnitCost, setFeedUnitCost] = useState<number>(32);

  // New medicine / vaccine entry form state
  const [medName, setMedName] = useState('');
  const [medCategory, setMedCategory] = useState<MedicineEntry['category']>('Vaccination');
  const [medDay, setMedDay] = useState<number>(7);
  const [medQty, setMedQty] = useState<number>(1);
  const [medUnit, setMedUnit] = useState('1000-dose vial');
  const [medUnitCost, setMedUnitCost] = useState<number>(15);
  const [medNotes, setMedNotes] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(batches));
    } catch {
      // ignore storage quota failures
    }
  }, [batches]);

  const activeBatch = useMemo(
    () => batches.find((b) => b.id === selectedBatchId) || batches[0] || null,
    [batches, selectedBatchId]
  );

  const metrics = useMemo(
    () => (activeBatch ? computeBatchMetrics(activeBatch) : null),
    [activeBatch]
  );

  useEffect(() => {
    if (activeBatch && metrics && onBatchProfitStatus) {
      onBatchProfitStatus({
        batchName: activeBatch.batchName,
        netProfit: metrics.netProfit,
        currency: activeBatch.currency,
        isLoss: metrics.netProfit < 0,
      });
    }
  }, [activeBatch, metrics, onBatchProfitStatus]);

  const updateActiveBatch = (updater: (batch: PoultryBatch) => PoultryBatch) => {
    if (!activeBatch) return;
    setBatches((prev) =>
      prev.map((b) => (b.id === activeBatch.id ? updater(b) : b))
    );
  };

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newBatchName.trim() || `Batch #${105 + batches.length}`;
    const created: PoultryBatch = {
      id: `batch-${Date.now()}`,
      batchName: trimmed,
      breed: newBatchBreed.trim() || 'Broiler',
      startDate: new Date().toISOString().split('T')[0],
      currency: newBatchCurrency,
      initialChicks: Math.max(1, Number(newBatchChicks) || 100),
      chickCostPerBird: Math.max(0, Number(newBatchChickCost) || 0),
      mortalityCount: 0,
      pricingMode: 'per_bird',
      sellingPricePerBird: 7.0,
      avgWeightKg: 2.1,
      sellingPricePerKg: 3.4,
      otherOverheadCost: 0,
      otherIncome: 0,
      feedEntries: [],
      medicineEntries: [],
    };
    setBatches((prev) => [created, ...prev]);
    setSelectedBatchId(created.id);
    setNewBatchName('');
    setIsCreatingBatch(false);
  };

  const handleDeleteBatch = (id: string) => {
    const remaining = batches.filter((b) => b.id !== id);
    setBatches(remaining);
    if (selectedBatchId === id) {
      setSelectedBatchId(remaining[0]?.id || '');
    }
  };

  const handleResetSamples = () => {
    const fresh = createInitialBatches();
    setBatches(fresh);
    setSelectedBatchId(fresh[0].id);
  };

  const handleAddFeed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBatch || !feedName.trim()) return;
    const entry: FeedEntry = {
      id: `feed-${Date.now()}`,
      name: feedName.trim(),
      stage: feedStage,
      quantity: Math.max(0, Number(feedQty) || 0),
      unit: feedUnit,
      unitCost: Math.max(0, Number(feedUnitCost) || 0),
      dateAdded: new Date().toISOString().split('T')[0],
    };
    updateActiveBatch((batch) => ({
      ...batch,
      feedEntries: [...batch.feedEntries, entry],
    }));
    setFeedName('');
  };

  const handleDeleteFeed = (feedId: string) => {
    updateActiveBatch((batch) => ({
      ...batch,
      feedEntries: batch.feedEntries.filter((f) => f.id !== feedId),
    }));
  };

  const handleUpdateFeedField = (
    feedId: string,
    field: 'quantity' | 'unitCost',
    value: number
  ) => {
    updateActiveBatch((batch) => ({
      ...batch,
      feedEntries: batch.feedEntries.map((f) =>
        f.id === feedId ? { ...f, [field]: Math.max(0, value) } : f
      ),
    }));
  };

  const handleAddMedicine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBatch || !medName.trim()) return;
    const entry: MedicineEntry = {
      id: `med-${Date.now()}`,
      name: medName.trim(),
      category: medCategory,
      dayOfBatch: Math.max(1, Number(medDay) || 1),
      quantity: Math.max(0, Number(medQty) || 0),
      unit: medUnit.trim() || 'unit',
      unitCost: Math.max(0, Number(medUnitCost) || 0),
      notes: medNotes.trim() || undefined,
    };
    updateActiveBatch((batch) => ({
      ...batch,
      medicineEntries: [...batch.medicineEntries, entry],
    }));
    setMedName('');
    setMedNotes('');
  };

  const handleDeleteMedicine = (medId: string) => {
    updateActiveBatch((batch) => ({
      ...batch,
      medicineEntries: batch.medicineEntries.filter((m) => m.id !== medId),
    }));
  };

  const handleUpdateMedicineField = (
    medId: string,
    field: 'quantity' | 'unitCost',
    value: number
  ) => {
    updateActiveBatch((batch) => ({
      ...batch,
      medicineEntries: batch.medicineEntries.map((m) =>
        m.id === medId ? { ...m, [field]: Math.max(0, value) } : m
      ),
    }));
  };

  const handleApplyQuickPresetMed = (preset: {
    name: string;
    category: MedicineEntry['category'];
    day: number;
    unit: string;
    cost: number;
  }) => {
    setMedName(preset.name);
    setMedCategory(preset.category);
    setMedDay(preset.day);
    setMedUnit(preset.unit);
    setMedUnitCost(preset.cost);
  };

  const handleExportCsv = () => {
    if (!activeBatch || !metrics) return;
    const rows: string[][] = [
      ['Sable Poultry Management System — Batch Financial Ledger'],
      ['Batch Name', activeBatch.batchName],
      ['Breed', activeBatch.breed],
      ['Start Date', activeBatch.startDate],
      ['Currency', activeBatch.currency],
      ['Initial Chicks', String(activeBatch.initialChicks)],
      ['Mortality', String(activeBatch.mortalityCount)],
      ['Surviving Birds', String(metrics.survivingBirds)],
      [],
      ['SUMMARY'],
      ['Chick Purchase Cost', metrics.chickCost.toFixed(2)],
      ['Total Feed Cost', metrics.feedCost.toFixed(2)],
      ['Vaccination Cost', metrics.vaccinationCost.toFixed(2)],
      ['Treatment Cost', metrics.treatmentCost.toFixed(2)],
      ['Supplements Cost', metrics.supplementCost.toFixed(2)],
      ['Other Overhead Cost', metrics.overheadCost.toFixed(2)],
      ['Total Expenses', metrics.totalExpenses.toFixed(2)],
      ['Bird Sales Revenue', metrics.birdSalesRevenue.toFixed(2)],
      ['Other Income', activeBatch.otherIncome.toFixed(2)],
      ['Total Revenue', metrics.totalRevenue.toFixed(2)],
      ['Net Profit / Loss', metrics.netProfit.toFixed(2)],
      ['Status', metrics.netProfit > 0 ? 'PROFIT' : metrics.netProfit < 0 ? 'LOSS' : 'BREAK-EVEN'],
      [],
      ['FEED LOG', 'Stage', 'Quantity', 'Unit', 'Unit Cost', 'Total Cost'],
      ...activeBatch.feedEntries.map((f) => [
        f.name,
        f.stage,
        String(f.quantity),
        f.unit,
        f.unitCost.toFixed(2),
        (f.quantity * f.unitCost).toFixed(2),
      ]),
      [],
      ['MEDICINE & VACCINATION LOG', 'Category', 'Day', 'Quantity', 'Unit', 'Unit Cost', 'Total Cost'],
      ...activeBatch.medicineEntries.map((m) => [
        m.name,
        m.category,
        String(m.dayOfBatch),
        String(m.quantity),
        m.unit,
        m.unitCost.toFixed(2),
        (m.quantity * m.unitCost).toFixed(2),
      ]),
    ];

    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sable-${activeBatch.batchName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-profit-ledger.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!activeBatch || !metrics) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto pb-12">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div>
            <h2 className="text-4xl font-black text-black tracking-tighter uppercase leading-none">
              Profit Calculator
            </h2>
            <p className="text-slate-500 font-medium text-sm mt-2">
              Track feed costs, vaccinations, treatments, and batch profitability per flock cycle.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleResetSamples}
              className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 font-bold text-sm hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Load Sample Batches</span>
            </button>
            <button
              onClick={() => setIsCreatingBatch(true)}
              className="px-5 py-2.5 rounded-xl bg-red-600 text-white font-bold text-sm hover:bg-red-700 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Batch</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
            <Calculator className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">No Chicken Batches Tracked Yet</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Start a new batch to log chick placement, feed bags, vaccinations, and treatment expenses with automatic profit and loss alerts.
          </p>
        </div>
      </div>
    );
  }

  const isLoss = metrics.netProfit < -0.005;
  const isProfit = metrics.netProfit > 0.005;

  const chartData = [
    { name: 'Revenue', amount: Number(metrics.totalRevenue.toFixed(2)), fill: '#16A34A' },
    { name: 'Total Cost', amount: Number(metrics.totalExpenses.toFixed(2)), fill: '#991B1B' },
    { name: 'Feed', amount: Number(metrics.feedCost.toFixed(2)), fill: '#DC2626' },
    { name: 'Med & Vax', amount: Number(metrics.totalMedicineCost.toFixed(2)), fill: '#2563EB' },
    { name: 'Chicks', amount: Number(metrics.chickCost.toFixed(2)), fill: '#64748B' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-4 bg-black/50 backdrop-blur-xl px-6 py-5 rounded-3xl border border-white/15 shadow-2xl text-white">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 mb-1">
            <span>Batch Financial Ledger</span>
            <span aria-hidden="true">·</span>
            <span>{activeBatch.breed}</span>
            <span aria-hidden="true">·</span>
            <span>Started {activeBatch.startDate}</span>
          </div>
          <h2 className="text-4xl font-black text-white tracking-tighter uppercase leading-none">
            Profit Calculator
          </h2>
          <p className="text-slate-300 font-medium text-sm mt-2">
            Track feed, vaccinations, and treatment costs per chicken batch with live profit and loss alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select currency"
            value={activeBatch.currency}
            onChange={(e) =>
              updateActiveBatch((b) => ({ ...b, currency: e.target.value as CurrencyCode }))
            }
            className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-red-500 [&>option]:text-slate-900"
          >
            {Object.entries(CURRENCY_CONFIG).map(([code, cfg]) => (
              <option key={code} value={code}>
                {cfg.label}
              </option>
            ))}
          </select>

          <button
            onClick={handleExportCsv}
            className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-white hover:bg-white/20 font-semibold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setIsCreatingBatch((v) => !v)}
            className="px-5 py-2.5 rounded-xl bg-red-600 text-white hover:bg-red-500 border border-red-400/30 font-bold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Batch</span>
          </button>
        </div>
      </div>

      {/* Batch Selector Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {batches.map((b) => {
            const bMetrics = computeBatchMetrics(b);
            const selected = b.id === activeBatch.id;
            const bIsLoss = bMetrics.netProfit < -0.005;
            return (
              <button
                key={b.id}
                onClick={() => setSelectedBatchId(b.id)}
                className={`px-4 py-2.5 rounded-xl text-left border transition-colors flex items-center gap-3 whitespace-nowrap shrink-0 ${
                  selected
                    ? 'bg-red-600 text-white border-red-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-red-50'
                }`}
              >
                <span className="text-sm font-bold">{b.batchName}</span>
                <span
                  className={`text-xs font-mono tabular-nums font-semibold ${
                    bIsLoss
                      ? selected
                        ? 'text-red-100'
                        : 'text-red-600'
                      : selected
                      ? 'text-emerald-100'
                      : 'text-emerald-700'
                  }`}
                >
                  {bIsLoss ? 'Loss' : 'Profit'} · {formatMoney(bMetrics.netProfit, b.currency)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleResetSamples}
            className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            title="Restore sample batches"
          >
            Reset Samples
          </button>
          {batches.length > 1 && (
            <button
              onClick={() => handleDeleteBatch(activeBatch.id)}
              className="px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Batch</span>
            </button>
          )}
        </div>
      </div>

      {/* Create New Batch Form */}
      {isCreatingBatch && (
        <form
          onSubmit={handleCreateBatch}
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Start New Chicken Batch</h3>
            <button
              type="button"
              onClick={() => setIsCreatingBatch(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Batch Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Batch #105 — Broiler House B"
                value={newBatchName}
                onChange={(e) => setNewBatchName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Breed / Type</label>
              <input
                type="text"
                value={newBatchBreed}
                onChange={(e) => setNewBatchBreed(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Initial Chicks</label>
              <input
                type="number"
                min={1}
                value={newBatchChicks}
                onChange={(e) => setNewBatchChicks(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Cost / Chick ({CURRENCY_CONFIG[newBatchCurrency].symbol.trim()})
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={newBatchChickCost}
                  onChange={(e) => setNewBatchChickCost(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
                />
                <select
                  value={newBatchCurrency}
                  onChange={(e) => setNewBatchCurrency(e.target.value as CurrencyCode)}
                  className="px-2.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
                >
                  {Object.keys(CURRENCY_CONFIG).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm transition-colors whitespace-nowrap shrink-0"
            >
              Create Batch
            </button>
          </div>
        </form>
      )}

      {/* Profit / Loss Alert Banner */}
      <div
        role="status"
        aria-live="polite"
        className={`rounded-2xl border p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
          isLoss
            ? 'bg-red-50 border-red-200 text-red-950'
            : isProfit
            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
            : 'bg-amber-50 border-amber-200 text-amber-950'
        }`}
      >
        <div className="flex items-start gap-4">
          <div
            className={`p-3 rounded-xl shrink-0 ${
              isLoss
                ? 'bg-red-100 text-red-700'
                : isProfit
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-amber-100 text-amber-700'
            }`}
          >
            {isLoss ? (
              <AlertTriangle className="w-6 h-6" />
            ) : isProfit ? (
              <CheckCircle2 className="w-6 h-6" />
            ) : (
              <Scale className="w-6 h-6" />
            )}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base font-black tracking-tight uppercase">
                {isLoss
                  ? 'Loss Alert — Action Required'
                  : isProfit
                  ? 'Profitable Batch — Positive Margin'
                  : 'Break-Even Alert'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-sm font-semibold">
                {activeBatch.batchName}
              </span>
            </div>
            <p className="text-sm leading-relaxed">
              {isLoss ? (
                <>
                  This batch is currently making a net loss of{' '}
                  <strong className="font-mono tabular-nums">
                    {formatMoney(Math.abs(metrics.netProfit), activeBatch.currency)}
                  </strong>{' '}
                  ({formatMoney(Math.abs(metrics.profitPerBird), activeBatch.currency)} per surviving bird).
                  {metrics.survivingBirds > 0 && (
                    <>
                      {' '}
                      To break even, raise selling price to at least{' '}
                      <strong className="font-mono tabular-nums">
                        {formatMoney(metrics.breakEvenPricePerBird, activeBatch.currency)}
                      </strong>{' '}
                      per bird
                      {activeBatch.pricingMode === 'per_kg' && metrics.breakEvenPricePerKg > 0
                        ? ` (${formatMoney(metrics.breakEvenPricePerKg, activeBatch.currency)}/kg)`
                        : ''}
                      , or reduce{' '}
                      <strong>{metrics.topCostDriver.name.toLowerCase()}</strong> costs ({metrics.topCostDriver.share.toFixed(0)}% of expenses).
                    </>
                  )}
                </>
              ) : isProfit ? (
                <>
                  This batch is generating a net profit of{' '}
                  <strong className="font-mono tabular-nums">
                    {formatMoney(metrics.netProfit, activeBatch.currency)}
                  </strong>{' '}
                  ({metrics.profitMarginPct.toFixed(1)}% profit margin ·{' '}
                  {formatMoney(metrics.profitPerBird, activeBatch.currency)} profit per surviving bird).
                  Largest expense is <strong>{metrics.topCostDriver.name}</strong> at{' '}
                  {metrics.topCostDriver.share.toFixed(0)}% of total costs.
                </>
              ) : (
                <>
                  Total revenue matches total batch expenses exactly. Any increase in feed, treatment, or mortality will push this batch into a loss.
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0 lg:text-right border-t lg:border-t-0 pt-3 lg:pt-0 border-black/10">
          <div>
            <p className="text-xs font-semibold opacity-75">Net Batch Result</p>
            <p
              className={`text-3xl font-black font-mono tabular-nums tracking-tight ${
                isLoss ? 'text-red-700' : isProfit ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {formatMoney(metrics.netProfit, activeBatch.currency)}
            </p>
          </div>
        </div>
      </div>

      {/* 4-Column Financial KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500">Total Revenue</p>
          <p className="text-2xl font-black text-slate-900 font-mono tabular-nums mt-1">
            {formatMoney(metrics.totalRevenue, activeBatch.currency)}
          </p>
          <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
            {metrics.survivingBirds} surviving birds · {metrics.mortalityRate.toFixed(1)}% mortality
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500">Total Batch Expenses</p>
          <p className="text-2xl font-black text-slate-900 font-mono tabular-nums mt-1">
            {formatMoney(metrics.totalExpenses, activeBatch.currency)}
          </p>
          <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
            Cost/bird: {formatMoney(metrics.costPerSurvivingBird, activeBatch.currency)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500">Feed Cost ({metrics.totalFeedKg.toLocaleString()} kg)</p>
          <p className="text-2xl font-black text-slate-900 font-mono tabular-nums mt-1">
            {formatMoney(metrics.feedCost, activeBatch.currency)}
          </p>
          <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
            {metrics.totalExpenses > 0
              ? `${((metrics.feedCost / metrics.totalExpenses) * 100).toFixed(1)}% of total expenses`
              : '0.0% of total expenses'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500">Medicine & Vaccination</p>
          <p className="text-2xl font-black text-slate-900 font-mono tabular-nums mt-1">
            {formatMoney(metrics.totalMedicineCost, activeBatch.currency)}
          </p>
          <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
            Vax: {formatMoney(metrics.vaccinationCost, activeBatch.currency)} · Tx: {formatMoney(metrics.treatmentCost, activeBatch.currency)}
          </p>
        </div>
      </div>

      {/* Batch Stock, Pricing & Visual Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Bird Stock & Sales Parameters */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <DollarSign className="w-5 h-5 text-red-600" />
              <h3 className="text-lg font-bold text-slate-900">Flock Stock, Overhead & Sales Target</h3>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
              <button
                type="button"
                onClick={() => updateActiveBatch((b) => ({ ...b, pricingMode: 'per_bird' }))}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeBatch.pricingMode === 'per_bird'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sell Per Bird
              </button>
              <button
                type="button"
                onClick={() => updateActiveBatch((b) => ({ ...b, pricingMode: 'per_kg' }))}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeBatch.pricingMode === 'per_kg'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sell Per Kg
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Initial Chicks Placed
              </label>
              <input
                type="number"
                min={0}
                value={activeBatch.initialChicks}
                onChange={(e) =>
                  updateActiveBatch((b) => ({
                    ...b,
                    initialChicks: Math.max(0, Number(e.target.value)),
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Chick Cost / Bird ({CURRENCY_CONFIG[activeBatch.currency].symbol.trim()})
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={activeBatch.chickCostPerBird}
                onChange={(e) =>
                  updateActiveBatch((b) => ({
                    ...b,
                    chickCostPerBird: Math.max(0, Number(e.target.value)),
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Mortality Count (Birds Lost)
              </label>
              <input
                type="number"
                min={0}
                max={activeBatch.initialChicks}
                value={activeBatch.mortalityCount}
                onChange={(e) =>
                  updateActiveBatch((b) => ({
                    ...b,
                    mortalityCount: Math.max(0, Math.min(b.initialChicks, Number(e.target.value))),
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            {activeBatch.pricingMode === 'per_bird' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Selling Price / Bird ({CURRENCY_CONFIG[activeBatch.currency].symbol.trim()})
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.05"
                  value={activeBatch.sellingPricePerBird}
                  onChange={(e) =>
                    updateActiveBatch((b) => ({
                      ...b,
                      sellingPricePerBird: Math.max(0, Number(e.target.value)),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Avg Weight / Bird (kg)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.05"
                    value={activeBatch.avgWeightKg}
                    onChange={(e) =>
                      updateActiveBatch((b) => ({
                        ...b,
                        avgWeightKg: Math.max(0, Number(e.target.value)),
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Selling Price / Kg ({CURRENCY_CONFIG[activeBatch.currency].symbol.trim()})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.05"
                    value={activeBatch.sellingPricePerKg}
                    onChange={(e) =>
                      updateActiveBatch((b) => ({
                        ...b,
                        sellingPricePerKg: Math.max(0, Number(e.target.value)),
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Other Overhead (Heating, Litter, Labor)
              </label>
              <input
                type="number"
                min={0}
                step="1"
                value={activeBatch.otherOverheadCost}
                onChange={(e) =>
                  updateActiveBatch((b) => ({
                    ...b,
                    otherOverheadCost: Math.max(0, Number(e.target.value)),
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Extra Income (Manure / By-products)
              </label>
              <input
                type="number"
                min={0}
                step="1"
                value={activeBatch.otherIncome}
                onChange={(e) =>
                  updateActiveBatch((b) => ({
                    ...b,
                    otherIncome: Math.max(0, Number(e.target.value)),
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
              <span>
                Chick Placement Total: <strong className="text-slate-900">{formatMoney(metrics.chickCost, activeBatch.currency)}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Break-Even / Bird: <strong className="text-slate-900">{formatMoney(metrics.breakEvenPricePerBird, activeBatch.currency)}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                ROI: <strong className={isLoss ? 'text-red-600' : 'text-emerald-700'}>{metrics.roiPct.toFixed(1)}%</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Financial Comparison Chart */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-900">Revenue vs. Cost Drivers</h3>
            <span className="text-xs font-mono text-slate-500">{activeBatch.currency}</span>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  formatter={(value: number) => formatMoney(Number(value), activeBatch.currency)}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
            {metrics.costBreakdown.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-slate-600">
                <span>{item.name}</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {item.share.toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Feed & Feed Cost Section */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Wheat className="w-5 h-5 text-red-600" />
            <div>
              <h3 className="text-lg font-bold text-slate-900">Feed & Feed Cost Ledger</h3>
              <p className="text-xs text-slate-500">
                Log starter, grower, and finisher feed bags or bulk kg used for {activeBatch.batchName}.
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right font-mono tabular-nums">
            <p className="text-xs text-slate-500">Total Feed Spend ({metrics.totalFeedKg.toLocaleString()} kg)</p>
            <p className="text-xl font-black text-slate-900">
              {formatMoney(metrics.feedCost, activeBatch.currency)}
            </p>
          </div>
        </div>

        {/* Add Feed Entry Form */}
        <form onSubmit={handleAddFeed} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-4">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Feed Name / Brand</label>
            <input
              type="text"
              required
              placeholder="e.g. Broiler Finisher Pellets"
              value={feedName}
              onChange={(e) => setFeedName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Stage</label>
            <select
              value={feedStage}
              onChange={(e) => setFeedStage(e.target.value as FeedEntry['stage'])}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="Starter">Starter</option>
              <option value="Grower">Grower</option>
              <option value="Finisher">Finisher</option>
              <option value="Layer">Layer</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Quantity</label>
            <input
              type="number"
              min={0}
              step="0.5"
              value={feedQty}
              onChange={(e) => setFeedQty(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Unit</label>
            <select
              value={feedUnit}
              onChange={(e) => setFeedUnit(e.target.value as FeedEntry['unit'])}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="50kg bag">50kg bag</option>
              <option value="25kg bag">25kg bag</option>
              <option value="kg">kg</option>
            </select>
          </div>
          <div className="lg:col-span-2 flex gap-2">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Cost/Unit ({CURRENCY_CONFIG[activeBatch.currency].symbol.trim()})
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={feedUnitCost}
                onChange={(e) => setFeedUnitCost(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <button
              type="submit"
              className="self-end px-4 py-2.5 rounded-xl bg-red-600 text-white hover:bg-red-700 font-bold text-sm transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>
        </form>

        {/* Feed Entries Table */}
        {activeBatch.feedEntries.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
            No feed purchases logged for this batch yet. Add your starter, grower, or finisher feed above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-4">Feed Item</th>
                  <th className="py-3 px-3">Stage</th>
                  <th className="py-3 px-3 text-right">Quantity</th>
                  <th className="py-3 px-3">Unit</th>
                  <th className="py-3 px-3 text-right">Cost / Unit</th>
                  <th className="py-3 px-3 text-right">Total Cost</th>
                  <th className="py-3 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {activeBatch.feedEntries.map((item) => {
                  const rowTotal = item.quantity * item.unitCost;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 pr-4 font-semibold text-slate-900">{item.name}</td>
                      <td className="py-3 px-3 text-slate-600">{item.stage}</td>
                      <td className="py-3 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          aria-label={`Quantity for ${item.name}`}
                          value={item.quantity}
                          onChange={(e) =>
                            handleUpdateFeedField(item.id, 'quantity', Number(e.target.value))
                          }
                          className="w-20 px-2 py-1 text-right rounded-lg border border-slate-200 font-mono tabular-nums text-sm"
                        />
                      </td>
                      <td className="py-3 px-3 text-slate-600">{item.unit}</td>
                      <td className="py-3 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          aria-label={`Unit cost for ${item.name}`}
                          value={item.unitCost}
                          onChange={(e) =>
                            handleUpdateFeedField(item.id, 'unitCost', Number(e.target.value))
                          }
                          className="w-24 px-2 py-1 text-right rounded-lg border border-slate-200 font-mono tabular-nums text-sm"
                        />
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                        {formatMoney(rowTotal, activeBatch.currency)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteFeed(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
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

      {/* Medicine Used for Treatment & Vaccination Section */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Syringe className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Medicine, Treatment & Vaccination Ledger
              </h3>
              <p className="text-xs text-slate-500">
                Record vaccines, disease treatments, and vitamin supplements administered to this batch.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-xs">
            <span>
              Vaccinations:{' '}
              <strong className="text-slate-900">
                {formatMoney(metrics.vaccinationCost, activeBatch.currency)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Treatments:{' '}
              <strong className="text-slate-900">
                {formatMoney(metrics.treatmentCost, activeBatch.currency)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-sm">
              Total Medical:{' '}
              <strong className="text-blue-700 font-black">
                {formatMoney(metrics.totalMedicineCost, activeBatch.currency)}
              </strong>
            </span>
          </div>
        </div>

        {/* Quick Presets */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 font-semibold">Quick Fill:</span>
          {[
            { name: 'Newcastle (Lasota) Vaccine', category: 'Vaccination' as const, day: 7, unit: '1000-dose vial', cost: 14 },
            { name: 'Gumboro (IBD) Vaccine', category: 'Vaccination' as const, day: 14, unit: '1000-dose vial', cost: 16.5 },
            { name: 'Amprolium (Coccidiosis)', category: 'Treatment' as const, day: 20, unit: '100g sachet', cost: 12 },
            { name: 'Tylosin / Enrofloxacin', category: 'Treatment' as const, day: 22, unit: '500ml bottle', cost: 24 },
            { name: 'Vitamins & Electrolytes', category: 'Supplement' as const, day: 1, unit: '100g pack', cost: 6.5 },
          ].map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => handleApplyQuickPresetMed(preset)}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors whitespace-nowrap shrink-0"
            >
              + {preset.name}
            </button>
          ))}
        </div>

        {/* Add Medicine Entry Form */}
        <form onSubmit={handleAddMedicine} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-3">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Medicine / Vaccine Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Newcastle Vaccine or Amprolium"
              value={medName}
              onChange={(e) => setMedName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Type</label>
            <select
              value={medCategory}
              onChange={(e) => setMedCategory(e.target.value as MedicineEntry['category'])}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="Vaccination">Vaccination</option>
              <option value="Treatment">Treatment</option>
              <option value="Supplement">Supplement</option>
            </select>
          </div>
          <div className="lg:col-span-1">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Day</label>
            <input
              type="number"
              min={1}
              value={medDay}
              onChange={(e) => setMedDay(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div className="lg:col-span-1">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Qty</label>
            <input
              type="number"
              min={0}
              step="0.5"
              value={medQty}
              onChange={(e) => setMedQty(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Unit / Dosage</label>
            <input
              type="text"
              value={medUnit}
              onChange={(e) => setMedUnit(e.target.value)}
              placeholder="e.g. vial / bottle"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div className="lg:col-span-3 flex gap-2">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Cost/Unit ({CURRENCY_CONFIG[activeBatch.currency].symbol.trim()})
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={medUnitCost}
                onChange={(e) => setMedUnitCost(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <button
              type="submit"
              className="self-end px-4 py-2.5 rounded-xl bg-red-600 text-white hover:bg-red-700 font-bold text-sm transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>
        </form>

        {/* Medicine Entries Table */}
        {activeBatch.medicineEntries.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
            No vaccinations or medical treatments logged for this batch yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-4">Medicine / Vaccine</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3 text-right">Batch Day</th>
                  <th className="py-3 px-3 text-right">Qty</th>
                  <th className="py-3 px-3">Unit</th>
                  <th className="py-3 px-3 text-right">Cost / Unit</th>
                  <th className="py-3 px-3 text-right">Total Cost</th>
                  <th className="py-3 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {activeBatch.medicineEntries.map((item) => {
                  const rowTotal = item.quantity * item.unitCost;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-slate-900">{item.name}</p>
                        {item.notes && <p className="text-xs text-slate-500">{item.notes}</p>}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`font-semibold text-xs ${
                            item.category === 'Vaccination'
                              ? 'text-blue-700'
                              : item.category === 'Treatment'
                              ? 'text-red-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {item.category}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                        Day {item.dayOfBatch}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          aria-label={`Quantity for ${item.name}`}
                          value={item.quantity}
                          onChange={(e) =>
                            handleUpdateMedicineField(item.id, 'quantity', Number(e.target.value))
                          }
                          className="w-20 px-2 py-1 text-right rounded-lg border border-slate-200 font-mono tabular-nums text-sm"
                        />
                      </td>
                      <td className="py-3 px-3 text-slate-600">{item.unit}</td>
                      <td className="py-3 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          aria-label={`Unit cost for ${item.name}`}
                          value={item.unitCost}
                          onChange={(e) =>
                            handleUpdateMedicineField(item.id, 'unitCost', Number(e.target.value))
                          }
                          className="w-24 px-2 py-1 text-right rounded-lg border border-slate-200 font-mono tabular-nums text-sm"
                        />
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                        {formatMoney(rowTotal, activeBatch.currency)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteMedicine(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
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
    </div>
  );
};

export default ProfitCalculator;
