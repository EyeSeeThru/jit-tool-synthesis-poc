/**
 * ToolComposer - Combines multiple tools for complex workflows
 * Part of JIT Tool Synthesis POC
 */
import { ToolDefinition } from './ToolSynthesizer';
export interface CompositionResult {
    name: string;
    description: string;
    tools: ToolDefinition[];
    pipeline: string[];
    outputSchema: Record<string, unknown>;
}
/**
 * Composes multiple synthesized tools into a single workflow
 */
export declare class ToolComposer {
    /**
     * Create a composed tool from multiple tool definitions
     */
    static compose(name: string, description: string, tools: ToolDefinition[], pipeline?: string[]): ToolDefinition;
    /**
     * Extract parameters relevant to a specific tool from context
     */
    private static extractRelevantParams;
    /**
     * Merge parameter schemas from multiple tools
     */
    private static mergeParameters;
    /**
     * Create a parallel execution handler for independent tools
     */
    static parallel(name: string, description: string, tools: ToolDefinition[]): ToolDefinition;
}
/**
 * InferenceEngine - Extracts parameters from natural language
 * Part of JIT Tool Synthesis POC
 */
export interface InferredParam {
    name: string;
    value: unknown;
    confidence: number;
    source: string;
}
export interface InferenceResult {
    parameters: Record<string, InferredParam>;
    missing: string[];
    suggestions: string[];
}
/**
 * Infers parameters and values from natural language requests
 */
export declare class InferenceEngine {
    private patterns;
    constructor();
    private initializePatterns;
    /**
     * Infer parameters from a natural language request
     */
    infer(request: string, requiredParams?: string[]): InferenceResult;
    /**
     * Get suggestion text for missing parameter
     */
    private getSuggestion;
    /**
     * Add custom inference pattern
     */
    addPattern(pattern: RegExp, param: string, type: string, transform?: (m: string) => unknown): void;
}
/**
 * SmartDefaults - Suggests reasonable defaults based on context
 */
export declare class SmartDefaults {
    private defaults;
    constructor();
    private initializeDefaults;
    /**
     * Get default value for a parameter based on context
     */
    getDefault(category: string, param: string): {
        value: unknown;
        reason: string;
    } | null;
    /**
     * Apply defaults to parameters
     */
    applyDefaults(params: Record<string, unknown>, category: string, required: string[]): {
        params: Record<string, unknown>;
        applied: string[];
    };
}
