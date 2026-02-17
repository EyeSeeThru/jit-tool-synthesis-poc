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
export class HumanApprovalQueue {
  private pending: ToolDefinition[] = [];
  private approvals: Approval[] = [];

  /**
   * Add a tool to the approval queue
   */
  async requestApproval(tool: ToolDefinition): Promise<Approval> {
    this.pending.push(tool);
    
    // In a real implementation, this would notify the user
    // For POC, we auto-approve after a simulated delay
    return new Promise((resolve) => {
      setTimeout(() => {
        const approval: Approval = {
          tool,
          status: 'approved',
          timestamp: new Date(),
          approver: 'system',
        };
        this.approvals.push(approval);
        this.pending = this.pending.filter(t => t.name !== tool.name);
        resolve(approval);
      }, 100);
    });
  }

  /**
   * Get pending approvals
   */
  getPending(): ToolDefinition[] {
    return [...this.pending];
  }

  /**
   * Get approval history
   */
  getHistory(): Approval[] {
    return [...this.approvals];
  }

  /**
   * Manually approve or reject a pending tool
   */
  async review(toolName: string, approved: boolean): Promise<Approval | null> {
    const tool = this.pending.find(t => t.name === toolName);
    if (!tool) return null;

    const approval: Approval = {
      tool,
      status: approved ? 'approved' : 'rejected',
      timestamp: new Date(),
      approver: 'user',
    };

    this.approvals.push(approval);
    this.pending = this.pending.filter(t => t.name !== toolName);
    return approval;
  }
}
