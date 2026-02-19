"use strict";
/**
 * MockMCPClient - Simulates a real MCP server for testing
 * This allows testing MCP JSON-RPC protocol without a real server
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.MockMCPClient = void 0;
class MockMCPClient {
    constructor() {
        this.tools = new Map();
        this.requestLog = [];
        this.initialized = false;
        this.serverInfo = { name: 'mock-mcp-server', version: '1.0.0' };
    }
    /**
     * Register a tool with the mock server
     */
    registerTool(tool) {
        this.tools.set(tool.name, tool);
    }
    /**
     * Register multiple tools at once
     */
    registerTools(tools) {
        tools.forEach(t => this.registerTool(t));
    }
    /**
     * Get all registered tools
     */
    getTools() {
        return Array.from(this.tools.values());
    }
    /**
     * Get the request log (for testing)
     */
    getRequestLog() {
        return this.requestLog;
    }
    /**
     * Clear the request log
     */
    clearLog() {
        this.requestLog = [];
    }
    /**
     * Handle JSON-RPC requests (simulating a real MCP server)
     */
    async handleRequest(request) {
        this.requestLog.push(request);
        if (!request.id) {
            return {
                jsonrpc: '2.0',
                id: 0,
                error: { code: -32600, message: 'Invalid Request', data: 'Missing id' }
            };
        }
        try {
            switch (request.method) {
                case 'initialize':
                    this.initialized = true;
                    return {
                        jsonrpc: '2.0',
                        id: request.id,
                        result: {
                            protocolVersion: '2024-11-05',
                            capabilities: {
                                tools: {},
                                resources: {},
                                prompts: {}
                            },
                            serverInfo: this.serverInfo
                        }
                    };
                case 'tools/list':
                    if (!this.initialized) {
                        return this.errorResponse(request.id, -32002, 'Server not initialized');
                    }
                    return {
                        jsonrpc: '2.0',
                        id: request.id,
                        result: {
                            tools: Array.from(this.tools.values()).map(t => ({
                                name: t.name,
                                description: t.description,
                                inputSchema: t.inputSchema
                            }))
                        }
                    };
                case 'tools/call':
                    if (!this.initialized) {
                        return this.errorResponse(request.id, -32002, 'Server not initialized');
                    }
                    const callParams = request.params;
                    const tool = this.tools.get(callParams.name);
                    if (!tool) {
                        return this.errorResponse(request.id, -32602, `Tool not found: ${callParams.name}`);
                    }
                    try {
                        const result = tool.handler(callParams.arguments || {});
                        return {
                            jsonrpc: '2.0',
                            id: request.id,
                            result: {
                                content: [
                                    {
                                        type: 'text',
                                        text: JSON.stringify(result, null, 2)
                                    }
                                ]
                            }
                        };
                    }
                    catch (err) {
                        return this.errorResponse(request.id, -32000, `Tool execution failed: ${err.message}`);
                    }
                case 'resources/list':
                    return {
                        jsonrpc: '2.0',
                        id: request.id,
                        result: { resources: [] }
                    };
                case 'prompts/list':
                    return {
                        jsonrpc: '2.0',
                        id: request.id,
                        result: { prompts: [] }
                    };
                default:
                    return this.errorResponse(request.id, -32601, `Method not found: ${request.method}`);
            }
        }
        catch (err) {
            return this.errorResponse(request.id, -32000, `Internal error: ${err.message}`);
        }
    }
    /**
     * Send a request to the mock server
     */
    async send(method, params) {
        const request = {
            jsonrpc: '2.0',
            id: Math.floor(Math.random() * 10000),
            method,
            params
        };
        return this.handleRequest(request);
    }
    /**
     * Initialize the connection
     */
    async initialize() {
        const response = await this.send('initialize');
        if (response.error) {
            throw new Error(`Init failed: ${response.error.message}`);
        }
    }
    /**
     * List available tools
     */
    async listTools() {
        const response = await this.send('tools/list');
        if (response.error) {
            throw new Error(`List tools failed: ${response.error.message}`);
        }
        const result = response.result;
        return result?.tools || [];
    }
    /**
     * Call a tool
     */
    async callTool(name, args) {
        const response = await this.send('tools/call', { name, arguments: args });
        if (response.error) {
            throw new Error(`Call tool failed: ${response.error.message}`);
        }
        const result = response.result;
        if (result?.content?.[0]?.text) {
            return JSON.parse(result.content[0].text);
        }
        return result;
    }
    errorResponse(id, code, message) {
        return {
            jsonrpc: '2.0',
            id,
            error: { code, message }
        };
    }
    /**
     * Create a pre-configured mock server with financial tools
     */
    static createWithFinancialTools() {
        const client = new MockMCPClient();
        client.registerTools([
            {
                name: 'compound_interest',
                description: 'Calculate compound interest on savings',
                inputSchema: {
                    type: 'object',
                    properties: {
                        principal: { type: 'number', description: 'Initial principal amount' },
                        rate: { type: 'number', description: 'Annual interest rate (as percentage)' },
                        years: { type: 'number', description: 'Number of years' },
                        compoundingFrequency: { type: 'number', description: 'Times per year compounded', default: 12 }
                    },
                    required: ['principal', 'rate', 'years']
                },
                handler: ({ principal, rate, years, compoundingFrequency = 12 }) => {
                    const r = rate / 100;
                    const n = compoundingFrequency;
                    const finalAmount = principal * Math.pow(1 + r / n, n * years);
                    return { principal, rate, years, finalAmount: finalAmount.toFixed(2), totalInterest: (finalAmount - principal).toFixed(2) };
                }
            },
            {
                name: 'mortgage_payment',
                description: 'Calculate monthly mortgage payment',
                inputSchema: {
                    type: 'object',
                    properties: {
                        loanAmount: { type: 'number', description: 'Loan amount in dollars' },
                        annualRate: { type: 'number', description: 'Annual interest rate (percentage)' },
                        years: { type: 'number', description: 'Loan term in years' }
                    },
                    required: ['loanAmount', 'annualRate', 'years']
                },
                handler: ({ loanAmount, annualRate, years }) => {
                    const monthlyRate = annualRate / 100 / 12;
                    const payments = years * 12;
                    const monthlyPayment = loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, payments)) / (Math.pow(1 + monthlyRate, payments) - 1);
                    const totalPayment = monthlyPayment * payments;
                    return { monthlyPayment: monthlyPayment.toFixed(2), totalPayment: totalPayment.toFixed(2), totalInterest: (totalPayment - loanAmount).toFixed(2) };
                }
            }
        ]);
        return client;
    }
}
exports.MockMCPClient = MockMCPClient;
exports.default = MockMCPClient;
