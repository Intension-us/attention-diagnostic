'use strict';
(function() {
  window.Apps = window.Apps || {};
  window.Apps.pinterest = {
    render(container, config) {
      container.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#555;font-size:14px;">App coming soon</div>';
    },
    onAction(cb) { /* stub */ },
    getMetrics() { return { clicks: 0, errors: 0, duration: 0 }; },
    destroy() {}
  };
})();
