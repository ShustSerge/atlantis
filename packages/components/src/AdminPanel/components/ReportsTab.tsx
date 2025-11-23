import React, { useCallback } from 'react';
import type { User, UserPossessionSummary, ActivityLogEntry } from '../AdminPanel.types';

interface ReportsTabProps {
  readonly totalInventoryValue: number;
  readonly activityLog: ActivityLogEntry[];
  readonly possessionSummary: UserPossessionSummary[];
  readonly onViewUserDetail: (user: User) => void;
}

/**
 * Reports tab showing inventory value, possession report, and activity log
 */
export function ReportsTab({
  totalInventoryValue,
  activityLog,
  possessionSummary,
  onViewUserDetail,
}: ReportsTabProps) {
  const handlePrintPossessionReport = useCallback(() => {
    const dateStr = new Date().toLocaleDateString();
    let grandTotal = 0;

    let html = `
      <html>
        <head>
          <title>Tool Possession Report - ${dateStr}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 20px; }
            h1 { text-align: center; border-bottom: 2px solid #333; padding-bottom: 10px; }
            .user-section { margin-top: 30px; page-break-inside: avoid; }
            .user-header { font-size: 16px; font-weight: bold; background: #f0f0f0; padding: 8px 10px; border-bottom: 1px solid #ccc; display: flex; justify-content: space-between; }
            table { width: 100%; border-collapse: collapse; margin-top: 5px; }
            th { text-align: left; font-size: 12px; border-bottom: 1px solid #ddd; padding: 5px; background: #fafafa; }
            td { font-size: 12px; padding: 4px 5px; border-bottom: 1px solid #eee; }
            .grand-total { margin-top: 50px; text-align: center; font-size: 20px; font-weight: bold; border-top: 2px solid #000; padding-top: 10px; }
          </style>
        </head>
        <body>
          <h1>Tool Possession Report - ${dateStr}</h1>
    `;

    possessionSummary.forEach(entry => {
      grandTotal += entry.totalValue;
      html += `
        <div class="user-section">
          <div class="user-header">
            <span>${entry.user.first_name} ${entry.user.last_name} (${entry.user.employee_id || 'N/A'})</span>
            <span>Total Value: $${(entry.totalValue / 100).toFixed(2)}</span>
          </div>
          <table>
            <thead>
              <tr>
                <th width="50%">Item</th>
                <th width="15%">Category</th>
                <th width="15%">Checked Out</th>
                <th width="10%">Qty</th>
                <th width="10%" style="text-align:right;">Value</th>
              </tr>
            </thead>
            <tbody>
      `;

      entry.items.forEach(itemEntry => {
        const itemVal = (itemEntry.quantity * (itemEntry.item.outside_price_cents || 0)) / 100;
        html += `
          <tr>
            <td>${itemEntry.item.item_name} ${itemEntry.item.is_serialized ? '(Serialized)' : ''}</td>
            <td>${itemEntry.item.category}</td>
            <td>${new Date(itemEntry.checkoutDate).toLocaleDateString()}</td>
            <td>${itemEntry.quantity}</td>
            <td style="text-align:right;">$${itemVal.toFixed(2)}</td>
          </tr>
        `;
      });

      html += `
            </tbody>
          </table>
        </div>
      `;
    });

    html += `
          <div class="grand-total">
            Grand Total Outstanding Value: $${(grandTotal / 100).toFixed(2)}
          </div>
        </body>
      </html>
    `;

    const win = window.open('', '', 'width=900,height=800');
    if (win) {
      win.document.write(html);
      win.document.close();
      win.print();
    }
  }, [possessionSummary]);

  return (
    <div className="reports-tab">
      {/* Tool Possession Report Section */}
      <section className="reports-section">
        <div className="reports-section__header">
          <h2 className="reports-section__title">User Tool Possessions</h2>
          <button onClick={handlePrintPossessionReport} className="btn btn--secondary">
            <PrinterIcon />
            Print Full Report
          </button>
        </div>

        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th className="text-center">Items Held</th>
                <th className="text-right">Total Value</th>
                <th className="data-table__actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {possessionSummary.length === 0 ? (
                <tr>
                  <td colSpan={5} className="data-table__empty">
                    No active tool checkouts found.
                  </td>
                </tr>
              ) : (
                possessionSummary.map((entry, idx) => (
                  <tr key={idx}>
                    <td className="data-table__primary">
                      {entry.user.first_name} {entry.user.last_name}
                    </td>
                    <td>
                      <span className="badge badge--role">{entry.user.role}</span>
                    </td>
                    <td className="text-center data-table__mono">{entry.itemCount}</td>
                    <td className="text-right data-table__mono data-table__accent">
                      ${(entry.totalValue / 100).toFixed(2)}
                    </td>
                    <td className="data-table__actions">
                      <button
                        onClick={() => onViewUserDetail(entry.user)}
                        className="btn btn--sm"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Stats Cards */}
      <div className="stats-grid">
        <StatCard
          title="Total Inventory Value"
          value={`$${(totalInventoryValue / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          variant="success"
        />
        <StatCard
          title="Recent Transactions"
          value={activityLog.length.toString()}
          subtitle="Last 50 records"
          variant="primary"
        />
        <StatCard
          title="Outstanding Tools"
          value={possessionSummary.reduce((sum, p) => sum + p.itemCount, 0).toString()}
          subtitle={`Held by ${possessionSummary.length} users`}
          variant="warning"
        />
      </div>

      {/* Activity Log */}
      <section className="reports-section">
        <h2 className="reports-section__title">Activity Log</h2>
        <div className="data-table-container">
          <table className="data-table data-table--compact">
            <thead>
              <tr>
                <th>Time</th>
                <th>Type</th>
                <th>User</th>
                <th>Items</th>
                <th>Job</th>
              </tr>
            </thead>
            <tbody>
              {activityLog.length === 0 ? (
                <tr>
                  <td colSpan={5} className="data-table__empty">
                    No recent activity.
                  </td>
                </tr>
              ) : (
                activityLog.map(activity => (
                  <tr key={activity.checkout_id}>
                    <td className="data-table__mono data-table__secondary">
                      {new Date(activity.checkout_timestamp).toLocaleString()}
                    </td>
                    <td>
                      <span className={`badge ${activity.type === 'return' ? 'badge--info' : 'badge--success'}`}>
                        {activity.type}
                      </span>
                    </td>
                    <td className="data-table__primary">{activity.userName}</td>
                    <td className="data-table__items">
                      {activity.items.map((item, idx) => (
                        <div key={idx} className="activity-item">
                          <span className="activity-item__qty">{item.quantity}x</span>
                          <span className="activity-item__name">
                            {item.item_name}
                            {item.is_serialized && item.serial_number && (
                              <span className="activity-item__serial">(S/N: {item.serial_number})</span>
                            )}
                          </span>
                        </div>
                      ))}
                    </td>
                    <td className="data-table__mono">
                      {activity.jobber_job_number || '--'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

// ============================================================================
// Helper Components
// ============================================================================

interface StatCardProps {
  readonly title: string;
  readonly value: string;
  readonly subtitle?: string;
  readonly variant: 'primary' | 'success' | 'warning';
}

function StatCard({ title, value, subtitle, variant }: StatCardProps) {
  return (
    <div className={`stat-card stat-card--${variant}`}>
      <h3 className="stat-card__title">{title}</h3>
      <p className="stat-card__value">{value}</p>
      {subtitle && <p className="stat-card__subtitle">{subtitle}</p>}
    </div>
  );
}

// ============================================================================
// Icons
// ============================================================================

function PrinterIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}

export default ReportsTab;
