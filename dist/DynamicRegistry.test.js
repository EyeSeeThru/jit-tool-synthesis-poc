"use strict";
/**
 * Unit tests for DynamicRegistry
 */
Object.defineProperty(exports, "__esModule", { value: true });
const DynamicRegistry_1 = require("./DynamicRegistry");
describe('DynamicRegistry', () => {
    let registry;
    beforeEach(() => {
        registry = new DynamicRegistry_1.DynamicRegistry();
    });
    const createMockTool = (name) => ({
        name,
        description: `Test tool ${name}`,
        parameters: {
            type: 'object',
            properties: {
                input: { type: 'string', description: 'Input parameter' },
            },
            required: ['input'],
        },
        ui: { type: 'form', fields: ['input'] },
        createdAt: new Date(),
        handler: async (params) => {
            return { result: `Processed: ${params.input}` };
        },
    });
    describe('register', () => {
        it('should register a new tool', () => {
            const tool = createMockTool('test-tool');
            registry.register(tool);
            expect(registry.has('test-tool')).toBe(true);
            expect(registry.size()).toBe(1);
        });
        it('should update existing tool when re-registering', () => {
            const tool1 = createMockTool('test-tool');
            const tool2 = { ...createMockTool('test-tool'), description: 'Updated description' };
            registry.register(tool1);
            registry.register(tool2);
            expect(registry.size()).toBe(1);
            expect(registry.get('test-tool')?.description).toBe('Updated description');
        });
        it('should track version history when re-registering', () => {
            const tool1 = createMockTool('versioned-tool');
            const tool2 = { ...createMockTool('versioned-tool'), description: 'Version 2' };
            registry.register(tool1);
            registry.register(tool2);
            const history = registry.getVersionHistory('versioned-tool');
            expect(history.length).toBe(2);
            expect(history[0].version).toBe(1);
            expect(history[1].version).toBe(2);
        });
    });
    describe('unregister', () => {
        it('should unregister an existing tool', () => {
            const tool = createMockTool('remove-me');
            registry.register(tool);
            const result = registry.unregister('remove-me');
            expect(result).toBe(true);
            expect(registry.has('remove-me')).toBe(false);
            expect(registry.size()).toBe(0);
        });
        it('should return false for non-existent tool', () => {
            const result = registry.unregister('non-existent');
            expect(result).toBe(false);
        });
    });
    describe('get', () => {
        it('should retrieve registered tool', () => {
            const tool = createMockTool('get-me');
            registry.register(tool);
            const retrieved = registry.get('get-me');
            expect(retrieved?.name).toBe('get-me');
            expect(retrieved?.description).toBe('Test tool get-me');
        });
        it('should return undefined for non-existent tool', () => {
            const result = registry.get('non-existent');
            expect(result).toBeUndefined();
        });
    });
    describe('listTools', () => {
        it('should return all registered tools', () => {
            registry.register(createMockTool('tool-1'));
            registry.register(createMockTool('tool-2'));
            registry.register(createMockTool('tool-3'));
            const tools = registry.listTools();
            expect(tools.length).toBe(3);
            expect(tools.map((t) => t.name)).toContain('tool-1');
            expect(tools.map((t) => t.name)).toContain('tool-2');
            expect(tools.map((t) => t.name)).toContain('tool-3');
        });
        it('should return empty array when no tools registered', () => {
            const tools = registry.listTools();
            expect(tools).toEqual([]);
        });
    });
    describe('execute', () => {
        it('should execute a registered tool with params', async () => {
            const tool = createMockTool('exec-tool');
            registry.register(tool);
            const result = await registry.execute('exec-tool', { input: 'hello' });
            expect(result).toEqual({ result: 'Processed: hello' });
        });
        it('should throw error for non-existent tool', async () => {
            await expect(registry.execute('non-existent', {})).rejects.toThrow('Tool non-existent not found in registry');
        });
    });
    describe('rollback', () => {
        it('should rollback to previous version', () => {
            const tool1 = { ...createMockTool('rollback-tool'), description: 'Version 1' };
            const tool2 = { ...createMockTool('rollback-tool'), description: 'Version 2' };
            registry.register(tool1);
            registry.register(tool2);
            const result = registry.rollback('rollback-tool');
            expect(result).toBe(true);
            expect(registry.get('rollback-tool')?.description).toBe('Version 1');
        });
        it('should fail when not enough versions', () => {
            const tool = createMockTool('single-version');
            registry.register(tool);
            const result = registry.rollback('single-version');
            expect(result).toBe(false);
        });
    });
    describe('export/import', () => {
        it('should export tools as JSON', () => {
            registry.register(createMockTool('export-tool-1'));
            registry.register(createMockTool('export-tool-2'));
            const json = registry.export();
            expect(json).toContain('export-tool-1');
            expect(json).toContain('export-tool-2');
            expect(json).toContain('version');
            expect(json).toContain('exportedAt');
        });
    });
});
