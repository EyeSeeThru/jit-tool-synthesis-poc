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
  console.log('=== Demo Complete ===');
}

main().catch(console.error);
