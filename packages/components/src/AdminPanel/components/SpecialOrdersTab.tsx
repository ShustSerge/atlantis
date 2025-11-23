import React, { useState, useCallback } from 'react';
import type { User, EnrichedSpecialOrder, SpecialOrderItem } from '../AdminPanel.types';
import { useSpecialOrderFilters } from '../hooks/useFilters';

interface SpecialOrdersTabProps {
  readonly orders: EnrichedSpecialOrder[];
  readonly currentUser: User;
  readonly db: any;
  readonly onOrderUpdated: () => void;
}

/**
 * Special orders tab with list view and return management
 */
export function SpecialOrdersTab({
  orders,
  currentUser,
  db,
  onOrderUpdated,
}: SpecialOrdersTabProps) {
  const [orderToComplete, setOrderToComplete] = useState<EnrichedSpecialOrder | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Filtering
  const {
    filters,
    setSearch,
    setReturnStatus,
    resetFilters,
    filteredOrders,
    hasActiveFilters,
  } = useSpecialOrderFilters(orders);

  // -------------------------------------------------------------------------
  // Print Return Slip
  // -------------------------------------------------------------------------

  const handlePrintReturnSlip = useCallback((order: SpecialOrderItem) => {
    const content = `
      <html>
        <head>
          <title>Return Slip - ${order.itemName}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; }
            h1 { border-bottom: 2px solid #000; padding-bottom: 10px; }
            .details { margin-top: 20px; }
            .details p { margin: 10px 0; font-size: 14px; }
            .notes-box { border: 1px solid #ccc; padding: 15px; margin-top: 20px; }
            .footer { margin-top: 60px; }
          </style>
        </head>
        <body>
          <h1>Special Order Return Slip</h1>
          <div class="details">
            <p><strong>Item:</strong> ${order.itemName}</p>
            <p><strong>Vendor:</strong> ${order.vendor}</p>
            <p><strong>Quantity:</strong> ${order.quantity} ${order.uom}</p>
            <p><strong>Original Cost:</strong> $${((order.originalPriceCents || order.clientPriceCents || 0) / 100).toFixed(2)}</p>
            <p><strong>Return Status:</strong> ${order.returnStatus === 'returned_completed' ? 'Completed' : 'Pending Return'}</p>
            <p><strong>Order Date:</strong> ${new Date(order.orderDate).toLocaleDateString()}</p>
          </div>
          <div class="notes-box">
            <strong>Notes / Reason for Return:</strong>
            <p>${order.notes || 'None provided'}</p>
          </div>
          <div class="footer">
            <p>Authorized Signature: __________________________</p>
            <p>Date: _____________________________</p>
          </div>
        </body>
      </html>
    `;

    const win = window.open('', '', 'width=800,height=600');
    if (win) {
      win.document.write(content);
      win.document.close();
      win.print();
    }
  }, []);

  // -------------------------------------------------------------------------
  // Complete Return
  // -------------------------------------------------------------------------

  const handleCompleteReturn = useCallback(async () => {
    if (!orderToComplete) return;

    setIsProcessing(true);

    try {
      const job = await db.jobs.get(orderToComplete.jobId);
      if (!job || !job.specialOrders) return;

      const updatedOrders = job.specialOrders.map((so: SpecialOrderItem) => {
        if (so.id === orderToComplete.id) {
          return {
            ...so,
            returnStatus: 'returned_completed',
            notes: (so.notes || '') + `\n[Return Completed by ${currentUser.first_name} ${currentUser.last_name} on ${new Date().toLocaleString()}]`,
          };
        }
        return so;
      });

      await db.jobs.update(orderToComplete.jobId, { specialOrders: updatedOrders });
      onOrderUpdated();
      setOrderToComplete(null);
    } catch (error) {
      console.error('Error completing return:', error);
      alert('Failed to update return status.');
    } finally {
      setIsProcessing(false);
    }
  }, [orderToComplete, currentUser, db, onOrderUpdated]);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <div className="special-orders-tab">
      {/* Header */}
      <div className="special-orders-tab__header">
        <h2 className="special-orders-tab__title">All Special Orders</h2>
      </div>

      {/* Filters */}
      <div className="special-orders-tab__filters">
        <div className="filter-group">
          <input
            type="text"
            placeholder="Search orders..."
            value={filters.search}
            onChange={e => setSearch(e.target.value)}
            className="filter-input filter-input--search"
            aria-label="Search orders"
          />
          <select
            value={filters.returnStatus}
            onChange={e => setReturnStatus(e.target.value as any)}
            className="filter-input filter-input--select"
            aria-label="Filter by status"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="pending_return">Pending Return</option>
            <option value="returned_completed">Returned</option>
          </select>
          {hasActiveFilters && (
            <button onClick={resetFilters} className="btn btn--ghost btn--sm">
              Clear Filters
            </button>
          )}
        </div>
        <span className="filter-count">
          {filteredOrders.length} of {orders.length} orders
        </span>
      </div>

      {/* Orders Table */}
      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Job</th>
              <th>Item</th>
              <th>Vendor</th>
              <th>Order Date</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={6} className="data-table__empty">
                  {hasActiveFilters ? 'No orders match your filters.' : 'No special orders found.'}
                </td>
              </tr>
            ) : (
              filteredOrders.map(order => (
                <tr key={order.id}>
                  <td className="data-table__primary">{order.job}</td>
                  <td>
                    <div className="data-table__primary">{order.itemName}</div>
                    <div className="data-table__secondary">
                      {order.quantity} {order.uom}
                    </div>
                  </td>
                  <td className="data-table__secondary">{order.vendor}</td>
                  <td className="data-table__secondary">
                    {new Date(order.orderDate).toLocaleDateString()}
                  </td>
                  <td>
                    <OrderStatusBadge
                      isReturned={order.isReturned}
                      returnStatus={order.returnStatus}
                    />
                  </td>
                  <td className="data-table__actions text-right">
                    {order.isReturned && (
                      <>
                        <button
                          onClick={() => handlePrintReturnSlip(order)}
                          className="btn btn--icon"
                          title="Print Return Slip"
                          aria-label="Print return slip"
                        >
                          <PrinterIcon />
                        </button>
                        {order.returnStatus === 'pending_return' && (
                          <button
                            onClick={() => setOrderToComplete(order)}
                            className="btn btn--icon btn--success"
                            title="Complete Return"
                            aria-label="Complete return"
                          >
                            <CheckCircleIcon />
                          </button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Complete Return Confirmation Modal */}
      {orderToComplete && (
        <Modal onClose={() => setOrderToComplete(null)}>
          <div className="modal__content">
            <div className="modal__icon modal__icon--success">
              <CheckCircleIcon />
            </div>
            <h3 className="modal__title">Complete Return?</h3>
            <p className="modal__description">
              You are about to verify that the return for <strong>{orderToComplete.itemName}</strong> has been fully processed.
              <br /><br />
              This action will be logged under your username.
            </p>
            <div className="modal__actions">
              <button
                onClick={() => setOrderToComplete(null)}
                className="btn btn--secondary"
                disabled={isProcessing}
              >
                Cancel
              </button>
              <button
                onClick={handleCompleteReturn}
                className="btn btn--success"
                disabled={isProcessing}
              >
                {isProcessing ? 'Processing...' : 'Confirm Completion'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ============================================================================
// Helper Components
// ============================================================================

interface OrderStatusBadgeProps {
  readonly isReturned?: boolean;
  readonly returnStatus?: string;
}

function OrderStatusBadge({ isReturned, returnStatus }: OrderStatusBadgeProps) {
  if (!isReturned) {
    return <span className="badge badge--success">Active</span>;
  }

  if (returnStatus === 'returned_completed') {
    return <span className="badge badge--info">Returned</span>;
  }

  return <span className="badge badge--warning">Pending Return</span>;
}

interface ModalProps {
  readonly children: React.ReactNode;
  readonly onClose: () => void;
}

function Modal({ children, onClose }: ModalProps) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        {children}
      </div>
    </div>
  );
}

// ============================================================================
// Icons
// ============================================================================

function PrinterIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

export default SpecialOrdersTab;
