import React, { useState } from 'react';
import { User, UserRole, Language } from '../types';
import { TRANSLATIONS } from '../constants';
import { Users, Plus, Trash2, Shield, User as UserIcon, X, CheckSquare, Loader, Edit, AlertTriangle } from 'lucide-react';
import { ConfirmationModal } from './ConfirmationModal';

interface UserManagementProps {
  users: User[];
  onAddUser: (user: Omit<User, 'id'>) => void;
  onUpdateUser: (user: User) => void;
  onDeleteUser: (id: string) => void;
  onApproveUser: (id: string, approved: boolean) => void;
  lang: Language;
  currentUserId: string;
}

export const UserManagement: React.FC<UserManagementProps> = ({ 
  users, 
  onAddUser, 
  onUpdateUser,
  onDeleteUser, 
  onApproveUser,
  lang, 
  currentUserId 
}) => {
  const t = TRANSLATIONS[lang];
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    name: '',
    role: UserRole.WORKER,
    permissions: {
      canManageCattle: false,
      canManageHealth: false,
      canManageExpenses: false
    },
    approved: true
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.username) return;

    // If role is ADMIN, force all permissions
    const finalPermissions = formData.role === UserRole.ADMIN ? {
      canManageCattle: true,
      canManageHealth: true,
      canManageExpenses: true
    } : formData.permissions;

    if (editingUser) {
      onUpdateUser({ ...editingUser, ...formData, permissions: finalPermissions });
    } else {
      if (!formData.password) return;
      onAddUser({ ...formData, permissions: finalPermissions });
    }
    
    handleCloseForm();
  };

  const handleCloseForm = () => {
    setFormData({ 
      username: '', 
      password: '', 
      name: '', 
      role: UserRole.WORKER,
      permissions: {
        canManageCattle: false,
        canManageHealth: false,
        canManageExpenses: false
      },
      approved: true
    });
    setEditingUser(null);
    setIsFormOpen(false);
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setFormData({
      username: user.username,
      password: user.password || '',
      name: user.name,
      role: user.role,
      permissions: user.permissions,
      approved: user.approved
    });
    setIsFormOpen(true);
  };

  const togglePermission = (key: keyof typeof formData.permissions) => {
    setFormData(prev => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [key]: !prev.permissions[key]
      }
    }));
  };

  // Common input class
  const inputClass = "w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none";

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Users className="w-6 h-6 text-blue-600" />
          {t.userManagement}
        </h2>
        <button 
          onClick={() => setIsFormOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span>{t.addUser}</span>
        </button>
      </div>

      {/* Add/Edit User Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl animate-scale-in overflow-hidden border border-gray-200 dark:border-gray-700 max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/50">
              <h3 className="font-bold text-xl text-gray-900 dark:text-white">{editingUser ? t.edit : t.newEntry}</h3>
              <button onClick={handleCloseForm} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">{t.username}</label>
                <input 
                  type="text" 
                  value={formData.username}
                  onChange={e => setFormData({...formData, username: e.target.value})}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">{t.password}</label>
                <input 
                  type="text" 
                  value={formData.password}
                  onChange={e => setFormData({...formData, password: e.target.value})}
                  className={inputClass}
                  required={!editingUser}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">{t.name}</label>
                <input 
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">{t.role}</label>
                <select
                  value={formData.role}
                  onChange={e => setFormData({...formData, role: e.target.value as UserRole})}
                  className={inputClass}
                >
                  <option value={UserRole.WORKER}>{t.worker}</option>
                  <option value={UserRole.ADMIN}>{t.admin}</option>
                </select>
              </div>

              {/* Permissions Section - Only show if not ADMIN */}
              {formData.role !== UserRole.ADMIN && (
                <div className="md:col-span-2 bg-gray-50 dark:bg-gray-700/50 p-5 rounded-xl border border-gray-200 dark:border-gray-700">
                  <h4 className="font-bold text-sm text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-blue-500" />
                    {t.permissions}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <label className="flex items-center space-x-3 cursor-pointer rtl:space-x-reverse group">
                      <div className="relative flex items-center">
                        <input 
                          type="checkbox" 
                          checked={formData.permissions.canManageCattle}
                          onChange={() => togglePermission('canManageCattle')}
                          className="w-5 h-5 text-blue-600 rounded-lg focus:ring-blue-500 border-gray-300 dark:border-gray-600 dark:bg-gray-700 transition-all cursor-pointer" 
                        />
                      </div>
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-blue-600 transition-colors">{t.permCattle}</span>
                    </label>
                    <label className="flex items-center space-x-3 cursor-pointer rtl:space-x-reverse group">
                      <div className="relative flex items-center">
                        <input 
                          type="checkbox" 
                          checked={formData.permissions.canManageHealth}
                          onChange={() => togglePermission('canManageHealth')}
                          className="w-5 h-5 text-blue-600 rounded-lg focus:ring-blue-500 border-gray-300 dark:border-gray-600 dark:bg-gray-700 transition-all cursor-pointer" 
                        />
                      </div>
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-blue-600 transition-colors">{t.permHealth}</span>
                    </label>
                    <label className="flex items-center space-x-3 cursor-pointer rtl:space-x-reverse group">
                      <div className="relative flex items-center">
                        <input 
                          type="checkbox" 
                          checked={formData.permissions.canManageExpenses}
                          onChange={() => togglePermission('canManageExpenses')}
                          className="w-5 h-5 text-blue-600 rounded-lg focus:ring-blue-500 border-gray-300 dark:border-gray-600 dark:bg-gray-700 transition-all cursor-pointer" 
                        />
                      </div>
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-blue-600 transition-colors">{t.permExpenses}</span>
                    </label>
                  </div>
                </div>
              )}

              <div className="md:col-span-2 flex justify-end gap-3 mt-4">
                <button 
                  type="button" 
                  onClick={handleCloseForm}
                  className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                >
                  {t.cancel}
                </button>
                <button 
                  type="submit"
                  className="px-8 py-2 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-600/20 transition-all"
                >
                  {editingUser ? t.update : t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Users List */}
      <div className="grid grid-cols-1 gap-4">
        {users.map(user => (
          <div key={user.id} className="bg-white dark:bg-gray-800 p-5 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold flex-shrink-0 ${
                user.role === UserRole.ADMIN 
                  ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400' 
                  : 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400'
              }`}>
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-lg text-gray-900 dark:text-white truncate">{user.name}</h3>
                  {user.role === UserRole.ADMIN ? (
                    <span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 text-[10px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1">
                      <Shield className="w-3 h-3" /> {t.admin}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 text-[10px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1">
                      <UserIcon className="w-3 h-3" /> {t.worker}
                    </span>
                  )}
                  {user.id === currentUserId && (
                    <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[10px] font-bold rounded-full uppercase tracking-wider">
                      Vous
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 truncate">@{user.username}</p>
                
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  {/* Approval Status */}
                  {user.approved ? (
                    <span className="text-[11px] font-medium text-green-600 dark:text-green-400 flex items-center gap-1">
                      <CheckSquare className="w-3.5 h-3.5" /> {t.approved}
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-yellow-600 dark:text-yellow-400 flex items-center gap-1">
                      <Loader className="w-3.5 h-3.5 animate-spin" /> {t.pending}
                    </span>
                  )}

                  {/* Permissions */}
                  {user.role === UserRole.WORKER && (
                    <div className="flex gap-1.5">
                      {user.permissions.canManageCattle && <span className="text-[10px] bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded font-medium">Bétail</span>}
                      {user.permissions.canManageHealth && <span className="text-[10px] bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded font-medium">Santé</span>}
                      {user.permissions.canManageExpenses && <span className="text-[10px] bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded font-medium">Dépenses</span>}
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2 sm:border-l sm:dark:border-gray-700 sm:pl-4">
              {user.id !== currentUserId ? (
                <>
                  {!user.approved && (
                    <button 
                      onClick={() => onApproveUser(user.id, true)}
                      className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors"
                    >
                      <CheckSquare className="w-4 h-4" />
                      <span className="hidden sm:inline">Approuver</span>
                    </button>
                  )}
                  <button 
                    onClick={() => handleEdit(user)}
                    className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors border border-transparent hover:border-blue-100 dark:hover:border-blue-900/30"
                    title={t.edit}
                  >
                    <Edit className="w-5 h-5" />
                    <span className="sm:hidden lg:inline">Modifier</span>
                  </button>
                  <button 
                    onClick={() => setDeleteConfirmId(user.id)}
                    className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors border border-transparent hover:border-red-100 dark:hover:border-red-900/30"
                    title={t.delete}
                  >
                    <Trash2 className="w-5 h-5" />
                    <span className="sm:hidden lg:inline">Supprimer</span>
                  </button>
                </>
              ) : (
                <div className="px-3 py-2 text-xs font-medium text-gray-400 italic">
                  Compte actuel
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <ConfirmationModal
        isOpen={!!deleteConfirmId}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={() => deleteConfirmId && onDeleteUser(deleteConfirmId)}
        title={t.delete}
        message={t.confirmDelete}
        lang={lang}
      />
    </div>
  );
};