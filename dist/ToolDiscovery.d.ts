import { ToolDefinition } from './ToolSynthesizer';
/**
 * ToolDiscovery - Recommends and discovers tools based on user context and queries
 *
 * Uses semantic matching, usage analytics, and context to suggest relevant tools.
 */
export interface DiscoveryResult {
    toolName: string;
    score: number;
    reason: string;
    matchedKeywords: string[];
}
export interface DiscoveryContext {
    userQuery?: string;
    recentTools?: string[];
    taskType?: string;
    domain?: string;
    userId?: string;
}
export interface ToolDescriptor {
    definition: ToolDefinition;
    executionCount: number;
    lastUsed?: number;
    successRate: number;
    avgExecutionTime: number;
}
export declare class ToolDiscovery {
    private tools;
    private keywordIndex;
    private domainIndex;
    private static readonly DOMAIN_KEYWORDS;
    constructor();
    /**
     * Register a tool for discovery
     */
    registerTool(definition: ToolDefinition, metrics?: {
        executionCount?: number;
        lastUsed?: number;
        successRate?: number;
        avgExecutionTime?: number;
    }): void;
    /**
     * Index a tool for keyword-based discovery
     */
    indexTool(definition: ToolDefinition): void;
    /**
     * Discover tools matching a query or context
     */
    discover(context: DiscoveryContext, limit?: number): DiscoveryResult[];
    /**
     * Get tools by domain
     */
    getByDomain(domain: string): string[];
    /**
     * Get all registered tool names
     */
    getAllTools(): string[];
    /**
     * Get tool descriptor
     */
    getToolDescriptor(name: string): ToolDescriptor | undefined;
    /**
     * Update tool metrics (call after execution)
     */
    recordExecution(toolName: string, success: boolean, executionTimeMs: number): void;
    /**
     * Suggest related tools
     */
    suggestRelated(toolName: string, limit?: number): DiscoveryResult[];
    /**
     * Export discovery index for persistence
     */
    exportIndex(): {
        tools: Record<string, ToolDescriptor>;
        keywordIndex: Record<string, string[]>;
    };
    /**
     * Import discovery index
     */
    importIndex(data: {
        tools: Record<string, ToolDescriptor>;
        keywordIndex: Record<string, string[]>;
    }): void;
}
/**
 * Create a ToolDiscovery instance
 */
export declare function createToolDiscovery(): ToolDiscovery;
