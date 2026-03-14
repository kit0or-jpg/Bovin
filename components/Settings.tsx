import React, { useState } from 'react';
import { Language, UserRole } from '../types';
import { TRANSLATIONS } from '../constants';
import { Settings as SettingsIcon, Download, Upload, FileJson, AlertCircle, Trash2, AlertTriangle } from 'lucide-react';
import { ConfirmationModal } from './ConfirmationModal';

interface SettingsProps {
  lang: Language;
  onDataLoaded: (data: any) => void;
  onResetDatabase: () => void;
  currentData: any;
  userRole: UserRole;
}

export const Settings: React.FC<SettingsProps> = ({ lang, onDataLoaded, onResetDatabase, currentData, userRole }) => {
  const t = TRANSLATIONS[lang];
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  const handleReset = async () => {
    try {
      await onResetDatabase();
      setMessage({ type: 'success', text: 'Database reset successfully!' });
    } catch (e) {
      setMessage({ type: 'error', text: 'Failed to reset database.' });
    }
  };

  const handleExport = () => {
    try {
      const dataStr = JSON.stringify(currentData, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `bovinetrack_backup_${new Date().toISOString().slice(0,10)}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
      setMessage({ type: 'success', text: 'Data exported successfully!' });
    } catch (e) {
      console.error(e);
      setMessage({ type: 'error', text: 'Failed to export data.' });
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files.length > 0) {
        fileReader.readAsText(e.target.files[0], "UTF-8");
        fileReader.onload = (event) => {
            try {
                if (event.target?.result) {
                    const parsedData = JSON.parse(event.target.result as string);
                    onDataLoaded(parsedData);
                    setMessage({ type: 'success', text: 'Data imported successfully!' });
                }
            } catch (err) {
                setMessage({ type: 'error', text: 'Invalid JSON file.' });
            }
        };
    }
  };

  if (userRole !== UserRole.ADMIN) {
    return (
      <div className="p-8 text-center text-gray-500">
        <SettingsIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>Access Restricted</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
       <div className="flex items-center gap-3 mb-6">
        <SettingsIcon className="w-8 h-8 text-gray-700 dark:text-gray-300" />
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t.settings}</h2>
      </div>

      {/* Data Management Card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-700/50">
           <div className="flex items-center gap-3">
             <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
               <FileJson className="w-6 h-6" />
             </div>
             <div>
               <h3 className="font-bold text-gray-900 dark:text-white">Data Management</h3>
               <p className="text-sm text-gray-500">Import/Export your farm data and images.</p>
             </div>
           </div>
        </div>

        <div className="p-6">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Export Section */}
              <div className="p-6 bg-gray-50 dark:bg-gray-700/30 rounded-lg border border-gray-200 dark:border-gray-700 flex flex-col items-center text-center">
                 <Download className="w-10 h-10 text-gray-400 mb-3" />
                 <h4 className="font-semibold text-gray-800 dark:text-white mb-2">Export Data</h4>
                 <p className="text-sm text-gray-500 mb-4">Download a backup of all animals, expenses, and settings (including images).</p>
                 <button 
                   onClick={handleExport}
                   className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors w-full justify-center"
                 >
                   <Download className="w-4 h-4" />
                   Download Backup
                 </button>
              </div>

              {/* Import Section */}
              <div className="p-6 bg-gray-50 dark:bg-gray-700/30 rounded-lg border border-gray-200 dark:border-gray-700 flex flex-col items-center text-center">
                 <Upload className="w-10 h-10 text-gray-400 mb-3" />
                 <h4 className="font-semibold text-gray-800 dark:text-white mb-2">Import Data</h4>
                 <p className="text-sm text-gray-500 mb-4">Restore data from a previously downloaded backup file.</p>
                 <label className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors w-full justify-center cursor-pointer">
                   <Upload className="w-4 h-4" />
                   Select File
                   <input type="file" accept=".json" onChange={handleImport} className="hidden" />
                 </label>
              </div>
           </div>

           <div className="mt-6 flex items-start gap-3 p-4 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-200 rounded-lg text-sm">
             <AlertCircle className="w-5 h-5 flex-shrink-0" />
             <p>
               <strong>Note:</strong> Les données sont sauvegardées en temps réel dans Firebase Firestore. Vous pouvez exporter des sauvegardes manuelles pour vos archives personnelles.
             </p>
           </div>

           {message && (
             <div className={`mt-4 p-3 rounded-lg text-sm text-center ${message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
               {message.text}
             </div>
           )}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-red-100 dark:border-red-900/30 overflow-hidden">
        <div className="p-6 border-b border-red-100 dark:border-red-900/30 flex justify-between items-center bg-red-50 dark:bg-red-900/10">
           <div className="flex items-center gap-3">
             <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg text-red-600 dark:text-red-400">
               <AlertCircle className="w-6 h-6" />
             </div>
             <div>
               <h3 className="font-bold text-red-900 dark:text-red-400">Danger Zone</h3>
               <p className="text-sm text-red-600 dark:text-red-500/70">Irreversible actions for your farm data.</p>
             </div>
           </div>
        </div>
        <div className="p-6">
           <div className="flex flex-col md:flex-row items-center justify-between gap-4">
             <div>
               <h4 className="font-semibold text-gray-800 dark:text-white">Reset Database</h4>
               <p className="text-sm text-gray-500">Delete all animals, expenses, and other users. This action cannot be undone.</p>
             </div>
             <button 
               onClick={() => setIsResetModalOpen(true)}
               className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors whitespace-nowrap"
             >
               Reset Everything
             </button>
           </div>
        </div>
      </div>
    </div>
  );
};