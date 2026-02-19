/**
 * MockMCPClient - Simulates a real MCP server for testing
 * This allows testing MCP JSON-RPC protocol without a real server
 */
import { JSONRPCRequest, JSONRPCResponse } from './index';
export interface MockTool {
    name: string;
    description: string;
    inputSchema: Record<string, any>;
    handler: (params: Record<string, any>) => any;
}
export declare class MockMCPClient {
    private tools;
    private requestLog;
    private initialized;
    private serverInfo;
    /**
     * Register a tool with the mock server
     */
    registerTool(tool: MockTool): void;
    /**
     * Register multiple tools at once
     */
    registerTools(tools: MockTool[]): void;
    /**
     * Get all registered tools
     */
    getTools(): MockTool[];
    /**
     * Get the request log (for testing)
     */
    getRequestLog(): JSONRPCRequest[];
    /**
     * Clear the request log
     */
    clearLog(): void;
    /**
     * Handle JSON-RPC requests (simulating a real MCP server)
     */
    handleRequest(request: JSONRPCRequest): Promise<JSONRPCResponse>;
    /**
     * Send a request to the mock server
     */
    send(method: string, params?: Record<string, any>): Promise<JSONRPCResponse>;
    /**
     * Initialize the connection
     */
    initialize(): Promise<void>;
    /**
     * List available tools
     */
    listTools(): Promise<any[]>;
    /**
     * Call a tool
     */
    callTool(name: string, args?: Record<string, any>): Promise<any>;
    private errorResponse;
    /**
     * Create a pre-configured mock server with financial tools
     */
    static createWithFinancialTools(): MockMCPClient;
}
export default MockMCPClient;
