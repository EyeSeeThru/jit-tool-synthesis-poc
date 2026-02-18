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
export class ToolHooks {
  private hooks: Map<HookType, Map<string, HookRegistration>> = new Map();
  private globalHooks: Map<string, HookRegistration> = new Map();
  private stats: Map<string, HookStats> = new Map();
  private executionOrder: HookType[] = [
    'beforeSynthesize',
    'afterSynthesize', 
    'beforeExecute',
    'afterExecute',
    'onError',
    'onApproval'
  ];

  constructor() {
    // Initialize hook maps for each type
    this.executionOrder.forEach(type => {
      this.hooks.set(type, new Map());
    });
  }

  /**
   * Register a hook for a specific type
   */
  register(type: HookType, handler: HookHandler, description?: string): string {
    const id = `hook_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const registration: HookRegistration = {
      id,
      type,
      handler,
      enabled: true,
      description
    };
    
    this.hooks.get(type)!.set(id, registration);
    this.globalHooks.set(id, registration);
    this.stats.set(id, { totalRuns: 0, successCount: 0, errorCount: 0 });
    
    return id;
  }

  /**
   * Register multiple hooks at once
   */
  registerMany(registrations: Array<{ type: HookType; handler: HookHandler; description?: string }>): string[] {
    return registrations.map(reg => this.register(reg.type, reg.handler, reg.description));
  }

  /**
   * Unregister a hook by ID
   */
  unregister(hookId: string): boolean {
    const hook = this.globalHooks.get(hookId);
    if (!hook) return false;
    
    this.hooks.get(hook.type)!.delete(hookId);
    this.globalHooks.delete(hookId);
    this.stats.delete(hookId);
    
    return true;
  }

  /**
   * Enable or disable a hook
   */
  setEnabled(hookId: string, enabled: boolean): boolean {
    const hook = this.globalHooks.get(hookId);
    if (!hook) return false;
    
    hook.enabled = enabled;
    return true;
  }

  /**
   * Trigger hooks of a specific type
   */
  async trigger(type: HookType, context: Partial<HookContext> = {}): Promise<void> {
    const fullContext: HookContext = {
      type,
      timestamp: new Date(),
      ...context
    };

    const hooksOfType = this.hooks.get(type);
    if (!hooksOfType) return;

    const startTime = Date.now();
    
    for (const [, hook] of hooksOfType) {
      if (!hook.enabled) continue;

      const hookStats = this.stats.get(hook.id)!;
      hookStats.totalRuns++;
      
      try {
        await hook.handler(fullContext);
        hookStats.successCount++;
        hookStats.lastRun = new Date();
      } catch (error) {
        hookStats.errorCount++;
        console.error(`[ToolHooks] Error in hook ${hook.id}:`, error);
      }
    }

    // Add execution time to context
    fullContext.executionTime = Date.now() - startTime;
  }

  /**
   * Trigger before synthesis
   */
  async beforeSynthesize(request: string): Promise<void> {
    await this.trigger('beforeSynthesize', { params: { request } as any });
  }

  /**
   * Trigger after synthesis
   */
  async afterSynthesize(toolName: string, tool: ToolDefinition): Promise<void> {
    await this.trigger('afterSynthesize', { 
      toolName, 
      params: tool.parameters as any 
    });
  }

  /**
   * Trigger before execution
   */
  async beforeExecute(toolName: string, params: Record<string, unknown>): Promise<void> {
    await this.trigger('beforeExecute', { toolName, params });
  }

  /**
   * Trigger after execution
   */
  async afterExecute(toolName: string, params: Record<string, unknown>, result: ToolExecutionResult): Promise<void> {
    await this.trigger('afterExecute', { toolName, params, result });
  }

  /**
   * Trigger on error
   */
  async onError(toolName: string, params: Record<string, unknown>, error: Error): Promise<void> {
    await this.trigger('onError', { toolName, params, error });
  }

  /**
   * Trigger on approval
   */
  async onApproval(toolName: string, approved: boolean, approver?: string): Promise<void> {
    await this.trigger('onApproval', { 
      toolName, 
      params: { approved, approver } as any 
    });
  }

  /**
   * Get all registered hooks
   */
  getHooks(type?: HookType): HookRegistration[] {
    if (type) {
      return Array.from(this.hooks.get(type)?.values() || []);
    }
    return Array.from(this.globalHooks.values());
  }

  /**
   * Get hook statistics
   */
  getStats(hookId: string): HookStats | undefined {
    return this.stats.get(hookId);
  }

  /**
   * Get all statistics
   */
  getAllStats(): Map<string, HookStats> {
    return new Map(this.stats);
  }

  /**
   * Get hooks by type
   */
  getHooksByType(type: HookType): HookRegistration[] {
    return Array.from(this.hooks.get(type)?.values() || []);
  }

  /**
   * Clear all hooks
   */
  clear(): void {
    this.hooks.forEach(hookMap => hookMap.clear());
    this.globalHooks.clear();
    this.stats.clear();
  }

  /**
   * Clear hooks of a specific type
   */
  clearType(type: HookType): void {
    const hooksOfType = this.hooks.get(type);
    if (hooksOfType) {
      hooksOfType.forEach((_, id) => {
        this.globalHooks.delete(id);
        this.stats.delete(id);
      });
      hooksOfType.clear();
    }
  }

  /**
   * Export hooks configuration
   */
  export(): object {
    const exported: Record<string, unknown> = {};
    
    for (const [type, hookMap] of this.hooks) {
      const hooksOfType = Array.from(hookMap.values()).map(h => ({
        type: h.type,
        description: h.description,
        enabled: h.enabled
      }));
      if (hooksOfType.length > 0) {
        exported[type] = hooksOfType;
      }
    }
    
    return exported;
  }

  /**
   * Get summary of hooks
   */
  getSummary(): { total: number; byType: Record<HookType, number>; enabled: number; disabled: number } {
    let total = 0;
    let enabled = 0;
    const byType: Record<HookType, number> = {} as any;
    
    this.executionOrder.forEach(type => {
      const hooksOfType = this.hooks.get(type)!;
      byType[type] = hooksOfType.size;
      total += hooksOfType.size;
      hooksOfType.forEach(hook => {
        if (hook.enabled) enabled++;
      });
    });

    return { total, byType, enabled, disabled: total - enabled };
  }
}

/**
 * Create a ToolHooks instance with common logging hooks
 */
export function createToolHooksWithLogging(): ToolHooks {
  const hooks = new ToolHooks();

  // Before synthesize - log the request
  hooks.register(
    'beforeSynthesize',
    (ctx) => console.log(`[Hook] Tool synthesis requested: ${(ctx.params as any)?.request}`),
    'Log synthesis requests'
  );

  // After synthesize - log created tool
  hooks.register(
    'afterSynthesize',
    (ctx) => console.log(`[Hook] Tool created: ${ctx.toolName}`),
    'Log created tools'
  );

  // Before execute - log execution start
  hooks.register(
    'beforeExecute',
    (ctx) => console.log(`[Hook] Executing tool: ${ctx.toolName}`),
    'Log execution starts'
  );

  // After execute - log result
  hooks.register(
    'afterExecute',
    (ctx) => console.log(`[Hook] Tool ${ctx.toolName} completed in ${ctx.executionTime}ms`),
    'Log execution completion'
  );

  // On error - log error
  hooks.register(
    'onError',
    (ctx) => console.error(`[Hook] Tool error: ${ctx.toolName} - ${ctx.error?.message}`),
    'Log errors'
  );

  // On approval - log approval decision
  hooks.register(
    'onApproval',
    (ctx) => console.log(`[Hook] Tool ${ctx.toolName} ${(ctx.params as any)?.approved ? 'approved' : 'rejected'}`),
    'Log approval decisions'
  );

  return hooks;
}

/**
 * Create a ToolHooks instance with analytics hooks
 */
export function createToolHooksWithAnalytics(analytics: {
  track: (event: string, data: Record<string, unknown>) => void;
}): ToolHooks {
  const hooks = new ToolHooks();

  hooks.register(
    'beforeSynthesize',
    (ctx) => analytics.track('tool_synthesis_request', { request: (ctx.params as any)?.request }),
    'Track synthesis requests'
  );

  hooks.register(
    'afterSynthesize',
    (ctx) => analytics.track('tool_created', { toolName: ctx.toolName }),
    'Track tool creation'
  );

  hooks.register(
    'beforeExecute',
    (ctx) => analytics.track('tool_execution_start', { toolName: ctx.toolName, params: ctx.params }),
    'Track execution starts'
  );

  hooks.register(
    'afterExecute',
    (ctx) => analytics.track('tool_execution_complete', { 
      toolName: ctx.toolName,
      executionTime: ctx.executionTime,
      success: ctx.result?.success
    }),
    'Track execution completion'
  );

  hooks.register(
    'onError',
    (ctx) => analytics.track('tool_error', { toolName: ctx.toolName, error: ctx.error?.message }),
    'Track errors'
  );

  hooks.register(
    'onApproval',
    (ctx) => analytics.track('tool_approval', { 
      toolName: ctx.toolName, 
      approved: (ctx.params as any)?.approved 
    }),
    'Track approvals'
  );

  return hooks;
}
