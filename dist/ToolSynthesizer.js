"use strict";
/**
 * ToolSynthesizer - Generates tool definitions from natural language requests
 * Part of JIT Tool Synthesis POC
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ToolSynthesizer = void 0;
/**
 * Generates tool definitions based on capability requests
 */
class ToolSynthesizer {
    constructor(constitution) {
        this.constitution = constitution;
    }
    /**
     * Synthesize a new tool from natural language request
     */
    async synthesize(request) {
        const toolName = this.generateToolName(request.capability);
        return {
            name: toolName,
            description: request.capability,
            parameters: this.generateParameterSchema(request.parameters),
            handler: this.createHandler(toolName, request.capability),
            ui: request.uiSpec || { type: 'form', fields: [] },
            createdAt: new Date(),
        };
    }
    generateToolName(capability) {
        const base = capability
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_|_$/g, '');
        return `synthesized_${base}`;
    }
    generateParameterSchema(params) {
        if (!params) {
            return {
                type: 'object',
                properties: {},
                required: [],
            };
        }
        const properties = {};
        const required = [];
        for (const [name, spec] of Object.entries(params)) {
            properties[name] = {
                type: spec.type,
                description: spec.description,
            };
            if (spec.required) {
                required.push(name);
            }
        }
        return {
            type: 'object',
            properties,
            required,
        };
    }
    createHandler(name, capability) {
        // Generate actual handler based on capability type
        return async (params) => {
            console.log(`[${name}] Executing with params:`, params);
            const result = this.executeCapability(capability, params);
            return {
                success: true,
                tool: name,
                capability,
                result,
            };
        };
    }
    /**
     * Execute the synthesized tool's logic based on capability
     */
    executeCapability(capability, params) {
        const cap = capability.toLowerCase();
        // Compound interest calculation
        if (cap.includes('compound interest') || cap.includes('compound')) {
            const principal = Number(params.principal) || 0;
            const rate = Number(params.rate) || 0;
            const years = Number(params.years) || 0;
            // A = P(1 + r/n)^(nt) where n=12 for monthly compounding
            const n = 12;
            const r = rate / 100;
            const amount = principal * Math.pow(1 + r / n, n * years);
            const totalInterest = amount - principal;
            return {
                formula: 'A = P(1 + r/n)^(nt)',
                principal,
                annualRate: rate,
                years,
                compounding: 'monthly',
                finalAmount: Math.round(amount * 100) / 100,
                totalInterest: Math.round(totalInterest * 100) / 100,
                breakdown: Array.from({ length: years }, (_, i) => {
                    const y = i + 1;
                    const val = principal * Math.pow(1 + r / n, n * y);
                    return { year: y, value: Math.round(val * 100) / 100 };
                }),
            };
        }
        // Simple interest calculation
        if (cap.includes('simple interest')) {
            const principal = Number(params.principal) || 0;
            const rate = Number(params.rate) || 0;
            const years = Number(params.years) || 0;
            const interest = principal * rate / 100 * years;
            const total = principal + interest;
            return {
                formula: 'I = P × r × t',
                principal,
                annualRate: rate,
                years,
                interest: Math.round(interest * 100) / 100,
                totalAmount: Math.round(total * 100) / 100,
            };
        }
        // ROI calculation
        if (cap.includes('roi') || cap.includes('return on investment')) {
            const initial = Number(params.initial) || Number(params.principal) || 0;
            const final = Number(params.final) || Number(params.return) || 0;
            const roi = ((final - initial) / initial) * 100;
            return {
                formula: 'ROI = (Final - Initial) / Initial × 100',
                initialInvestment: initial,
                finalValue: final,
                roi: Math.round(roi * 100) / 100,
                isProfitable: roi > 0,
            };
        }
        // Mortgage calculation
        if (cap.includes('mortgage')) {
            const principal = Number(params.principal) || Number(params.amount) || 0;
            const annualRate = Number(params.rate) || Number(params.annualRate) || 0;
            const years = Number(params.years) || Number(params.term) || 30;
            const monthlyRate = annualRate / 100 / 12;
            const numPayments = years * 12;
            // M = P × [r(1+r)^n] / [(1+r)^n - 1]
            const monthlyPayment = principal *
                (monthlyRate * Math.pow(1 + monthlyRate, numPayments)) /
                (Math.pow(1 + monthlyRate, numPayments) - 1);
            const totalPayment = monthlyPayment * numPayments;
            const totalInterest = totalPayment - principal;
            return {
                formula: 'M = P × [r(1+r)^n] / [(1+r)^n - 1]',
                principal,
                annualRate,
                termYears: years,
                monthlyPayment: Math.round(monthlyPayment * 100) / 100,
                totalPayment: Math.round(totalPayment * 100) / 100,
                totalInterest: Math.round(totalInterest * 100) / 100,
                amortization: Array.from({ length: Math.min(years, 5) }, (_, i) => {
                    const year = i + 1;
                    let balance = principal;
                    let yearlyInterest = 0;
                    let yearlyPrincipal = 0;
                    for (let m = 0; m < 12; m++) {
                        const interestPayment = balance * monthlyRate;
                        const principalPayment = monthlyPayment - interestPayment;
                        yearlyInterest += interestPayment;
                        yearlyPrincipal += principalPayment;
                        balance -= principalPayment;
                    }
                    return {
                        year,
                        principalPaid: Math.round(yearlyPrincipal * 100) / 100,
                        interestPaid: Math.round(yearlyInterest * 100) / 100,
                        remainingBalance: Math.round(balance * 100) / 100,
                    };
                }),
            };
        }
        // Investment growth / future value calculation
        if (cap.includes('investment growth') || cap.includes('future value') || cap.includes('fv')) {
            const principal = Number(params.principal) || Number(params.initial) || 0;
            const annualRate = Number(params.rate) || Number(params.return) || 0;
            const years = Number(params.years) || Number(params.periods) || 0;
            const monthlyContribution = Number(params.contribution) || Number(params.monthly) || 0;
            // Future value of lump sum + future value of monthly contributions
            // FV = P(1+r)^t + PMT × [(1+r)^t - 1] / r
            const r = annualRate / 100;
            const fvLumpSum = principal * Math.pow(1 + r, years);
            const fvContributions = monthlyContribution *
                (Math.pow(1 + r / 12, years * 12) - 1) / (r / 12);
            const totalValue = fvLumpSum + fvContributions;
            const totalContributed = principal + (monthlyContribution * years * 12);
            const totalEarnings = totalValue - totalContributed;
            return {
                formula: 'FV = P(1+r)^t + PMT × [(1+r)^t - 1] / r',
                principal,
                annualRate,
                years,
                monthlyContribution,
                futureValueLumpSum: Math.round(fvLumpSum * 100) / 100,
                futureValueContributions: Math.round(fvContributions * 100) / 100,
                totalValue: Math.round(totalValue * 100) / 100,
                totalContributed: Math.round(totalContributed * 100) / 100,
                totalEarnings: Math.round(totalEarnings * 100) / 100,
                breakdown: Array.from({ length: years }, (_, i) => {
                    const y = i + 1;
                    const val = principal * Math.pow(1 + r, y) +
                        monthlyContribution * (Math.pow(1 + r / 12, y * 12) - 1) / (r / 12);
                    return { year: y, value: Math.round(val * 100) / 100 };
                }),
            };
        }
        // Default: return params as result
        return { message: 'Generic tool executed', params };
    }
}
exports.ToolSynthesizer = ToolSynthesizer;
