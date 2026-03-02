import { useEffect, useState } from "react";
import { Plus, FileText, Eye, Trash2, Printer, Pencil } from "lucide-react";
import { useCurrency, CURRENCIES } from "@/contexts/CurrencyContext";
import { Button } from "@/components/ui/button";
import { storage } from "@/lib/storage";
import { Invoice, InvoiceItem, Customer, Product } from "@/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

const Invoices = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [viewInvoice, setViewInvoice] = useState<Invoice | null>(null);
  const [editInvoice, setEditInvoice] = useState<Invoice | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const { toast } = useToast();
  const { formatPrice, formatPriceWithCurrency, currency } = useCurrency();

  const [formData, setFormData] = useState({
    customerId: "",
    items: [] as InvoiceItem[],
    tax: "0",
    discount: "0",
    dueDate: "",
    notes: "",
    status: "pending" as "paid" | "pending" | "overdue",
  });

  const [currentItem, setCurrentItem] = useState({
    productId: "",
    quantity: "1",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setInvoices(storage.getInvoices());
    setCustomers(storage.getCustomers());
    setProducts(storage.getProducts());
  };

  const handleAddItem = () => {
    const product = products.find((p) => p.id === currentItem.productId);
    if (!product) return;

    const quantity = parseInt(currentItem.quantity);
    if (quantity > product.currentStock) {
      toast({
        title: "Insufficient stock",
        description: `Only ${product.currentStock} units available`,
        variant: "destructive",
      });
      return;
    }

    const newItem: InvoiceItem = {
      productId: product.id,
      productName: product.name,
      quantity,
      unitPrice: product.price,
      total: product.price * quantity,
    };

    setFormData({
      ...formData,
      items: [...formData.items, newItem],
    });

    setCurrentItem({ productId: "", quantity: "1" });
  };

  const handleRemoveItem = (index: number) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const calculateTotals = () => {
    const subtotal = formData.items.reduce((sum, item) => sum + item.total, 0);
    const tax = (subtotal * parseFloat(formData.tax)) / 100;
    const discount = parseFloat(formData.discount);
    const total = subtotal + tax - discount;
    return { subtotal, tax, discount, total };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.items.length === 0) {
      toast({
        title: "No items",
        description: "Please add at least one item to the invoice",
        variant: "destructive",
      });
      return;
    }

    const customer = customers.find((c) => c.id === formData.customerId);
    if (!customer) return;

    const { subtotal, tax, discount, total } = calculateTotals();

    const newInvoice: Invoice = {
      id: crypto.randomUUID(),
      invoiceNumber: storage.generateInvoiceNumber(),
      customerId: customer.id,
      customerName: customer.name,
      items: formData.items,
      subtotal,
      tax,
      discount,
      total,
      status: formData.status,
      date: new Date().toISOString(),
      dueDate: formData.dueDate,
      notes: formData.notes,
      currency: currency.code,
    };

    storage.addInvoice(newInvoice);
    
    // Update product stock
    formData.items.forEach((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (product) {
        storage.updateProduct(product.id, {
          currentStock: product.currentStock - item.quantity,
          sold: product.sold + item.quantity,
        });
      }
    });

    toast({ title: "Invoice created successfully" });
    setIsDialogOpen(false);
    resetForm();
    loadData();
  };

  const handleUpdateStatus = (id: string, status: "paid" | "pending" | "overdue") => {
    storage.updateInvoice(id, { status });
    toast({ title: "Invoice status updated" });
    loadData();
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this invoice?")) {
      storage.deleteInvoice(id);
      toast({ title: "Invoice deleted successfully" });
      loadData();
    }
  };

  const handleEditInvoice = (invoice: Invoice) => {
    setEditInvoice(invoice);
    setFormData({
      customerId: invoice.customerId,
      items: invoice.items,
      tax: ((invoice.tax / invoice.subtotal) * 100).toFixed(2),
      discount: invoice.discount.toString(),
      dueDate: invoice.dueDate.split('T')[0],
      notes: invoice.notes || "",
      status: invoice.status,
    });
    setIsEditMode(true);
    setIsDialogOpen(true);
  };

  const handleUpdateInvoice = (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.items.length === 0) {
      toast({
        title: "No items",
        description: "Please add at least one item to the invoice",
        variant: "destructive",
      });
      return;
    }

    if (!editInvoice) return;

    const { subtotal, tax, discount, total } = calculateTotals();

    const updatedInvoice: Partial<Invoice> = {
      items: formData.items,
      subtotal,
      tax,
      discount,
      total,
      status: formData.status,
      dueDate: formData.dueDate,
      notes: formData.notes,
    };

    storage.updateInvoice(editInvoice.id, updatedInvoice);
    
    toast({ title: "Invoice updated successfully" });
    setIsDialogOpen(false);
    setIsEditMode(false);
    setEditInvoice(null);
    resetForm();
    loadData();
  };

  const resetForm = () => {
    setFormData({
      customerId: "",
      items: [],
      tax: "0",
      discount: "0",
      dueDate: "",
      notes: "",
      status: "pending",
    });
    setCurrentItem({ productId: "", quantity: "1" });
    setIsEditMode(false);
    setEditInvoice(null);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return <Badge className="bg-success">Paid</Badge>;
      case "overdue":
        return <Badge variant="destructive">Overdue</Badge>;
      default:
        return <Badge className="bg-warning">Pending</Badge>;
    }
  };

  const handlePrint = (invoice: Invoice) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const customer = customers.find(c => c.id === invoice.customerId);
    const invoiceCurrency = CURRENCIES.find(c => c.code === invoice.currency) || currency;
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice ${invoice.invoiceNumber}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: Arial, sans-serif; 
              padding: 40px; 
              color: #333;
            }
            .header { 
              display: flex; 
              justify-content: space-between; 
              margin-bottom: 40px;
              border-bottom: 2px solid #333;
              padding-bottom: 20px;
            }
            .company { font-size: 24px; font-weight: bold; }
            .invoice-title { font-size: 32px; font-weight: bold; color: #666; }
            .info-section { 
              display: grid; 
              grid-template-columns: 1fr 1fr; 
              gap: 30px; 
              margin-bottom: 30px; 
            }
            .info-box h3 { 
              font-size: 12px; 
              text-transform: uppercase; 
              color: #666; 
              margin-bottom: 8px; 
            }
            .info-box p { margin: 4px 0; }
            table { 
              width: 100%; 
              border-collapse: collapse; 
              margin: 30px 0; 
            }
            th { 
              background: #f5f5f5; 
              padding: 12px; 
              text-align: left; 
              border-bottom: 2px solid #333; 
            }
            td { 
              padding: 12px; 
              border-bottom: 1px solid #ddd; 
            }
            .totals { 
              margin-left: auto; 
              width: 300px; 
              margin-top: 20px; 
            }
            .totals-row { 
              display: flex; 
              justify-content: space-between; 
              padding: 8px 0; 
            }
            .total-final { 
              border-top: 2px solid #333; 
              margin-top: 10px; 
              padding-top: 10px; 
              font-size: 18px; 
              font-weight: bold; 
            }
            .notes { 
              margin-top: 40px; 
              padding: 15px; 
              background: #f9f9f9; 
              border-left: 4px solid #333; 
            }
            .notes h3 { margin-bottom: 8px; }
            .footer { 
              margin-top: 60px; 
              text-align: center; 
              color: #666; 
              font-size: 12px; 
              border-top: 1px solid #ddd; 
              padding-top: 20px; 
            }
            .status-badge {
              display: inline-block;
              padding: 4px 12px;
              border-radius: 4px;
              font-size: 12px;
              font-weight: bold;
            }
            .status-paid { background: #10b981; color: white; }
            .status-pending { background: #f59e0b; color: white; }
            .status-overdue { background: #ef4444; color: white; }
            @media print {
              body { padding: 20px; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="company">Sports Shop</div>
              <p>Your Sports Equipment Store</p>
            </div>
            <div style="text-align: right;">
              <div class="invoice-title">INVOICE</div>
              <p>${invoice.invoiceNumber}</p>
            </div>
          </div>

          <div class="info-section">
            <div class="info-box">
              <h3>Bill To:</h3>
              <p><strong>${invoice.customerName}</strong></p>
              ${customer?.email ? `<p>${customer.email}</p>` : ''}
              ${customer?.phone ? `<p>${customer.phone}</p>` : ''}
              ${customer?.address ? `<p>${customer.address}</p>` : ''}
              ${customer?.city ? `<p>${customer.city}</p>` : ''}
            </div>
            <div class="info-box" style="text-align: right;">
              <h3>Invoice Details:</h3>
              <p><strong>Date:</strong> ${new Date(invoice.date).toLocaleDateString()}</p>
              <p><strong>Due Date:</strong> ${new Date(invoice.dueDate).toLocaleDateString()}</p>
              <p><strong>Status:</strong> <span class="status-badge status-${invoice.status}">${invoice.status.toUpperCase()}</span></p>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Item Description</th>
                <th style="text-align: center;">Quantity</th>
                <th style="text-align: right;">Unit Price</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${invoice.items.map(item => `
                <tr>
                  <td>${item.productName}</td>
                  <td style="text-align: center;">${item.quantity}</td>
                  <td style="text-align: right;">${invoiceCurrency.symbol}${item.unitPrice.toFixed(2)}</td>
                  <td style="text-align: right;">${invoiceCurrency.symbol}${item.total.toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="totals">
            <div class="totals-row">
              <span>Subtotal:</span>
              <span>${invoiceCurrency.symbol}${invoice.subtotal.toFixed(2)}</span>
            </div>
            <div class="totals-row">
              <span>Tax:</span>
              <span>${invoiceCurrency.symbol}${invoice.tax.toFixed(2)}</span>
            </div>
            <div class="totals-row">
              <span>Discount:</span>
              <span>-${invoiceCurrency.symbol}${invoice.discount.toFixed(2)}</span>
            </div>
            <div class="totals-row total-final">
              <span>Total Due:</span>
              <span>${invoiceCurrency.symbol}${invoice.total.toFixed(2)}</span>
            </div>
          </div>

          ${invoice.notes ? `
            <div class="notes">
              <h3>Notes:</h3>
              <p>${invoice.notes}</p>
            </div>
          ` : ''}

          <div class="footer">
            <p>Thank you for your business!</p>
            <p>If you have any questions about this invoice, please contact us.</p>
          </div>

          <script>
            window.onload = function() {
              window.print();
              window.onafterprint = function() {
                window.close();
              }
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const { subtotal, tax, discount, total } = calculateTotals();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Invoices</h1>
          <p className="text-muted-foreground">Create and manage customer invoices</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              Create Invoice
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{isEditMode ? "Edit Invoice" : "Create New Invoice"}</DialogTitle>
              <DialogDescription>
                {isEditMode ? "Modify invoice items and transaction details" : "Select customer and add products to create an invoice"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={isEditMode ? handleUpdateInvoice : handleSubmit}>
              <div className="grid gap-6 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="customerId">Customer *</Label>
                    <Select
                      value={formData.customerId}
                      onValueChange={(value) => setFormData({ ...formData, customerId: value })}
                      required
                      disabled={isEditMode}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select customer" />
                      </SelectTrigger>
                      <SelectContent>
                        {customers.map((customer) => (
                          <SelectItem key={customer.id} value={customer.id}>
                            {customer.name} - {customer.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dueDate">Due Date *</Label>
                    <Input
                      id="dueDate"
                      type="date"
                      value={formData.dueDate}
                      onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="border rounded-lg p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Add Items</h3>
                    <p className="text-sm text-muted-foreground">Add at least one item to create the invoice</p>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="col-span-2 space-y-2">
                      <Label>Product</Label>
                      <Select
                        value={currentItem.productId}
                        onValueChange={(value) => setCurrentItem({ ...currentItem, productId: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select product" />
                        </SelectTrigger>
                        <SelectContent>
                          {products
                            .filter((p) => p.currentStock > 0)
                            .map((product) => (
                              <SelectItem key={product.id} value={product.id}>
                                {product.name} - {formatPrice(product.price)} (Stock: {product.currentStock})
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Quantity</Label>
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          min="1"
                          value={currentItem.quantity}
                          onChange={(e) => setCurrentItem({ ...currentItem, quantity: e.target.value })}
                        />
                        <Button type="button" onClick={handleAddItem} disabled={!currentItem.productId}>
                          Add
                        </Button>
                      </div>
                    </div>
                  </div>

                  {formData.items.length > 0 && (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Product</TableHead>
                          <TableHead>Qty</TableHead>
                          <TableHead>Price</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {formData.items.map((item, index) => (
                          <TableRow key={index}>
                            <TableCell>{item.productName}</TableCell>
                            <TableCell>{item.quantity}</TableCell>
                            <TableCell>{formatPrice(item.unitPrice)}</TableCell>
                            <TableCell>{formatPrice(item.total)}</TableCell>
                            <TableCell>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveItem(index)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tax">Tax (%)</Label>
                    <Input
                      id="tax"
                      type="number"
                      step="0.01"
                      value={formData.tax}
                      onChange={(e) => setFormData({ ...formData, tax: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="discount">Discount ($)</Label>
                    <Input
                      id="discount"
                      type="number"
                      step="0.01"
                      value={formData.discount}
                      onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                    />
                  </div>
                </div>

                {formData.items.length > 0 && (
                  <div className="rounded-lg bg-muted p-4 space-y-2">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>{formatPrice(subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tax:</span>
                      <span>{formatPrice(tax)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Discount:</span>
                      <span>-{formatPrice(discount)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold pt-2 border-t">
                      <span>Total:</span>
                      <span className="text-primary">{formatPrice(total)}</span>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={3}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button 
                  type="submit" 
                  disabled={formData.items.length === 0}
                >
                  {isEditMode ? "Update Invoice" : "Create Invoice"}
                </Button>
                {formData.items.length === 0 && (
                  <p className="text-sm text-muted-foreground">Add items to enable {isEditMode ? "update" : "creation"}</p>
                )}
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invoice History</CardTitle>
          <CardDescription>All customer invoices and billing records</CardDescription>
        </CardHeader>
        <CardContent>
          {invoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No invoices yet</h3>
              <p className="text-muted-foreground mb-4">Create your first invoice for a customer</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...invoices].reverse().map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                    <TableCell>{invoice.customerName}</TableCell>
                    <TableCell>{new Date(invoice.date).toLocaleDateString()}</TableCell>
                    <TableCell>{new Date(invoice.dueDate).toLocaleDateString()}</TableCell>
                    <TableCell className="font-semibold">{formatPriceWithCurrency(invoice.total, invoice.currency)}</TableCell>
                    <TableCell>
                      <Select
                        value={invoice.status}
                        onValueChange={(value: any) => handleUpdateStatus(invoice.id, value)}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue>{getStatusBadge(invoice.status)}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="paid">Paid</SelectItem>
                          <SelectItem value="overdue">Overdue</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handlePrint(invoice)}
                        >
                          <Printer className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewInvoice(invoice)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditInvoice(invoice)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(invoice.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {viewInvoice && (
        <Dialog open={!!viewInvoice} onOpenChange={() => setViewInvoice(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between">
                <span>Invoice Details - {viewInvoice.invoiceNumber}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePrint(viewInvoice)}
                  className="ml-4"
                >
                  <Printer className="mr-2 h-4 w-4" />
                  Print
                </Button>
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold mb-1">Customer</h4>
                  <p className="text-sm">{viewInvoice.customerName}</p>
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Status</h4>
                  {getStatusBadge(viewInvoice.status)}
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Issue Date</h4>
                  <p className="text-sm">{new Date(viewInvoice.date).toLocaleDateString()}</p>
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Due Date</h4>
                  <p className="text-sm">{new Date(viewInvoice.dueDate).toLocaleDateString()}</p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Items</h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Qty</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewInvoice.items.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell>{item.productName}</TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell>{formatPriceWithCurrency(item.unitPrice, viewInvoice.currency)}</TableCell>
                        <TableCell>{formatPriceWithCurrency(item.total, viewInvoice.currency)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="rounded-lg bg-muted p-4 space-y-2">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>{formatPriceWithCurrency(viewInvoice.subtotal, viewInvoice.currency)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax:</span>
                  <span>{formatPriceWithCurrency(viewInvoice.tax, viewInvoice.currency)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Discount:</span>
                  <span>-{formatPriceWithCurrency(viewInvoice.discount, viewInvoice.currency)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t">
                  <span>Total:</span>
                  <span className="text-primary">{formatPriceWithCurrency(viewInvoice.total, viewInvoice.currency)}</span>
                </div>
              </div>

              {viewInvoice.notes && (
                <div>
                  <h4 className="font-semibold mb-1">Notes</h4>
                  <p className="text-sm text-muted-foreground">{viewInvoice.notes}</p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default Invoices;
