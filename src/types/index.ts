export type ProductSize = 'M0' | 'M1' | 'M2' | 'M3' | 'M4' | 'M5' | 'M6' | 'A1' | 'A2' | 'A3' | 'A4' | 'A5' | 'A6';

export interface SizeStock {
  size: ProductSize;
  color: string;
  stockIn: number;
  stockOut: number;
  balance: number; // balance = stockIn - stockOut
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  costPrice?: number;
  initialStock: number; // Deprecated but kept for backward compatibility
  currentStock: number; // Deprecated but kept for backward compatibility
  sold: number;
  image?: string;
  description?: string;
  sku: string;
  barcode?: string;
  color?: string; // Deprecated, use colors array instead
  colors: string[]; // Array of available colors for this product
  brand?: string;
  supplier?: string;
  location?: string;
  reorderLevel?: number;
  maxStock?: number;
  size?: string; // Deprecated, use sizeVariants instead
  sizeVariants: SizeStock[]; // New field for size-based stock tracking
  weight?: string;
  dimensions?: string;
  warranty?: string;
  expiryDate?: string;
  status?: "active" | "discontinued" | "out-of-stock";
  tags?: string;
  notes?: string;
  taxRate?: number;
  currency?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Sale {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  customerName?: string;
  currency?: string;
  date: string;
  returned?: number;
}

export interface DashboardStats {
  totalProducts: number;
  totalSales: number;
  totalRevenue: number;
  lowStockProducts: number;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address?: string;
  city?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  status: "paid" | "pending" | "overdue";
  date: string;
  dueDate: string;
  notes?: string;
  currency?: string;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string;
  position: string;
  salary: number;
  hireDate: string;
  status: "active" | "inactive";
  currency?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  type: "income" | "expense";
  category: string;
  amount: number;
  description: string;
  reference?: string;
  customerId?: string;
  customerName?: string;
  date: string;
  currency?: string;
  createdAt: string;
}
