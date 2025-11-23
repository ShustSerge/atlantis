import React, { useState } from 'react';
import type { EnrichedLoginLog } from '../AdminPanel.types';

interface SecurityLogsTabProps {
  readonly loginLogs: EnrichedLoginLog[];
}

/**
 * Security logs tab showing user login history with photo captures
 */
export function SecurityLogsTab({ loginLogs }: SecurityLogsTabProps) {
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  return (
    <div className="security-logs-tab">
      <h2 className="security-logs-tab__title">User Login History</h2>

      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Employee</th>
              <th>ID</th>
              <th>Capture</th>
            </tr>
          </thead>
          <tbody>
            {loginLogs.length === 0 ? (
              <tr>
                <td colSpan={4} className="data-table__empty">
                  No login records found.
                </td>
              </tr>
            ) : (
              loginLogs.map(log => (
                <tr key={log.log_id}>
                  <td className="data-table__mono data-table__secondary">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="data-table__primary">{log.userName}</td>
                  <td className="data-table__mono data-table__secondary">
                    {log.employeeId}
                  </td>
                  <td>
                    {log.photo_data_url ? (
                      <button
                        onClick={() => setSelectedPhoto(log.photo_data_url!)}
                        className="security-logs-tab__photo-btn"
                        aria-label="View login photo"
                      >
                        <img
                          src={log.photo_data_url}
                          alt="Login capture"
                          className="security-logs-tab__thumbnail"
                        />
                      </button>
                    ) : (
                      <span className="data-table__error">No Image</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Photo Modal */}
      {selectedPhoto && (
        <div className="modal-overlay" onClick={() => setSelectedPhoto(null)}>
          <div className="modal modal--photo" onClick={e => e.stopPropagation()}>
            <img
              src={selectedPhoto}
              alt="Full size login capture"
              className="security-logs-tab__full-photo"
            />
            <button
              onClick={() => setSelectedPhoto(null)}
              className="btn btn--secondary btn--full"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default SecurityLogsTab;
