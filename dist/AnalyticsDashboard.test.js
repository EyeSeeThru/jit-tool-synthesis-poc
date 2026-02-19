"use strict";
/**
 * AnalyticsDashboard Tests
 */
Object.defineProperty(exports, "__esModule", { value: true });
const AnalyticsDashboard_1 = require("./AnalyticsDashboard");
const ToolAnalytics_1 = require("./ToolAnalytics");
describe('AnalyticsDashboard', () => {
    let analytics;
    let dashboard;
    beforeEach(() => {
        analytics = (0, ToolAnalytics_1.createToolAnalytics)();
        // Add some sample events
        analytics.recordSynthesis('calc_compound_interest');
        analytics.recordSynthesis('calc_mortgage');
        analytics.recordSynthesis('convert_currency');
        analytics.recordApproval('calc_compound_interest', true);
        analytics.recordApproval('calc_mortgage', true);
        analytics.recordApproval('convert_currency', false);
        analytics.recordExecution('calc_compound_interest', 150, true);
        analytics.recordExecution('calc_mortgage', 200, true);
        analytics.recordExecution('convert_currency', 50, false);
        dashboard = (0, AnalyticsDashboard_1.createAnalyticsDashboard)(analytics);
    });
    describe('constructor', () => {
        it('should create dashboard with default config', () => {
            expect(dashboard).toBeInstanceOf(AnalyticsDashboard_1.AnalyticsDashboard);
        });
        it('should accept custom config', () => {
            const customDashboard = (0, AnalyticsDashboard_1.createAnalyticsDashboard)(analytics, {
                title: 'Custom Dashboard',
                theme: 'light',
                showCharts: false
            });
            expect(customDashboard).toBeInstanceOf(AnalyticsDashboard_1.AnalyticsDashboard);
        });
    });
    describe('renderDashboard', () => {
        it('should generate valid HTML', () => {
            const html = dashboard.renderDashboard();
            expect(html).toContain('<!DOCTYPE html>');
            expect(html).toContain('JIT Tool Synthesis Analytics');
        });
        it('should include metrics in dashboard', () => {
            const html = dashboard.renderDashboard();
            expect(html).toContain('Total Syntheses');
            expect(html).toContain('Approved');
            expect(html).toContain('Executed');
        });
        it('should include tool metrics', () => {
            const html = dashboard.renderDashboard();
            expect(html).toContain('calc_compound_interest');
            expect(html).toContain('calc_mortgage');
        });
        it('should respect dark theme', () => {
            const html = dashboard.renderDashboard();
            expect(html).toContain('#1a1a2e');
        });
        it('should include hourly chart when enabled', () => {
            const html = dashboard.renderDashboard();
            expect(html).toContain('chart-container');
            expect(html).toContain('chart-bar');
        });
        it('should show hourly section when enabled', () => {
            const html = dashboard.renderDashboard();
            expect(html).toContain('chart-bar');
            expect(html).toContain('data-hour');
        });
        it('should include timeline', () => {
            const html = dashboard.renderDashboard();
            expect(html).toContain('Recent Activity');
            expect(html).toContain('timeline');
        });
    });
    describe('generateDashboardHTML', () => {
        it('should generate HTML without needing class instance', () => {
            const html = (0, AnalyticsDashboard_1.generateDashboardHTML)(analytics);
            expect(html).toContain('<!DOCTYPE html>');
            expect(html).toContain('JIT Tool Synthesis Analytics');
        });
        it('should accept config options', () => {
            const html = (0, AnalyticsDashboard_1.generateDashboardHTML)(analytics, { title: 'My Dashboard' });
            expect(html).toContain('My Dashboard');
        });
    });
    describe('getState', () => {
        it('should return current dashboard state', () => {
            const state = dashboard.getState();
            expect(state).toHaveProperty('analytics');
            expect(state).toHaveProperty('config');
            expect(state).toHaveProperty('isLive');
        });
    });
    describe('updateConfig', () => {
        it('should update dashboard configuration', () => {
            dashboard.updateConfig({ title: 'Updated Title' });
            const html = dashboard.renderDashboard();
            expect(html).toContain('Updated Title');
        });
    });
    describe('with empty analytics', () => {
        let emptyAnalytics;
        let emptyDashboard;
        beforeEach(() => {
            emptyAnalytics = (0, ToolAnalytics_1.createToolAnalytics)();
            emptyDashboard = (0, AnalyticsDashboard_1.createAnalyticsDashboard)(emptyAnalytics);
        });
        it('should handle empty analytics gracefully', () => {
            const html = emptyDashboard.renderDashboard();
            expect(html).toContain('<!DOCTYPE html>');
            expect(html).toContain('0.0%'); // approval rate
        });
        it('should show empty state message', () => {
            const html = emptyDashboard.renderDashboard();
            expect(html).toContain('No tools synthesized yet');
        });
    });
    describe('custom title', () => {
        it('should display custom title', () => {
            const customDashboard = (0, AnalyticsDashboard_1.createAnalyticsDashboard)(analytics, {
                title: 'My Custom Analytics'
            });
            const html = customDashboard.renderDashboard();
            expect(html).toContain('My Custom Analytics');
        });
    });
});
