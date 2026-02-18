"use strict";
/**
 * ToolHooks - Pre/post execution hooks for tools
 * Enables logging, validation, analytics triggers, and custom callbacks
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ToolHooks = void 0;
exports.createToolHooksWithLogging = createToolHooksWithLogging;
exports.createToolHooksWithAnalytics = createToolHooksWithAnalytics;
/**
 * ToolHooks - Manages lifecycle hooks for tool synthesis and execution
 */
class ToolHooks {
    constructor() {
        this.hooks = new Map();
        this.globalHooks = new Map();
        this.stats = new Map();
        this.executionOrder = [
            'beforeSynthesize',
            'afterSynthesize',
            'beforeExecute',
            'afterExecute',
            'onError',
            'onApproval'
        ];
        // Initialize hook maps for each type
        this.executionOrder.forEach(type => {
            this.hooks.set(type, new Map());
        });
    }
    /**
     * Register a hook for a specific type
     */
    register(type, handler, description) {
        const id = `hook_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const registration = {
            id,
            type,
            handler,
            enabled: true,
            description
        };
        this.hooks.get(type).set(id, registration);
        this.globalHooks.set(id, registration);
        this.stats.set(id, { totalRuns: 0, successCount: 0, errorCount: 0 });
        return id;
    }
    /**
     * Register multiple hooks at once
     */
    registerMany(registrations) {
        return registrations.map(reg => this.register(reg.type, reg.handler, reg.description));
    }
    /**
     * Unregister a hook by ID
     */
    unregister(hookId) {
        const hook = this.globalHooks.get(hookId);
        if (!hook)
            return false;
        this.hooks.get(hook.type).delete(hookId);
        this.globalHooks.delete(hookId);
        this.stats.delete(hookId);
        return true;
    }
    /**
     * Enable or disable a hook
     */
    setEnabled(hookId, enabled) {
        const hook = this.globalHooks.get(hookId);
        if (!hook)
            return false;
        hook.enabled = enabled;
        return true;
    }
    /**
     * Trigger hooks of a specific type
     */
    async trigger(type, context = {}) {
        const fullContext = {
            type,
            timestamp: new Date(),
            ...context
        };
        const hooksOfType = this.hooks.get(type);
        if (!hooksOfType)
            return;
        const startTime = Date.now();
        for (const [, hook] of hooksOfType) {
            if (!hook.enabled)
                continue;
            const hookStats = this.stats.get(hook.id);
            hookStats.totalRuns++;
            try {
                await hook.handler(fullContext);
                hookStats.successCount++;
                hookStats.lastRun = new Date();
            }
            catch (error) {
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
    async beforeSynthesize(request) {
        await this.trigger('beforeSynthesize', { params: { request } });
    }
    /**
     * Trigger after synthesis
     */
    async afterSynthesize(toolName, tool) {
        await this.trigger('afterSynthesize', {
            toolName,
            params: tool.parameters
        });
    }
    /**
     * Trigger before execution
     */
    async beforeExecute(toolName, params) {
        await this.trigger('beforeExecute', { toolName, params });
    }
    /**
     * Trigger after execution
     */
    async afterExecute(toolName, params, result) {
        await this.trigger('afterExecute', { toolName, params, result });
    }
    /**
     * Trigger on error
     */
    async onError(toolName, params, error) {
        await this.trigger('onError', { toolName, params, error });
    }
    /**
     * Trigger on approval
     */
    async onApproval(toolName, approved, approver) {
        await this.trigger('onApproval', {
            toolName,
            params: { approved, approver }
        });
    }
    /**
     * Get all registered hooks
     */
    getHooks(type) {
        if (type) {
            return Array.from(this.hooks.get(type)?.values() || []);
        }
        return Array.from(this.globalHooks.values());
    }
    /**
     * Get hook statistics
     */
    getStats(hookId) {
        return this.stats.get(hookId);
    }
    /**
     * Get all statistics
     */
    getAllStats() {
        return new Map(this.stats);
    }
    /**
     * Get hooks by type
     */
    getHooksByType(type) {
        return Array.from(this.hooks.get(type)?.values() || []);
    }
    /**
     * Clear all hooks
     */
    clear() {
        this.hooks.forEach(hookMap => hookMap.clear());
        this.globalHooks.clear();
        this.stats.clear();
    }
    /**
     * Clear hooks of a specific type
     */
    clearType(type) {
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
    export() {
        const exported = {};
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
    getSummary() {
        let total = 0;
        let enabled = 0;
        const byType = {};
        this.executionOrder.forEach(type => {
            const hooksOfType = this.hooks.get(type);
            byType[type] = hooksOfType.size;
            total += hooksOfType.size;
            hooksOfType.forEach(hook => {
                if (hook.enabled)
                    enabled++;
            });
        });
        return { total, byType, enabled, disabled: total - enabled };
    }
}
exports.ToolHooks = ToolHooks;
/**
 * Create a ToolHooks instance with common logging hooks
 */
function createToolHooksWithLogging() {
    const hooks = new ToolHooks();
    // Before synthesize - log the request
    hooks.register('beforeSynthesize', (ctx) => console.log(`[Hook] Tool synthesis requested: ${ctx.params?.request}`), 'Log synthesis requests');
    // After synthesize - log created tool
    hooks.register('afterSynthesize', (ctx) => console.log(`[Hook] Tool created: ${ctx.toolName}`), 'Log created tools');
    // Before execute - log execution start
    hooks.register('beforeExecute', (ctx) => console.log(`[Hook] Executing tool: ${ctx.toolName}`), 'Log execution starts');
    // After execute - log result
    hooks.register('afterExecute', (ctx) => console.log(`[Hook] Tool ${ctx.toolName} completed in ${ctx.executionTime}ms`), 'Log execution completion');
    // On error - log error
    hooks.register('onError', (ctx) => console.error(`[Hook] Tool error: ${ctx.toolName} - ${ctx.error?.message}`), 'Log errors');
    // On approval - log approval decision
    hooks.register('onApproval', (ctx) => console.log(`[Hook] Tool ${ctx.toolName} ${ctx.params?.approved ? 'approved' : 'rejected'}`), 'Log approval decisions');
    return hooks;
}
/**
 * Create a ToolHooks instance with analytics hooks
 */
function createToolHooksWithAnalytics(analytics) {
    const hooks = new ToolHooks();
    hooks.register('beforeSynthesize', (ctx) => analytics.track('tool_synthesis_request', { request: ctx.params?.request }), 'Track synthesis requests');
    hooks.register('afterSynthesize', (ctx) => analytics.track('tool_created', { toolName: ctx.toolName }), 'Track tool creation');
    hooks.register('beforeExecute', (ctx) => analytics.track('tool_execution_start', { toolName: ctx.toolName, params: ctx.params }), 'Track execution starts');
    hooks.register('afterExecute', (ctx) => analytics.track('tool_execution_complete', {
        toolName: ctx.toolName,
        executionTime: ctx.executionTime,
        success: ctx.result?.success
    }), 'Track execution completion');
    hooks.register('onError', (ctx) => analytics.track('tool_error', { toolName: ctx.toolName, error: ctx.error?.message }), 'Track errors');
    hooks.register('onApproval', (ctx) => analytics.track('tool_approval', {
        toolName: ctx.toolName,
        approved: ctx.params?.approved
    }), 'Track approvals');
    return hooks;
}
