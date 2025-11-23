import { useState, useCallback, useEffect, useMemo } from 'react';
import type {
  User,
  JobberJob,
  Checkout,
  LoginLog,
  InventoryItem,
  AdminTab,
  ActivityLogEntry,
  EnrichedLoginLog,
  EnrichedSpecialOrder,
  UserPossessionSummary,
  PossessionDisplay,
  DataLoadingState,
} from '../AdminPanel.types';

// Database interface - should be injected or imported from your app
interface Database {
  users: { toArray(): Promise<User[]>; };
  jobs: { toArray(): Promise<JobberJob[]>; };
  tools: { toArray(): Promise<InventoryItem[]>; };
  checkouts: {
    toArray(): Promise<Checkout[]>;
    orderBy(field: string): { reverse(): { limit(n: number): { toArray(): Promise<Checkout[]> } } };
    where(field: string): { equals(value: string): { toArray(): Promise<Checkout[]> } };
  };
  loginLogs: {
    orderBy(field: string): { reverse(): { limit(n: number): { toArray(): Promise<LoginLog[]> } } };
  };
}

interface UseAdminDataOptions {
  db: Database;
  activeTab: AdminTab;
  isAdmin: boolean;
}

interface AdminDataState {
  users: User[];
  jobs: JobberJob[];
  tools: InventoryItem[];
  activityLog: ActivityLogEntry[];
  loginLogs: EnrichedLoginLog[];
  specialOrders: EnrichedSpecialOrder[];
  possessionSummary: UserPossessionSummary[];
  totalInventoryValue: number;
}

interface UseAdminDataReturn extends AdminDataState {
  loading: DataLoadingState;
  refresh: () => Promise<void>;
  refreshUsers: () => Promise<void>;
  refreshJobs: () => Promise<void>;
  refreshReports: () => Promise<void>;
  refreshSpecialOrders: () => Promise<void>;
  refreshSecurityLogs: () => Promise<void>;
}

const initialState: AdminDataState = {
  users: [],
  jobs: [],
  tools: [],
  activityLog: [],
  loginLogs: [],
  specialOrders: [],
  possessionSummary: [],
  totalInventoryValue: 0,
};

/**
 * Hook for managing all admin panel data fetching and state
 */
