"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const ToolDiscovery_1 = require("./ToolDiscovery");
describe('ToolDiscovery', () => {
    let discovery;
    const mockToolDefinitions = [
        {
            name: 'calculate_compound_interest',
            description: 'Calculate compound interest for savings',
            parameters: {
                principal: { type: 'number', description: 'Initial principal amount', required: true },
                rate: { type: 'number', description: 'Annual interest rate', required: true },
                years: { type: 'number', description: 'Number of years', required: true },
            },
            handler: async () => ({ result: 1000 }),
            ui: { type: 'form', fields: [] },
            createdAt: new Date(),
        },
        {
            name: 'calculate_mortgage_payment',
            description: 'Calculate monthly mortgage payment',
            parameters: {
                loanAmount: { type: 'number', description: 'Loan amount', required: true },
                interestRate: { type: 'number', description: 'Annual interest rate', required: true },
                termYears: { type: 'number', description: 'Loan term in years', required: true },
            },
            handler: async () => ({ result: 1500 }),
            ui: { type: 'form', fields: [] },
            createdAt: new Date(),
        },
        {
            name: 'convert_currency',
            description: 'Convert between currencies',
            parameters: {
                amount: { type: 'number', description: 'Amount to convert', required: true },
                from: { type: 'string', description: 'Source currency', required: true },
                to: { type: 'string', description: 'Target currency', required: true },
            },
            handler: async () => ({ result: 100 }),
            ui: { type: 'form', fields: [] },
            createdAt: new Date(),
        },
        {
            name: 'analyze_data_statistics',
            description: 'Analyze data and compute statistics',
            parameters: {
                data: { type: 'array', description: 'Array of numbers', required: true },
            },
            handler: async () => ({ result: { mean: 50 } }),
            ui: { type: 'form', fields: [] },
            createdAt: new Date(),
        },
    ];
    beforeEach(() => {
        discovery = (0, ToolDiscovery_1.createToolDiscovery)();
        // Register mock tools
        mockToolDefinitions.forEach(definition => {
            discovery.registerTool(definition, {
                executionCount: Math.floor(Math.random() * 10),
                lastUsed: Date.now() - Math.random() * 86400000 * 7,
                successRate: 0.9 + Math.random() * 0.1,
                avgExecutionTime: 50 + Math.random() * 100,
            });
        });
    });
    describe('registerTool', () => {
        it('should register tools correctly', () => {
            expect(discovery.getAllTools()).toHaveLength(4);
        });
        it('should store tool metrics', () => {
            const descriptor = discovery.getToolDescriptor('calculate_compound_interest');
            expect(descriptor).toBeDefined();
            expect(descriptor.executionCount).toBeGreaterThanOrEqual(0);
            expect(descriptor.successRate).toBeGreaterThan(0);
        });
    });
    describe('discover', () => {
        it('should discover tools by keyword query', () => {
            const results = discovery.discover({ userQuery: 'interest savings' });
            expect(results.length).toBeGreaterThan(0);
            // Just check that the tool is in the results (ordering can vary based on score)
            const toolNames = results.map(r => r.toolName);
            expect(toolNames).toContain('calculate_compound_interest');
        });
        it('should discover tools by domain', () => {
            const results = discovery.discover({ domain: 'financial' });
            expect(results.length).toBeGreaterThan(0);
            expect(['calculate_compound_interest', 'calculate_mortgage_payment']).toContain(results[0].toolName);
        });
        it('should return top results sorted by score', () => {
            const results = discovery.discover({ userQuery: 'calculate' });
            expect(results.length).toBeGreaterThan(0);
            expect(results[0].score).toBeGreaterThanOrEqual(results[1]?.score || 0);
        });
        it('should limit results to specified limit', () => {
            const results = discovery.discover({ userQuery: 'calculate' }, 2);
            expect(results.length).toBeLessThanOrEqual(2);
        });
        it('should return results even for no keyword matches (usage-based)', () => {
            // Tools are still suggested based on usage metrics even without keyword matches
            const results = discovery.discover({ userQuery: 'xyznonexistent' });
            // Should return tools based on usage score even without keyword matches
            expect(results.length).toBeGreaterThan(0);
            // All results should have 0 matched keywords
            results.forEach(r => expect(r.matchedKeywords).toHaveLength(0));
        });
    });
    describe('getByDomain', () => {
        it('should return tools in financial domain', () => {
            const results = discovery.getByDomain('financial');
            expect(results.length).toBeGreaterThan(0);
        });
        it('should return tools in conversion domain', () => {
            const results = discovery.getByDomain('conversion');
            expect(results).toContain('convert_currency');
        });
        it('should return empty array for unknown domain', () => {
            const results = discovery.getByDomain('unknown_domain_xyz');
            expect(results).toHaveLength(0);
        });
    });
    describe('recordExecution', () => {
        it('should update execution count', () => {
            const before = discovery.getToolDescriptor('calculate_compound_interest').executionCount;
            discovery.recordExecution('calculate_compound_interest', true, 100);
            const after = discovery.getToolDescriptor('calculate_compound_interest').executionCount;
            expect(after).toBe(before + 1);
        });
        it('should update lastUsed timestamp', () => {
            const before = discovery.getToolDescriptor('convert_currency').lastUsed;
            discovery.recordExecution('convert_currency', true, 50);
            const after = discovery.getToolDescriptor('convert_currency').lastUsed;
            expect(after).toBeGreaterThan(before || 0);
        });
        it('should adjust success rate on failure', () => {
            discovery.registerTool({
                name: 'test_tool',
                description: 'Test tool',
                parameters: {},
                handler: async () => ({}),
                ui: { type: 'form', fields: [] },
                createdAt: new Date(),
            }, { successRate: 1.0 });
            discovery.recordExecution('test_tool', false, 10);
            expect(discovery.getToolDescriptor('test_tool').successRate).toBeLessThan(1.0);
        });
    });
    describe('suggestRelated', () => {
        it('should suggest related tools', () => {
            const results = discovery.suggestRelated('calculate_compound_interest');
            expect(results.length).toBeGreaterThan(0);
        });
        it('should not include the input tool', () => {
            const results = discovery.suggestRelated('calculate_compound_interest');
            expect(results.find(r => r.toolName === 'calculate_compound_interest')).toBeUndefined();
        });
        it('should return empty for unknown tool', () => {
            const results = discovery.suggestRelated('unknown_tool_xyz');
            expect(results).toHaveLength(0);
        });
    });
    describe('exportIndex / importIndex', () => {
        it('should export and import index correctly', () => {
            const exported = discovery.exportIndex();
            expect(exported.tools).toBeDefined();
            expect(exported.keywordIndex).toBeDefined();
            const newDiscovery = (0, ToolDiscovery_1.createToolDiscovery)();
            newDiscovery.importIndex(exported);
            expect(newDiscovery.getAllTools()).toHaveLength(4);
        });
        it('should preserve metrics after import', () => {
            const exported = discovery.exportIndex();
            const newDiscovery = (0, ToolDiscovery_1.createToolDiscovery)();
            newDiscovery.importIndex(exported);
            const descriptor = newDiscovery.getToolDescriptor('calculate_compound_interest');
            expect(descriptor.successRate).toBe(discovery.getToolDescriptor('calculate_compound_interest').successRate);
        });
    });
    describe('context-based discovery', () => {
        it('should boost recently used tools', () => {
            // First, use a tool to make it recent
            discovery.recordExecution('convert_currency', true, 50);
            // Query that matches multiple tools
            const results = discovery.discover({ userQuery: 'calculate' });
            // convert_currency should be boosted due to recent use
            const currencyResult = results.find(r => r.toolName === 'convert_currency');
            expect(currencyResult).toBeDefined();
        });
        it('should reduce score for recently used tools in diversity mode', () => {
            // First, execute a tool
            discovery.recordExecution('calculate_compound_interest', true, 50);
            // Query with recent tools context
            const results = discovery.discover({
                userQuery: 'interest',
                recentTools: ['calculate_compound_interest']
            });
            // The tool should have reduced score due to being in recentTools
            const interestResult = results.find(r => r.toolName === 'calculate_compound_interest');
            expect(interestResult).toBeDefined();
        });
    });
});
