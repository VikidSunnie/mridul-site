interface FinancialItem {
    particulars: string;
    amount: number;
    isHeader?: boolean;
    isSubItem?: boolean;
}

const innovateSolutionsBalanceSheet = {
    liabilities: [
        { particulars: "Shareholder's Funds", amount: 0, isHeader: true },
        { particulars: "Share Capital", amount: 100000000, isSubItem: true },
        { particulars: "Reserves and Surplus", amount: 350000000, isSubItem: true },
        { particulars: "Non-Current Liabilities", amount: 0, isHeader: true },
        { particulars: "Long-term Borrowings", amount: 150000000, isSubItem: true },
        { particulars: "Deferred Tax Liabilities (Net)", amount: 12000000, isSubItem: true },
        { particulars: "Current Liabilities", amount: 0, isHeader: true },
        { particulars: "Short-term Borrowings", amount: 50000000, isSubItem: true },
        { particulars: "Trade Payables", amount: 88000000, isSubItem: true },
        { particulars: "Other Current Liabilities", amount: 35000000, isSubItem: true },
    ],
    assets: [
        { particulars: "Non-Current Assets", amount: 0, isHeader: true },
        { particulars: "Property, Plant and Equipment", amount: 450000000, isSubItem: true },
        { particulars: "Intangible Assets", amount: 55000000, isSubItem: true },
        { particulars: "Capital Work-in-Progress", amount: 25000000, isSubItem: true },
        { particulars: "Non-current Investments", amount: 75000000, isSubItem: true },
        { particulars: "Current Assets", amount: 0, isHeader: true },
        { particulars: "Inventories", amount: 65000000, isSubItem: true },
        { particulars: "Trade Receivables", amount: 105000000, isSubItem: true },
        { particulars: "Cash and Cash Equivalents", amount: 10000000, isSubItem: true },
        { particulars: "Short-term Loans and Advances", amount: 0, isSubItem: true },
    ],
};
innovateSolutionsBalanceSheet.assets.push({ particulars: "Other Current Assets", amount: innovateSolutionsBalanceSheet.liabilities.reduce((s, i) => s + i.amount, 0) - innovateSolutionsBalanceSheet.assets.reduce((s, i) => s + i.amount, 0), isSubItem: true });


const zenithPharmaBalanceSheet = {
    liabilities: [
        { particulars: "Shareholder's Funds", amount: 0, isHeader: true },
        { particulars: "Share Capital", amount: 250000000, isSubItem: true },
        { particulars: "Reserves and Surplus", amount: 1200000000, isSubItem: true },
        { particulars: "Non-Current Liabilities", amount: 0, isHeader: true },
        { particulars: "Long-term Borrowings", amount: 800000000, isSubItem: true },
        { particulars: "Provisions", amount: 45000000, isSubItem: true },
        { particulars: "Current Liabilities", amount: 0, isHeader: true },
        { particulars: "Trade Payables", amount: 250000000, isSubItem: true },
        { particulars: "Other Current Liabilities", amount: 150000000, isSubItem: true },
    ],
    assets: [
        { particulars: "Non-Current Assets", amount: 0, isHeader: true },
        { particulars: "Property, Plant and Equipment", amount: 1800000000, isSubItem: true },
        { particulars: "Goodwill", amount: 150000000, isSubItem: true },
        { particulars: "Other Intangible Assets", amount: 120000000, isSubItem: true },
        { particulars: "Current Assets", amount: 0, isHeader: true },
        { particulars: "Inventories", amount: 350000000, isSubItem: true },
        { particulars: "Trade Receivables", amount: 275000000, isSubItem: true },
    ],
};
zenithPharmaBalanceSheet.assets.push({ particulars: "Cash and Bank Balances", amount: zenithPharmaBalanceSheet.liabilities.reduce((s, i) => s + i.amount, 0) - zenithPharmaBalanceSheet.assets.reduce((s, i) => s + i.amount, 0), isSubItem: true });


export const balanceSheetData: { [key: string]: { liabilities: FinancialItem[], assets: FinancialItem[] } } = {
    "Innovate Solutions Pvt. Ltd.": innovateSolutionsBalanceSheet,
    "Zenith Pharma": zenithPharmaBalanceSheet,
};


interface TrialBalanceItem {
    account: string;
    debit: number;
    credit: number;
}

const innovateSolutionsTrialBalance: TrialBalanceItem[] = [
    { account: "Cash", debit: 10000000, credit: 0 },
    { account: "Accounts Receivable", debit: 105000000, credit: 0 },
    { account: "Inventory", debit: 65000000, credit: 0 },
    { account: "Plant, Property, and Equipment", debit: 450000000, credit: 0 },
    { account: "Intangible Assets", debit: 55000000, credit: 0 },
    { account: "Capital Work-in-Progress", debit: 25000000, credit: 0 },
    { account: "Non-current Investments", debit: 75000000, credit: 0 },
    { account: "Other Current Assets", debit: 0, credit: 0 },
    { account: "Accounts Payable", debit: 0, credit: 88000000 },
    { account: "Short-term Borrowings", debit: 0, credit: 50000000 },
    { account: "Long-term Borrowings", debit: 0, credit: 150000000 },
    { account: "Deferred Tax Liabilities", debit: 0, credit: 12000000 },
    { account: "Other Current Liabilities", debit: 0, credit: 35000000 },
    { account: "Share Capital", debit: 0, credit: 100000000 },
    { account: "Retained Earnings", debit: 0, credit: 350000000 },
];
const totalInnovateDebits = innovateSolutionsTrialBalance.reduce((sum, item) => sum + item.debit, 0);
const totalInnovateCredits = innovateSolutionsTrialBalance.reduce((sum, item) => sum + item.credit, 0);
const otherAssetIdx = innovateSolutionsTrialBalance.findIndex(i => i.account === 'Other Current Assets');
if (otherAssetIdx !== -1) innovateSolutionsTrialBalance[otherAssetIdx].debit = totalInnovateCredits - totalInnovateDebits;


const zenithPharmaTrialBalance: TrialBalanceItem[] = [
    { account: "Cash and Bank Balances", debit: 0, credit: 0 },
    { account: "Accounts Receivable", debit: 275000000, credit: 0 },
    { account: "Inventory", debit: 350000000, credit: 0 },
    { account: "Plant, Property, and Equipment", debit: 1800000000, credit: 0 },
    { account: "Goodwill", debit: 150000000, credit: 0 },
    { account: "Other Intangible Assets", debit: 120000000, credit: 0 },
    { account: "Accounts Payable", debit: 0, credit: 250000000 },
    { account: "Long-term Borrowings", debit: 0, credit: 800000000 },
    { account: "Provisions", debit: 0, credit: 45000000 },
    { account: "Other Current Liabilities", debit: 0, credit: 150000000 },
    { account: "Share Capital", debit: 0, credit: 250000000 },
    { account: "Retained Earnings", debit: 0, credit: 1200000000 },
];
const totalZenithDebits = zenithPharmaTrialBalance.reduce((sum, item) => sum + item.debit, 0);
const totalZenithCredits = zenithPharmaTrialBalance.reduce((sum, item) => sum + item.credit, 0);
const cashIdx = zenithPharmaTrialBalance.findIndex(i => i.account === 'Cash and Bank Balances');
if (cashIdx !== -1) zenithPharmaTrialBalance[cashIdx].debit = totalZenithCredits - totalZenithDebits;


export const trialBalanceData: { [key: string]: TrialBalanceItem[] } = {
    "Innovate Solutions Pvt. Ltd.": innovateSolutionsTrialBalance,
    "Zenith Pharma": zenithPharmaTrialBalance,
};