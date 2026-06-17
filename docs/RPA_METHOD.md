# RPA Methodology

Commerce Claw's RPA logic is not "find a selector and click it." It is a constrained operating method for learning and acting inside merchant backends.

## Principle 1: Learn Before Acting

The first visit to a merchant backend is a learning session. The agent should map pages, navigation, buttons, tables, forms, drawers, and modals before attempting any business operation.

## Principle 2: Prefer Semantic Evidence

Target selection should prefer:

1. ARIA labels and roles
2. test ids and stable ids
3. form labels and placeholders
4. visible text
5. local context such as headings or modal titles
6. DOM path only as a fallback

## Principle 3: Never Trust One Signal

A planned action should be supported by at least two signals whenever possible:

- label + inferred action
- selector quality + context
- table headers + URL pattern
- form fields + modal title

If only one weak signal exists, the agent should observe more or ask for confirmation.

## Principle 4: Use A Risk Ceiling

Planning always has a maximum allowed risk.

- data reading: `read`
- navigation and filters: `low`
- exports, saves, coupon drafts: `medium`
- sends, deletes, refunds, ad pauses, publishes: `high`

The extension executes only `read` and `low` by default.

## Principle 5: Re-Observe After State Changes

Every click that opens a drawer, modal, tab, or new page invalidates the old page map. The extension should re-observe before the next command.

## Principle 6: Fail Closed

When something is ambiguous:

- do not click
- do not fill
- do not export
- do not send

Instead, read more context, queue approval, or request a human label.

## Operating Loop

```text
Observe page
  -> classify elements
  -> build or update backend graph
  -> plan low-risk preconditions
  -> execute low-risk commands
  -> re-observe
  -> queue medium/high-risk actions for approval
  -> record outcome
  -> update manual
```

## Minimum Page Map Quality

A page map is good enough for planning only when it has:

- a valid URL and page signature
- visible elements with labels
- at least one selector candidate per executable element
- confidence scores
- table/form/modal context when present
- no sensitive field values

## Human Feedback Hooks

The agent should ask merchants to name unknown backend areas when repeated ambiguity appears:

- "What does this button do?"
- "Is this export for customers or orders?"
- "Should this action be considered safe?"
- "Which page creates coupons?"

These labels become merchant-specific memory.
