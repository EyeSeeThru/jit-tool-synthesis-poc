/**
 * ToolAudit - Audit logging for tool synthesis and execution
 * Provides compliance tracking, security logging, and access auditing
 */

import { ToolDefinition } from './ToolSynthesizer';
import { ToolExecutionResult } from './ToolHooks';

export type AuditEventType = 
  | 'tool_synthesized'
  | 'tool_approved'
  | 'tool_rejected'
  | 'tool_executed'
  | 'tool_failed'
  | 'tool_registered'
  | 'tool_deleted'
  | 'tool_imported'
  | 'tool_exported'
  | 'parameter_validated'
  | 'sandbox_violation';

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
  duration?: number; // ms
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

const DEFAULT_CONFIG: AuditConfig = {
  retentionDays: 90,
  includeIPAddress: true,
  includeSessionId: true,
  logParameters: true,
  logResults: true,
  alertOnViolation: false,
  violationThreshold: 5
};

export class ToolAudit {
  private events: AuditEvent[] = [];
  private config: AuditConfig;
  private violationCount = 0;
  private listeners: Set<(event: AuditEvent) => void> = new Set();

  constructor(config: Partial<AuditConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Generate unique event ID
   */
  private generateId(): string {
    return `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Log an audit event
   */
  log(
    type: AuditEventType,
    toolName: string,
    details: Record<string, unknown> = {},
    options: {
      userId?: string;
      sessionId?: string;
      ipAddress?: string;
      result?: ToolExecutionResult;
      duration?: number;
      success: boolean;
      error?: string;
    }
  ): AuditEvent {
    const event: AuditEvent = {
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
  logSynthesis(
    tool: ToolDefinition,
    userId?: string,
    sessionId?: string
  ): AuditEvent {
    return this.log('tool_synthesized', tool.name, {
      parameters: tool.parameters,
      handlerType: typeof tool.handler,
    }, { userId, sessionId, success: true });
  }

  /**
   * Log tool approval
   */
  logApproval(
    toolName: string,
    approved: boolean,
    approver: string,
    userId?: string
  ): AuditEvent {
    return this.log(
      approved ? 'tool_approved' : 'tool_rejected',
      toolName,
      { approver },
      { userId, success: true }
    );
  }

  /**
   * Log tool execution
   */
  logExecution(
    toolName: string,
    params: Record<string, unknown>,
    result: ToolExecutionResult,
    duration: number,
    userId?: string,
    sessionId?: string,
    ipAddress?: string
  ): AuditEvent {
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
  logViolation(
    toolName: string,
    violation: string,
    details: Record<string, unknown>
  ): AuditEvent {
    return this.log('sandbox_violation', toolName, { violation, ...details }, {
      success: false,
      error: violation
    });
  }

  /**
   * Query audit events with filters
   */
  query(filter: AuditFilter = {}): AuditEvent[] {
    return this.events.filter(event => {
      if (filter.startDate && event.timestamp < filter.startDate) return false;
      if (filter.endDate && event.timestamp > filter.endDate) return false;
      if (filter.types?.length && !filter.types.includes(event.type)) return false;
      if (filter.toolNames?.length && !filter.toolNames.includes(event.toolName)) return false;
      if (filter.userIds?.length && event.userId && !filter.userIds.includes(event.userId)) return false;
      if (filter.sessionIds?.length && event.sessionId && !filter.sessionIds.includes(event.sessionId)) return false;
      if (filter.success !== undefined && event.success !== filter.success) return false;
      return true;
    });
  }

  /**
   * Get summary statistics
   */
  getSummary(filter: AuditFilter = {}): AuditSummary {
    const events = this.query(filter);
    
    const eventsByType: Record<AuditEventType, number> = {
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

    const eventsByTool: Record<string, number> = {};
    const eventsByUser: Record<string, number> = {};
    let successCount = 0;
    let totalDuration = 0;
    let durationCount = 0;

    for (const event of events) {
      eventsByType[event.type]++;
      eventsByTool[event.toolName] = (eventsByTool[event.toolName] || 0) + 1;
      
      if (event.userId) {
        eventsByUser[event.userId] = (eventsByUser[event.userId] || 0) + 1;
      }

      if (event.success) successCount++;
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
  getToolHistory(toolName: string): AuditEvent[] {
    return this.query({ toolNames: [toolName] });
  }

  /**
   * Get events for a user
   */
  getUserHistory(userId: string): AuditEvent[] {
    return this.query({ userIds: [userId] });
  }

  /**
   * Get recent events
   */
  getRecent(count: number = 10): AuditEvent[] {
    return this.events.slice(-count);
  }

  /**
   * Export audit log
   */
  export(filter: AuditFilter = {}): string {
    const events = this.query(filter);
    return JSON.stringify(events, null, 2);
  }

  /**
   * Import audit log
   */
  import(data: string): number {
    const events = JSON.parse(data) as AuditEvent[];
    this.events.push(...events);
    return events.length;
  }

  /**
   * Clear audit log
   */
  clear(): void {
    this.events = [];
    this.violationCount = 0;
  }

  /**
   * Add event listener
   */
  onEvent(listener: (event: AuditEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Get current violation count
   */
  getViolationCount(): number {
    return this.violationCount;
  }

  /**
   * Cleanup old events based on retention policy
   */
  private cleanup(): void {
    const cutoff = Date.now() - this.config.retentionDays * 24 * 60 * 60 * 1000;
    this.events = this.events.filter(event => event.timestamp > cutoff);
  }

  /**
   * Get audit configuration
   */
  getConfig(): AuditConfig {
    return { ...this.config };
  }

  /**
   * Update audit configuration
   */
  updateConfig(config: Partial<AuditConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

/**
 * Factory function to create audit with preset configs
 */
export function createToolAudit(config?: Partial<AuditConfig>): ToolAudit {
  return new ToolAudit(config);
}

/**
 * Create audit with strict compliance settings
 */
export function createComplianceAudit(): ToolAudit {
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
export function createDevAudit(): ToolAudit {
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
