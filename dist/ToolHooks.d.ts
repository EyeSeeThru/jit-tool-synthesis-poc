/**
 * ToolHooks - Pre/post execution hooks for tools
 * Enables logging, validation, analytics triggers, and custom callbacks
 */
import { ToolDefinition } from './ToolSynthesizer';
export type HookType = 'beforeSynthesize' | 'afterSynthesize' | 'beforeExecute' | 'afterExecute' | 'onError' | 'onApproval';
export interface HookContext {
    type: HookType;
    toolName?: string;
    params?: Record<string, unknown>;
    result?: ToolExecutionResult;
    error?: Error;
    timestamp: Date;
    executionTime?: number;
}
export interface ToolExecutionResult {
    success: boolean;
    result?: unknown;
    error?: string;
    executionTime?: number;
}
export type HookHandler = (context: HookContext) => void | Promise<void>;
export interface HookRegistration {
    id: string;
    type: HookType;
    handler: HookHandler;
    enabled: boolean;
    description?: string;
}
export interface HookStats {
    totalRuns: number;
    successCount: number;
    errorCount: number;
    lastRun?: Date;
}
/**
 * ToolHooks - Manages lifecycle hooks for tool synthesis and execution
 */
export declare class ToolHooks {
    private hooks;
    private globalHooks;
    private stats;
    private executionOrder;
    constructor();
    /**
     * Register a hook for a specific type
     */
    register(type: HookType, handler: HookHandler, description?: string): string;
    /**
     * Register multiple hooks at once
     */
    registerMany(registrations: Array<{
        type: HookType;
        handler: HookHandler;
        description?: string;
    }>): string[];
    /**
     * Unregister a hook by ID
     */
    unregister(hookId: string): boolean;
    /**
     * Enable or disable a hook
     */
    setEnabled(hookId: string, enabled: boolean): boolean;
    /**
     * Trigger hooks of a specific type
     */
    trigger(type: HookType, context?: Partial<HookContext>): Promise<void>;
    /**
     * Trigger before synthesis
     */
    beforeSynthesize(request: string): Promise<void>;
    /**
     * Trigger after synthesis
     */
    afterSynthesize(toolName: string, tool: ToolDefinition): Promise<void>;
    /**
     * Trigger before execution
     */
    beforeExecute(toolName: string, params: Record<string, unknown>): Promise<void>;
    /**
     * Trigger after execution
     */
    afterExecute(toolName: string, params: Record<string, unknown>, result: ToolExecutionResult): Promise<void>;
    /**
     * Trigger on error
     */
    onError(toolName: string, params: Record<string, unknown>, error: Error): Promise<void>;
    /**
     * Trigger on approval
     */
    onApproval(toolName: string, approved: boolean, approver?: string): Promise<void>;
    /**
     * Get all registered hooks
     */
    getHooks(type?: HookType): HookRegistration[];
    /**
     * Get hook statistics
     */
    getStats(hookId: string): HookStats | undefined;
    /**
     * Get all statistics
     */
    getAllStats(): Map<string, HookStats>;
    /**
     * Get hooks by type
     */
    getHooksByType(type: HookType): HookRegistration[];
    /**
     * Clear all hooks
     */
    clear(): void;
    /**
     * Clear hooks of a specific type
     */
    clearType(type: HookType): void;
    /**
     * Export hooks configuration
     */
    export(): object;
    /**
     * Get summary of hooks
     */
    getSummary(): {
        total: number;
        byType: Record<HookType, number>;
        enabled: number;
        disabled: number;
    };
}
/**
 * Create a ToolHooks instance with common logging hooks
 */
export declare function createToolHooksWithLogging(): ToolHooks;
/**
 * Create a ToolHooks instance with analytics hooks
 */
export declare function createToolHooksWithAnalytics(analytics: {
    track: (event: string, data: Record<string, unknown>) => void;
}): ToolHooks;
