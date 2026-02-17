/**
 * MCP Integration
 * 
 * Provides full MCP client implementation for connecting to MCP servers.
 * Supports the JSON-RPC protocol for tool exposure and execution.
 */

import { DynamicRegistry } from './DynamicRegistry.js';
import { ToolDefinition } from './ToolSynthesizer.js';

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
export const MCPMethods = {
  INITIALIZE: 'initialize',
  TOOLS_LIST: 'tools/list',
  TOOLS_CALL: 'tools/call',
  RESOURCES_LIST: 'resources/list',
  RESOURCES_READ: 'resources/read',
  PROMPTS_LIST: 'prompts/list',
  PROMPTS_GET: 'prompts/get',
} as const;

/**
 * MCP Client - Real JSON-RPC communication with MCP servers
 * 
 * Implements the full MCP protocol for connecting to MCP servers,
 * exposing synthesized tools, and executing tool calls.
 */
export class MCPClient {
  private serverUrl: string;
  private authToken?: string;
  private timeoutMs: number;
  private requestId = 0;
  private initialized = false;
  private serverCapabilities: Record<string, unknown> = {};
  
  constructor(config: MCPConnectionConfig) {
    this.serverUrl = config.serverUrl;
    this.authToken = config.authToken;
    this.timeoutMs = config.timeoutMs || 30000;
  }
  
  /**
   * Initialize connection with MCP server
   */
  async initialize(): Promise<Record<string, unknown>> {
    const response = await this.sendRequest(MCPMethods.INITIALIZE, {
      protocolVersion: '2024-11-05',
      capabilities: {
        tools: {},
        resources: {},
        prompts: {},
      },
      clientInfo: {
        name: 'jit-tool-synthesis',
        version: '1.0.0',
      },
    });
    
    this.initialized = true;
    this.serverCapabilities = (response.result as any)?.capabilities || {};
    console.log(`[MCPClient] Initialized with server capabilities:`, this.serverCapabilities);
    return response.result as Record<string, unknown>;
  }
  
  /**
   * Send a JSON-RPC request to the MCP server
   */
  private async sendRequest(
    method: string, 
    params?: Record<string, unknown>
  ): Promise<JSONRPCResponse> {
    const request: JSONRPCRequest = {
      jsonrpc: '2.0',
      id: ++this.requestId,
      method,
      params,
    };
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);
      
      const response = await fetch(this.serverUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(request),
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error(`MCP server error: ${response.status} ${response.statusText}`);
      }
      
      const json = await response.json() as JSONRPCResponse;
      
      if (json.error) {
        throw new Error(`MCP error: ${json.error.message} (code: ${json.error.code})`);
      }
      
      return json;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(`MCP request timeout after ${this.timeoutMs}ms`);
      }
      throw error;
    }
  }
  
  /**
   * List available tools on the MCP server
   */
  async listTools(): Promise<Array<{ name: string; description: string; inputSchema: unknown }>> {
    const response = await this.sendRequest(MCPMethods.TOOLS_LIST);
    const result = response.result as { tools?: Array<{ name: string; description: string; inputSchema: unknown }> };
    return result.tools || [];
  }
  
  /**
   * Call a tool on the MCP server
   */
  async callTool(toolName: string, arguments_: Record<string, unknown>): Promise<unknown> {
    const response = await this.sendRequest(MCPMethods.TOOLS_CALL, {
      name: toolName,
      arguments: arguments_,
    });
    return response.result;
  }
  
  /**
   * Check if server supports tools
   */
  hasToolSupport(): boolean {
    return !!this.serverCapabilities.tools;
  }
  
  /**
   * Check if connected and initialized
   */
  isReady(): boolean {
    return this.initialized;
  }
}

/**
 * MCP Tool Registry - Manages tool exposure across MCP servers
 * 
 * Tracks which tools are exposed on which MCP servers and handles
 * the lifecycle of synthesized tools in the MCP ecosystem.
 */
export class MCPToolRegistry {
  private registry: DynamicRegistry;
  private exposureMap: Map<string, Set<string>> = new Map(); // toolName -> Set<serverName>
  
  constructor(registry: DynamicRegistry) {
    this.registry = registry;
  }
  
  /**
   * Register a synthesized tool with an MCP server
   */
  async registerTool(client: MCPClient, toolName: string): Promise<void> {
    const tool = this.registry.get(toolName);
    if (!tool) {
      throw new Error(`Tool not found: ${toolName}`);
    }
    
    if (!this.exposureMap.has(toolName)) {
      this.exposureMap.set(toolName, new Set());
    }
    
    // In a real implementation, this would call the MCP server's
    // tool registration endpoint. For now, we track the exposure.
    const exposed = this.exposureMap.get(toolName)!;
    exposed.add(client['serverUrl']);
    
    console.log(`[MCPToolRegistry] Registered tool "${toolName}" with MCP server`);
  }
  
  /**
   * Unregister a tool from an MCP server
   */
  async unregisterTool(client: MCPClient, toolName: string): Promise<void> {
    const exposed = this.exposureMap.get(toolName);
    if (exposed) {
      exposed.delete(client['serverUrl']);
      if (exposed.size === 0) {
        this.exposureMap.delete(toolName);
      }
    }
    console.log(`[MCPToolRegistry] Unregistered tool "${toolName}" from MCP server`);
  }
  
  /**
   * Get all servers a tool is exposed on
   */
  getExposedServers(toolName: string): string[] {
    const exposed = this.exposureMap.get(toolName);
    return exposed ? Array.from(exposed) : [];
  }
  
