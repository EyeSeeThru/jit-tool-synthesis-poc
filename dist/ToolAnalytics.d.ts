/**
 * ToolAnalytics - Track and analyze tool synthesis metrics
 */
export interface AnalyticsEvent {
    type: 'synthesis' | 'approval' | 'execution' | 'rejection' | 'error';
    toolName: string;
    timestamp: number;
    duration?: number;
    success?: boolean;
    metadata?: Record<string, unknown>;
}
export interface AnalyticsSummary {
    totalSynthesized: number;
    totalApproved: number;
    totalRejected: number;
    totalExecuted: number;
    totalErrors: number;
    approvalRate: number;
    executionRate: number;
    averageExecutionTime: number;
    topTools: {
        name: string;
        executions: number;
    }[];
    synthesisByHour: {
        hour: number;
        count: number;
    }[];
}
export interface ToolMetrics {
    name: string;
    synthesisCount: number;
    executionCount: number;
    successCount: number;
    failureCount: number;
    averageExecutionTime: number;
    lastExecuted: number;
    lastSynthesis: number;
}
export declare class ToolAnalytics {
    private events;
    private maxEvents;
    constructor(maxEvents?: number);
    /**
     * Record a synthesis event
     */
    recordSynthesis(toolName: string, metadata?: Record<string, unknown>): void;
    /**
     * Record an approval event
     */
    recordApproval(toolName: string, approved: boolean, metadata?: Record<string, unknown>): void;
    /**
     * Record a tool execution event
     */
    recordExecution(toolName: string, duration: number, success: boolean, metadata?: Record<string, unknown>): void;
    /**
     * Record an error event
     */
    recordError(toolName: string, error: string): void;
    /**
     * Get summary statistics
     */
    getSummary(): AnalyticsSummary;
    /**
     * Get metrics for a specific tool
     */
    getToolMetrics(toolName: string): ToolMetrics;
    /**
     * Get all tool metrics
     */
    getAllToolMetrics(): ToolMetrics[];
    /**
     * Get recent events
     */
    getRecentEvents(limit?: number): AnalyticsEvent[];
    /**
     * Export analytics data
     */
    export(): string;
    /**
     * Import analytics data
     */
    import(data: string): void;
    /**
     * Clear all events
     */
    clear(): void;
    /**
     * Get events filtered by type
     */
    getEventsByType(type: AnalyticsEvent['type']): AnalyticsEvent[];
    /**
     * Get events within a time range
     */
    getEventsInRange(startTime: number, endTime: number): AnalyticsEvent[];
    private prune;
}
/**
 * Create a ToolAnalytics instance with default settings
 */
export declare function createToolAnalytics(maxEvents?: number): ToolAnalytics;
