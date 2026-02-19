/**
 * Tool Templates Library
 * Pre-built templates for common tool synthesis scenarios
 */
import { ToolDefinition } from './ToolSynthesizer';
/**
 * Template parameters for tool generation
 */
export interface ToolTemplateParams {
    name: string;
    description?: string;
    category?: 'financial' | 'data' | 'utility' | 'conversion' | 'analysis';
}
/**
 * Pre-built tool templates
 */
export declare class ToolTemplates {
    /**
     * Create a compound interest calculator tool
     */
    static compoundInterest(params: ToolTemplateParams): ToolDefinition;
    /**
     * Create a simple interest calculator tool
     */
    static simpleInterest(params: ToolTemplateParams): ToolDefinition;
    /**
     * Create a mortgage calculator tool
     */
    static mortgageCalculator(params: ToolTemplateParams): ToolDefinition;
    /**
     * Create a unit converter tool
     */
    static unitConverter(params: ToolTemplateParams & {
        conversions?: Record<string, string>;
    }): ToolDefinition;
    /**
     * Create a data analysis tool (basic stats)
     */
    static dataAnalyzer(params: ToolTemplateParams): ToolDefinition;
    /**
     * Create a text processing tool
     */
    static textProcessor(params: ToolTemplateParams & {
        operations?: string[];
    }): ToolDefinition;
    /**
     * Get all available templates
     */
    static getAvailableTemplates(): {
        name: string;
        category: string;
        description: string;
    }[];
    /**
     * Create a tip calculator tool
     */
    static tipCalculator(params: ToolTemplateParams): ToolDefinition;
    /**
     * Create a date calculator tool
     */
    static dateCalculator(params: ToolTemplateParams): ToolDefinition;
    /**
     * Create tool from template name (includes new templates)
     */
    static createFromTemplate(templateName: string, params: ToolTemplateParams): ToolDefinition | null;
}
export default ToolTemplates;
