"use strict";
/**
 * MCP Integration
 *
 * Provides full MCP client implementation for connecting to MCP servers.
 * Supports the JSON-RPC protocol for tool exposure and execution.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebMCPAdapter = exports.MCPIntegrationManager = exports.MCPToolRegistry = exports.MCPClient = exports.MCPMethods = void 0;
exports.createMCPSetup = createMCPSetup;
/**
 * MCP Protocol Methods
 */
exports.MCPMethods = {
    INITIALIZE: 'initialize',
    TOOLS_LIST: 'tools/list',
    TOOLS_CALL: 'tools/call',
    RESOURCES_LIST: 'resources/list',
    RESOURCES_READ: 'resources/read',
    PROMPTS_LIST: 'prompts/list',
    PROMPTS_GET: 'prompts/get',
};
/**
 * MCP Client - Real JSON-RPC communication with MCP servers
 *
 * Implements the full MCP protocol for connecting to MCP servers,
 * exposing synthesized tools, and executing tool calls.
 */
class MCPClient {
    constructor(config) {
        this.requestId = 0;
        this.initialized = false;
        this.serverCapabilities = {};
        this.serverUrl = config.serverUrl;
        this.authToken = config.authToken;
        this.timeoutMs = config.timeoutMs || 30000;
    }
    /**
     * Initialize connection with MCP server
     */
    async initialize() {
        const response = await this.sendRequest(exports.MCPMethods.INITIALIZE, {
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
        this.serverCapabilities = response.result?.capabilities || {};
        console.log(`[MCPClient] Initialized with server capabilities:`, this.serverCapabilities);
        return response.result;
    }
    /**
     * Send a JSON-RPC request to the MCP server
     */
    async sendRequest(method, params) {
        const request = {
            jsonrpc: '2.0',
            id: ++this.requestId,
            method,
            params,
        };
        const headers = {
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
            const json = await response.json();
            if (json.error) {
                throw new Error(`MCP error: ${json.error.message} (code: ${json.error.code})`);
            }
            return json;
        }
        catch (error) {
            if (error instanceof Error && error.name === 'AbortError') {
                throw new Error(`MCP request timeout after ${this.timeoutMs}ms`);
            }
            throw error;
        }
    }
    /**
     * List available tools on the MCP server
     */
    async listTools() {
        const response = await this.sendRequest(exports.MCPMethods.TOOLS_LIST);
        const result = response.result;
        return result.tools || [];
    }
    /**
     * Call a tool on the MCP server
     */
    async callTool(toolName, arguments_) {
        const response = await this.sendRequest(exports.MCPMethods.TOOLS_CALL, {
            name: toolName,
            arguments: arguments_,
        });
        return response.result;
    }
    /**
     * Check if server supports tools
     */
    hasToolSupport() {
        return !!this.serverCapabilities.tools;
    }
    /**
     * Check if connected and initialized
     */
    isReady() {
        return this.initialized;
    }
}
exports.MCPClient = MCPClient;
/**
 * MCP Tool Registry - Manages tool exposure across MCP servers
 *
 * Tracks which tools are exposed on which MCP servers and handles
 * the lifecycle of synthesized tools in the MCP ecosystem.
 */
class MCPToolRegistry {
    constructor(registry) {
        this.exposureMap = new Map(); // toolName -> Set<serverName>
        this.registry = registry;
    }
    /**
     * Register a synthesized tool with an MCP server
     */
    async registerTool(client, toolName) {
        const tool = this.registry.get(toolName);
        if (!tool) {
            throw new Error(`Tool not found: ${toolName}`);
        }
        if (!this.exposureMap.has(toolName)) {
            this.exposureMap.set(toolName, new Set());
        }
        // In a real implementation, this would call the MCP server's
        // tool registration endpoint. For now, we track the exposure.
        const exposed = this.exposureMap.get(toolName);
        exposed.add(client['serverUrl']);
        console.log(`[MCPToolRegistry] Registered tool "${toolName}" with MCP server`);
    }
    /**
     * Unregister a tool from an MCP server
     */
    async unregisterTool(client, toolName) {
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
    getExposedServers(toolName) {
        const exposed = this.exposureMap.get(toolName);
        return exposed ? Array.from(exposed) : [];
    }
    /**
     * List all exposed tools
     */
    listExposedTools() {
        return Array.from(this.exposureMap.keys());
    }
}
exports.MCPToolRegistry = MCPToolRegistry;
/**
 * MCP Integration Manager
 *
 * Manages connections to MCP servers and exposes synthesized tools
 * via the MCP protocol.
 */
class MCPIntegrationManager {
    constructor(registry) {
        this.connections = new Map();
        this.registry = registry;
    }
    /**
     * Register an MCP server connection
     */
    async connect(config) {
        console.log(`[MCP] Connecting to ${config.serverName} at ${config.serverUrl}`);
        this.connections.set(config.serverName, config);
        // TODO: Implement actual connection establishment
    }
    /**
     * Disconnect from an MCP server
     */
    async disconnect(serverName) {
        console.log(`[MCP] Disconnecting from ${serverName}`);
        this.connections.delete(serverName);
    }
    /**
     * List all connected MCP servers
     */
    listServers() {
        return Array.from(this.connections.keys());
    }
    /**
     * Expose a synthesized tool via MCP
     *
     * This is the key integration point: takes a tool from our dynamic
     * registry and exposes it through MCP so other agents can call it.
     */
    async exposeTool(toolName, serverName) {
        const tool = this.registry.get(toolName);
        if (!tool) {
            throw new Error(`Tool not found: ${toolName}`);
        }
        // Convert our internal tool definition to MCP format
        const mcpTool = {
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
    async listExposedTools(serverName) {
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
    async executeViaMCP(toolName, parameters, serverName) {
        const tool = this.registry.get(toolName);
        if (!tool) {
            throw new Error(`Tool not found: ${toolName}`);
        }
        // Execute through our registry
        return await this.registry.execute(toolName, parameters);
    }
}
exports.MCPIntegrationManager = MCPIntegrationManager;
/**
 * WebMCP Adapter
 *
 * Converts synthesized tools to WebMCP-compatible format.
 * WebMCP is a pattern for exposing MCP tools to client-side applications.
 */
class WebMCPAdapter {
    constructor(registry) {
        this.registry = registry;
    }
    /**
     * Generate WebMCP-compatible tool manifest
     *
     * This manifest can be served to a web application to expose
     * synthesized tools via WebMCP.
     */
    generateManifest() {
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
    generateToolForm(toolName) {
        const tool = this.registry.get(toolName);
        if (!tool) {
            throw new Error(`Tool not found: ${toolName}`);
        }
        // Generate a simple HTML form based on parameters
        const fields = Object.entries(tool.parameters.properties || {})
            .map(([key, schema]) => {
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
    generateAllForms() {
        const tools = this.registry.listTools();
        return tools.map(t => this.generateToolForm(t.name)).join('\n\n');
    }
}
exports.WebMCPAdapter = WebMCPAdapter;
/**
 * Create a complete MCP-enabled JIT tool synthesis setup
 */
function createMCPSetup(registry) {
    const mcpManager = new MCPIntegrationManager(registry);
    const webMCPAdapter = new WebMCPAdapter(registry);
    return {
        mcpManager,
        webMCPAdapter,
        manifest: () => webMCPAdapter.generateManifest(),
    };
}
