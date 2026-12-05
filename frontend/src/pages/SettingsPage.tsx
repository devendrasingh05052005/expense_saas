import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Settings as SettingsIcon,
  Sun,
  Moon,
  Sparkles,
  Save,
  Building2,
  User,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  AlertTriangle
} from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api/client';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export const SettingsPage: React.FC = () => {
  const { currentGroup, refreshGroups, deleteGroup } = useGroup();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { success, error } = useToast();
  const navigate = useNavigate();

  const [groupName, setGroupName] = useState(currentGroup?.name || '');
  const [description, setDescription] = useState(currentGroup?.description || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isAdmin = currentGroup?.user_role === 'admin' || currentGroup?.user_role === 'co-admin';
  const isPrimaryAdmin = currentGroup?.user_role === 'admin';

  useEffect(() => {
    setGroupName(currentGroup?.name || '');
    setDescription(currentGroup?.description || '');
  }, [currentGroup?.id, currentGroup?.name, currentGroup?.description]);

  const handleDeleteGroup = async () => {
    if (!currentGroup) return;
    setIsDeleting(true);
    const deletedName = currentGroup.name;
    try {
      await deleteGroup(currentGroup.id);
      setIsDeleteOpen(false);
      success(`Group "${deletedName}" deleted successfully.`);
      navigate('/');
    } catch (err: any) {
      error(err.message || 'Failed to delete group.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentGroup) return;

    setIsSaving(true);
    try {
      await api.updateGroup(currentGroup.id, {
        name: groupName.trim(),
        description: description.trim() || undefined,
      });
      success('Group settings updated.');
      refreshGroups();
    } catch (err: any) {
      error(err.message || 'Failed to update group.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSeedDemo = async () => {
    setIsSeeding(true);
    try {
      const res = await api.seedDemo();
      success(res.message);
      refreshGroups();
      window.dispatchEvent(new CustomEvent('expense-updated'));
      window.dispatchEvent(new CustomEvent('fund-updated'));
    } catch (err: any) {
      error(err.message || 'Failed to seed demo data.');
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          Workspace Settings
        </h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Manage workspace configuration, theme preferences, and account info.
        </p>
      </div>

      {/* Group Configuration Card */}
      <div className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card p-6 shadow-xs">
        <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-gray-100 dark:border-dark-border">
          <Building2 className="w-5 h-5 text-brand-600 dark:text-brand-400" />
          <div>
            <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
              Group Information
            </h3>
            <p className="text-xs text-gray-400">
              Update group details visible to all roommates
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveGroup} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
              Group Name
            </label>
            <Input
              disabled={!isAdmin}
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
              Description
            </label>
            <Input
              disabled={!isAdmin}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
              Currency
            </label>
            <div className="text-xs text-gray-500 bg-gray-50 dark:bg-dark-surface p-2.5 rounded-xl border border-gray-200 dark:border-dark-border font-mono">
              INR - Indian Rupee (₹)
            </div>
          </div>

          {isAdmin && (
            <div className="pt-2 flex justify-end">
              <Button type="submit" isLoading={isSaving} leftIcon={<Save className="w-4 h-4" />}>
                Save Group Settings
              </Button>
            </div>
          )}
        </form>
      </div>

      {/* Appearance Card */}
      <div className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Moon className="w-5 h-5 text-indigo-400" />
            ) : (
              <Sun className="w-5 h-5 text-amber-500" />
            )}
            <div>
              <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
                Appearance & Theme
              </h3>
              <p className="text-xs text-gray-400">
                Current theme is {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </p>
            </div>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={toggleTheme}
            leftIcon={theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          >
            Switch to {theme === 'dark' ? 'Light' : 'Dark'}
          </Button>
        </div>
      </div>

      {/* Account Info Card */}
      <div className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card p-6 shadow-xs">
        <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-gray-100 dark:border-dark-border">
          <User className="w-5 h-5 text-indigo-500" />
          <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
            User Account Details
          </h3>
        </div>

        <div className="space-y-3 text-xs">
          <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-dark-border">
            <span className="text-gray-500">Full Name:</span>
            <span className="font-semibold text-gray-900 dark:text-white">{user?.full_name}</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-dark-border">
            <span className="text-gray-500">Email Address:</span>
            <span className="font-semibold text-gray-900 dark:text-white">{user?.email}</span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-gray-500">Verification Status:</span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" /> Email Verified
            </span>
          </div>
        </div>
      </div>

      {/* Danger Zone Card (Group Admin Only) */}
      {isPrimaryAdmin && currentGroup && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-rose-900 dark:text-rose-200">
                  Danger Zone — Delete Group
                </h3>
                <p className="text-xs text-rose-700/80 dark:text-rose-300/80 mt-0.5">
                  Permanently delete <strong>{currentGroup.name}</strong> and all of its expenses, common fund history, settlements, and member records. This action cannot be undone.
                </p>
              </div>
            </div>

            <Button
              variant="danger"
              size="sm"
              onClick={() => setIsDeleteOpen(true)}
              leftIcon={<Trash2 className="w-4 h-4" />}
              className="shrink-0"
            >
              Delete Group
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteGroup}
        title="Delete Group Permanently"
        message={`Are you sure you want to permanently delete "${currentGroup?.name}"? All expenses, common fund contributions, settlements, and member data will be lost forever.`}
        confirmLabel="Yes, Delete Group"
        isLoading={isDeleting}
      />
    </div>
  );
};
