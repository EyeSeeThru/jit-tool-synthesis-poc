/**
 * ToolCache - Caching layer for tool execution results
 * Supports TTL, LRU eviction, and cache invalidation
 */
import { ToolDefinition } from './ToolSynthesizer';
import { ToolExecutionResult } from './ToolHooks';
export interface CacheEntry {
    key: string;
    value: ToolExecutionResult;
    timestamp: number;
    ttl: number;
    hits: number;
}
export interface CacheConfig {
    maxSize: number;
    defaultTTL: number;
    strategy: 'lru' | 'fifo' | 'ttl';
}
export interface CacheStats {
    hits: number;
    misses: number;
    evictions: number;
    size: number;
    hitRate: number;
}
export declare class ToolCache {
    private cache;
    private config;
    private stats;
    constructor(config?: Partial<CacheConfig>);
    /**
     * Generate cache key from tool definition and parameters
     */
    static generateKey(tool: ToolDefinition, params: Record<string, unknown>): string;
    /**
     * Get cached result if available and not expired
     */
    get(key: string): ToolExecutionResult | null;
    /**
     * Store result in cache
     */
    set(key: string, value: ToolExecutionResult, ttl?: number): void;
    /**
     * Invalidate cache entry by key
     */
    invalidate(key: string): boolean;
    /**
     * Invalidate all entries matching tool name pattern
     */
    invalidatePattern(pattern: string): number;
    /**
     * Clear entire cache
     */
    clear(): void;
    /**
     * Get cache statistics
     */
    getStats(): CacheStats;
    /**
     * Get all cached keys
     */
    keys(): string[];
    /**
     * Check if key exists (without affecting stats)
     */
    has(key: string): boolean;
    /**
     * Evict one entry based on strategy
     */
    private evict;
    private updateSize;
    private updateHitRate;
    /**
     * Export cache state for persistence
     */
    export(): string;
    /**
     * Import cache state from persistence
     */
    import(data: string): void;
}
/**
 * Create ToolCache with common configurations
 */
export declare function createToolCache(type: 'default' | 'small' | 'large' | 'persistent'): ToolCache;
