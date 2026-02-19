"use strict";
/**
 * ToolScheduler Tests
 * Part of JIT Tool Synthesis POC
 */
Object.defineProperty(exports, "__esModule", { value: true });
const ToolScheduler_1 = require("./ToolScheduler");
describe('ToolScheduler', () => {
    let scheduler;
    beforeEach(() => {
        scheduler = (0, ToolScheduler_1.createToolScheduler)({ enableLogging: false });
    });
    afterEach(() => {
        scheduler.stopAll();
    });
    describe('schedule', () => {
        it('should schedule a task', () => {
            const handler = jest.fn().mockResolvedValue({ result: 'test' });
            scheduler.registerHandler('test-tool', handler);
            const taskId = scheduler.schedule('test-tool', { value: 100 }, {
                type: 'once',
                startTime: new Date(Date.now() + 10000)
            });
            expect(taskId).toMatch(/^task_/);
            const task = scheduler.getTask(taskId);
            expect(task).toBeDefined();
            expect(task?.toolName).toBe('test-tool');
            expect(task?.status).toBe('pending');
        });
        it('should schedule interval task', () => {
            const handler = jest.fn().mockResolvedValue({ result: 'test' });
            scheduler.registerHandler('interval-tool', handler);
            const taskId = scheduler.scheduleInterval('interval-tool', {}, 1000, 2);
            const task = scheduler.getTask(taskId);
            expect(task?.schedule.type).toBe('interval');
            expect(task?.schedule.intervalMs).toBe(1000);
            expect(task?.maxRuns).toBe(2);
        });
        it('should schedule one-time task', () => {
            const handler = jest.fn().mockResolvedValue({ result: 'test' });
            scheduler.registerHandler('once-tool', handler);
            const startTime = new Date(Date.now() + 5000);
            const taskId = scheduler.scheduleOnce('once-tool', { value: 50 }, startTime);
            const task = scheduler.getTask(taskId);
            expect(task?.schedule.type).toBe('once');
            expect(task?.schedule.startTime?.getTime()).toBe(startTime.getTime());
        });
    });
    describe('unschedule', () => {
        it('should unschedule a task', () => {
            const handler = jest.fn();
            scheduler.registerHandler('test-tool', handler);
            const taskId = scheduler.schedule('test-tool', {}, {
                type: 'once',
                startTime: new Date(Date.now() + 10000)
            });
            const result = scheduler.unschedule(taskId);
            expect(result).toBe(true);
            expect(scheduler.getTask(taskId)).toBeUndefined();
        });
        it('should return false for non-existent task', () => {
            const result = scheduler.unschedule('non-existent');
            expect(result).toBe(false);
        });
    });
    describe('pause/resume', () => {
        it('should pause a task', () => {
            const handler = jest.fn();
            scheduler.registerHandler('test-tool', handler);
            const taskId = scheduler.scheduleInterval('test-tool', {}, 1000);
            const paused = scheduler.pause(taskId);
            expect(paused).toBe(true);
            expect(scheduler.getTask(taskId)?.status).toBe('paused');
        });
        it('should resume a paused task', () => {
            const handler = jest.fn();
            scheduler.registerHandler('test-tool', handler);
            const taskId = scheduler.scheduleInterval('test-tool', {}, 1000);
            scheduler.pause(taskId);
            const resumed = scheduler.resume(taskId);
            expect(resumed).toBe(true);
            expect(scheduler.getTask(taskId)?.status).toBe('pending');
        });
        it('should not pause non-pending task', () => {
            const result = scheduler.pause('non-existent');
            expect(result).toBe(false);
        });
    });
    describe('runNow', () => {
        it('should execute task immediately', async () => {
            const handler = jest.fn().mockResolvedValue({ result: 42 });
            scheduler.registerHandler('test-tool', handler);
            const taskId = scheduler.schedule('test-tool', { value: 10 }, {
                type: 'once',
                startTime: new Date(Date.now() + 10000)
            });
            const result = await scheduler.runNow(taskId);
            expect(handler).toHaveBeenCalledWith({ value: 10 });
            expect(result).toEqual({ result: 42 });
        });
        it('should throw for non-existent task', async () => {
            await expect(scheduler.runNow('non-existent')).rejects.toThrow();
        });
    });
    describe('getTasksByStatus', () => {
        it('should filter tasks by status', () => {
            const handler = jest.fn();
            scheduler.registerHandler('tool1', handler);
            scheduler.registerHandler('tool2', handler);
            scheduler.schedule('tool1', {}, { type: 'once', startTime: new Date(Date.now() + 10000) });
            scheduler.schedule('tool2', {}, { type: 'once', startTime: new Date(Date.now() + 10000) });
            // Manually set status for testing
            const tasks = scheduler.getAllTasks();
            if (tasks[0])
                tasks[0].status = 'running';
            if (tasks[1])
                tasks[1].status = 'completed';
            const pending = scheduler.getTasksByStatus('pending');
            expect(pending.length).toBe(0);
            const running = scheduler.getTasksByStatus('running');
            expect(running.length).toBe(1);
        });
    });
    describe('getStats', () => {
        it('should return correct statistics', () => {
            const handler = jest.fn();
            scheduler.registerHandler('tool', handler);
            scheduler.schedule('tool', {}, { type: 'once', startTime: new Date(Date.now() + 10000) });
            scheduler.schedule('tool', {}, { type: 'once', startTime: new Date(Date.now() + 10000) });
            const stats = scheduler.getStats();
            expect(stats.total).toBe(2);
            expect(stats.pending).toBe(2);
            expect(stats.running).toBe(0);
            expect(stats.completed).toBe(0);
            expect(stats.failed).toBe(0);
            expect(stats.paused).toBe(0);
        });
    });
    describe('export/import', () => {
        it('should export and import tasks', () => {
            const handler = jest.fn();
            scheduler.registerHandler('tool1', handler);
            scheduler.registerHandler('tool2', handler);
            scheduler.scheduleInterval('tool1', { value: 1 }, 1000);
            scheduler.scheduleInterval('tool2', { value: 2 }, 2000);
            const exported = scheduler.exportTasks();
            // Create new scheduler and import
            const newScheduler = (0, ToolScheduler_1.createToolScheduler)({ enableLogging: false });
            newScheduler.registerHandler('tool1', handler);
            newScheduler.registerHandler('tool2', handler);
            const imported = newScheduler.importTasks(exported);
            expect(imported).toBe(2);
            expect(newScheduler.getAllTasks().length).toBe(2);
        });
    });
    describe('event listeners', () => {
        it('should emit start event', async () => {
            const handler = jest.fn().mockResolvedValue({ result: 'test' });
            scheduler.registerHandler('test-tool', handler);
            const startHandler = jest.fn();
            scheduler.on('start', startHandler);
            const taskId = scheduler.schedule('test-tool', {}, {
                type: 'once',
                startTime: new Date(Date.now() + 10000)
            });
            await scheduler.runNow(taskId);
            expect(startHandler).toHaveBeenCalled();
        });
        it('should emit complete event', async () => {
            const handler = jest.fn().mockResolvedValue({ result: 'test' });
            scheduler.registerHandler('test-tool', handler);
            const completeHandler = jest.fn();
            scheduler.on('complete', completeHandler);
            const taskId = scheduler.schedule('test-tool', {}, {
                type: 'once',
                startTime: new Date(Date.now() + 10000)
            });
            await scheduler.runNow(taskId);
            expect(completeHandler).toHaveBeenCalled();
        });
        it('should emit error event', async () => {
            const handler = jest.fn().mockRejectedValue(new Error('Handler error'));
            scheduler.registerHandler('test-tool', handler);
            const errorHandler = jest.fn();
            scheduler.on('error', errorHandler);
            const taskId = scheduler.schedule('test-tool', {}, {
                type: 'once',
                startTime: new Date(Date.now() + 10000)
            });
            await scheduler.runNow(taskId);
            expect(errorHandler).toHaveBeenCalled();
        });
    });
    describe('stopAll', () => {
        it('should stop all tasks', () => {
            const handler = jest.fn();
            scheduler.registerHandler('tool1', handler);
            scheduler.registerHandler('tool2', handler);
            scheduler.scheduleInterval('tool1', {}, 1000);
            scheduler.scheduleInterval('tool2', {}, 1000);
            scheduler.stopAll();
            const stats = scheduler.getStats();
            expect(stats.paused).toBe(2);
        });
    });
});
