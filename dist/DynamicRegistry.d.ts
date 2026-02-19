/**
 * DynamicRegistry - Runtime tool registration service with versioning and persistence
 * Part of JIT Tool Synthesis POC
 */
import type { ToolDefinition } from './ToolSynthesizer.js';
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
export declare class DynamicRegistry {
    private tools;
    private handlers;
    private versions;
    private persistenceConfig;
    /**
     * Configure persistence
     */
    configurePersistence(config: PersistenceConfig): void;
    /**
     * Save registry to disk
     */
    private saveToDisk;
    /**
     * Load registry from disk
     */
    private loadFromDisk;
    /**
     * Register a new tool in the runtime
     */
    register(tool: ToolDefinition, changelog?: string): void;
    /**
     * Add a tool version
     */
    private addVersion;
    /**
     * Get tool version history
     */
    getVersionHistory(toolName: string): ToolVersion[];
    /**
     * Get specific version of a tool
     */
    getVersion(toolName: string, version: number): ToolVersion | undefined;
    /**
     * Rollback to previous version
     */
    rollback(toolName: string): boolean;
    /**
     * Unregister a tool
     */
    unregister(toolName: string): boolean;
    /**
     * Get a tool by name
     */
    get(toolName: string): ToolDefinition | undefined;
    /**
     * Get all registered tools
     */
    getAll(): ToolDefinition[];
    /**
     * Get all registered tools (alias for getAll)
     */
    listTools(): ToolDefinition[];
    /**
     * Check if a tool is registered
     */
    has(toolName: string): boolean;
    /**
     * Execute a registered tool
     */
    execute(toolName: string, params: Record<string, unknown>): Promise<unknown>;
    /**
     * Get tool count
     */
    size(): number;
    /**
     * Export all tools as JSON (for persistence)
     */
    export(): string;
    /**
     * Import tools from JSON
     */
    import(json: string): number;
}
