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
export class ToolComposer {
  /**
   * Create a composed tool from multiple tool definitions
   */
  static compose(
    name: string,
    description: string,
    tools: ToolDefinition[],
    pipeline: string[] = []
  ): ToolDefinition {
    const orderedPipeline = pipeline.length > 0 
      ? pipeline 
      : tools.map(t => t.name);

    // Create a combined handler that runs tools in sequence
    const composedHandler = async (params: Record<string, unknown>): Promise<unknown> => {
      const results: Record<string, unknown> = {};
      let context = { ...params };

      for (const toolName of orderedPipeline) {
        const tool = tools.find(t => t.name === toolName);
        if (!tool) continue;

        console.log(`[ToolComposer] Executing: ${toolName}`);
        
        // Extract relevant params for this tool
        const toolParams = this.extractRelevantParams(context, tool);
        const result = await tool.handler(toolParams);
        
        // Merge result into context for next tool
        if (result && typeof result === 'object') {
          Object.assign(context, { 
            [toolName]: result,
            // Also flatten key results for easy access
            lastResult: result
          });
        }
        results[toolName] = result;
      }

      return {
        success: true,
        composed: true,
        pipeline: orderedPipeline,
        results,
        finalOutput: context.lastResult,
      };
    };

    return {
      name: `composed_${name}`,
      description,
      parameters: this.mergeParameters(tools),
      handler: composedHandler,
      ui: { type: 'dashboard', fields: orderedPipeline },
      createdAt: new Date(),
    };
  }

  /**
   * Extract parameters relevant to a specific tool from context
   */
  private static extractRelevantParams(
    context: Record<string, unknown>,
    tool: ToolDefinition
  ): Record<string, unknown> {
    const toolParams: Record<string, unknown> = {};
    const paramProps = tool.parameters?.properties || {};
    
    for (const paramName of Object.keys(paramProps)) {
      if (context[paramName] !== undefined) {
        toolParams[paramName] = context[paramName];
      }
    }

    return toolParams;
  }

  /**
   * Merge parameter schemas from multiple tools
   */
  private static mergeParameters(tools: ToolDefinition[]): Record<string, unknown> {
    const allProperties: Record<string, unknown> = {};
    const allRequired: string[] = [];

    for (const tool of tools) {
      const props = (tool.parameters?.properties as Record<string, unknown>) || {};
      for (const [name, spec] of Object.entries(props)) {
        if (!allProperties[name]) {
          allProperties[name] = spec;
        }
      }
      const required = (tool.parameters?.required as string[]) || [];
      for (const req of required) {
        if (!allRequired.includes(req)) {
          allRequired.push(req);
        }
      }
    }

    return {
      type: 'object',
      properties: allProperties,
      required: allRequired,
    };
  }

  /**
   * Create a parallel execution handler for independent tools
   */
  static parallel(
    name: string,
    description: string,
    tools: ToolDefinition[]
  ): ToolDefinition {
    const parallelHandler = async (params: Record<string, unknown>): Promise<unknown> => {
      const results = await Promise.all(
        tools.map(async (tool) => {
          const toolParams = this.extractRelevantParams(params, tool);
          return { tool: tool.name, result: await tool.handler(toolParams) };
        })
      );

      return {
        success: true,
        parallel: true,
        tools: tools.map(t => t.name),
        results: results.reduce((acc, r) => ({ ...acc, [r.tool]: r.result }), {}),
      };
    };

    return {
      name: `parallel_${name}`,
      description,
      parameters: this.mergeParameters(tools),
      handler: parallelHandler,
      ui: { type: 'dashboard', fields: tools.map(t => t.name) },
      createdAt: new Date(),
    };
  }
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
export class InferenceEngine {
  private patterns: Map<RegExp, { param: string; type: string; transform?: (m: string) => unknown }>;

  constructor() {
    this.patterns = new Map();
    this.initializePatterns();
  }

  private initializePatterns(): void {
    // Money/financial patterns
    this.patterns.set(/\$?(\d+(?:,\d{3})*(?:\.\d{2})?)\s*(?:dollars?)?/gi, {
      param: 'amount',
      type: 'number',
      transform: (m) => parseFloat(m.replace(/[$,]/g, '')),
    });
    
    this.patterns.set(/(\d+(?:\.\d+)?)\s*%/gi, {
      param: 'rate',
      type: 'number',
      transform: (m) => parseFloat(m.replace('%', '')),
    });

    this.patterns.set(/(\d+)\s*years?/gi, {
      param: 'years',
      type: 'number',
      transform: (m) => parseInt(m, 10),
    });

    this.patterns.set(/(\d+)\s*months?/gi, {
      param: 'months',
      type: 'number',
      transform: (m) => parseInt(m, 10),
    });

    this.patterns.set(/(\d+)-year/gi, {
      param: 'years',
      type: 'number',
      transform: (m) => parseInt(m, 10),
    });

    // Principal/initial patterns
    this.patterns.set(/(?:initial|starting|principal|begin|initial investment)\s*\$?(\d+(?:,\d{3})*(?:\.\d{2})?)/gi, {
      param: 'principal',
      type: 'number',
      transform: (m) => parseFloat(m.replace(/[$,]/g, '').replace(/initial|starting|principal|begin|initial investment/gi, '')),
    });

    // Monthly contribution
    this.patterns.set(/(?:monthly|per month|each month|\/month)\s*\$?(\d+(?:,\d{3})*(?:\.\d{2})?)/gi, {
      param: 'monthlyContribution',
      type: 'number',
      transform: (m) => parseFloat(m.replace(/[$,]/g, '').replace(/monthly|per month|each month|\/month/gi, '')),
    });

    // Loan amount
    this.patterns.set(/(?:loan|mortgage|borrow|home price|house)\s*(?:of)?\s*\$?(\d+(?:,\d{3})*(?:\.\d{2})?)/gi, {
      param: 'principal',
      type: 'number',
      transform: (m) => parseFloat(m.replace(/[$,]/g, '').replace(/loan|mortgage|borrow|home price|house/gi, '')),
    });

    // Term length
    this.patterns.set(/(?:term|duration|for)\s*(\d+)\s*(?:years?|months?)/gi, {
      param: 'term',
      type: 'string',
      transform: (m) => m,
    });
  }

