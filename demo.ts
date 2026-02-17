/**
 * Demo - JIT Tool Synthesis Proof of Concept
 * Run: npx ts-node demo.ts
 * 
 * Examples:
 * - Basic: npx ts-node demo.ts
 * - Complex: npx ts-node demo.ts --complex
 */

import { ToolSynthesizer, HumanApprovalQueue, DynamicRegistry, MCPIntegrationManager, WebMCPAdapter, createMCPSetup } from './src';

// Parse CLI args
const args = process.argv.slice(2);

async function basicDemo() {
  console.log('=== JIT Tool Synthesis POC ===\n');

  // Initialize components
  const synthesizer = new ToolSynthesizer('UI Constitution v1.0');
  const approvalQueue = new HumanApprovalQueue();
  const registry = new DynamicRegistry();

  console.log('1. Agent identifies missing capability...');
  const request = {
    capability: 'Calculate compound interest for savings',
    parameters: {
      principal: { type: 'number', description: 'Initial amount', required: true },
      rate: { type: 'number', description: 'Annual interest rate (%)', required: true },
      years: { type: 'number', description: 'Number of years', required: true },
    },
    uiSpec: { type: 'form' as const, fields: ['principal', 'rate', 'years'] },
  };

  console.log(`   Request: ${request.capability}\n`);

  // Synthesize tool
  console.log('2. Synthesizing tool definition...');
  const tool = await synthesizer.synthesize(request);
  console.log(`   Created: ${tool.name}`);
  console.log(`   Params: ${JSON.stringify(tool.parameters, null, 2)}\n`);

  // Request human approval
  console.log('3. Requesting human approval...');
  const approval = await approvalQueue.requestApproval(tool);
  console.log(`   Status: ${approval.status}`);
  console.log(`   Approved by: ${approval.approver}\n`);

  if (approval.status === 'approved') {
    // Register tool
    console.log('4. Registering tool in dynamic registry...');
    registry.register(tool);
    console.log(`   Registry size: ${registry.size()}\n`);

    // Execute tool
    console.log('5. Agent executes synthesized tool...');
    const result = await registry.execute(tool.name, {
      principal: 10000,
      rate: 5,
      years: 10,
    });
    console.log(`   Result: ${JSON.stringify(result, null, 2)}\n`);
  }

  console.log('--- Additional Tool Examples ---\n');

  // Mortgage calculator
  console.log('6. Synthesizing mortgage calculator...');
  const mortgageRequest = {
    capability: 'Calculate monthly mortgage payment',
    parameters: {
      principal: { type: 'number', description: 'Loan amount', required: true },
      rate: { type: 'number', description: 'Annual interest rate (%)', required: true },
      years: { type: 'number', description: 'Loan term in years', required: true },
    },
    uiSpec: { type: 'form' as const, fields: ['principal', 'rate', 'years'] },
  };
  const mortgageTool = await synthesizer.synthesize(mortgageRequest);
  const mortgageApproval = await approvalQueue.requestApproval(mortgageTool);
  if (mortgageApproval.status === 'approved') {
    registry.register(mortgageTool);
    const mortgageResult = await registry.execute(mortgageTool.name, {
      principal: 300000,
      rate: 6.5,
      years: 30,
    });
    console.log('   Mortgage Result:', JSON.stringify(mortgageResult, null, 2), '\n');
  }

  // Investment growth calculator
  console.log('7. Synthesizing investment growth calculator...');
  const investRequest = {
    capability: 'Calculate investment growth with monthly contributions',
    parameters: {
      principal: { type: 'number', description: 'Initial investment', required: true },
      rate: { type: 'number', description: 'Expected annual return (%)', required: true },
      years: { type: 'number', description: 'Investment period (years)', required: true },
      contribution: { type: 'number', description: 'Monthly contribution', required: false },
    },
    uiSpec: { type: 'form' as const, fields: ['principal', 'rate', 'years', 'contribution'] },
  };
  const investTool = await synthesizer.synthesize(investRequest);
  const investApproval = await approvalQueue.requestApproval(investTool);
  if (investApproval.status === 'approved') {
    registry.register(investTool);
    const investResult = await registry.execute(investTool.name, {
      principal: 10000,
      rate: 7,
      years: 20,
      contribution: 500,
    });
    console.log('   Investment Growth Result:', JSON.stringify(investResult, null, 2), '\n');
  }

  console.log(`   Final registry size: ${registry.size()}\n`);

  // === MCP Integration Demo ===
  console.log('--- MCP Integration Demo ---\n');

  // Create MCP setup
  const { mcpManager, webMCPAdapter, manifest } = createMCPSetup(registry);

  console.log('8. Connecting to MCP server (stub)...');
  await mcpManager.connect({
    serverUrl: 'https://mcp.example.com',
    serverName: 'production-mcp',
  });
  console.log(`   Connected servers: ${mcpManager.listServers().join(', ')}\n`);

  console.log('9. Exposing synthesized tools via MCP...');
  const tools = registry.listTools();
  for (const tool of tools) {
    await mcpManager.exposeTool(tool.name);
  }
  console.log(`   Exposed ${tools.length} tools via MCP\n`);

  console.log('10. Generating WebMCP manifest...');
  const mcpManifest = manifest();
  console.log(`    Manifest version: ${mcpManifest.version}`);
  console.log(`    Tools in manifest: ${mcpManifest.tools.length}`);
  console.log(`    Tool IDs: ${mcpManifest.tools.map(t => t.id).join(', ')}\n`);

  console.log('11. Generating WebMCP tool forms...');
  for (const tool of tools) {
    const form = webMCPAdapter.generateToolForm(tool.name);
    console.log(`    Generated form for: ${tool.name}`);
  }

  console.log('\n=== Demo Complete ===');
}

