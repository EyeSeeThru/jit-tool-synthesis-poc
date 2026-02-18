/**
 * AnalyticsDashboard - Real-time visual analytics dashboard for tool synthesis
 * Uses UIRenderer to generate live dashboards showing synthesis metrics
 */

import { UIRenderer, createUIRenderer } from './UIRenderer';
import { ToolAnalytics, type AnalyticsSummary, type ToolMetrics, type AnalyticsEvent } from './ToolAnalytics';

export interface DashboardConfig {
  title?: string;
  theme?: 'light' | 'dark';
  refreshInterval?: number;
  showCharts?: boolean;
  metricsToShow?: string[];
}

export interface DashboardState {
  analytics: ToolAnalytics;
  config: DashboardConfig;
  isLive: boolean;
}

const DEFAULT_CONFIG: DashboardConfig = {
  title: 'JIT Tool Synthesis Analytics',
  theme: 'dark',
  refreshInterval: 5000,
  showCharts: true,
  metricsToShow: ['synthesis', 'approval', 'execution', 'errors']
};

/**
 * Creates an analytics dashboard that renders live metrics
 */
export class AnalyticsDashboard {
  private analytics: ToolAnalytics;
  private config: DashboardConfig;
  private uiRenderer: UIRenderer;
  private state: DashboardState;

  constructor(analytics: ToolAnalytics, config: Partial<DashboardConfig> = {}) {
    this.analytics = analytics;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.uiRenderer = createUIRenderer();
    this.state = {
      analytics: this.analytics,
      config: this.config,
      isLive: false
    };
  }

