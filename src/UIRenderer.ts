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
export class UIRenderer {
  private defaultOptions: UIRenderOptions = {
    format: 'html',
    includeStyles: true,
    interactive: true,
    theme: 'light'
  };

  /**
   * Render a synthesized tool as HTML form
   */
  renderToolForm(tool: ToolDefinition, options?: Partial<UIRenderOptions>): RenderedUI {
    const opts = { ...this.defaultOptions, ...options };
    
    const fields = this.generateFormFields(tool);
    const styles = opts.includeStyles ? this.getStyles( (opts.theme || 'light')) : '';
    
    const html = this.buildHTMLForm(tool, fields, styles,  (opts.interactive ?? true));
    
    return {
      code: html,
      format: 'html',
      preview:  (opts.interactive ?? true) ? this.generatePreview(html) : undefined
    };
  }

  /**
   * Generate form fields from tool parameters
   */
  private generateFormFields(tool: ToolDefinition): string {
    const params = tool.parameters?.properties as Record<string, any> || {};
    const required: string[] = (tool.parameters?.required as string[]) || [];
    
    return Object.entries(params).map(([name, spec]: [string, any]) => {
      const isRequired = required.includes(name);
      const label = this.formatLabel(name);
      const placeholder = spec.description || `Enter ${name}`;
      const inputType = this.inferInputType(spec);
      
      if (inputType === 'select' && spec.enum) {
        return this.generateSelect(name, label, placeholder, spec.enum, isRequired);
      }
      
      if (inputType === 'textarea') {
        return this.generateTextarea(name, label, placeholder, isRequired);
      }
      
      return this.generateInput(name, label, placeholder, inputType, isRequired);
    }).join('\n');
  }

  /**
   * Infer input type from JSON schema spec
   */
  private inferInputType(spec?: { type?: string; enum?: string[] }): string {
    if (spec?.enum && spec.enum.length > 0) {
      return 'select';
    }
    switch (spec?.type) {
      case 'integer':
      case 'number':
        return 'number';
      case 'boolean':
        return 'checkbox';
      case 'array':
      case 'object':
        return 'textarea';
      default:
        return 'text';
    }
  }

  /**
   * Format parameter name as label
   */
  private formatLabel(name: string): string {
    return name
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
  }

