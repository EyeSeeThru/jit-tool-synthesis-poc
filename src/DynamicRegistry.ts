/**
 * DynamicRegistry - Runtime tool registration service
 * Part of JIT Tool Synthesis POC
 */

import type { ToolDefinition } from './ToolSynthesizer';

export type ToolHandler = (params: Record<string, unknown>) => Promise<unknown>;

/**
 * Registry for dynamically synthesized tools
 */
export class DynamicRegistry {
  private tools: Map<string, ToolDefinition> = new Map();
  private handlers: Map<string, ToolHandler> = new Map();

  /**
   * Register a new tool in the runtime
   */
  register(tool: ToolDefinition): void {
    if (this.tools.has(tool.name)) {
      console.warn(`Tool ${tool.name} already registered, updating...`);
    }
    this.tools.set(tool.name, tool);
    this.handlers.set(tool.name, tool.handler);
    console.log(`[DynamicRegistry] Registered tool: ${tool.name}`);
  }

  /**
   * Unregister a tool
   */
  unregister(toolName: string): boolean {
    const existed = this.tools.has(toolName);
    this.tools.delete(toolName);
    this.handlers.delete(toolName);
    if (existed) {
      console.log(`[DynamicRegistry] Unregistered tool: ${toolName}`);
    }
    return existed;
  }

  /**
   * Get a tool by name
   */
  get(toolName: string): ToolDefinition | undefined {
    return this.tools.get(toolName);
  }

  /**
   * Get all registered tools
   */
  getAll(): ToolDefinition[] {
    return Array.from(this.tools.values());
  }

  /**
   * Get all registered tools (alias for getAll)
   */
  listTools(): ToolDefinition[] {
    return this.getAll();
  }

  /**
   * Check if a tool is registered
   */
  has(toolName: string): boolean {
    return this.tools.has(toolName);
  }

  /**
   * Execute a registered tool
   */
  async execute(toolName: string, params: Record<string, unknown>): Promise<unknown> {
    const handler = this.handlers.get(toolName);
    if (!handler) {
      throw new Error(`Tool ${toolName} not found in registry`);
    }
    return handler(params);
  }

  /**
   * Get tool count
   */
  size(): number {
    return this.tools.size;
  }
}
