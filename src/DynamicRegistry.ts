/**
 * DynamicRegistry - Runtime tool registration service with versioning and persistence
 * Part of JIT Tool Synthesis POC
 */

import type { ToolDefinition } from './ToolSynthesizer.js';
import * as fs from 'fs';
import * as path from 'path';

export type ToolHandler = (params: Record<string, unknown>) => Promise<unknown>;

/**
 * Tool version info
 */
export interface ToolVersion {
  version: number;
  definition: ToolDefinition;
  createdAt: Date;
  changelog?: string;
}

/**
 * Persistence config
 */
export interface PersistenceConfig {
  enabled: boolean;
  storagePath?: string;
  autoSave?: boolean;
}

/**
 * Registry for dynamically synthesized tools with versioning and persistence
 */
export class DynamicRegistry {
  private tools: Map<string, ToolDefinition> = new Map();
  private handlers: Map<string, ToolHandler> = new Map();
  private versions: Map<string, ToolVersion[]> = new Map();
  private persistenceConfig: PersistenceConfig = { enabled: false };

  /**
   * Configure persistence
   */
  configurePersistence(config: PersistenceConfig): void {
    this.persistenceConfig = { ...this.persistenceConfig, ...config };
    if (config.enabled && config.storagePath) {
      this.loadFromDisk(config.storagePath);
    }
  }

  /**
   * Save registry to disk
   */
  private saveToDisk(storagePath: string): void {
    try {
      const data = {
        tools: Array.from(this.tools.entries()),
        versions: Array.from(this.versions.entries()).map(([k, v]) => [
          k,
          v.map((vv) => ({
            ...vv,
            definition: {
              ...vv.definition,
              handler: undefined, // Can't serialize functions
            },
            createdAt: vv.createdAt.toISOString(),
          })),
        ]),
        savedAt: new Date().toISOString(),
      };
      fs.writeFileSync(storagePath, JSON.stringify(data, null, 2));
      console.log(`[DynamicRegistry] Saved ${this.tools.size} tools to ${storagePath}`);
    } catch (error) {
      console.error('[DynamicRegistry] Save failed:', error);
    }
  }

  /**
   * Load registry from disk
   */
  private loadFromDisk(storagePath: string): void {
    try {
      if (!fs.existsSync(storagePath)) {
        console.log('[DynamicRegistry] No saved state found');
        return;
      }
      const data = JSON.parse(fs.readFileSync(storagePath, 'utf-8'));
      for (const [name, tool] of data.tools || []) {
        this.tools.set(name, tool as ToolDefinition);
        if (tool.handler) {
          this.handlers.set(name, tool.handler as ToolHandler);
        }
      }
      for (const [name, vers] of data.versions || []) {
        this.versions.set(
          name,
          (vers as any[]).map((v) => ({
            ...v,
            createdAt: new Date(v.createdAt),
          }))
        );
      }
      console.log(`[DynamicRegistry] Loaded ${this.tools.size} tools from ${storagePath}`);
    } catch (error) {
      console.error('[DynamicRegistry] Load failed:', error);
    }
  }

  /**
   * Register a new tool in the runtime
   */
  register(tool: ToolDefinition, changelog?: string): void {
    // Store previous version if exists
    if (this.tools.has(tool.name)) {
      const existing = this.tools.get(tool.name)!;
      this.addVersion(existing);
    } else {
      // First registration - add as version 1
      this.addVersion(tool);
    }

    if (this.tools.has(tool.name)) {
      console.warn(`Tool ${tool.name} already registered, updating...`);
    }
    this.tools.set(tool.name, tool);
    this.handlers.set(tool.name, tool.handler);
    console.log(`[DynamicRegistry] Registered tool: ${tool.name}`);

    if (this.persistenceConfig.enabled && this.persistenceConfig.autoSave && this.persistenceConfig.storagePath) {
      this.saveToDisk(this.persistenceConfig.storagePath);
    }
  }

  /**
   * Add a tool version
   */
  private addVersion(tool: ToolDefinition): void {
    const existing = this.versions.get(tool.name) || [];
    const lastVersion = existing.length > 0 ? existing[existing.length - 1].version : 0;
    existing.push({
      version: lastVersion + 1,
      definition: tool,
      createdAt: new Date(),
    });
    this.versions.set(tool.name, existing);
    console.log(`[DynamicRegistry] Added version ${lastVersion + 1} for tool: ${tool.name}`);
  }

  /**
   * Get tool version history
   */
  getVersionHistory(toolName: string): ToolVersion[] {
    return this.versions.get(toolName) || [];
  }

  /**
   * Get specific version of a tool
   */
  getVersion(toolName: string, version: number): ToolVersion | undefined {
    const versions = this.versions.get(toolName);
    return versions?.find((v) => v.version === version);
  }

  /**
   * Rollback to previous version
   */
  rollback(toolName: string): boolean {
    const versions = this.versions.get(toolName);
    if (!versions || versions.length <= 1) {
      console.warn(`[DynamicRegistry] Cannot rollback ${toolName}: not enough versions`);
      return false;
    }
    versions.pop(); // Remove current
    const previous = versions[versions.length - 1];
    this.tools.set(toolName, previous.definition);
    this.handlers.set(toolName, previous.definition.handler);
    console.log(`[DynamicRegistry] Rolled back ${toolName} to version ${previous.version}`);
    return true;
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

  /**
   * Export all tools as JSON (for persistence)
   */
  export(): string {
    return JSON.stringify(
      {
        tools: this.getAll(),
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    );
  }

  /**
   * Import tools from JSON
   */
  import(json: string): number {
    const data = JSON.parse(json);
    let count = 0;
    for (const tool of data.tools || []) {
      if (tool.name && tool.handler) {
        this.register(tool);
        count++;
      }
    }
    return count;
  }
}
