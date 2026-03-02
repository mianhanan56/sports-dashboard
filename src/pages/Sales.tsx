import { useEffect, useState } from "react";
import { Plus, ShoppingCart, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { storage } from "@/lib/storage";
import { Product, Sale } from "@/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useCurrency } from "@/contexts/CurrencyContext";

const Sales = () => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isReturnDialogOpen, setIsReturnDialogOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const { toast } = useToast();
  const { formatPrice, formatPriceWithCurrency, currency } = useCurrency();

  const [formData, setFormData] = useState({
    productId: "",
    quantity: "",
    customerName: "",
  });

  const [returnData, setReturnData] = useState({
    quantity: "",
    reason: "",
    type: "return" as "return" | "exchange",
    exchangeProductId: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setSales(storage.getSales());
    setProducts(storage.getProducts());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const product = products.find((p) => p.id === formData.productId);
    if (!product) {
      toast({ title: "Product not found", variant: "destructive" });
      return;
    }

    const quantity = parseInt(formData.quantity);
    if (quantity > product.currentStock) {
      toast({
        title: "Insufficient stock",
        description: `Only ${product.currentStock} units available`,
        variant: "destructive",
      });
      return;
    }

    const newSale: Sale = {
      id: crypto.randomUUID(),
      productId: product.id,
      productName: product.name,
      quantity,
      unitPrice: product.price,
      totalPrice: product.price * quantity,
      customerName: formData.customerName || undefined,
      currency: currency.code,
      date: new Date().toISOString(),
      returned: 0,
    };

    storage.addSale(newSale);
    toast({ title: "Sale recorded successfully" });
    setIsDialogOpen(false);
    resetForm();
    loadData();
  };

  const handleReturn = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedSale) return;

    const returnQty = parseInt(returnData.quantity);
    const alreadyReturned = selectedSale.returned || 0;
    const maxReturnable = selectedSale.quantity - alreadyReturned;

    if (returnQty > maxReturnable) {
      toast({
        title: "Invalid return quantity",
        description: `Only ${maxReturnable} units can be returned`,
        variant: "destructive",
      });
      return;
    }

    const updatedSales = sales.map((s) =>
      s.id === selectedSale.id
        ? { ...s, returned: alreadyReturned + returnQty }
        : s
    );
    storage.saveSales(updatedSales);

    const products = storage.getProducts();
    const product = products.find((p) => p.id === selectedSale.productId);
    if (product) {
      product.currentStock += returnQty;
      product.sold -= returnQty;
      storage.saveProducts(products);
    }

    if (returnData.type === "exchange" && returnData.exchangeProductId) {
      const exchangeProduct = products.find((p) => p.id === returnData.exchangeProductId);
      if (exchangeProduct && exchangeProduct.currentStock >= returnQty) {
        const newSale: Sale = {
          id: crypto.randomUUID(),
          productId: exchangeProduct.id,
          productName: exchangeProduct.name,
          quantity: returnQty,
          unitPrice: exchangeProduct.price,
          totalPrice: exchangeProduct.price * returnQty,
          customerName: selectedSale.customerName,
          currency: currency.code,
          date: new Date().toISOString(),
          returned: 0,
        };
        storage.addSale(newSale);
        toast({ title: "Exchange processed successfully" });
      } else {
        toast({
          title: "Exchange product not available",
          description: "Insufficient stock for exchange product",
          variant: "destructive",
        });
      }
    } else {
      toast({ title: "Return processed successfully" });
    }

    setIsReturnDialogOpen(false);
    resetReturnForm();
    loadData();
  };

  const resetForm = () => {
    setFormData({ productId: "", quantity: "", customerName: "" });
  };

  const resetReturnForm = () => {
    setReturnData({ quantity: "", reason: "", type: "return", exchangeProductId: "" });
    setSelectedSale(null);
  };

  const openReturnDialog = (sale: Sale) => {
    setSelectedSale(sale);
    setIsReturnDialogOpen(true);
  };

  const selectedProduct = products.find((p) => p.id === formData.productId);
  const maxReturnable = selectedSale ? selectedSale.quantity - (selectedSale.returned || 0) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Sales</h1>
          <p className="text-muted-foreground text-sm sm:text-base">Record and track all sales transactions</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              Record Sale
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Record New Sale</DialogTitle>
              <DialogDescription>Enter the sale details to update inventory</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="productId">Product *</Label>
                  <Select
                    value={formData.productId}
                    onValueChange={(value) => setFormData({ ...formData, productId: value })}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a product" />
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

                {selectedProduct && (
                  <div className="rounded-lg bg-muted p-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Available Stock:</span>
                      <span className="font-semibold">{selectedProduct.currentStock} units</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Unit Price:</span>
                      <span className="font-semibold">{formatPrice(selectedProduct.price)}</span>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity *</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    max={selectedProduct?.currentStock || 0}
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    required
                  />
                </div>

                {formData.quantity && selectedProduct && (
                  <div className="rounded-lg bg-primary/10 p-4">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold">Total Amount:</span>
                      <span className="text-2xl font-bold text-primary">
                        {formatPrice(parseFloat(formData.quantity) * selectedProduct.price)}
                      </span>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="customerName">Customer Name (Optional)</Label>
                  <Input
                    id="customerName"
                    value={formData.customerName}
                    onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">Record Sale</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Return/Exchange Dialog */}
      <Dialog open={isReturnDialogOpen} onOpenChange={setIsReturnDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Process Return / Exchange</DialogTitle>
            <DialogDescription>
              {selectedSale && (
                <span>
                  Return or exchange items from sale of <strong>{selectedSale.productName}</strong>
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReturn}>
            <div className="grid gap-4 py-4">
              {selectedSale && (
                <div className="rounded-lg bg-muted p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Original Quantity:</span>
                    <span className="font-semibold">{selectedSale.quantity} units</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Already Returned:</span>
                    <span className="font-semibold">{selectedSale.returned || 0} units</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Returnable:</span>
                    <span className="font-semibold text-primary">{maxReturnable} units</span>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label>Type *</Label>
                <Select
                  value={returnData.type}
                  onValueChange={(value: "return" | "exchange") =>
                    setReturnData({ ...returnData, type: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="return">Return (Refund)</SelectItem>
                    <SelectItem value="exchange">Exchange (Different Product)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="returnQuantity">Quantity to Return *</Label>
                <Input
                  id="returnQuantity"
                  type="number"
                  min="1"
                  max={maxReturnable}
                  value={returnData.quantity}
                  onChange={(e) => setReturnData({ ...returnData, quantity: e.target.value })}
                  required
                />
              </div>

              {returnData.type === "exchange" && (
                <div className="space-y-2">
                  <Label>Exchange For *</Label>
                  <Select
                    value={returnData.exchangeProductId}
                    onValueChange={(value) =>
                      setReturnData({ ...returnData, exchangeProductId: value })
                    }
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select product for exchange" />
                    </SelectTrigger>
                    <SelectContent>
                      {products
                        .filter((p) => p.currentStock >= parseInt(returnData.quantity || "1"))
                        .map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.name} - {formatPrice(product.price)} (Stock: {product.currentStock})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="reason">Reason (Optional)</Label>
                <Textarea
                  id="reason"
                  placeholder="Enter reason for return/exchange..."
                  value={returnData.reason}
                  onChange={(e) => setReturnData({ ...returnData, reason: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsReturnDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                {returnData.type === "exchange" ? "Process Exchange" : "Process Return"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader>
          <CardTitle>Sales History</CardTitle>
          <CardDescription>Complete record of all transactions</CardDescription>
        </CardHeader>
        <CardContent>
          {sales.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ShoppingCart className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No sales recorded yet</h3>
              <p className="text-muted-foreground mb-4">Start by recording your first sale</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Returned</TableHead>
                    <TableHead>Unit Price</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...sales].reverse().map((sale) => {
                    const returned = sale.returned || 0;
                    const isFullyReturned = returned >= sale.quantity;
                    const isPartiallyReturned = returned > 0 && returned < sale.quantity;

                    return (
                      <TableRow key={sale.id}>
                        <TableCell className="whitespace-nowrap">
                          {new Date(sale.date).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="font-medium">{sale.productName}</TableCell>
                        <TableCell>{sale.customerName || "—"}</TableCell>
                        <TableCell>{sale.quantity}</TableCell>
                        <TableCell>
                          {returned > 0 ? (
                            <Badge variant="secondary">{returned}</Badge>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell>{formatPriceWithCurrency(sale.unitPrice, sale.currency)}</TableCell>
                        <TableCell className="font-semibold">
                          {formatPriceWithCurrency(sale.totalPrice, sale.currency)}
                        </TableCell>
                        <TableCell>
                          {isFullyReturned ? (
                            <Badge variant="destructive">Returned</Badge>
                          ) : isPartiallyReturned ? (
                            <Badge variant="outline" className="border-amber-500 text-amber-600">
                              Partial Return
                            </Badge>
                          ) : (
                            <Badge variant="default">Completed</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {!isFullyReturned && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openReturnDialog(sale)}
                            >
                              <RotateCcw className="h-4 w-4 mr-1" />
                              Return
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Sales;
