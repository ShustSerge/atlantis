import React, { useState, useCallback } from 'react';
import type {
  User,
  UserFormData,
  UserRole,
  PossessionDisplay,
  CheckoutItem,
} from '../AdminPanel.types';
import { useUserFilters } from '../hooks/useFilters';
import { getUserPossessions } from '../hooks/useAdminData';

interface UserManagementProps {
  readonly users: User[];
  readonly currentUser: User;
  readonly isAdmin: boolean;
  readonly db: any;
  readonly onUserSaved: () => void;
  readonly syncCheckout: (checkout: any) => Promise<{ success: boolean }>;
}

const DEFAULT_FORM_DATA: UserFormData = {
  first_name: '',
  last_name: '',
  role: 'user',
  employee_id: '',
  phone: '',
  email: '',
  pin_hash: '',
  active: true,
  org_id: '1',
};

/**
 * User management tab with search, filtering, CRUD operations, and detail view
 */
export function UserManagement({
  users,
  currentUser,
  isAdmin,
  db,
  onUserSaved,
  syncCheckout,
}: UserManagementProps) {
  // Modal state
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [formData, setFormData] = useState<UserFormData>(DEFAULT_FORM_DATA);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // User detail/return state
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userPossessions, setUserPossessions] = useState<PossessionDisplay[]>([]);
  const [possessionValue, setPossessionValue] = useState(0);
  const [selectedReturnItems, setSelectedReturnItems] = useState<Set<string>>(new Set());
  const [isProcessingReturn, setIsProcessingReturn] = useState(false);
  const [loadingPossessions, setLoadingPossessions] = useState(false);

  // Filtering
  const {
    filters,
    setSearch,
    setRole,
    setStatus,
    resetFilters,
    filteredUsers,
    hasActiveFilters,
  } = useUserFilters(users);

  // -------------------------------------------------------------------------
  // User CRUD Operations
  // -------------------------------------------------------------------------

  const handleAddUser = useCallback(() => {
    setEditingUserId(null);
    setFormData(DEFAULT_FORM_DATA);
    setFormError(null);
    setShowUserModal(true);
  }, []);

  const handleEditUser = useCallback((user: User) => {
    if (!isAdmin) return;
    setEditingUserId(user.user_id);
    setFormData({
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      employee_id: user.employee_id || '',
      phone: user.phone || '',
      email: user.email || '',
      pin_hash: '',
      active: user.active,
      org_id: user.org_id,
    });
    setFormError(null);
    setShowUserModal(true);
  }, [isAdmin]);

  const handleSaveUser = useCallback(async () => {
    // Validation
    if (!formData.first_name || !formData.last_name || !formData.employee_id) {
      setFormError('Please fill in Name and Employee ID.');
      return;
    }

    if (!editingUserId && !formData.pin_hash) {
      setFormError('PIN is required for new users.');
      return;
    }

    setIsSaving(true);
    setFormError(null);

    try {
      if (editingUserId) {
        const updates: Partial<User> = {
          first_name: formData.first_name,
          last_name: formData.last_name,
          role: formData.role,
          employee_id: formData.employee_id,
          phone: formData.phone,
          email: formData.email,
          active: formData.active,
        };
        if (formData.pin_hash?.trim()) {
          updates.pin_hash = formData.pin_hash;
        }
        await db.users.update(editingUserId, updates);
      } else {
        const newUser: User = {
          user_id: `u-${Date.now()}`,
          org_id: formData.org_id,
          first_name: formData.first_name,
          last_name: formData.last_name,
          role: formData.role as UserRole,
          pin_hash: formData.pin_hash!,
          employee_id: formData.employee_id,
          phone: formData.phone,
          email: formData.email,
          active: true,
        };
        await db.users.add(newUser);
      }

      setShowUserModal(false);
      setFormData(DEFAULT_FORM_DATA);
      setEditingUserId(null);
      onUserSaved();
    } catch (error) {
      setFormError('Error saving user. Employee ID might be duplicate.');
    } finally {
      setIsSaving(false);
    }
  }, [formData, editingUserId, db, onUserSaved]);

  // -------------------------------------------------------------------------
  // User Detail View
  // -------------------------------------------------------------------------

  const handleViewUserDetail = useCallback(async (user: User) => {
    setSelectedUser(user);
    setSelectedReturnItems(new Set());
    setLoadingPossessions(true);

    try {
      const { items, totalValue } = await getUserPossessions(db, user.user_id);
      setUserPossessions(items);
      setPossessionValue(totalValue);
    } catch (error) {
      console.error('Error loading possessions:', error);
    } finally {
      setLoadingPossessions(false);
    }
  }, [db]);

  const closeDetailModal = useCallback(() => {
    setSelectedUser(null);
    setUserPossessions([]);
    setPossessionValue(0);
    setSelectedReturnItems(new Set());
  }, []);

  const toggleReturnSelection = useCallback((key: string) => {
    setSelectedReturnItems(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  // -------------------------------------------------------------------------
  // Admin Check-In Operation
  // -------------------------------------------------------------------------

  const handleAdminCheckIn = useCallback(async () => {
    if (!selectedUser || selectedReturnItems.size === 0) return;

    if (!confirm(`Are you sure you want to check in ${selectedReturnItems.size} items for ${selectedUser.first_name}?`)) {
      return;
    }

    setIsProcessingReturn(true);

    try {
      const itemsToReturn: CheckoutItem[] = userPossessions
        .filter(possession => selectedReturnItems.has(possession.key))
        .map(possession => ({
          tool_id: possession.item.tool_id,
          item_name: possession.item.item_name,
          quantity: possession.quantity,
          cost_at_checkout_cents: 0,
          unit_of_measure: possession.item.uom,
          is_serialized: possession.item.is_serialized,
          serial_number: possession.serial,
          item_type: possession.item.item_type,
          category: possession.item.category,
          condition: 'good' as const,
        }));

      if (itemsToReturn.length === 0) {
        alert('Error: No items selected to return.');
        return;
      }

      const returnTransaction = {
        checkout_id: `ret-admin-${Date.now()}`,
        org_id: currentUser.org_id,
        employee_id: selectedUser.user_id,
        status: 'completed',
        checkout_timestamp: new Date(),
        items: itemsToReturn,
        synced: false,
        type: 'return' as const,
      };

      // Save checkout record
      await db.checkouts.add(returnTransaction);

      // Update inventory
      await db.transaction('rw', db.tools, async () => {
        for (const item of itemsToReturn) {
          await db.tools.where('tool_id').equals(item.tool_id).modify((tool: any) => {
            if (!tool.is_serialized) {
              tool.qty_on_hand += item.quantity;
            } else {
              tool.qty_on_hand += 1;
              if (item.serial_number) {
                if (!tool.serials) tool.serials = [];
                if (!tool.serials.includes(item.serial_number)) {
                  tool.serials.push(item.serial_number);
                }
              }
            }
          });
        }
      });

      // Sync to server
      syncCheckout(returnTransaction).then(result => {
        if (result.success) {
          db.checkouts.update(returnTransaction.checkout_id, { synced: true });
        }
      });

      // Refresh the modal view
      setSelectedReturnItems(new Set());
      await handleViewUserDetail(selectedUser);

      alert('Items checked in successfully.');
    } catch (error) {
      console.error('Admin Return Failed:', error);
      alert('Failed to process return.');
    } finally {
      setIsProcessingReturn(false);
    }
  }, [selectedUser, selectedReturnItems, userPossessions, currentUser, db, syncCheckout, handleViewUserDetail]);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <div className="user-management">
      {/* Header with Add Button */}
      <div className="user-management__header">
        <h2 className="user-management__title">Staff List</h2>
        <button onClick={handleAddUser} className="btn btn--primary">
          <PlusIcon />
          Add User
        </button>
      </div>

      {/* Filters */}
      <div className="user-management__filters">
        <div className="filter-group">
          <input
            type="text"
            placeholder="Search by name, ID, or email..."
            value={filters.search}
            onChange={e => setSearch(e.target.value)}
            className="filter-input filter-input--search"
            aria-label="Search users"
          />
          <select
            value={filters.role}
            onChange={e => setRole(e.target.value as UserRole | 'all')}
            className="filter-input filter-input--select"
            aria-label="Filter by role"
          >
            <option value="all">All Roles</option>
            <option value="user">User</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </select>
          <select
            value={filters.status}
            onChange={e => setStatus(e.target.value as 'active' | 'inactive' | 'all')}
            className="filter-input filter-input--select"
            aria-label="Filter by status"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          {hasActiveFilters && (
            <button onClick={resetFilters} className="btn btn--ghost btn--sm">
              Clear Filters
            </button>
          )}
        </div>
        <span className="filter-count">
          {filteredUsers.length} of {users.length} users
        </span>
      </div>

      {/* User Table */}
      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Employee ID</th>
              <th>Contact</th>
              <th>Status</th>
              <th className="data-table__actions-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6} className="data-table__empty">
                  {hasActiveFilters ? 'No users match your filters.' : 'No users found.'}
                </td>
              </tr>
            ) : (
              filteredUsers.map(user => (
                <tr
                  key={user.user_id}
                  onClick={() => handleViewUserDetail(user)}
                  className="data-table__row--clickable"
                >
                  <td className="data-table__primary">
                    {user.first_name} {user.last_name}
                  </td>
                  <td>
                    <span className="badge badge--role">{user.role}</span>
                  </td>
                  <td className="data-table__mono">{user.employee_id || '-'}</td>
                  <td className="data-table__secondary">
                    {user.email || user.phone || '-'}
                  </td>
                  <td>
                    <span className={`badge ${user.active ? 'badge--success' : 'badge--inactive'}`}>
                      {user.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="data-table__actions">
                    {isAdmin && (
                      <button
                        onClick={e => { e.stopPropagation(); handleEditUser(user); }}
                        className="btn btn--icon"
                        title="Edit User"
                        aria-label={`Edit ${user.first_name} ${user.last_name}`}
                      >
                        <PencilIcon />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* User Form Modal */}
      {showUserModal && (
        <Modal onClose={() => setShowUserModal(false)}>
          <div className="modal__content">
            <h2 className="modal__title">
              {editingUserId ? 'Edit User' : 'Add Staff Member'}
            </h2>

            {formError && (
              <div className="alert alert--error" role="alert">
                {formError}
              </div>
            )}

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="first_name">First Name *</label>
                <input
                  id="first_name"
                  type="text"
                  value={formData.first_name}
                  onChange={e => setFormData({ ...formData, first_name: e.target.value })}
                  className="form-input"
                  required
                />
              </div>
              <div className="form-field">
                <label htmlFor="last_name">Last Name *</label>
                <input
                  id="last_name"
                  type="text"
                  value={formData.last_name}
                  onChange={e => setFormData({ ...formData, last_name: e.target.value })}
                  className="form-input"
                  required
                />
              </div>
              <div className="form-field form-field--full">
                <label htmlFor="employee_id">Employee ID *</label>
                <input
                  id="employee_id"
                  type="text"
                  value={formData.employee_id}
                  onChange={e => setFormData({ ...formData, employee_id: e.target.value })}
                  className="form-input"
                  required
                />
              </div>
              <div className="form-field">
                <label htmlFor="phone">Phone Number</label>
                <input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  className="form-input"
                  placeholder="(555) 123-4567"
                />
              </div>
              <div className="form-field">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  className="form-input"
                  placeholder="user@example.com"
                />
              </div>
              <div className="form-field">
                <label htmlFor="role">Role *</label>
                <select
                  id="role"
                  value={formData.role}
                  onChange={e => setFormData({ ...formData, role: e.target.value as UserRole })}
                  className="form-input"
                >
                  <option value="user">User</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="pin">PIN Code {!editingUserId && '*'}</label>
                <input
                  id="pin"
                  type="password"
                  inputMode="numeric"
                  value={formData.pin_hash}
                  onChange={e => setFormData({ ...formData, pin_hash: e.target.value })}
                  className="form-input"
                  placeholder={editingUserId ? 'Leave blank to keep current' : 'Enter PIN'}
                />
              </div>
              {editingUserId && (
                <div className="form-field form-field--full">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={formData.active}
                      onChange={e => setFormData({ ...formData, active: e.target.checked })}
                    />
                    <span>Active</span>
                  </label>
                </div>
              )}
            </div>

            <div className="modal__actions">
              <button
                onClick={() => setShowUserModal(false)}
                className="btn btn--secondary"
                disabled={isSaving}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveUser}
                className="btn btn--primary"
                disabled={isSaving}
              >
                {isSaving ? 'Saving...' : editingUserId ? 'Save Changes' : 'Create User'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* User Detail Modal with Admin Return */}
      {selectedUser && (
        <Modal onClose={closeDetailModal}>
          <div className="modal__content user-detail">
            {/* User Info Header */}
            <div className="user-detail__header">
              <div>
                <h2 className="user-detail__name">
                  {selectedUser.first_name} {selectedUser.last_name}
                </h2>
                <div className="user-detail__badges">
                  <span className="badge badge--role">{selectedUser.role}</span>
                  <span className={`badge ${selectedUser.active ? 'badge--success' : 'badge--inactive'}`}>
                    {selectedUser.active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="user-detail__contact">
                  {selectedUser.email && <p>Email: {selectedUser.email}</p>}
                  {selectedUser.phone && <p>Phone: {selectedUser.phone}</p>}
                </div>
              </div>
              <div className="user-detail__id">
                <span className="label">Employee ID</span>
                <span className="value">{selectedUser.employee_id || 'N/A'}</span>
              </div>
            </div>

            {/* Possessions List */}
            <div className="user-detail__possessions">
              <div className="user-detail__possessions-header">
                <h3>Current Possessions</h3>
                <span className="user-detail__value">
                  Total Value: ${(possessionValue / 100).toFixed(2)}
                </span>
              </div>

              {loadingPossessions ? (
                <div className="loading-state">Loading possessions...</div>
              ) : userPossessions.length === 0 ? (
                <p className="empty-state">No tools or equipment currently checked out.</p>
              ) : (
                <div className="possession-list">
                  {userPossessions.map(item => (
                    <label
                      key={item.key}
                      className={`possession-item ${selectedReturnItems.has(item.key) ? 'possession-item--selected' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedReturnItems.has(item.key)}
                        onChange={() => toggleReturnSelection(item.key)}
                        className="possession-item__checkbox"
                      />
                      <div className="possession-item__content">
                        <div className="possession-item__main">
                          <span className="possession-item__name">{item.item.item_name}</span>
                          <span className="possession-item__qty">x{item.quantity}</span>
                        </div>
                        <div className="possession-item__meta">
                          <span>Checked Out: {new Date(item.checkoutDate).toLocaleDateString()}</span>
                          {item.serial && <span className="mono">S/N: {item.serial}</span>}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="modal__actions">
              {selectedReturnItems.size > 0 && (
                <button
                  onClick={handleAdminCheckIn}
                  disabled={isProcessingReturn}
                  className="btn btn--primary btn--full"
                >
                  {isProcessingReturn
                    ? 'Processing...'
                    : `Check In Selected (${selectedReturnItems.size})`}
                </button>
              )}
              <button
                onClick={closeDetailModal}
                disabled={isProcessingReturn}
                className="btn btn--secondary btn--full"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ============================================================================
// Shared Modal Component
// ============================================================================

interface ModalProps {
  readonly children: React.ReactNode;
  readonly onClose: () => void;
}

function Modal({ children, onClose }: ModalProps) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <button onClick={onClose} className="modal__close" aria-label="Close modal">
          <CloseIcon />
        </button>
        {children}
      </div>
    </div>
  );
}

// ============================================================================
// Icons
// ============================================================================

function PlusIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export default UserManagement;
