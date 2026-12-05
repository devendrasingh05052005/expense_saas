import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Group, GroupMember } from '../types';
import { api } from '../api/client';
import { useAuth } from './AuthContext';

export interface DatePresetItem {
  key: string;
  label: string;
  from: string;
  to: string;
}

export const getDatePresets = (): Record<string, { label: string; from: string; to: string }> => {
  const now = new Date();
  const formatYMD = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const todayStr = formatYMD(now);

  // This Week (Mon - Sun)
  const dayOfWeek = now.getDay();
  const diffToMonday = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  // This Month
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  // Last Month
  const firstDayOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastDayOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

  // Last 30 Days
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(now.getDate() - 30);

  // Last 7 Days
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 7);

  return {
    all: { label: 'All Time', from: '', to: '' },
    today: { label: 'Today', from: todayStr, to: todayStr },
    this_week: { label: 'This Week', from: formatYMD(monday), to: formatYMD(sunday) },
    this_month: { label: 'This Month', from: formatYMD(firstDayOfMonth), to: formatYMD(lastDayOfMonth) },
    last_month: { label: 'Last Month', from: formatYMD(firstDayOfLastMonth), to: formatYMD(lastDayOfLastMonth) },
    last_30_days: { label: 'Last 30 Days', from: formatYMD(thirtyDaysAgo), to: todayStr },
  };
};

interface GroupContextType {
  groups: Group[];
  currentGroup: Group | null;
  members: GroupMember[];
  isLoadingGroups: boolean;
  fromDate: string;
  toDate: string;
  activePreset: string;
  setFilterRange: (from: string, to: string, presetKey?: string) => void;
  resetFilterRange: () => void;
  applyPreset: (presetKey: string) => void;
  selectGroup: (groupId: number) => void;
  refreshGroups: () => Promise<void>;
  refreshMembers: () => Promise<void>;
  deleteGroup: (groupId: number) => Promise<void>;
}

const GroupContext = createContext<GroupContextType | undefined>(undefined);

export const GroupProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [currentGroup, setCurrentGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [isLoadingGroups, setIsLoadingGroups] = useState<boolean>(true);

  // Date range filter state
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [activePreset, setActivePreset] = useState<string>('all');

  const refreshGroups = useCallback(async () => {
    if (!user) {
      setGroups([]);
      setCurrentGroup(null);
      setIsLoadingGroups(false);
      return;
    }

    try {
      setIsLoadingGroups(true);
      const data = await api.getGroups();
      setGroups(data);

      const savedGroupId = localStorage.getItem('active_group_id');
      let target = data.find((g: Group) => String(g.id) === savedGroupId);
      if (!target && data.length > 0) {
        target = data[0];
      }

      if (target) {
        setCurrentGroup(target);
        localStorage.setItem('active_group_id', String(target.id));
      } else {
        setCurrentGroup(null);
        localStorage.removeItem('active_group_id');
      }
    } catch (err) {
      console.error('Failed to fetch groups:', err);
    } finally {
      setIsLoadingGroups(false);
    }
  }, [user]);

  const refreshMembers = useCallback(async () => {
    if (!currentGroup) {
      setMembers([]);
      return;
    }
    try {
      const data = await api.getMembers(currentGroup.id);
      setMembers(data);
    } catch (err) {
      console.error('Failed to fetch members:', err);
    }
  }, [currentGroup]);

  useEffect(() => {
    refreshGroups();
  }, [refreshGroups]);

  useEffect(() => {
    refreshMembers();
  }, [currentGroup, refreshMembers]);

  // Auto-sync across devices on window focus, visibility change, and network reconnect
  useEffect(() => {
    const handleSync = () => {
      if (document.visibilityState === 'visible' && user) {
        refreshGroups();
        if (currentGroup) {
          refreshMembers();
        }
      }
    };

    window.addEventListener('focus', handleSync);
    document.addEventListener('visibilitychange', handleSync);
    window.addEventListener('online', handleSync);

    return () => {
      window.removeEventListener('focus', handleSync);
      document.removeEventListener('visibilitychange', handleSync);
      window.removeEventListener('online', handleSync);
    };
  }, [user, currentGroup, refreshGroups, refreshMembers]);

  const selectGroup = (groupId: number) => {
    const target = groups.find((g) => g.id === groupId);
    if (target) {
      setCurrentGroup(target);
      localStorage.setItem('active_group_id', String(target.id));
    }
  };

  const deleteGroup = async (groupId: number) => {
    await api.deleteGroup(groupId);
    if (localStorage.getItem('active_group_id') === String(groupId)) {
      localStorage.removeItem('active_group_id');
    }
    await refreshGroups();
  };

  const setFilterRange = (from: string, to: string, presetKey: string = 'custom') => {
    setFromDate(from);
    setToDate(to);
    setActivePreset(presetKey);
  };

  const resetFilterRange = () => {
    setFromDate('');
    setToDate('');
    setActivePreset('all');
  };

  const applyPreset = (presetKey: string) => {
    const presets = getDatePresets();
    const target = presets[presetKey];
    if (target) {
      setFromDate(target.from);
      setToDate(target.to);
      setActivePreset(presetKey);
    } else {
      resetFilterRange();
    }
  };

  return (
    <GroupContext.Provider
      value={{
        groups,
        currentGroup,
        members,
        isLoadingGroups,
        fromDate,
        toDate,
        activePreset,
        setFilterRange,
        resetFilterRange,
        applyPreset,
        selectGroup,
        refreshGroups,
        refreshMembers,
        deleteGroup,
      }}
    >
      {children}
    </GroupContext.Provider>
  );
};

export const useGroup = () => {
  const context = useContext(GroupContext);
  if (!context) throw new Error('useGroup must be used within GroupProvider');
  return context;
};
