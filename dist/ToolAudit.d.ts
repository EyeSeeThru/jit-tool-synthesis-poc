/**
 * ToolAudit - Audit logging for tool synthesis and execution
 * Provides compliance tracking, security logging, and access auditing
 */
import { ToolDefinition } from './ToolSynthesizer';
import { ToolExecutionResult } from './ToolHooks';
export type AuditEventType = 'tool_synthesized' | 'tool_approved' | 'tool_rejected' | 'tool_executed' | 'tool_failed' | 'tool_registered' | 'tool_deleted' | 'tool_imported' | 'tool_exported' | 'parameter_validated' | 'sandbox_violation';
export interface AuditEvent {
    id: string;
    timestamp: number;
    type: AuditEventType;
    toolName: string;
    userId?: string;
    sessionId?: string;
    ipAddress?: string;
    details: Record<string, unknown>;
    result?: ToolExecutionResult;
    duration?: number;
    success: boolean;
    error?: string;
}
export interface AuditFilter {
    startDate?: number;
    endDate?: number;
    types?: AuditEventType[];
    toolNames?: string[];
    userIds?: string[];
    sessionIds?: string[];
    success?: boolean;
}
export interface AuditSummary {
    totalEvents: number;
    eventsByType: Record<AuditEventType, number>;
    eventsByTool: Record<string, number>;
    eventsByUser: Record<string, number>;
    successRate: number;
    averageDuration: number;
    violationsCount: number;
}
export interface AuditConfig {
    retentionDays: number;
    includeIPAddress: boolean;
    includeSessionId: boolean;
    logParameters: boolean;
    logResults: boolean;
    alertOnViolation: boolean;
    violationThreshold: number;
}
export declare class ToolAudit {
    private events;
    private config;
    private violationCount;
    private listeners;
    constructor(config?: Partial<AuditConfig>);
    /**
     * Generate unique event ID
     */
    private generateId;
    /**
     * Log an audit event
     */
    log(type: AuditEventType, toolName: string, details: Record<string, unknown> | undefined, options: {
        userId?: string;
        sessionId?: string;
        ipAddress?: string;
        result?: ToolExecutionResult;
        duration?: number;
        success: boolean;
        error?: string;
    }): AuditEvent;
    /**
     * Log tool synthesis
     */
    logSynthesis(tool: ToolDefinition, userId?: string, sessionId?: string): AuditEvent;
    /**
     * Log tool approval
     */
    logApproval(toolName: string, approved: boolean, approver: string, userId?: string): AuditEvent;
    /**
     * Log tool execution
     */
    logExecution(toolName: string, params: Record<string, unknown>, result: ToolExecutionResult, duration: number, userId?: string, sessionId?: string, ipAddress?: string): AuditEvent;
    /**
     * Log sandbox violation
     */
    logViolation(toolName: string, violation: string, details: Record<string, unknown>): AuditEvent;
    /**
     * Query audit events with filters
     */
    query(filter?: AuditFilter): AuditEvent[];
    /**
     * Get summary statistics
     */
    getSummary(filter?: AuditFilter): AuditSummary;
    /**
     * Get events for a specific tool
     */
    getToolHistory(toolName: string): AuditEvent[];
    /**
     * Get events for a user
     */
    getUserHistory(userId: string): AuditEvent[];
    /**
     * Get recent events
     */
    getRecent(count?: number): AuditEvent[];
    /**
     * Export audit log
     */
    export(filter?: AuditFilter): string;
    /**
     * Import audit log
     */
    import(data: string): number;
    /**
     * Clear audit log
     */
    clear(): void;
    /**
     * Add event listener
     */
    onEvent(listener: (event: AuditEvent) => void): () => void;
    /**
     * Get current violation count
     */
    getViolationCount(): number;
    /**
     * Cleanup old events based on retention policy
     */
    private cleanup;
    /**
     * Get audit configuration
     */
    getConfig(): AuditConfig;
    /**
     * Update audit configuration
     */
    updateConfig(config: Partial<AuditConfig>): void;
}
/**
 * Factory function to create audit with preset configs
 */
export declare function createToolAudit(config?: Partial<AuditConfig>): ToolAudit;
/**
 * Create audit with strict compliance settings
 */
export declare function createComplianceAudit(): ToolAudit;
/**
 * Create audit with minimal logging (for development)
 */
export declare function createDevAudit(): ToolAudit;
