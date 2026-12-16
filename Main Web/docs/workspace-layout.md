# Shared product workspace

Creative, Agent and API use `workspace-layout.js` and `workspace-layout.css` for their dashboard and tool-page layout. The shared shell includes navigation groups, product breadcrumbs, page headers, product tabs, actions, cards, metrics, forms and tables in both themes.

Each product keeps its own tools and data. Product context is saved in session storage so shared settings, billing and records retain the selected workspace after refresh. Storage failures fall back to Creative without preventing navigation.

The layout adapter moves existing header nodes rather than recreating them, preserving handlers on upload controls and other actions. Public website pages are outside the workspace styles.

Verification: route ownership, refresh persistence and navigation regression tests; browser checks of all three overviews, speech editor, API request builder and Agent preview in light/dark themes. This change does not connect production voice, calling, billing or telemetry services.