export function useAdminData({ db, activeTab, isAdmin }: UseAdminDataOptions): UseAdminDataReturn {
  const [data, setData] = useState<AdminDataState>(initialState);
  const [loading, setLoading] = useState<DataLoadingState>({ isLoading: false, error: null });

  // -------------------------------------------------------------------------
  // Data Fetching Functions
  // -------------------------------------------------------------------------

  const refreshUsers = useCallback(async () => {
    try {
      const allUsers = await db.users.toArray();
      setData(prev => ({ ...prev, users: allUsers }));
    } catch (error) {
      console.error('Error loading users:', error);
      throw error;
    }
  }, [db]);

  const refreshJobs = useCallback(async () => {
    try {
      const allJobs = await db.jobs.toArray();
      setData(prev => ({ ...prev, jobs: allJobs }));
    } catch (error) {
      console.error('Error loading jobs:', error);
      throw error;
    }
  }, [db]);

  const refreshReports = useCallback(async () => {
    try {
      const [tools, checkouts, allUsers] = await Promise.all([
        db.tools.toArray(),
        db.checkouts.orderBy('checkout_timestamp').reverse().limit(50).toArray(),
        db.users.toArray(),
      ]);

      // Calculate total inventory value
      const totalValue = tools.reduce((acc, tool) => {
        return acc + (tool.qty_on_hand * (tool.avg_cost_cents || 0));
      }, 0);

      // Create user map for activity log
      const userMap = new Map<string, string>();
      allUsers.forEach(u => userMap.set(u.user_id, `${u.first_name} ${u.last_name}`));

      // Enrich activity log with user names
      const activityLog: ActivityLogEntry[] = checkouts.map(c => ({
        ...c,
        userName: userMap.get(c.employee_id) || 'Unknown User',
      }));

      // Calculate possession summary
      const possessionSummary = calculatePossessionSummary(allUsers, tools, await db.checkouts.toArray());

      setData(prev => ({
        ...prev,
        tools,
        totalInventoryValue: totalValue,
        activityLog,
        possessionSummary,
      }));
    } catch (error) {
      console.error('Error loading reports:', error);
      throw error;
    }
  }, [db]);

  const refreshSpecialOrders = useCallback(async () => {
    try {
      const allJobs = await db.jobs.toArray();
      const orders: EnrichedSpecialOrder[] = [];

      allJobs.forEach(job => {
        if (job.specialOrders) {
          job.specialOrders.forEach(so => {
            orders.push({
              ...so,
              job: `${job.jobNumber} - ${job.clientName}`,
              jobId: job.id,
            });
          });
        }
      });

      // Sort by order date descending
      orders.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());

      setData(prev => ({ ...prev, specialOrders: orders }));
    } catch (error) {
      console.error('Error loading special orders:', error);
      throw error;
    }
  }, [db]);

  const refreshSecurityLogs = useCallback(async () => {
    if (!isAdmin) return;

    try {
      const [logs, allUsers] = await Promise.all([
        db.loginLogs.orderBy('timestamp').reverse().limit(50).toArray(),
        db.users.toArray(),
      ]);

      const userMap = new Map<string, User>();
      allUsers.forEach(u => userMap.set(u.user_id, u));

      const enrichedLogs: EnrichedLoginLog[] = logs.map(l => {
        const u = userMap.get(l.user_id);
        return {
          ...l,
          userName: u ? `${u.first_name} ${u.last_name}` : 'Unknown',
          employeeId: u?.employee_id || 'N/A',
        };
      });

      setData(prev => ({ ...prev, loginLogs: enrichedLogs }));
    } catch (error) {
      console.error('Error loading security logs:', error);
      throw error;
    }
  }, [db, isAdmin]);

  // -------------------------------------------------------------------------
  // Tab-based Data Loading
  // -------------------------------------------------------------------------

  const refresh = useCallback(async () => {
    setLoading({ isLoading: true, error: null });

    try {
      switch (activeTab) {
        case 'users':
          await refreshUsers();
          break;
        case 'jobs':
          await refreshJobs();
          break;
        case 'reports':
          await refreshReports();
          break;
        case 'special_orders':
          await refreshSpecialOrders();
          break;
        case 'security':
          await refreshSecurityLogs();
          break;
      }
      setLoading({ isLoading: false, error: null });
    } catch (error) {
      setLoading({ isLoading: false, error: error as Error });
    }
  }, [activeTab, refreshUsers, refreshJobs, refreshReports, refreshSpecialOrders, refreshSecurityLogs]);

  // Auto-refresh on tab change
  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    ...data,
    loading,
    refresh,
    refreshUsers,
    refreshJobs,
    refreshReports,
    refreshSpecialOrders,
    refreshSecurityLogs,
  };
}

// ============================================================================
// Helper Functions
// ============================================================================

