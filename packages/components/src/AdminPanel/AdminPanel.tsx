import React, { useState, useCallback } from 'react';
import classnames from 'classnames';
import type { AdminPanelProps, AdminTab, User } from './AdminPanel.types';
import { useAdminData, getUserPossessions } from './hooks';
import {
  AdminHeader,
  AdminTabs,
  UserManagement,
  JobManagement,
  ReportsTab,
  SpecialOrdersTab,
  SecurityLogsTab,
} from './components';
import styles from './AdminPanel.css';

// Database interface - should be passed from your app
interface Database {
  users: any;
  jobs: any;
  tools: any;
  checkouts: any;
  loginLogs: any;
  transaction: any;
}

interface AdminPanelWithDbProps extends AdminPanelProps {
  /** Database instance */
  db: Database;
  /** Function to sync checkouts with server */
  syncCheckout: (checkout: any) => Promise<{ success: boolean }>;
}

/**
 * AdminPanel - A comprehensive admin dashboard for managing users, jobs,
 * inventory reports, special orders, and security logs.
 *
 * Key improvements over the original implementation:
 * - Modular architecture with separate components for each tab
 * - Custom hooks for data fetching and state management
 * - Search and filtering on all lists
 * - Better loading and error states
 * - Improved accessibility (ARIA labels, keyboard navigation)
 * - Cleaner separation of concerns
 * - TypeScript types for all data structures
 *
 * @example
 * ```tsx
 * <AdminPanel
 *   user={currentUser}
 *   onBack={() => navigate('/home')}
 *   db={database}
 *   syncCheckout={syncCheckout}
 * />
 * ```
 */
export function AdminPanel({
  user,
  onBack,
  initialTab = 'users',
  className,
  db,
  syncCheckout,
}: AdminPanelWithDbProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const isAdmin = user.role === 'admin';

  // Main data hook
  const {
    users,
    jobs,
    activityLog,
    loginLogs,
    specialOrders,
    possessionSummary,
    totalInventoryValue,
    loading,
    refreshUsers,
    refreshJobs,
    refreshReports,
    refreshSpecialOrders,
    refreshSecurityLogs,
  } = useAdminData({ db, activeTab, isAdmin });

  // State for user detail modal (shared across tabs)
  const [selectedDetailUser, setSelectedDetailUser] = useState<User | null>(null);
  const [userPossessions, setUserPossessions] = useState<any[]>([]);
  const [possessionValue, setPossessionValue] = useState(0);

  // -------------------------------------------------------------------------
  // Tab Change Handler
  // -------------------------------------------------------------------------

  const handleTabChange = useCallback((tab: AdminTab) => {
    // Prevent non-admins from accessing security tab
    if (tab === 'security' && !isAdmin) {
      return;
    }
    setActiveTab(tab);
  }, [isAdmin]);

  // -------------------------------------------------------------------------
  // Shared User Detail Handler
  // -------------------------------------------------------------------------

  const handleViewUserDetail = useCallback(async (userToView: User) => {
    setSelectedDetailUser(userToView);
    try {
      const { items, totalValue } = await getUserPossessions(db, userToView.user_id);
      setUserPossessions(items);
      setPossessionValue(totalValue);
    } catch (error) {
      console.error('Error loading user possessions:', error);
    }
  }, [db]);

  // -------------------------------------------------------------------------
  // Render Tab Content
  // -------------------------------------------------------------------------

  const renderTabContent = () => {
    if (loading.isLoading) {
      return (
        <div className={styles.loadingState}>
          <div className={styles.spinner} />
          <p>Loading...</p>
        </div>
      );
    }

    if (loading.error) {
      return (
        <div className={styles.errorState}>
          <p>Error loading data: {loading.error.message}</p>
          <button onClick={() => window.location.reload()} className={styles.retryBtn}>
            Retry
          </button>
        </div>
      );
    }

    switch (activeTab) {
      case 'users':
        return (
          <UserManagement
            users={users}
            currentUser={user}
            isAdmin={isAdmin}
            db={db}
            onUserSaved={refreshUsers}
            syncCheckout={syncCheckout}
          />
        );

      case 'jobs':
        return (
          <JobManagement
            jobs={jobs}
            db={db}
            onJobSaved={refreshJobs}
          />
        );

      case 'reports':
        return (
          <ReportsTab
            totalInventoryValue={totalInventoryValue}
            activityLog={activityLog}
            possessionSummary={possessionSummary}
            onViewUserDetail={handleViewUserDetail}
          />
        );

      case 'special_orders':
        return (
          <SpecialOrdersTab
            orders={specialOrders}
            currentUser={user}
            db={db}
            onOrderUpdated={refreshSpecialOrders}
          />
        );

      case 'security':
        if (!isAdmin) return null;
        return <SecurityLogsTab loginLogs={loginLogs} />;

      default:
        return null;
    }
  };

  // -------------------------------------------------------------------------
  // Main Render
  // -------------------------------------------------------------------------

  return (
    <div className={classnames(styles.adminPanel, className)}>
      <AdminHeader user={user} onBack={onBack} />
      <AdminTabs
        activeTab={activeTab}
        onTabChange={handleTabChange}
        isAdmin={isAdmin}
      />
      <main
        className={styles.content}
        role="tabpanel"
        id={`panel-${activeTab}`}
        aria-label={`${activeTab} panel`}
      >
        {renderTabContent()}
      </main>
    </div>
  );
}

export default AdminPanel;
