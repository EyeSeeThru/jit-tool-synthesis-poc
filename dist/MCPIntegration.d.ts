/**
 * MCP Integration
 *
 * Provides full MCP client implementation for connecting to MCP servers.
 * Supports the JSON-RPC protocol for tool exposure and execution.
 */
import { DynamicRegistry } from './DynamicRegistry.js';
/**
 * MCP Server connection configuration
 */
export interface MCPConnectionConfig {
    serverUrl: string;
    serverName: string;
    authToken?: string;
    timeoutMs?: number;
}
/**
 * JSON-RPC request/response types for MCP protocol
 */
export interface JSONRPCRequest {
    jsonrpc: '2.0';
    id: number | string;
    method: string;
    params?: Record<string, unknown>;
}
export interface JSONRPCResponse {
    jsonrpc: '2.0';
    id: number | string;
    result?: unknown;
    error?: {
        code: number;
        message: string;
        data?: unknown;
    };
}
/**
 * MCP Protocol Methods
 */
export declare const MCPMethods: {
    readonly INITIALIZE: "initialize";
    readonly TOOLS_LIST: "tools/list";
    readonly TOOLS_CALL: "tools/call";
    readonly RESOURCES_LIST: "resources/list";
    readonly RESOURCES_READ: "resources/read";
    readonly PROMPTS_LIST: "prompts/list";
    readonly PROMPTS_GET: "prompts/get";
};
/**
 * MCP Client - Real JSON-RPC communication with MCP servers
 *
 * Implements the full MCP protocol for connecting to MCP servers,
 * exposing synthesized tools, and executing tool calls.
 */
export declare class MCPClient {
    private serverUrl;
    private authToken?;
    private timeoutMs;
    private requestId;
    private initialized;
    private serverCapabilities;
    constructor(config: MCPConnectionConfig);
    /**
     * Initialize connection with MCP server
     */
    initialize(): Promise<Record<string, unknown>>;
    /**
     * Send a JSON-RPC request to the MCP server
     */
    private sendRequest;
    /**
     * List available tools on the MCP server
     */
    listTools(): Promise<Array<{
        name: string;
        description: string;
        inputSchema: unknown;
    }>>;
    /**
     * Call a tool on the MCP server
     */
    callTool(toolName: string, arguments_: Record<string, unknown>): Promise<unknown>;
    /**
     * Check if server supports tools
     */
    hasToolSupport(): boolean;
    /**
     * Check if connected and initialized
     */
    isReady(): boolean;
}
/**
 * MCP Tool Registry - Manages tool exposure across MCP servers
 *
 * Tracks which tools are exposed on which MCP servers and handles
 * the lifecycle of synthesized tools in the MCP ecosystem.
 */
export declare class MCPToolRegistry {
    private registry;
    private exposureMap;
    constructor(registry: DynamicRegistry);
    /**
     * Register a synthesized tool with an MCP server
     */
    registerTool(client: MCPClient, toolName: string): Promise<void>;
    /**
     * Unregister a tool from an MCP server
     */
    unregisterTool(client: MCPClient, toolName: string): Promise<void>;
    /**
     * Get all servers a tool is exposed on
     */
    getExposedServers(toolName: string): string[];
    /**
     * List all exposed tools
     */
    listExposedTools(): string[];
}
/**
 * MCP tool representation
 */
export interface MCPTool {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
}
/**
 * MCP Integration Manager
 *
 * Manages connections to MCP servers and exposes synthesized tools
 * via the MCP protocol.
 */
export declare class MCPIntegrationManager {
    private registry;
    private connections;
    constructor(registry: DynamicRegistry);
    /**
     * Register an MCP server connection
     */
    connect(config: MCPConnectionConfig): Promise<void>;
    /**
     * Disconnect from an MCP server
     */
    disconnect(serverName: string): Promise<void>;
    /**
     * List all connected MCP servers
     */
    listServers(): string[];
    /**
     * Expose a synthesized tool via MCP
     *
     * This is the key integration point: takes a tool from our dynamic
     * registry and exposes it through MCP so other agents can call it.
     */
    exposeTool(toolName: string, serverName?: string): Promise<void>;
    /**
     * List all tools exposed via MCP
     */
    listExposedTools(serverName: string): Promise<MCPTool[]>;
    /**
     * Execute a tool call via MCP
     *
     * When another agent calls a synthesized tool through MCP,
     * this routes the execution through our dynamic registry.
     */
    executeViaMCP(toolName: string, parameters: Record<string, unknown>, serverName?: string): Promise<unknown>;
}
/**
 * WebMCP Adapter
 *
 * Converts synthesized tools to WebMCP-compatible format.
 * WebMCP is a pattern for exposing MCP tools to client-side applications.
 */
export declare class WebMCPAdapter {
    private registry;
    constructor(registry: DynamicRegistry);
    /**
     * Generate WebMCP-compatible tool manifest
     *
     * This manifest can be served to a web application to expose
     * synthesized tools via WebMCP.
     */
    generateManifest(): {
        version: string;
        tools: Array<{
            id: string;
            name: string;
            description: string;
            parameters: Record<string, unknown>;
            handler: string;
        }>;
    };
    /**
     * Generate HTML form for a tool (WebMCP-compatible UI)
     *
     * Creates a simple HTML form that can render in any chat UI
     * to collect parameters for tool execution.
     */
    generateToolForm(toolName: string): string;
    /**
     * Get all tool forms as HTML
     */
    generateAllForms(): string;
}
/**
 * Create a complete MCP-enabled JIT tool synthesis setup
 */
export declare function createMCPSetup(registry: DynamicRegistry): {
    mcpManager: MCPIntegrationManager;
    webMCPAdapter: WebMCPAdapter;
    manifest: () => {
        version: string;
        tools: Array<{
            id: string;
            name: string;
            description: string;
            parameters: Record<string, unknown>;
            handler: string;
        }>;
    };
};
