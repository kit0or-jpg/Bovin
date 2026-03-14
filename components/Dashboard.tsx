import React, { useState, useEffect } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell 
} from 'recharts';
import { Cow, Expense, Language, MedicalRecord } from '../types';
import { TRANSLATIONS } from '../constants';
import { Activity, AlertTriangle, DollarSign, TrendingUp, ChevronDown, Plus, HeartPulse, Scale, X } from 'lucide-react';

interface DashboardProps {
  cows: Cow[];
  expenses: Expense[];
  lang: Language;
  onAddExpense?: (expense: Omit<Expense, 'id'>) => void;
  onAddMedicalRecord?: (cowId: string, record: Omit<MedicalRecord, 'id'>) => void;
  onUpdateCow?: (cow: Cow) => void;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

export const Dashboard: React.FC<DashboardProps> = ({ 
  cows, expenses, lang, onAddExpense, onAddMedicalRecord, onUpdateCow 
}) => {
  const t = TRANSLATIONS[lang];

  // State for the weight graph selection
  const [selectedCowId, setSelectedCowId] = useState<string>('');
  
  // Quick Action Modal States
  const [activeModal, setActiveModal] = useState<'weight' | 'medical' | 'expense' | null>(null);

  // Form States
  const [weightForm, setWeightForm] = useState({ cowId: '', weight: '' });
  const [medicalForm, setMedicalForm] = useState({ cowId: '', type: 'checkup', description: '', cost: '', vet: '' });
  const [expenseForm, setExpenseForm] = useState({ category: 'feed', amount: '', description: '', date: new Date().toISOString().slice(0, 10) });

  // Set default cow selection
  useEffect(() => {
    if (cows.length > 0 && !selectedCowId) {
      setSelectedCowId(cows[0].id);
    }
  }, [cows, selectedCowId]);

  // Set default cow for forms
  useEffect(() => {
    if (cows.length > 0) {
       setWeightForm(prev => ({ ...prev, cowId: cows[0].id }));
       setMedicalForm(prev => ({ ...prev, cowId: cows[0].id }));
    }
  }, [cows]);

  // Stats
  const totalCows = cows.length;
  const sickCows = cows.filter(c => c.status === 'sick').length;
  const avgWeight = totalCows > 0 ? Math.round(cows.reduce((acc, c) => acc + c.currentWeight, 0) / totalCows) : 0;
  
  // Calculate current month expenses
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthlyExp = expenses
    .filter(e => e.date.startsWith(currentMonth))
    .reduce((acc, e) => acc + e.amount, 0);

  // Data for Weight Chart (Time Series)
  const selectedCow = cows.find(c => c.id === selectedCowId);
  
  const weightHistoryData = selectedCow 
    ? [...selectedCow.weightHistory].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    : [];

  // Data for Expense Pie Chart
  const expenseByCategory = expenses.reduce((acc, curr) => {
    const found = acc.find(item => item.name === curr.category);
    if (found) {
      found.value += curr.amount;
    } else {
      acc.push({ name: curr.category, value: curr.amount });
    }
    return acc;
  }, [] as { name: string; value: number }[]);

  // Action Handlers
  const handleWeightSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!onUpdateCow) return;
      
