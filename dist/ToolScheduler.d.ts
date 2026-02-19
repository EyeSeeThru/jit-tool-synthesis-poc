/**
 * ToolScheduler - Schedule and automate tool executions
 * Part of JIT Tool Synthesis POC
 */
export interface ScheduledTask {
    id: string;
    toolName: string;
    params: Record<string, unknown>;
    schedule: ScheduleConfig;
    status: 'pending' | 'running' | 'completed' | 'failed' | 'paused';
    lastRun?: Date;
    nextRun?: Date;
    result?: unknown;
    error?: string;
    runCount: number;
    maxRuns?: number;
    createdAt: Date;
}
export interface ScheduleConfig {
    type: 'once' | 'interval' | 'cron';
    intervalMs?: number;
    cronExpression?: string;
    startTime?: Date;
    endTime?: Date;
}
export interface SchedulerConfig {
    maxConcurrent?: number;
    defaultTimeout?: number;
    enableLogging?: boolean;
}
type TaskHandler = (task: ScheduledTask) => Promise<void>;
/**
 * Schedules and manages tool executions
 */
export declare class ToolScheduler {
    private tasks;
    private intervalIds;
    private handlers;
    private config;
    private taskListeners;
    constructor(config?: SchedulerConfig);
    /**
     * Register a tool handler for scheduled execution
     */
    registerHandler(toolName: string, handler: (params: Record<string, unknown>) => Promise<unknown>): void;
    /**
     * Schedule a tool execution
     */
    schedule(toolName: string, params: Record<string, unknown>, schedule: ScheduleConfig, options?: {
        maxRuns?: number;
        taskId?: string;
    }): string;
    /**
     * Schedule a one-time execution
     */
    scheduleOnce(toolName: string, params: Record<string, unknown>, startTime: Date): string;
    /**
     * Schedule recurring execution at interval
     */
    scheduleInterval(toolName: string, params: Record<string, unknown>, intervalMs: number, maxRuns?: number): string;
    /**
     * Unschedule a task
     */
    unschedule(taskId: string): boolean;
    /**
     * Pause a scheduled task
     */
    pause(taskId: string): boolean;
    /**
     * Resume a paused task
     */
    resume(taskId: string): boolean;
    /**
     * Run a scheduled task immediately
     */
    runNow(taskId: string): Promise<unknown>;
    /**
     * Get task by ID
     */
    getTask(taskId: string): ScheduledTask | undefined;
    /**
     * Get all tasks
     */
    getAllTasks(): ScheduledTask[];
    /**
     * Get tasks by status
     */
    getTasksByStatus(status: ScheduledTask['status']): ScheduledTask[];
    /**
     * Add listener for task events
     */
    on(event: string, handler: TaskHandler): void;
    /**
     * Remove task listener
     */
    off(event: string, handler: TaskHandler): void;
    /**
     * Stop all scheduled tasks
     */
    stopAll(): void;
    /**
     * Export scheduled tasks for persistence
     */
    exportTasks(): string;
    /**
     * Import tasks from export
     */
    importTasks(json: string): number;
    /**
     * Get scheduler statistics
     */
    getStats(): {
        total: number;
        pending: number;
        running: number;
        completed: number;
        failed: number;
        paused: number;
    };
    private scheduleNextRun;
    private executeTask;
    private emit;
}
/**
 * Create a configured ToolScheduler
 */
export declare function createToolScheduler(config?: SchedulerConfig): ToolScheduler;
export {};
