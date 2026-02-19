/**
 * UIRenderer.ts
 *
 * Renders synthesized tools as interactive HTML previews.
 * Supports multiple output formats for different contexts.
 */
import type { ToolDefinition } from './ToolSynthesizer';
export interface UIRenderOptions {
    format: 'html' | 'react' | 'vue' | 'json';
    includeStyles?: boolean;
    interactive?: boolean;
    theme?: 'light' | 'dark';
}
export interface RenderedUI {
    code: string;
    format: string;
    preview?: string;
}
/**
 * Renders synthesized tools as UI components
 */
export declare class UIRenderer {
    private defaultOptions;
    /**
     * Render a synthesized tool as HTML form
     */
    renderToolForm(tool: ToolDefinition, options?: Partial<UIRenderOptions>): RenderedUI;
    /**
     * Generate form fields from tool parameters
     */
    private generateFormFields;
    /**
     * Infer input type from JSON schema spec
     */
    private inferInputType;
    /**
     * Format parameter name as label
     */
    private formatLabel;
    /**
     * Build complete HTML form
     */
    private buildHTMLForm;
    /**
     * Generate JavaScript for form handling
     */
    private generateScript;
    /**
     * Generate input field HTML
     */
    private generateInput;
    /**
     * Generate select field HTML
     */
    private generateSelect;
    /**
     * Generate textarea field HTML
     */
    private generateTextarea;
    /**
     * Get CSS styles
     */
    private getStyles;
    /**
     * Generate preview (simplified for embedding)
     */
    private generatePreview;
    /**
     * Render tool as React component
     */
    renderAsReact(tool: ToolDefinition): RenderedUI;
    /**
     * Generate React props from tool parameters
     */
    private generateReactProps;
    /**
     * Generate React form fields
     */
    private generateReactFields;
    /**
     * Convert name to PascalCase
     */
    private toPascalCase;
    /**
     * Generate tool manifest for MCP
     */
    generateMCPManifest(tools: ToolDefinition[]): object;
}
/**
 * Create default UIRenderer instance
 */
export declare function createUIRenderer(): UIRenderer;
