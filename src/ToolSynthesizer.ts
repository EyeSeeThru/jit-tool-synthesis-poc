/**
 * ToolSynthesizer - Generates tool definitions from natural language requests
 * Part of JIT Tool Synthesis POC
 */

export interface SynthesisRequest {
  capability: string;
  parameters?: Record<string, ParameterSpec>;
  uiSpec?: UISpec;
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
export class ToolSynthesizer {
  private constitution: string;

  constructor(constitution: string) {
    this.constitution = constitution;
  }

  /**
   * Synthesize a new tool from natural language request
   */
  async synthesize(request: SynthesisRequest): Promise<ToolDefinition> {
    const toolName = this.generateToolName(request.capability);
    
    return {
      name: toolName,
      description: request.capability,
      parameters: this.generateParameterSchema(request.parameters),
      handler: this.createHandler(toolName, request.capability),
      ui: request.uiSpec || { type: 'form', fields: [] },
      createdAt: new Date(),
    };
  }

  private generateToolName(capability: string): string {
    const base = capability
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    return `synthesized_${base}`;
  }

  private generateParameterSchema(params?: Record<string, ParameterSpec>): Record<string, unknown> {
    if (!params) {
      return {
        type: 'object',
        properties: {},
        required: [],
      };
    }

    const properties: Record<string, unknown> = {};
    const required: string[] = [];

    for (const [name, spec] of Object.entries(params)) {
      properties[name] = {
        type: spec.type,
        description: spec.description,
      };
      if (spec.required) {
        required.push(name);
      }
    }

    return {
      type: 'object',
      properties,
      required,
    };
  }

  private createHandler(name: string, capability: string): (params: Record<string, unknown>) => Promise<unknown> {
    // Generate actual handler based on capability type
    return async (params: Record<string, unknown>) => {
      console.log(`[${name}] Executing with params:`, params);
      
      const result = this.executeCapability(capability, params);
      
      return {
        success: true,
        tool: name,
        capability,
        result,
      };
    };
  }

  /**
   * Execute the synthesized tool's logic based on capability
   */
  private executeCapability(capability: string, params: Record<string, unknown>): unknown {
    const cap = capability.toLowerCase();
    
    // Compound interest calculation
    if (cap.includes('compound interest') || cap.includes('compound')) {
      const principal = Number(params.principal) || 0;
      const rate = Number(params.rate) || 0;
      const years = Number(params.years) || 0;
      
      // A = P(1 + r/n)^(nt) where n=12 for monthly compounding
      const n = 12;
      const r = rate / 100;
      const amount = principal * Math.pow(1 + r / n, n * years);
      const totalInterest = amount - principal;
      
      return {
        formula: 'A = P(1 + r/n)^(nt)',
        principal,
        annualRate: rate,
        years,
        compounding: 'monthly',
        finalAmount: Math.round(amount * 100) / 100,
        totalInterest: Math.round(totalInterest * 100) / 100,
        breakdown: Array.from({ length: years }, (_, i) => {
          const y = i + 1;
          const val = principal * Math.pow(1 + r / n, n * y);
          return { year: y, value: Math.round(val * 100) / 100 };
        }),
      };
    }
    
    // Simple interest calculation
    if (cap.includes('simple interest')) {
      const principal = Number(params.principal) || 0;
      const rate = Number(params.rate) || 0;
      const years = Number(params.years) || 0;
      
      const interest = principal * rate / 100 * years;
      const total = principal + interest;
      
      return {
        formula: 'I = P × r × t',
        principal,
        annualRate: rate,
        years,
        interest: Math.round(interest * 100) / 100,
        totalAmount: Math.round(total * 100) / 100,
      };
    }
    
    // ROI calculation
    if (cap.includes('roi') || cap.includes('return on investment')) {
      const initial = Number(params.initial) || Number(params.principal) || 0;
      const final = Number(params.final) || Number(params.return) || 0;
      
      const roi = ((final - initial) / initial) * 100;
      
      return {
        formula: 'ROI = (Final - Initial) / Initial × 100',
        initialInvestment: initial,
        finalValue: final,
        roi: Math.round(roi * 100) / 100,
        isProfitable: roi > 0,
      };
    }
    
    // Default: return params as result
    return { message: 'Generic tool executed', params };
  }
}
