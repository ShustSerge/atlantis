import React from 'react';
import type { User } from '../AdminPanel.types';

interface AdminHeaderProps {
  readonly user: User;
  readonly onBack: () => void;
}

/**
 * Header component for the admin panel with back navigation
 */
export function AdminHeader({ user, onBack }: AdminHeaderProps) {
  return (
    <header className="admin-header">
      <button
        onClick={onBack}
        className="admin-header__back-btn"
        aria-label="Go back"
      >
        <ArrowLeftIcon />
      </button>
      <div className="admin-header__content">
        <h1 className="admin-header__title">Admin Dashboard</h1>
        <span className="admin-header__user">
          {user.first_name} {user.last_name}
        </span>
      </div>
    </header>
  );
}

function ArrowLeftIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  );
}

export default AdminHeader;