async function complexDemo() {
  console.log('=== JIT Tool Synthesis: Complex Scenario Demo ===\n');
  console.log('Scenario: User wants to plan retirement savings with multiple tools\n');

  // Initialize components with persistence
  const synthesizer = new ToolSynthesizer('UI Constitution v1.0');
  const approvalQueue = new HumanApprovalQueue();
  const registry = new DynamicRegistry();
  
  // Configure persistence (disabled for demo to avoid directory issues)
  registry.configurePersistence({
    enabled: false,
  });

  // === Step 1: Synthesize retirement planning tools ===
  console.log('--- Step 1: Synthesize retirement tools ---\n');

  // Tool 1: Compound interest calculator
  const compoundInterestTool = await synthesizer.synthesize({
    capability: 'Calculate compound interest for savings',
    parameters: {
      principal: { type: 'number', description: 'Initial amount', required: true },
      rate: { type: 'number', description: 'Annual interest rate (%)', required: true },
      years: { type: 'number', description: 'Number of years', required: true },
    },
    uiSpec: { type: 'form' as const, fields: ['principal', 'rate', 'years'] },
  });

  // Tool 2: Investment growth calculator
  const investmentTool = await synthesizer.synthesize({
    capability: 'Calculate investment growth with monthly contributions',
    parameters: {
      principal: { type: 'number', description: 'Initial investment', required: true },
      rate: { type: 'number', description: 'Expected annual return (%)', required: true },
      years: { type: 'number', description: 'Investment period (years)', required: true },
      contribution: { type: 'number', description: 'Monthly contribution', required: false },
    },
    uiSpec: { type: 'form' as const, fields: ['principal', 'rate', 'years', 'contribution'] },
  });

  // Tool 3: Mortgage calculator
  const mortgageTool = await synthesizer.synthesize({
    capability: 'Calculate monthly mortgage payment',
    parameters: {
      principal: { type: 'number', description: 'Loan amount', required: true },
      rate: { type: 'number', description: 'Annual interest rate (%)', required: true },
      years: { type: 'number', description: 'Loan term in years', required: true },
    },
    uiSpec: { type: 'form' as const, fields: ['principal', 'rate', 'years'] },
  });

  // === Step 2: Human approval (simulated) ===
  console.log('--- Step 2: Human approval workflow ---\n');

  for (const tool of [compoundInterestTool, investmentTool, mortgageTool]) {
    const approval = await approvalQueue.requestApproval(tool);
    console.log(`   ${tool.name}: ${approval.status}`);
    if (approval.status === 'approved') {
      registry.register(tool);
    }
  }
  console.log(`   Total tools registered: ${registry.size()}\n`);

  // === Step 3: Execute tool chain ===
  console.log('--- Step 3: Multi-tool workflow execution ---\n');

  // First, calculate compound interest on initial savings
  const compoundResult = await registry.execute(compoundInterestTool.name, {
    principal: 50000,
    rate: 7,
    years: 30,
  }) as { success: boolean; result: { finalAmount: number } };
  console.log(`   1. Compound Interest: $${compoundResult.result.finalAmount.toFixed(2)}`);

  // Then calculate investment growth with monthly contributions
  const investResult = await registry.execute(investmentTool.name, {
    principal: 50000,
    rate: 7,
    years: 30,
    contribution: 1500,
  }) as { success: boolean; result: { totalValue: number; totalContributed: number; totalEarnings: number } };
  console.log(`   2. Investment Growth: $${investResult.result.totalValue.toFixed(2)}`);
  console.log(`      (Contributed: $${investResult.result.totalContributed.toFixed(2)}, Earnings: $${investResult.result.totalEarnings.toFixed(2)})`);

  // Finally calculate mortgage to understand housing costs in retirement
  const mortgageResult = await registry.execute(mortgageTool.name, {
    principal: 300000,
    rate: 6.5,
    years: 30,
  }) as { success: boolean; result: { monthlyPayment: number; totalInterest: number } };
  console.log(`   3. Mortgage Payment: $${mortgageResult.result.monthlyPayment.toFixed(2)}/month`);
  console.log(`      (Total Interest: $${mortgageResult.result.totalInterest.toFixed(2)})\n`);

  // === Step 4: Tool versioning demo ===
  console.log('--- Step 4: Tool versioning & rollback ---\n');

  // Create new version of compound interest tool with different parameters
  const compoundInterestV2 = await synthesizer.synthesize({
    capability: 'Calculate compound interest for savings',
    parameters: {
      principal: { type: 'number', description: 'Initial amount', required: true },
      rate: { type: 'number', description: 'Annual interest rate (%)', required: true },
      years: { type: 'number', description: 'Number of years', required: true },
    },
    uiSpec: { type: 'form' as const, fields: ['principal', 'rate', 'years'] },
  });

  // Update tool (creates new version) - use register
  registry.register(compoundInterestV2);
  console.log(`   Updated tool: ${compoundInterestV2.name}`);
  console.log(`   Version history: ${registry.getVersionHistory(compoundInterestV2.name).length} versions`);

  // Rollback to v1
  registry.rollback(compoundInterestV2.name);
  console.log(`   Rolled back to version 1`);

  // Execute v1 again
  const v1Result = await registry.execute(compoundInterestV2.name, {
    principal: 50000,
    rate: 7,
    years: 30,
  }) as { success: boolean; result: { finalAmount: number } };
  console.log(`   V1 result: $${v1Result.result.finalAmount.toFixed(2)}\n`);

  // === Step 5: Persistence demo ===
  console.log('--- Step 5: Export/Import persistence ---\n');

  // Export registry (note: handlers cannot be serialized)
  const exportData = registry.export();
  const parsedExport = JSON.parse(exportData);
  console.log(`   Exported ${parsedExport.tools.length} tools with ${parsedExport.version} format`);
  console.log(`   Note: Handlers are not serialized (would need re-registration)`);

  // Import into new registry (handlers won't work without re-registration)
  const newRegistry = new DynamicRegistry();
  const importCount = newRegistry.import(exportData);
  console.log(`   Imported into new registry: ${importCount} tools (handlers need re-registration)`);
  console.log(`   Registry size: ${newRegistry.size()} tools\n`);

  // === Step 6: MCP integration ===
  console.log('--- Step 6: MCP integration ---\n');

  const { mcpManager, webMCPAdapter, manifest } = createMCPSetup(registry);

  await mcpManager.connect({
    serverUrl: 'https://mcp.example.com',
    serverName: 'production-mcp',
  });

  for (const tool of registry.listTools()) {
    await mcpManager.exposeTool(tool.name);
  }

  const mcpManifest = manifest();
  console.log(`   MCP Manifest: ${mcpManifest.tools.length} tools, version ${mcpManifest.version}`);
  
  // Generate form for first tool
  const form = webMCPAdapter.generateToolForm(compoundInterestTool.name);
  console.log(`   Generated WebMCP form for: ${compoundInterestTool.name}`);
  console.log(`   Form preview:\n${form}\n`);

  console.log('=== Complex Demo Complete ===');
  console.log('\nSummary:');
  console.log(`- Synthesized ${registry.size()} tools`);
  console.log(`- Executed 3 tool operations`);
  console.log(`- Demonstrated versioning & rollback`);
  console.log(`- Exported/imported registry state`);
  console.log(`- Integrated with MCP/WebMCP`);
}

async function main() {
  if (args.includes('--complex')) {
    await complexDemo();
  } else {
    await basicDemo();
  }
}

main().catch(console.error);
