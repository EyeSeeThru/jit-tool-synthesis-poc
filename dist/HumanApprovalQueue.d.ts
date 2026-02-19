/**
 * HumanApprovalQueue - Review workflow for synthesized tools
 * Part of JIT Tool Synthesis POC
 */
import type { ToolDefinition } from './ToolSynthesizer';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export interface Approval {
    tool: ToolDefinition;
    status: ApprovalStatus;
    timestamp: Date;
    approver?: string;
}
/**
 * Queue for human approval of synthesized tools
 */
export declare class HumanApprovalQueue {
    private pending;
    private approvals;
    /**
     * Add a tool to the approval queue
     */
    requestApproval(tool: ToolDefinition): Promise<Approval>;
    /**
     * Get pending approvals
     */
    getPending(): ToolDefinition[];
    /**
     * Get approval history
     */
    getHistory(): Approval[];
    /**
     * Manually approve or reject a pending tool
     */
    review(toolName: string, approved: boolean): Promise<Approval | null>;
}
