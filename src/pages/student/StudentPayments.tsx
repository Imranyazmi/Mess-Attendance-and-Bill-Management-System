import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Smartphone, Download, Copy, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import { useBilling } from "@/hooks/useBilling";
import { useAuth } from "@/hooks/useAuth";
import { usePayment } from "@/hooks/usePayment";
import { usePayments } from "@/hooks/usePayments";
import { useReceipts } from "@/hooks/useReceipts";
import { usePaymentSettings } from "@/hooks/usePaymentSettings";

const StudentPayments = () => {
  const navigate = useNavigate();
  const { getCurrentStudent } = useAuth();
  const currentStudent = getCurrentStudent();
  const { submitPaymentProof } = usePayment();
  const { settings, loading: settingsLoading } = usePaymentSettings();
  const [transactionId, setTransactionId] = useState('');
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [receipts, setReceipts] = useState<any[]>([]);

  const studentId = currentStudent?.studentId || "";
  const { bills } = useBilling(studentId);
  const { payments } = usePayments(studentId);
  const { getStudentReceipts, downloadReceipt } = useReceipts();

  useEffect(() => {
    if (!currentStudent) navigate('/student/login');
  }, [currentStudent, navigate]);

  useEffect(() => {
    if (currentStudent) {
      getStudentReceipts(currentStudent.studentId).then(setReceipts);
    }
  }, [currentStudent]);

  const now = new Date();
  const currentMonthBills = bills.filter(b => {
    const d = new Date(b.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const totalAmount = currentMonthBills.reduce((sum, b) => sum + b.price, 0);
  const mealCount = currentMonthBills.filter(b => b.timeSlot !== 'Extra').length;

  // Group bills by item name for summary
  const itemSummary = currentMonthBills.reduce((acc, b) => {
    const key = b.itemName;
    if (!acc[key]) acc[key] = { count: 0, total: 0 };
    acc[key].count += 1;
    acc[key].total += b.price;
    return acc;
  }, {} as Record<string, { count: number; total: number }>);

  const upiId = settings.upiId;
  const upiName = settings.upiName || 'Mess Management';
  const upiLink = upiId
    ? `upi://pay?pa=${upiId}&pn=${encodeURIComponent(upiName)}&am=${totalAmount}&cu=INR&tn=Mess Bill - ${studentId}`
    : '';
  const qrCodeUrl = settings.customQrUrl ||
    (upiId ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiLink)}` : '');

  const handlePaymentSubmit = async () => {
    if (!transactionId.trim()) { toast.error('Please enter transaction ID'); return; }
    await submitPaymentProof(totalAmount, studentId, transactionId, 'upi');
    setTransactionId('');
    setShowPaymentDialog(false);
  };

  const handleExport = () => {
    if (payments.length === 0) { toast.error('No payment history to export'); return; }
    const csv = [
      ['Date', 'Amount', 'Method', 'Transaction ID', 'Status'],
      ...payments.map(p => [
        new Date(p.date).toLocaleDateString('en-GB'),
        `₹${p.amount}`,
        p.method,
        p.transactionId,
        p.status
      ])
    ].map(r => r.join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payment-history-${studentId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Payment history exported!');
  };

  const badgeVariant = (status: string) => {
    if (status === 'confirmed') return 'default';
    if (status === 'rejected') return 'destructive';
    return 'secondary';
  };

  const statusLabel = (status: string) => {
    if (status === 'confirmed') return 'Confirmed';
    if (status === 'rejected') return 'Rejected';
    return 'Pending';
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <Button variant="ghost" className="mb-6" onClick={() => navigate("/student/dashboard")}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>

        <h1 className="text-3xl font-bold mb-2">Payments</h1>
        <p className="text-muted-foreground mb-6">
          {now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </p>

        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          {/* Payment Card */}
          <Card className="lg:col-span-2 p-6">
            <h2 className="text-xl font-semibold mb-4">Make Payment</h2>

            <div className="bg-muted p-4 rounded-lg mb-6">
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm text-muted-foreground">Amount Due</span>
                <span className="text-3xl font-bold text-warning">₹{totalAmount}</span>
              </div>
              <p className="text-sm text-muted-foreground">{mealCount} meals this month</p>
            </div>

            <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
              <DialogTrigger asChild>
                <Button size="lg" className="w-full" disabled={totalAmount === 0}>
                  {totalAmount === 0 ? 'No Amount Due' : 'Pay Now'}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Pay Mess Bill</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  {/* Amount */}
                  <div className="bg-muted p-3 rounded text-center">
                    <p className="text-sm text-muted-foreground">Amount Due</p>
                    <p className="text-3xl font-bold">₹{totalAmount}</p>
                  </div>

                  {/* Payment options */}
                  {settingsLoading ? (
                    <div className="flex items-center justify-center py-6">
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      <span className="text-sm text-muted-foreground">Loading payment details...</span>
                    </div>
                  ) : (
                    <>
                      {upiId && (
                        <div className="border rounded-lg p-4 space-y-3">
                          <h3 className="font-semibold text-center">Pay via UPI</h3>
                          {qrCodeUrl && (
                            <div className="flex justify-center">
                              <img src={qrCodeUrl} alt="UPI QR" className="w-44 h-44 border rounded-lg object-contain" />
                            </div>
                          )}
                          <div className="flex items-center justify-between bg-muted rounded p-2">
                            <span className="text-sm font-medium">{upiId}</span>
                            <Button size="icon" variant="ghost" onClick={() => { navigator.clipboard.writeText(upiId); toast.success('UPI ID copied!'); }}>
                              <Copy className="w-4 h-4" />
                            </Button>
                          </div>
                          {upiLink && (
                            <Button variant="outline" className="w-full" onClick={() => window.open(upiLink)}>
                              <Smartphone className="w-4 h-4 mr-2" />
                              Open UPI App
                            </Button>
                          )}
                        </div>
                      )}

                      {settings.bankName && (
                        <div className="border rounded-lg p-4 space-y-2">
                          <h3 className="font-semibold">Bank Transfer</h3>
                          {settings.accountHolder && (
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Account Holder</span>
                              <span className="font-medium">{settings.accountHolder}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Bank</span>
                            <span className="font-medium">{settings.bankName}</span>
                          </div>
                          {settings.accountNumber && (
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-muted-foreground">Account No.</span>
                              <div className="flex items-center gap-1">
                                <span className="font-medium">{settings.accountNumber}</span>
                                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => { navigator.clipboard.writeText(settings.accountNumber); toast.success('Copied!'); }}>
                                  <Copy className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                          )}
                          {settings.ifscCode && (
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">IFSC</span>
                              <span className="font-medium">{settings.ifscCode}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {!upiId && !settings.bankName && (
                        <p className="text-sm text-muted-foreground text-center py-3 border rounded-lg">
                          Payment details not configured. Contact admin.
                        </p>
                      )}

                      {settings.note && (
                        <p className="text-sm text-muted-foreground bg-muted rounded p-3">{settings.note}</p>
                      )}
                    </>
                  )}

                  {/* Transaction ID submission */}
                  <div className="space-y-2 border-t pt-4">
                    <Label htmlFor="txnId">Transaction ID / UTR Number</Label>
                    <Input
                      id="txnId"
                      value={transactionId}
                      onChange={e => setTransactionId(e.target.value)}
                      placeholder="Enter transaction ID after payment"
                    />
                  </div>
                  <Button onClick={handlePaymentSubmit} className="w-full">
                    Submit for Verification
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </Card>

          {/* Summary */}
          <Card className="p-6">
            <h3 className="font-semibold mb-4">Payment Summary</h3>
            <div className="space-y-3">
              {Object.entries(itemSummary).map(([name, { count, total }]) => (
                <div key={name} className="flex justify-between">
                  <span className="text-muted-foreground">{name} ×{count}</span>
                  <span>₹{total}</span>
                </div>
              ))}
              {Object.keys(itemSummary).length === 0 && (
                <p className="text-sm text-muted-foreground text-center">No bills this month</p>
              )}
              <div className="border-t pt-3">
                <div className="flex justify-between">
                  <span className="font-semibold">Total</span>
                  <span className="text-2xl font-bold">₹{totalAmount}</span>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Payment History */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Payment History</h2>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Receipt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No payment history</TableCell>
                </TableRow>
              ) : payments.map((payment, i) => (
                <TableRow key={i}>
                  <TableCell>{new Date(payment.date).toLocaleDateString('en-GB')}</TableCell>
                  <TableCell className="font-semibold">₹{payment.amount}</TableCell>
                  <TableCell>{payment.method}</TableCell>
                  <TableCell>
                    <Badge variant={badgeVariant(payment.status)}>{statusLabel(payment.status)}</Badge>
                  </TableCell>
                  <TableCell>
                    {payment.status === 'confirmed' ? (
                      <Button size="icon" variant="ghost" onClick={() => {
                        const r = receipts.find(r => r.transactionId === payment.transactionId);
                        if (r) downloadReceipt(r); else toast.error('Receipt not found');
                      }}>
                        <Download className="w-4 h-4" />
                      </Button>
                    ) : (
                      <span className="text-muted-foreground text-sm">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    </div>
  );
};

export default StudentPayments;
