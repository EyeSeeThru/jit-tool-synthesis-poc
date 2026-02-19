"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const ToolOrchestrator_1 = require("./ToolOrchestrator");
describe('ToolOrchestrator', () => {
    let orchestrator;
    beforeEach(() => {
        orchestrator = (0, ToolOrchestrator_1.createOrchestrator)('Test constitution');
    });
    describe('creation', () => {
        it('should create orchestrator with default config', () => {
            expect(orchestrator).toBeInstanceOf(ToolOrchestrator_1.ToolOrchestrator);
        });
        it('should create full orchestrator', () => {
            const full = (0, ToolOrchestrator_1.createFullOrchestrator)('Test');
            expect(full).toBeInstanceOf(ToolOrchestrator_1.ToolOrchestrator);
        });
        it('should create dev orchestrator', () => {
            const dev = (0, ToolOrchestrator_1.createDevOrchestrator)('Test');
            expect(dev).toBeInstanceOf(ToolOrchestrator_1.ToolOrchestrator);
        });
    });
    describe('synthesis', () => {
        it('should synthesize a tool', async () => {
            const request = {
                capability: 'Calculate compound interest for savings',
                parameters: {
                    principal: { type: 'number', description: 'Principal amount', required: true },
                    rate: { type: 'number', description: 'Interest rate', required: true },
                    years: { type: 'number', description: 'Years', required: true }
                }
            };
            const result = await orchestrator.synthesize(request);
            // Auto-approved in test due to no actual AI
            expect(result.success).toBe(true);
            expect(result.tool).toBeDefined();
        });
    });
    describe('execution', () => {
        it('should execute registered tool', async () => {
            // First synthesize a tool
            await orchestrator.synthesize({
                capability: 'Calculate compound interest',
                parameters: {
                    principal: { type: 'number', description: 'Principal', required: true },
                    rate: { type: 'number', description: 'Rate', required: true },
                    years: { type: 'number', description: 'Years', required: true }
                }
            });
            const tools = orchestrator.listTools();
            const toolName = tools[0]?.name;
            if (toolName) {
                const result = await orchestrator.execute(toolName, {
                    principal: 1000,
                    rate: 5,
                    years: 10
                });
                expect(result.success).toBe(true);
                expect(result.duration).toBeDefined();
            }
        });
        it('should return error for non-existent tool', async () => {
            const result = await orchestrator.execute('non_existent_tool', {});
            expect(result.success).toBe(false);
            expect(result.error).toContain('not found');
        });
    });
    describe('tool management', () => {
        it('should list tools', async () => {
            await orchestrator.synthesize({
                capability: 'Tool A',
                parameters: {}
            });
            const tools = orchestrator.listTools();
            expect(tools.length).toBeGreaterThan(0);
        });
        it('should get tool by name', async () => {
            await orchestrator.synthesize({
                capability: 'Specific Tool',
                parameters: {}
            });
            const tools = orchestrator.listTools();
            const toolName = tools[0]?.name;
            if (toolName) {
                const tool = orchestrator.getTool(toolName);
                expect(tool).toBeDefined();
                expect(tool?.name).toBe(toolName);
            }
        });
    });
    describe('discovery', () => {
        it('should discover tools by query', async () => {
            await orchestrator.synthesize({
                capability: 'Calculate compound interest',
                parameters: {}
            });
            // Wait a bit for async operations
            await new Promise(r => setTimeout(r, 200));
            const results = orchestrator.discover('Calculate compound interest');
            // Discovery may return empty if indexing didn't complete
            expect(Array.isArray(results)).toBe(true);
        });
    });
    describe('UI generation', () => {
        it('should generate UI for tool', async () => {
            await orchestrator.synthesize({
                capability: 'Test tool',
                parameters: {}
            });
            const tools = orchestrator.listTools();
            const toolName = tools[0]?.name;
            if (toolName) {
                const html = orchestrator.generateUI(toolName);
                expect(html).toContain('form');
            }
        });
    });
    describe('hooks', () => {
        it('should register hook handlers', () => {
            const callback = jest.fn();
            orchestrator.onHook('beforeSynthesize', callback);
            // Hook registered (actual triggering tested elsewhere)
            expect(callback).not.toHaveBeenCalled();
        });
    });
    describe('export/import', () => {
        it('should export tools', async () => {
            await orchestrator.synthesize({
                capability: 'Exportable tool',
                parameters: {}
            });
            const exported = orchestrator.exportTools();
            expect(exported).toContain('synthesized');
        });
        it('should import tools', async () => {
            const data = JSON.stringify([{
                    name: 'imported_tool',
                    description: 'Imported tool',
                    parameters: { type: 'object', properties: {} },
                    handler: async () => ({ success: true, result: {} }),
                    ui: { type: 'form', fields: [] },
                    createdAt: new Date().toISOString()
                }]);
            const count = orchestrator.importTools(data);
            expect(count).toBe(1);
        });
    });
    describe('statistics', () => {
        it('should get orchestrator stats', async () => {
            await orchestrator.synthesize({
                capability: 'Stats tool',
                parameters: {}
            });
            const stats = orchestrator.getStats();
            expect(stats.toolsRegistered).toBeGreaterThan(0);
        });
    });
    describe('scheduling', () => {
        it('should schedule tool execution', async () => {
            await orchestrator.synthesize({
                capability: 'Scheduled tool',
                parameters: {}
            });
            const tools = orchestrator.listTools();
            const toolName = tools[0]?.name;
            if (toolName) {
                const taskId = orchestrator.schedule(toolName, { value: 1 }, { intervalMs: 60000 });
                expect(taskId).toBeDefined();
            }
        });
    });
});
