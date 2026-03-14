export type Language = 'fr' | 'ar';
export type View = 'dashboard' | 'cattle' | 'health' | 'expenses' | 'settings' | 'users';

export enum UserRole {
  ADMIN = 'ADMIN',
  WORKER = 'WORKER'
}

export interface UserPermissions {
  canManageCattle: boolean;
  canManageHealth: boolean;
  canManageExpenses: boolean;
}

export interface User {
  id: string;
  username: string;
  password: string; // Stored plainly for this NoDB demo
  role: UserRole;
  name: string;
  permissions: UserPermissions;
  approved: boolean;
  settings?: {
    lang: Language;
    darkMode: boolean;
  };
}

export interface WeightRecord {
  date: string;
  weight: number;
}

export interface MedicalRecord {
  id: string;
  date: string;
  type: 'vaccine' | 'treatment' | 'illness' | 'checkup';
  description: string;
  cost: number;
  veterinarian: string;
  nextDueDate?: string;
}

export interface Cow {
  id: string;
  name: string;
  tagNumber: string; // ID boucle
  birthDate: string;
  purchaseDate: string;
  purchaseWeight: number;
  breed: string; // Race
  origin: string; // Fournisseur
  status: 'active' | 'sold' | 'sick' | 'deceased';
  currentWeight: number;
  weightHistory: WeightRecord[];
  medicalHistory: MedicalRecord[];
  notes: string;
  image?: string;
}

export interface Expense {
  id: string;
  date: string;
  category: 'feed' | 'medical' | 'transport' | 'maintenance' | 'other';
  amount: number;
  description: string;
}

export interface AppState {
  cows: Cow[];
  expenses: Expense[];
  users: User[];
  currentUser: User | null;
}