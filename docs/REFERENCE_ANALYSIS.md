# Reference Analysis

This document summarizes what Commerce Claw should learn from general-purpose agent projects while deliberately becoming a narrower, stronger vertical tool.

## References Reviewed

- OpenClaw: local-first gateway, onboarding, skills, multi-channel nodes, daemon mode, security defaults.
- Hermes Agent: long-running self-improving agent, persistent memory, skill creation, session search, scheduled automations.
- Hermes Agent Self-Evolution: offline optimization pipeline for skills, prompts, tool descriptions, and eventually code.

No separate reliable `hernese` repository was identified. The likely intended reference is Hermes or Hermes Agent Self-Evolution.

## What To Borrow From OpenClaw

OpenClaw's useful pattern is the installation and control plane:

- CLI onboarding.
- Local gateway as a single control plane.
- Daemon/foreground modes.
- Workspace and skills as first-class concepts.
- Companion nodes and browser-capable surfaces.
- Security checks before exposing the gateway.

Commerce Claw should keep this shape but not copy the general-purpose scope.

## What To Avoid From General OpenClaw

General-purpose agents are broad by design. That creates problems for ecommerce:

- Too many tool surfaces.
- Weak domain priors.
- Generic memory that cannot easily become a merchant operating model.
- Browser actions that are not tied to business-risk semantics.
- Skills that describe procedures but do not encode ecommerce KPIs.

Commerce Claw should not be a universal assistant. It should be an ecommerce operator.

## What To Borrow From Hermes Agent

Hermes contributes the growth loop:

- Memory that accumulates across sessions.
- Skill creation from repeated tasks.
- Skill improvement during use.
- Search over prior sessions.
- Scheduled automations and reports.

Commerce Claw should adapt this into merchant memory:

- Merchant backend graph.
- Store operating manual.
- KPI memory.
- Customer and product segment memory.
- Automation recipes.
- Failure and recovery memory.

## What To Borrow From Hermes Self-Evolution

The self-evolution repo introduces the strongest idea: improvements should be evaluated, constrained, and reviewed.

Commerce Claw should evolve:

- backend mapping instructions
- selector scoring rules
- risk classifiers
- ecommerce task recipes
- report templates
- adapter prompts
- tool descriptions

But it should not auto-merge self-modifying changes. Every evolved variant should pass gates first.

## Our Difference

Commerce Claw wins by being specialized:

| General Agent | Commerce Claw |
| --- | --- |
| General memory | Merchant operating memory |
| Generic browser control | Ecommerce backend cartography |
| Any task | Orders, customers, products, ads, discounts, inventory |
| Broad tools | Controlled commerce actions |
| Generic skills | KPI-grounded operating recipes |
| Personal preference learning | Store performance learning |
| General risk model | Business-impact risk model |

## Product Thesis

Commerce Claw should be less capable in random domains and far more capable in ecommerce operations.

The target is not "can use a browser." The target is:

> It understands this merchant backend better every week and operates it with measurable business judgment.

