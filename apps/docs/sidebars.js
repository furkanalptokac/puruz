const group = (label, items) => ({ type: 'category', label, items, collapsed: false });

export default {
  guides: [
    'quickstart',
    group('Widget', ['widget-integrations', 'widget-language', 'report-diagnostics', 'screenshots', 'screen-recordings']),
    group('Dashboard', ['triage', 'dashboard-language', 'email-verification']),
    group('Operations', ['development', 'storage', 'configuration']),
    'api',
    'contributing',
  ],
};
