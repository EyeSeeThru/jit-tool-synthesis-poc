"use strict";
/**
 * DynamicRegistry - Runtime tool registration service with versioning and persistence
 * Part of JIT Tool Synthesis POC
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.DynamicRegistry = void 0;
const fs = __importStar(require("fs"));
/**
 * Registry for dynamically synthesized tools with versioning and persistence
 */
class DynamicRegistry {
    constructor() {
        this.tools = new Map();
        this.handlers = new Map();
        this.versions = new Map();
        this.persistenceConfig = { enabled: false };
    }
    /**
     * Configure persistence
     */
    configurePersistence(config) {
        this.persistenceConfig = { ...this.persistenceConfig, ...config };
        if (config.enabled && config.storagePath) {
            this.loadFromDisk(config.storagePath);
        }
    }
    /**
     * Save registry to disk
     */
    saveToDisk(storagePath) {
        try {
            const data = {
                tools: Array.from(this.tools.entries()),
                versions: Array.from(this.versions.entries()).map(([k, v]) => [
                    k,
                    v.map((vv) => ({
                        ...vv,
                        definition: {
                            ...vv.definition,
                            handler: undefined, // Can't serialize functions
                        },
                        createdAt: vv.createdAt.toISOString(),
                    })),
                ]),
                savedAt: new Date().toISOString(),
            };
            fs.writeFileSync(storagePath, JSON.stringify(data, null, 2));
            console.log(`[DynamicRegistry] Saved ${this.tools.size} tools to ${storagePath}`);
        }
        catch (error) {
            console.error('[DynamicRegistry] Save failed:', error);
        }
    }
    /**
     * Load registry from disk
     */
    loadFromDisk(storagePath) {
        try {
            if (!fs.existsSync(storagePath)) {
                console.log('[DynamicRegistry] No saved state found');
                return;
            }
            const data = JSON.parse(fs.readFileSync(storagePath, 'utf-8'));
            for (const [name, tool] of data.tools || []) {
                this.tools.set(name, tool);
                if (tool.handler) {
                    this.handlers.set(name, tool.handler);
                }
            }
            for (const [name, vers] of data.versions || []) {
                this.versions.set(name, vers.map((v) => ({
                    ...v,
                    createdAt: new Date(v.createdAt),
                })));
            }
            console.log(`[DynamicRegistry] Loaded ${this.tools.size} tools from ${storagePath}`);
        }
        catch (error) {
            console.error('[DynamicRegistry] Load failed:', error);
        }
    }
    /**
     * Register a new tool in the runtime
     */
    register(tool, changelog) {
        // Store previous version if exists
        if (this.tools.has(tool.name)) {
            const existing = this.tools.get(tool.name);
            this.addVersion(existing);
        }
        else {
            // First registration - add as version 1
            this.addVersion(tool);
        }
        if (this.tools.has(tool.name)) {
            console.warn(`Tool ${tool.name} already registered, updating...`);
        }
        this.tools.set(tool.name, tool);
        this.handlers.set(tool.name, tool.handler);
        console.log(`[DynamicRegistry] Registered tool: ${tool.name}`);
        if (this.persistenceConfig.enabled && this.persistenceConfig.autoSave && this.persistenceConfig.storagePath) {
            this.saveToDisk(this.persistenceConfig.storagePath);
        }
    }
    /**
     * Add a tool version
     */
    addVersion(tool) {
        const existing = this.versions.get(tool.name) || [];
        const lastVersion = existing.length > 0 ? existing[existing.length - 1].version : 0;
        existing.push({
            version: lastVersion + 1,
            definition: tool,
            createdAt: new Date(),
        });
        this.versions.set(tool.name, existing);
        console.log(`[DynamicRegistry] Added version ${lastVersion + 1} for tool: ${tool.name}`);
    }
    /**
     * Get tool version history
     */
    getVersionHistory(toolName) {
        return this.versions.get(toolName) || [];
    }
    /**
     * Get specific version of a tool
     */
    getVersion(toolName, version) {
        const versions = this.versions.get(toolName);
        return versions?.find((v) => v.version === version);
    }
    /**
     * Rollback to previous version
     */
    rollback(toolName) {
        const versions = this.versions.get(toolName);
        if (!versions || versions.length <= 1) {
            console.warn(`[DynamicRegistry] Cannot rollback ${toolName}: not enough versions`);
            return false;
        }
        versions.pop(); // Remove current
        const previous = versions[versions.length - 1];
        this.tools.set(toolName, previous.definition);
        this.handlers.set(toolName, previous.definition.handler);
        console.log(`[DynamicRegistry] Rolled back ${toolName} to version ${previous.version}`);
        return true;
    }
    /**
     * Unregister a tool
     */
    unregister(toolName) {
        const existed = this.tools.has(toolName);
        this.tools.delete(toolName);
        this.handlers.delete(toolName);
        if (existed) {
            console.log(`[DynamicRegistry] Unregistered tool: ${toolName}`);
        }
        return existed;
    }
    /**
     * Get a tool by name
     */
    get(toolName) {
        return this.tools.get(toolName);
    }
    /**
     * Get all registered tools
     */
    getAll() {
        return Array.from(this.tools.values());
    }
    /**
     * Get all registered tools (alias for getAll)
     */
    listTools() {
        return this.getAll();
    }
    /**
     * Check if a tool is registered
     */
    has(toolName) {
        return this.tools.has(toolName);
    }
    /**
     * Execute a registered tool
     */
    async execute(toolName, params) {
        const handler = this.handlers.get(toolName);
        if (!handler) {
            throw new Error(`Tool ${toolName} not found in registry`);
        }
        return handler(params);
    }
    /**
     * Get tool count
     */
    size() {
        return this.tools.size;
    }
    /**
     * Export all tools as JSON (for persistence)
     */
    export() {
        return JSON.stringify({
            tools: this.getAll(),
            version: '1.0.0',
            exportedAt: new Date().toISOString(),
        }, null, 2);
    }
    /**
     * Import tools from JSON
     */
    import(json) {
        const data = JSON.parse(json);
        let count = 0;
        for (const tool of data.tools || []) {
            if (tool.name && tool.handler) {
                this.register(tool);
                count++;
            }
        }
        return count;
    }
}
exports.DynamicRegistry = DynamicRegistry;
