# Project overview

## Problem and users

SmartJob helps individual job seekers organize application details, dates, and outcomes in one browser workspace. It is designed for a single user working locally.

## Main workflows

1. Review dashboard counts and status distribution. A new browser workspace starts with sample records.
2. Add or edit an application with its company, title, date, status, and optional details. Confirm before deleting a record.
3. Use My Applications to search, filter by status or date, and sort the list.
4. Browse monthly Calendar events, inspect details, and review upcoming interviews.
5. Explore Analytics for status counts, monthly submissions, cumulative trends, and current-status conversion shares. Apply date and status filters as needed.
6. Open Settings to change the local profile, theme, or default application status. Export records as JSON or CSV, import a validated JSON backup with confirmation, or confirm clearing records.

## Technical architecture

The React app shell owns application and settings state and provides hash-based navigation. All views derive their data from the same application list. The LocalStorage hook reads and writes versioned values. CSS Modules scope component styles, with global theme variables for light and dark appearance. Chart.js renders the Analytics charts.

## Implementation decisions

- Keep filtering and analytics calculations in reusable JavaScript utilities.
- Validate application dates and unique IDs when loading or importing records.
- Preserve invalid stored application data during ordinary edits. A confirmed import or clear can replace it.
- Use labeled dialogs and restore focus when they close.
- Export application records in a versioned JSON format and a quoted CSV format. JSON import replaces the current list after validation and confirmation.

## Current limitations

- Persistence is limited to the current browser and origin.
- Profile and preferences are excluded from application backups.
- Analytics uses current status shares and does not track historical stage transitions.
- No accounts, server, or synchronization are implemented.

## Future roadmap

Possible future work includes optional synchronization, status history, and broader automated browser tests.
