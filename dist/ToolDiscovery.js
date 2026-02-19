"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ToolDiscovery = void 0;
exports.createToolDiscovery = createToolDiscovery;
class ToolDiscovery {
    constructor() {
        this.tools = new Map();
        this.keywordIndex = new Map();
        this.domainIndex = new Map();
    }
    /**
     * Register a tool for discovery
     */
    registerTool(definition, metrics) {
        const descriptor = {
            definition,
            executionCount: metrics?.executionCount ?? 0,
            lastUsed: metrics?.lastUsed,
            successRate: metrics?.successRate ?? 1.0,
            avgExecutionTime: metrics?.avgExecutionTime ?? 0,
        };
        this.tools.set(definition.name, descriptor);
        this.indexTool(definition);
    }
    /**
     * Index a tool for keyword-based discovery
     */
    indexTool(definition) {
        const keywords = new Set();
        const text = `${definition.name} ${definition.description} ${Object.entries(definition.parameters).map(([key, val]) => `${key} ${typeof val === 'object' && val !== null ? val.description || '' : ''}`).join(' ')}`.toLowerCase();
        // Extract keywords from name and description
        const words = text.split(/[\s_-]+/);
        words.forEach(word => {
            if (word.length > 2) {
                keywords.add(word);
            }
        });
        // Add domain-specific keywords
        for (const [domain, domainKeywords] of Object.entries(ToolDiscovery.DOMAIN_KEYWORDS)) {
            for (const kw of domainKeywords) {
                if (text.includes(kw)) {
                    keywords.add(kw);
                    if (!this.domainIndex.has(domain)) {
                        this.domainIndex.set(domain, new Set());
                    }
                    this.domainIndex.get(domain).add(definition.name);
                }
            }
        }
        this.keywordIndex.set(definition.name, keywords);
    }
    /**
     * Discover tools matching a query or context
     */
    discover(context, limit = 5) {
        const results = [];
        const query = (context.userQuery || '').toLowerCase();
        const taskType = context.taskType || '';
        const domain = context.domain || '';
        const recentTools = context.recentTools || [];
        for (const [toolName, descriptor] of this.tools) {
            let score = 0;
            const matchedKeywords = [];
            const reasons = [];
            // Keyword matching (weight: 0.4)
            const keywords = this.keywordIndex.get(toolName) || new Set();
            if (query) {
                const queryWords = query.split(/[\s,.-]+/).filter(w => w.length > 2);
                for (const word of queryWords) {
                    if (keywords.has(word) || descriptor.definition.name.toLowerCase().includes(word)) {
                        score += 0.15;
                        matchedKeywords.push(word);
                    }
                }
                if (matchedKeywords.length > 0) {
                    reasons.push(`matches: ${matchedKeywords.join(', ')}`);
                }
            }
            // Domain matching (weight: 0.2)
            if (domain) {
                const domainTools = this.domainIndex.get(domain);
                if (domainTools?.has(toolName)) {
                    score += 0.2;
                    reasons.push(`domain: ${domain}`);
                }
            }
            // Task type matching (weight: 0.15) - check description for task type keywords
            if (taskType && (descriptor.definition.description.toLowerCase().includes(taskType.toLowerCase()))) {
                score += 0.15;
                reasons.push(`task type: ${taskType}`);
            }
            // Usage-based scoring (weight: 0.25)
            const usageScore = Math.min(descriptor.executionCount / 10, 0.25);
            score += usageScore;
            if (usageScore > 0.1) {
                reasons.push(`frequently used (${descriptor.executionCount}x)`);
            }
            // Recency boost (weight: 0.1)
            if (descriptor.lastUsed) {
                const hoursSinceUse = (Date.now() - descriptor.lastUsed) / (1000 * 60 * 60);
                if (hoursSinceUse < 24) {
                    score += 0.1;
                    reasons.push('recently used');
                }
            }
            // Avoid recently used tools (diversity)
            if (recentTools.includes(toolName)) {
                score *= 0.5;
            }
            if (score > 0) {
                results.push({
                    toolName,
                    score,
                    reason: reasons.join(', ') || 'keyword match',
                    matchedKeywords,
                });
            }
        }
        // Sort by score and return top results
        return results
            .sort((a, b) => b.score - a.score)
            .slice(0, limit);
    }
    /**
     * Get tools by domain
     */
    getByDomain(domain) {
        return Array.from(this.domainIndex.get(domain) || []);
    }
    /**
     * Get all registered tool names
     */
    getAllTools() {
        return Array.from(this.tools.keys());
    }
    /**
     * Get tool descriptor
     */
    getToolDescriptor(name) {
        return this.tools.get(name);
    }
    /**
     * Update tool metrics (call after execution)
     */
    recordExecution(toolName, success, executionTimeMs) {
        const descriptor = this.tools.get(toolName);
        if (!descriptor)
            return;
        descriptor.executionCount++;
        descriptor.lastUsed = Date.now();
        // Update success rate with exponential moving average
        const alpha = 0.1;
        descriptor.successRate = success
            ? descriptor.successRate + alpha * (1 - descriptor.successRate)
            : descriptor.successRate + alpha * (0 - descriptor.successRate);
        descriptor.avgExecutionTime = descriptor.avgExecutionTime
            ? descriptor.avgExecutionTime + alpha * (executionTimeMs - descriptor.avgExecutionTime)
            : executionTimeMs;
    }
    /**
     * Suggest related tools
     */
    suggestRelated(toolName, limit = 3) {
        const descriptor = this.tools.get(toolName);
        if (!descriptor)
            return [];
        const keywords = this.keywordIndex.get(toolName) || new Set();
        const results = [];
        for (const [name, desc] of this.tools) {
            if (name === toolName)
                continue;
            const otherKeywords = this.keywordIndex.get(name) || new Set();
            const intersection = [...keywords].filter(k => otherKeywords.has(k));
            if (intersection.length > 0) {
                results.push({
                    toolName: name,
                    score: intersection.length * 0.3,
                    reason: `related: ${intersection.join(', ')}`,
                    matchedKeywords: intersection,
                });
            }
        }
        return results.sort((a, b) => b.score - a.score).slice(0, limit);
    }
    /**
     * Export discovery index for persistence
     */
    exportIndex() {
        const tools = {};
        for (const [name, desc] of this.tools) {
            tools[name] = desc;
        }
        const keywordIndex = {};
        for (const [name, keywords] of this.keywordIndex) {
            keywordIndex[name] = [...keywords];
        }
        return { tools, keywordIndex };
    }
    /**
     * Import discovery index
     */
    importIndex(data) {
        this.tools = new Map(Object.entries(data.tools));
        this.keywordIndex = new Map();
        for (const [name, keywords] of Object.entries(data.keywordIndex)) {
            this.keywordIndex.set(name, new Set(keywords));
        }
        // Rebuild domain index
        this.domainIndex.clear();
        for (const [toolName, keywords] of this.keywordIndex) {
            for (const [domain, domainKeywords] of Object.entries(ToolDiscovery.DOMAIN_KEYWORDS)) {
                for (const kw of domainKeywords) {
                    if (keywords.has(kw)) {
                        if (!this.domainIndex.has(domain)) {
                            this.domainIndex.set(domain, new Set());
                        }
                        this.domainIndex.get(domain).add(toolName);
                    }
                }
            }
        }
    }
}
exports.ToolDiscovery = ToolDiscovery;
// Domain keywords mapping
ToolDiscovery.DOMAIN_KEYWORDS = {
    financial: ['interest', 'mortgage', 'loan', 'investment', 'roi', 'return', 'compound', 'savings', 'payment', 'amortization'],
    conversion: ['convert', 'currency', 'unit', 'temperature', 'distance', 'weight', 'length'],
    data: ['analyze', 'average', 'sum', 'median', 'statistics', 'chart', 'graph'],
    text: ['text', 'string', 'parse', 'format', 'extract', 'regex'],
    date: ['date', 'time', 'age', 'duration', 'between', 'calendar'],
};
/**
 * Create a ToolDiscovery instance
 */
function createToolDiscovery() {
    return new ToolDiscovery();
}
