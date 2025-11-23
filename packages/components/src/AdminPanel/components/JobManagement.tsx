import React, { useState, useCallback } from 'react';
import type { JobberJob, JobFormData, JobStatus } from '../AdminPanel.types';
import { useJobFilters } from '../hooks/useFilters';

interface JobManagementProps {
  readonly jobs: JobberJob[];
  readonly db: any;
  readonly onJobSaved: () => void;
}

const DEFAULT_JOB_FORM: JobFormData = {
  jobNumber: '',
  clientName: '',
  clientLastName: '',
  address: '',
  title: '',
  phone: '',
  email: '',
  soldDate: undefined,
  installDate: undefined,
  jobTotal: undefined,
  assignedCrew: '',
  active: true,
  status: 'open',
};

/**
 * Job management tab with list and form views
 */
export function JobManagement({ jobs, db, onJobSaved }: JobManagementProps) {
  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [formData, setFormData] = useState<JobFormData>(DEFAULT_JOB_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Filtering
  const {
    filters,
    setSearch,
    setStatus,
    resetFilters,
    filteredJobs,
    hasActiveFilters,
  } = useJobFilters(jobs);

  // -------------------------------------------------------------------------
  // Job CRUD Operations
  // -------------------------------------------------------------------------

  const handleAddJob = useCallback(() => {
    setEditingJobId(null);
    setFormData(DEFAULT_JOB_FORM);
    setFormError(null);
    setViewMode('form');
  }, []);

  const handleEditJob = useCallback((job: JobberJob) => {
    setEditingJobId(job.id);
    setFormData({
      jobNumber: job.jobNumber,
      clientName: job.clientName,
      clientLastName: job.clientLastName || '',
      address: job.address,
      title: job.title || '',
      phone: job.phone || '',
      email: job.email || '',
      soldDate: job.soldDate,
      installDate: job.installDate,
      jobTotal: job.jobTotal,
      assignedCrew: job.assignedCrew || '',
      active: job.active,
      status: job.status,
    });
    setFormError(null);
    setViewMode('form');
  }, []);

  const handleSaveJob = useCallback(async () => {
    // Validation
    if (!formData.clientName || !formData.jobNumber || !formData.address) {
      setFormError('Client Name, Job Number, and Address are required.');
      return;
    }

    setIsSaving(true);
    setFormError(null);

    try {
      if (editingJobId) {
        await db.jobs.update(editingJobId, {
          jobNumber: formData.jobNumber,
          clientName: formData.clientName,
          clientLastName: formData.clientLastName,
          address: formData.address,
          title: formData.title,
          phone: formData.phone,
          email: formData.email,
          soldDate: formData.soldDate,
          installDate: formData.installDate,
          jobTotal: formData.jobTotal,
          assignedCrew: formData.assignedCrew,
          status: formData.status,
          active: formData.active,
        });
      } else {
        const newJob: JobberJob = {
          id: `job-${Date.now()}`,
          clientName: formData.clientName,
          clientLastName: formData.clientLastName,
          jobNumber: formData.jobNumber,
          address: formData.address,
          title: formData.title || '',
          phone: formData.phone,
          email: formData.email,
          active: true,
          status: 'open',
          soldDate: formData.soldDate,
          installDate: formData.installDate,
          jobTotal: formData.jobTotal,
          assignedCrew: formData.assignedCrew,
        };
        await db.jobs.add(newJob);
      }

      setViewMode('list');
      setFormData(DEFAULT_JOB_FORM);
      setEditingJobId(null);
      onJobSaved();
    } catch (error) {
      setFormError('Error saving job. Please check your inputs.');
    } finally {
      setIsSaving(false);
    }
  }, [formData, editingJobId, db, onJobSaved]);

  const handleCancel = useCallback(() => {
    setViewMode('list');
    setFormData(DEFAULT_JOB_FORM);
    setEditingJobId(null);
    setFormError(null);
  }, []);

  // -------------------------------------------------------------------------
  // Render List View
  // -------------------------------------------------------------------------

  if (viewMode === 'list') {
    return (
      <div className="job-management">
        {/* Header */}
        <div className="job-management__header">
          <h2 className="job-management__title">Client Jobs</h2>
          <button onClick={handleAddJob} className="btn btn--primary">
            <PlusIcon />
            Add Job
          </button>
        </div>

        {/* Filters */}
        <div className="job-management__filters">
          <div className="filter-group">
            <input
              type="text"
              placeholder="Search jobs..."
              value={filters.search}
              onChange={e => setSearch(e.target.value)}
              className="filter-input filter-input--search"
              aria-label="Search jobs"
            />
            <select
              value={filters.status}
              onChange={e => setStatus(e.target.value as JobStatus | 'all')}
              className="filter-input filter-input--select"
              aria-label="Filter by status"
            >
              <option value="all">All Status</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            {hasActiveFilters && (
              <button onClick={resetFilters} className="btn btn--ghost btn--sm">
                Clear Filters
              </button>
            )}
          </div>
          <span className="filter-count">
            {filteredJobs.length} of {jobs.length} jobs
          </span>
        </div>

        {/* Job Table */}
        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Job Number</th>
                <th>Client Name</th>
                <th>Address</th>
                <th>Contact</th>
                <th>Status</th>
                <th className="data-table__actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="data-table__empty">
                    {hasActiveFilters ? 'No jobs match your filters.' : 'No jobs found.'}
                  </td>
                </tr>
              ) : (
                filteredJobs.map(job => (
                  <tr key={job.id} className="data-table__row">
                    <td className="data-table__primary data-table__mono">
                      {job.jobNumber}
                    </td>
                    <td>
                      <div className="data-table__primary">
                        {job.clientName} {job.clientLastName}
                      </div>
                      {job.title && (
                        <div className="data-table__secondary">{job.title}</div>
                      )}
                    </td>
                    <td className="data-table__secondary">{job.address}</td>
                    <td className="data-table__secondary">
                      {job.phone && <div>P: {job.phone}</div>}
                      {job.email && <div>E: {job.email}</div>}
                      {!job.phone && !job.email && '-'}
                    </td>
                    <td>
                      <StatusBadge status={job.status} />
                    </td>
                    <td className="data-table__actions">
                      <button
                        onClick={() => handleEditJob(job)}
                        className="btn btn--icon"
                        title="Edit Job"
                        aria-label={`Edit job ${job.jobNumber}`}
                      >
                        <PencilIcon />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Render Form View
  // -------------------------------------------------------------------------

  return (
    <div className="job-management job-management--form">
      <div className="job-form__header">
        <h2 className="job-form__title">
          {editingJobId ? 'Edit Job Details' : 'Create New Job'}
        </h2>
        <button onClick={handleCancel} className="btn btn--ghost">
          Cancel
        </button>
      </div>

      {formError && (
        <div className="alert alert--error" role="alert">
          {formError}
        </div>
      )}

      <div className="job-form">
        {/* Client Details Section */}
        <section className="form-section">
          <h3 className="form-section__title">Client Details</h3>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="clientName">Client First Name *</label>
              <input
                id="clientName"
                type="text"
                value={formData.clientName}
                onChange={e => setFormData({ ...formData, clientName: e.target.value })}
                className="form-input"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="clientLastName">Client Last Name</label>
              <input
                id="clientLastName"
                type="text"
                value={formData.clientLastName}
                onChange={e => setFormData({ ...formData, clientLastName: e.target.value })}
                className="form-input"
              />
            </div>
          </div>
        </section>

        {/* Job Information Section */}
        <section className="form-section">
          <h3 className="form-section__title">Job Information</h3>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="jobNumber">Job Number *</label>
              <input
                id="jobNumber"
                type="text"
                value={formData.jobNumber}
                onChange={e => setFormData({ ...formData, jobNumber: e.target.value })}
                className="form-input"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="title">Job Title</label>
              <input
                id="title"
                type="text"
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                className="form-input"
              />
            </div>
            <div className="form-field form-field--full">
              <label htmlFor="address">Site Address *</label>
              <input
                id="address"
                type="text"
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
                className="form-input"
                required
              />
            </div>
          </div>
        </section>

        {/* Contact Info Section */}
        <section className="form-section">
          <h3 className="form-section__title">Contact Info</h3>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="jobPhone">Phone</label>
              <input
                id="jobPhone"
                type="tel"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="form-input"
              />
            </div>
            <div className="form-field">
              <label htmlFor="jobEmail">Email</label>
              <input
                id="jobEmail"
                type="email"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="form-input"
              />
            </div>
          </div>
        </section>

        {/* Logistics & Financials Section */}
        <section className="form-section">
          <h3 className="form-section__title">Logistics & Financials</h3>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="soldDate">Sold Date</label>
              <input
                id="soldDate"
                type="date"
                value={formData.soldDate ? new Date(formData.soldDate).toISOString().split('T')[0] : ''}
                onChange={e => setFormData({ ...formData, soldDate: e.target.value ? new Date(e.target.value) : undefined })}
                className="form-input"
              />
            </div>
            <div className="form-field">
              <label htmlFor="installDate">Install Date</label>
              <input
                id="installDate"
                type="date"
                value={formData.installDate ? new Date(formData.installDate).toISOString().split('T')[0] : ''}
                onChange={e => setFormData({ ...formData, installDate: e.target.value ? new Date(e.target.value) : undefined })}
                className="form-input"
              />
            </div>
            <div className="form-field">
              <label htmlFor="assignedCrew">Assigned Crew</label>
              <input
                id="assignedCrew"
                type="text"
                value={formData.assignedCrew}
                onChange={e => setFormData({ ...formData, assignedCrew: e.target.value })}
                className="form-input"
              />
            </div>
            <div className="form-field">
              <label htmlFor="jobTotal">Job Total ($)</label>
              <input
                id="jobTotal"
                type="number"
                step="0.01"
                value={formData.jobTotal || ''}
                onChange={e => setFormData({ ...formData, jobTotal: e.target.value ? parseFloat(e.target.value) : undefined })}
                className="form-input"
              />
            </div>
          </div>
        </section>

        {/* Status Section (only for editing) */}
        {editingJobId && (
          <section className="form-section">
            <h3 className="form-section__title">Status</h3>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="status">Job Status</label>
                <select
                  id="status"
                  value={formData.status}
                  onChange={e => setFormData({ ...formData, status: e.target.value as JobStatus })}
                  className="form-input"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div className="form-field">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={formData.active}
                    onChange={e => setFormData({ ...formData, active: e.target.checked })}
                  />
                  <span>Active</span>
                </label>
              </div>
            </div>
          </section>
        )}

        {/* Form Actions */}
        <div className="form-actions">
          <button onClick={handleCancel} className="btn btn--secondary" disabled={isSaving}>
            Cancel
          </button>
          <button onClick={handleSaveJob} className="btn btn--primary" disabled={isSaving}>
            {isSaving ? 'Saving...' : editingJobId ? 'Save Job' : 'Create Job'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Helper Components
// ============================================================================

function StatusBadge({ status }: { status: JobStatus }) {
  const statusConfig: Record<JobStatus, { label: string; className: string }> = {
    open: { label: 'Open', className: 'badge--info' },
    in_progress: { label: 'In Progress', className: 'badge--warning' },
    completed: { label: 'Completed', className: 'badge--success' },
    cancelled: { label: 'Cancelled', className: 'badge--inactive' },
  };

  const config = statusConfig[status];
  return <span className={`badge ${config.className}`}>{config.label}</span>;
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

export default JobManagement;
