import { useState, useMemo, useCallback } from 'react';
import type {
  User,
  JobberJob,
  EnrichedSpecialOrder,
  UserFilters,
  JobFilters,
  SpecialOrderFilters,
  UserRole,
  JobStatus,
} from '../AdminPanel.types';

// ============================================================================
// User Filters Hook
// ============================================================================

const defaultUserFilters: UserFilters = {
  search: '',
  role: 'all',
  status: 'all',
};

export function useUserFilters(users: User[]) {
  const [filters, setFilters] = useState<UserFilters>(defaultUserFilters);

  const setSearch = useCallback((search: string) => {
    setFilters(prev => ({ ...prev, search }));
  }, []);

  const setRole = useCallback((role: UserRole | 'all') => {
    setFilters(prev => ({ ...prev, role }));
  }, []);

  const setStatus = useCallback((status: 'active' | 'inactive' | 'all') => {
    setFilters(prev => ({ ...prev, status }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(defaultUserFilters);
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      // Search filter (name, employee ID, email)
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
        const matchesSearch =
          fullName.includes(searchLower) ||
          user.employee_id?.toLowerCase().includes(searchLower) ||
          user.email?.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Role filter
      if (filters.role !== 'all' && user.role !== filters.role) {
        return false;
      }

      // Status filter
      if (filters.status !== 'all') {
        const isActive = filters.status === 'active';
        if (user.active !== isActive) return false;
      }

      return true;
    });
  }, [users, filters]);

  const hasActiveFilters = filters.search !== '' || filters.role !== 'all' || filters.status !== 'all';

  return {
    filters,
    setSearch,
    setRole,
    setStatus,
    resetFilters,
    filteredUsers,
    hasActiveFilters,
  };
}

// ============================================================================
// Job Filters Hook
// ============================================================================

const defaultJobFilters: JobFilters = {
  search: '',
  status: 'all',
};

export function useJobFilters(jobs: JobberJob[]) {
  const [filters, setFilters] = useState<JobFilters>(defaultJobFilters);

  const setSearch = useCallback((search: string) => {
    setFilters(prev => ({ ...prev, search }));
  }, []);

  const setStatus = useCallback((status: JobStatus | 'all') => {
    setFilters(prev => ({ ...prev, status }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(defaultJobFilters);
  }, []);

  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      // Search filter (job number, client name, address)
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch =
          job.jobNumber.toLowerCase().includes(searchLower) ||
          job.clientName.toLowerCase().includes(searchLower) ||
          job.clientLastName?.toLowerCase().includes(searchLower) ||
          job.address.toLowerCase().includes(searchLower) ||
          job.title?.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Status filter
      if (filters.status !== 'all' && job.status !== filters.status) {
        return false;
      }

      return true;
    });
  }, [jobs, filters]);

  const hasActiveFilters = filters.search !== '' || filters.status !== 'all';

  return {
    filters,
    setSearch,
    setStatus,
    resetFilters,
    filteredJobs,
    hasActiveFilters,
  };
}

// ============================================================================
// Special Order Filters Hook
// ============================================================================

const defaultSpecialOrderFilters: SpecialOrderFilters = {
  search: '',
  returnStatus: 'all',
};

export function useSpecialOrderFilters(orders: EnrichedSpecialOrder[]) {
  const [filters, setFilters] = useState<SpecialOrderFilters>(defaultSpecialOrderFilters);

  const setSearch = useCallback((search: string) => {
    setFilters(prev => ({ ...prev, search }));
  }, []);

  const setReturnStatus = useCallback((returnStatus: SpecialOrderFilters['returnStatus']) => {
    setFilters(prev => ({ ...prev, returnStatus }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(defaultSpecialOrderFilters);
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      // Search filter (item name, vendor, job)
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch =
          order.itemName.toLowerCase().includes(searchLower) ||
          order.vendor.toLowerCase().includes(searchLower) ||
          order.job.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Return status filter
      if (filters.returnStatus !== 'all') {
        if (filters.returnStatus === 'active' && order.isReturned) {
          return false;
        }
        if (filters.returnStatus === 'pending_return' && order.returnStatus !== 'pending_return') {
          return false;
        }
        if (filters.returnStatus === 'returned_completed' && order.returnStatus !== 'returned_completed') {
          return false;
        }
      }

      return true;
    });
  }, [orders, filters]);

  const hasActiveFilters = filters.search !== '' || filters.returnStatus !== 'all';

  return {
    filters,
    setSearch,
    setReturnStatus,
    resetFilters,
    filteredOrders,
    hasActiveFilters,
  };
}
