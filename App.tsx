import React, { useState, useEffect, useCallback } from 'react';
import { 
  LayoutDashboard, Beef, HeartPulse, Receipt, Settings as SettingsIcon, Menu, X, Moon, Sun, Globe, LogOut, Users, Loader, AlertTriangle
} from 'lucide-react';
import { Language, View, Cow, Expense, UserRole, MedicalRecord, User, AppState } from './types';
import { MOCK_COWS, MOCK_EXPENSES, DEFAULT_USERS, TRANSLATIONS } from './constants';
import { db, auth, handleFirestoreError, OperationType } from './firebase';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  setDoc,
  getDocs,
  writeBatch
} from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser
} from 'firebase/auth';

import { Dashboard } from './components/Dashboard';
import { CattleList } from './components/CattleList';
import { ExpenseManager } from './components/ExpenseManager';
import { HealthDashboard } from './components/HealthDashboard';
import { Login } from './components/Login';
import { UserManagement } from './components/UserManagement';
import { Settings } from './components/Settings';

// Error Boundary Component
interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorInfo: string;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorInfo: '' };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, errorInfo: error.message };
  }

  render() {
    if (this.state.hasError) {
      let displayMessage = "Une erreur est survenue.";
      try {
        const parsed = JSON.parse(this.state.errorInfo);
        if (parsed.error && parsed.error.includes('insufficient permissions')) {
          displayMessage = "Vous n'avez pas les permissions nécessaires pour effectuer cette action.";
        }
      } catch (e) {
        displayMessage = this.state.errorInfo;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
          <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl max-w-md w-full text-center">
            <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Oups !</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">{displayMessage}</p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors"
            >
              Recharger l'application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Simple Sidebar Component
const SidebarItem = ({ 
  icon: Icon, 
  label, 
  isActive, 
  onClick 
}: { 
  icon: any, 
  label: string, 
  isActive: boolean, 
  onClick: () => void 
}) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
      isActive 
        ? 'bg-green-600 text-white shadow-lg shadow-green-600/20 font-semibold translate-x-1' 
        : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
    }`}
  >
    <Icon className={`w-5 h-5 transition-transform duration-200 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
    <span className="text-sm">{label}</span>
  </button>
);

const App: React.FC = () => {
  // State
  const [lang, setLang] = useState<Language>('fr');
  const [view, setView] = useState<View>('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Data State
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [cows, setCows] = useState<Cow[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Derived
  const t = TRANSLATIONS[lang];
  const isRTL = lang === 'ar';

  // Effects
  useEffect(() => {
    // Handle HTML Direction and Lang
    document.documentElement.lang = lang;
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
  }, [lang, isRTL]);

  useEffect(() => {
    // Handle Dark Mode
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (!user) {
        setCurrentUser(null);
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Firestore Listeners
  useEffect(() => {
    if (!isAuthReady) return;

    // We always want to listen to users to handle manual logins and profile syncing
    const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as User));
      setUsers(data);
      
      // Update current user profile if it exists in the collection and we are logged in via Firebase
      if (auth.currentUser) {
        const profile = data.find(u => u.id === auth.currentUser?.uid);
        const userEmail = auth.currentUser?.email?.toLowerCase();
        const isOwner = userEmail === 'kit0or@gmail.com';

        if (profile) {
          if (isOwner && (profile.role !== UserRole.ADMIN || !profile.approved)) {
            updateDoc(doc(db, 'users', profile.id), { 
              role: UserRole.ADMIN, 
              approved: true,
              permissions: {
                canManageCattle: true,
                canManageHealth: true,
                canManageExpenses: true
              }
            }).catch(e => console.error("Failed to auto-approve owner", e));
          }
          setCurrentUser(profile);
          if (profile.settings) {
            setLang(profile.settings.lang);
            setDarkMode(profile.settings.darkMode);
          }
        } else {
          // Create profile if it doesn't exist
          const shouldBeAdmin = data.length === 0 || isOwner;
          const newUser: User = {
            id: auth.currentUser.uid,
            username: auth.currentUser.email?.split('@')[0] || 'admin',
            password: '',
            role: shouldBeAdmin ? UserRole.ADMIN : UserRole.WORKER,
            name: auth.currentUser.displayName || 'Admin',
            permissions: {
              canManageCattle: true,
              canManageHealth: true,
              canManageExpenses: true
            },
            approved: shouldBeAdmin,
            settings: {
              lang: 'fr',
              darkMode: false
            }
          };
          setDoc(doc(db, 'users', auth.currentUser.uid), newUser)
            .catch(e => handleFirestoreError(e, OperationType.CREATE, 'users'));
        }
      }
      setIsDataLoaded(true);
    }, (error) => {
      console.error("Users listener error:", error);
      setIsDataLoaded(true); // Still mark as loaded so we don't freeze
    });

    // Only listen to cows and expenses if we have a valid session
    let unsubCows = () => {};
    let unsubExpenses = () => {};

    if (auth.currentUser) {
      unsubCows = onSnapshot(collection(db, 'cows'), (snapshot) => {
        const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Cow));
        setCows(data);
      }, (error) => handleFirestoreError(error, OperationType.GET, 'cows'));

      unsubExpenses = onSnapshot(collection(db, 'expenses'), (snapshot) => {
        const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Expense));
        setExpenses(data);
      }, (error) => handleFirestoreError(error, OperationType.GET, 'expenses'));
    }

    return () => {
      unsubUsers();
      unsubCows();
      unsubExpenses();
    };
  }, [isAuthReady, firebaseUser]);

  // Handlers
  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
  
  const updateUserSettings = async (newSettings: Partial<User['settings']>) => {
    if (!currentUser) return;
    try {
      const updatedSettings = {
        lang: newSettings.lang || lang,
        darkMode: newSettings.darkMode !== undefined ? newSettings.darkMode : darkMode
      };
      await updateDoc(doc(db, 'users', currentUser.id), {
        settings: updatedSettings
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'users');
    }
  };

  const toggleLang = () => {
    const newLang = lang === 'fr' ? 'ar' : 'fr';
    setLang(newLang);
    if (currentUser) updateUserSettings({ lang: newLang });
  };

  const toggleTheme = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    if (currentUser) updateUserSettings({ darkMode: newMode });
  };

  // Auth Handlers
  const handleLogin = async (user?: User) => {
    if (user && user.id) {
      // Manual login (for users already in the database)
      setCurrentUser(user);
    } else {
      // Google Login
      try {
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
      } catch (error: any) {
        console.error("Login failed", error);
        if (error.code === 'auth/popup-closed-by-user') {
          throw new Error("La fenêtre de connexion a été fermée avant la fin de l'authentification.");
        } else if (error.code === 'auth/cancelled-by-user') {
          throw new Error("Connexion annulée.");
        } else if (error.code === 'auth/popup-blocked') {
          throw new Error("Le pop-up de connexion a été bloqué par votre navigateur.");
        }
        throw error;
      }
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setCurrentUser(null);
      setView('dashboard');
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  const handleAddUser = async (userData: Omit<User, 'id'>) => {
    try {
      const id = `u${Date.now()}`;
      await setDoc(doc(db, 'users', id), { ...userData, id, approved: true });
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'users');
    }
  };

  const handleDeleteUser = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'users', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, 'users');
    }
  };

  const handleApproveUser = async (id: string, approved: boolean) => {
    try {
      await updateDoc(doc(db, 'users', id), { approved });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'users');
    }
  };

  const handleUpdateUser = async (updatedUser: User) => {
    try {
      await updateDoc(doc(db, 'users', updatedUser.id), updatedUser as any);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'users');
    }
  };

  // Data Handlers
  
  // --- Cattle Handlers ---
  const handleAddCow = async (cowData: Omit<Cow, 'id' | 'medicalHistory' | 'weightHistory'>) => {
    try {
      const id = `c${Date.now()}`;
      const newCow: Cow = {
        ...cowData,
        id,
        medicalHistory: [],
        weightHistory: [{ date: new Date().toISOString().slice(0, 10), weight: cowData.currentWeight }]
      };
      await setDoc(doc(db, 'cows', id), newCow);
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'cows');
    }
  };

  const handleEditCow = async (updatedCow: Cow) => {
    try {
      const cowRef = doc(db, 'cows', updatedCow.id);
      const oldCow = cows.find(c => c.id === updatedCow.id);
      
      let finalCow = { ...updatedCow };
      if (oldCow && oldCow.currentWeight !== updatedCow.currentWeight) {
        const newHistoryItem = { 
          date: new Date().toISOString().slice(0, 10), 
          weight: updatedCow.currentWeight 
        };
        finalCow.weightHistory = [...oldCow.weightHistory, newHistoryItem];
      }
      
      await updateDoc(cowRef, finalCow as any);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'cows');
    }
  };

  const handleDeleteCow = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'cows', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, 'cows');
    }
  };

  // --- Expense Handlers ---
  const handleAddExpense = async (expenseData: Omit<Expense, 'id'>) => {
    try {
      const id = `e${Date.now()}`;
      await setDoc(doc(db, 'expenses', id), { ...expenseData, id });
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'expenses');
    }
  };

  const handleDeleteExpense = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'expenses', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, 'expenses');
    }
  };

  const handleResetDatabase = async () => {
    try {
      const batch = writeBatch(db);
      
      // Delete all cows
      for (const cow of cows) {
        batch.delete(doc(db, 'cows', cow.id));
      }
      // Delete all expenses
      for (const expense of expenses) {
        batch.delete(doc(db, 'expenses', expense.id));
      }
      // Delete all users except current admin
      for (const user of users) {
        if (user.id !== auth.currentUser?.uid) {
          batch.delete(doc(db, 'users', user.id));
        }
      }
      
      await batch.commit();
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, 'database');
    }
  };

  // --- Medical Handlers ---
  const handleAddMedicalRecord = async (cowId: string, recordData: Omit<MedicalRecord, 'id'>) => {
    try {
      const cow = cows.find(c => c.id === cowId);
      if (!cow) return;

      const newRecord: MedicalRecord = {
        ...recordData,
        id: `m${Date.now()}`
      };

      await updateDoc(doc(db, 'cows', cowId), {
        medicalHistory: [...cow.medicalHistory, newRecord]
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'cows');
    }
  };

  const handleDeleteMedicalRecord = async (cowId: string, recordId: string) => {
    try {
      const cow = cows.find(c => c.id === cowId);
      if (!cow) return;

      await updateDoc(doc(db, 'cows', cowId), {
        medicalHistory: cow.medicalHistory.filter(m => m.id !== recordId)
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'cows');
    }
  };

  const handleUpdateMedicalRecord = async (cowId: string, updatedRecord: MedicalRecord) => {
    try {
      const cow = cows.find(c => c.id === cowId);
      if (!cow) return;

      await updateDoc(doc(db, 'cows', cowId), {
        medicalHistory: cow.medicalHistory.map(m => m.id === updatedRecord.id ? updatedRecord : m)
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'cows');
    }
  };

  // Restore Handler for manual file import
  const handleDataLoaded = async (data: any) => {
    try {
      const batch = writeBatch(db);
      
      if (data.cows && Array.isArray(data.cows)) {
        data.cows.forEach((cow: Cow) => {
          batch.set(doc(db, 'cows', cow.id), cow);
        });
      }
      
      if (data.expenses && Array.isArray(data.expenses)) {
        data.expenses.forEach((expense: Expense) => {
          batch.set(doc(db, 'expenses', expense.id), expense);
        });
      }
      
      if (data.users && Array.isArray(data.users)) {
        data.users.forEach((user: User) => {
          batch.set(doc(db, 'users', user.id), user);
        });
      }
      
      await batch.commit();
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'batch-import');
    }
  };

  // View Routing
  const renderView = () => {
    // Default false for safety
    const perms = currentUser?.permissions || { canManageCattle: false, canManageHealth: false, canManageExpenses: false };

    switch (view) {
      case 'dashboard':
        return <Dashboard 
                  cows={cows} 
                  expenses={expenses} 
                  lang={lang}
                  onAddExpense={perms.canManageExpenses ? handleAddExpense : undefined}
                  onAddMedicalRecord={perms.canManageHealth ? handleAddMedicalRecord : undefined}
                  onUpdateCow={perms.canManageCattle ? handleEditCow : undefined}
                />;
      case 'cattle':
        return <CattleList 
                  cows={cows} 
                  lang={lang} 
                  canEdit={perms.canManageCattle}
                  onAddCow={handleAddCow}
                  onEditCow={handleEditCow}
                  onDeleteCow={handleDeleteCow}
               />;
      case 'health':
         return <HealthDashboard 
                  cows={cows} 
                  onAddRecord={handleAddMedicalRecord} 
                  onUpdateRecord={handleUpdateMedicalRecord}
                  onDeleteRecord={handleDeleteMedicalRecord}
                  lang={lang} 
                  canEdit={perms.canManageHealth} 
               />;
      case 'expenses':
        return <ExpenseManager 
                  expenses={expenses} 
                  onAddExpense={handleAddExpense} 
                  onDeleteExpense={handleDeleteExpense}
                  lang={lang} 
                  canEdit={perms.canManageExpenses} 
               />;
      case 'users':
        return currentUser?.role === UserRole.ADMIN 
          ? <UserManagement 
              users={users} 
              onAddUser={handleAddUser} 
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser} 
              onApproveUser={handleApproveUser}
              lang={lang} 
              currentUserId={currentUser.id} 
            /> 
          : <div className="p-8 text-center text-red-500">Access Denied</div>;
      case 'settings':
         return <Settings 
                  lang={lang} 
                  userRole={currentUser?.role || UserRole.WORKER} 
                  currentData={{cows, expenses, users}}
                  onDataLoaded={handleDataLoaded}
                  onResetDatabase={handleResetDatabase}
                />;
      default:
        return <Dashboard 
                cows={cows} 
                expenses={expenses} 
                lang={lang} 
                onAddExpense={perms.canManageExpenses ? handleAddExpense : undefined}
                onAddMedicalRecord={perms.canManageHealth ? handleAddMedicalRecord : undefined}
                onUpdateCow={perms.canManageCattle ? handleEditCow : undefined}
              />;
    }
  };

  // Show loading state
  if (!isAuthReady) {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
            <Loader className="w-10 h-10 text-green-600 animate-spin mb-4" />
            <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300">{t.loading}</h2>
        </div>
    );
  }

  // If not logged in via Firebase Auth AND no manual user, show Login
  if (!firebaseUser && !currentUser) {
    return (
      <ErrorBoundary>
        <div style={{display:'none'}}>{lang}</div> 
        <Login users={users} onLogin={handleLogin} lang={lang} />
        <div className="fixed top-4 right-4 z-50">
           <button 
              onClick={toggleLang} 
              className="p-2 bg-white/50 backdrop-blur rounded-full shadow-sm hover:bg-white transition-all text-sm font-bold text-green-700"
            >
              {lang.toUpperCase()}
           </button>
        </div>
      </ErrorBoundary>
    );
  }

  // If logged in via Firebase Auth but Firestore profile not yet loaded
  if (firebaseUser && !currentUser) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
          <Loader className="w-10 h-10 text-green-600 animate-spin mb-4" />
          <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300">{t.loading}</h2>
      </div>
    );
  }

  // If logged in but not approved
  const userEmail = auth.currentUser?.email?.toLowerCase();
  const isOwner = userEmail === 'kit0or@gmail.com';

  if (!currentUser.approved && !isOwner) {
    return (
      <ErrorBoundary>
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
          <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl max-w-md w-full text-center">
            <div className="mx-auto w-16 h-16 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mb-4 text-yellow-600">
              <Loader className="w-8 h-8 animate-spin" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{t.waitingApproval}</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">{t.waitingApprovalDesc}</p>
            <button 
              onClick={handleLogout}
              className="w-full py-3 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              {t.logout}
            </button>
          </div>
        </div>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className={`min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors font-sans ${isRTL ? 'font-arabic' : ''}`}>
      
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`fixed top-0 bottom-0 z-50 w-72 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 shadow-2xl lg:shadow-none transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isRTL 
            ? (sidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0 border-l border-r-0') 
            : (sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0')
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="h-20 flex items-center justify-between px-6 border-b border-gray-100 dark:border-gray-800 bg-green-600/5 dark:bg-green-500/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center shadow-lg shadow-green-600/20">
                <Beef className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
                Bovine<span className="text-green-600">Track</span>
              </h1>
            </div>
            <button onClick={toggleSidebar} className="lg:hidden p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto custom-scrollbar">
            <div className="px-3 mb-2">
              <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">{t.dashboard}</p>
            </div>
            <SidebarItem 
              icon={LayoutDashboard} 
              label={t.dashboard} 
              isActive={view === 'dashboard'} 
              onClick={() => { setView('dashboard'); setSidebarOpen(false); }} 
            />
            <SidebarItem 
              icon={Beef} 
              label={t.cattle} 
              isActive={view === 'cattle'} 
              onClick={() => { setView('cattle'); setSidebarOpen(false); }} 
            />
            <SidebarItem 
              icon={HeartPulse} 
              label={t.health} 
              isActive={view === 'health'} 
              onClick={() => { setView('health'); setSidebarOpen(false); }} 
            />
            <SidebarItem 
              icon={Receipt} 
              label={t.expenses} 
              isActive={view === 'expenses'} 
              onClick={() => { setView('expenses'); setSidebarOpen(false); }} 
            />
            
            {/* Admin Only Link */}
            {currentUser.role === UserRole.ADMIN && (
              <>
                <div className="px-3 mt-6 mb-2">
                  <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Administration</p>
                </div>
                <SidebarItem 
                  icon={Users} 
                  label={t.users} 
                  isActive={view === 'users'} 
                  onClick={() => { setView('users'); setSidebarOpen(false); }} 
                />
                 <SidebarItem 
                  icon={SettingsIcon} 
                  label={t.settings} 
                  isActive={view === 'settings'} 
                  onClick={() => { setView('settings'); setSidebarOpen(false); }} 
                />
              </>
            )}
          </nav>

          {/* User Profile / Logout */}
          <div className="p-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/20">
             <div className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white shadow-sm ${currentUser.role === UserRole.ADMIN ? 'bg-indigo-600' : 'bg-green-600'}`}>
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 overflow-hidden">
                  <p className="font-semibold text-sm text-gray-900 dark:text-white truncate">{currentUser.name}</p>
                  <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wider">{currentUser.role === UserRole.ADMIN ? t.admin : t.worker}</p>
                </div>
                <button 
                  onClick={handleLogout} 
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all" 
                  title={t.logout}
                >
                  <LogOut className="w-5 h-5" />
                </button>
             </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className={`transition-all duration-300 min-h-screen flex flex-col ${isRTL ? 'lg:mr-72' : 'lg:ml-72'}`}>
        
        {/* Top Header */}
        <header className="h-20 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 flex items-center justify-between px-4 lg:px-10 sticky top-0 z-30">
          <button onClick={toggleSidebar} className="lg:hidden p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">
            <Menu className="w-6 h-6" />
          </button>
          
          {/* Title on Mobile, Hidden on Desktop */}
          <div className="lg:hidden flex items-center gap-2">
            <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center shadow-md shadow-green-600/20">
              <Beef className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg text-gray-900 dark:text-white tracking-tight">BovineTrack</span>
          </div>

          <div className="hidden lg:block">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white capitalize">
              {t[view as keyof typeof t] || view}
            </h2>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-4 ml-auto rtl:mr-auto rtl:ml-0">
            <button 
              onClick={toggleLang} 
              className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all flex items-center gap-2 border border-transparent hover:border-gray-200 dark:hover:border-gray-700"
              title="Change Language"
            >
              <Globe className="w-5 h-5" />
              <span className="text-xs font-bold uppercase hidden sm:inline">{lang}</span>
            </button>
            <button 
              onClick={toggleTheme} 
              className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all border border-transparent hover:border-gray-200 dark:hover:border-gray-700"
              title="Toggle Theme"
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* View Content */}
        <div className="p-4 lg:p-8 flex-1 overflow-x-hidden">
          {renderView()}
        </div>
      </main>
    </div>
    </ErrorBoundary>
  );
};

export default App;