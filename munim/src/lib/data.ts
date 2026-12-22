export const user = {
  name: "Anjali Sharma",
  email: "anjali.sharma@ca-firm.com",
  role: "Partner / CA",
  avatar: "https://picsum.photos/seed/avatar1/40/40",
};

export const dashboardStats = [
  {
    title: "Total Clients",
    value: "82",
    change: "+12.5%",
    description: "Since last month",
    icon: "Users",
  },
  {
    title: "Pending Tasks",
    value: "48",
    change: "+5",
    description: "This week",
    icon: "ListTodo",
  },
  {
    title: "Invoices to Process",
    value: "312",
    change: "-2.1%",
    description: "Since yesterday",
    icon: "FileJson",
  },
  {
    title: "Anomalies Flagged",
    value: "19",
    change: "+3",
    description: "In last 24h",
    icon: "AlertTriangle",
  },
];

export const monthlyGstCollection = [
  { month: "Jan", collection: 32000000 },
  { month: "Feb", collection: 45000000 },
  { month: "Mar", collection: 28000000 },
  { month: "Apr", collection: 51000000 },
  { month: "May", collection: 48000000 },
  { month: "Jun", collection: 55000000 },
];

export const recentActivities = [
    { client: 'Innovate Solutions Pvt. Ltd.', activity: 'Uploaded 15 new invoices for Q2', date: '2 hours ago', avatar: 'https://picsum.photos/seed/client1/40/40' },
    { client: 'Zenith Pharma', activity: 'GSTR-3B review completed for July', date: '1 day ago', avatar: 'https://picsum.photos/seed/client6/40/40' },
    { client: 'QuantumLeap Tech', activity: 'New client onboarded', date: '2 days ago', avatar: 'https://picsum.photos/seed/client2/40/40' },
    { client: 'Digital Dreams Inc.', activity: 'Audit evidence for FY 23-24 requested', date: '3 days ago', avatar: 'https://picsum.photos/seed/client4/40/40' },
];

export const clients = [
    { id: '1', name: 'Innovate Solutions Pvt. Ltd.', pan: 'ABCDE1234F', gstin: '27ABCDE1234F1Z5', entityType: 'Private Limited', status: 'Active', industry: 'Technology', revenue: '85,00,00,000' },
    { id: '2', name: 'QuantumLeap Tech', pan: 'FGHIJ5678K', gstin: '29FGHIJ5678K1Z9', entityType: 'LLP', status: 'Active', industry: 'AI Research', revenue: '15,50,00,000' },
    { id: '3', name: 'Evergreen Exports', pan: 'KLMNO9012P', gstin: '24KLMNO9012P1Z3', entityType: 'Partnership', status: 'Pending', industry: 'Textiles', revenue: '250,00,00,000' },
    { id: '4', name: 'Digital Dreams Inc.', pan: 'QRSTU3456V', gstin: '33QRSTU3456V1Z1', entityType: 'Private Limited', status: 'Active', industry: 'Media', revenue: '45,70,00,000' },
    { id: '5', name: 'Zenith Pharma', pan: 'BCDEF2345G', gstin: '21BCDEF2345G1Z8', entityType: 'Private Limited', status: 'Active', industry: 'Pharma', revenue: '550,20,00,000' },
];

export const tasks = [
    { client: 'Innovate Solutions Pvt. Ltd.', task: 'Reconcile Q2 bank statements', priority: 'High', owner: 'Ravi Kumar', dueDate: '2024-08-15' },
    { client: 'Zenith Pharma', task: 'Follow up on pending TDS challan', priority: 'High', owner: 'Priya Singh', dueDate: '2024-08-16' },
];

export interface ExtractedInvoice {
    id: string;
    client: string;
    invoiceNumber: string;
    supplierName: string;
    supplierGstin: string;
    invoiceDate: string;
    taxableValue: number;
    cgst: number;
    sgst: number;
    igst: number;
    totalAmount: number;
    imageUrl: string;
}

