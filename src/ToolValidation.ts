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

export class ToolValidator {
  private rules: ValidationRule[] = [];

  /**
   * Add validation rule
   */
  addRule(rule: ValidationRule): this {
    this.rules.push(rule);
    return this;
  }

  /**
   * Validate parameters against tool definition schema
   */
  validateParams(
    params: Record<string, unknown>,
    schema: ToolParameterSchema
  ): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: string[] = [];

    // Check required parameters
    if (schema.required) {
      for (const field of schema.required) {
        if (!(field in params) || params[field] === undefined || params[field] === null) {
          errors.push({
            field,
            message: `Required parameter '${field}' is missing`,
            value: params[field]
          });
        }
      }
    }

    // Validate each parameter
    if (schema.properties) {
      for (const [field, value] of Object.entries(params)) {
        const fieldSchema = schema.properties[field];
        
        if (!fieldSchema) {
          warnings.push(`Unknown parameter '${field}' - may be ignored`);
          continue;
        }

        // Type validation
        const actualType = Array.isArray(value) ? 'array' : typeof value;
        if (fieldSchema.type && actualType !== fieldSchema.type) {
          errors.push({
            field,
            message: `Expected ${fieldSchema.type}, got ${actualType}`,
            value
          });
          continue;
        }

        // Number range validation
        if (fieldSchema.type === 'number' && typeof value === 'number') {
          if (fieldSchema.min !== undefined && value < fieldSchema.min) {
            errors.push({
              field,
              message: `Value ${value} is below minimum ${fieldSchema.min}`,
              value
            });
          }
          if (fieldSchema.max !== undefined && value > fieldSchema.max) {
            errors.push({
              field,
              message: `Value ${value} exceeds maximum ${fieldSchema.max}`,
              value
            });
          }
        }

        // String pattern validation
        if (fieldSchema.type === 'string' && typeof value === 'string' && fieldSchema.pattern) {
          const regex = new RegExp(fieldSchema.pattern);
          if (!regex.test(value)) {
            errors.push({
              field,
              message: `Value does not match pattern ${fieldSchema.pattern}`,
              value
            });
          }
        }

        // Enum validation
        if (fieldSchema.enum && !fieldSchema.enum.includes(value)) {
          errors.push({
            field,
            message: `Value must be one of: ${fieldSchema.enum.join(', ')}`,
            value
          });
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Validate tool output
   */
  validateOutput(result: ToolExecutionResult): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: string[] = [];

    if (!result.success && (!result.error || !result.error.length)) {
      errors.push({
        field: 'result',
        message: 'Failed tool execution must have error message',
        value: result
      });
    }

    if (result.success && result.error && result.error.length > 0) {
      warnings.push('Tool marked successful but has error message');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Validate tool definition structure
   */
  validateDefinition(tool: ToolDefinition): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: string[] = [];

    if (!tool.name || typeof tool.name !== 'string') {
      errors.push({ field: 'name', message: 'Tool name is required and must be a string' });
    }

    if (!tool.handler || typeof tool.handler !== 'function') {
      errors.push({ field: 'handler', message: 'Tool handler function is required' });
    }

    if (!tool.description || typeof tool.description !== 'string') {
      warnings.push('Tool description is recommended for better UX');
    }

    // Validate parameter schema
    if (tool.parameters?.properties) {
      for (const [field, schema] of Object.entries(tool.parameters.properties)) {
        if (!schema.type) {
          warnings.push(`Parameter '${field}' should have explicit type`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Apply custom rules
   */
  validateCustom(params: Record<string, unknown>): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: string[] = [];

    for (const rule of this.rules) {
      const value = params[rule.field];
      
      switch (rule.type) {
        case 'required':
          if (value === undefined || value === null) {
            errors.push({
              field: rule.field,
              message: rule.message ?? `Field ${rule.field} is required`,
              value
            });
          }
          break;
          
        case 'type':
          if (value !== undefined && typeof value !== rule.params) {
            errors.push({
              field: rule.field,
              message: rule.message ?? `Field ${rule.field} must be of type ${rule.params}`,
              value
            });
          }
          break;
          
        case 'custom':
          if (rule.validator && !rule.validator(value)) {
            errors.push({
              field: rule.field,
              message: rule.message ?? `Field ${rule.field} failed validation`,
              value
            });
          }
          break;
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Create validator from tool definition
   */
  static fromToolDefinition(tool: ToolDefinition): ToolValidator {
    const validator = new ToolValidator();
    
    const params = tool.parameters as unknown as ToolParameterSchema;
    if (params?.required) {
      for (const field of params.required) {
        validator.addRule({
          type: 'required',
          field,
          message: `Required parameter '${field}' is missing`
        });
      }
    }

    return validator;
  }

  /**
   * Common validation factories
   */
  static required(field: string, message?: string): ValidationRule {
    return { type: 'required', field, message };
  }

  static type(field: string, expectedType: string, message?: string): ValidationRule {
    return { type: 'type', field, params: expectedType, message };
  }

  static range(field: string, min: number, max: number, message?: string): ValidationRule {
    return { 
      type: 'range', 
      field, 
      params: { min, max },
      message: message ?? `Field ${field} must be between ${min} and ${max}`
    };
  }

  static enum(field: string, values: unknown[], message?: string): ValidationRule {
    return { 
      type: 'enum', 
      field, 
      params: values,
      message: message ?? `Field ${field} must be one of: ${values.join(', ')}`
    };
  }

  static pattern(field: string, regex: string, message?: string): ValidationRule {
    return { 
      type: 'pattern', 
      field, 
      params: regex,
      message: message ?? `Field ${field} does not match required pattern`
    };
  }

  static custom(
    field: string, 
    validator: (value: unknown) => boolean, 
    message?: string
  ): ValidationRule {
    return { type: 'custom', field, validator, message };
  }
}

/**
 * Validate and sanitize input parameters
 */
export function sanitizeParams(
  params: Record<string, unknown>,
  schema: ToolParameterSchema
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};

  if (!schema.properties) return sanitized;

  for (const [field, fieldSchema] of Object.entries(schema.properties)) {
    const value = params[field];
    
    if (value === undefined || value === null) {
      if (fieldSchema.default !== undefined) {
        sanitized[field] = fieldSchema.default;
      }
      continue;
    }

    // Type coercion for numbers
    if (fieldSchema.type === 'number' && typeof value === 'string') {
      const num = parseFloat(value);
      sanitized[field] = isNaN(num) ? value : num;
    } else {
      sanitized[field] = value;
    }
  }

  return sanitized;
}

/**
 * Create validator with common financial tool rules
 */
export function createFinancialValidator(): ToolValidator {
  return new ToolValidator()
    .addRule(ToolValidator.range('principal', 0, 100000000))
    .addRule(ToolValidator.range('rate', 0, 100))
    .addRule(ToolValidator.range('years', 0, 100))
    .addRule(ToolValidator.range('monthlyPayment', 0, 1000000));
}