  /**
   * Generate HTML dashboard showing current analytics
   */
  renderDashboard(): string {
    const summary = this.analytics.getSummary();
    const allMetrics = this.analytics.getAllToolMetrics();
    const topTools = allMetrics.slice(0, 5);
    const hourlyMap = new Map<number, number>();
    summary.synthesisByHour.forEach(h => hourlyMap.set(h.hour, h.count));
    
    const metricsCards = this.generateMetricsCards(summary);
    const topToolsTable = this.generateTopToolsTable(topTools);
    const hourlyChart = this.config.showCharts ? this.generateHourlyChart(hourlyMap) : '';
    const timeline = this.generateRecentTimeline();

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${this.config.title}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      min-height: 100vh;
      padding: 20px;
      color: #e0e0e0;
    }
    .container { max-width: 1400px; margin: 0 auto; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 30px;
      padding-bottom: 20px;
      border-bottom: 1px solid #333;
    }
    .header h1 {
      font-size: 28px;
      background: linear-gradient(90deg, #00d4ff, #7c3aed);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .live-indicator {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: rgba(0, 212, 255, 0.1);
      border-radius: 20px;
      border: 1px solid rgba(0, 212, 255, 0.3);
    }
    .live-dot {
      width: 8px;
      height: 8px;
      background: #00ff88;
      border-radius: 50%;
      animation: pulse 2s infinite;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin-bottom: 30px;
    }
    .metric-card {
      background: rgba(255, 255, 255, 0.05);
      border-radius: 16px;
      padding: 24px;
      border: 1px solid rgba(255, 255, 255, 0.1);
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .metric-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
    }
    .metric-label {
      font-size: 14px;
      color: #888;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-bottom: 8px;
    }
    .metric-value {
      font-size: 36px;
      font-weight: 700;
      background: linear-gradient(90deg, #00d4ff, #7c3aed);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .metric-delta {
      font-size: 14px;
      margin-top: 8px;
    }
    .delta-positive { color: #00ff88; }
    .delta-negative { color: #ff4757; }
    .section {
      background: rgba(255, 255, 255, 0.05);
      border-radius: 16px;
      padding: 24px;
      margin-bottom: 20px;
      border: 1px solid rgba(255, 255, 255, 0.1);
    }
    .section h2 {
      font-size: 20px;
      margin-bottom: 20px;
      color: #fff;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th, td {
      padding: 12px 16px;
      text-align: left;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }
    th {
      color: #888;
      font-weight: 600;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    tr:hover { background: rgba(255, 255, 255, 0.05); }
    .tool-name {
      color: #00d4ff;
      font-weight: 500;
    }
    .status-badge {
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
    }
    .status-approved { background: rgba(0, 255, 136, 0.2); color: #00ff88; }
    .status-rejected { background: rgba(255, 71, 87, 0.2); color: #ff4757; }
    .chart-container {
      height: 200px;
      display: flex;
      align-items: flex-end;
      gap: 8px;
      padding: 20px 0;
    }
    .chart-bar {
      flex: 1;
      background: linear-gradient(180deg, #7c3aed, #00d4ff);
      border-radius: 4px 4px 0 0;
      min-height: 4px;
      transition: height 0.3s ease;
      position: relative;
    }
    .chart-bar:hover {
      opacity: 0.8;
    }
    .chart-bar::after {
      content: attr(data-hour);
      position: absolute;
      bottom: -24px;
      left: 50%;
      transform: translateX(-50%);
      font-size: 10px;
      color: #666;
    }
    .timeline {
      max-height: 300px;
      overflow-y: auto;
    }
    .timeline-item {
      display: flex;
      align-items: flex-start;
      gap: 16px;
      padding: 12px 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    }
    .timeline-icon {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      flex-shrink: 0;
    }
    .icon-synthesis { background: rgba(124, 58, 237, 0.3); }
    .icon-approval { background: rgba(0, 212, 255, 0.3); }
    .icon-execution { background: rgba(0, 255, 136, 0.3); }
    .icon-error { background: rgba(255, 71, 87, 0.3); }
    .timeline-content { flex: 1; }
    .timeline-title { font-weight: 500; margin-bottom: 4px; }
    .timeline-time { font-size: 12px; color: #666; }
    .two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
    }
    @media (max-width: 900px) {
      .two-col { grid-template-columns: 1fr; }
    }
    .footer {
      text-align: center;
      padding: 20px;
      color: #666;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📊 ${this.config.title}</h1>
      <div class="live-indicator">
        <div class="live-dot"></div>
        <span>Live</span>
      </div>
    </div>

    <div class="metrics-grid">
      ${metricsCards}
    </div>

    <div class="two-col">
      <div class="section">
        <h2>🏆 Top Tools</h2>
        ${topToolsTable}
      </div>
      <div class="section">
        <h2>📈 Synthesis by Hour</h2>
        ${hourlyChart}
      </div>
    </div>

    <div class="section">
      <h2>📜 Recent Activity</h2>
      <div class="timeline">
        ${timeline}
      </div>
    </div>

    <div class="footer">
      Generated at ${new Date().toISOString()}
    </div>
  </div>
</body>
</html>`;

    return html;
  }

  private generateMetricsCards(summary: AnalyticsSummary): string {
    const approvalRate = (summary.approvalRate * 100).toFixed(1);
    const executionRate = (summary.executionRate * 100).toFixed(1);

    const cards = [
      { label: 'Total Syntheses', value: summary.totalSynthesized, icon: '🛠️' },
      { label: 'Approved', value: summary.totalApproved, icon: '✅' },
      { label: 'Executed', value: summary.totalExecuted, icon: '⚡' },
      { label: 'Errors', value: summary.totalErrors, icon: '❌' },
      { label: 'Approval Rate', value: `${approvalRate}%`, icon: '📈' },
      { label: 'Avg Execution Time', value: `${summary.averageExecutionTime.toFixed(0)}ms`, icon: '⏱️' }
    ];

    return cards.map(card => `
      <div class="metric-card">
        <div class="metric-label">${card.icon} ${card.label}</div>
        <div class="metric-value">${card.value}</div>
      </div>
    `).join('');
  }

  private generateTopToolsTable(tools: ToolMetrics[]): string {
    if (tools.length === 0) {
      return '<p style="color: #666;">No tools synthesized yet</p>';
    }

    const rows = tools.map(tool => {
      const successRate = tool.executionCount > 0
        ? ((tool.successCount / tool.executionCount) * 100).toFixed(1)
        : '0.0';
      
      return `
        <tr>
          <td class="tool-name">${tool.name}</td>
          <td>${tool.synthesisCount}</td>
          <td>${tool.executionCount}</td>
          <td>${successRate}%</td>
          <td>${tool.averageExecutionTime.toFixed(0)}ms</td>
        </tr>
      `;
    }).join('');

    return `
      <table>
        <thead>
          <tr>
            <th>Tool Name</th>
            <th>Synthesized</th>
            <th>Executed</th>
            <th>Success Rate</th>
            <th>Avg Time</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    `;
  }

  private generateHourlyChart(hourly: Map<number, number>): string {
    const maxCount = Math.max(...Array.from(hourly.values()), 1);
    const bars = [];
    
    for (let hour = 0; hour < 24; hour++) {
      const count = hourly.get(hour) || 0;
      const height = (count / maxCount) * 100;
      bars.push(`
        <div class="chart-bar" 
             style="height: ${height}%" 
             data-hour="${hour}:00"
             title="${count} syntheses at ${hour}:00">
        </div>
      `);
    }

    return `<div class="chart-container">${bars.join('')}</div>`;
  }

  private generateRecentTimeline(): string {
    const events = this.analytics.getRecentEvents(10);
    
    if (events.length === 0) {
      return '<p style="color: #666;">No recent activity</p>';
    }

    const icons: Record<string, string> = {
      synthesis: '🛠️',
      approval: '✅',
      rejection: '❌',
      execution: '⚡',
      error: '💥'
    };

    return events.map(event => `
      <div class="timeline-item">
        <div class="timeline-icon icon-${event.type}">
          ${icons[event.type] || '📌'}
        </div>
        <div class="timeline-content">
          <div class="timeline-title">${this.formatEventTitle(event)}</div>
          <div class="timeline-time">${new Date(event.timestamp).toLocaleString()}</div>
        </div>
      </div>
    `).join('');
  }

  private formatEventTitle(event: AnalyticsEvent): string {
    switch (event.type) {
      case 'synthesis':
        return `Tool synthesized: ${event.toolName}`;
      case 'approval':
        return `Tool approved: ${event.toolName}`;
      case 'rejection':
        return `Tool rejected: ${event.toolName}`;
      case 'execution':
        return `Tool executed: ${event.toolName}`;
      case 'error':
        return `Error: ${event.metadata?.error || 'Unknown error'}`;
      default:
        return `Event: ${event.type}`;
    }
  }

  /**
   * Save dashboard to HTML file
   */
  saveToFile(path: string): void {
    const fs = require('fs');
    const html = this.renderDashboard();
    fs.writeFileSync(path, html);
    console.log(`Dashboard saved to: ${path}`);
  }

  /**
   * Get current state for live updates
   */
  getState(): DashboardState {
    return { ...this.state };
  }

  /**
   * Update config
   */
  updateConfig(config: Partial<DashboardConfig>): void {
    this.config = { ...this.config, ...config };
    this.state.config = this.config;
  }
}

/**
 * Create analytics dashboard with default settings
 */
export function createAnalyticsDashboard(
  analytics: ToolAnalytics, 
  config?: Partial<DashboardConfig>
): AnalyticsDashboard {
  return new AnalyticsDashboard(analytics, config);
}

/**
 * Generate standalone dashboard HTML without class
 */
export function generateDashboardHTML(
  analytics: ToolAnalytics,
  config?: Partial<DashboardConfig>
): string {
  const dashboard = new AnalyticsDashboard(analytics, config);
  return dashboard.renderDashboard();
}
