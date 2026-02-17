---
tags: project/area
created: 2026-02-17
status: in_progress
priority: P0
---

# Just-in-Time Tool Synthesis

## Overview

Explore the intersection of three emerging patterns:
1. **Neural Operating System (NOS)** - Google's Gemini-powered UI generation
2. **WebMCP** - Client-side tool exposure for AI agents
3. **MCP Apps** - In-chat UI rendering via MCP resources

**Goal:** Create a working demo + buildable framework for "just-in-time tool synthesis" — agents that dynamically generate and expose new tools based on user context.

## The Problem

Current approaches require pre-defined tools:
- WebMCP: Developers must anticipate every tool users might need
- MCP Apps: Serve pre-built HTML, can't adapt to context
- NOS: Generates UI but isn't exposed as callable tools

## The Opportunity

**"Generate tools on demand"** — agents that synthesize new tools based on:
- User's current task context
- What's missing to complete their goal
- Dynamic runtime needs

## Research Status (Completed)

- [x] Fetched Google NOS blog post
- [x] Fetched WebMCP proposal
- [x] Fetched MCP Apps tutorial
- [x] Identified gap: no bridge between "generate UI" and "expose as tool"

## Define Status (Completed)

- [x] Define core problem statement precisely
- [x] Specify solution space boundaries
- [x] Identify minimum viable tool synthesis API
- [x] Document constraints (security, performance, UX)

## Problem Statement (Final)

**Core Challenge:** AI agents cannot dynamically create and expose new tools at runtime based on user context — they must rely on pre-built tools.

**Why It Matters:**
- Users' needs are unpredictable; pre-built tools can't cover all cases
- Tool-building requires developer intervention
- No path from "I need X" → "here's a tool for X"

## Ideate Status (Completed)

- [x] Generate at least 3 potential approaches
- [x] Evaluate each against constraints
- [x] Select top approach for prototyping

## Prototype Status (In Progress - Started 2026-02-17, Last check: 2026-02-17 3:02 AM)

- [ ] Build proof-of-concept demo
- [ ] Test tool synthesis flow
- [ ] Validate human-in-the-loop approval

### Selected Approach (from Ideate)

TBD - needs to be documented from ideation phase

## Approach

1. **Research** → Analyze existing patterns in depth
2. **Define** → Specify problem + solution space  
3. **Ideate** → Generate potential approaches
4. **Prototype** → Build proof-of-concept
5. **Document** → Create framework for others

## Key Concepts

- **UI Constitution** - Prompt rules for consistent UI generation
- **Interaction Tracing** - Context from past N interactions
- **Tool Synthesis** - Dynamically generating tool definitions at runtime
- **Human-in-the-Loop** - User approval before tool execution

## Related

- [[Cerebro-Projects/JIT-Tool-Synthesis-Board]]
