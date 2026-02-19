"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const ToolSandbox_1 = require("./ToolSandbox");
describe('ToolSandbox', () => {
    describe('execute', () => {
        it('should execute a simple handler successfully', async () => {
            const sandbox = new ToolSandbox_1.ToolSandbox();
            const handler = (params) => {
                return params.a + params.b;
            };
            const result = await sandbox.execute(handler, { a: 2, b: 3 });
            expect(result.success).toBe(true);
            expect(result.result).toBe(5);
            expect(result.executionTimeMs).toBeLessThan(1000);
        });
        it('should handle handler errors gracefully', async () => {
            const sandbox = new ToolSandbox_1.ToolSandbox();
            const handler = () => {
                throw new Error('Intentional error');
            };
            const result = await sandbox.execute(handler, {});
            expect(result.success).toBe(false);
            expect(result.error).toBe('Intentional error');
        });
        it('should enforce timeout', async () => {
            const sandbox = new ToolSandbox_1.ToolSandbox({ timeoutMs: 50 });
            const handler = async () => {
                await new Promise(r => setTimeout(r, 200));
                return 'done';
            };
            const result = await sandbox.execute(handler, {});
            expect(result.success).toBe(false);
            expect(result.error).toContain('timeout');
        });
        it('should capture console output when enabled', async () => {
            const sandbox = new ToolSandbox_1.ToolSandbox({ captureConsole: true });
            const handler = () => {
                return 'result';
            };
            const result = await sandbox.execute(handler, {});
            expect(result.success).toBe(true);
        });
        it('should pass execution context to handler', async () => {
            const sandbox = new ToolSandbox_1.ToolSandbox();
            const handler = (_params, context) => {
                return context.userId;
            };
            const result = await sandbox.execute(handler, {}, { params: {}, userId: 'user123' });
            expect(result.success).toBe(true);
            expect(result.result).toBe('user123');
        });
    });
    describe('getHistory', () => {
        it('should track execution history', async () => {
            const sandbox = new ToolSandbox_1.ToolSandbox();
            await sandbox.execute(() => 'result1', {});
            await sandbox.execute(() => 'result2', {});
            const history = sandbox.getHistory();
            expect(history).toHaveLength(2);
            expect(history[0].result).toBe('result1');
            expect(history[1].result).toBe('result2');
        });
        it('should return copy of history', async () => {
            const sandbox = new ToolSandbox_1.ToolSandbox();
            await sandbox.execute(() => 'result', {});
            const history1 = sandbox.getHistory();
            const history2 = sandbox.getHistory();
            expect(history1).not.toBe(history2);
            expect(history1).toEqual(history2);
        });
        it('should clear history', async () => {
            const sandbox = new ToolSandbox_1.ToolSandbox();
            await sandbox.execute(() => 'result', {});
            sandbox.clearHistory();
            expect(sandbox.getHistory()).toHaveLength(0);
        });
    });
    describe('factory methods', () => {
        it('should create default sandbox', () => {
            const sandbox = ToolSandbox_1.ToolSandbox.createDefault();
            expect(sandbox).toBeInstanceOf(ToolSandbox_1.ToolSandbox);
        });
        it('should create strict sandbox with tight limits', () => {
            const sandbox = ToolSandbox_1.ToolSandbox.createStrict();
            expect(sandbox).toBeInstanceOf(ToolSandbox_1.ToolSandbox);
        });
        it('should create permissive sandbox', () => {
            const sandbox = ToolSandbox_1.ToolSandbox.createPermissive();
            expect(sandbox).toBeInstanceOf(ToolSandbox_1.ToolSandbox);
        });
    });
    describe('configure', () => {
        it('should update configuration', async () => {
            const sandbox = new ToolSandbox_1.ToolSandbox({ timeoutMs: 5000 });
            sandbox.configure({ timeoutMs: 50 });
            const handler = async () => {
                await new Promise(r => setTimeout(r, 200));
                return 'done';
            };
            const result = await sandbox.execute(handler, {});
            expect(result.success).toBe(false);
        });
    });
});
describe('validateParams', () => {
    it('should pass valid params', () => {
        const schema = {
            name: { type: 'string', required: true },
            age: { type: 'number', required: true, min: 0, max: 150 },
        };
        const errors = (0, ToolSandbox_1.validateParams)({ name: 'John', age: 30 }, schema);
        expect(errors).toHaveLength(0);
    });
    it('should catch missing required params', () => {
        const schema = {
            name: { type: 'string', required: true },
        };
        const errors = (0, ToolSandbox_1.validateParams)({}, schema);
        expect(errors).toContain('Missing required parameter: name');
    });
    it('should catch type mismatches', () => {
        const schema = {
            count: { type: 'number', required: true },
        };
        const errors = (0, ToolSandbox_1.validateParams)({ count: 'not a number' }, schema);
        expect(errors).toContain('Parameter "count" expected number, got string');
    });
    it('should catch out-of-bounds values', () => {
        const schema = {
            age: { type: 'number', min: 0, max: 150 },
        };
        const errors = (0, ToolSandbox_1.validateParams)({ age: -5 }, schema);
        expect(errors).toContain('Parameter "age" must be >= 0');
        const errors2 = (0, ToolSandbox_1.validateParams)({ age: 200 }, schema);
        expect(errors2).toContain('Parameter "age" must be <= 150');
    });
    it('should validate string patterns', () => {
        const schema = {
            email: { type: 'string', pattern: '^[^@]+@[^@]+$' },
        };
        const errors = (0, ToolSandbox_1.validateParams)({ email: 'invalid' }, schema);
        expect(errors).toContain('Parameter "email" does not match pattern ^[^@]+@[^@]+$');
        const noErrors = (0, ToolSandbox_1.validateParams)({ email: 'test@example.com' }, schema);
        expect(noErrors).toHaveLength(0);
    });
    it('should handle optional params', () => {
        const schema = {
            name: { type: 'string', required: false },
        };
        const errors = (0, ToolSandbox_1.validateParams)({}, schema);
        expect(errors).toHaveLength(0);
    });
});
