/**
 * ToolOrchestrator - Coordinates all JIT Tool Synthesis components
 * Provides unified API for tool synthesis, approval, execution, and monitoring
 */

import { ToolSynthesizer, ToolDefinition, SynthesisRequest } from './ToolSynthesizer';
import { HumanApprovalQueue, Approval } from './HumanApprovalQueue';
import { DynamicRegistry } from './DynamicRegistry';
import { ToolSandbox, SandboxConfig } from './ToolSandbox';
import { ToolCache, CacheConfig } from './ToolCache';
import { ToolAudit, AuditConfig } from './ToolAudit';
import { ToolHooks, HookType } from './ToolHooks';
import { ToolAnalytics } from './ToolAnalytics';
import { ToolScheduler } from './ToolScheduler';
import { ToolDiscovery } from './ToolDiscovery';
import { UIRenderer } from './UIRenderer';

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

const DEFAULT_CONFIG: OrchestratorConfig = {
  enableAutoApproval: false,
  enableCaching: true,
  enableAudit: true,
  enableScheduling: true
};

export class ToolOrchestrator {
  private synthesizer: ToolSynthesizer;
  private approvalQueue: HumanApprovalQueue;
  private registry: DynamicRegistry;
  private sandbox: ToolSandbox;
  private cache?: ToolCache;
  private audit?: ToolAudit;
  private hooks?: ToolHooks;
  private analytics?: ToolAnalytics;
  private scheduler?: ToolScheduler;
  private discovery?: ToolDiscovery;
  private uiRenderer: UIRenderer;
  private config: OrchestratorConfig;

  constructor(
    constitution: string,
    config: Partial<OrchestratorConfig> = {}
  ) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    
    // Core components
    this.synthesizer = new ToolSynthesizer(constitution);
    this.approvalQueue = new HumanApprovalQueue();
    this.registry = new DynamicRegistry();
    this.sandbox = new ToolSandbox(this.config.sandboxConfig);
    this.uiRenderer = new UIRenderer();

    // Optional components
    if (this.config.enableCaching) {
      this.cache = new ToolCache(this.config.cacheConfig);
    }
    
    if (this.config.enableAudit) {
      this.audit = new ToolAudit(this.config.auditConfig);
    }
    
    if (this.config.enableScheduling) {
      this.scheduler = new ToolScheduler();
    }

