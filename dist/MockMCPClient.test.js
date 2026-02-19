"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const MockMCPClient_1 = __importDefault(require("./MockMCPClient"));
describe('MockMCPClient', () => {
    let client;
    beforeEach(() => {
        client = new MockMCPClient_1.default();
    });
    describe('Initialization', () => {
        it('should initialize and return server info', async () => {
            const response = await client.handleRequest({
                jsonrpc: '2.0',
                id: 1,
                method: 'initialize',
                params: {}
            });
            expect(response.result).toBeDefined();
            expect(response.result.serverInfo.name).toBe('mock-mcp-server');
            expect(response.result.serverInfo.version).toBe('1.0.0');
            expect(response.result.capabilities).toBeDefined();
        });
        it('should require initialization before listing tools', async () => {
            const response = await client.handleRequest({
                jsonrpc: '2.0',
                id: 2,
                method: 'tools/list',
                params: {}
            });
            expect(response.error).toBeDefined();
            expect(response.error?.code).toBe(-32002);
        });
    });
    describe('Tool Registration', () => {
        it('should register a single tool', () => {
            client.registerTool({
                name: 'test-tool',
                description: 'A test tool',
                inputSchema: { type: 'object', properties: {} },
                handler: () => ({ result: 'success' })
            });
            const tools = client.getTools();
            expect(tools).toHaveLength(1);
            expect(tools[0].name).toBe('test-tool');
        });
        it('should register multiple tools at once', () => {
            client.registerTools([
                {
                    name: 'tool-1',
                    description: 'Tool 1',
                    inputSchema: { type: 'object', properties: {} },
                    handler: () => ({})
                },
                {
                    name: 'tool-2',
                    description: 'Tool 2',
                    inputSchema: { type: 'object', properties: {} },
                    handler: () => ({})
                }
            ]);
            expect(client.getTools()).toHaveLength(2);
        });
        it('should list registered tools after initialization', async () => {
            client.registerTool({
                name: 'my-tool',
                description: 'A registered tool',
                inputSchema: { type: 'object', properties: {} },
                handler: () => ({ result: 'ok' })
            });
            await client.initialize();
            const response = await client.send('tools/list');
            expect(response.result.tools).toHaveLength(1);
            expect(response.result.tools[0].name).toBe('my-tool');
        });
    });
    describe('Tool Execution', () => {
        beforeEach(async () => {
            await client.initialize();
        });
        it('should execute a registered tool', async () => {
            client.registerTool({
                name: 'add',
                description: 'Add two numbers',
                inputSchema: {
                    type: 'object',
                    properties: {
                        a: { type: 'number' },
                        b: { type: 'number' }
                    },
                    required: ['a', 'b']
                },
                handler: (params) => ({ sum: params.a + params.b })
            });
            const response = await client.send('tools/call', {
                name: 'add',
                arguments: { a: 5, b: 3 }
            });
            expect(response.result).toBeDefined();
            expect(response.result.content[0].text).toContain('"sum": 8');
        });
        it('should return error for non-existent tool', async () => {
            const response = await client.send('tools/call', {
                name: 'non-existent',
                arguments: {}
            });
            expect(response.error).toBeDefined();
            expect(response.error?.code).toBe(-32602);
        });
    });
    describe('Convenience Methods', () => {
        it('should use initialize() method', async () => {
            await client.initialize();
            const response = await client.listTools();
            expect(Array.isArray(response)).toBe(true);
        });
        it('should use callTool() method', async () => {
            await client.initialize();
            client.registerTool({
                name: 'greet',
                description: 'Greet someone',
                inputSchema: {
                    type: 'object',
                    properties: { name: { type: 'string' } },
                    required: ['name']
                },
                handler: (params) => ({ greeting: `Hello, ${params.name}!` })
            });
            const result = await client.callTool('greet', { name: 'World' });
            expect(result.greeting).toBe('Hello, World!');
        });
        it('should log requests', async () => {
            await client.initialize();
            await client.listTools();
            const log = client.getRequestLog();
            expect(log).toHaveLength(2);
            expect(log[0].method).toBe('initialize');
            expect(log[1].method).toBe('tools/list');
        });
        it('should clear log', async () => {
            await client.initialize();
            client.clearLog();
            expect(client.getRequestLog()).toHaveLength(0);
        });
    });
    describe('createWithFinancialTools', () => {
        it('should create client with pre-configured financial tools', async () => {
            const client = MockMCPClient_1.default.createWithFinancialTools();
            await client.initialize();
            const tools = await client.listTools();
            expect(tools).toHaveLength(2);
            expect(tools.map((t) => t.name)).toContain('compound_interest');
            expect(tools.map((t) => t.name)).toContain('mortgage_payment');
        });
        it('should execute compound_interest tool', async () => {
            const client = MockMCPClient_1.default.createWithFinancialTools();
            await client.initialize();
            const result = await client.callTool('compound_interest', {
                principal: 1000,
                rate: 5,
                years: 10
            });
            expect(parseFloat(result.finalAmount)).toBeGreaterThan(1000);
        });
        it('should execute mortgage_payment tool', async () => {
            const client = MockMCPClient_1.default.createWithFinancialTools();
            await client.initialize();
            const result = await client.callTool('mortgage_payment', {
                loanAmount: 300000,
                annualRate: 6.5,
                years: 30
            });
            expect(parseFloat(result.monthlyPayment)).toBeGreaterThan(0);
            expect(parseFloat(result.totalInterest)).toBeGreaterThan(0);
        });
    });
});
