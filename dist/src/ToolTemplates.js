"use strict";
/**
 * Tool Templates Library
 * Pre-built templates for common tool synthesis scenarios
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ToolTemplates = void 0;
/**
 * Helper to create base tool definition with required fields
 */
function createBaseTool(params) {
    return {
        name: params.name,
        description: params.description || '',
        createdAt: new Date(),
        ui: { type: 'form', fields: [] }
    };
}
/**
 * Pre-built tool templates
 */
class ToolTemplates {
    /**
     * Create a compound interest calculator tool
     */
    static compoundInterest(params) {
        const base = createBaseTool(params);
        return {
            ...base,
            description: params.description || 'Calculate compound interest for savings',
            parameters: {
                type: 'object',
                properties: {
                    principal: { type: 'number', description: 'Initial principal amount' },
                    rate: { type: 'number', description: 'Annual interest rate (percentage)' },
                    years: { type: 'number', description: 'Number of years' },
                    compoundsPerYear: { type: 'number', description: 'Times compounded per year', default: 12 }
                },
                required: ['principal', 'rate', 'years']
            },
            ui: { type: 'form', fields: ['principal', 'rate', 'years', 'compoundsPerYear'] },
            handler: async (params) => {
                const { principal, rate, years, compoundsPerYear = 12 } = params;
                const r = rate / 100;
                const n = compoundsPerYear;
                const t = years;
                const finalAmount = principal * Math.pow(1 + r / n, n * t);
                const totalInterest = finalAmount - principal;
                return {
                    success: true,
                    result: {
                        finalAmount: Math.round(finalAmount * 100) / 100,
                        totalInterest: Math.round(totalInterest * 100) / 100,
                        principal,
                        rate,
                        years,
                        compoundsPerYear: n
                    }
                };
            }
        };
    }
    /**
     * Create a simple interest calculator tool
     */
    static simpleInterest(params) {
        const base = createBaseTool(params);
        return {
            ...base,
            description: params.description || 'Calculate simple interest',
            parameters: {
                type: 'object',
                properties: {
                    principal: { type: 'number', description: 'Initial principal amount' },
                    rate: { type: 'number', description: 'Annual interest rate (percentage)' },
                    years: { type: 'number', description: 'Number of years' }
                },
                required: ['principal', 'rate', 'years']
            },
            ui: { type: 'form', fields: ['principal', 'rate', 'years'] },
            handler: async (params) => {
                const { principal, rate, years } = params;
                const interest = principal * (rate / 100) * years;
                const finalAmount = principal + interest;
                return {
                    success: true,
                    result: {
                        finalAmount: Math.round(finalAmount * 100) / 100,
                        totalInterest: Math.round(interest * 100) / 100,
                        principal,
                        rate,
                        years
                    }
                };
            }
        };
    }
    /**
     * Create a mortgage calculator tool
     */
    static mortgageCalculator(params) {
        const base = createBaseTool(params);
        return {
            ...base,
            description: params.description || 'Calculate monthly mortgage payment',
            parameters: {
                type: 'object',
                properties: {
                    principal: { type: 'number', description: 'Loan principal amount' },
                    annualRate: { type: 'number', description: 'Annual interest rate (percentage)' },
                    years: { type: 'number', description: 'Loan term in years' }
                },
                required: ['principal', 'annualRate', 'years']
            },
            ui: { type: 'form', fields: ['principal', 'annualRate', 'years'] },
            handler: async (params) => {
                const { principal, annualRate, years } = params;
                const monthlyRate = annualRate / 100 / 12;
                const numPayments = years * 12;
                let monthlyPayment;
                if (monthlyRate === 0) {
                    monthlyPayment = principal / numPayments;
                }
                else {
                    monthlyPayment = principal * (monthlyRate * Math.pow(1 + monthlyRate, numPayments)) /
                        (Math.pow(1 + monthlyRate, numPayments) - 1);
                }
                const totalPayment = monthlyPayment * numPayments;
                const totalInterest = totalPayment - principal;
                return {
                    success: true,
                    result: {
                        monthlyPayment: Math.round(monthlyPayment * 100) / 100,
                        totalPayment: Math.round(totalPayment * 100) / 100,
                        totalInterest: Math.round(totalInterest * 100) / 100,
                        principal,
                        annualRate,
                        years,
                        numPayments
                    }
                };
            }
        };
    }
    /**
     * Create a unit converter tool
     */
    static unitConverter(params) {
        const conversions = params.conversions || {
            'km to miles': '1.60934',
            'miles to km': '0.621371',
            'kg to lbs': '2.20462',
            'lbs to kg': '0.453592',
            'celsius to fahrenheit': '(x * 9/5) + 32',
            'fahrenheit to celsius': '(x - 32) * 5/9'
        };
        const base = createBaseTool(params);
        return {
            ...base,
            description: params.description || 'Convert between units',
            parameters: {
                type: 'object',
                properties: {
                    value: { type: 'number', description: 'Value to convert' },
                    conversion: {
                        type: 'string',
                        description: 'Conversion type',
                        enum: Object.keys(conversions)
                    }
                },
                required: ['value', 'conversion']
            },
            ui: { type: 'form', fields: ['value', 'conversion'] },
            handler: async (params) => {
                const { value, conversion } = params;
                const formula = conversions[conversion];
                let result;
                try {
                    // Safe evaluation of conversion formula
                    const x = value;
                    result = eval(formula); // eslint-disable-line no-eval
                }
                catch {
                    return { success: false, error: 'Invalid conversion' };
                }
                return {
                    success: true,
                    result: {
                        input: value,
                        output: Math.round(result * 100000) / 100000,
                        conversion
                    }
                };
            }
        };
    }
    /**
     * Create a data analysis tool (basic stats)
     */
    static dataAnalyzer(params) {
        const base = createBaseTool(params);
        return {
            ...base,
            description: params.description || 'Calculate basic statistics for a dataset',
            parameters: {
                type: 'object',
                properties: {
                    data: {
                        type: 'array',
                        items: { type: 'number' },
                        description: 'Array of numbers to analyze'
                    }
                },
                required: ['data']
            },
            ui: { type: 'form', fields: ['data'] },
            handler: async (params) => {
                const { data } = params;
                if (!Array.isArray(data) || data.length === 0) {
                    return { success: false, error: 'Data must be a non-empty array' };
                }
                const sorted = [...data].sort((a, b) => a - b);
                const sum = data.reduce((a, b) => a + b, 0);
                const mean = sum / data.length;
                const median = sorted.length % 2 === 0
                    ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
                    : sorted[Math.floor(sorted.length / 2)];
                const variance = data.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / data.length;
                const stdDev = Math.sqrt(variance);
                const min = Math.min(...data);
                const max = Math.max(...data);
                return {
                    success: true,
                    result: {
                        count: data.length,
                        sum: Math.round(sum * 100) / 100,
                        mean: Math.round(mean * 100) / 100,
                        median: Math.round(median * 100) / 100,
                        stdDev: Math.round(stdDev * 100) / 100,
                        min,
                        max,
                        range: max - min
                    }
                };
            }
        };
    }
    /**
     * Create a text processing tool
     */
    static textProcessor(params) {
        const operations = params.operations || ['uppercase', 'lowercase', 'reverse', 'wordCount', 'charCount'];
        const base = createBaseTool(params);
        return {
            ...base,
            description: params.description || 'Process and analyze text',
            parameters: {
                type: 'object',
                properties: {
                    text: { type: 'string', description: 'Input text' },
                    operation: {
                        type: 'string',
                        description: 'Operation to perform',
                        enum: operations
                    }
                },
                required: ['text', 'operation']
            },
            ui: { type: 'form', fields: ['text', 'operation'] },
            handler: async (params) => {
                const { text, operation } = params;
                let result;
                switch (operation) {
                    case 'uppercase':
                        result = text.toUpperCase();
                        break;
                    case 'lowercase':
                        result = text.toLowerCase();
                        break;
                    case 'reverse':
                        result = text.split('').reverse().join('');
                        break;
                    case 'wordCount':
                        result = text.trim().split(/\s+/).length;
                        break;
                    case 'charCount':
                        result = text.length;
                        break;
                    default:
                        return { success: false, error: `Unknown operation: ${operation}` };
                }
                return {
                    success: true,
                    result: {
                        input: text,
                        output: result,
                        operation
                    }
                };
            }
        };
    }
    /**
     * Get all available templates
     */
    static getAvailableTemplates() {
        return [
            { name: 'compoundInterest', category: 'financial', description: 'Calculate compound interest' },
            { name: 'simpleInterest', category: 'financial', description: 'Calculate simple interest' },
            { name: 'mortgageCalculator', category: 'financial', description: 'Calculate mortgage payments' },
            { name: 'unitConverter', category: 'conversion', description: 'Convert between units' },
            { name: 'dataAnalyzer', category: 'analysis', description: 'Calculate dataset statistics' },
            { name: 'textProcessor', category: 'utility', description: 'Process and analyze text' },
            { name: 'tipCalculator', category: 'financial', description: 'Calculate tips and splits' },
            { name: 'dateCalculator', category: 'utility', description: 'Date arithmetic and calculations' }
        ];
    }
    /**
     * Create a tip calculator tool
     */
    static tipCalculator(params) {
        const base = createBaseTool(params);
        return {
            ...base,
            description: params.description || 'Calculate tip and split bills',
            parameters: {
                type: 'object',
                properties: {
                    amount: { type: 'number', description: 'Bill amount' },
                    tipPercent: { type: 'number', description: 'Tip percentage', default: 15 },
                    numPeople: { type: 'number', description: 'Number of people to split', default: 1 }
                },
                required: ['amount']
            },
            ui: { type: 'form', fields: ['amount', 'tipPercent', 'numPeople'] },
            handler: async (params) => {
                const { amount, tipPercent = 15, numPeople = 1 } = params;
                const tipAmount = amount * (tipPercent / 100);
                const totalAmount = amount + tipAmount;
                const perPerson = totalAmount / numPeople;
                return {
                    success: true,
                    result: {
                        billAmount: amount,
                        tipPercent,
                        tipAmount: Math.round(tipAmount * 100) / 100,
                        totalAmount: Math.round(totalAmount * 100) / 100,
                        numPeople,
                        perPerson: Math.round(perPerson * 100) / 100
                    }
                };
            }
        };
    }
    /**
     * Create a date calculator tool
     */
    static dateCalculator(params) {
        const base = createBaseTool(params);
        return {
            ...base,
            description: params.description || 'Calculate dates and time differences',
            parameters: {
                type: 'object',
                properties: {
                    operation: {
                        type: 'string',
                        description: 'Operation: addDays, subtractDays, daysBetween, daysUntil',
                        enum: ['addDays', 'subtractDays', 'daysBetween', 'daysUntil']
                    },
                    startDate: { type: 'string', description: 'Start date (YYYY-MM-DD)' },
                    days: { type: 'number', description: 'Number of days (for add/subtract)' },
                    endDate: { type: 'string', description: 'End date (YYYY-MM-DD, for daysBetween)' }
                },
                required: ['operation']
            },
            ui: { type: 'form', fields: ['operation', 'startDate', 'days', 'endDate'] },
            handler: async (params) => {
                const { operation, startDate, days, endDate } = params;
                let result;
                switch (operation) {
                    case 'addDays': {
                        const date = new Date(startDate);
                        date.setDate(date.getDate() + (days || 0));
                        result = date.toISOString().split('T')[0];
                        break;
                    }
                    case 'subtractDays': {
                        const date = new Date(startDate);
                        date.setDate(date.getDate() - (days || 0));
                        result = date.toISOString().split('T')[0];
                        break;
                    }
                    case 'daysBetween': {
                        const d1 = new Date(startDate);
                        const d2 = new Date(endDate);
                        const diffTime = Math.abs(d2.getTime() - d1.getTime());
                        result = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        break;
                    }
                    case 'daysUntil': {
                        const today = new Date();
                        const target = new Date(startDate);
                        const diffTime = target.getTime() - today.getTime();
                        result = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        break;
                    }
                    default:
                        return { success: false, error: `Unknown operation: ${operation}` };
                }
                return {
                    success: true,
                    result: {
                        operation,
                        result
                    }
                };
            }
        };
    }
    /**
     * Create tool from template name (includes new templates)
     */
    static createFromTemplate(templateName, params) {
        switch (templateName) {
            case 'compoundInterest':
                return this.compoundInterest(params);
            case 'simpleInterest':
                return this.simpleInterest(params);
            case 'mortgageCalculator':
                return this.mortgageCalculator(params);
            case 'unitConverter':
                return this.unitConverter(params);
            case 'dataAnalyzer':
                return this.dataAnalyzer(params);
            case 'textProcessor':
                return this.textProcessor(params);
            case 'tipCalculator':
                return this.tipCalculator(params);
            case 'dateCalculator':
                return this.dateCalculator(params);
            default:
                return null;
        }
    }
}
exports.ToolTemplates = ToolTemplates;
exports.default = ToolTemplates;
