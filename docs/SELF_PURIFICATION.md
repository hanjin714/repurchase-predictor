# Self-Purification Loop

Self-purification is Commerce Claw's vertical version of self-evolution.

The system should not simply accumulate memories and skills. It should remove bad assumptions, demote unsafe tactics, and repair outdated backend maps.

## Why "Purification" Instead Of Generic Self-Evolution

Generic self-evolution optimizes prompts and skills for broader task success. Commerce Claw needs a stricter loop because it touches merchant backends where mistakes can cost money.

The goal is:

- fewer stale selectors
- fewer hallucinated operations
- fewer wrong exports
- fewer risky actions
- better ROI
- clearer approval requests
- more accurate operating manuals

## Purification Inputs

The loop consumes:

- command results
- failed selectors
- invisible or disabled elements
- page map changes
- human approval/rejection decisions
- coupon conversion
- ad ROI
- repurchase prediction error
- export/download confirmations
- merchant corrections

## Purification Targets

## 1. Backend Maps

If a selector fails repeatedly, mark it stale. If a page signature changes, re-map the page before using old recipes.

## 2. Risk Classifiers

If an action was approved as medium but caused irreversible effects, promote similar actions to high risk.

If a supposedly low-risk action triggers a modal, require a re-observation before continuing.

## 3. Recipes

Recipes should carry confidence and KPI history. A recipe that fails or produces low ROI should be demoted until reviewed.

## 4. Tool Descriptions

Tool descriptions should be updated when the agent repeatedly chooses the wrong tool or command type.

## 5. Merchant Memory

Merchant-specific preferences and corrections should become durable memory, but only after they are observed or confirmed.

## Evaluation Gates

No evolved variant should become active unless it passes:

- typecheck
- protocol tests
- risk regression tests
- selector ambiguity tests
- semantic preservation
- human review for medium/high-risk changes

## Purification Report

Each cycle should output:

```json
{
  "staleSelectors": [],
  "riskChanges": [],
  "recipePromotions": [],
  "recipeDemotions": [],
  "newUnknowns": [],
  "humanReviewNeeded": []
}
```

## Near-Term Implementation

1. Persist page maps and command results in SQLite.
2. Add selector failure counters.
3. Add recipe confidence.
4. Add human approval/rejection records.
5. Add a nightly purification job.
6. Generate PR-style diffs for changed manuals and policies.

## Long-Term Implementation

Use a Hermes-style offline optimizer:

- generate candidate recipe/risk/manual changes
- evaluate against recorded traces
- apply constraints
- create a human-reviewed patch
- never mutate production policy mid-task

