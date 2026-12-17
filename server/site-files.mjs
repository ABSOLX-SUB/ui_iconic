// The only files the browser may open from each project folder.
// Add a new browser file here once; the local server and the build both read this list.
// Main Web also serves everything in its assets folder.
export const SITE_FILES = {
  'Main Web': ['index.html', 'styles.css', 'app.js', 'core.js', 'platform.js', 'platform-core.js', 'platform-data.js', 'config.js', 'favicon.svg'],
  'Super Admin': ['index.html', 'platform-app.js', 'platform-admin.css', 'app.js', 'data.js', 'model.js', 'views.js', 'styles.css', 'data-hub.js', 'hospitality.js', 'salon.js', 'healthcare.js', 'appointment-workflow.js', 'client-work.js', 'industry-catalog.js', 'industry-workspaces.js', 'cost-planning.js', 'service-credits.js', 'voice-lab.js', 'client-invitations.js', 'client-support.js', 'client-workspace.js', 'workspace-agent-config.js', 'super-admin-home.css', 'client-sync.js'],
  'Client Dashboard': ['index.html', 'platform-app.js', 'platform-client.css', 'app.js', 'model.js', 'views.js', 'styles.css', 'api.js', 'assistant.js', 'sample-ui.js', 'soul.js', 'outcome-ui.js', 'healthcare-ui.js', 'appointment-journey.js', 'operations.js', 'connections.js', 'call-activity.js', 'agent-operations.js', 'visual-overview.js', 'overview-layout.js', 'onboarding.js', 'onboarding.css', 'client-dashboard.css'],
};