function calculatePossessionSummary(
  users: User[],
  tools: InventoryItem[],
  checkouts: Checkout[]
): UserPossessionSummary[] {
  // Sort checkouts to replay history (oldest first)
  const sortedCheckouts = [...checkouts].sort(
    (a, b) => new Date(a.checkout_timestamp).getTime() - new Date(b.checkout_timestamp).getTime()
  );

  const userMap = new Map<string, {
    user: User;
    bulkItems: Map<string, PossessionDisplay>;
    serializedItems: Map<string, PossessionDisplay>;
  }>();

  // Initialize map for all users
  users.forEach(u => {
    userMap.set(u.user_id, {
      user: u,
      bulkItems: new Map(),
      serializedItems: new Map(),
    });
  });

  // Replay checkout history
  sortedCheckouts.forEach(checkout => {
    const userEntry = userMap.get(checkout.employee_id);
    if (!userEntry) return;

    checkout.items.forEach(item => {
      // Only track Tools and Equipment (not materials)
      if (item.item_type === 'material') return;

      const fullItem = tools.find(t => t.tool_id === item.tool_id);
      if (!fullItem) return;

      if (item.is_serialized && item.serial_number) {
        // Serialized items: track by serial number
        if (checkout.type === 'checkout') {
          userEntry.serializedItems.set(item.serial_number, {
            key: `${item.tool_id}::${item.serial_number}`,
            item: fullItem,
            quantity: 1,
            serial: item.serial_number,
            checkoutDate: checkout.checkout_timestamp,
          });
        } else if (checkout.type === 'return') {
          userEntry.serializedItems.delete(item.serial_number);
        }
      } else {
        // Bulk items: track by tool_id and accumulate quantities
        if (!userEntry.bulkItems.has(item.tool_id)) {
          userEntry.bulkItems.set(item.tool_id, {
            key: item.tool_id,
            item: fullItem,
            quantity: 0,
            checkoutDate: checkout.checkout_timestamp,
          });
        }

        const entry = userEntry.bulkItems.get(item.tool_id)!;
        if (checkout.type === 'checkout') {
          entry.quantity += item.quantity;
          entry.checkoutDate = checkout.checkout_timestamp;
        } else if (checkout.type === 'return') {
          entry.quantity -= item.quantity;
        }
      }
    });
  });

  // Build final summary array
  const summary: UserPossessionSummary[] = [];

  userMap.forEach(({ user, bulkItems, serializedItems }) => {
    const allItems: PossessionDisplay[] = [
      ...serializedItems.values(),
      ...Array.from(bulkItems.values()).filter(i => i.quantity > 0),
    ];

    if (allItems.length > 0) {
      // Sort alphabetically by item name
      allItems.sort((a, b) => a.item.item_name.localeCompare(b.item.item_name));

      // Calculate total value using replacement price
      const totalValue = allItems.reduce(
        (sum, i) => sum + (i.quantity * (i.item.outside_price_cents || 0)),
        0
      );

      summary.push({
        user,
        itemCount: allItems.reduce((sum, i) => sum + i.quantity, 0),
        totalValue,
        items: allItems,
      });
    }
  });

  // Sort by highest value first
  summary.sort((a, b) => b.totalValue - a.totalValue);

  return summary;
}

/**
 * Get user possessions for a specific user
 */
export async function getUserPossessions(
  db: Database,
  userId: string
): Promise<{ items: PossessionDisplay[]; totalValue: number }> {
  const [userCheckouts, allTools] = await Promise.all([
    db.checkouts.where('employee_id').equals(userId).toArray(),
    db.tools.toArray(),
  ]);

  // Sort checkouts by date (oldest first for replay)
  userCheckouts.sort(
    (a, b) => new Date(a.checkout_timestamp).getTime() - new Date(b.checkout_timestamp).getTime()
  );

  const bulkMap = new Map<string, PossessionDisplay>();
  const serialMap = new Map<string, PossessionDisplay>();

  userCheckouts.forEach(checkout => {
    checkout.items.forEach(item => {
      if (item.item_type === 'material') return;

      const fullItem = allTools.find(t => t.tool_id === item.tool_id);
      if (!fullItem) return;

      if (item.is_serialized && item.serial_number) {
        if (checkout.type === 'checkout') {
          serialMap.set(item.serial_number, {
            key: `${item.tool_id}::${item.serial_number}`,
            item: fullItem,
            quantity: 1,
            serial: item.serial_number,
            checkoutDate: checkout.checkout_timestamp,
          });
        } else if (checkout.type === 'return') {
          serialMap.delete(item.serial_number);
        }
      } else {
        if (!bulkMap.has(item.tool_id)) {
          bulkMap.set(item.tool_id, {
            key: item.tool_id,
            item: fullItem,
            quantity: 0,
            checkoutDate: checkout.checkout_timestamp,
          });
        }

        const entry = bulkMap.get(item.tool_id)!;
        if (checkout.type === 'checkout') {
          entry.quantity += item.quantity;
          entry.checkoutDate = checkout.checkout_timestamp;
        } else if (checkout.type === 'return') {
          entry.quantity -= item.quantity;
        }
      }
    });
  });

  const items: PossessionDisplay[] = [
    ...serialMap.values(),
    ...Array.from(bulkMap.values()).filter(i => i.quantity > 0),
  ];

  items.sort((a, b) => a.item.item_name.localeCompare(b.item.item_name));

  const totalValue = items.reduce(
    (sum, entry) => sum + (entry.quantity * (entry.item.outside_price_cents || 0)),
    0
  );

  return { items, totalValue };
}

export default useAdminData;
