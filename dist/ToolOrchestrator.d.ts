/**
 * ToolOrchestrator - Coordinates all JIT Tool Synthesis components
 * Provides unified API for tool synthesis, approval, execution, and monitoring
 */
import { ToolDefinition, SynthesisRequest } from './ToolSynthesizer';
import { Approval } from './HumanApprovalQueue';
import { SandboxConfig } from './ToolSandbox';
import { CacheConfig } from './ToolCache';
import { AuditConfig } from './ToolAudit';
import { HookType } from './ToolHooks';
export interface OrchestratorConfig {
    enableAutoApproval: boolean;
    enableCaching: boolean;
    enableAudit: boolean;
    enableScheduling: boolean;
    sandboxConfig?: Partial<SandboxConfig>;
    cacheConfig?: Partial<CacheConfig>;
    auditConfig?: Partial<AuditConfig>;
}
export interface SynthesisResult {
    success: boolean;
    tool?: ToolDefinition;
    approval?: Approval;
    error?: string;
}
export interface OrchestratorExecutionResult {
    success: boolean;
    result?: unknown;
    error?: string;
    cached?: boolean;
    duration?: number;
}
export interface OrchestratorStats {
    toolsRegistered: number;
    toolsSynthesized: number;
    toolsApproved: number;
    toolsRejected: number;
    executionsTotal: number;
    executionsCached: number;
    cacheHitRate: number;
    auditEvents: number;
    scheduledTasks: number;
}
export declare class ToolOrchestrator {
    private synthesizer;
    private approvalQueue;
    private registry;
    private sandbox;
    private cache?;
    private audit?;
    private hooks?;
    private analytics?;
    private scheduler?;
    private discovery?;
    private uiRenderer;
    private config;
    constructor(constitution: string, config?: Partial<OrchestratorConfig>);
    /**
     * Synthesize a new tool from natural language request
     */
    synthesize(request: SynthesisRequest): Promise<SynthesisResult>;
    /**
     * Execute a tool by name with parameters
     */
    execute(toolName: string, params: Record<string, unknown>, options?: {
        userId?: string;
        sessionId?: string;
        ipAddress?: string;
        useCache?: boolean;
    }): Promise<OrchestratorExecutionResult>;
    /**
     * Schedule a tool execution
     */
    schedule(toolName: string, params: Record<string, unknown>, schedule: {
        intervalMs: number;
        maxRuns?: number;
    }, options?: {
        userId?: string;
        onComplete?: (result: OrchestratorExecutionResult) => void;
        onError?: (error: string) => void;
    }): string;
    /**
     * Discover tools based on query
     */
    discover(query: string, context?: Record<string, unknown>): ToolDefinition[];
    /**
     * Generate UI for a tool
     */
    generateUI(toolName: string, theme?: 'light' | 'dark'): string;
    /**
     * Get pending approvals
     */
    getPendingApprovals(): Approval[];
    /**
     * Approve or reject a pending tool
     */
    reviewTool(toolName: string, approved: boolean, approver: string): Promise<boolean>;
    /**
     * Get orchestrator statistics
     */
    getStats(): OrchestratorStats;
    /**
     * Register hook handler
     */
    onHook(type: HookType, handler: (context: Record<string, unknown>) => void | Promise<void>): void;
    /**
     * Export all tools
     */
    exportTools(): string;
    /**
     * Import tools
     */
    importTools(data: string): number;
    /**
     * Get all registered tools
     */
    listTools(): ToolDefinition[];
    /**
     * Get tool by name
     */
    getTool(name: string): ToolDefinition | undefined;
    /**
     * Get audit events
     */
    getAuditEvents(filter?: Record<string, unknown>): unknown[];
    /**
     * Get analytics summary
     */
    getAnalytics(): unknown;
}
/**
 * Factory function to create orchestrator with common configuration
 */
export declare function createOrchestrator(constitution: string, config?: Partial<OrchestratorConfig>): ToolOrchestrator;
/**
 * Create orchestrator with all features enabled
 */
export declare function createFullOrchestrator(constitution: string): ToolOrchestrator;
/**
 * Create orchestrator for development/testing
 */
export declare function createDevOrchestrator(constitution: string): ToolOrchestrator;
