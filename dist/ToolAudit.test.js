"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const ToolAudit_1 = require("./ToolAudit");
describe('ToolAudit', () => {
    let audit;
    beforeEach(() => {
        audit = new ToolAudit_1.ToolAudit({ retentionDays: 7 });
    });
    describe('basic logging', () => {
        it('should log audit events', () => {
            const event = audit.log('tool_synthesized', 'test_tool', {}, { success: true });
            expect(event.id).toMatch(/^audit_/);
            expect(event.toolName).toBe('test_tool');
            expect(event.type).toBe('tool_synthesized');
            expect(event.success).toBe(true);
        });
        it('should log with user and session info', () => {
            const event = audit.log('tool_executed', 'test_tool', { params: { x: 1 } }, {
                userId: 'user123',
                sessionId: 'session456',
                success: true
            });
            expect(event.userId).toBe('user123');
            expect(event.sessionId).toBe('session456');
        });
        it('should log execution results', () => {
            const result = { success: true, result: { value: 42 } };
            const event = audit.log('tool_executed', 'calculator', { params: { x: 1 } }, { result, duration: 100, success: true });
            expect(event.result).toEqual(result);
            expect(event.duration).toBe(100);
        });
    });
    describe('synthesis logging', () => {
        it('should log tool synthesis', () => {
            const tool = {
                name: 'synthesized_calculator',
                description: 'A calculator tool',
                parameters: { type: 'object', properties: {} },
                handler: async () => ({ success: true, result: {} }),
                ui: { type: 'form', fields: [] },
                createdAt: new Date()
            };
            const event = audit.logSynthesis(tool, 'user1', 'session1');
            expect(event.type).toBe('tool_synthesized');
            expect(event.toolName).toBe('synthesized_calculator');
            expect(event.userId).toBe('user1');
            expect(event.sessionId).toBe('session1');
        });
    });
    describe('approval logging', () => {
        it('should log tool approval', () => {
            const event = audit.logApproval('test_tool', true, 'admin', 'user1');
            expect(event.type).toBe('tool_approved');
            expect(event.success).toBe(true);
        });
        it('should log tool rejection', () => {
            const event = audit.logApproval('test_tool', false, 'admin', 'user1');
            expect(event.type).toBe('tool_rejected');
            expect(event.success).toBe(true);
        });
    });
    describe('execution logging', () => {
        it('should log tool execution', () => {
            const params = { principal: 1000, rate: 5, years: 10 };
            const result = { success: true, result: { amount: 1628.89 } };
            const event = audit.logExecution('compound_interest', params, result, 50, 'user1', 'session1', '192.168.1.1');
            expect(event.type).toBe('tool_executed');
            expect(event.duration).toBe(50);
            expect(event.success).toBe(true);
        });
        it('should log failed execution', () => {
            const result = { success: false, error: 'Invalid parameters' };
            const event = audit.logExecution('compound_interest', {}, result, 10, 'user1');
            expect(event.success).toBe(false);
            expect(event.error).toBe('Invalid parameters');
        });
    });
    describe('violation logging', () => {
        it('should log sandbox violations', () => {
            const event = audit.logViolation('test_tool', 'Execution timeout exceeded', { timeout: 5000, actual: 10000 });
            expect(event.type).toBe('sandbox_violation');
            expect(event.success).toBe(false);
            expect(audit.getViolationCount()).toBe(1);
        });
    });
    describe('querying', () => {
        beforeEach(() => {
            audit.log('tool_synthesized', 'tool_a', {}, { success: true });
            audit.log('tool_executed', 'tool_a', {}, { success: true });
            audit.log('tool_executed', 'tool_b', {}, { success: false });
            audit.log('tool_approved', 'tool_a', {}, { success: true });
        });
        it('should query by tool name', () => {
            const events = audit.query({ toolNames: ['tool_a'] });
            expect(events.length).toBe(3);
        });
        it('should query by event type', () => {
            const events = audit.query({ types: ['tool_executed'] });
            expect(events.length).toBe(2);
        });
        it('should query by success status', () => {
            const events = audit.query({ success: false });
            expect(events.length).toBe(1);
            expect(events[0].toolName).toBe('tool_b');
        });
        it('should combine multiple filters', () => {
            const events = audit.query({
                toolNames: ['tool_a'],
                types: ['tool_executed']
            });
            expect(events.length).toBe(1);
        });
        it('should query by date range', () => {
            const now = Date.now();
            const events = audit.query({
                startDate: now - 60000,
                endDate: now + 60000
            });
            expect(events.length).toBe(4);
        });
    });
    describe('summary', () => {
        beforeEach(() => {
            audit.log('tool_synthesized', 'tool_a', {}, { success: true });
            audit.log('tool_executed', 'tool_a', {}, { success: true, duration: 100 });
            audit.log('tool_executed', 'tool_b', {}, { success: false, duration: 50 });
            audit.log('tool_approved', 'tool_a', {}, { success: true });
        });
        it('should get summary statistics', () => {
            const summary = audit.getSummary();
            expect(summary.totalEvents).toBe(4);
            expect(summary.eventsByType.tool_synthesized).toBe(1);
            expect(summary.eventsByType.tool_executed).toBe(2);
            expect(summary.eventsByTool.tool_a).toBe(3);
            expect(summary.eventsByTool.tool_b).toBe(1);
        });
        it('should calculate success rate', () => {
            const summary = audit.getSummary();
            expect(summary.successRate).toBe(0.75); // 3/4
        });
        it('should calculate average duration', () => {
            const summary = audit.getSummary();
            expect(summary.averageDuration).toBe(75); // (100+50)/2
        });
    });
    describe('history', () => {
        it('should get tool history', () => {
            audit.log('tool_synthesized', 'tool_x', {}, { success: true });
            audit.log('tool_executed', 'tool_x', {}, { success: true });
            audit.log('tool_executed', 'tool_y', {}, { success: true });
            const history = audit.getToolHistory('tool_x');
            expect(history.length).toBe(2);
        });
        it('should get user history', () => {
            audit.log('tool_synthesized', 'tool_x', {}, { userId: 'user1', success: true });
            audit.log('tool_executed', 'tool_x', {}, { userId: 'user1', success: true });
            audit.log('tool_executed', 'tool_y', {}, { userId: 'user2', success: true });
            const history = audit.getUserHistory('user1');
            expect(history.length).toBe(2);
        });
        it('should get recent events', () => {
            for (let i = 0; i < 15; i++) {
                audit.log('tool_executed', `tool_${i}`, {}, { success: true });
            }
            const recent = audit.getRecent(5);
            expect(recent.length).toBe(5);
        });
    });
    describe('export/import', () => {
        it('should export audit log', () => {
            audit.log('tool_synthesized', 'tool_a', {}, { success: true });
            const exported = audit.export();
            const events = JSON.parse(exported);
            expect(events.length).toBe(1);
            expect(events[0].toolName).toBe('tool_a');
        });
        it('should import audit log', () => {
            audit.log('tool_synthesized', 'tool_a', {}, { success: true });
            const exported = audit.export();
            audit.clear();
            const count = audit.import(exported);
            expect(count).toBe(1);
            expect(audit.getSummary().totalEvents).toBe(1);
        });
    });
    describe('listeners', () => {
        it('should notify listeners of events', () => {
            const listener = jest.fn();
            audit.onEvent(listener);
            audit.log('tool_synthesized', 'test_tool', {}, { success: true });
            expect(listener).toHaveBeenCalledTimes(1);
        });
        it('should allow removing listeners', () => {
            const listener = jest.fn();
            const remove = audit.onEvent(listener);
            audit.log('tool_synthesized', 'test_tool', {}, { success: true });
            remove();
            audit.log('tool_executed', 'test_tool', {}, { success: true });
            expect(listener).toHaveBeenCalledTimes(1);
        });
    });
    describe('configuration', () => {
        it('should respect includeIPAddress config', () => {
            const auditNoIP = new ToolAudit_1.ToolAudit({ includeIPAddress: false });
            const event = auditNoIP.log('tool_executed', 'test', {}, { ipAddress: '192.168.1.1', success: true });
            expect(event.ipAddress).toBeUndefined();
        });
        it('should respect logParameters config', () => {
            const auditNoParams = new ToolAudit_1.ToolAudit({ logParameters: false });
            const event = auditNoParams.log('tool_executed', 'test', { secret: 'password' }, { success: true });
            expect(event.details.secret).toBeUndefined();
        });
    });
    describe('factory functions', () => {
        it('should create audit with default config', () => {
            const audit = (0, ToolAudit_1.createToolAudit)();
            expect(audit).toBeInstanceOf(ToolAudit_1.ToolAudit);
        });
        it('should create compliance audit', () => {
            const audit = (0, ToolAudit_1.createComplianceAudit)();
            const config = audit.getConfig();
            expect(config.retentionDays).toBe(365);
            expect(config.alertOnViolation).toBe(true);
        });
        it('should create dev audit', () => {
            const audit = (0, ToolAudit_1.createDevAudit)();
            const config = audit.getConfig();
            expect(config.retentionDays).toBe(7);
            expect(config.includeIPAddress).toBe(false);
        });
    });
});
