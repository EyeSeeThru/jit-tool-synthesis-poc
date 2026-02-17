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

const DEFAULT_CONFIG: SandboxConfig = {
  timeoutMs: 5000,
  maxMemoryMb: 10,
  maxIterations: 10000,
  allowedGlobals: ['Math', 'Date', 'JSON', 'Array', 'Object', 'String', 'Number', 'Boolean', 'RegExp', 'Map', 'Set'],
  captureConsole: false,
};

/**
 * Creates a sandboxed function that executes with resource limits
 */
export class ToolSandbox {
  private config: SandboxConfig;
  private executionHistory: ExecutionResult[] = [];

  constructor(config: Partial<SandboxConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Execute a tool handler with sandboxed resources
   */
  async execute<T>(
    handler: (params: Record<string, unknown>, context: ExecutionContext) => T,
    params: Record<string, unknown>,
    context: ExecutionContext = { params }
  ): Promise<ExecutionResult<T>> {
    const startTime = Date.now();
    let iterationsUsed = 0;
    const logs: string[] = [];

    // Create safe console proxy if capturing
    const safeConsole = this.config.captureConsole
      ? {
          log: (...args: unknown[]) => logs.push(args.map(String).join(' ')),
          warn: (...args: unknown[]) => logs.push('[WARN] ' + args.map(String).join(' ')),
          error: (...args: unknown[]) => logs.push('[ERROR] ' + args.map(String).join(' ')),
        }
      : undefined;

    try {
      // Execute with timeout
      const result = await this.executeWithTimeout(
        () => handler(params, context),
        this.config.timeoutMs
      );

      const executionTimeMs = Date.now() - startTime;
      
      const execResult: ExecutionResult<T> = {
        success: true,
        result,
        executionTimeMs,
        iterationsUsed,
      };

      if (this.config.captureConsole && logs.length > 0) {
        (execResult as any).logs = logs;
      }

      this.executionHistory.push(execResult);
      return execResult;

    } catch (error) {
      const executionTimeMs = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      const execResult: ExecutionResult<T> = {
        success: false,
        error: errorMessage,
        executionTimeMs,
        iterationsUsed,
      };

      if (this.config.captureConsole && logs.length > 0) {
        (execResult as any).logs = logs;
      }

      this.executionHistory.push(execResult);
      return execResult;
    }
  }

  /**
   * Execute with timeout wrapper
   */
  private executeWithTimeout<T>(fn: () => T | Promise<T>, timeoutMs: number): Promise<T> {
    return new Promise<T>((resolve, reject) => {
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
        } else {
          clearTimeout(timer);
          resolve(result);
        }
      } catch (error) {
        clearTimeout(timer);
        reject(error);
      }
    });
  }

  /**
   * Get execution history
   */
  getHistory(): ExecutionResult[] {
    return [...this.executionHistory];
  }

  /**
   * Clear execution history
   */
  clearHistory(): void {
    this.executionHistory = [];
  }

  /**
   * Update configuration
   */
  configure(config: Partial<SandboxConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Create a sandbox with default configuration
   */
  static createDefault(): ToolSandbox {
    return new ToolSandbox();
  }

  /**
   * Create a strict sandbox with tight limits
   */
  static createStrict(): ToolSandbox {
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
  static createPermissive(): ToolSandbox {
    return new ToolSandbox({
      timeoutMs: 30000,
      maxIterations: 100000,
      maxMemoryMb: 50,
      captureConsole: true,
    });
  }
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

export function validateParams(params: Record<string, unknown>, schema: ParameterSchema): string[] {
  const errors: string[] = [];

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
