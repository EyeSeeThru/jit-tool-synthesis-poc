#!/usr/bin/env node

/**
 * Visual Demo: Generates interactive HTML showing JIT Tool Synthesis in action
 * Run with: npx ts-node visual-demo.ts
 */

import { ToolSynthesizer, type SynthesisRequest, HumanApprovalQueue, DynamicRegistry, createUIRenderer } from './src/index';
import * as fs from 'fs';
import * as path from 'path';

async function runVisualDemo() {
  console.log('=== JIT Tool Synthesis: Visual Demo ===\n');

  // Initialize components
  const synthesizer = new ToolSynthesizer();
  const approvalQueue = new HumanApprovalQueue();
  const registry = new DynamicRegistry();
  const uiRenderer = createUIRenderer();

  // Demo scenarios
  const scenarios: SynthesisRequest[] = [
    {
      capability: 'Calculate compound interest for my savings account',
    },
    {
      capability: 'Calculate monthly mortgage payment for home loan',
    },
    {
      capability: 'Convert currency from USD to EUR',
    }
  ];

  const generatedTools: any[] = [];

  for (const scenario of scenarios) {
    console.log(`Processing: "${scenario.capability}"`);
    
    // Synthesize tool
    const tool = await synthesizer.synthesize(scenario);
    
    // Request approval
    const approval = await approvalQueue.requestApproval(tool);
    console.log(`  → Approval: ${approval.status}`);
    
    // Register if approved
    if (approval.status === 'approved') {
      registry.register(tool);
      generatedTools.push(tool);
      console.log(`  → Registered: ${tool.name}\n`);
    }
  }

  // Generate visual HTML for each tool
  console.log('Generating visual UI for each tool...\n');
  
  const htmlOutputs: string[] = [];
  
  for (const tool of generatedTools) {
    const formHtml = uiRenderer.renderToolForm(tool, { 
      includeStyles: true, 
      interactive: true,
      theme: 'dark'
    });
    htmlOutputs.push(`
      <div class="tool-card">
        <h2>🛠️ ${tool.name}</h2>
        <p class="description">${tool.description || 'Dynamically synthesized tool'}</p>
        ${formHtml.code}
      </div>
    `);
  }

  // Generate full HTML page
  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JIT Tool Synthesis - Visual Demo</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      min-height: 100vh;
      padding: 40px;
      color: #eee;
    }
    .container { max-width: 900px; margin: 0 auto; }
    h1 {
      text-align: center;
      font-size: 2.5rem;
      margin-bottom: 10px;
      background: linear-gradient(90deg, #00d4ff, #7b2cbf);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .subtitle {
      text-align: center;
      color: #888;
      margin-bottom: 40px;
    }
    .stats {
      display: flex;
      justify-content: center;
      gap: 30px;
      margin-bottom: 40px;
    }
    .stat {
      background: rgba(255,255,255,0.1);
      padding: 20px 30px;
      border-radius: 12px;
      text-align: center;
    }
    .stat-value { font-size: 2rem; font-weight: bold; color: #00d4ff; }
    .stat-label { font-size: 0.9rem; color: #888; }
    .tool-card {
      background: rgba(255,255,255,0.05);
      border-radius: 16px;
      padding: 30px;
      margin-bottom: 30px;
      border: 1px solid rgba(255,255,255,0.1);
    }
    .tool-card h2 { color: #00d4ff; margin-bottom: 10px; }
    .tool-card .description { color: #aaa; margin-bottom: 20px; }
    .tool-form { display: grid; gap: 15px; }
    .form-group { display: flex; flex-direction: column; }
    .form-group label {
      font-size: 0.85rem;
      color: #888;
      margin-bottom: 5px;
    }
    .form-group input {
      background: rgba(0,0,0,0.3);
      border: 1px solid rgba(255,255,255,0.2);
      border-radius: 8px;
      padding: 12px;
      color: #fff;
      font-size: 1rem;
    }
    .form-group input:focus {
      outline: none;
      border-color: #00d4ff;
      box-shadow: 0 0 10px rgba(0,212,255,0.3);
    }
    .execute-btn {
      background: linear-gradient(90deg, #00d4ff, #7b2cbf);
      border: none;
      border-radius: 8px;
      padding: 14px;
      color: #fff;
      font-size: 1rem;
      font-weight: bold;
      cursor: pointer;
      margin-top: 10px;
      transition: transform 0.2s;
    }
    .execute-btn:hover { transform: scale(1.02); }
    .result {
      margin-top: 20px;
      padding: 15px;
      background: rgba(0,212,255,0.1);
      border-radius: 8px;
      border-left: 4px solid #00d4ff;
      display: none;
    }
    .result.show { display: block; }
    .badge {
      display: inline-block;
      background: #00d4ff;
      color: #000;
      padding: 4px 10px;
      border-radius: 20px;
      font-size: 0.75rem;
      font-weight: bold;
      margin-left: 10px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>⚡ JIT Tool Synthesis</h1>
    <p class="subtitle">AI agents dynamically generating tools at runtime</p>
    
    <div class="stats">
      <div class="stat">
        <div class="stat-value">${generatedTools.length}</div>
        <div class="stat-label">Tools Synthesized</div>
      </div>
      <div class="stat">
        <div class="stat-value">100%</div>
        <div class="stat-label">Approved</div>
      </div>
      <div class="stat">
        <div class="stat-value">Runtime</div>
        <div class="stat-label">Generation Mode</div>
      </div>
    </div>

    ${htmlOutputs.join('\n')}
  </div>

  <script>
    // Execute tool handlers
    async function executeTool(toolName, params) {
      const resultEl = document.getElementById('result-' + toolName);
      
      // Simulate execution delay
      await new Promise(r => setTimeout(r, 500));
      
      let result;
      if (toolName.includes('compound')) {
        const p = parseFloat(params.principal);
        const r = parseFloat(params.rate) / 100;
        const t = parseFloat(params.years);
        const n = parseInt(params.compoundFrequency) || 12;
        const amount = p * Math.pow(1 + r/n, n*t);
        result = 'Final Amount: $' + amount.toFixed(2);
      } else if (toolName.includes('mortgage')) {
        const p = parseFloat(params.principal);
        const r = parseFloat(params.rate) / 100 / 12;
        const n = parseInt(params.termYears) * 12;
        const monthly = p * (r * Math.pow(1+r, n)) / (Math.pow(1+r, n) - 1);
        result = 'Monthly Payment: $' + monthly.toFixed(2);
      } else {
        result = 'Tool executed successfully!';
      }
      
      resultEl.textContent = result;
      resultEl.classList.add('show');
    }

    // Attach handlers
    ${generatedTools.map(tool => `
    document.getElementById('form-${tool.name}').addEventListener('submit', function(e) {
      e.preventDefault();
      const params = {};
      ${(tool.parameters?.properties ? Object.keys(tool.parameters.properties) : []).map(param => 
        `params['${param}'] = document.getElementById('${param}').value;`
      ).join('\n      ')}
      executeTool('${tool.name}', params);
    });
    `).join('\n    ')}
  </script>
</body>
</html>`;

  // Write HTML file
  const outputPath = path.join(__dirname, 'visual-demo.html');
  fs.writeFileSync(outputPath, fullHtml);
  console.log(`✅ Visual demo saved to: ${outputPath}`);

  // Also generate MCP manifest
  const manifest = uiRenderer.generateMCPManifest(generatedTools);
  const manifestPath = path.join(__dirname, 'mcp-manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`✅ MCP manifest saved to: ${manifestPath}`);

  // Show registry stats
  console.log('\n--- Registry Stats ---');
  console.log(`Total tools registered: ${registry.size()}`);
  console.log(`Tool versions: ${registry.getVersionHistory(generatedTools[0].name).length}`);

  return { toolsCount: generatedTools.length };
}

runVisualDemo()
  .then(() => console.log('\n✨ Visual demo complete!'))
  .catch(console.error);
