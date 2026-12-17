import React from 'react';

export default function WorkflowPlaceholder() {
  return (
    <div className="workflow-placeholder" role="img" aria-label="Placeholder for the From signal to outcome product image">
      <div className="placeholder-grid" aria-hidden="true" />
      <div className="placeholder-content">
        <span className="placeholder-icon" aria-hidden="true">▧</span>
        <strong>From signal to outcome</strong>
        <span>Product image placeholder</span>
      </div>
    </div>
  );
}
