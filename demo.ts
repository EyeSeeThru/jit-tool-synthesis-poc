/**
 * Demo - JIT Tool Synthesis Proof of Concept
 * Run: npx ts-node demo.ts
 */

import { ToolSynthesizer, HumanApprovalQueue, DynamicRegistry } from './src';

async function main() {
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

  console.log('=== Demo Complete ===');
}

main().catch(console.error);
