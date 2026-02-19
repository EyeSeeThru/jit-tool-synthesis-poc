"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const ToolHooks_1 = require("./ToolHooks");
describe('ToolHooks', () => {
    let hooks;
    beforeEach(() => {
        hooks = new ToolHooks_1.ToolHooks();
    });
    describe('register', () => {
        it('should register a hook and return an ID', () => {
            const handler = jest.fn();
            const id = hooks.register('beforeExecute', handler, 'Test hook');
            expect(id).toMatch(/^hook_/);
            expect(handler).not.toHaveBeenCalled();
        });
        it('should allow registering multiple hooks of same type', () => {
            const handler1 = jest.fn();
            const handler2 = jest.fn();
            hooks.register('beforeExecute', handler1);
            hooks.register('beforeExecute', handler2);
            const beforeHooks = hooks.getHooksByType('beforeExecute');
            expect(beforeHooks.length).toBe(2);
        });
    });
    describe('trigger', () => {
        it('should execute all hooks of the triggered type', async () => {
            const handler1 = jest.fn();
            const handler2 = jest.fn();
            hooks.register('beforeExecute', handler1);
            hooks.register('beforeExecute', handler2);
            await hooks.trigger('beforeExecute', { toolName: 'test', params: {} });
            expect(handler1).toHaveBeenCalledTimes(1);
            expect(handler2).toHaveBeenCalledTimes(1);
        });
        it('should pass context to handlers', async () => {
            let receivedContext;
            hooks.register('beforeExecute', (ctx) => {
                receivedContext = ctx;
            });
            await hooks.trigger('beforeExecute', {
                toolName: 'myTool',
                params: { foo: 'bar' }
            });
            expect(receivedContext.toolName).toBe('myTool');
            expect(receivedContext.params.foo).toBe('bar');
            expect(receivedContext.type).toBe('beforeExecute');
            expect(receivedContext.timestamp).toBeInstanceOf(Date);
        });
        it('should not execute disabled hooks', async () => {
            const handler = jest.fn();
            const id = hooks.register('beforeExecute', handler);
            hooks.setEnabled(id, false);
            await hooks.trigger('beforeExecute', { toolName: 'test', params: {} });
            expect(handler).not.toHaveBeenCalled();
        });
        it('should continue executing other hooks if one throws', async () => {
            const handler1 = jest.fn().mockImplementation(() => { throw new Error('Hook error'); });
            const handler2 = jest.fn();
            hooks.register('beforeExecute', handler1);
            hooks.register('beforeExecute', handler2);
            await hooks.trigger('beforeExecute', { toolName: 'test', params: {} });
            expect(handler1).toHaveBeenCalledTimes(1);
            expect(handler2).toHaveBeenCalledTimes(1);
        });
    });
    describe('convenience methods', () => {
        it('should trigger beforeSynthesize', async () => {
            const handler = jest.fn();
            hooks.register('beforeSynthesize', handler);
            await hooks.beforeSynthesize('Calculate compound interest');
            expect(handler).toHaveBeenCalledTimes(1);
            expect(handler.mock.calls[0][0].params.request).toBe('Calculate compound interest');
        });
        it('should trigger afterSynthesize', async () => {
            const handler = jest.fn();
            hooks.register('afterSynthesize', handler);
            const tool = { name: 'testTool', parameters: {} };
            await hooks.afterSynthesize('testTool', tool);
            expect(handler).toHaveBeenCalledTimes(1);
        });
        it('should trigger beforeExecute', async () => {
            const handler = jest.fn();
            hooks.register('beforeExecute', handler);
            await hooks.beforeExecute('myTool', { amount: 100 });
            expect(handler).toHaveBeenCalledTimes(1);
            expect(handler.mock.calls[0][0].toolName).toBe('myTool');
        });
        it('should trigger afterExecute', async () => {
            const handler = jest.fn();
            hooks.register('afterExecute', handler);
            const result = { success: true, result: 500 };
            await hooks.afterExecute('myTool', { amount: 100 }, result);
            expect(handler).toHaveBeenCalledTimes(1);
            expect(handler.mock.calls[0][0].result.result).toBe(500);
        });
        it('should trigger onError', async () => {
            const handler = jest.fn();
            hooks.register('onError', handler);
            const error = new Error('Test error');
            await hooks.onError('myTool', { amount: 100 }, error);
            expect(handler).toHaveBeenCalledTimes(1);
            expect(handler.mock.calls[0][0].error.message).toBe('Test error');
        });
        it('should trigger onApproval', async () => {
            const handler = jest.fn();
            hooks.register('onApproval', handler);
            await hooks.onApproval('myTool', true, 'user1');
            expect(handler).toHaveBeenCalledTimes(1);
            expect(handler.mock.calls[0][0].params.approved).toBe(true);
        });
    });
    describe('unregister', () => {
        it('should remove a registered hook', () => {
            const handler = jest.fn();
            const id = hooks.register('beforeExecute', handler);
            hooks.unregister(id);
            const retrieved = hooks.getHooksByType('beforeExecute');
            expect(retrieved.length).toBe(0);
        });
        it('should return false for non-existent hook', () => {
            const result = hooks.unregister('non_existent_id');
            expect(result).toBe(false);
        });
    });
    describe('setEnabled', () => {
        it('should toggle hook enabled state', () => {
            const handler = jest.fn();
            const id = hooks.register('beforeExecute', handler);
            hooks.setEnabled(id, false);
            hooks.setEnabled(id, true);
            const retrieved = hooks.getHooksByType('beforeExecute')[0];
            expect(retrieved.enabled).toBe(true);
        });
    });
    describe('getHooks', () => {
        it('should get all hooks when no type specified', () => {
            hooks.register('beforeExecute', jest.fn());
            hooks.register('afterExecute', jest.fn());
            hooks.register('onError', jest.fn());
            const all = hooks.getHooks();
            expect(all.length).toBe(3);
        });
        it('should filter by type when specified', () => {
            hooks.register('beforeExecute', jest.fn());
            hooks.register('beforeExecute', jest.fn());
            hooks.register('afterExecute', jest.fn());
            const beforeHooks = hooks.getHooks('beforeExecute');
            expect(beforeHooks.length).toBe(2);
        });
    });
    describe('stats', () => {
        it('should track hook statistics', async () => {
            hooks.register('beforeExecute', jest.fn());
            await hooks.trigger('beforeExecute', { toolName: 'test', params: {} });
            const stats = hooks.getAllStats();
            expect(stats.size).toBeGreaterThan(0);
        });
        it('should track success and error counts', async () => {
            const errorHandler = jest.fn().mockImplementation(() => { throw new Error('Error'); });
            const successHandler = jest.fn();
            hooks.register('beforeExecute', errorHandler);
            hooks.register('beforeExecute', successHandler);
            await hooks.trigger('beforeExecute', { toolName: 'test', params: {} });
            const allStats = hooks.getAllStats();
            let hasErrors = false;
            let hasSuccess = false;
            allStats.forEach(stat => {
                if (stat.errorCount > 0)
                    hasErrors = true;
                if (stat.successCount > 0)
                    hasSuccess = true;
            });
            expect(hasErrors).toBe(true);
            expect(hasSuccess).toBe(true);
        });
    });
    describe('clear', () => {
        it('should clear all hooks', () => {
            hooks.register('beforeExecute', jest.fn());
            hooks.register('afterExecute', jest.fn());
            hooks.register('onError', jest.fn());
            hooks.clear();
            expect(hooks.getHooks().length).toBe(0);
        });
        it('should clear hooks of specific type', () => {
            hooks.register('beforeExecute', jest.fn());
            hooks.register('afterExecute', jest.fn());
            hooks.clearType('beforeExecute');
            expect(hooks.getHooksByType('beforeExecute').length).toBe(0);
            expect(hooks.getHooksByType('afterExecute').length).toBe(1);
        });
    });
    describe('export', () => {
        it('should export hooks configuration', () => {
            hooks.register('beforeExecute', jest.fn(), 'Test hook');
            hooks.register('afterExecute', jest.fn());
            const exported = hooks.export();
            expect(exported).toHaveProperty('beforeExecute');
            expect(exported).toHaveProperty('afterExecute');
        });
    });
    describe('getSummary', () => {
        it('should return summary statistics', () => {
            hooks.register('beforeExecute', jest.fn());
            hooks.register('beforeExecute', jest.fn());
            hooks.register('afterExecute', jest.fn());
            hooks.setEnabled(hooks.getHooks('beforeExecute')[0].id, false);
            const summary = hooks.getSummary();
            expect(summary.total).toBe(3);
            expect(summary.byType.beforeExecute).toBe(2);
            expect(summary.byType.afterExecute).toBe(1);
            expect(summary.enabled).toBe(2);
            expect(summary.disabled).toBe(1);
        });
    });
    describe('registerMany', () => {
        it('should register multiple hooks at once', () => {
            const registrations = [
                { type: 'beforeExecute', handler: jest.fn(), desc: 'test1' },
                { type: 'afterExecute', handler: jest.fn(), desc: 'test2' },
            ];
            const ids = hooks.registerMany(registrations);
            expect(ids.length).toBe(2);
            expect(hooks.getHooks().length).toBe(2);
        });
    });
});
describe('createToolHooksWithLogging', () => {
    let hooks;
    let consoleSpy;
    beforeEach(() => {
        consoleSpy = jest.spyOn(console, 'log').mockImplementation();
        hooks = (0, ToolHooks_1.createToolHooksWithLogging)();
    });
    afterEach(() => {
        consoleSpy.mockRestore();
    });
    it('should create hooks with logging handlers', () => {
        const summary = hooks.getSummary();
        expect(summary.total).toBe(6); // All hook types
    });
    it('should log synthesis requests', async () => {
        await hooks.beforeSynthesize('Calculate interest');
        expect(consoleSpy).toHaveBeenCalledWith('[Hook] Tool synthesis requested: Calculate interest');
    });
});
describe('createToolHooksWithAnalytics', () => {
    it('should create hooks with analytics handlers', () => {
        const mockAnalytics = {
            track: jest.fn()
        };
        const hooks = (0, ToolHooks_1.createToolHooksWithAnalytics)(mockAnalytics);
        const summary = hooks.getSummary();
        expect(summary.total).toBe(6);
        expect(mockAnalytics.track).not.toHaveBeenCalled(); // Not triggered yet
    });
    it('should track events through analytics', async () => {
        const mockAnalytics = {
            track: jest.fn()
        };
        const hooks = (0, ToolHooks_1.createToolHooksWithAnalytics)(mockAnalytics);
        await hooks.afterSynthesize('myTool', {});
        expect(mockAnalytics.track).toHaveBeenCalledWith('tool_created', { toolName: 'myTool' });
    });
});
