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
  topTools: { name: string; executions: number }[];
  synthesisByHour: { hour: number; count: number }[];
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

export class ToolAnalytics {
  private events: AnalyticsEvent[] = [];
  private maxEvents: number;

  constructor(maxEvents: number = 1000) {
    this.maxEvents = maxEvents;
  }

  /**
   * Record a synthesis event
   */
  recordSynthesis(toolName: string, metadata?: Record<string, unknown>): void {
    this.events.push({
      type: 'synthesis',
      toolName,
      timestamp: Date.now(),
      metadata
    });
    this.prune();
  }

  /**
   * Record an approval event
   */
  recordApproval(toolName: string, approved: boolean, metadata?: Record<string, unknown>): void {
    this.events.push({
      type: approved ? 'approval' : 'rejection',
      toolName,
      timestamp: Date.now(),
      success: approved,
      metadata
    });
    this.prune();
  }

  /**
   * Record a tool execution event
   */
  recordExecution(toolName: string, duration: number, success: boolean, metadata?: Record<string, unknown>): void {
    this.events.push({
      type: 'execution',
      toolName,
      timestamp: Date.now(),
      duration,
      success,
      metadata
    });
    this.prune();
  }

  /**
   * Record an error event
   */
  recordError(toolName: string, error: string): void {
    this.events.push({
      type: 'error',
      toolName,
      timestamp: Date.now(),
      success: false,
      metadata: { error }
    });
    this.prune();
  }

  /**
   * Get summary statistics
   */
  getSummary(): AnalyticsSummary {
    const synthesisEvents = this.events.filter(e => e.type === 'synthesis');
    const approvalEvents = this.events.filter(e => e.type === 'approval' || e.type === 'rejection');
    const executedEvents = this.events.filter(e => e.type === 'execution');
    const errorEvents = this.events.filter(e => e.type === 'error');
    const rejectedEvents = this.events.filter(e => e.type === 'rejection');

    const approvedCount = approvalEvents.filter(e => e.success).length;
    const totalApprovalEvents = approvalEvents.length;

    const executionTimes = executedEvents
      .filter(e => e.duration !== undefined)
      .map(e => e.duration!);

    const toolExecutionCounts = new Map<string, number>();
    executedEvents.forEach(e => {
      toolExecutionCounts.set(e.toolName, (toolExecutionCounts.get(e.toolName) || 0) + 1);
    });

    const topTools = Array.from(toolExecutionCounts.entries())
      .map(([name, executions]) => ({ name, executions }))
      .sort((a, b) => b.executions - a.executions)
      .slice(0, 10);

    const hourCounts = new Map<number, number>();
    synthesisEvents.forEach(e => {
      const hour = new Date(e.timestamp).getHours();
      hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1);
    });

    const synthesisByHour = Array.from(hourCounts.entries())
      .map(([hour, count]) => ({ hour, count }))
      .sort((a, b) => a.hour - b.hour);

    return {
      totalSynthesized: synthesisEvents.length,
      totalApproved: approvedCount,
      totalRejected: rejectedEvents.length,
      totalExecuted: executedEvents.length,
      totalErrors: errorEvents.length,
      approvalRate: totalApprovalEvents > 0 ? approvedCount / totalApprovalEvents : 0,
      executionRate: synthesisEvents.length > 0 ? executedEvents.length / synthesisEvents.length : 0,
      averageExecutionTime: executionTimes.length > 0 
        ? executionTimes.reduce((a, b) => a + b, 0) / executionTimes.length 
        : 0,
      topTools,
      synthesisByHour
    };
  }

  /**
   * Get metrics for a specific tool
   */
  getToolMetrics(toolName: string): ToolMetrics {
    const toolEvents = this.events.filter(e => e.toolName === toolName);
    const syntheses = toolEvents.filter(e => e.type === 'synthesis');
    const executions = toolEvents.filter(e => e.type === 'execution');
    const successes = executions.filter(e => e.success);
    const failures = executions.filter(e => !e.success);
    const executionTimes = executions
      .filter(e => e.duration !== undefined)
      .map(e => e.duration!);

    return {
      name: toolName,
      synthesisCount: syntheses.length,
      executionCount: executions.length,
      successCount: successes.length,
      failureCount: failures.length,
      averageExecutionTime: executionTimes.length > 0
        ? executionTimes.reduce((a, b) => a + b, 0) / executionTimes.length
        : 0,
      lastExecuted: executions.length > 0 
        ? Math.max(...executions.map(e => e.timestamp)) 
        : 0,
      lastSynthesis: syntheses.length > 0 
        ? Math.max(...syntheses.map(e => e.timestamp)) 
        : 0
    };
  }

  /**
   * Get all tool metrics
   */
  getAllToolMetrics(): ToolMetrics[] {
    const toolNames = new Set(this.events.map(e => e.toolName));
    return Array.from(toolNames).map(name => this.getToolMetrics(name));
  }

  /**
   * Get recent events
   */
  getRecentEvents(limit: number = 10): AnalyticsEvent[] {
    return [...this.events]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  /**
   * Export analytics data
   */
  export(): string {
    return JSON.stringify({
      events: this.events,
      summary: this.getSummary(),
      toolMetrics: this.getAllToolMetrics()
    }, null, 2);
  }

  /**
   * Import analytics data
   */
  import(data: string): void {
    try {
      const parsed = JSON.parse(data);
      if (parsed.events) {
        this.events = parsed.events;
      }
    } catch (e) {
      console.error('[ToolAnalytics] Failed to import:', e);
    }
  }

  /**
   * Clear all events
   */
  clear(): void {
    this.events = [];
  }

  /**
   * Get events filtered by type
   */
  getEventsByType(type: AnalyticsEvent['type']): AnalyticsEvent[] {
    return this.events.filter(e => e.type === type);
  }

  /**
   * Get events within a time range
   */
  getEventsInRange(startTime: number, endTime: number): AnalyticsEvent[] {
    return this.events.filter(e => e.timestamp >= startTime && e.timestamp <= endTime);
  }

  private prune(): void {
    if (this.events.length > this.maxEvents) {
      this.events = this.events.slice(-this.maxEvents);
    }
  }
}

/**
 * Create a ToolAnalytics instance with default settings
 */
export function createToolAnalytics(maxEvents?: number): ToolAnalytics {
  return new ToolAnalytics(maxEvents);
}
