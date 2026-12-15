# Office 636 SMS inbox Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Review office SMS alongside the management calendar.
**Architecture:** Read-only OTP-gated Apps Script action and vanilla JS inbox; pure suggestion functions.
**Tech Stack:** Apps Script, vanilla JS, node:test, Playwright.
**Spec:** docs/superpowers/specs/2026-12-15-office-inbox-design.md

- [ ] Add failing route, filtering, ambiguity and draft tests.
- [ ] Add the bounded SMS.ir read action, restricted to an enabled line and allowed accounts.
- [ ] Mount inbox next to calendar, manually refresh, clear on logout, render text only and keep drafts read-only.
- [ ] Verify mixed lines, duplicate senders, malicious message text, in-flight logout, and mobile UI.
- [ ] Verify full-suite delta, stage PR; release UI/backend separately and activate only upon live receipt verification.
