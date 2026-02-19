"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const ToolCache_1 = require("./ToolCache");
const ToolValidation_1 = require("./ToolValidation");
describe('ToolCache', () => {
    let cache;
    beforeEach(() => {
        cache = new ToolCache_1.ToolCache({ maxSize: 3, defaultTTL: 1000 });
    });
    describe('basic operations', () => {
        it('should store and retrieve values', () => {
            const key = 'test-key';
            const value = { success: true, result: { data: 42 } };
            cache.set(key, value);
            expect(cache.get(key)).toEqual(value);
        });
        it('should return null for missing keys', () => {
            expect(cache.get('nonexistent')).toBeNull();
        });
        it('should check key existence with has()', () => {
            cache.set('key1', { success: true, result: {} });
            expect(cache.has('key1')).toBe(true);
            expect(cache.has('key2')).toBe(false);
        });
        it('should invalidate specific keys', () => {
            cache.set('key1', { success: true, result: {} });
            expect(cache.invalidate('key1')).toBe(true);
            expect(cache.get('key1')).toBeNull();
        });
        it('should clear all entries', () => {
            cache.set('key1', { success: true, result: {} });
            cache.set('key2', { success: true, result: {} });
            cache.clear();
            expect(cache.keys().length).toBe(0);
        });
    });
    describe('LRU eviction', () => {
        it('should evict oldest entry when cache is full', () => {
            cache.set('key1', { success: true, result: { v: 1 } });
            cache.set('key2', { success: true, result: { v: 2 } });
            cache.set('key3', { success: true, result: { v: 3 } });
            cache.set('key4', { success: true, result: { v: 4 } }); // Should evict key1
            expect(cache.get('key1')).toBeNull();
            expect(cache.get('key2')).not.toBeNull();
            expect(cache.get('key3')).not.toBeNull();
            expect(cache.get('key4')).not.toBeNull();
        });
        it('should update LRU on access', () => {
            cache.set('key1', { success: true, result: { v: 1 } });
            cache.set('key2', { success: true, result: { v: 2 } });
            cache.get('key1'); // Access key1 to make it most recent
            cache.set('key3', { success: true, result: { v: 3 } });
            cache.set('key4', { success: true, result: { v: 4 } }); // Now at capacity, should evict key2 (oldest)
            // key2 should be evicted (oldest after key1 was accessed)
            expect(cache.get('key2')).toBeNull();
            expect(cache.get('key1')).not.toBeNull();
            expect(cache.get('key3')).not.toBeNull();
            expect(cache.get('key4')).not.toBeNull();
        });
    });
    describe('TTL expiration', () => {
        it('should expire entries after TTL', async () => {
            const shortCache = new ToolCache_1.ToolCache({ maxSize: 10, defaultTTL: 50 });
            shortCache.set('key1', { success: true, result: {} });
            expect(shortCache.get('key1')).not.toBeNull();
            await new Promise(r => setTimeout(r, 60));
            expect(shortCache.get('key1')).toBeNull();
        });
        it('should support custom TTL per entry', () => {
            cache.set('key1', { success: true, result: {} }, 10000); // 10 seconds
            expect(cache.get('key1')).not.toBeNull();
        });
    });
    describe('statistics', () => {
        it('should track hits and misses', () => {
            cache.set('key1', { success: true, result: {} });
            cache.get('key1'); // Hit
            cache.get('key2'); // Miss
            const stats = cache.getStats();
            expect(stats.hits).toBe(1);
            expect(stats.misses).toBe(1);
            expect(stats.hitRate).toBe(0.5);
        });
        it('should track evictions', () => {
            cache.set('k1', { success: true, result: { v: 1 } });
            cache.set('k2', { success: true, result: { v: 2 } });
            cache.set('k3', { success: true, result: { v: 3 } });
            cache.set('k4', { success: true, result: { v: 4 } });
            const stats = cache.getStats();
            expect(stats.evictions).toBe(1);
        });
    });
    describe('pattern invalidation', () => {
        it('should invalidate matching patterns', () => {
            cache.set('synthesized_foo', { success: true, result: {} });
            cache.set('synthesized_bar', { success: true, result: {} });
            cache.set('static_tool', { success: true, result: {} });
            const count = cache.invalidatePattern('synthesized_');
            expect(count).toBe(2);
            expect(cache.get('static_tool')).not.toBeNull();
        });
    });
    describe('persistence', () => {
        it('should export and import cache state', () => {
            cache.set('key1', { success: true, result: { data: 42 } });
            cache.set('key2', { success: true, result: { data: 99 } });
            const exported = cache.export();
            const newCache = new ToolCache_1.ToolCache();
            newCache.import(exported);
            expect(newCache.get('key1')).toEqual({ success: true, result: { data: 42 } });
            expect(newCache.get('key2')).toEqual({ success: true, result: { data: 99 } });
        });
    });
    describe('key generation', () => {
        it('should generate consistent keys', () => {
            const tool = { name: 'test-tool' };
            const params1 = { amount: 100, rate: 5 };
            const params2 = { rate: 5, amount: 100 }; // Different order
            const key1 = ToolCache_1.ToolCache.generateKey(tool, params1);
            const key2 = ToolCache_1.ToolCache.generateKey(tool, params2);
            expect(key1).toBe(key2);
        });
    });
    describe('factory functions', () => {
        it('should create caches with preset configs', () => {
            const small = (0, ToolCache_1.createToolCache)('small');
            const large = (0, ToolCache_1.createToolCache)('large');
            expect(small.getStats().size).toBe(0);
            expect(large.getStats().size).toBe(0);
        });
    });
});
describe('ToolValidator', () => {
    describe('parameter validation', () => {
        it('should validate required parameters', () => {
            const schema = {
                required: ['amount', 'rate'],
                properties: {
                    amount: { type: 'number' },
                    rate: { type: 'number' }
                }
            };
            const result1 = (0, ToolValidation_1.sanitizeParams)({}, schema);
            expect(result1.amount).toBeUndefined();
            const validator = new ToolValidation_1.ToolValidator();
            const result2 = validator.validateParams({}, schema);
            expect(result2.valid).toBe(false);
            expect(result2.errors.length).toBe(2);
        });
        it('should validate parameter types', () => {
            const schema = {
                properties: {
                    amount: { type: 'number' },
                    name: { type: 'string' }
                }
            };
            const validator = new ToolValidation_1.ToolValidator();
            const result = validator.validateParams({ amount: 'not a number', name: 'test' }, schema);
            expect(result.errors.some((e) => e.field === 'amount')).toBe(true);
        });
        it('should validate number ranges', () => {
            const schema = {
                properties: {
                    rate: { type: 'number', min: 0, max: 100 }
                }
            };
            const validator = new ToolValidation_1.ToolValidator();
            const result1 = validator.validateParams({ rate: 50 }, schema);
            expect(result1.valid).toBe(true);
            const result2 = validator.validateParams({ rate: 150 }, schema);
            expect(result2.valid).toBe(false);
        });
        it('should validate string patterns', () => {
            const schema = {
                properties: {
                    email: { type: 'string', pattern: '^[^@]+@[^@]+$' }
                }
            };
            const validator = new ToolValidation_1.ToolValidator();
            const result1 = validator.validateParams({ email: 'test@example.com' }, schema);
            expect(result1.valid).toBe(true);
            const result2 = validator.validateParams({ email: 'invalid' }, schema);
            expect(result2.valid).toBe(false);
        });
        it('should validate enums', () => {
            const schema = {
                properties: {
                    type: { type: 'string', enum: ['fast', 'slow', 'medium'] }
                }
            };
            const validator = new ToolValidation_1.ToolValidator();
            const result1 = validator.validateParams({ type: 'fast' }, schema);
            expect(result1.valid).toBe(true);
            const result2 = validator.validateParams({ type: 'invalid' }, schema);
            expect(result2.valid).toBe(false);
        });
    });
    describe('tool definition validation', () => {
        it('should validate complete tool definition', () => {
            const tool = {
                name: 'valid-tool',
                description: 'A test tool',
                parameters: {},
                handler: async () => ({ success: true, result: {} }),
                ui: { type: 'form', fields: [] },
                createdAt: new Date()
            };
            const validator = new ToolValidation_1.ToolValidator();
            const result = validator.validateDefinition(tool);
            expect(result.valid).toBe(true);
        });
        it('should reject tool without name', () => {
            const tool = {
                handler: async () => ({ success: true, result: {} })
            };
            const validator = new ToolValidation_1.ToolValidator();
            const result = validator.validateDefinition(tool);
            expect(result.valid).toBe(false);
            expect(result.errors.some((e) => e.field === 'name')).toBe(true);
        });
        it('should reject tool without handler', () => {
            const tool = { name: 'no-handler' };
            const validator = new ToolValidation_1.ToolValidator();
            const result = validator.validateDefinition(tool);
            expect(result.valid).toBe(false);
            expect(result.errors.some((e) => e.field === 'handler')).toBe(true);
        });
    });
    describe('output validation', () => {
        it('should validate successful output', () => {
            const validator = new ToolValidation_1.ToolValidator();
            const result = validator.validateOutput({ success: true, result: { data: 42 } });
            expect(result.valid).toBe(true);
        });
        it('should require error message for failed output', () => {
            const validator = new ToolValidation_1.ToolValidator();
            const result = validator.validateOutput({ success: false, result: null });
            expect(result.valid).toBe(false);
        });
    });
    describe('custom rules', () => {
        it('should support custom validation rules', () => {
            const validator = new ToolValidation_1.ToolValidator()
                .addRule({
                type: 'custom',
                field: 'amount',
                validator: (v) => typeof v === 'number' && v > 0,
                message: 'Amount must be positive'
            });
            const result1 = validator.validateCustom({ amount: 100 });
            expect(result1.valid).toBe(true);
            const result2 = validator.validateCustom({ amount: -50 });
            expect(result2.valid).toBe(false);
        });
    });
    describe('factories', () => {
        it('should create validators from tool definition', () => {
            const tool = {
                name: 'test',
                description: 'test tool',
                parameters: {
                    required: ['amount'],
                    properties: { amount: { type: 'number' } }
                },
                handler: async () => ({ success: true, result: {} }),
                ui: { type: 'form', fields: [] },
                createdAt: new Date()
            };
            const validator = ToolValidation_1.ToolValidator.fromToolDefinition(tool);
            const result = validator.validateParams({}, tool.parameters);
            expect(result.valid).toBe(false);
        });
        it('should create financial validator with range rules', () => {
            const validator = (0, ToolValidation_1.createFinancialValidator)();
            const result = validator.validateCustom({ principal: 1000, rate: 5, years: 10 });
            expect(result.valid).toBe(true);
        });
    });
});
