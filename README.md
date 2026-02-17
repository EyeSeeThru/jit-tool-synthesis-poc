# JIT Tool Synthesis - Proof of Concept

A framework for **just-in-time tool synthesis** — agents that dynamically generate and expose new tools based on user context.

## Core Components

```
jit-tool-synthesis/
├── src/
│   ├── ToolSynthesizer.ts      # Generates tool definitions from natural language
│   ├── HumanApprovalQueue.ts   # Review workflow for new tools
│   ├── DynamicRegistry.ts      # Runtime tool registration with versioning
│   ├── MCPIntegration.ts       # MCP server client + WebMCP adapter
│   ├── ToolSandbox.ts          # Security sandbox for safe execution
│   ├── ToolTemplates.ts        # Pre-built tool templates library
│   └── index.ts                # Main entry point
├── cli.ts                      # CLI interface for tool management
├── demo.ts                     # Demonstration script
└── prompts/
    └── constitution.md         # UI Constitution rules
```

## Quick Start

```bash
npm install
npm run demo           # Run basic demo
npm run demo:complex   # Run complex multi-tool scenario
npm test              # Run tests (56 tests)
npm run cli           # Run CLI interface
```

## Features

### Tool Synthesis
- Generate tool definitions from natural language requests
- Automatic parameter schema generation
- Configurable UI specifications

### Human-in-the-Loop Approval
- Review workflow before tool activation
- Approval/rejection with reasoning
- Configurable approval policies

### Dynamic Registry
- Runtime tool registration
- **Versioning** with history and rollback
- **Persistence** via JSON export/import

### Security Sandbox
- Configurable timeout limits
- Memory and iteration limits
- Parameter validation
- Execution history tracking

### MCP Integration
- Full JSON-RPC client for MCP protocol
- WebMCP-compatible tool manifest generation
- Multi-server tool registry

### CLI Interface
- Interactive tool management
- Commands: list, search, synthesize, execute, approve, export, import

## How It Works

1. **Agent** identifies missing capability → calls `ToolSynthesizer.synthesize()`
2. **Synthesizer** generates tool definition from UI Constitution
3. **HumanApprovalQueue** presents tool for user review
4. **User approves** → tool registered in DynamicRegistry
5. **Agent** can now call the new tool via DynamicRegistry

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Agent     │────▶│  ToolSynthesizer │────▶│HumanApprovalQueue│
└─────────────┘     └──────────────────┘     └────────┬────────┘
                                                      │
                                                      ▼
┌─────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   MCP       │◀────│  DynamicRegistry │◀────│  ToolSandbox    │
│   Servers   │     └──────────────────┘     └─────────────────┘
└─────────────┘
```

## API

### ToolSynthesizer.synthesize(request: SynthesisRequest): ToolDefinition

```typescript
const tool = synthesizer.synthesize({
  capability: "Calculate compound interest for savings",
  parameters: { principal: "number", rate: "number", years: "number" },
  uiSpec: { type: "form", fields: [...] }
});
```

### DynamicRegistry

```typescript
// Register a tool
registry.register(tool);

// Execute a tool
const result = await registry.execute("tool-name", { params });

// Version control
const history = registry.getVersionHistory("tool-name");
registry.rollback("tool-name", "1.0.0");

// Persistence
const exported = registry.exportTools();
registry.importTools(exported);
```

### MCP Integration

```typescript
const client = new MCPClient({
  serverUrl: "https://mcp.example.com",
  authToken: "Bearer ..."
});

const registry = new MCPToolRegistry(client);
await registry.exposeTool(synthesizedTool);
```

## Demo Output

```
=== JIT Tool Synthesis POC ===

1. Agent identifies missing capability...
   Request: Calculate compound interest for savings

2. Synthesizing tool definition...
   Created: synthesized_calculate_compound_interest_for_savings

3. Requesting human approval...
   Status: approved

4. Registering tool in dynamic registry...
   Registered tool: synthesized_calculate_compound_interest_for_savings

5. Agent executes synthesized tool...
   Result: { finalAmount: 16470.09, yearlyBreakdown: [...] }
```

## Tests

```bash
npm test              # Run all tests
npm run test:coverage # Generate coverage report
```

**56 tests passing** covering:
- Tool synthesis
- Human approval workflow
- Dynamic registry & versioning
- Security sandbox
- Tool templates
