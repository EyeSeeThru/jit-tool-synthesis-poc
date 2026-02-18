#!/usr/bin/env node

/**
 * JIT Tool Synthesis CLI
 * Interactive command-line interface for tool synthesis and management
 */

import { createFullOrchestrator } from './src/ToolOrchestrator';
import { ToolTemplates } from './src/ToolTemplates';
import * as readline from 'readline';

const orchestrator = createFullOrchestrator(`
Tool Constitution:
- Tools should have clear, descriptive names
- Parameters must be validated
- Financial tools should handle edge cases
- UI should be user-friendly
`);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function prompt(question: string): Promise<string> {
  return new Promise(resolve => rl.question(question, resolve));
}

async function main() {
  console.log('\n=== JIT Tool Synthesis CLI ===\n');
  console.log('Commands:');
  console.log('  synthesize <capability>  - Synthesize a new tool');
  console.log('  list                    - List all tools');
  console.log('  execute <name> <params> - Execute a tool');
  console.log('  discover <query>        - Discover tools');
  console.log('  template <name>         - Create from template');
  console.log('  stats                   - Show statistics');
  console.log('  quit                    - Exit\n');

  while (true) {
    const input = await prompt('> ');
    const parts = input.trim().split(' ');
    const command = parts[0]?.toLowerCase();

    try {
      switch (command) {
        case 'synthesize': {
          const capability = parts.slice(1).join(' ') || 'Calculate compound interest';
          console.log(`\nSynthesizing: ${capability}...`);
          const result = await orchestrator.synthesize({ capability });
          if (result.success) {
            console.log(`✅ Tool created: ${result.tool?.name}`);
          } else {
            console.log(`❌ Failed: ${result.error}`);
          }
          break;
        }

        case 'list': {
          const tools = orchestrator.listTools();
          console.log(`\nRegistered tools (${tools.length}):`);
          for (const tool of tools) {
            console.log(`  - ${tool.name}: ${tool.description}`);
          }
          break;
        }

        case 'execute': {
          const name = parts[1];
          if (!name) {
            console.log('Usage: execute <name> [params JSON]');
            break;
          }
          const params = parts[2] ? JSON.parse(parts[2]) : {};
          console.log(`\nExecuting ${name}...`);
          const result = await orchestrator.execute(name, params);
          if (result.success) {
            console.log(`✅ Result: ${JSON.stringify(result.result)}`);
          } else {
            console.log(`❌ Error: ${result.error}`);
          }
          break;
        }

        case 'discover': {
          const query = parts.slice(1).join(' ') || 'financial';
          const results = orchestrator.discover(query);
          console.log(`\nDiscovered ${results.length} tools:`);
          for (const tool of results) {
            console.log(`  - ${tool.name}: ${tool.description}`);
          }
          break;
        }

        case 'template': {
          const templateName = parts[1] || 'compoundInterest';
          const template = ToolTemplates.createFromTemplate(templateName as any, { name: 'my_tool' });
          if (template) {
            orchestrator.importTools(JSON.stringify([template]));
            console.log(`✅ Created tool from template: ${template.name}`);
          } else {
            console.log(`❌ Template not found: ${templateName}`);
          }
          break;
        }

        case 'stats': {
          const stats = orchestrator.getStats();
          console.log('\nStatistics:');
          console.log(`  Tools registered: ${stats.toolsRegistered}`);
          console.log(`  Cache hit rate: ${(stats.cacheHitRate * 100).toFixed(1)}%`);
          console.log(`  Audit events: ${stats.auditEvents}`);
          console.log(`  Scheduled tasks: ${stats.scheduledTasks}`);
          break;
        }

        case 'quit':
        case 'exit':
          console.log('\nGoodbye!');
          process.exit(0);
          break;

        case '':
          break;

        default:
          console.log(`Unknown command: ${command}`);
      }
    } catch (error) {
      console.log(`Error: ${error instanceof Error ? error.message : error}`);
    }
  }
}

main().catch(console.error);
