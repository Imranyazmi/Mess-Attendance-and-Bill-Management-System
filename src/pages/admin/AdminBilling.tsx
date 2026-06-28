import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Download, Search, FileText, Loader2 } from "lucide-react";
import { useState } from "react";
import { useBilling } from "@/hooks/useBilling";
import { useStudents } from "@/hooks/useStudents";
import { usePayments } from "@/hooks/usePayments";
import { toast } from "sonner";
import jsPDF from "jspdf";

const AdminBilling = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [viewStudent, setViewStudent] = useState<any>(null);

  const { bills, loading: billsLoading } = useBilling();
  const { students, loading: studentsLoading } = useStudents();
  const { payments, loading: paymentsLoading } = usePayments();

  // amazonq-ignore-next-line
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const currentMonthLabel = now.toLocaleString("default", { month: "long", year: "numeric" });

  // Only current month bills
  // amazonq-ignore-next-line
  const thisMonthBills = bills.filter(b => {
    const d = new Date(b.date);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  // Only confirmed payments
  const confirmedPayments = payments.filter(p => p.status === "confirmed");

  // Summary stats
  const thisMonth = thisMonthBills.reduce((sum, b) => sum + b.price, 0);
  const totalRevenue = bills.reduce((sum, b) => sum + b.price, 0);
  const collected = confirmedPayments.reduce((sum, p) => sum + p.amount, 0);
  const pending = Math.max(0, thisMonth - collected);

  // Per-student billing data for current month
  const billingData = students.map(student => {
    const studentMonthBills = thisMonthBills.filter(b => b.studentId === student.studentId);
    const totalAmount = studentMonthBills.reduce((sum, b) => sum + b.price, 0);
    const mealCount = studentMonthBills.filter(b => b.timeSlot !== "Extra").length;

    const studentConfirmedPayments = confirmedPayments
      .filter(p => p.studentId === student.studentId)
      .reduce((sum, p) => sum + p.amount, 0);

    const status = totalAmount === 0 ? "No Bills" : studentConfirmedPayments >= totalAmount ? "Paid" : "Pending";

    return {
      studentId: student.studentId,
      name: student.name,
      meals: mealCount,
      totalAmount,
      status,
      bills: studentMonthBills,
    };
  });

  const handleExportReport = () => {
    const csvContent = [
      ["Student ID", "Name", "Month", "Meals", "Amount", "Status"],
      ...billingData.map(b => [b.studentId, b.name, currentMonthLabel, b.meals, `₹${b.totalAmount}`, b.status])
    ].map(row => row.join(",")).join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `billing-report-${now.toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success("Report exported successfully!");
  };

  const handleDownloadBill = (student: any) => {
    const doc = new jsPDF();

    doc.setFontSize(20);
    doc.text("MESS MANAGEMENT SYSTEM", 105, 25, { align: "center" });
    doc.setFontSize(14);
    doc.text("Monthly Bill", 105, 35, { align: "center" });

    doc.setFontSize(11);
    doc.text(`Student ID : ${student.studentId}`, 20, 55);
    doc.text(`Name       : ${student.name}`, 20, 65);
    doc.text(`Month      : ${currentMonthLabel}`, 20, 75);
    doc.text(`Status     : ${student.status}`, 20, 85);

    doc.text("---------------------------------------------", 20, 95);
    doc.text("Date        Item              Slot      Amount", 20, 105);
    doc.text("---------------------------------------------", 20, 112);

    let y = 120;
    student.bills.forEach((bill: any) => {
      doc.text(
        `${bill.date}  ${bill.itemName.padEnd(16)}  ${bill.timeSlot.padEnd(8)}  ₹${bill.price}`,
        20, y
      );
      y += 9;
      if (y > 270) { doc.addPage(); y = 20; }
    });

    doc.text("---------------------------------------------", 20, y + 4);
    doc.setFontSize(12);
    doc.text(`Total: ₹${student.totalAmount}`, 20, y + 16);
    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 20, y + 26);

    doc.save(`bill-${student.studentId}-${now.toISOString().split("T")[0]}.pdf`);
    toast.success(`Bill PDF downloaded for ${student.name}`);
  };

  const viewBillStudent = viewStudent ? billingData.find(b => b.studentId === viewStudent) : null;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <Button variant="ghost" className="mb-6" onClick={() => navigate("/admin/dashboard")}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">Billing Overview</h1>
            <p className="text-muted-foreground">{currentMonthLabel}</p>
          </div>
          <Button onClick={handleExportReport}>
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
        </div>

        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card className="p-6 bg-primary/10">
            <p className="text-sm text-muted-foreground mb-1">Total Revenue</p>
            <p className="text-2xl font-bold">₹{totalRevenue.toLocaleString()}</p>
          </Card>
          <Card className="p-6 bg-success/10">
            <p className="text-sm text-muted-foreground mb-1">Collected</p>
            <p className="text-2xl font-bold text-success">₹{collected.toLocaleString()}</p>
          </Card>
          <Card className="p-6 bg-warning/10">
            <p className="text-sm text-muted-foreground mb-1">Pending</p>
            <p className="text-2xl font-bold text-warning">₹{pending.toLocaleString()}</p>
          </Card>
          <Card className="p-6 bg-secondary/10">
            <p className="text-sm text-muted-foreground mb-1">This Month</p>
            <p className="text-2xl font-bold">₹{thisMonth.toLocaleString()}</p>
          </Card>
        </div>

        <Card className="p-6">
          <div className="flex gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by student name or ID..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {billsLoading || studentsLoading || paymentsLoading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="ml-2">Loading billing data...</span>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Month</TableHead>
                  <TableHead>Meals</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {billingData
                  .filter(b =>
                    searchQuery === "" ||
                    b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    b.studentId.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((bill) => (
                    <TableRow key={bill.studentId}>
                      <TableCell className="font-medium">{bill.studentId}</TableCell>
                      <TableCell>{bill.name}</TableCell>
                      <TableCell>{currentMonthLabel}</TableCell>
                      <TableCell>{bill.meals}</TableCell>
                      <TableCell className="font-semibold">₹{bill.totalAmount.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge variant={bill.status === "Paid" ? "default" : bill.status === "No Bills" ? "outline" : "secondary"}>
                          {bill.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="icon"
                            variant="ghost"
                            title="View Bill"
                            onClick={() => setViewStudent(bill.studentId)}
                          >
                            <FileText className="w-4 h-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Download PDF"
                            onClick={() => handleDownloadBill(bill)}
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                {billingData.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No billing data found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </Card>

        {/* View Bill Dialog */}
        <Dialog open={!!viewStudent} onOpenChange={(open) => { if (!open) setViewStudent(null); }}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Bill — {viewBillStudent?.name} ({currentMonthLabel})
              </DialogTitle>
            </DialogHeader>
            {viewBillStudent && (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Item</TableHead>
                      <TableHead>Slot</TableHead>
                      <TableHead>Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewBillStudent.bills.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground py-6">
                          No bills this month
                        </TableCell>
                      </TableRow>
                    ) : (
                      viewBillStudent.bills.map((bill: any) => (
                        <TableRow key={bill.id}>
                          <TableCell>{bill.date}</TableCell>
                          <TableCell>{bill.itemName}</TableCell>
                          <TableCell>{bill.timeSlot}</TableCell>
                          <TableCell className="font-semibold">₹{bill.price}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
                <div className="flex justify-between items-center pt-4 border-t">
                  <span className="font-bold text-lg">Total: ₹{viewBillStudent.totalAmount}</span>
                  <Badge variant={viewBillStudent.status === "Paid" ? "default" : "secondary"}>
                    {viewBillStudent.status}
                  </Badge>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default AdminBilling;
