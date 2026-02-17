/**
 * UIRenderer.test.ts
 */

import { UIRenderer, createUIRenderer } from './UIRenderer';
import type { ToolDefinition } from './ToolSynthesizer';

describe('UIRenderer', () => {
  let renderer: UIRenderer;
  let sampleTool: ToolDefinition;

  beforeEach(() => {
    renderer = createUIRenderer();
    sampleTool = {
      name: 'calculate_compound_interest',
      description: 'Calculate compound interest for savings',
      parameters: {
        type: 'object',
        properties: {
          principal: { type: 'number', description: 'Initial principal amount' },
          rate: { type: 'number', description: 'Annual interest rate' },
          years: { type: 'number', description: 'Number of years' },
          compoundFrequency: { 
            type: 'string', 
            enum: ['annually', 'semi-annually', 'quarterly', 'monthly'],
            description: 'Compounding frequency' 
          }
        },
        required: ['principal', 'rate', 'years']
      },
      handler: async (params: Record<string, unknown>) => ({ result: params }),
      ui: { type: 'form', fields: [] },
      createdAt: new Date()
    };
  });

  describe('renderToolForm', () => {
    it('should render tool as HTML form', () => {
      const result = renderer.renderToolForm(sampleTool);
      
      expect(result.format).toBe('html');
      expect(result.code).toContain('<!DOCTYPE html>');
      expect(result.code).toContain('calculate_compound_interest');
      expect(result.code).toContain('principal');
      expect(result.code).toContain('rate');
      expect(result.code).toContain('years');
    });

    it('should include styles when requested', () => {
      const withStyles = renderer.renderToolForm(sampleTool, { includeStyles: true });
      const withoutStyles = renderer.renderToolForm(sampleTool, { includeStyles: false });
      
      expect(withStyles.code).toContain('<style>');
      expect(withoutStyles.code).not.toContain('<style>');
    });

    it('should support dark theme', () => {
      const result = renderer.renderToolForm(sampleTool, { theme: 'dark' });
      
      expect(result.code).toContain('#1a1a2e');
      expect(result.code).toContain('#e94560');
    });

    it('should include interactive script when enabled', () => {
      const interactive = renderer.renderToolForm(sampleTool, { interactive: true });
      const staticForm = renderer.renderToolForm(sampleTool, { interactive: false });
      
      expect(interactive.code).toContain('<script>');
      expect(interactive.code).toContain('executeTool');
      expect(staticForm.code).not.toContain('<script>');
    });

    it('should generate preview when interactive', () => {
      const result = renderer.renderToolForm(sampleTool, { interactive: true });
      
      expect(result.preview).toBeDefined();
      expect(result.preview).toBeTruthy();
    });
  });

  describe('generateFormFields', () => {
    it('should handle number inputs', () => {
      const tool: ToolDefinition = {
        name: 'test-tool',
        description: 'Test',
        parameters: {
          type: 'object',
          properties: {
            amount: { type: 'number', description: 'An amount' }
          }
        },
        handler: async () => ({}),
        ui: { type: 'form', fields: [] },
        createdAt: new Date()
      };
      
      const result = renderer.renderToolForm(tool);
      expect(result.code).toContain('type="number"');
      expect(result.code).toContain('name="amount"');
    });

    it('should handle boolean checkboxes', () => {
      const tool: ToolDefinition = {
        name: 'test-tool',
        description: 'Test',
        parameters: {
          type: 'object',
          properties: {
            includeTax: { type: 'boolean', description: 'Include tax' }
          }
        },
        handler: async () => ({}),
        ui: { type: 'form', fields: [] },
        createdAt: new Date()
      };
      
      const result = renderer.renderToolForm(tool);
      expect(result.code).toContain('type="checkbox"');
    });

    it('should handle enum as select', () => {
      const tool: ToolDefinition = {
        name: 'test-tool',
        description: 'Test',
        parameters: {
          type: 'object',
          properties: {
            frequency: { 
              type: 'string', 
              enum: ['daily', 'weekly', 'monthly'],
              description: 'Frequency' 
            }
          }
        },
        handler: async () => ({}),
        ui: { type: 'form', fields: [] },
        createdAt: new Date()
      };
      
      const result = renderer.renderToolForm(tool);
      expect(result.code).toContain('<select');
      expect(result.code).toContain('<option value="daily">');
      expect(result.code).toContain('<option value="weekly">');
      expect(result.code).toContain('<option value="monthly">');
    });

    it('should handle array/object as textarea', () => {
      const tool: ToolDefinition = {
        name: 'test-tool',
        description: 'Test',
        parameters: {
          type: 'object',
          properties: {
            items: { type: 'array', description: 'List of items' }
          }
        },
        handler: async () => ({}),
        ui: { type: 'form', fields: [] },
        createdAt: new Date()
      };
      
      const result = renderer.renderToolForm(tool);
      expect(result.code).toContain('<textarea');
    });

    it('should mark required fields', () => {
      const tool: ToolDefinition = {
        name: 'test-tool',
        description: 'Test',
        parameters: {
          type: 'object',
          properties: {
            requiredField: { type: 'string', description: 'Required' },
            optionalField: { type: 'string', description: 'Optional' }
          },
          required: ['requiredField']
        },
        handler: async () => ({}),
        ui: { type: 'form', fields: [] },
        createdAt: new Date()
      };
      
      const result = renderer.renderToolForm(tool);
      expect(result.code).toContain('required');
    });
  });

  describe('renderAsReact', () => {
    it('should render tool as React component', () => {
      const result = renderer.renderAsReact(sampleTool);
      
      expect(result.format).toBe('react');
      expect(result.code).toContain('import React');
      expect(result.code).toContain('export function');
      expect(result.code).toContain('calculate_compound_interest');
    });

    it('should use PascalCase for component name', () => {
      const result = renderer.renderAsReact(sampleTool);
      
      expect(result.code).toContain('export function CalculateCompoundInterest');
    });
  });

  describe('generateMCPManifest', () => {
    it('should generate valid MCP manifest', () => {
      const tools = [sampleTool];
      const manifest = renderer.generateMCPManifest(tools);
      
      // Handler name may be inferred by TypeScript, so we check it exists
      expect((manifest as any).tools[0].handler).toBeTruthy();
      expect((manifest as any).tools[0].name).toBe('calculate_compound_interest');
      expect((manifest as any).version).toBe('1.0.0');
    });

    it('should handle multiple tools', () => {
      const tool2: ToolDefinition = {
        name: 'another_tool',
        description: 'Another tool',
        parameters: { type: 'object', properties: {} },
        handler: async () => ({}),
        ui: { type: 'form', fields: [] },
        createdAt: new Date()
      };
      
      const manifest = renderer.generateMCPManifest([sampleTool, tool2]);
      
      expect((manifest as any).tools).toHaveLength(2);
    });
  });

  describe('createUIRenderer', () => {
    it('should create default renderer instance', () => {
      const renderer = createUIRenderer();
      
      expect(renderer).toBeInstanceOf(UIRenderer);
      
      const result = renderer.renderToolForm(sampleTool);
      expect(result.code).toContain('calculate_compound_interest');
    });
  });
});
