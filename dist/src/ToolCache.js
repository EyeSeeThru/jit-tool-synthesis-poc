"use strict";
/**
 * ToolCache - Caching layer for tool execution results
 * Supports TTL, LRU eviction, and cache invalidation
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ToolCache = void 0;
exports.createToolCache = createToolCache;
class ToolCache {
    constructor(config = {}) {
        this.cache = new Map();
        this.stats = { hits: 0, misses: 0, evictions: 0, size: 0, hitRate: 0 };
        this.config = {
            maxSize: config.maxSize ?? 100,
            defaultTTL: config.defaultTTL ?? 5 * 60 * 1000, // 5 minutes
            strategy: config.strategy ?? 'lru'
        };
    }
    /**
     * Generate cache key from tool definition and parameters
     */
    static generateKey(tool, params) {
        const sortedParams = JSON.stringify(params, Object.keys(params).sort());
        return `${tool.name}:${sortedParams}`;
    }
    /**
     * Get cached result if available and not expired
     */
    get(key) {
        const entry = this.cache.get(key);
        if (!entry) {
            this.stats.misses++;
            this.updateHitRate();
            return null;
        }
        const now = Date.now();
        if (entry.timestamp + entry.ttl < now) {
            // Entry expired
            this.cache.delete(key);
            this.stats.misses++;
            this.stats.evictions++;
            this.updateSize();
            this.updateHitRate();
            return null;
        }
        // Update hit stats and LRU
        entry.hits++;
        this.stats.hits++;
        if (this.config.strategy === 'lru') {
            // Move to end (most recently used)
            this.cache.delete(key);
            this.cache.set(key, entry);
        }
        this.updateHitRate();
        return entry.value;
    }
    /**
     * Store result in cache
     */
    set(key, value, ttl) {
        // Check if we need to evict BEFORE adding (when at capacity)
        if (this.cache.size >= this.config.maxSize && !this.cache.has(key)) {
            this.evict();
        }
        const entry = {
            key,
            value,
            timestamp: Date.now(),
            ttl: ttl ?? this.config.defaultTTL,
            hits: 0
        };
        this.cache.set(key, entry);
        this.updateSize();
    }
    /**
     * Invalidate cache entry by key
     */
    invalidate(key) {
        const result = this.cache.delete(key);
        if (result) {
            this.updateSize();
        }
        return result;
    }
    /**
     * Invalidate all entries matching tool name pattern
     */
    invalidatePattern(pattern) {
        let count = 0;
        for (const key of this.cache.keys()) {
            if (key.startsWith(pattern)) {
                this.cache.delete(key);
                count++;
            }
        }
        this.updateSize();
        return count;
    }
    /**
     * Clear entire cache
     */
    clear() {
        this.cache.clear();
        this.stats = { hits: 0, misses: 0, evictions: 0, size: 0, hitRate: 0 };
    }
    /**
     * Get cache statistics
     */
    getStats() {
        return { ...this.stats, size: this.cache.size };
    }
    /**
     * Get all cached keys
     */
    keys() {
        return Array.from(this.cache.keys());
    }
    /**
     * Check if key exists (without affecting stats)
     */
    has(key) {
        const entry = this.cache.get(key);
        if (!entry)
            return false;
        const now = Date.now();
        if (entry.timestamp + entry.ttl < now) {
            this.cache.delete(key);
            this.updateSize();
            return false;
        }
        return true;
    }
    /**
     * Evict one entry based on strategy
     */
    evict() {
        if (this.cache.size === 0)
            return;
        let keyToEvict = null;
        switch (this.config.strategy) {
            case 'lru':
                // Evict least recently used (first entry)
                keyToEvict = this.cache.keys().next().value ?? null;
                break;
            case 'fifo':
                // Evict oldest (first entry)
                keyToEvict = this.cache.keys().next().value ?? null;
                break;
            case 'ttl':
                // Evict expired first, then oldest
                const now = Date.now();
                for (const [key, entry] of this.cache.entries()) {
                    if (entry.timestamp + entry.ttl < now) {
                        keyToEvict = key;
                        break;
                    }
                }
                if (!keyToEvict) {
                    keyToEvict = this.cache.keys().next().value ?? null;
                }
                break;
        }
        if (keyToEvict) {
            this.cache.delete(keyToEvict);
            this.stats.evictions++;
            this.updateSize();
        }
    }
    updateSize() {
        this.stats.size = this.cache.size;
    }
    updateHitRate() {
        const total = this.stats.hits + this.stats.misses;
        this.stats.hitRate = total > 0 ? this.stats.hits / total : 0;
    }
    /**
     * Export cache state for persistence
     */
    export() {
        const entries = Array.from(this.cache.entries()).map(([key, entry]) => ({
            key,
            value: entry.value,
            timestamp: entry.timestamp,
            ttl: entry.ttl,
            hits: entry.hits
        }));
        return JSON.stringify({
            config: this.config,
            entries,
            stats: this.stats
        }, null, 2);
    }
    /**
     * Import cache state from persistence
     */
    import(data) {
        try {
            const parsed = JSON.parse(data);
            this.config = { ...this.config, ...parsed.config };
            this.cache.clear();
            for (const entry of parsed.entries) {
                // Only import non-expired entries
                if (entry.timestamp + entry.ttl > Date.now()) {
                    this.cache.set(entry.key, entry);
                }
            }
            this.stats = parsed.stats;
            this.updateSize();
        }
        catch (e) {
            throw new Error(`Failed to import cache: ${e}`);
        }
    }
}
exports.ToolCache = ToolCache;
/**
 * Create ToolCache with common configurations
 */
function createToolCache(type) {
    const configs = {
        default: { maxSize: 100, defaultTTL: 5 * 60 * 1000 },
        small: { maxSize: 20, defaultTTL: 2 * 60 * 1000 },
        large: { maxSize: 500, defaultTTL: 15 * 60 * 1000 },
        persistent: { maxSize: 200, defaultTTL: 60 * 60 * 1000 } // 1 hour
    };
    return new ToolCache(configs[type] ?? configs.default);
}
