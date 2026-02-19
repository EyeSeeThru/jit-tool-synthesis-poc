/**
 * ToolSandbox - Security sandbox for safely executing synthesized tools
 *
 * Provides resource limits, timeout enforcement, and safe execution
 * context for dynamically generated tools.
 */
export interface SandboxConfig {
    /** Maximum execution time in milliseconds */
    timeoutMs: number;
    /** Maximum memory allocations (approximate) */
    maxMemoryMb?: number;
    /** Maximum iterations for loops */
    maxIterations?: number;
    /** Allowed API/modules (empty = none) */
    allowedGlobals?: string[];
    /** Whether to capture console output */
    captureConsole?: boolean;
}
export interface ExecutionResult<T = unknown> {
    success: boolean;
    result?: T;
    error?: string;
    executionTimeMs: number;
    iterationsUsed?: number;
}
export interface ExecutionContext {
    params: Record<string, unknown>;
    userId?: string;
    sessionId?: string;
    metadata?: Record<string, unknown>;
}
/**
 * Creates a sandboxed function that executes with resource limits
 */
export declare class ToolSandbox {
    private config;
    private executionHistory;
    constructor(config?: Partial<SandboxConfig>);
    /**
     * Execute a tool handler with sandboxed resources
     */
    execute<T>(handler: (params: Record<string, unknown>, context: ExecutionContext) => T, params: Record<string, unknown>, context?: ExecutionContext): Promise<ExecutionResult<T>>;
    /**
     * Execute with timeout wrapper
     */
    private executeWithTimeout;
    /**
     * Get execution history
     */
    getHistory(): ExecutionResult[];
    /**
     * Clear execution history
     */
    clearHistory(): void;
    /**
     * Update configuration
     */
    configure(config: Partial<SandboxConfig>): void;
    /**
     * Create a sandbox with default configuration
     */
    static createDefault(): ToolSandbox;
    /**
     * Create a strict sandbox with tight limits
     */
    static createStrict(): ToolSandbox;
    /**
     * Create a permissive sandbox for trusted tools
     */
    static createPermissive(): ToolSandbox;
}
/**
 * Validate tool parameters against a schema
 */
export interface ParameterSchema {
    [key: string]: {
        type: 'string' | 'number' | 'boolean' | 'object' | 'array';
        required?: boolean;
        min?: number;
        max?: number;
        pattern?: string;
    };
}
export declare function validateParams(params: Record<string, unknown>, schema: ParameterSchema): string[];
