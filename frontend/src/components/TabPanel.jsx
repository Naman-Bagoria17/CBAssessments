import React from 'react';

/**
 * TabPanel — wraps a tab's content to provide a smooth fade-in-up
 * animation whenever the panel mounts (i.e. the tab is switched to).
 * Uses a keyed `key` prop from the parent to remount on tab change.
 */
const TabPanel = ({ children, className = '' }) => (
  <div className={`tab-panel ${className}`}>
    {children}
  </div>
);

export default TabPanel;
