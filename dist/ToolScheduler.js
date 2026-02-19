"use strict";
/**
 * ToolScheduler - Schedule and automate tool executions
 * Part of JIT Tool Synthesis POC
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ToolScheduler = void 0;
exports.createToolScheduler = createToolScheduler;
/**
 * Schedules and manages tool executions
 */
class ToolScheduler {
    constructor(config = {}) {
        this.tasks = new Map();
        this.intervalIds = new Map();
        this.handlers = new Map();
        this.taskListeners = new Map();
        this.config = {
            maxConcurrent: config.maxConcurrent ?? 5,
            defaultTimeout: config.defaultTimeout ?? 30000,
            enableLogging: config.enableLogging ?? true,
        };
    }
    /**
     * Register a tool handler for scheduled execution
     */
    registerHandler(toolName, handler) {
        this.handlers.set(toolName, handler);
    }
    /**
     * Schedule a tool execution
     */
    schedule(toolName, params, schedule, options) {
        const taskId = options?.taskId ?? `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const task = {
            id: taskId,
            toolName,
            params,
            schedule,
            status: 'pending',
            runCount: 0,
            maxRuns: options?.maxRuns,
            createdAt: new Date(),
        };
        this.tasks.set(taskId, task);
        this.scheduleNextRun(task);
        if (this.config.enableLogging) {
            console.log(`[ToolScheduler] Scheduled task ${taskId} for tool ${toolName}`);
        }
        return taskId;
    }
    /**
     * Schedule a one-time execution
     */
    scheduleOnce(toolName, params, startTime) {
        return this.schedule(toolName, params, { type: 'once', startTime });
    }
    /**
     * Schedule recurring execution at interval
     */
    scheduleInterval(toolName, params, intervalMs, maxRuns) {
        return this.schedule(toolName, params, { type: 'interval', intervalMs }, { maxRuns, taskId: undefined });
    }
    /**
     * Unschedule a task
     */
    unschedule(taskId) {
        const task = this.tasks.get(taskId);
        if (!task)
            return false;
        // Clear any existing interval
        const intervalId = this.intervalIds.get(taskId);
        if (intervalId) {
            clearInterval(intervalId);
            this.intervalIds.delete(taskId);
        }
        this.tasks.delete(taskId);
        if (this.config.enableLogging) {
            console.log(`[ToolScheduler] Unscheduled task ${taskId}`);
        }
        return true;
    }
    /**
     * Pause a scheduled task
     */
    pause(taskId) {
        const task = this.tasks.get(taskId);
        if (!task || task.status !== 'pending')
            return false;
        task.status = 'paused';
        // Clear the interval
        const intervalId = this.intervalIds.get(taskId);
        if (intervalId) {
            clearInterval(intervalId);
            this.intervalIds.delete(taskId);
        }
        if (this.config.enableLogging) {
            console.log(`[ToolScheduler] Paused task ${taskId}`);
        }
        return true;
    }
    /**
     * Resume a paused task
     */
    resume(taskId) {
        const task = this.tasks.get(taskId);
        if (!task || task.status !== 'paused')
            return false;
        task.status = 'pending';
        this.scheduleNextRun(task);
        if (this.config.enableLogging) {
            console.log(`[ToolScheduler] Resumed task ${taskId}`);
        }
        return true;
    }
    /**
     * Run a scheduled task immediately
     */
    async runNow(taskId) {
        const task = this.tasks.get(taskId);
        if (!task)
            throw new Error(`Task ${taskId} not found`);
        return this.executeTask(task);
    }
    /**
     * Get task by ID
     */
    getTask(taskId) {
        return this.tasks.get(taskId);
    }
    /**
     * Get all tasks
     */
    getAllTasks() {
        return Array.from(this.tasks.values());
    }
    /**
     * Get tasks by status
     */
    getTasksByStatus(status) {
        return this.getAllTasks().filter(t => t.status === status);
    }
    /**
     * Add listener for task events
     */
    on(event, handler) {
        const listeners = this.taskListeners.get(event) ?? [];
        listeners.push(handler);
        this.taskListeners.set(event, listeners);
    }
    /**
     * Remove task listener
     */
    off(event, handler) {
        const listeners = this.taskListeners.get(event);
        if (listeners) {
            const index = listeners.indexOf(handler);
            if (index >= 0)
                listeners.splice(index, 1);
        }
    }
    /**
     * Stop all scheduled tasks
     */
    stopAll() {
        for (const intervalId of this.intervalIds.values()) {
            clearInterval(intervalId);
        }
        this.intervalIds.clear();
        for (const task of this.tasks.values()) {
            task.status = 'paused';
        }
    }
    /**
     * Export scheduled tasks for persistence
     */
    exportTasks() {
        const tasks = this.getAllTasks().map(t => ({
            ...t,
            status: 'pending', // Reset status on export
            lastRun: undefined,
            nextRun: undefined,
            result: undefined,
            error: undefined,
        }));
        return JSON.stringify(tasks, null, 2);
    }
    /**
     * Import tasks from export
     */
    importTasks(json) {
        const tasks = JSON.parse(json);
        let imported = 0;
        for (const task of tasks) {
            task.status = 'pending';
            task.runCount = 0;
            this.tasks.set(task.id, task);
            this.scheduleNextRun(task);
            imported++;
        }
        return imported;
    }
    /**
     * Get scheduler statistics
     */
    getStats() {
        const tasks = this.getAllTasks();
        return {
            total: tasks.length,
            pending: tasks.filter(t => t.status === 'pending').length,
            running: tasks.filter(t => t.status === 'running').length,
            completed: tasks.filter(t => t.status === 'completed').length,
            failed: tasks.filter(t => t.status === 'failed').length,
            paused: tasks.filter(t => t.status === 'paused').length,
        };
    }
    scheduleNextRun(task) {
        const now = new Date();
        switch (task.schedule.type) {
            case 'once':
                if (task.schedule.startTime && task.schedule.startTime > now) {
                    const delay = task.schedule.startTime.getTime() - now.getTime();
                    setTimeout(() => this.executeTask(task), delay);
                }
                break;
            case 'interval':
                if (task.schedule.intervalMs) {
                    const intervalId = setInterval(() => this.executeTask(task), task.schedule.intervalMs);
                    this.intervalIds.set(task.id, intervalId);
                }
                break;
            case 'cron':
                // Simple cron-like execution (full cron library would be needed for real cron)
                // For now, treat as daily at specified time
                if (task.schedule.cronExpression) {
                    const intervalId = setInterval(() => this.executeTask(task), 60000 // Check every minute
                    );
                    this.intervalIds.set(task.id, intervalId);
                }
                break;
        }
    }
    async executeTask(task) {
        const handler = this.handlers.get(task.toolName);
        if (!handler) {
            task.status = 'failed';
            task.error = `No handler registered for tool ${task.toolName}`;
            this.emit('error', task);
            return undefined;
        }
        // Check max runs
        if (task.maxRuns && task.runCount >= task.maxRuns) {
            task.status = 'completed';
            this.emit('complete', task);
            return undefined;
        }
        task.status = 'running';
        task.lastRun = new Date();
        this.emit('start', task);
        try {
            const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Task timeout')), this.config.defaultTimeout));
            const result = await Promise.race([
                handler(task.params),
                timeoutPromise
            ]);
            task.result = result;
            task.status = 'completed';
            task.error = undefined;
            task.runCount++;
            this.emit('complete', task);
            if (this.config.enableLogging) {
                console.log(`[ToolScheduler] Task ${task.id} completed successfully`);
            }
            return result;
        }
        catch (error) {
            task.status = 'failed';
            task.error = error instanceof Error ? error.message : String(error);
            task.runCount++;
            this.emit('error', task);
            if (this.config.enableLogging) {
                console.error(`[ToolScheduler] Task ${task.id} failed:`, task.error);
            }
            return undefined;
        }
    }
    emit(event, task) {
        const listeners = this.taskListeners.get(event) ?? [];
        for (const listener of listeners) {
            try {
                Promise.resolve(listener(task)).catch(err => console.error('Listener error:', err));
            }
            catch (err) {
                console.error('Listener error:', err);
            }
        }
    }
}
exports.ToolScheduler = ToolScheduler;
/**
 * Create a configured ToolScheduler
 */
function createToolScheduler(config) {
    return new ToolScheduler(config);
}