    // Initialize hooks and analytics
    this.hooks = new ToolHooks();
    this.analytics = new ToolAnalytics();
    this.discovery = new ToolDiscovery();
  }

  /**
   * Synthesize a new tool from natural language request
   */
  async synthesize(request: SynthesisRequest): Promise<SynthesisResult> {
    // Trigger beforeSynthesize hook
    this.hooks?.trigger('beforeSynthesize', { type: 'beforeSynthesize', timestamp: new Date() });

    try {
      // Synthesize tool definition
      const tool = await this.synthesizer.synthesize(request);
      
      this.audit?.logSynthesis(tool, request.userId, request.sessionId);

      // Request approval
      const approval = await this.approvalQueue.requestApproval(tool);

      if (approval.status === 'approved') {
        // Register tool
        this.registry.register(tool);
        
        // Update discovery index
        this.discovery?.indexTool(tool);

        this.audit?.logApproval(tool.name, true, approval.approver || 'system', request.userId);

        // Trigger afterSynthesize hook
        this.hooks?.trigger('afterSynthesize', { type: 'afterSynthesize', toolName: tool.name, timestamp: new Date() });

        return { success: true, tool, approval };
      } else {
        this.audit?.logApproval(tool.name, false, approval.approver || 'system', request.userId);
        this.hooks?.trigger('onApproval', { type: 'onApproval', toolName: tool.name, timestamp: new Date() });

        return { success: false, tool, approval, error: 'Tool rejected' };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      this.audit?.log('tool_failed', request.capability, { request }, {
        success: false,
        error: errorMessage
      });

      this.hooks?.trigger('onError', { type: 'onError', error: error instanceof Error ? error : new Error(errorMessage), timestamp: new Date() });

      return { success: false, error: errorMessage };
    }
  }

  /**
   * Execute a tool by name with parameters
   */
  async execute(
    toolName: string,
    params: Record<string, unknown>,
    options: {
      userId?: string;
      sessionId?: string;
      ipAddress?: string;
      useCache?: boolean;
    } = {}
  ): Promise<OrchestratorExecutionResult> {
    const startTime = Date.now();

    // Get tool from registry
    const tool = this.registry.get(toolName);
    if (!tool) {
      return { success: false, error: `Tool not found: ${toolName}` };
    }

    // Check cache first
    if (this.config.enableCaching && options.useCache !== false && this.cache) {
      const cacheKey = ToolCache.generateKey(tool, params);
      const cached = this.cache.get(cacheKey);
      
      if (cached) {
        return {
          success: cached.success,
          result: cached.result,
          cached: true,
          duration: Date.now() - startTime
        };
      }
    }

    // Trigger beforeExecute hook
    this.hooks?.trigger('beforeExecute', { type: 'beforeExecute', toolName, params, timestamp: new Date() });

    try {
      // Execute in sandbox
      const result = await this.sandbox.execute(tool.handler, params);
      
      const duration = Date.now() - startTime;

      // Cache result
      if (this.config.enableCaching && this.cache && result.success) {
        const cacheKey = ToolCache.generateKey(tool, params);
        this.cache.set(cacheKey, result);
      }

      // Log audit
      this.audit?.logExecution(toolName, params, result, duration, options.userId, options.sessionId, options.ipAddress);

      // Trigger afterExecute hook
      this.hooks?.trigger('afterExecute', { type: 'afterExecute', toolName, params, result: { success: result.success, result: result.result }, executionTime: duration, timestamp: new Date() });

      return {
        success: result.success,
        result: result.result,
        duration
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const errorObj = error instanceof Error ? error : new Error(errorMessage);
      const duration = Date.now() - startTime;

      this.audit?.logExecution(toolName, params, { success: false, error: errorMessage }, duration, options.userId);
      this.hooks?.trigger('onError', { toolName, params, error: errorObj });

      return { success: false, error: errorMessage, duration };
    }
  }

  /**
   * Schedule a tool execution
   */
  schedule(
    toolName: string,
    params: Record<string, unknown>,
    schedule: { intervalMs: number; maxRuns?: number },
    options: {
      userId?: string;
      onComplete?: (result: OrchestratorExecutionResult) => void;
      onError?: (error: string) => void;
    } = {}
  ): string {
    if (!this.scheduler) {
      throw new Error('Scheduling is not enabled');
    }

    const taskId = this.scheduler.scheduleInterval(
      toolName,
      params,
      schedule.intervalMs,
      schedule.maxRuns
    );

    return taskId;
  }

  /**
   * Discover tools based on query
   */
  discover(query: string, context?: Record<string, unknown>): ToolDefinition[] {
    const results = this.discovery?.discover(
      { userQuery: query, ...context as any }, 
      10
    ) || [];
    return results.map(r => this.registry.get(r.toolName)).filter((t): t is ToolDefinition => t !== undefined);
  }

  /**
   * Generate UI for a tool
   */
  generateUI(toolName: string, theme: 'light' | 'dark' = 'dark'): string {
    const tool = this.registry.get(toolName);
    if (!tool) {
      throw new Error(`Tool not found: ${toolName}`);
    }

    const rendered = this.uiRenderer.renderToolForm(tool, { theme });
    return rendered.code;
  }

  /**
   * Get pending approvals
   */
  getPendingApprovals(): Approval[] {
    return this.approvalQueue.getHistory();
  }

  /**
   * Approve or reject a pending tool
   */
  async reviewTool(toolName: string, approved: boolean, approver: string): Promise<boolean> {
    const result = await this.approvalQueue.review(toolName, approved);
    if (!result) return false;

    if (approved) {
      const regTool = this.registry.get(toolName);
      if (regTool) {
        this.discovery?.indexTool(regTool);
      }
    }
    return true;
  }

  /**
   * Get orchestrator statistics
   */
  getStats(): OrchestratorStats {
    const cacheStats = this.cache?.getStats();
    const analyticsSummary = this.analytics?.getSummary() as { eventsByType?: Record<string, number> } | undefined;
    
    return {
      toolsRegistered: this.registry.getAll().length,
      toolsSynthesized: analyticsSummary?.eventsByType?.tool_synthesized || 0,
      toolsApproved: analyticsSummary?.eventsByType?.tool_approved || 0,
      toolsRejected: analyticsSummary?.eventsByType?.tool_rejected || 0,
      executionsTotal: analyticsSummary?.eventsByType?.tool_executed || 0,
      executionsCached: cacheStats?.hits || 0,
      cacheHitRate: cacheStats?.hitRate || 0,
      auditEvents: this.audit?.getSummary().totalEvents || 0,
      scheduledTasks: this.scheduler?.getStats().total || 0
    };
  }

  /**
   * Register hook handler
   */
  onHook(type: HookType, handler: (context: Record<string, unknown>) => void | Promise<void>): void {
    this.hooks?.register(type, async (ctx) => {
      await handler(ctx as unknown as Record<string, unknown>);
    });
  }

  /**
   * Export all tools
   */
  exportTools(): string {
    return this.registry.export();
  }

  /**
   * Import tools
   */
  importTools(data: string): number {
    const parsed = JSON.parse(data);
    // Handle both array format and { tools: [...] } format
    const tools = Array.isArray(parsed) ? parsed : (parsed.tools || []);
    let count = 0;
    for (const tool of tools) {
      this.registry.register(tool);
      this.discovery?.indexTool(tool);
      count++;
    }
    return count;
  }

  /**
   * Get all registered tools
   */
  listTools(): ToolDefinition[] {
    return this.registry.getAll();
  }

  /**
   * Get tool by name
   */
  getTool(name: string): ToolDefinition | undefined {
    return this.registry.get(name);
  }

  /**
   * Get audit events
   */
  getAuditEvents(filter?: Record<string, unknown>): unknown[] {
    return this.audit?.query(filter as any) || [];
  }

  /**
   * Get analytics summary
   */
  getAnalytics(): unknown {
    return this.analytics?.getSummary();
  }
}

/**
 * Factory function to create orchestrator with common configuration
 */
export function createOrchestrator(
  constitution: string,
  config?: Partial<OrchestratorConfig>
): ToolOrchestrator {
  return new ToolOrchestrator(constitution, config);
}

/**
 * Create orchestrator with all features enabled
 */
export function createFullOrchestrator(constitution: string): ToolOrchestrator {
  return new ToolOrchestrator(constitution, {
    enableAutoApproval: false,
    enableCaching: true,
    enableAudit: true,
    enableScheduling: true
  });
}

/**
 * Create orchestrator for development/testing
 */
export function createDevOrchestrator(constitution: string): ToolOrchestrator {
  return new ToolOrchestrator(constitution, {
    enableAutoApproval: true,
    enableCaching: true,
    enableAudit: false,
    enableScheduling: false
  });
}