  /**
   * Infer parameters from a natural language request
   */
  infer(request: string, requiredParams: string[] = []): InferenceResult {
    const parameters: Record<string, InferredParam> = {};
    const missing: string[] = [];
    const suggestions: string[] = [];

    // Ensure requiredParams is iterable
    const required = Array.isArray(requiredParams) ? requiredParams : [];

    // Extract values using patterns
    for (const [pattern, config] of this.patterns.entries()) {
      const matches = [...request.matchAll(pattern)];
      
      for (const match of matches) {
        const value = config.transform 
          ? config.transform(match[0]) 
          : match[1];
        
        const existing = parameters[config.param];
        if (!existing || existing.confidence < 0.8) {
          parameters[config.param] = {
            name: config.param,
            value,
            confidence: 0.9,
            source: match[0],
          };
        }
      }
    }

    // Check for missing required parameters
    for (const req of required) {
      if (!parameters[req]) {
        missing.push(req);
        suggestions.push(this.getSuggestion(req, request));
      }
    }

    return { parameters, missing, suggestions };
  }

  /**
   * Get suggestion text for missing parameter
   */
  private getSuggestion(param: string, request: string): string {
    const suggestions: Record<string, string> = {
      principal: 'Include an amount (e.g., "$10,000" or "10000 dollars")',
      rate: 'Include a rate (e.g., "5%" or "5 percent")',
      years: 'Include a time period (e.g., "10 years")',
      months: 'Include months (e.g., "24 months")',
      monthlyContribution: 'Include monthly amount (e.g., "$500 per month")',
      amount: 'Include a dollar amount',
    };
    return suggestions[param] || `Please provide ${param}`;
  }

  /**
   * Add custom inference pattern
   */
  addPattern(
    pattern: RegExp,
    param: string,
    type: string,
    transform?: (m: string) => unknown
  ): void {
    this.patterns.set(pattern, { param, type, transform });
  }
}

/**
 * SmartDefaults - Suggests reasonable defaults based on context
 */
export class SmartDefaults {
  private defaults: Map<string, Map<string, { value: unknown; reason: string }>>;

  constructor() {
    this.defaults = new Map();
    this.initializeDefaults();
  }

  private initializeDefaults(): void {
    // Financial defaults
    const financial = new Map<string, { value: unknown; reason: string }>();
    financial.set('rate', { value: 5, reason: 'Common savings rate' });
    financial.set('years', { value: 10, reason: 'Standard investment period' });
    financial.set('months', { value: 12, reason: 'One year' });
    this.defaults.set('financial', financial);

    // Mortgage defaults
    const mortgage = new Map<string, { value: unknown; reason: string }>();
    mortgage.set('rate', { value: 6.5, reason: 'Typical mortgage rate' });
    mortgage.set('years', { value: 30, reason: 'Standard 30-year mortgage' });
    mortgage.set('downPayment', { value: 20, reason: 'Standard 20% down' });
    this.defaults.set('mortgage', mortgage);
  }

  /**
   * Get default value for a parameter based on context
   */
  getDefault(category: string, param: string): { value: unknown; reason: string } | null {
    const categoryDefaults = this.defaults.get(category);
    if (!categoryDefaults) return null;
    return categoryDefaults.get(param) || null;
  }

  /**
   * Apply defaults to parameters
   */
  applyDefaults(
    params: Record<string, unknown>,
    category: string,
    required: string[]
  ): { params: Record<string, unknown>; applied: string[] } {
    const applied: string[] = [];
    const categoryDefaults = this.defaults.get(category);

    if (!categoryDefaults) {
      return { params, applied };
    }

    for (const reqParam of required) {
      if (params[reqParam] === undefined && categoryDefaults.has(reqParam)) {
        const defaultValue = categoryDefaults.get(reqParam)!;
        params[reqParam] = defaultValue.value;
        applied.push(`${reqParam}=${defaultValue.value} (${defaultValue.reason})`);
      }
    }

    return { params, applied };
  }
}
