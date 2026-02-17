# JIT Tool Synthesis - Proof of Concept

A minimal demonstration of dynamic tool synthesis with human-in-the-loop approval.

## Core Components

```
jit-tool-synthesis/
├── src/
│   ├── ToolSynthesizer.ts    # Generates tool definitions from natural language
│   ├── UIConstitution.ts    # Prompt rules for consistent UI generation
│   ├── HumanApprovalQueue.ts # Review workflow for new tools
│   ├── DynamicRegistry.ts   # Runtime tool registration
│   └── index.ts             # Main entry point
├── prompts/
│   └── constitution.md      # UI Constitution rules
└── demo.ts                  # Demonstration script
```

## Quick Start

```bash
npm install
npm run demo
```

## How It Works

1. Agent identifies missing capability → calls `ToolSynthesizer.synthesize()`
2. Synthesizer generates tool definition from UI Constitution
3. HumanApprovalQueue presents tool for user review
4. User approves → tool registered in DynamicRegistry
5. Agent can now call the new tool

## API

### ToolSynthesizer.synthesize(request: SynthesisRequest): ToolDefinition

Input:
- `capability`: What the tool should do (natural language)
- `parameters`: Expected inputs
- `uiSpec`: Preferred UI interaction pattern

Output:
- `name`: Tool name
- `description`: Tool description
- `parameters`: JSON schema for parameters
- `handler`: Function to execute
- `ui`: UI component specification

### HumanApprovalQueue.requestApproval(tool: ToolDefinition): Promise<Approval>

Presents tool to user, returns approval status.

### DynamicRegistry.register(tool: ToolDefinition): void

Adds approved tool to runtime registry.
