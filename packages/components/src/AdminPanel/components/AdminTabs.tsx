import React from 'react';
import type { AdminTab, TabConfig } from '../AdminPanel.types';

interface AdminTabsProps {
  readonly activeTab: AdminTab;
  readonly onTabChange: (tab: AdminTab) => void;
  readonly isAdmin: boolean;
}

const TAB_CONFIG: TabConfig[] = [
  { id: 'users', label: 'User Management', icon: <UsersIcon /> },
  { id: 'jobs', label: 'Job Management', icon: <BriefcaseIcon /> },
  { id: 'reports', label: 'Reporting', icon: <ReportIcon /> },
  { id: 'special_orders', label: 'Special Orders', icon: <TruckIcon /> },
  { id: 'security', label: 'Security Logs', icon: <CameraIcon />, requiresAdmin: true },
];

/**
 * Tab navigation component for the admin panel
 */
export function AdminTabs({ activeTab, onTabChange, isAdmin }: AdminTabsProps) {
  const visibleTabs = TAB_CONFIG.filter(tab => !tab.requiresAdmin || isAdmin);

  return (
    <nav className="admin-tabs" role="tablist" aria-label="Admin sections">
      {visibleTabs.map(tab => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={activeTab === tab.id}
          aria-controls={`panel-${tab.id}`}
          className={`admin-tabs__tab ${activeTab === tab.id ? 'admin-tabs__tab--active' : ''}`}
          onClick={() => onTabChange(tab.id)}
        >
          <span className="admin-tabs__icon">{tab.icon}</span>
          <span className="admin-tabs__label">{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}

// ============================================================================
// Tab Icons
// ============================================================================

function UsersIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function BriefcaseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  );
}

function ReportIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}

function TruckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="1" y="3" width="15" height="13" />
      <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
      <circle cx="5.5" cy="18.5" r="2.5" />
      <circle cx="18.5" cy="18.5" r="2.5" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}

export default AdminTabs;
