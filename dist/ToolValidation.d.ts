/**
 * ToolValidation - Schema-based validation for tool parameters and outputs
 */
import { ToolDefinition } from './ToolSynthesizer';
import { ToolExecutionResult } from './ToolHooks';
export interface ToolParameterSchema {
    required?: string[];
    properties: Record<string, SchemaField>;
}
export interface ValidationRule {
    type: 'required' | 'type' | 'range' | 'enum' | 'pattern' | 'custom';
    field: string;
    message?: string;
    params?: unknown;
    validator?: (value: unknown) => boolean;
}
export interface ValidationError {
    field: string;
    message: string;
    value?: unknown;
}
export interface ValidationResult {
    valid: boolean;
    errors: ValidationError[];
    warnings: string[];
}
export interface SchemaField {
    type: 'string' | 'number' | 'boolean' | 'array' | 'object';
    required?: boolean;
    min?: number;
    max?: number;
    pattern?: string;
    enum?: unknown[];
    items?: SchemaField;
    properties?: Record<string, SchemaField>;
    default?: unknown;
    description?: string;
}
export declare class ToolValidator {
    private rules;
    /**
     * Add validation rule
     */
    addRule(rule: ValidationRule): this;
    /**
     * Validate parameters against tool definition schema
     */
    validateParams(params: Record<string, unknown>, schema: ToolParameterSchema): ValidationResult;
    /**
     * Validate tool output
     */
    validateOutput(result: ToolExecutionResult): ValidationResult;
    /**
     * Validate tool definition structure
     */
    validateDefinition(tool: ToolDefinition): ValidationResult;
    /**
     * Apply custom rules
     */
    validateCustom(params: Record<string, unknown>): ValidationResult;
    /**
     * Create validator from tool definition
     */
    static fromToolDefinition(tool: ToolDefinition): ToolValidator;
    /**
     * Common validation factories
     */
    static required(field: string, message?: string): ValidationRule;
    static type(field: string, expectedType: string, message?: string): ValidationRule;
    static range(field: string, min: number, max: number, message?: string): ValidationRule;
    static enum(field: string, values: unknown[], message?: string): ValidationRule;
    static pattern(field: string, regex: string, message?: string): ValidationRule;
    static custom(field: string, validator: (value: unknown) => boolean, message?: string): ValidationRule;
}
/**
 * Validate and sanitize input parameters
 */
export declare function sanitizeParams(params: Record<string, unknown>, schema: ToolParameterSchema): Record<string, unknown>;
/**
 * Create validator with common financial tool rules
 */
export declare function createFinancialValidator(): ToolValidator;
