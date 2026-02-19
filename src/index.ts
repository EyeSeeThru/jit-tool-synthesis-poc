/**
 * JIT Tool Synthesis - Main Entry Point
 * Proof of Concept demonstrating dynamic tool creation
 */

export { ToolSynthesizer, type ToolDefinition, type SynthesisRequest } from './ToolSynthesizer';
export { HumanApprovalQueue, type Approval, type ApprovalStatus } from './HumanApprovalQueue';
export { DynamicRegistry } from './DynamicRegistry';
export { MCPIntegrationManager, WebMCPAdapter, createMCPSetup, MCPClient, MCPToolRegistry, MCPMethods, type MCPConnectionConfig, type MCPTool, type JSONRPCRequest, type JSONRPCResponse } from './MCPIntegration';
export { ToolSandbox, validateParams, type SandboxConfig, type ExecutionResult, type ExecutionContext, type ParameterSchema } from './ToolSandbox';
export { ToolTemplates, type ToolTemplateParams } from './ToolTemplates';
export { UIRenderer, createUIRenderer, type UIRenderOptions, type RenderedUI } from './UIRenderer';
export { ToolComposer, InferenceEngine, SmartDefaults, type CompositionResult, type InferenceResult, type InferredParam } from './ToolComposer';
export { MockMCPClient, type MockTool } from './MockMCPClient';
export { ToolAnalytics, createToolAnalytics, type AnalyticsEvent, type AnalyticsSummary, type ToolMetrics } from './ToolAnalytics';
export { ToolDiscovery, createToolDiscovery, type DiscoveryResult, type DiscoveryContext, type ToolDescriptor } from './ToolDiscovery';
export { AnalyticsDashboard, createAnalyticsDashboard, generateDashboardHTML, type DashboardConfig, type DashboardState } from './AnalyticsDashboard';
export { ToolScheduler, createToolScheduler, type ScheduledTask, type ScheduleConfig, type SchedulerConfig } from './ToolScheduler';
export { ToolHooks, createToolHooksWithLogging, createToolHooksWithAnalytics, type HookType, type HookContext, type HookHandler, type HookRegistration, type HookStats, type ToolExecutionResult } from './ToolHooks';
export { ToolCache, createToolCache, type CacheConfig, type CacheStats, type CacheEntry } from './ToolCache';
export { ToolValidator, sanitizeParams, createFinancialValidator, ToolParameterSchema, type ValidationRule, type ValidationError, type ValidationResult, type SchemaField } from './ToolValidation';
export { ToolAudit, createToolAudit, createComplianceAudit, createDevAudit, type AuditEventType, type AuditEvent, type AuditFilter, type AuditSummary, type AuditConfig } from './ToolAudit';
export { ToolOrchestrator, createOrchestrator, createFullOrchestrator, createDevOrchestrator, type OrchestratorConfig, type SynthesisResult, type OrchestratorExecutionResult, type OrchestratorStats } from './ToolOrchestrator';
