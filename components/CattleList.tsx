import React, { useState } from 'react';
import { Cow, Language } from '../types';
import { TRANSLATIONS } from '../constants';
import { Search, Plus, Filter, X, Edit2, Trash2, Camera, Image as ImageIcon, AlertTriangle } from 'lucide-react';
import { ConfirmationModal } from './ConfirmationModal';

interface CattleListProps {
  cows: Cow[];
  lang: Language;
  canEdit: boolean;
  onAddCow: (cow: Omit<Cow, 'id' | 'medicalHistory' | 'weightHistory'>) => void;
  onEditCow: (cow: Cow) => void;
  onDeleteCow: (id: string) => void;
}

export const CattleList: React.FC<CattleListProps> = ({ cows, lang, canEdit, onAddCow, onEditCow, onDeleteCow }) => {
  const t = TRANSLATIONS[lang];
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCow, setEditingCow] = useState<Cow | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  
  // Form State
  const [formData, setFormData] = useState({
    name: '',
    tagNumber: '',
    birthDate: '',
    purchaseDate: '',
    purchaseWeight: '',
    currentWeight: '',
    breed: '',
    origin: '',
    status: 'active' as Cow['status'],
    notes: '',
    image: ''
  });

  const resetForm = () => {
    setFormData({
        name: '',
        tagNumber: '',
        birthDate: new Date().toISOString().slice(0, 10),
        purchaseDate: new Date().toISOString().slice(0, 10),
        purchaseWeight: '',
        currentWeight: '',
        breed: '',
        origin: '',
        status: 'active',
        notes: '',
        image: ''
    });
    setEditingCow(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cow: Cow) => {
    setEditingCow(cow);
    setFormData({
        name: cow.name,
        tagNumber: cow.tagNumber,
        birthDate: cow.birthDate,
        purchaseDate: cow.purchaseDate,
        purchaseWeight: cow.purchaseWeight.toString(),
        currentWeight: cow.currentWeight.toString(),
        breed: cow.breed,
        origin: cow.origin,
        status: cow.status,
        notes: cow.notes,
        image: cow.image || ''
    });
    setIsModalOpen(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
            setFormData({ ...formData, image: dataUrl });
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const commonData = {
        name: formData.name,
        tagNumber: formData.tagNumber,
        birthDate: formData.birthDate,
        purchaseDate: formData.purchaseDate,
        purchaseWeight: parseFloat(formData.purchaseWeight) || 0,
        currentWeight: parseFloat(formData.currentWeight) || 0,
        breed: formData.breed,
        origin: formData.origin,
        status: formData.status,
        notes: formData.notes,
        image: formData.image || `https://picsum.photos/400/300?random=${Date.now()}`
    };

    if (editingCow) {
        onEditCow({
            ...editingCow,
            ...commonData
        });
    } else {
        onAddCow(commonData);
    }
    setIsModalOpen(false);
    resetForm();
  };


  const filteredCows = cows.filter(cow => {
    const matchesSearch = cow.tagNumber.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          cow.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || cow.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'sick': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      case 'sold': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  const getStatusLabel = (status: string) => {
    return (t as any)[status] || status;
  }

  // Common input class
  const inputClass = "w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none";

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-col lg:flex-row justify-between gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 rtl:left-auto rtl:right-3" />
          <input
            type="text"
            placeholder={t.search}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 rtl:pl-4 rtl:pr-10 py-3 border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent shadow-sm transition-all"
          />
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1 sm:flex-none">
            <select 
              className="w-full sm:w-48 appearance-none pl-4 pr-10 py-3 border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:ring-2 focus:ring-green-500 outline-none cursor-pointer"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">{t.status}: All</option>
              <option value="active">{t.active}</option>
              <option value="sick">{t.sick}</option>
              <option value="sold">{t.sold}</option>
            </select>
            <Filter className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
          {canEdit && (
            <button 
              onClick={handleOpenAdd}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all shadow-lg shadow-green-600/20 font-bold"
            >
              <Plus className="w-5 h-5" />
              <span className="hidden sm:inline">{t.addCow}</span>
            </button>
          )}
        </div>
      </div>

      {/* Grid List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredCows.map(cow => (
          <div key={cow.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow relative group">
            <div className="h-48 overflow-hidden bg-gray-200 relative">
               <img src={cow.image} alt={cow.name} className="w-full h-full object-cover" />
               <div className="absolute top-2 right-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
                 {cow.breed}
               </div>
               {canEdit && (
                 <div className="absolute top-2 left-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => handleOpenEdit(cow)}
                      className="p-1.5 bg-white text-blue-600 rounded-full shadow hover:bg-blue-50"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => setDeleteConfirmId(cow.id)}
                      className="p-1.5 bg-white text-red-600 rounded-full shadow hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                 </div>
               )}
            </div>
            <div className="p-5">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-bold text-xl text-gray-900 dark:text-white tracking-tight">{cow.name}</h3>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{cow.tagNumber}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${getStatusColor(cow.status)}`}>
                  {getStatusLabel(cow.status)}
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-gray-50 dark:bg-gray-700/30 p-3 rounded-xl border border-gray-100 dark:border-gray-700">
                  <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1">{t.weight}</p>
                  <p className="font-bold text-gray-900 dark:text-white">{cow.currentWeight} <span className="text-xs font-normal text-gray-500">kg</span></p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/30 p-3 rounded-xl border border-gray-100 dark:border-gray-700">
                  <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1">{t.age}</p>
                  <p className="font-bold text-gray-900 dark:text-white">
                    {Math.floor((new Date().getTime() - new Date(cow.birthDate).getTime()) / (1000 * 60 * 60 * 24 * 30))} <span className="text-xs font-normal text-gray-500">m</span>
                  </p>
                </div>
              </div>

              <button className="w-full py-3 text-center bg-gray-50 dark:bg-gray-800 text-green-600 dark:text-green-400 font-bold text-sm hover:bg-green-600 hover:text-white dark:hover:bg-green-600 dark:hover:text-white border border-green-100 dark:border-green-900/30 rounded-xl transition-all">
                {t.viewDetails}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-700">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                        {editingCow ? t.editCow : t.addCow}
                    </h2>
                    <button onClick={() => setIsModalOpen(false)} className="text-gray-500 hover:text-gray-700">
                        <X className="w-6 h-6" />
                    </button>
                </div>
                <form onSubmit={handleSubmit} className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.name}</label>
                        <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className={inputClass} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.tag}</label>
                        <input required type="text" value={formData.tagNumber} onChange={e => setFormData({...formData, tagNumber: e.target.value})} className={inputClass} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.breed}</label>
                        <input required type="text" value={formData.breed} onChange={e => setFormData({...formData, breed: e.target.value})} className={inputClass} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.status}</label>
                        <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value as any})} className={inputClass}>
                            <option value="active">{t.active}</option>
                            <option value="sick">{t.sick}</option>
                            <option value="sold">{t.sold}</option>
                            <option value="deceased">{t.deceased}</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.birthDate}</label>
                        <input required type="date" value={formData.birthDate} onChange={e => setFormData({...formData, birthDate: e.target.value})} className={inputClass} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.currentWeight} (kg)</label>
                        <input required type="number" value={formData.currentWeight} onChange={e => setFormData({...formData, currentWeight: e.target.value})} className={inputClass} />
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.purchaseDate}</label>
                        <input type="date" value={formData.purchaseDate} onChange={e => setFormData({...formData, purchaseDate: e.target.value})} className={inputClass} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.purchaseWeight} (kg)</label>
                        <input type="number" value={formData.purchaseWeight} onChange={e => setFormData({...formData, purchaseWeight: e.target.value})} className={inputClass} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.origin}</label>
                        <input type="text" value={formData.origin} onChange={e => setFormData({...formData, origin: e.target.value})} className={inputClass} />
                    </div>
                    
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.image}</label>
                      <div className="flex items-center gap-4">
                        <div className="relative flex-1">
                          <input 
                            type="file" 
                            accept="image/*" 
                            capture="environment"
                            onChange={handleImageChange}
                            className="hidden" 
                            id="imageUpload"
                          />
                          <label 
                            htmlFor="imageUpload" 
                            className="flex items-center justify-center gap-2 w-full px-4 py-3 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                          >
                            <Camera className="w-5 h-5 text-gray-500" />
                            <span className="text-gray-500 font-medium">Capture or Upload Photo</span>
                          </label>
                        </div>
                        {formData.image && (
                          <div className="w-16 h-16 rounded-lg overflow-hidden border border-gray-200">
                            <img src={formData.image} alt="Preview" className="w-full h-full object-cover" />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.notes}</label>
                        <textarea rows={3} value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className={inputClass}></textarea>
                    </div>

                    <div className="md:col-span-2 flex justify-end gap-3 mt-4">
                        <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                            {t.cancel}
                        </button>
                        <button type="submit" className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
                            {editingCow ? t.update : t.save}
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={!!deleteConfirmId}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={() => deleteConfirmId && onDeleteCow(deleteConfirmId)}
        title={t.delete}
        message={t.confirmDelete}
        lang={lang}
      />
    </div>
  );
};