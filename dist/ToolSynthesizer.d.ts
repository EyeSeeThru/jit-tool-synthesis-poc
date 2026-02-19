/**
 * ToolSynthesizer - Generates tool definitions from natural language requests
 * Part of JIT Tool Synthesis POC
 */
export interface SynthesisRequest {
    capability: string;
    parameters?: Record<string, ParameterSpec>;
    uiSpec?: UISpec;
    userId?: string;
    sessionId?: string;
    approver?: string;
}
export interface ParameterSpec {
    type: string;
    description: string;
    required: boolean;
}
export interface UISpec {
    type: 'form' | 'chat' | 'dashboard' | 'modal';
    fields: string[];
}
export interface ToolDefinition {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
    handler: (params: Record<string, unknown>) => Promise<unknown>;
    ui: UISpec;
    createdAt: Date;
}
/**
 * Generates tool definitions based on capability requests
 */
export declare class ToolSynthesizer {
    private constitution;
    constructor(constitution: string);
    /**
     * Synthesize a new tool from natural language request
     */
    synthesize(request: SynthesisRequest): Promise<ToolDefinition>;
    private generateToolName;
    private generateParameterSchema;
    private createHandler;
    /**
     * Execute the synthesized tool's logic based on capability
     */
    private executeCapability;
}
