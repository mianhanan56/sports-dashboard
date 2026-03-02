import { useEffect, useState } from "react";
import { TrendingUp, Package, AlertTriangle, DollarSign, Calendar, RotateCcw } from "lucide-react";
import { storage } from "@/lib/storage";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const Reports = () => {
  const { formatPrice } = useCurrency();
  const [lowStockProducts, setLowStockProducts] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [recentSales, setRecentSales] = useState<any[]>([]);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [dailySales, setDailySales] = useState({ count: 0, revenue: 0, products: 0 });
  const [weeklySales, setWeeklySales] = useState({ count: 0, revenue: 0, products: 0 });
  const [monthlySales, setMonthlySales] = useState({ count: 0, revenue: 0, products: 0 });
  const [totalReturns, setTotalReturns] = useState({ count: 0, products: 0 });

  useEffect(() => {
    const products = storage.getProducts();
    const sales = storage.getSales();

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Calculate daily sales
    const dailySalesData = sales.filter(s => new Date(s.date) >= todayStart);
    setDailySales({
      count: dailySalesData.length,
      revenue: dailySalesData.reduce((sum, s) => sum + s.totalPrice, 0),
      products: dailySalesData.reduce((sum, s) => sum + s.quantity, 0)
    });

    // Calculate weekly sales
    const weeklySalesData = sales.filter(s => new Date(s.date) >= weekStart);
    setWeeklySales({
      count: weeklySalesData.length,
      revenue: weeklySalesData.reduce((sum, s) => sum + s.totalPrice, 0),
      products: weeklySalesData.reduce((sum, s) => sum + s.quantity, 0)
    });

    // Calculate monthly sales
    const monthlySalesData = sales.filter(s => new Date(s.date) >= monthStart);
    setMonthlySales({
      count: monthlySalesData.length,
      revenue: monthlySalesData.reduce((sum, s) => sum + s.totalPrice, 0),
      products: monthlySalesData.reduce((sum, s) => sum + s.quantity, 0)
    });

    // Calculate returns
    const returnsData = sales.filter(s => s.returned && s.returned > 0);
    setTotalReturns({
      count: returnsData.length,
      products: returnsData.reduce((sum, s) => sum + (s.returned || 0), 0)
    });

    // Low stock products
    const lowStock = products
      .filter((p) => p.currentStock < 10)
      .sort((a, b) => a.currentStock - b.currentStock);
    setLowStockProducts(lowStock);

    // Top selling products
    const topSelling = [...products]
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 10);
    setTopProducts(topSelling);

    // Recent sales
    const recent = [...sales].reverse().slice(0, 10);
    setRecentSales(recent);

    // Total revenue
    const revenue = sales.reduce((sum, sale) => sum + sale.totalPrice, 0);
    setTotalRevenue(revenue);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Reports & Analytics</h1>
        <p className="text-muted-foreground">Detailed insights into your business</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            Sales Analytics
          </CardTitle>
          <CardDescription>Track your sales performance over time</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="daily" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="daily">Daily</TabsTrigger>
              <TabsTrigger value="weekly">Weekly</TabsTrigger>
              <TabsTrigger value="monthly">Monthly</TabsTrigger>
            </TabsList>
            <TabsContent value="daily" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{dailySales.count}</div>
                    <p className="text-xs text-muted-foreground">Today</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Revenue</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatPrice(dailySales.revenue)}</div>
                    <p className="text-xs text-muted-foreground">Today</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Products Sold</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{dailySales.products}</div>
                    <p className="text-xs text-muted-foreground">Units</p>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
            <TabsContent value="weekly" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{weeklySales.count}</div>
                    <p className="text-xs text-muted-foreground">Last 7 days</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Revenue</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatPrice(weeklySales.revenue)}</div>
                    <p className="text-xs text-muted-foreground">Last 7 days</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Products Sold</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{weeklySales.products}</div>
                    <p className="text-xs text-muted-foreground">Units</p>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
            <TabsContent value="monthly" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{monthlySales.count}</div>
                    <p className="text-xs text-muted-foreground">This month</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Revenue</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatPrice(monthlySales.revenue)}</div>
                    <p className="text-xs text-muted-foreground">This month</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Products Sold</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{monthlySales.products}</div>
                    <p className="text-xs text-muted-foreground">Units</p>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RotateCcw className="h-5 w-5 text-destructive" />
            Returns Tracking
          </CardTitle>
          <CardDescription>Monitor product returns</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Total Returns</p>
              <p className="text-3xl font-bold">{totalReturns.count}</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Products Returned</p>
              <p className="text-3xl font-bold">{totalReturns.products}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Low Stock Alert
            </CardTitle>
            <CardDescription>Products that need restocking</CardDescription>
          </CardHeader>
          <CardContent>
            {lowStockProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                All products are well stocked
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lowStockProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell className="font-medium">{product.name}</TableCell>
                      <TableCell>{product.currentStock}</TableCell>
                      <TableCell>
                        {product.currentStock === 0 ? (
                          <Badge variant="destructive">Out of Stock</Badge>
                        ) : (
                          <Badge className="bg-warning">Low Stock</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-success" />
              Top Selling Products
            </CardTitle>
            <CardDescription>Best performers in your store</CardDescription>
          </CardHeader>
          <CardContent>
            {topProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No sales data available yet
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Units Sold</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell className="font-medium">{product.name}</TableCell>
                      <TableCell>{product.category}</TableCell>
                      <TableCell className="font-semibold">{product.sold}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            Revenue Summary
          </CardTitle>
          <CardDescription>Total revenue from all sales</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-4xl font-bold text-primary">{formatPrice(totalRevenue)}</div>
          <p className="text-sm text-muted-foreground mt-2">
            From {recentSales.length} total transactions
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default Reports;
