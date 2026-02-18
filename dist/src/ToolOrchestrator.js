"use strict";
/**
 * ToolOrchestrator - Coordinates all JIT Tool Synthesis components
 * Provides unified API for tool synthesis, approval, execution, and monitoring
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ToolOrchestrator = void 0;
exports.createOrchestrator = createOrchestrator;
exports.createFullOrchestrator = createFullOrchestrator;
exports.createDevOrchestrator = createDevOrchestrator;
const ToolSynthesizer_1 = require("./ToolSynthesizer");
const HumanApprovalQueue_1 = require("./HumanApprovalQueue");
const DynamicRegistry_1 = require("./DynamicRegistry");
const ToolSandbox_1 = require("./ToolSandbox");
const ToolCache_1 = require("./ToolCache");
const ToolAudit_1 = require("./ToolAudit");
const ToolHooks_1 = require("./ToolHooks");
const ToolAnalytics_1 = require("./ToolAnalytics");
const ToolScheduler_1 = require("./ToolScheduler");
const ToolDiscovery_1 = require("./ToolDiscovery");
const UIRenderer_1 = require("./UIRenderer");
const DEFAULT_CONFIG = {
    enableAutoApproval: false,
    enableCaching: true,
    enableAudit: true,
    enableScheduling: true
};
class ToolOrchestrator {
    constructor(constitution, config = {}) {
        this.config = { ...DEFAULT_CONFIG, ...config };
        // Core components
        this.synthesizer = new ToolSynthesizer_1.ToolSynthesizer(constitution);
        this.approvalQueue = new HumanApprovalQueue_1.HumanApprovalQueue();
        this.registry = new DynamicRegistry_1.DynamicRegistry();
        this.sandbox = new ToolSandbox_1.ToolSandbox(this.config.sandboxConfig);
        this.uiRenderer = new UIRenderer_1.UIRenderer();
        // Optional components
        if (this.config.enableCaching) {
            this.cache = new ToolCache_1.ToolCache(this.config.cacheConfig);
        }
        if (this.config.enableAudit) {
            this.audit = new ToolAudit_1.ToolAudit(this.config.auditConfig);
        }
        if (this.config.enableScheduling) {
            this.scheduler = new ToolScheduler_1.ToolScheduler();
        }
        // Initialize hooks and analytics
        this.hooks = new ToolHooks_1.ToolHooks();
        this.analytics = new ToolAnalytics_1.ToolAnalytics();
        this.discovery = new ToolDiscovery_1.ToolDiscovery();
    }
    /**
     * Synthesize a new tool from natural language request
     */
    async synthesize(request) {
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
            }
            else {
                this.audit?.logApproval(tool.name, false, approval.approver || 'system', request.userId);
                this.hooks?.trigger('onApproval', { type: 'onApproval', toolName: tool.name, timestamp: new Date() });
                return { success: false, tool, approval, error: 'Tool rejected' };
            }
        }
        catch (error) {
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
    async execute(toolName, params, options = {}) {
        const startTime = Date.now();
        // Get tool from registry
        const tool = this.registry.get(toolName);
        if (!tool) {
            return { success: false, error: `Tool not found: ${toolName}` };
        }
        // Check cache first
        if (this.config.enableCaching && options.useCache !== false && this.cache) {
            const cacheKey = ToolCache_1.ToolCache.generateKey(tool, params);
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
                const cacheKey = ToolCache_1.ToolCache.generateKey(tool, params);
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
        }
        catch (error) {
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
    schedule(toolName, params, schedule, options = {}) {
        if (!this.scheduler) {
            throw new Error('Scheduling is not enabled');
        }
        const taskId = this.scheduler.scheduleInterval(toolName, params, schedule.intervalMs, schedule.maxRuns);
        return taskId;
    }
    /**
     * Discover tools based on query
     */
    discover(query, context) {
        const results = this.discovery?.discover({ userQuery: query, ...context }, 10) || [];
        return results.map(r => this.registry.get(r.toolName)).filter((t) => t !== undefined);
    }
    /**
     * Generate UI for a tool
     */
    generateUI(toolName, theme = 'dark') {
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
    getPendingApprovals() {
        return this.approvalQueue.getHistory();
    }
    /**
     * Approve or reject a pending tool
     */
    async reviewTool(toolName, approved, approver) {
        const result = await this.approvalQueue.review(toolName, approved);
        if (!result)
            return false;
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
    getStats() {
        const cacheStats = this.cache?.getStats();
        const analyticsSummary = this.analytics?.getSummary();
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
    onHook(type, handler) {
        this.hooks?.register(type, async (ctx) => {
            await handler(ctx);
        });
    }
    /**
     * Export all tools
     */
    exportTools() {
        return this.registry.export();
    }
    /**
     * Import tools
     */
    importTools(data) {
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
    listTools() {
        return this.registry.getAll();
    }
    /**
     * Get tool by name
     */
    getTool(name) {
        return this.registry.get(name);
    }
    /**
     * Get audit events
     */
    getAuditEvents(filter) {
        return this.audit?.query(filter) || [];
    }
    /**
     * Get analytics summary
     */
    getAnalytics() {
        return this.analytics?.getSummary();
    }
}
exports.ToolOrchestrator = ToolOrchestrator;
/**
 * Factory function to create orchestrator with common configuration
 */
function createOrchestrator(constitution, config) {
    return new ToolOrchestrator(constitution, config);
}
/**
 * Create orchestrator with all features enabled
 */
function createFullOrchestrator(constitution) {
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
function createDevOrchestrator(constitution) {
    return new ToolOrchestrator(constitution, {
        enableAutoApproval: true,
        enableCaching: true,
        enableAudit: false,
        enableScheduling: false
    });
}
