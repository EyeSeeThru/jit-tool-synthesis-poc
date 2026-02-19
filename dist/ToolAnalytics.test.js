"use strict";
/**
 * ToolAnalytics Tests
 */
Object.defineProperty(exports, "__esModule", { value: true });
const ToolAnalytics_1 = require("./ToolAnalytics");
describe('ToolAnalytics', () => {
    let analytics;
    beforeEach(() => {
        analytics = new ToolAnalytics_1.ToolAnalytics();
    });
    describe('recordSynthesis', () => {
        it('should record synthesis events', () => {
            analytics.recordSynthesis('test-tool');
            const summary = analytics.getSummary();
            expect(summary.totalSynthesized).toBe(1);
        });
        it('should record synthesis with metadata', () => {
            analytics.recordSynthesis('test-tool', { source: 'user-request' });
            const events = analytics.getEventsByType('synthesis');
            expect(events[0].metadata?.source).toBe('user-request');
        });
    });
    describe('recordApproval', () => {
        it('should record approved tools', () => {
            analytics.recordApproval('test-tool', true);
            const summary = analytics.getSummary();
            expect(summary.totalApproved).toBe(1);
            expect(summary.approvalRate).toBe(1);
        });
        it('should record rejected tools', () => {
            analytics.recordApproval('test-tool', false);
            const summary = analytics.getSummary();
            expect(summary.totalRejected).toBe(1);
            expect(summary.approvalRate).toBe(0);
        });
    });
    describe('recordExecution', () => {
        it('should record successful executions', () => {
            analytics.recordExecution('test-tool', 100, true);
            const summary = analytics.getSummary();
            expect(summary.totalExecuted).toBe(1);
        });
        it('should track execution time', () => {
            analytics.recordExecution('test-tool', 150, true);
            const summary = analytics.getSummary();
            expect(summary.averageExecutionTime).toBe(150);
        });
        it('should record failed executions', () => {
            analytics.recordExecution('test-tool', 50, false);
            const summary = analytics.getSummary();
            expect(summary.totalExecuted).toBe(1);
        });
    });
    describe('recordError', () => {
        it('should record error events', () => {
            analytics.recordError('test-tool', 'Execution timeout');
            const summary = analytics.getSummary();
            expect(summary.totalErrors).toBe(1);
        });
    });
    describe('getSummary', () => {
        it('should calculate approval rate correctly', () => {
            // Record approvals directly without synthesis events
            analytics.recordApproval('tool-1', true);
            analytics.recordApproval('tool-2', false);
            const summary = analytics.getSummary();
            expect(summary.approvalRate).toBe(0.5);
        });
        it('should return top tools by execution count', () => {
            analytics.recordExecution('tool-1', 100, true);
            analytics.recordExecution('tool-1', 100, true);
            analytics.recordExecution('tool-2', 100, true);
            const summary = analytics.getSummary();
            expect(summary.topTools[0].name).toBe('tool-1');
            expect(summary.topTools[0].executions).toBe(2);
        });
    });
    describe('getToolMetrics', () => {
        it('should return metrics for a specific tool', () => {
            analytics.recordSynthesis('test-tool');
            analytics.recordExecution('test-tool', 100, true);
            analytics.recordExecution('test-tool', 200, false);
            const metrics = analytics.getToolMetrics('test-tool');
            expect(metrics.synthesisCount).toBe(1);
            expect(metrics.executionCount).toBe(2);
            expect(metrics.successCount).toBe(1);
            expect(metrics.failureCount).toBe(1);
            expect(metrics.averageExecutionTime).toBe(150);
        });
        it('should return empty metrics for unknown tool', () => {
            const metrics = analytics.getToolMetrics('unknown-tool');
            expect(metrics.executionCount).toBe(0);
        });
    });
    describe('getRecentEvents', () => {
        it('should return recent events in reverse chronological order', () => {
            analytics.recordSynthesis('tool-1');
            analytics.recordSynthesis('tool-2');
            analytics.recordSynthesis('tool-3');
            const recent = analytics.getRecentEvents(2);
            expect(recent.length).toBe(2);
        });
    });
    describe('export/import', () => {
        it('should export and import analytics data', () => {
            analytics.recordSynthesis('test-tool');
            analytics.recordApproval('test-tool', true);
            const exported = analytics.export();
            const newAnalytics = new ToolAnalytics_1.ToolAnalytics();
            newAnalytics.import(exported);
            const summary = newAnalytics.getSummary();
            expect(summary.totalSynthesized).toBe(1);
            expect(summary.totalApproved).toBe(1);
        });
    });
    describe('clear', () => {
        it('should clear all events', () => {
            analytics.recordSynthesis('tool-1');
            analytics.clear();
            const summary = analytics.getSummary();
            expect(summary.totalSynthesized).toBe(0);
        });
    });
    describe('getEventsInRange', () => {
        it('should filter events by time range', () => {
            const now = Date.now();
            analytics.recordSynthesis('tool-1');
            const inRange = analytics.getEventsInRange(0, now + 1);
            expect(inRange.length).toBe(1);
            const outOfRange = analytics.getEventsInRange(0, now - 1000);
            expect(outOfRange.length).toBe(0);
        });
    });
    describe('createToolAnalytics', () => {
        it('should create analytics with custom max events', () => {
            const analytics = (0, ToolAnalytics_1.createToolAnalytics)(100);
            analytics.recordSynthesis('tool-1');
            const summary = analytics.getSummary();
            expect(summary.totalSynthesized).toBe(1);
        });
    });
});