      const cow = cows.find(c => c.id === weightForm.cowId);
      if (cow && weightForm.weight) {
          const newWeight = parseFloat(weightForm.weight);
          onUpdateCow({
              ...cow,
              currentWeight: newWeight
          });
          setActiveModal(null);
          setWeightForm(prev => ({...prev, weight: ''}));
      }
  };

  const handleMedicalSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!onAddMedicalRecord) return;
      if (medicalForm.cowId && medicalForm.description) {
          onAddMedicalRecord(medicalForm.cowId, {
              date: new Date().toISOString().slice(0, 10),
              type: medicalForm.type as any,
              description: medicalForm.description,
              cost: parseFloat(medicalForm.cost) || 0,
              veterinarian: medicalForm.vet
          });
          setActiveModal(null);
          setMedicalForm(prev => ({...prev, description: '', cost: '', vet: ''}));
      }
  };

  const handleExpenseSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!onAddExpense) return;
      if (expenseForm.amount && expenseForm.description) {
          onAddExpense({
              date: expenseForm.date,
              category: expenseForm.category as any,
              amount: parseFloat(expenseForm.amount),
              description: expenseForm.description
          });
          setActiveModal(null);
          setExpenseForm(prev => ({...prev, amount: '', description: ''}));
      }
  };


  const StatCard = ({ title, value, icon: Icon, color }: any) => (
    <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] sm:text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1 truncate">{title}</p>
          <h3 className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white truncate">{value}</h3>
        </div>
        <div className={`p-2 sm:p-3 rounded-xl ${color} bg-opacity-10 shrink-0`}>
          <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${color.replace('bg-', 'text-')}`} />
        </div>
      </div>
    </div>
  );

  const ActionButton = ({ icon: Icon, label, color, onClick }: any) => (
      <button 
        onClick={onClick}
        className={`flex items-center justify-center gap-3 p-4 rounded-2xl border transition-all hover:scale-[1.02] active:scale-[0.98] shadow-sm font-bold text-sm sm:text-base ${color}`}
      >
          <Icon className="w-5 h-5 sm:w-6 h-6" />
          <span>{label}</span>
      </button>
  );

  // Common input class
  const inputClass = "w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none";


  return (
    <div className="space-y-8">
      
      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {onUpdateCow && (
             <ActionButton 
                icon={Scale} 
                label={t.weight} // "Update Weight"
                color="bg-green-50 text-green-700 border-green-100 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800"
                onClick={() => setActiveModal('weight')}
            />
        )}
        {onAddMedicalRecord && (
             <ActionButton 
                icon={HeartPulse} 
                label={t.addRecord} 
                color="bg-red-50 text-red-700 border-red-100 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800"
                onClick={() => setActiveModal('medical')}
            />
        )}
        {onAddExpense && (
            <ActionButton 
                icon={DollarSign} 
                label={t.addExpense} 
                color="bg-purple-50 text-purple-700 border-purple-100 hover:bg-purple-100 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-800"
                onClick={() => setActiveModal('expense')}
            />
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard title={t.totalCows} value={totalCows} icon={Activity} color="bg-blue-500" />
        <StatCard title={t.sickCows} value={sickCows} icon={AlertTriangle} color="bg-red-500" />
        <StatCard title={t.avgWeight} value={`${avgWeight} kg`} icon={TrendingUp} color="bg-green-500" />
        <StatCard title={t.monthlyExpenses} value={`${monthlyExp} €`} icon={DollarSign} color="bg-purple-500" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weight History Chart */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col min-h-[400px]">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
             <h3 className="text-lg font-semibold text-gray-800 dark:text-white flex items-center gap-2">
               <TrendingUp className="w-5 h-5 text-green-600" />
               {t.weightGrowth}
             </h3>
             <div className="relative w-full sm:w-48">
                <select 
                  value={selectedCowId} 
                  onChange={(e) => setSelectedCowId(e.target.value)}
                  className="w-full appearance-none pl-4 pr-10 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none cursor-pointer"
                >
                  {cows.length === 0 && <option value="">No Data</option>}
                  {cows.map(cow => (
                    <option key={cow.id} value={cow.id}>{cow.name} ({cow.tagNumber})</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
             </div>
          </div>
          
          <div className="flex-1 w-full min-h-[300px]">
            {weightHistoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weightHistoryData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} vertical={false} />
                  <XAxis 
                    dataKey="date" 
                    tick={{fill: '#9ca3af', fontSize: 12}} 
                    tickLine={false}
                    axisLine={false}
                    dy={10}
                  />
                  <YAxis 
                    domain={['dataMin - 20', 'auto']} 
                    tick={{fill: '#9ca3af', fontSize: 12}} 
                    tickLine={false}
                    axisLine={false}
                    dx={-10}
                    unit="kg"
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff', borderRadius: '8px' }}
                    itemStyle={{ color: '#fff' }}
                    formatter={(value) => [`${value} kg`, t.weight]}
                    labelStyle={{ color: '#9ca3af', marginBottom: '4px' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="weight" 
                    stroke="#22c55e" 
                    fillOpacity={1} 
                    fill="url(#colorWeight)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
               <div className="h-full flex flex-col items-center justify-center text-gray-400 text-sm">
                 <Activity className="w-10 h-10 mb-2 opacity-20" />
                 <p>{t.noAlerts || "No data available"}</p>
               </div>
            )}
          </div>
        </div>

        {/* Expense Pie Chart */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 min-h-[400px] flex flex-col">
          <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-purple-600" />
            {t.expenseDist}
          </h3>
          <div className="flex-1 w-full min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expenseByCategory}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  fill="#8884d8"
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {expenseByCategory.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                   contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff', borderRadius: '8px' }}
                   itemStyle={{ color: '#fff' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* MODALS */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
             <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md animate-scale-in overflow-hidden border border-gray-200 dark:border-gray-700">
                <div className="p-5 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/50">
                    <h3 className="font-bold text-xl text-gray-900 dark:text-white">
                        {activeModal === 'weight' && t.weightGrowth}
                        {activeModal === 'medical' && t.newEntry}
                        {activeModal === 'expense' && t.addExpense}
                    </h3>
                    <button onClick={() => setActiveModal(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                        <X className="w-6 h-6" />
                    </button>
                </div>
                
                <div className="p-6">
                    {/* Weight Modal */}
                    {activeModal === 'weight' && (
                        <form onSubmit={handleWeightSubmit} className="space-y-5">
                            <div>
                                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">{t.cow}</label>
                                <select 
                                    className={inputClass}
                                    value={weightForm.cowId}
                                    onChange={e => setWeightForm({...weightForm, cowId: e.target.value})}
                                >
                                    {cows.map(c => <option key={c.id} value={c.id}>{c.name} ({c.tagNumber})</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">New {t.weight} (kg)</label>
                                <input 
                                    type="number" 
                                    required
                                    className={inputClass}
                                    value={weightForm.weight}
                                    onChange={e => setWeightForm({...weightForm, weight: e.target.value})}
                                />
                            </div>
                            <button type="submit" className="w-full py-3 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 shadow-lg shadow-green-600/20 transition-all">{t.save}</button>
                        </form>
                    )}

                    {/* Medical Modal */}
                    {activeModal === 'medical' && (
                        <form onSubmit={handleMedicalSubmit} className="space-y-5">
                            <div>
                                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">{t.cow}</label>
                                <select 
                                    className={inputClass}
                                    value={medicalForm.cowId}
                                    onChange={e => setMedicalForm({...medicalForm, cowId: e.target.value})}
                                >
                                    {cows.map(c => <option key={c.id} value={c.id}>{c.name} ({c.tagNumber})</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">{t.type}</label>
                                <select 
                                    className={inputClass}
                                    value={medicalForm.type}
                                    onChange={e => setMedicalForm({...medicalForm, type: e.target.value})}
                                >
                                    <option value="checkup">{t.checkup}</option>
                                    <option value="vaccine">{t.vaccine}</option>
                                    <option value="treatment">{t.treatment}</option>
                                    <option value="illness">{t.illness}</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">{t.description}</label>
                                <input 
                                    type="text" 
                                    required
                                    className={inputClass}
                                    value={medicalForm.description}
                                    onChange={e => setMedicalForm({...medicalForm, description: e.target.value})}
                                />
                            </div>
                             <div>
                                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">{t.vet}</label>
                                <input 
                                    type="text" 
                                    className={inputClass}
                                    value={medicalForm.vet}
                                    onChange={e => setMedicalForm({...medicalForm, vet: e.target.value})}
                                />
                            </div>
                             <div>
                                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">{t.cost}</label>
                                <input 
                                    type="number" 
                                    className={inputClass}
                                    value={medicalForm.cost}
                                    onChange={e => setMedicalForm({...medicalForm, cost: e.target.value})}
                                />
                            </div>
                            <button type="submit" className="w-full py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 shadow-lg shadow-red-600/20 transition-all">{t.save}</button>
                        </form>
                    )}

                    {/* Expense Modal */}
                    {activeModal === 'expense' && (
                        <form onSubmit={handleExpenseSubmit} className="space-y-5">
                            <div>
                                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">{t.date}</label>
                                <input 
                                    type="date"
                                    required
                                    className={inputClass}
                                    value={expenseForm.date}
                                    onChange={e => setExpenseForm({...expenseForm, date: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">{t.category}</label>
                                <select 
                                    className={inputClass}
                                    value={expenseForm.category}
                                    onChange={e => setExpenseForm({...expenseForm, category: e.target.value})}
                                >
                                    <option value="feed">{t.feed}</option>
                                    <option value="medical">{t.medical}</option>
                                    <option value="maintenance">{t.maintenance}</option>
                                    <option value="transport">{t.transport}</option>
                                    <option value="other">{t.other}</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">{t.amount}</label>
                                <input 
                                    type="number" 
                                    required
                                    className={inputClass}
                                    value={expenseForm.amount}
                                    onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">{t.description}</label>
                                <input 
                                    type="text" 
                                    required
                                    className={inputClass}
                                    value={expenseForm.description}
                                    onChange={e => setExpenseForm({...expenseForm, description: e.target.value})}
                                />
                            </div>
                            <button type="submit" className="w-full py-3 bg-purple-600 text-white font-bold rounded-xl hover:bg-purple-700 shadow-lg shadow-purple-600/20 transition-all">{t.save}</button>
                        </form>
                    )}
                </div>
             </div>
        </div>
      )}
    </div>
  );
};