  /**
   * Build complete HTML form
   */
  private buildHTMLForm(tool: ToolDefinition, fields: string, styles: string, interactive: boolean): string {
    const title = tool.description || tool.name.replace(/_/g, ' ');
    const submitText = tool.handler?.name ? `Run ${tool.handler.name}` : 'Execute';
    
    let script = '';
    if (interactive) {
      script = this.generateScript(tool);
    }
    
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  ${styles}
</head>
<body>
  <div class="tool-container">
    <header class="tool-header">
      <h1>${title}</h1>
      <p class="tool-description">${tool.description || 'A dynamically synthesized tool'}</p>
    </header>
    
    <form id="tool-form" class="tool-form">
      ${fields}
      
      <div class="form-actions">
        <button type="submit" class="btn-primary">${submitText}</button>
        <button type="reset" class="btn-secondary">Reset</button>
      </div>
    </form>
    
    <div id="result" class="result-container" style="display: none;">
      <h3>Result</h3>
      <pre id="result-output"></pre>
    </div>
  </div>
  
  ${script}
</body>
</html>`;
  }

  /**
   * Generate JavaScript for form handling
   */
  private generateScript(tool: ToolDefinition): string {
    return `<script>
document.getElementById('tool-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const formData = new FormData(e.target);
  const params = Object.fromEntries(formData);
  
  // Convert numeric strings to numbers
  Object.keys(params).forEach(key => {
    if (!isNaN(params[key]) && params[key] !== '') {
      params[key] = Number(params[key]);
    }
  });
  
  const resultDiv = document.getElementById('result');
  const outputPre = document.getElementById('result-output');
  
  resultDiv.style.display = 'block';
  outputPre.textContent = 'Executing...';
  
  try {
    // Simulated execution - in real app would call actual handler
    const result = await executeTool('${tool.name}', params);
    outputPre.textContent = JSON.stringify(result, null, 2);
  } catch (error) {
    outputPre.textContent = 'Error: ' + error.message;
  }
});

async function executeTool(toolName, params) {
  // Placeholder for actual tool execution
  return { tool: toolName, params, result: 'Tool execution not implemented in preview' };
}
</script>`;
  }

  /**
   * Generate input field HTML
   */
  private generateInput(name: string, label: string, placeholder: string, type: string, required: boolean): string {
    return `
      <div class="form-group">
        <label for="${name}">${label}${required ? ' *' : ''}</label>
        <input type="${type}" id="${name}" name="${name}" placeholder="${placeholder}" ${required ? 'required' : ''}>
      </div>`;
  }

  /**
   * Generate select field HTML
   */
  private generateSelect(name: string, label: string, placeholder: string, options: string[], required: boolean): string {
    const optionsHtml = options.map(opt => `<option value="${opt}">${opt}</option>`).join('');
    return `
      <div class="form-group">
        <label for="${name}">${label}${required ? ' *' : ''}</label>
        <select id="${name}" name="${name}" ${required ? 'required' : ''}>
          <option value="">${placeholder}</option>
          ${optionsHtml}
        </select>
      </div>`;
  }

  /**
   * Generate textarea field HTML
   */
  private generateTextarea(name: string, label: string, placeholder: string, required: boolean): string {
    return `
      <div class="form-group">
        <label for="${name}">${label}${required ? ' *' : ''}</label>
        <textarea id="${name}" name="${name}" placeholder="${placeholder}" rows="4" ${required ? 'required' : ''}></textarea>
      </div>`;
  }

  /**
   * Get CSS styles
   */
  private getStyles(theme: 'light' | 'dark'): string {
    const colors = theme === 'dark' ? {
      bg: '#1a1a2e',
      container: '#16213e',
      text: '#eee',
      label: '#aaa',
      inputBg: '#0f3460',
      border: '#e94560',
      primary: '#e94560',
      secondary: '#533483'
    } : {
      bg: '#f5f5f5',
      container: '#fff',
      text: '#333',
      label: '#666',
      inputBg: '#fff',
      border: '#ddd',
      primary: '#007bff',
      secondary: '#6c757d'
    };

    return `<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: ${colors.bg};
  color: ${colors.text};
  padding: 20px;
  min-height: 100vh;
}
.tool-container {
  max-width: 600px;
  margin: 0 auto;
  background: ${colors.container};
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.1);
}
.tool-header { margin-bottom: 24px; text-align: center; }
.tool-header h1 { font-size: 1.5rem; margin-bottom: 8px; }
.tool-description { color: ${colors.label}; font-size: 0.9rem; }
.form-group { margin-bottom: 16px; }
.form-group label {
  display: block;
  margin-bottom: 6px;
  font-weight: 500;
  color: ${colors.label};
}
.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid ${colors.border};
  border-radius: 8px;
  font-size: 1rem;
  background: ${colors.inputBg};
  color: ${colors.text};
  transition: border-color 0.2s, box-shadow 0.2s;
}
.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: ${colors.primary};
  box-shadow: 0 0 0 3px ${colors.primary}20;
}
.form-actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}
.btn-primary, .btn-secondary {
  flex: 1;
  padding: 12px 20px;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.1s, opacity 0.2s;
}
.btn-primary {
  background: ${colors.primary};
  color: white;
}
.btn-secondary {
  background: ${colors.secondary};
  color: white;
}
.btn-primary:hover, .btn-secondary:hover { opacity: 0.9; }
.btn-primary:active { transform: scale(0.98); }
.result-container {
  margin-top: 24px;
  padding: 16px;
  background: ${colors.inputBg};
  border-radius: 8px;
  border-left: 4px solid ${colors.primary};
}
.result-container h3 { margin-bottom: 12px; font-size: 1rem; }
.result-container pre {
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 0.85rem;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>`;
  }

  /**
   * Generate preview (simplified for embedding)
   */
  private generatePreview(html: string): string {
    // Return base64 encoded preview for safe embedding
    return Buffer.from(html).toString('base64');
  }

  /**
   * Render tool as React component
   */
  renderAsReact(tool: ToolDefinition): RenderedUI {
    const props = this.generateReactProps(tool);
    const component = `import React, { useState } from 'react';

export function ${this.toPascalCase(tool.name)}({ onExecute }) {
  const [params, setParams] = useState({});
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await onExecute('${tool.name}', params);
      setResult(res);
    } catch (err) {
      setResult({ error: err.message });
    }
  };

  return (
    <div className="tool-form">
      <h2>${tool.description || tool.name}</h2>
      <form onSubmit={handleSubmit}>
        ${this.generateReactFields(tool)}
        <button type="submit">Execute</button>
      </form>
      {result && <pre>{JSON.stringify(result, null, 2)}</pre>}
    </div>
  );
}`;
    return { code: component, format: 'react' };
  }

  /**
   * Generate React props from tool parameters
   */
  private generateReactProps(tool: ToolDefinition): string {
    const params = tool.parameters?.properties as Record<string, { type?: string }> || {};
    return Object.keys(params).map(name => `${name}: ${params[name].type || 'string'}`).join(', ');
  }

  /**
   * Generate React form fields
   */
  private generateReactFields(tool: ToolDefinition): string {
    const params = tool.parameters?.properties || {};
    return Object.entries(params).map(([name, spec]: [string, any]) => `
      <div>
        <label>${this.formatLabel(name)}</label>
        <input
          type="${this.inferInputType(spec.type)}"
          value={params.${name} || ''}
          onChange={(e) => setParams({...params, ${name}: e.target.value})}
        />
      </div>
    `).join('');
  }

  /**
   * Convert name to PascalCase
   */
  private toPascalCase(str: string): string {
    return str
      .replace(/_/g, ' ')  // Replace underscores with spaces first
      .replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) => 
        word.toUpperCase()
      ).replace(/\s+/g, '');
  }

  /**
   * Generate tool manifest for MCP
   */
  generateMCPManifest(tools: ToolDefinition[]): object {
    return {
      version: '1.0.0',
      tools: tools.map(tool => {
        const handlerName = tool.handler?.name;
        return {
          name: tool.name,
          description: tool.description,
          inputSchema: tool.parameters,
          handler: (handlerName && handlerName.length > 0) ? handlerName : 'anonymous'
        };
      })
    };
  }
}

/**
 * Create default UIRenderer instance
 */
export function createUIRenderer(): UIRenderer {
  return new UIRenderer();
}
