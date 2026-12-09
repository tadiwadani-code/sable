
export enum ViewState {
  DASHBOARD = 'DASHBOARD',
  ANALYTICS = 'ANALYTICS',
  HEALTH_SCAN = 'HEALTH_SCAN',
  ACOUSTIC = 'ACOUSTIC',
  GROWTH = 'GROWTH',
  PROFIT_CALCULATOR = 'PROFIT_CALCULATOR',
  INVENTORY = 'INVENTORY',
  DOOR_LOG = 'DOOR_LOG',
  NETWORK = 'NETWORK',
  SETTINGS = 'SETTINGS'
}

export type Language = 'en' | 'fr' | 'sw' | 'ar';

export interface BehaviorInference {
  activityLevel: 'low' | 'normal' | 'high';
  detectedPatterns: string[];
  suitabilityScore: number; // 0-100
  huddlingDetected: boolean;
  feedingActivity: number; // 0-100
  recommendation: string;
  predictedFcrImpact?: 'improving' | 'stable' | 'degrading';
}

export interface NodeStatus {
  id: string;
  name: string;
  mac: string;
  status: 'ONLINE' | 'OFFLINE';
  lastSeen: number;
  rssi: number;
  type: 'GATEWAY' | 'SENSOR_NODE';
}

export interface SensorData {
  timestamp: number;
  temperature: number;
  humidity: number;
  co2: number;
  nh3: number;
  lightIntensity: number;
  foodLevel: number;
  waterLevel: number;
  nodeId?: string;
}

export interface GrowthData {
  week: number;
  actualWeight: number;
  predictedWeight: number;
  feedConsumption: number;
  waterConsumption: number;
  fcr: number; // Feed Conversion Ratio
}

export interface DoorEvent {
  id: string;
  timestamp: number;
  action: 'OPEN' | 'CLOSE';
  source: 'MANUAL' | 'SYSTEM' | 'HARDWARE';
}

export interface AudioAnalysisResult {
  id: string;
  timestamp: number;
  stressLevel: 'low' | 'medium' | 'high';
  detectedPattern: string; 
  peakFrequency: number; 
  decibels: number; 
  confidence: number;
  recommendation: string;
}

export interface Detection {
  label: string;
  confidence: number;
  bbox: [number, number, number, number]; // [ymin, xmin, ymax, xmax] normalized 0-1000
}

export interface DiseaseDetectionResult {
  id: string;
  timestamp: number;
  imageUrl: string;
  detectedClass: string; 
  confidence: number;
  detections?: Detection[];
  severity: 'low' | 'medium' | 'high';
  recommendation: string;
}

export interface Alert {
  id: string;
  type: 'warning' | 'critical' | 'info';
  message: string;
  timestamp: number;
}

export interface ClimateSettings {
  targetTemperature: number;
  temperatureOffset: number;
  humidityOffset: number;
  autoClimateControl: boolean;
  lightingTimerMinutes: number;
  photoperiodHours: number;
}

export interface LightingTimerState {
  isActive: boolean;
  isPaused: boolean;
  totalDurationSeconds: number;
  remainingSeconds: number;
  mode: 'countdown' | 'schedule';
}

export type CurrencyCode = 'USD' | 'GBP' | 'KES' | 'EUR';

export interface FeedEntry {
  id: string;
  name: string;
  stage: 'Starter' | 'Grower' | 'Finisher' | 'Layer' | 'Other';
  quantity: number;
  unit: '50kg bag' | '25kg bag' | 'kg';
  unitCost: number;
  dateAdded: string;
}

export interface MedicineEntry {
  id: string;
  name: string;
  category: 'Vaccination' | 'Treatment' | 'Supplement';
  dayOfBatch: number;
  quantity: number;
  unit: string;
  unitCost: number;
  notes?: string;
}

export interface PoultryBatch {
  id: string;
  batchName: string;
  breed: string;
  startDate: string;
  currency: CurrencyCode;
  initialChicks: number;
  chickCostPerBird: number;
  mortalityCount: number;
  pricingMode: 'per_bird' | 'per_kg';
  sellingPricePerBird: number;
  avgWeightKg: number;
  sellingPricePerKg: number;
  otherOverheadCost: number;
  otherIncome: number;
  feedEntries: FeedEntry[];
  medicineEntries: MedicineEntry[];
}

export type InventoryCategory = 'Feed' | 'Medicine' | 'Equipment';

export type EquipmentCondition = 'Good' | 'Needs Repair' | 'Out of Service';

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  subType: string; // e.g., Pipes, Drinkers, Feed Troughs, Lights, Starter Feed, Vaccine
  runLocation: string; // e.g., Run A, Run B, Main Store
  quantity: number;
  unit: string;
  minThreshold: number;
  condition?: EquipmentCondition;
  lastUpdated: string;
  notes?: string;
}

export type RemovalActionType = 'Harvest / Sale' | 'Run Transfer' | 'Cleanout & Rest' | 'Quarantine';

export interface BatchRemovalEvent {
  id: string;
  date: string; // YYYY-MM-DD
  batchName: string;
  runName: string;
  birdsCount: number;
  actionType: RemovalActionType;
  completed: boolean;
  notes?: string;
}


