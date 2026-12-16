# Applicant photo editing
1. Test the real mobile upload page with fabricated images, camera picker and local picker; verify crop geometry and exact raw bytes after undo.
2. Add a local-only modal for trim edges, rotate and optionally reduce output dimensions. Show the preview and output size before confirming. Keep the selected original for cancel and restore.
3. Re-run blank-image checks on the derivative; reject unreadable or oversized results. Do not modify PDFs, received files, SMS, or backend.
4. Test batching, cancel, image edits, original restore, upload and fit at mobile width. Publish only after verification.
