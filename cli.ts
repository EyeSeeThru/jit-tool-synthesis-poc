#!/usr/bin/env node
/**
 * JIT Tool Synthesis CLI
 * Command-line interface for managing synthesized tools
 */

import * as readline from 'readline';
import { DynamicRegistry } from './src/DynamicRegistry';
import { HumanApprovalQueue } from './src/HumanApprovalQueue';
import { ToolSynthesizer } from './src/ToolSynthesizer';
import { ToolSandbox } from './src/ToolSandbox';
import { ToolTemplates } from './src/ToolTemplates';

// Create instances
const registry = new DynamicRegistry();
const approvalQueue = new HumanApprovalQueue();
const synthesizer = new ToolSynthesizer(registry, approvalQueue);
const sandbox = ToolSandbox.createDefault();

// CLI helpers
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt: string): Promise<string> {
  return new Promise((resolve) => rl.question(prompt, resolve));
}

async function showHelp() {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║         JIT Tool Synthesis - Command Line Interface        ║
╚════════════════════════════════════════════════════════════╝

Available Commands:
  list                          - List all registered tools
  search <query>                - Search tools by name/description
  create <template> <name>     - Create tool from template
  synthesize <request>         - Synthesize tool from natural language
  execute <name> <params>      - Execute a tool with JSON params
  approve <id>                  - Approve pending tool request
  reject <id>                  - Reject pending tool request
  pending                       - Show pending approvals
  remove <name>                - Remove a tool
  export <file>                 - Export tools to file
  import <file>                 - Import tools from file
  templates                     - Show available templates
  analytics                     - Show tool usage analytics
  help                          - Show this help
  exit                          - Exit CLI

Templates:
  compoundInterest              - Compound interest calculator
  simpleInterest                - Simple interest calculator
  mortgageCalculator            - Mortgage payment calculator
  unitConverter                 - Unit conversion tool
  dataAnalyzer                  - Data statistics analyzer
  textProcessor                 - Text processing tool
`);
}

async function listTools() {
  const tools = registry.listTools();
  if (tools.length === 0) {
    console.log('No tools registered.');
    return;
  }
  
  console.log('\n📋 Registered Tools:\n');
  for (const tool of tools) {
    const version = registry.getVersion(tool.name);
    console.log(`  • ${tool.name}`);
    console.log(`    Description: ${tool.description || 'N/A'}`);
    console.log(`    Version: ${version || '1.0.0'}`);
    console.log();
  }
}

async function searchTools(query: string) {
  const tools = registry.listTools();
  const results = tools.filter(t => 
    t.name.toLowerCase().includes(query.toLowerCase()) ||
    (t.description && t.description.toLowerCase().includes(query.toLowerCase()))
  );
  
  if (results.length === 0) {
    console.log(`No tools found matching "${query}"`);
    return;
  }
  
  console.log(`\n🔍 Search results for "${query}":\n`);
  for (const tool of results) {
    console.log(`  • ${tool.name}`);
    console.log(`    ${tool.description || 'No description'}`);
    console.log();
  }
}

async function createFromTemplate(templateName: string, toolName: string) {
  const tool = ToolTemplates.createFromTemplate(templateName, {
    name: toolName,
    category: 'utility'
  });
  
  if (!tool) {
    console.log(`❌ Unknown template: ${templateName}`);
    console.log('Run "templates" to see available templates.');
    return;
  }
  
  // Request approval
  const request = await approvalQueue.requestApproval(tool);
  console.log(`\n📝 Tool "${toolName}" created from template "${templateName}"`);
  console.log(`   Approval request ID: ${request.id}`);
  
  // Auto-approve for CLI
  approvalQueue.approve(request.id, 'cli-user');
  console.log('   ✅ Auto-approved for CLI');
  
  // Register
  registry.register(tool);
  console.log(`   ✅ Registered successfully`);
}

async function synthesizeTool(request: string) {
  console.log(`\n🧠 Synthesizing tool from: "${request}"`);
  
  try {
    const tool = await synthesizer.synthesize(request);
    console.log(`✅ Synthesized: ${tool.name}`);
    console.log(`   Description: ${tool.description}`);
    
    // Execute approval
    const approvalRequest = await approvalQueue.requestApproval(tool);
    approvalQueue.approve(approvalRequest.id, 'cli-user');
    console.log('   ✅ Auto-approved for CLI');
    
    // Register
    registry.register(tool);
    console.log(`   ✅ Registered successfully`);
  } catch (error: any) {
    console.log(`❌ Synthesis failed: ${error.message}`);
  }
}

async function executeTool(name: string, paramsJson: string) {
  const tool = registry.getTool(name);
  if (!tool) {
    console.log(`❌ Tool not found: ${name}`);
    return;
  }
  
  let params: Record<string, unknown>;
  try {
    params = JSON.parse(paramsJson);
  } catch {
    console.log('❌ Invalid JSON params');
    return;
  }
  
  console.log(`\n⚙️  Executing "${name}"...`);
  
  try {
    const result = await sandbox.execute(tool.handler, params);
    console.log(`✅ Result:`, JSON.stringify(result, null, 2));
  } catch (error: any) {
    console.log(`❌ Execution failed: ${error.message}`);
  }
}

async function showPending() {
  const pending = approvalQueue.getPending();
  if (pending.length === 0) {
    console.log('No pending approvals.');
    return;
  }
  
  console.log('\n⏳ Pending Approvals:\n');
  for (const request of pending) {
    console.log(`  ID: ${request.id}`);
    console.log(`  Tool: ${request.tool.name}`);
    console.log(`  Requested: ${new Date(request.requestedAt).toISOString()}`);
    console.log();
  }
}

async function approveTool(id: string) {
  const result = approvalQueue.approve(id, 'cli-user');
  if (result) {
    const request = approvalQueue.getRequest(id);
    if (request) {
      registry.register(request.tool);
      console.log(`✅ Approved and registered: ${request.tool.name}`);
    }
  } else {
    console.log(`❌ Approval failed for ID: ${id}`);
  }
}

async function rejectTool(id: string) {
  const result = approvalQueue.reject(id, 'cli-user');
  if (result) {
    console.log(`❌ Rejected request: ${id}`);
  } else {
    console.log(`❌ Rejection failed for ID: ${id}`);
  }
}

async function removeTool(name: string) {
  const result = registry.unregister(name);
  if (result) {
    console.log(`✅ Removed tool: ${name}`);
  } else {
    console.log(`❌ Tool not found: ${name}`);
  }
}

async function exportTools(filename: string) {
  try {
    const data = registry.exportTools();
    const fs = require('fs');
    fs.writeFileSync(filename, JSON.stringify(data, null, 2));
    console.log(`✅ Exported ${data.tools.length} tools to ${filename}`);
  } catch (error: any) {
    console.log(`❌ Export failed: ${error.message}`);
  }
}

async function importTools(filename: string) {
  try {
    const fs = require('fs');
    const data = JSON.parse(fs.readFileSync(filename, 'utf-8'));
    registry.importTools(data);
    console.log(`✅ Imported ${data.tools?.length || 0} tools from ${filename}`);
  } catch (error: any) {
    console.log(`❌ Import failed: ${error.message}`);
  }
}

async function showTemplates() {
  const templates = ToolTemplates.getAvailableTemplates();
  
  console.log('\n📦 Available Templates:\n');
  for (const t of templates) {
    console.log(`  ${t.name}`);
    console.log(`    Category: ${t.category}`);
    console.log(`    ${t.description}`);
    console.log();
  }
}

async function showAnalytics() {
  const history = sandbox.getHistory();
  
  console.log('\n📊 Tool Usage Analytics:\n');
  console.log(`  Total executions: ${history.length}`);
  
  if (history.length > 0) {
    const successful = history.filter(h => h.success).length;
    const failed = history.filter(h => !h.success).length;
    console.log(`  Successful: ${successful}`);
    console.log(`  Failed: ${failed}`);
    console.log(`  Success rate: ${Math.round((successful / history.length) * 100)}%`);
    
    // Average execution time
    const totalTime = history.reduce((sum, h) => sum + (h.executionTime || 0), 0);
    console.log(`  Avg execution time: ${Math.round(totalTime / history.length)}ms`);
  }
}

// Main CLI loop
async function main() {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║         JIT Tool Synthesis - Command Line Interface        ║
║  Type "help" for available commands                         ║
╚════════════════════════════════════════════════════════════╝
  `);
  
  // Load any persisted tools
  try {
    const fs = require('fs');
    if (fs.existsSync('.jit-tools.json')) {
      const data = JSON.parse(fs.readFileSync('.jit-tools.json', 'utf-8'));
      registry.importTools(data);
      console.log(`📂 Loaded ${data.tools?.length || 0} persisted tools`);
    }
  } catch {
    // No persisted tools
  }
  
  while (true) {
    try {
      const input = await question('\n> ');
      const parts = input.trim().split(/\s+/);
      const command = parts[0]?.toLowerCase();
      const args = parts.slice(1);
      
      switch (command) {
        case 'help':
        case '?':
          await showHelp();
          break;
        case 'list':
        case 'ls':
          await listTools();
          break;
        case 'search':
          if (args.length === 0) {
            console.log('Usage: search <query>');
          } else {
            await searchTools(args.join(' '));
          }
          break;
        case 'create':
          if (args.length < 2) {
            console.log('Usage: create <template> <name>');
          } else {
            await createFromTemplate(args[0], args[1]);
          }
          break;
        case 'synthesize':
          if (args.length === 0) {
            console.log('Usage: synthesize <request>');
          } else {
            await synthesizeTool(args.join(' '));
          }
          break;
        case 'execute':
        case 'run':
          if (args.length < 2) {
            console.log('Usage: execute <name> <json-params>');
          } else {
            await executeTool(args[0], args.slice(1).join(' '));
          }
          break;
        case 'pending':
        case 'queue':
          await showPending();
          break;
        case 'approve':
          if (args.length === 0) {
            console.log('Usage: approve <id>');
          } else {
            await approveTool(args[0]);
          }
          break;
        case 'reject':
          if (args.length === 0) {
            console.log('Usage: reject <id>');
          } else {
            await rejectTool(args[0]);
          }
          break;
        case 'remove':
        case 'delete':
          if (args.length === 0) {
            console.log('Usage: remove <name>');
          } else {
            await removeTool(args[0]);
          }
          break;
        case 'export':
          if (args.length === 0) {
            console.log('Usage: export <filename>');
          } else {
            await exportTools(args[0]);
          }
          break;
        case 'import':
          if (args.length === 0) {
            console.log('Usage: import <filename>');
          } else {
            await importTools(args[0]);
          }
          break;
        case 'templates':
          await showTemplates();
          break;
        case 'analytics':
        case 'stats':
          await showAnalytics();
          break;
        case 'exit':
        case 'quit':
          console.log('👋 Goodbye!');
          rl.close();
          process.exit(0);
        case '':
          break;
        default:
          console.log(`Unknown command: ${command}`);
          console.log('Type "help" for available commands');
      }
    } catch (error: any) {
      console.log(`Error: ${error.message}`);
    }
  }
}

main().catch(console.error);
