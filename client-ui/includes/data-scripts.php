<?php
/**
 * data-scripts.php: scripts every public News / Announcements / Events page loads BEFORE its own.
 * They are the data layer of the admin prototype (admin-ui/js), so the public pages share the admin
 * helpers; content itself comes from the Laravel API (client-ui/js/public-data.js).
 *   $pageScripts = array_merge(require __DIR__ . '/../includes/data-scripts.php', ['client-ui/js/news.js']);
 */
return [
    'admin-ui/js/config.js',
    'admin-ui/js/sanitize.js',
    'admin-ui/js/ui.js',
    'admin-ui/js/announcement-rules.js',
    'admin-ui/js/event-rules.js',
    'client-ui/js/public-ui.js',
    'client-ui/js/public-data.js',
];