export const extractedInvoices: ExtractedInvoice[] = [
    { id: 'inv1', client: 'Innovate Solutions Pvt. Ltd.', invoiceNumber: 'TECH-2024-07-001', supplierName: 'Nexus Cloud Services', supplierGstin: '27AAAAA0000A1Z5', invoiceDate: '2024-07-15', taxableValue: 150000, cgst: 13500, sgst: 13500, igst: 0, totalAmount: 177000, imageUrl: 'https://picsum.photos/seed/inv1/800/1100' },
    { id: 'inv3', client: 'Zenith Pharma', invoiceNumber: 'CHEM-056', supplierName: 'Global Chemicals Inc.', supplierGstin: '24CCCCC0000C1Z3', invoiceDate: '2024-07-20', taxableValue: 1250000, cgst: 112500, sgst: 112500, igst: 0, totalAmount: 1475000, imageUrl: 'https://picsum.photos/seed/inv3/800/1100' },
];

export const salesRegister = [
    { invoiceNumber: 'INV-IS-001', client: 'Innovate Solutions Pvt. Ltd.', customerName: 'Client A', amount: 5000000, tax: 900000 },
    { invoiceNumber: 'INV-ZP-001', client: 'Zenith Pharma', customerName: 'Distributor X', amount: 12500000, tax: 2250000 },
];

export const purchaseRegister = [
    { invoiceNumber: 'TECH-2024-07-001', client: 'Innovate Solutions Pvt. Ltd.', supplier: 'Nexus Cloud Services', amount: 150000, tax: 27000 },
    { invoiceNumber: 'CHEM-056', client: 'Zenith Pharma', supplier: 'Global Chemicals Inc.', amount: 1250000, tax: 225000 },
    { invoiceNumber: 'API-1120', client: 'Zenith Pharma', supplier: 'Active Pharma Ingredients', amount: 450000, tax: 22500 },
];

export const gstr2bData = [
    { invoiceNumber: 'TECH-2024-07-001', client: 'Innovate Solutions Pvt. Ltd.', supplierGstin: '27AAAAA0000A1Z5', total: 177000, tax: 27000 },
    { invoiceNumber: 'CHEM-056', client: 'Zenith Pharma', supplierGstin: '24CCCCC0000C1Z3', total: 1475000, tax: 225000 },
    { invoiceNumber: 'API-1120', client: 'Zenith Pharma', supplierGstin: '21DDDDD0000D1Z8', total: 480000, tax: 30000 },
]

export const itcRegister = [
    { client: 'Innovate Solutions Pvt. Ltd.', supplierGstin: '27AAAAA0000A1Z5', invoiceNumber: 'TECH-2024-07-001', taxableValue: 150000, igst: 0, cgst: 13500, sgst: 13500, status: 'Available', remarks: 'ITC Available as per GSTR-2B' },
    { client: 'Zenith Pharma', supplierGstin: '24CCCCC0000C1Z3', invoiceNumber: 'CHEM-056', taxableValue: 1250000, igst: 0, cgst: 112500, sgst: 112500, status: 'Available', remarks: 'ITC Available as per GSTR-2B' },
    { client: 'Zenith Pharma', supplierGstin: '21DDDDD0000D1Z8', invoiceNumber: 'API-1120', taxableValue: 450000, igst: 22500, cgst: 0, sgst: 0, status: 'Mismatch', remarks: 'Value mismatch vs GSTR-2B' },
];

export const complianceDeadlines = [
    { date: '2024-07-31', type: 'Income Tax', task: 'ITR Filing (Non-Audit)', description: 'Due date for filing ITR for individuals.' },
    { date: '2024-08-11', type: 'GST', task: 'GSTR-1 Filing', description: 'Monthly GSTR-1 for turnover > ₹5 cr.' },
];

export const journalEntries = [
    { id: 1, client: 'Innovate Solutions Pvt. Ltd.', date: '2024-04-05', account: 'Salaries', description: 'April Payroll', amount: 12500000, postedBy: 'Ravi Kumar' },
    { id: 7, client: 'Innovate Solutions Pvt. Ltd.', date: '2024-06-29', account: 'Depreciation', description: 'Adjustment', amount: 85000, postedBy: 'Admin' },
    { id: 8, client: 'Zenith Pharma', date: '2024-04-07', account: 'Raw Material', description: 'API Batch #459', amount: 58000000, postedBy: 'Amit Patel' },
    { id: 13, client: 'Zenith Pharma', date: '2024-06-30', account: 'Bad Debt Provision', description: 'Q1 Provision', amount: 5000000, postedBy: 'Anjali Sharma' },
];