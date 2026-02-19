"use strict";
/**
 * ToolAudit - Audit logging for tool synthesis and execution
 * Provides compliance tracking, security logging, and access auditing
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ToolAudit = void 0;
exports.createToolAudit = createToolAudit;
exports.createComplianceAudit = createComplianceAudit;
exports.createDevAudit = createDevAudit;
const DEFAULT_CONFIG = {
    retentionDays: 90,
    includeIPAddress: true,
    includeSessionId: true,
    logParameters: true,
    logResults: true,
    alertOnViolation: false,
    violationThreshold: 5
};
class ToolAudit {
    constructor(config = {}) {
        this.events = [];
        this.violationCount = 0;
        this.listeners = new Set();
        this.config = { ...DEFAULT_CONFIG, ...config };
    }
    /**
     * Generate unique event ID
     */
    generateId() {
        return `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    /**
     * Log an audit event
     */
    log(type, toolName, details = {}, options) {
        const event = {
            id: this.generateId(),
            timestamp: Date.now(),
            type,
            toolName,
            userId: options.userId,
            sessionId: options.sessionId,
            ipAddress: this.config.includeIPAddress ? options.ipAddress : undefined,
            details: this.config.logParameters ? details : {},
            result: this.config.logResults ? options.result : undefined,
            duration: options.duration,
            success: options.success,
            error: options.error
        };
        this.events.push(event);
        // Track violations
        if (type === 'sandbox_violation') {
            this.violationCount++;
        }
        // Notify listeners
        this.listeners.forEach(listener => listener(event));
        // Cleanup old events
        this.cleanup();
        return event;
    }
    /**
     * Log tool synthesis
     */
    logSynthesis(tool, userId, sessionId) {
        return this.log('tool_synthesized', tool.name, {
            parameters: tool.parameters,
            handlerType: typeof tool.handler,
        }, { userId, sessionId, success: true });
    }
    /**
     * Log tool approval
     */
    logApproval(toolName, approved, approver, userId) {
        return this.log(approved ? 'tool_approved' : 'tool_rejected', toolName, { approver }, { userId, success: true });
    }
    /**
     * Log tool execution
     */
    logExecution(toolName, params, result, duration, userId, sessionId, ipAddress) {
        return this.log('tool_executed', toolName, { params }, {
            userId,
            sessionId,
            ipAddress,
            result,
            duration,
            success: result.success,
            error: result.error
        });
    }
    /**
     * Log sandbox violation
     */
    logViolation(toolName, violation, details) {
        return this.log('sandbox_violation', toolName, { violation, ...details }, {
            success: false,
            error: violation
        });
    }
    /**
     * Query audit events with filters
     */
    query(filter = {}) {
        return this.events.filter(event => {
            if (filter.startDate && event.timestamp < filter.startDate)
                return false;
            if (filter.endDate && event.timestamp > filter.endDate)
                return false;
            if (filter.types?.length && !filter.types.includes(event.type))
                return false;
            if (filter.toolNames?.length && !filter.toolNames.includes(event.toolName))
                return false;
            if (filter.userIds?.length && event.userId && !filter.userIds.includes(event.userId))
                return false;
            if (filter.sessionIds?.length && event.sessionId && !filter.sessionIds.includes(event.sessionId))
                return false;
            if (filter.success !== undefined && event.success !== filter.success)
                return false;
            return true;
        });
    }
    /**
     * Get summary statistics
     */
    getSummary(filter = {}) {
        const events = this.query(filter);
        const eventsByType = {
            tool_synthesized: 0,
            tool_approved: 0,
            tool_rejected: 0,
            tool_executed: 0,
            tool_failed: 0,
            tool_registered: 0,
            tool_deleted: 0,
            tool_imported: 0,
            tool_exported: 0,
            parameter_validated: 0,
            sandbox_violation: 0
        };
        const eventsByTool = {};
        const eventsByUser = {};
        let successCount = 0;
        let totalDuration = 0;
        let durationCount = 0;
        for (const event of events) {
            eventsByType[event.type]++;
            eventsByTool[event.toolName] = (eventsByTool[event.toolName] || 0) + 1;
            if (event.userId) {
                eventsByUser[event.userId] = (eventsByUser[event.userId] || 0) + 1;
            }
            if (event.success)
                successCount++;
            if (event.duration) {
                totalDuration += event.duration;
                durationCount++;
            }
        }
        return {
            totalEvents: events.length,
            eventsByType,
            eventsByTool,
            eventsByUser,
            successRate: events.length > 0 ? successCount / events.length : 0,
            averageDuration: durationCount > 0 ? totalDuration / durationCount : 0,
            violationsCount: events.filter(e => e.type === 'sandbox_violation').length
        };
    }
    /**
     * Get events for a specific tool
     */
    getToolHistory(toolName) {
        return this.query({ toolNames: [toolName] });
    }
    /**
     * Get events for a user
     */
    getUserHistory(userId) {
        return this.query({ userIds: [userId] });
    }
    /**
     * Get recent events
     */
    getRecent(count = 10) {
        return this.events.slice(-count);
    }
    /**
     * Export audit log
     */
    export(filter = {}) {
        const events = this.query(filter);
        return JSON.stringify(events, null, 2);
    }
    /**
     * Import audit log
     */
    import(data) {
        const events = JSON.parse(data);
        this.events.push(...events);
        return events.length;
    }
    /**
     * Clear audit log
     */
    clear() {
        this.events = [];
        this.violationCount = 0;
    }
    /**
     * Add event listener
     */
    onEvent(listener) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }
    /**
     * Get current violation count
     */
    getViolationCount() {
        return this.violationCount;
    }
    /**
     * Cleanup old events based on retention policy
     */
    cleanup() {
        const cutoff = Date.now() - this.config.retentionDays * 24 * 60 * 60 * 1000;
        this.events = this.events.filter(event => event.timestamp > cutoff);
    }
    /**
     * Get audit configuration
     */
    getConfig() {
        return { ...this.config };
    }
    /**
     * Update audit configuration
     */
    updateConfig(config) {
        this.config = { ...this.config, ...config };
    }
}
exports.ToolAudit = ToolAudit;
/**
 * Factory function to create audit with preset configs
 */
function createToolAudit(config) {
    return new ToolAudit(config);
}
/**
 * Create audit with strict compliance settings
 */
function createComplianceAudit() {
    return new ToolAudit({
        retentionDays: 365,
        includeIPAddress: true,
        includeSessionId: true,
        logParameters: true,
        logResults: true,
        alertOnViolation: true,
        violationThreshold: 1
    });
}
/**
 * Create audit with minimal logging (for development)
 */
function createDevAudit() {
    return new ToolAudit({
        retentionDays: 7,
        includeIPAddress: false,
        includeSessionId: false,
        logParameters: false,
        logResults: false,
        alertOnViolation: false,
        violationThreshold: 10
    });
}
