---
title: "Upgrading"
section: upgrading
order: 7
description: "What changes between versions, and what a data refresh does."
---

## Version 0.1.0

The first version. Nothing to upgrade from.

## A data refresh

The data is rebuilt from its sources from time to time (`pnpm refresh`), and the version number says when. A refresh changes the names and the counts, so a seed gives different people after it: the same seed gives the same people only within one version of the package. Pin the version where a test must never change, and check the changelog before you move.

A refresh never removes an export or changes what a function takes. When one does, the version's major number changes, and this page says what to change.
