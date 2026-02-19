"use strict";
/**
 * ToolTemplates Unit Tests
 */
Object.defineProperty(exports, "__esModule", { value: true });
const ToolTemplates_1 = require("./ToolTemplates");
describe('ToolTemplates', () => {
    describe('compoundInterest', () => {
        it('should create compound interest calculator tool', () => {
            const tool = ToolTemplates_1.ToolTemplates.compoundInterest({
                name: 'test-compound',
                description: 'Test compound interest'
            });
            expect(tool.name).toBe('test-compound');
            expect(tool.description).toBe('Test compound interest');
            expect(tool.parameters.required).toContain('principal');
            expect(tool.parameters.required).toContain('rate');
            expect(tool.parameters.required).toContain('years');
        });
        it('should calculate compound interest correctly', async () => {
            const tool = ToolTemplates_1.ToolTemplates.compoundInterest({ name: 'calc' });
            const result = await tool.handler({ principal: 1000, rate: 10, years: 2, compoundsPerYear: 1 });
            expect(result.success).toBe(true);
            expect(result.result.finalAmount).toBeCloseTo(1210, 0);
        });
    });
    describe('simpleInterest', () => {
        it('should create simple interest calculator tool', () => {
            const tool = ToolTemplates_1.ToolTemplates.simpleInterest({
                name: 'test-simple',
                category: 'financial'
            });
            expect(tool.name).toBe('test-simple');
            expect(tool.parameters.required).toEqual(['principal', 'rate', 'years']);
        });
        it('should calculate simple interest correctly', async () => {
            const tool = ToolTemplates_1.ToolTemplates.simpleInterest({ name: 'calc' });
            const result = await tool.handler({ principal: 1000, rate: 10, years: 2 });
            expect(result.success).toBe(true);
            expect(result.result.finalAmount).toBe(1200);
            expect(result.result.totalInterest).toBe(200);
        });
    });
    describe('mortgageCalculator', () => {
        it('should create mortgage calculator tool', () => {
            const tool = ToolTemplates_1.ToolTemplates.mortgageCalculator({ name: 'mortgage' });
            expect(tool.name).toBe('mortgage');
            expect(tool.parameters.required).toContain('principal');
            expect(tool.parameters.required).toContain('annualRate');
            expect(tool.parameters.required).toContain('years');
        });
        it('should calculate mortgage correctly', async () => {
            const tool = ToolTemplates_1.ToolTemplates.mortgageCalculator({ name: 'mortgage' });
            // $200,000 at 6% for 30 years
            const result = await tool.handler({ principal: 200000, annualRate: 6, years: 30 });
            expect(result.success).toBe(true);
            expect(result.result.monthlyPayment).toBeCloseTo(1199.10, 0);
            expect(result.result.numPayments).toBe(360);
        });
    });
    describe('unitConverter', () => {
        it('should create unit converter tool', () => {
            const tool = ToolTemplates_1.ToolTemplates.unitConverter({ name: 'converter', conversions: { 'km to miles': '1.60934' } });
            const params = tool.parameters.properties;
            expect(tool.name).toBe('converter');
            expect(params.conversion.enum).toContain('km to miles');
        });
        it('should convert units correctly', async () => {
            const tool = ToolTemplates_1.ToolTemplates.unitConverter({ name: 'converter', conversions: { 'km to miles': '1.60934' } });
            const result = await tool.handler({ value: 10, conversion: 'km to miles' });
            expect(result.success).toBe(true);
            expect(result.result.output).toBeCloseTo(1.60934, 3);
        });
    });
    describe('dataAnalyzer', () => {
        it('should create data analyzer tool', () => {
            const tool = ToolTemplates_1.ToolTemplates.dataAnalyzer({ name: 'analyzer' });
            expect(tool.name).toBe('analyzer');
            expect(tool.parameters.required).toContain('data');
        });
        it('should calculate statistics correctly', async () => {
            const tool = ToolTemplates_1.ToolTemplates.dataAnalyzer({ name: 'analyzer' });
            const result = await tool.handler({ data: [1, 2, 3, 4, 5] });
            expect(result.success).toBe(true);
            expect(result.result.count).toBe(5);
            expect(result.result.sum).toBe(15);
            expect(result.result.mean).toBe(3);
            expect(result.result.median).toBe(3);
            expect(result.result.min).toBe(1);
            expect(result.result.max).toBe(5);
        });
        it('should handle empty data', async () => {
            const tool = ToolTemplates_1.ToolTemplates.dataAnalyzer({ name: 'analyzer' });
            const result = await tool.handler({ data: [] });
            expect(result.success).toBe(false);
        });
    });
    describe('textProcessor', () => {
        it('should create text processor tool', () => {
            const tool = ToolTemplates_1.ToolTemplates.textProcessor({ name: 'processor', operations: ['uppercase', 'lowercase'] });
            expect(tool.name).toBe('processor');
            expect(tool.parameters.required).toContain('text');
            expect(tool.parameters.required).toContain('operation');
        });
        it('should process text correctly', async () => {
            const tool = ToolTemplates_1.ToolTemplates.textProcessor({ name: 'processor', operations: ['uppercase', 'lowercase', 'wordCount'] });
            const upper = await tool.handler({ text: 'hello', operation: 'uppercase' });
            expect(upper.result.output).toBe('HELLO');
            const lower = await tool.handler({ text: 'HELLO', operation: 'lowercase' });
            expect(lower.result.output).toBe('hello');
            const count = await tool.handler({ text: 'hello world', operation: 'wordCount' });
            expect(count.result.output).toBe(2);
        });
    });
    describe('getAvailableTemplates', () => {
        it('should return all templates', () => {
            const templates = ToolTemplates_1.ToolTemplates.getAvailableTemplates();
            expect(templates.length).toBeGreaterThan(0);
            expect(templates.find((t) => t.name === 'compoundInterest')).toBeDefined();
            expect(templates.find((t) => t.name === 'mortgageCalculator')).toBeDefined();
        });
    });
    describe('createFromTemplate', () => {
        it('should create tool from template name', () => {
            const tool = ToolTemplates_1.ToolTemplates.createFromTemplate('compoundInterest', { name: 'my-tool' });
            expect(tool).toBeDefined();
            expect(tool?.name).toBe('my-tool');
        });
        it('should return null for unknown template', () => {
            const tool = ToolTemplates_1.ToolTemplates.createFromTemplate('unknown-template', { name: 'my-tool' });
            expect(tool).toBeNull();
        });
    });
});
