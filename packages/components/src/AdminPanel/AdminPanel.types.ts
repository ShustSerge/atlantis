/**
 * AdminPanel Type Definitions
 *
 * These types define the data structures and props for the admin panel components.
 */

// ============================================================================
// Core Entity Types
// ============================================================================

export type UserRole = 'user' | 'manager' | 'admin';
export type JobStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';
export type CheckoutType = 'checkout' | 'return';
export type ItemType = 'tool' | 'equipment' | 'material';
export type ReturnStatus = 'pending_return' | 'returned_completed';
export type ItemCondition = 'good' | 'fair' | 'poor' | 'damaged';

export interface User {
  readonly user_id: string;
  readonly org_id: string;
  readonly first_name: string;
  readonly last_name: string;
  readonly role: UserRole;
  readonly pin_hash: string;
  readonly employee_id?: string;
  readonly phone?: string;
  readonly email?: string;
  readonly active: boolean;
}

export interface InventoryItem {
  readonly tool_id: string;
  readonly item_name: string;
  readonly category: string;
  readonly item_type: ItemType;
  readonly uom: string;
  readonly qty_on_hand: number;
  readonly avg_cost_cents?: number;
  readonly outside_price_cents?: number;
  readonly is_serialized: boolean;
  readonly serials?: string[];
}

export interface CheckoutItem {
  readonly tool_id: string;
  readonly item_name: string;
  readonly quantity: number;
  readonly cost_at_checkout_cents: number;
  readonly unit_of_measure: string;
  readonly is_serialized?: boolean;
  readonly serial_number?: string;
  readonly item_type: ItemType;
  readonly category: string;
  readonly condition?: ItemCondition;
}

export interface Checkout {
  readonly checkout_id: string;
  readonly org_id: string;
  readonly employee_id: string;
  readonly status: string;
  readonly checkout_timestamp: Date;
  readonly items: CheckoutItem[];
  readonly synced: boolean;
  readonly type: CheckoutType;
  readonly jobber_job_number?: string;
}

export interface LoginLog {
  readonly log_id: string;
  readonly user_id: string;
  readonly timestamp: Date;
  readonly photo_data_url?: string;
}

export interface SpecialOrderItem {
  readonly id: string;
  readonly itemName: string;
  readonly vendor: string;
  readonly quantity: number;
  readonly uom: string;
  readonly orderDate: Date;
  readonly originalPriceCents?: number;
  readonly clientPriceCents?: number;
  readonly isReturned?: boolean;
  readonly returnStatus?: ReturnStatus;
  readonly notes?: string;
}

export interface JobberJob {
  readonly id: string;
  readonly jobNumber: string;
  readonly clientName: string;
  readonly clientLastName?: string;
  readonly address: string;
  readonly title?: string;
  readonly phone?: string;
  readonly email?: string;
  readonly active: boolean;
  readonly status: JobStatus;
  readonly soldDate?: Date;
  readonly installDate?: Date;
  readonly jobTotal?: number;
  readonly assignedCrew?: string;
  readonly specialOrders?: SpecialOrderItem[];
}

// ============================================================================
// Component Props Types
// ============================================================================

export type AdminTab = 'users' | 'jobs' | 'reports' | 'special_orders' | 'security';

export interface AdminPanelProps {
  /** Current logged-in user */
  readonly user: User;
  /** Callback when navigating back */
  readonly onBack: () => void;
  /** Initial tab to display */
  readonly initialTab?: AdminTab;
  /** Custom class name */
  readonly className?: string;
}

export interface TabConfig {
  readonly id: AdminTab;
  readonly label: string;
  readonly icon: React.ReactNode;
  readonly requiresAdmin?: boolean;
}

// ============================================================================
// Display/Computed Types
// ============================================================================

export interface PossessionDisplay {
  readonly key: string;
  readonly item: InventoryItem;
  readonly quantity: number;
  readonly serial?: string;
  readonly checkoutDate: Date;
}

export interface UserPossessionSummary {
  readonly user: User;
  readonly itemCount: number;
  readonly totalValue: number;
  readonly items: PossessionDisplay[];
}

export interface ActivityLogEntry extends Checkout {
  readonly userName: string;
}

export interface EnrichedLoginLog extends LoginLog {
  readonly userName: string;
  readonly employeeId: string;
}

export interface EnrichedSpecialOrder extends SpecialOrderItem {
  readonly job: string;
  readonly jobId: string;
}

// ============================================================================
// Form State Types
// ============================================================================

export interface UserFormData {
  first_name: string;
  last_name: string;
  role: UserRole;
  employee_id: string;
  phone?: string;
  email?: string;
  pin_hash?: string;
  active: boolean;
  org_id: string;
}

export interface JobFormData {
  jobNumber: string;
  clientName: string;
  clientLastName?: string;
  address: string;
  title?: string;
  phone?: string;
  email?: string;
  soldDate?: Date;
  installDate?: Date;
  jobTotal?: number;
  assignedCrew?: string;
  active: boolean;
  status: JobStatus;
}

// ============================================================================
// Action/Event Types
// ============================================================================

export interface AdminReturnPayload {
  readonly userId: string;
  readonly items: CheckoutItem[];
  readonly adminUserId: string;
}

export interface DataLoadingState {
  readonly isLoading: boolean;
  readonly error: Error | null;
}

// ============================================================================
// Filter Types
// ============================================================================

export interface UserFilters {
  readonly search: string;
  readonly role: UserRole | 'all';
  readonly status: 'active' | 'inactive' | 'all';
}

export interface JobFilters {
  readonly search: string;
  readonly status: JobStatus | 'all';
}

export interface SpecialOrderFilters {
  readonly search: string;
  readonly returnStatus: 'all' | 'active' | 'pending_return' | 'returned_completed';
}
