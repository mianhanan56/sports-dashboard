import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Package, Search, ArrowUpCircle, ArrowDownCircle } from "lucide-react";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Button } from "@/components/ui/button";
import { storage } from "@/lib/storage";
import { Product, ProductSize, SizeStock } from "@/types";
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
import { useToast } from "@/hooks/use-toast";

const Products = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchDate, setSearchDate] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showSizeDialog, setShowSizeDialog] = useState(false);
  const [showStockDialog, setShowStockDialog] = useState(false);
  const [selectedSize, setSelectedSize] = useState<ProductSize | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [stockOperation, setStockOperation] = useState<'in' | 'out'>('in');
  const [stockQuantity, setStockQuantity] = useState("");
  const [newColor, setNewColor] = useState("");
  const [productColors, setProductColors] = useState<string[]>([]);
  const { toast } = useToast();
  const { formatPrice, formatPriceWithCurrency, currency } = useCurrency();

  // Available sizes in correct order
  const availableSizes: ProductSize[] = ['M0', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6'];

  const [formData, setFormData] = useState({
    name: "",
    category: "",
    price: "",
    costPrice: "",
    initialStock: "",
    sku: "",
    barcode: "",
    description: "",
    brand: "",
    supplier: "",
    location: "",
    reorderLevel: "",
    maxStock: "",
    size: "",
    weight: "",
    dimensions: "",
    warranty: "",
    expiryDate: "",
    status: "active" as "active" | "discontinued" | "out-of-stock",
    tags: "",
    notes: "",
    taxRate: "",
  });

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = () => {
    setProducts(storage.getProducts());
  };

  // Sort sizes in correct order (M0-M6, then A1-A6), then by color
  const sortSizes = (sizes: SizeStock[]): SizeStock[] => {
    return sizes.sort((a, b) => {
      const sizeOrder = availableSizes.indexOf(a.size) - availableSizes.indexOf(b.size);
      if (sizeOrder !== 0) return sizeOrder;
      return a.color.localeCompare(b.color);
    });
  };

  // Initialize size variants for a product with colors
  const initializeSizeVariants = (colors: string[]): SizeStock[] => {
    const variants: SizeStock[] = [];
    colors.forEach(color => {
      availableSizes.forEach(size => {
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

  // Add or update stock for a size and color
  const handleStockOperation = () => {
    if (!selectedProduct || !selectedSize || !selectedColor || !stockQuantity) {
      toast({ title: "Please fill all fields", variant: "destructive" });
      return;
    }

    const quantity = parseInt(stockQuantity);
    if (isNaN(quantity) || quantity <= 0) {
      toast({ title: "Please enter a valid quantity", variant: "destructive" });
      return;
    }

    const updatedProduct = { ...selectedProduct };
    let sizeVariant = updatedProduct.sizeVariants.find(s => s.size === selectedSize && s.color === selectedColor);

    if (!sizeVariant) {
      // Create new size variant if it doesn't exist
      sizeVariant = {
        size: selectedSize,
        color: selectedColor,
        stockIn: 0,
        stockOut: 0,
        balance: 0
      };
      updatedProduct.sizeVariants.push(sizeVariant);
    }

    if (stockOperation === 'in') {
      sizeVariant.stockIn += quantity;
    } else {
      sizeVariant.stockOut += quantity;
    }

    // Recalculate balance
    sizeVariant.balance = sizeVariant.stockIn - sizeVariant.stockOut;

    // Sort size variants
    updatedProduct.sizeVariants = sortSizes(updatedProduct.sizeVariants);

    // Update product
    storage.updateProduct(updatedProduct.id, updatedProduct);
    
    toast({ 
      title: `Stock ${stockOperation === 'in' ? 'added' : 'removed'} successfully`,
      description: `${quantity} units ${stockOperation === 'in' ? 'added to' : 'removed from'} ${selectedColor} - Size ${selectedSize}`
    });

    setShowStockDialog(false);
    setStockQuantity("");
    setSelectedSize(null);
    setSelectedColor(null);
    loadProducts();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (productColors.length === 0) {
      toast({ title: "Please add at least one color", variant: "destructive" });
      return;
    }

    if (editingProduct) {
      const updatedProduct = {
        ...editingProduct,
        ...formData,
        price: parseFloat(formData.price),
        costPrice: formData.costPrice ? parseFloat(formData.costPrice) : undefined,
        initialStock: parseInt(formData.initialStock),
        reorderLevel: formData.reorderLevel ? parseInt(formData.reorderLevel) : undefined,
        maxStock: formData.maxStock ? parseInt(formData.maxStock) : undefined,
        taxRate: formData.taxRate ? parseFloat(formData.taxRate) : undefined,
        colors: productColors,
        updatedAt: new Date().toISOString(),
      };
      
      // Update size variants if colors changed
      const oldColors = editingProduct.colors || [];
      if (JSON.stringify(oldColors.sort()) !== JSON.stringify(productColors.sort())) {
        // Preserve existing stock data and add new color variants
        const newVariants: SizeStock[] = [];
        productColors.forEach(color => {
          availableSizes.forEach(size => {
            const existing = editingProduct.sizeVariants.find(
              v => v.size === size && v.color === color
            );
            if (existing) {
              newVariants.push(existing);
            } else {
              newVariants.push({
                size,
                color,
                stockIn: 0,
                stockOut: 0,
                balance: 0
              });
            }
          });
        });
        updatedProduct.sizeVariants = sortSizes(newVariants);
      }
      
      storage.updateProduct(editingProduct.id, updatedProduct);
      toast({ title: "Product updated successfully" });
    } else {
      const newProduct: Product = {
        id: crypto.randomUUID(),
        ...formData,
        price: parseFloat(formData.price),
        costPrice: formData.costPrice ? parseFloat(formData.costPrice) : undefined,
        initialStock: parseInt(formData.initialStock),
        currentStock: parseInt(formData.initialStock),
        sold: 0,
        reorderLevel: formData.reorderLevel ? parseInt(formData.reorderLevel) : undefined,
        maxStock: formData.maxStock ? parseInt(formData.maxStock) : undefined,
        taxRate: formData.taxRate ? parseFloat(formData.taxRate) : undefined,
        currency: currency.code,
        colors: productColors,
        sizeVariants: initializeSizeVariants(productColors), // Initialize all size-color combinations
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      storage.addProduct(newProduct);
      toast({ title: "Product added successfully" });
    }

    setIsDialogOpen(false);
    resetForm();
    loadProducts();
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setProductColors(product.colors || []);
    setFormData({
      name: product.name,
      category: product.category,
      price: product.price.toString(),
      costPrice: product.costPrice?.toString() || "",
      initialStock: product.initialStock.toString(),
      sku: product.sku,
      barcode: product.barcode || "",
      description: product.description || "",
      brand: product.brand || "",
      supplier: product.supplier || "",
      location: product.location || "",
      reorderLevel: product.reorderLevel?.toString() || "",
      maxStock: product.maxStock?.toString() || "",
      size: product.size || "",
      weight: product.weight || "",
      dimensions: product.dimensions || "",
      warranty: product.warranty || "",
      expiryDate: product.expiryDate || "",
      status: product.status || "active",
      tags: product.tags || "",
      notes: product.notes || "",
      taxRate: product.taxRate?.toString() || "",
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this product?")) {
      storage.deleteProduct(id);
      toast({ title: "Product deleted successfully" });
      loadProducts();
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      category: "",
      price: "",
      costPrice: "",
      initialStock: "",
      sku: "",
      barcode: "",
      description: "",
      brand: "",
      supplier: "",
      location: "",
      reorderLevel: "",
      maxStock: "",
      size: "",
      weight: "",
      dimensions: "",
      warranty: "",
      expiryDate: "",
      status: "active",
      tags: "",
      notes: "",
      taxRate: "",
    });
    setEditingProduct(null);
    setProductColors([]);
    setNewColor("");
  };

  const filteredProducts = products.filter((product) => {
    const matchesSearch = 
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.barcode && product.barcode.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (product.brand && product.brand.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (product.supplier && product.supplier.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (product.tags && product.tags.toLowerCase().includes(searchTerm.toLowerCase())) ||
      // Search by color in colors array
      (product.colors && product.colors.some(c => c.toLowerCase().includes(searchTerm.toLowerCase()))) ||
      // Search by size or color in variants
      product.sizeVariants.some(sv => 
        sv.size.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sv.color.toLowerCase().includes(searchTerm.toLowerCase())
      );
    
    const matchesDate = searchDate 
      ? new Date(product.createdAt).toISOString().split('T')[0] === searchDate
      : true;

    return matchesSearch && matchesDate;
  });

  const getStockBadge = (current: number, initial: number) => {
    const percentage = (current / initial) * 100;
    if (percentage === 0) return <Badge variant="destructive">Out of Stock</Badge>;
    if (percentage < 20) return <Badge variant="destructive">Critical</Badge>;
    if (percentage < 50) return <Badge className="bg-warning">Low</Badge>;
    return <Badge className="bg-success">In Stock</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Products</h1>
          <p className="text-muted-foreground">Manage your inventory</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              Add Product
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingProduct ? "Edit Product" : "Add New Product"}</DialogTitle>
              <DialogDescription>
                {editingProduct ? "Update product details" : "Enter the details for the new product"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Product Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sku">SKU *</Label>
                    <Input
                      id="sku"
                      value={formData.sku}
                      onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="barcode">Barcode/UPC</Label>
                    <Input
                      id="barcode"
                      value={formData.barcode}
                      onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category">Category *</Label>
                    <Input
                      id="category"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="brand">Brand</Label>
                    <Input
                      id="brand"
                      value={formData.brand}
                      onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="supplier">Supplier</Label>
                    <Input
                      id="supplier"
                      value={formData.supplier}
                      onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="price">Selling Price ({currency.symbol}) *</Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="costPrice">Cost Price ({currency.symbol})</Label>
                    <Input
                      id="costPrice"
                      type="number"
                      step="0.01"
                      value={formData.costPrice}
                      onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="taxRate">Tax Rate (%)</Label>
                    <Input
                      id="taxRate"
                      type="number"
                      step="0.01"
                      value={formData.taxRate}
                      onChange={(e) => setFormData({ ...formData, taxRate: e.target.value })}
                    />
                  </div>
                </div>
                
                {/* Color Management */}
                <div className="space-y-3">
                  <Label>Product Colors (2-3 colors) *</Label>
                  <div className="flex gap-2">
                    <Input
                      value={newColor}
                      onChange={(e) => setNewColor(e.target.value)}
                      placeholder="Enter color name (e.g., Red, Blue)"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (newColor.trim() && productColors.length < 3) {
                            setProductColors([...productColors, newColor.trim()]);
                            setNewColor("");
                          }
                        }
                      }}
                    />
                    <Button
                      type="button"
                      onClick={() => {
                        if (newColor.trim() && productColors.length < 3) {
                          setProductColors([...productColors, newColor.trim()]);
                          setNewColor("");
                        }
                      }}
                      disabled={!newColor.trim() || productColors.length >= 3}
                    >
                      Add
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {productColors.map((color, index) => (
                      <Badge key={index} variant="secondary" className="text-sm">
                        {color}
                        <button
                          type="button"
                          onClick={() => setProductColors(productColors.filter((_, i) => i !== index))}
                          className="ml-2 hover:text-red-600"
                        >
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                  {productColors.length === 0 && (
                    <p className="text-sm text-muted-foreground">Add 2-3 colors for this product</p>
                  )}
                </div>
                
                <div className="grid grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="size">Size (Deprecated)</Label>
                    <Input
                      id="size"
                      value={formData.size}
                      onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                      placeholder="Legacy field"
                      disabled
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="weight">Weight</Label>
                    <Input
                      id="weight"
                      value={formData.weight}
                      onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                      placeholder="e.g., 500g, 2kg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dimensions">Dimensions</Label>
                    <Input
                      id="dimensions"
                      value={formData.dimensions}
                      onChange={(e) => setFormData({ ...formData, dimensions: e.target.value })}
                      placeholder="e.g., 10x5x3cm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="initialStock">Initial Stock *</Label>
                    <Input
                      id="initialStock"
                      type="number"
                      value={formData.initialStock}
                      onChange={(e) => setFormData({ ...formData, initialStock: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reorderLevel">Reorder Level</Label>
                    <Input
                      id="reorderLevel"
                      type="number"
                      value={formData.reorderLevel}
                      onChange={(e) => setFormData({ ...formData, reorderLevel: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="maxStock">Max Stock</Label>
                    <Input
                      id="maxStock"
                      type="number"
                      value={formData.maxStock}
                      onChange={(e) => setFormData({ ...formData, maxStock: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="location">Location/Bin</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      placeholder="e.g., A-12, Shelf 3"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="warranty">Warranty</Label>
                    <Input
                      id="warranty"
                      value={formData.warranty}
                      onChange={(e) => setFormData({ ...formData, warranty: e.target.value })}
                      placeholder="e.g., 1 year, 6 months"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="expiryDate">Expiry Date</Label>
                    <Input
                      id="expiryDate"
                      type="date"
                      value={formData.expiryDate}
                      onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <select
                      id="status"
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as "active" | "discontinued" | "out-of-stock" })}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      <option value="active">Active</option>
                      <option value="discontinued">Discontinued</option>
                      <option value="out-of-stock">Out of Stock</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tags">Tags</Label>
                    <Input
                      id="tags"
                      value={formData.tags}
                      onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                      placeholder="e.g., featured, sale, new"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={2}
                    placeholder="Internal notes about this product"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">{editingProduct ? "Update" : "Add"} Product</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Product Inventory</CardTitle>
          <CardDescription>Complete list of all products in your store</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="flex gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, category, SKU, size (M0-M6, A1-A6), color, brand, supplier, or tags..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="w-48">
              <Input
                type="date"
                value={searchDate}
                onChange={(e) => setSearchDate(e.target.value)}
                placeholder="Filter by date"
              />
            </div>
          </div>
          {products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No products yet</h3>
              <p className="text-muted-foreground mb-4">Get started by adding your first product</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Search className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No products found</h3>
              <p className="text-muted-foreground mb-4">Try adjusting your search criteria</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredProducts.map((product) => (
                <Card key={product.id} className="overflow-hidden">
                  <CardHeader className="bg-muted/50 pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{product.name}</CardTitle>
                        <CardDescription className="mt-1">
                          <div className="flex flex-wrap gap-2 mt-2">
                            <Badge variant="outline">SKU: {product.sku}</Badge>
                            {product.barcode && <Badge variant="outline">Barcode: {product.barcode}</Badge>}
                            <Badge variant="outline">{product.category}</Badge>
                            {product.brand && <Badge variant="outline">{product.brand}</Badge>}
                            {product.colors && product.colors.length > 0 && (
                              <div className="flex gap-1">
                                {product.colors.map((color, idx) => (
                                  <Badge key={idx} variant="secondary">{color}</Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </CardDescription>
                      </div>
                      <div className="flex gap-2 ml-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedProduct(product);
                            setShowStockDialog(true);
                          }}
                        >
                          Manage Stock
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(product)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(product.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <div className="mb-4 flex gap-6 text-sm">
                      <div>
                        <span className="text-muted-foreground">Price: </span>
                        <span className="font-semibold">{formatPriceWithCurrency(product.price, product.currency)}</span>
                      </div>
                      {product.costPrice && (
                        <div>
                          <span className="text-muted-foreground">Cost: </span>
                          <span className="font-semibold">{formatPriceWithCurrency(product.costPrice, product.currency)}</span>
                        </div>
                      )}
                      {product.supplier && (
                        <div>
                          <span className="text-muted-foreground">Supplier: </span>
                          <span>{product.supplier}</span>
                        </div>
                      )}
                      {product.location && (
                        <div>
                          <span className="text-muted-foreground">Location: </span>
                          <span>{product.location}</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="border rounded-lg overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            <TableHead className="font-semibold">Color</TableHead>
                            <TableHead className="font-semibold">Size</TableHead>
                            <TableHead className="font-semibold text-right">IN</TableHead>
                            <TableHead className="font-semibold text-right">OUT</TableHead>
                            <TableHead className="font-semibold text-right">BALANCE</TableHead>
                            <TableHead className="font-semibold">Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {sortSizes(product.sizeVariants).map((sizeVariant, idx) => (
                            <TableRow key={`${sizeVariant.color}-${sizeVariant.size}-${idx}`}>
                              <TableCell>
                                <Badge variant="secondary">{sizeVariant.color}</Badge>
                              </TableCell>
                              <TableCell className="font-medium">{sizeVariant.size}</TableCell>
                              <TableCell className="text-right text-green-600 font-medium">
                                {sizeVariant.stockIn}
                              </TableCell>
                              <TableCell className="text-right text-red-600 font-medium">
                                {sizeVariant.stockOut}
                              </TableCell>
                              <TableCell className="text-right font-bold">
                                {sizeVariant.balance}
                              </TableCell>
                              <TableCell>
                                {sizeVariant.balance === 0 ? (
                                  <Badge variant="secondary">No Stock</Badge>
                                ) : sizeVariant.balance < 5 ? (
                                  <Badge variant="destructive">Low</Badge>
                                ) : sizeVariant.balance < 20 ? (
                                  <Badge className="bg-yellow-500">Medium</Badge>
                                ) : (
                                  <Badge className="bg-green-600">Good</Badge>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stock Management Dialog */}
      <Dialog open={showStockDialog} onOpenChange={setShowStockDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Stock - {selectedProduct?.name}</DialogTitle>
            <DialogDescription>
              Add or remove stock for specific sizes
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Operation</Label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={stockOperation === 'in' ? 'default' : 'outline'}
                  className="flex-1"
                  onClick={() => setStockOperation('in')}
                >
                  <ArrowUpCircle className="mr-2 h-4 w-4" />
                  Stock IN (Add)
                </Button>
                <Button
                  type="button"
                  variant={stockOperation === 'out' ? 'default' : 'outline'}
                  className="flex-1"
                  onClick={() => setStockOperation('out')}
                >
                  <ArrowDownCircle className="mr-2 h-4 w-4" />
                  Stock OUT (Remove/Sell)
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="color">Select Color *</Label>
              <select
                id="color"
                value={selectedColor || ''}
                onChange={(e) => setSelectedColor(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                required
              >
                <option value="">Select a color...</option>
                {selectedProduct?.colors?.map((color, idx) => (
                  <option key={idx} value={color}>{color}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="size">Select Size *</Label>
              <select
                id="size"
                value={selectedSize || ''}
                onChange={(e) => setSelectedSize(e.target.value as ProductSize)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                required
              >
                <option value="">Select a size...</option>
                {availableSizes.map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity *</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                placeholder="Enter quantity"
                required
              />
            </div>

            {selectedProduct && selectedSize && selectedColor && (
              <div className="bg-muted p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Current Stock for {selectedColor} - {selectedSize}</h4>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">IN: </span>
                    <span className="font-semibold text-green-600">
                      {selectedProduct.sizeVariants.find(s => s.size === selectedSize && s.color === selectedColor)?.stockIn || 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">OUT: </span>
                    <span className="font-semibold text-red-600">
                      {selectedProduct.sizeVariants.find(s => s.size === selectedSize && s.color === selectedColor)?.stockOut || 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">BALANCE: </span>
                    <span className="font-bold">
                      {selectedProduct.sizeVariants.find(s => s.size === selectedSize && s.color === selectedColor)?.balance || 0}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => {
              setShowStockDialog(false);
              setStockQuantity("");
              setSelectedSize(null);
            }}>
              Cancel
            </Button>
            <Button type="button" onClick={handleStockOperation}>
              {stockOperation === 'in' ? 'Add Stock' : 'Remove Stock'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Products;