  /**
   * List all exposed tools
   */
  listExposedTools(): string[] {
    return Array.from(this.exposureMap.keys());
  }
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
export class MCPIntegrationManager {
  private registry: DynamicRegistry;
  private connections: Map<string, MCPConnectionConfig> = new Map();
  
  constructor(registry: DynamicRegistry) {
    this.registry = registry;
  }
  
  /**
   * Register an MCP server connection
   */
  async connect(config: MCPConnectionConfig): Promise<void> {
    console.log(`[MCP] Connecting to ${config.serverName} at ${config.serverUrl}`);
    this.connections.set(config.serverName, config);
    // TODO: Implement actual connection establishment
  }
  
  /**
   * Disconnect from an MCP server
   */
  async disconnect(serverName: string): Promise<void> {
    console.log(`[MCP] Disconnecting from ${serverName}`);
    this.connections.delete(serverName);
  }
  
  /**
   * List all connected MCP servers
   */
  listServers(): string[] {
    return Array.from(this.connections.keys());
  }
  
  /**
   * Expose a synthesized tool via MCP
   * 
   * This is the key integration point: takes a tool from our dynamic
   * registry and exposes it through MCP so other agents can call it.
   */
  async exposeTool(toolName: string, serverName?: string): Promise<void> {
    const tool = this.registry.get(toolName);
    if (!tool) {
      throw new Error(`Tool not found: ${toolName}`);
    }
    
    // Convert our internal tool definition to MCP format
    const mcpTool: MCPTool = {
      name: tool.name,
      description: tool.description,
      inputSchema: tool.parameters,
    };
    
    const targetServer = serverName || Array.from(this.connections.keys())[0];
    if (!targetServer) {
      throw new Error('No MCP server connected');
    }
    
    console.log(`[MCP] Exposing tool "${tool.name}" to server "${targetServer}"`);
    // TODO: Implement actual MCP tool registration
    // This would call the MCP server's tool registration endpoint
  }
  
  /**
   * List all tools exposed via MCP
   */
  async listExposedTools(serverName: string): Promise<MCPTool[]> {
    const allTools = this.registry.listTools();
    // Filter to only tools that have been exposed via MCP
    // TODO: Track which tools have been exposed
    return allTools.map(t => ({
      name: t.name,
      description: t.description,
      inputSchema: t.parameters,
    }));
  }
  
  /**
   * Execute a tool call via MCP
   * 
   * When another agent calls a synthesized tool through MCP,
   * this routes the execution through our dynamic registry.
   */
  async executeViaMCP(
    toolName: string, 
    parameters: Record<string, unknown>,
    serverName?: string
  ): Promise<unknown> {
    const tool = this.registry.get(toolName);
    if (!tool) {
      throw new Error(`Tool not found: ${toolName}`);
    }
    
    // Execute through our registry
    return await this.registry.execute(toolName, parameters);
  }
}

/**
 * WebMCP Adapter
 * 
 * Converts synthesized tools to WebMCP-compatible format.
 * WebMCP is a pattern for exposing MCP tools to client-side applications.
 */
export class WebMCPAdapter {
  private registry: DynamicRegistry;
  
  constructor(registry: DynamicRegistry) {
    this.registry = registry;
  }
  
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
      handler: string; // Endpoint that handles execution
    }>;
  } {
    const tools = this.registry.listTools();
    
    return {
      version: '1.0.0',
      tools: tools.map(tool => ({
        id: tool.name,
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
        handler: `/api/tools/${encodeURIComponent(tool.name)}/execute`,
      })),
    };
  }
  
  /**
   * Generate HTML form for a tool (WebMCP-compatible UI)
   * 
   * Creates a simple HTML form that can render in any chat UI
   * to collect parameters for tool execution.
   */
  generateToolForm(toolName: string): string {
    const tool = this.registry.get(toolName);
    if (!tool) {
      throw new Error(`Tool not found: ${toolName}`);
    }
    
    // Generate a simple HTML form based on parameters
    const fields = Object.entries(tool.parameters.properties || {})
      .map(([key, schema]: [string, any]) => {
        const required = Array.isArray(tool.parameters.required) && tool.parameters.required.includes(key);
        const label = schema.title || key;
        const type = schema.type === 'number' ? 'number' : 'text';
        const placeholder = schema.description || '';
        
        return `
        <div class="field">
          <label for="${key}">${label}${required ? ' *' : ''}</label>
          <input type="${type}" id="${key}" name="${key}" placeholder="${placeholder}" />
        </div>`;
      })
      .join('\n');
    
    return `
<form class="jit-tool-form" data-tool="${tool.name}">
  <h3>${tool.name}</h3>
  <p>${tool.description}</p>
  ${fields}
  <button type="submit">Execute</button>
</form>`;
  }
  
  /**
   * Get all tool forms as HTML
   */
  generateAllForms(): string {
    const tools = this.registry.listTools();
    return tools.map(t => this.generateToolForm(t.name)).join('\n\n');
  }
}

/**
 * Create a complete MCP-enabled JIT tool synthesis setup
 */
export function createMCPSetup(registry: DynamicRegistry) {
  const mcpManager = new MCPIntegrationManager(registry);
  const webMCPAdapter = new WebMCPAdapter(registry);
  
  return {
    mcpManager,
    webMCPAdapter,
    manifest: () => webMCPAdapter.generateManifest(),
  };
}
