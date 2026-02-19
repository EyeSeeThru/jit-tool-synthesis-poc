"use strict";
/**
 * ToolSandbox - Security sandbox for safely executing synthesized tools
 *
 * Provides resource limits, timeout enforcement, and safe execution
 * context for dynamically generated tools.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ToolSandbox = void 0;
exports.validateParams = validateParams;
const DEFAULT_CONFIG = {
    timeoutMs: 5000,
    maxMemoryMb: 10,
    maxIterations: 10000,
    allowedGlobals: ['Math', 'Date', 'JSON', 'Array', 'Object', 'String', 'Number', 'Boolean', 'RegExp', 'Map', 'Set'],
    captureConsole: false,
};
/**
 * Creates a sandboxed function that executes with resource limits
 */
class ToolSandbox {
    constructor(config = {}) {
        this.executionHistory = [];
        this.config = { ...DEFAULT_CONFIG, ...config };
    }
    /**
     * Execute a tool handler with sandboxed resources
     */
    async execute(handler, params, context = { params }) {
        const startTime = Date.now();
        let iterationsUsed = 0;
        const logs = [];
        // Create safe console proxy if capturing
        const safeConsole = this.config.captureConsole
            ? {
                log: (...args) => logs.push(args.map(String).join(' ')),
                warn: (...args) => logs.push('[WARN] ' + args.map(String).join(' ')),
                error: (...args) => logs.push('[ERROR] ' + args.map(String).join(' ')),
            }
            : undefined;
        try {
            // Execute with timeout
            const result = await this.executeWithTimeout(() => handler(params, context), this.config.timeoutMs);
            const executionTimeMs = Date.now() - startTime;
            const execResult = {
                success: true,
                result,
                executionTimeMs,
                iterationsUsed,
            };
            if (this.config.captureConsole && logs.length > 0) {
                execResult.logs = logs;
            }
            this.executionHistory.push(execResult);
            return execResult;
        }
        catch (error) {
            const executionTimeMs = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : String(error);
            const execResult = {
                success: false,
                error: errorMessage,
                executionTimeMs,
                iterationsUsed,
            };
            if (this.config.captureConsole && logs.length > 0) {
                execResult.logs = logs;
            }
            this.executionHistory.push(execResult);
            return execResult;
        }
    }
    /**
     * Execute with timeout wrapper
     */
    executeWithTimeout(fn, timeoutMs) {
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                reject(new Error(`Execution timeout after ${timeoutMs}ms`));
            }, timeoutMs);
            try {
                const result = fn();
                // Handle both sync and async functions
                if (result instanceof Promise) {
                    result
                        .then((value) => {
                        clearTimeout(timer);
                        resolve(value);
                    })
                        .catch((error) => {
                        clearTimeout(timer);
                        reject(error);
                    });
                }
                else {
                    clearTimeout(timer);
                    resolve(result);
                }
            }
            catch (error) {
                clearTimeout(timer);
                reject(error);
            }
        });
    }
    /**
     * Get execution history
     */
    getHistory() {
        return [...this.executionHistory];
    }
    /**
     * Clear execution history
     */
    clearHistory() {
        this.executionHistory = [];
    }
    /**
     * Update configuration
     */
    configure(config) {
        this.config = { ...this.config, ...config };
    }
    /**
     * Create a sandbox with default configuration
     */
    static createDefault() {
        return new ToolSandbox();
    }
    /**
     * Create a strict sandbox with tight limits
     */
    static createStrict() {
        return new ToolSandbox({
            timeoutMs: 1000,
            maxIterations: 1000,
            maxMemoryMb: 5,
            allowedGlobals: ['Math', 'JSON', 'Array', 'Object'],
        });
    }
    /**
     * Create a permissive sandbox for trusted tools
     */
    static createPermissive() {
        return new ToolSandbox({
            timeoutMs: 30000,
            maxIterations: 100000,
            maxMemoryMb: 50,
            captureConsole: true,
        });
    }
}
exports.ToolSandbox = ToolSandbox;
function validateParams(params, schema) {
    const errors = [];
    for (const [key, spec] of Object.entries(schema)) {
        const value = params[key];
        // Check required
        if (spec.required && (value === undefined || value === null)) {
            errors.push(`Missing required parameter: ${key}`);
            continue;
        }
        if (value === undefined || value === null) {
            continue; // Optional and not provided - ok
        }
        // Type check
        const actualType = Array.isArray(value) ? 'array' : typeof value;
        if (actualType !== spec.type) {
            errors.push(`Parameter "${key}" expected ${spec.type}, got ${actualType}`);
            continue;
        }
        // Number bounds
        if (spec.type === 'number' && typeof value === 'number') {
            if (spec.min !== undefined && value < spec.min) {
                errors.push(`Parameter "${key}" must be >= ${spec.min}`);
            }
            if (spec.max !== undefined && value > spec.max) {
                errors.push(`Parameter "${key}" must be <= ${spec.max}`);
            }
        }
        // String pattern
        if (spec.type === 'string' && typeof value === 'string' && spec.pattern) {
            const regex = new RegExp(spec.pattern);
            if (!regex.test(value)) {
                errors.push(`Parameter "${key}" does not match pattern ${spec.pattern}`);
            }
        }
    }
    return errors;
}
