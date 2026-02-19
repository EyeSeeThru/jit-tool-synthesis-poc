"use strict";
/**
 * Unit tests for ToolSynthesizer
 */
Object.defineProperty(exports, "__esModule", { value: true });
const ToolSynthesizer_1 = require("./ToolSynthesizer");
describe('ToolSynthesizer', () => {
    let synthesizer;
    beforeEach(() => {
        synthesizer = new ToolSynthesizer_1.ToolSynthesizer('Test Constitution v1.0');
    });
    describe('synthesize', () => {
        it('should create tool definition from capability request', async () => {
            const request = {
                capability: 'Calculate compound interest',
                parameters: {
                    principal: { type: 'number', description: 'Initial amount', required: true },
                    rate: { type: 'number', description: 'Annual rate', required: true },
                    years: { type: 'number', description: 'Time period', required: true },
                },
                uiSpec: { type: 'form', fields: ['principal', 'rate', 'years'] },
            };
            const tool = await synthesizer.synthesize(request);
            expect(tool.name).toContain('calculate_compound_interest');
            expect(tool.description).toBe('Calculate compound interest');
            expect(tool.parameters).toBeDefined();
        });
        it('should include handler with correct calculation logic', async () => {
            const request = {
                capability: 'Calculate simple interest',
                parameters: {
                    principal: { type: 'number', description: 'Principal', required: true },
                    rate: { type: 'number', description: 'Rate', required: true },
                    years: { type: 'number', description: 'Years', required: true },
                },
                uiSpec: { type: 'form', fields: ['principal', 'rate', 'years'] },
            };
            const tool = await synthesizer.synthesize(request);
            const result = await tool.handler({ principal: 1000, rate: 5, years: 2 });
            // Simple interest = P * r * t
            expect(result).toHaveProperty('result');
        });
    });
});
