# Automation Structure Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve reliability and maintainability while keeping the current automation interface, data model, and active features intact.

**Architecture:** Keep `index.html` as the main entry point and preserve existing module paths and global contracts. Apply bounded fixes at the Apps Script archive boundary and the Case Center workflow boundary, then document the architecture and add dependency-free regression checks.

**Tech Stack:** Existing JavaScript modules, Google Apps Script, Google Drive, Node.js built-in test runner, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-12-automation-structure-design.md`

## Global Constraints

- Do not change the visual design or existing navigation labels.
- Do not rename DOM IDs, persisted storage keys, or the case data model.
- Keep Google Drive as the persistent source of truth.
- Do not move or delete documents during this cleanup.
- Do not publish Apps Script automatically or change its deployment URL.

## Review Focus

- Same applicant name and national code with different `caseId` values must not share one folder.
- Legacy folders with multiple case tags or untagged documents must stop safely rather than silently attach to a new case.
- A case ID that is a prefix of another case ID must not match its folder tag.
- Simultaneous OTP requests must not bypass the per-email cache cooldown.
- Existing-operation cases must reach the inquiry matrix before ordinary documents and must not reach history before all prerequisites are met.

---

### Task 1: Protect Drive folder identity

**Files:** `apps-script/Code.gs`, `tests/automation-structure.test.js`

- [x] Add regression tests for single empty legacy-folder adoption, rejection of populated untagged folders, second-case separation, repeat lookup, shared-folder fail-closed behavior, and exact tag matching.
- [x] Match a folder only when one complete case-tag line equals the requested case ID.
- [x] Keep a unique untagged legacy folder attached to its existing case.
- [x] Create a deterministic case-specific folder for new cases when a same-name folder already belongs to another case.
- [x] Stop safely when a folder is already tagged to multiple cases.

### Task 2: Serialize OTP state transitions

**Files:** `apps-script/Code.gs`, `tests/automation-structure.test.js`

- [x] Guard `requestLoginCode` with ScriptLock, using the same 5-second acquisition window as verification.
- [x] Release the lock on both success and error.
- [x] Return a BUSY response when the lock is not available.

### Task 3: Enforce existing-operation sequence

**Files:** `nezam-case-center.js`, `nezam-regulatory-case.js`, `index.html`, `tests/automation-structure.test.js`

- [x] Calculate the next step in the order: land-use result, all seven positive inquiries, ordinary operation documents, history.
- [x] Centralize navigation blockers in a pure helper so manual navigation and the suggested-next-step card agree.
- [x] Align the regulatory module's secondary navigation guard.
- [x] Refresh cache keys for the two changed active modules.

### Task 4: Remove stale entry point and document the structure

**Files:** `driveForm` (delete), `README.md`, `docs/ARCHITECTURE.md`, `apps-script/DEPLOY.md`

- [x] Remove the standalone API v1 form that bypasses the current OTP/API v2 contract.
- [x] Document runtime boundaries, active modules, legacy modules and deployment ownership.
- [x] Document fail-closed behavior for already-shared legacy folders.

### Task 5: Add dependency-free CI regression checks

**Files:** `tests/automation-structure.test.js`, `.github/workflows/automation-structure.yml`

- [x] Parse every local script referenced by the main page and the Apps Script backend.
- [x] Run targeted regression tests without installing application dependencies.
