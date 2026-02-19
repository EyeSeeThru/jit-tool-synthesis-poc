/**
 * AnalyticsDashboard - Real-time visual analytics dashboard for tool synthesis
 * Uses UIRenderer to generate live dashboards showing synthesis metrics
 */
import { ToolAnalytics } from './ToolAnalytics';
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
/**
 * Creates an analytics dashboard that renders live metrics
 */
export declare class AnalyticsDashboard {
    private analytics;
    private config;
    private uiRenderer;
    private state;
    constructor(analytics: ToolAnalytics, config?: Partial<DashboardConfig>);
    /**
     * Generate HTML dashboard showing current analytics
     */
    renderDashboard(): string;
    private generateMetricsCards;
    private generateTopToolsTable;
    private generateHourlyChart;
    private generateRecentTimeline;
    private formatEventTitle;
    /**
     * Save dashboard to HTML file
     */
    saveToFile(path: string): void;
    /**
     * Get current state for live updates
     */
    getState(): DashboardState;
    /**
     * Update config
     */
    updateConfig(config: Partial<DashboardConfig>): void;
}
/**
 * Create analytics dashboard with default settings
 */
export declare function createAnalyticsDashboard(analytics: ToolAnalytics, config?: Partial<DashboardConfig>): AnalyticsDashboard;
/**
 * Generate standalone dashboard HTML without class
 */
export declare function generateDashboardHTML(analytics: ToolAnalytics, config?: Partial<DashboardConfig>): string;
