"use strict";
/**
 * Unit tests for HumanApprovalQueue
 */
Object.defineProperty(exports, "__esModule", { value: true });
const HumanApprovalQueue_1 = require("./HumanApprovalQueue");
describe('HumanApprovalQueue', () => {
    let queue;
    beforeEach(() => {
        queue = new HumanApprovalQueue_1.HumanApprovalQueue();
    });
    const createMockTool = (name) => ({
        name,
        description: `Test tool ${name}`,
        parameters: {
            type: 'object',
            properties: {
                input: { type: 'string' },
            },
            required: ['input'],
        },
        ui: { type: 'form', fields: ['input'] },
        createdAt: new Date(),
        handler: async () => ({ result: 'ok' }),
    });
    describe('requestApproval', () => {
        it('should approve tool by default', async () => {
            const tool = createMockTool('test-tool');
            const approval = await queue.requestApproval(tool);
            expect(approval.status).toBe('approved');
            expect(approval.approver).toBe('system'); // Auto-approved in POC
        });
        it('should track pending approvals', async () => {
            const tool = createMockTool('pending-tool');
            await queue.requestApproval(tool);
            const pending = queue.getPending();
            expect(pending.length).toBe(0); // Auto-approved
        });
        it('should add approval to history', async () => {
            const tool = createMockTool('history-tool');
            await queue.requestApproval(tool);
            const history = queue.getHistory();
            expect(history.length).toBe(1);
            expect(history[0].tool.name).toBe('history-tool');
        });
    });
    describe('getPending', () => {
        it('should return empty array initially', () => {
            const pending = queue.getPending();
            expect(pending).toEqual([]);
        });
    });
    describe('getHistory', () => {
        it('should return empty array initially', () => {
            const history = queue.getHistory();
            expect(history).toEqual([]);
        });
        it('should track multiple approvals', async () => {
            const tool1 = createMockTool('multi-tool-1');
            const tool2 = createMockTool('multi-tool-2');
            await queue.requestApproval(tool1);
            await queue.requestApproval(tool2);
            const history = queue.getHistory();
            expect(history.length).toBe(2);
        });
    });
});
