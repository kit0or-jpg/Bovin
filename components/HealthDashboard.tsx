import React, { useState } from 'react';
import { Cow, MedicalRecord, Language } from '../types';
import { TRANSLATIONS } from '../constants';
import { HeartPulse, AlertCircle, Plus, Calendar, Activity, Syringe, ClipboardList, X, Trash2, AlertTriangle, Edit2 } from 'lucide-react';
import { ConfirmationModal } from './ConfirmationModal';

interface HealthDashboardProps {
  cows: Cow[];
  onAddRecord: (cowId: string, record: Omit<MedicalRecord, 'id'>) => void;
  onUpdateRecord: (cowId: string, record: MedicalRecord) => void;
  onDeleteRecord: (cowId: string, recordId: string) => void;
  lang: Language;
  canEdit: boolean;
}

export const HealthDashboard: React.FC<HealthDashboardProps> = ({ cows, onAddRecord, onUpdateRecord, onDeleteRecord, lang, canEdit }) => {
  const t = TRANSLATIONS[lang];
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedCowId, setSelectedCowId] = useState(cows[0]?.id || '');
  const [deleteConfirm, setDeleteConfirm] = useState<{cowId: string, recordId: string} | null>(null);
  const [editingRecord, setEditingRecord] = useState<{cowId: string, record: MedicalRecord} | null>(null);
  
  // Sync selectedCowId when cows load
  React.useEffect(() => {
    if (!selectedCowId && cows.length > 0) {
      setSelectedCowId(cows[0].id);
    }
  }, [cows, selectedCowId]);

  // Form State
  const [newRecord, setNewRecord] = useState({
    date: new Date().toISOString().slice(0, 10),
    type: 'checkup' as MedicalRecord['type'],
    description: '',
    cost: '',
    veterinarian: '',
    nextDueDate: ''
  });

  const resetForm = () => {
    setNewRecord({
      date: new Date().toISOString().slice(0, 10),
      type: 'checkup',
      description: '',
      cost: '',
      veterinarian: '',
      nextDueDate: ''
    });
    setEditingRecord(null);
    setIsFormOpen(false);
  };

  const handleEdit = (cowId: string, record: MedicalRecord) => {
    setSelectedCowId(cowId);
    setEditingRecord({ cowId, record });
    setNewRecord({
      date: record.date,
      type: record.type,
      description: record.description,
      cost: record.cost.toString(),
      veterinarian: record.veterinarian,
      nextDueDate: record.nextDueDate || ''
    });
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCowId || !newRecord.description) return;

    if (editingRecord) {
      onUpdateRecord(selectedCowId, {
        ...editingRecord.record,
        date: newRecord.date,
        type: newRecord.type,
        description: newRecord.description,
        cost: parseFloat(newRecord.cost) || 0,
        veterinarian: newRecord.veterinarian,
        nextDueDate: newRecord.nextDueDate || undefined
      });
    } else {
      onAddRecord(selectedCowId, {
        date: newRecord.date,
        type: newRecord.type,
        description: newRecord.description,
        cost: parseFloat(newRecord.cost) || 0,
        veterinarian: newRecord.veterinarian,
        nextDueDate: newRecord.nextDueDate || undefined
      });
    }

    resetForm();
  };

  // Get alerts (upcoming dates)
  const today = new Date().toISOString().slice(0, 10);
  const alerts = cows.flatMap(cow => 
    cow.medicalHistory
      .filter(m => m.nextDueDate && m.nextDueDate >= today)
      .map(m => ({ cow, record: m }))
  ).sort((a, b) => (a.record.nextDueDate! > b.record.nextDueDate! ? 1 : -1));

  // Flatten history
  const history = cows.flatMap(cow => 
    cow.medicalHistory.map(m => ({ cow, record: m }))
  ).sort((a, b) => new Date(b.record.date).getTime() - new Date(a.record.date).getTime());

  const getTypeLabel = (type: string) => (t as any)[type] || type;

  // Common input class
  const inputClass = "w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none";

  return (
    <div className="space-y-6">
       <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <HeartPulse className="w-6 h-6 text-red-500" />
          {t.health}
        </h2>
        {canEdit && (
          <button 
            onClick={() => setIsFormOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span>{t.addRecord}</span>
          </button>
        )}
      </div>

      {/* Alerts and History Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Alerts Sidebar */}
        <div className="lg:col-span-1 space-y-4">
           <div className="flex items-center justify-between mb-2">
             <h3 className="text-lg font-bold flex items-center gap-2 text-gray-900 dark:text-white">
               <AlertCircle className="w-5 h-5 text-orange-500" />
               {t.alerts}
             </h3>
             <span className="px-2 py-0.5 bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 text-[10px] font-black rounded-full uppercase tracking-wider">
               {alerts.length}
             </span>
           </div>
           
           <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
             <div className="p-1 space-y-1 max-h-[400px] overflow-y-auto custom-scrollbar">
               {alerts.length === 0 ? (
                 <div className="py-12 text-center">
                   <div className="w-12 h-12 bg-gray-50 dark:bg-gray-700/50 rounded-full flex items-center justify-center mx-auto mb-3 text-gray-300 dark:text-gray-600">
                     <HeartPulse className="w-6 h-6" />
                   </div>
                   <p className="text-gray-400 dark:text-gray-500 text-sm italic">{t.noAlerts}</p>
                 </div>
               ) : (
                 alerts.map((item, idx) => (
                   <div key={idx} className="p-4 rounded-xl hover:bg-orange-50/50 dark:hover:bg-orange-900/10 transition-colors border border-transparent hover:border-orange-100 dark:hover:border-orange-900/20 group">
                     <div className="flex justify-between items-start mb-1">
                       <h4 className="font-black text-gray-900 dark:text-white truncate pr-2">{item.cow.name}</h4>
                       <span className="text-[10px] font-black text-orange-600 dark:text-orange-400 whitespace-nowrap bg-orange-100 dark:bg-orange-900/30 px-2 py-0.5 rounded-full">
                         {item.record.nextDueDate}
                       </span>
                     </div>
                     <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mb-2">{item.record.description}</p>
                     <div className="flex items-center justify-between">
                       <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{getTypeLabel(item.record.type)}</span>
                       <button 
                        onClick={() => handleEdit(item.cow.id, item.record)}
                        className="text-orange-500 hover:text-orange-600 text-[10px] font-black uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity"
                       >
                         {t.edit}
                       </button>
                     </div>
                   </div>
                 ))
               )}
             </div>
           </div>
        </div>

        {/* History Table */}
        <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t.medicalHistory}</h3>
            </div>
            
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left rtl:text-right">
                        <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400">
                            <tr>
                                <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px]">{t.date}</th>
                                <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px]">{t.cow}</th>
                                <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] hidden sm:table-cell">{t.description}</th>
                                <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] text-right rtl:text-left">{t.cost}</th>
                                {canEdit && <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] text-right">{t.actions}</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                            {history.map((item, idx) => (
                                <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors group">
                                    <td className="px-6 py-4 text-gray-900 dark:text-white whitespace-nowrap font-medium">{item.record.date}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                      <div className="flex flex-col">
                                        <span className="font-bold text-gray-900 dark:text-white">{item.cow.name}</span>
                                        <span className="text-[10px] text-gray-400 uppercase tracking-wider">{getTypeLabel(item.record.type)}</span>
                                      </div>
                                    </td>
                                    <td className="px-6 py-4 text-gray-600 dark:text-gray-400 hidden sm:table-cell max-w-xs truncate">
                                        {item.record.description}
                                    </td>
                                    <td className="px-6 py-4 text-right rtl:text-left font-bold text-gray-900 dark:text-white whitespace-nowrap">
                                      {item.record.cost > 0 ? item.record.cost.toFixed(2) + ' €' : '-'}
                                    </td>
                                    {canEdit && (
                                      <td className="px-6 py-4 text-right">
                                        <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                          <button 
                                            onClick={() => handleEdit(item.cow.id, item.record)}
                                            className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                                          >
                                            <Edit2 className="w-4 h-4" />
                                          </button>
                                          <button 
                                            onClick={() => setDeleteConfirm({ cowId: item.cow.id, recordId: item.record.id })}
                                            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                          >
                                            <Trash2 className="w-4 h-4" />
                                          </button>
                                        </div>
                                      </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
      </div>

      <ConfirmationModal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={() => deleteConfirm && onDeleteRecord(deleteConfirm.cowId, deleteConfirm.recordId)}
        title={t.delete}
        message={t.confirmDelete}
        lang={lang}
      />
    </div>
  );
};