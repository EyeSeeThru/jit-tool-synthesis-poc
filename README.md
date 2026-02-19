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
│   ├── MockMCPClient.ts        # Mock MCP server for testing
│   ├── ToolSandbox.ts          # Security sandbox for safe execution
│   ├── ToolCache.ts            # LRU cache for synthesized tools
│   ├── ToolTemplates.ts        # Pre-built tool templates library
│   ├── ToolAnalytics.ts       # Synthesis metrics tracking
│   ├── ToolAudit.ts            # Compliance and security auditing
│   ├── ToolDiscovery.ts        # Context-aware tool recommendations
│   ├── ToolScheduler.ts       # Task scheduling and automation
│   ├── ToolHooks.ts            # Lifecycle hooks for tool synthesis
│   ├── ToolValidation.ts       # Parameter validation
│   ├── ToolComposer.ts         # Multi-tool composition
│   ├── UIRenderer.ts           # Interactive UI/HTML generation
│   ├── AnalyticsDashboard.ts  # Visual dashboard for metrics
│   ├── ToolOrchestrator.ts     # Unified component coordinator
│   └── index.ts                # Main entry point
├── cli.ts                      # CLI interface for tool management
├── demo.ts                     # Demonstration script
├── visual-demo.ts              # Visual HTML demo generator
└── prompts/
    └── constitution.md         # UI Constitution rules
```

## Quick Start

```bash
npm install
npm run demo           # Run basic demo
npm run demo:complex   # Run complex multi-tool scenario
npm test              # Run tests (271 tests)
npm run cli           # Run CLI interface
npm run visual-demo   # Generate visual HTML demo
```

## Features

### Tool Synthesis
- Generate tool definitions from natural language requests
- Automatic parameter schema generation
- Configurable UI specifications
- Tool templates library (financial, conversion, data processing)

### Human-in-the-Loop Approval
- Review workflow before tool activation
- Approval/rejection with reasoning
- Configurable approval policies

### Dynamic Registry
- Runtime tool registration
- **Versioning** with history and rollback
- **Persistence** via JSON export/import

### Security Sandbox
- Configurable timeout limits (default 5s)
- Memory and iteration limits
- Parameter validation
- Execution history tracking

### MCP Integration
- Full JSON-RPC client for MCP protocol
- MockMCPClient for testing
- WebMCP-compatible tool manifest generation
- Multi-server tool registry

### Advanced Features
- **Tool Caching** - LRU cache with TTL support
- **Tool Analytics** - Comprehensive metrics tracking
- **Tool Audit** - Compliance and security auditing
- **Tool Discovery** - Context-aware recommendations
- **Tool Scheduler** - Task scheduling and automation
- **Tool Hooks** - Lifecycle event hooks
- **Tool Validation** - Schema-based parameter validation
- **Tool Composer** - Multi-tool pipeline composition
- **UI Renderer** - Interactive HTML/React generation
- **Analytics Dashboard** - Visual metrics dashboard
- **Tool Orchestrator** - Unified coordinator for all components

### CLI Interface
- Interactive tool management
- Commands: synthesize, list, execute, discover, template, stats, approve, reject, export, import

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
└─────────────┘              │
                             ▼
                    ┌──────────────────┐
                    │  ToolOrchestrator│
                    │  (Coordinator)   │
                    └──────────────────┘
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

### ToolOrchestrator (Unified API)

```typescript
const orchestrator = createFullOrchestrator();

// Synthesize and approve a tool
const result = await orchestrator.synthesizeAndApprove({
  capability: "Calculate compound interest"
});

// Execute the tool
const execution = await orchestrator.execute("tool-name", params);

// Get analytics
const stats = orchestrator.getStats();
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

**271 tests passing** covering:
- Tool synthesis
- Human approval workflow
- Dynamic registry & versioning
- Security sandbox
- Tool templates
- Tool caching
- Tool analytics
- Tool auditing
- Tool discovery
- Tool scheduling
- Tool hooks
- Tool validation
- Tool composition
- UI rendering
- Analytics dashboard
- Tool orchestrator
- MCP integration

## Use Cases

### Financial Tools
- Compound interest calculator
- Mortgage payment calculator
- Investment growth calculator
- ROI calculator

### Data Processing
- Data analyzers
- Text processors
- Unit converters

### Custom Tools
- Any tool can be synthesized from natural language description

## License

MIT
