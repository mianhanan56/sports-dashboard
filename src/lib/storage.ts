import { Product, Sale, Customer, Invoice, Employee, Transaction, ProductSize, SizeStock } from "@/types";

const PRODUCTS_KEY = "sports_shop_products";
const SALES_KEY = "sports_shop_sales";
const CUSTOMERS_KEY = "sports_shop_customers";
const INVOICES_KEY = "sports_shop_invoices";
const EMPLOYEES_KEY = "sports_shop_employees";
const TRANSACTIONS_KEY = "sports_shop_transactions";

// Helper function to initialize size variants with colors
const initializeSizeVariants = (colors: string[] = ['Default']): SizeStock[] => {
  const sizes: ProductSize[] = ['M0', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6'];
  const variants: SizeStock[] = [];
  
  colors.forEach(color => {
    sizes.forEach(size => {
      variants.push({
        size,
        color,
        stockIn: 0,
        stockOut: 0,
        balance: 0
      });
    });
  });
  
  return variants;
};

export const storage = {
  // Products
  getProducts: (): Product[] => {
    const data = localStorage.getItem(PRODUCTS_KEY);
    const products: Product[] = data ? JSON.parse(data) : [];
    
    // Migrate old products to include colors and updated sizeVariants
    let needsMigration = false;
    const migratedProducts = products.map(product => {
      let updated = { ...product };
      
      // Add colors array if missing
      if (!updated.colors || updated.colors.length === 0) {
        needsMigration = true;
        // Use existing color field or default
        updated.colors = updated.color ? [updated.color] : ['Default'];
      }
      
      // Update size variants to include color field
      if (!updated.sizeVariants || updated.sizeVariants.length === 0) {
        needsMigration = true;
        updated.sizeVariants = initializeSizeVariants(updated.colors);
      } else {
        // Check if existing variants have color field
        const hasColorField = updated.sizeVariants.some((sv: any) => 'color' in sv);
        if (!hasColorField) {
          needsMigration = true;
          // Assign existing variants to first color, create variants for other colors
          const firstColor = updated.colors[0];
          const existingVariants = updated.sizeVariants.map((sv: any) => ({
            ...sv,
            color: firstColor
          }));
          
          // Add variants for other colors
          const otherColorVariants: SizeStock[] = [];
          updated.colors.slice(1).forEach(color => {
            updated.sizeVariants.forEach((sv: any) => {
              otherColorVariants.push({
                size: sv.size,
                color,
                stockIn: 0,
                stockOut: 0,
                balance: 0
              });
            });
          });
          
          updated.sizeVariants = [...existingVariants, ...otherColorVariants];
        }
      }
      
      return updated;
    });
    
    if (needsMigration) {
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(migratedProducts));
      return migratedProducts;
    }
    
    return products;
  },

  saveProducts: (products: Product[]) => {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
  },

  addProduct: (product: Product) => {
    const products = storage.getProducts();
    products.push(product);
    storage.saveProducts(products);
  },

  updateProduct: (id: string, updatedProduct: Partial<Product>) => {
    const products = storage.getProducts();
    const index = products.findIndex((p) => p.id === id);
    if (index !== -1) {
      products[index] = { ...products[index], ...updatedProduct, updatedAt: new Date().toISOString() };
      storage.saveProducts(products);
    }
  },

  deleteProduct: (id: string) => {
    const products = storage.getProducts().filter((p) => p.id !== id);
    storage.saveProducts(products);
  },

  // Sales
  getSales: (): Sale[] => {
    const data = localStorage.getItem(SALES_KEY);
    return data ? JSON.parse(data) : [];
  },

  saveSales: (sales: Sale[]) => {
    localStorage.setItem(SALES_KEY, JSON.stringify(sales));
  },

  addSale: (sale: Sale) => {
    const sales = storage.getSales();
    sales.push(sale);
    storage.saveSales(sales);
    
    // Update product stock
    const products = storage.getProducts();
    const product = products.find((p) => p.id === sale.productId);
    if (product) {
      product.currentStock -= sale.quantity;
      product.sold += sale.quantity;
      storage.saveProducts(products);
    }
  },

  // Customers
  getCustomers: (): Customer[] => {
    const data = localStorage.getItem(CUSTOMERS_KEY);
    return data ? JSON.parse(data) : [];
  },

  saveCustomers: (customers: Customer[]) => {
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
  },

  addCustomer: (customer: Customer) => {
    const customers = storage.getCustomers();
    customers.push(customer);
    storage.saveCustomers(customers);
  },

  updateCustomer: (id: string, updatedCustomer: Partial<Customer>) => {
    const customers = storage.getCustomers();
    const index = customers.findIndex((c) => c.id === id);
    if (index !== -1) {
      customers[index] = { ...customers[index], ...updatedCustomer, updatedAt: new Date().toISOString() };
      storage.saveCustomers(customers);
    }
  },

  deleteCustomer: (id: string) => {
    const customers = storage.getCustomers().filter((c) => c.id !== id);
    storage.saveCustomers(customers);
  },

  // Invoices
  getInvoices: (): Invoice[] => {
    const data = localStorage.getItem(INVOICES_KEY);
    return data ? JSON.parse(data) : [];
  },

  saveInvoices: (invoices: Invoice[]) => {
    localStorage.setItem(INVOICES_KEY, JSON.stringify(invoices));
  },

  addInvoice: (invoice: Invoice) => {
    const invoices = storage.getInvoices();
    invoices.push(invoice);
    storage.saveInvoices(invoices);
  },

  updateInvoice: (id: string, updatedInvoice: Partial<Invoice>) => {
    const invoices = storage.getInvoices();
    const index = invoices.findIndex((i) => i.id === id);
    if (index !== -1) {
      invoices[index] = { ...invoices[index], ...updatedInvoice };
      storage.saveInvoices(invoices);
    }
  },

  deleteInvoice: (id: string) => {
    const invoices = storage.getInvoices().filter((i) => i.id !== id);
    storage.saveInvoices(invoices);
  },

  generateInvoiceNumber: (): string => {
    const invoices = storage.getInvoices();
    const count = invoices.length + 1;
    return `INV-${new Date().getFullYear()}-${String(count).padStart(4, '0')}`;
  },

  // Employees
  getEmployees: (): Employee[] => {
    const data = localStorage.getItem(EMPLOYEES_KEY);
    return data ? JSON.parse(data) : [];
  },

  saveEmployees: (employees: Employee[]) => {
    localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(employees));
  },

  addEmployee: (employee: Employee) => {
    const employees = storage.getEmployees();
    employees.push(employee);
    storage.saveEmployees(employees);
  },

  updateEmployee: (id: string, updatedEmployee: Partial<Employee>) => {
    const employees = storage.getEmployees();
    const index = employees.findIndex((e) => e.id === id);
    if (index !== -1) {
      employees[index] = { ...employees[index], ...updatedEmployee, updatedAt: new Date().toISOString() };
      storage.saveEmployees(employees);
    }
  },

  deleteEmployee: (id: string) => {
    const employees = storage.getEmployees().filter((e) => e.id !== id);
    storage.saveEmployees(employees);
  },

  // Transactions
  getTransactions: (): Transaction[] => {
    const data = localStorage.getItem(TRANSACTIONS_KEY);
    return data ? JSON.parse(data) : [];
  },

  saveTransactions: (transactions: Transaction[]) => {
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
  },

  addTransaction: (transaction: Transaction) => {
    const transactions = storage.getTransactions();
    transactions.push(transaction);
    storage.saveTransactions(transactions);
  },

  deleteTransaction: (id: string) => {
    const transactions = storage.getTransactions().filter((t) => t.id !== id);
    storage.saveTransactions(transactions);
  },
};
