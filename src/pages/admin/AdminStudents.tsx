import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Search, UserPlus, Edit, Trash2, Loader2, CheckCircle, XCircle, Eye, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { useStudents } from "@/hooks/useStudents";
import { useAttendance } from "@/hooks/useAttendance";
import { useBilling } from "@/hooks/useBilling";
import { useMessItems } from "@/hooks/useMessItems";

const AdminStudents = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [isChargeDialogOpen, setIsChargeDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", username: "", password: "" });
  const [editingStudent, setEditingStudent] = useState<any>(null);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [chargeForm, setChargeForm] = useState({ itemId: "", quantity: "1" });
  const [isCharging, setIsCharging] = useState(false);

  const { students, loading, addStudent, updateStudent, deleteStudent } = useStudents();
  const { attendance, refetch: refetchAttendance } = useAttendance();
  const { bills, addExtraItem, refetch: refetchBills } = useBilling();
  const { messItems } = useMessItems();

  const handleViewStudent = async (student: any) => {
    setSelectedStudent(student);
    await refetchAttendance(student.studentId);
    await refetchBills(student.studentId);
    setIsDetailsDialogOpen(true);
  };

  const getStudentAttendance = () => {
    if (!selectedStudent) return [];
    return attendance.filter(record => record.studentId === selectedStudent.studentId);
  };

  const getStudentBills = () => {
    if (!selectedStudent) return [];
    return bills.filter(bill => bill.studentId === selectedStudent.studentId);
  };

  const handleChargeItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chargeForm.itemId) { toast.error("Please select an item"); return; }
    const item = messItems.find(i => i.id === chargeForm.itemId);
    if (!item) return;
    setIsCharging(true);
    try {
      await addExtraItem(selectedStudent.studentId, item.name, item.price, parseInt(chargeForm.quantity));
      await refetchBills(selectedStudent.studentId);
      toast.success(`${item.name} x${chargeForm.quantity} charged to ${selectedStudent.name}`);
      setChargeForm({ itemId: "", quantity: "1" });
      setIsChargeDialogOpen(false);
    } catch {
      toast.error("Failed to charge item");
    } finally {
      setIsCharging(false);
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.username || !formData.password) {
      toast.error("Please fill all fields");
      return;
    }
    setIsSubmitting(true);
    try {
      const studentId = `STU${Date.now()}`;
      await addStudent({ studentId, name: formData.name, username: formData.username, password: formData.password });
      toast.success("Student added successfully!");
      setFormData({ name: "", username: "", password: "" });
      setIsAddDialogOpen(false);
    } catch (error) {
      toast.error("Failed to add student");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditStudent = (student: any) => {
    setEditingStudent(student);
    setFormData({ name: student.name, username: student.username, password: student.password });
    setIsEditDialogOpen(true);
  };

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.username || !formData.password) {
      toast.error("Please fill all fields");
      return;
    }
    setIsSubmitting(true);
    try {
      await updateStudent(editingStudent.id, { name: formData.name, username: formData.username, password: formData.password });
      toast.success("Student updated successfully!");
      setFormData({ name: "", username: "", password: "" });
      setIsEditDialogOpen(false);
      setEditingStudent(null);
    } catch (error) {
      toast.error("Failed to update student");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteStudent = async (student: any) => {
    if (window.confirm(`Are you sure you want to delete ${student.name}?`)) {
      try {
        await deleteStudent(student.id);
        toast.success(`${student.name} deleted successfully!`);
      } catch (error) {
        toast.error("Failed to delete student");
      }
    }
  };

  const selectedItem = messItems.find(i => i.id === chargeForm.itemId);
  const chargeTotal = selectedItem ? selectedItem.price * parseInt(chargeForm.quantity || "1") : 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <Button variant="ghost" className="mb-6" onClick={() => navigate("/admin/dashboard")}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">Student Management</h1>
            <p className="text-muted-foreground">Manage student profiles and information</p>
          </div>

          {/* Add Student Dialog */}
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <UserPlus className="w-4 h-4 mr-2" />
                Add Student
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Add New Student</DialogTitle>
                <DialogDescription>Enter student details to create a new profile</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAddStudent} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="student-name">Full Name</Label>
                  <Input id="student-name" placeholder="Enter student name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="student-username">Username</Label>
                  <Input id="student-username" placeholder="Enter username" value={formData.username} onChange={(e) => setFormData({...formData, username: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="student-password">Password</Label>
                  <Input id="student-password" type="password" placeholder="Enter password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} required />
                </div>
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Adding...</> : "Add Student"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          {/* Edit Student Dialog */}
          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Edit Student</DialogTitle>
                <DialogDescription>Update student details</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleUpdateStudent} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-student-name">Full Name</Label>
                  <Input id="edit-student-name" placeholder="Enter student name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-student-username">Username</Label>
                  <Input id="edit-student-username" placeholder="Enter username" value={formData.username} onChange={(e) => setFormData({...formData, username: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-student-password">Password</Label>
                  <Input id="edit-student-password" type="password" placeholder="Enter password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} required />
                </div>
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Updating...</> : "Update Student"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          {/* Charge Extra Item Dialog */}
          <Dialog open={isChargeDialogOpen} onOpenChange={(open) => { setIsChargeDialogOpen(open); if (!open) setChargeForm({ itemId: "", quantity: "1" }); }}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Charge Extra Item</DialogTitle>
                <DialogDescription>Add an extra item to {selectedStudent?.name}'s bill</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleChargeItem} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Select Item</Label>
                  <Select value={chargeForm.itemId} onValueChange={(val) => setChargeForm({...chargeForm, itemId: val})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a mess item" />
                    </SelectTrigger>
                    <SelectContent>
                      {messItems.map(item => (
                        <SelectItem key={item.id} value={item.id!}>
                          {item.name} — ₹{item.price}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="charge-qty">Quantity</Label>
                  <Input
                    id="charge-qty"
                    type="number"
                    min="1"
                    value={chargeForm.quantity}
                    onChange={(e) => setChargeForm({...chargeForm, quantity: e.target.value})}
                    required
                  />
                </div>
                {selectedItem && (
                  <div className="p-3 bg-muted rounded flex justify-between">
                    <span className="text-sm text-muted-foreground">Total to charge</span>
                    <span className="font-bold">₹{chargeTotal}</span>
                  </div>
                )}
                <Button type="submit" className="w-full" disabled={isCharging}>
                  {isCharging ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Charging...</> : "Charge to Bill"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          {/* Student Details Dialog */}
          <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Student Details - {selectedStudent?.name}</DialogTitle>
                <DialogDescription>Attendance and billing information</DialogDescription>
              </DialogHeader>



              <div className="grid md:grid-cols-2 gap-6">
                {/* Attendance Section */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Attendance History</h3>
                  <div className="max-h-60 overflow-y-auto border rounded">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Day</TableHead>
                          <TableHead>Night</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(() => {
                          const now = new Date();
                          const todayStr = now.toISOString().split('T')[0];
                          const joinStr = selectedStudent?.createdAt
                            ? new Date(selectedStudent.createdAt).toISOString().split('T')[0]
                            : todayStr;
                          const studentAttendance = getStudentAttendance();
                          const monthlyAttendance = [];
                          const cursor = new Date(joinStr);
                          while (cursor.toISOString().split('T')[0] <= todayStr) {
                            const dateStr = cursor.toISOString().split('T')[0];
                            const afternoonRecord = studentAttendance.find(r => r.date === dateStr && r.timeSlot === 'Afternoon');
                            const nightRecord = studentAttendance.find(r => r.date === dateStr && r.timeSlot === 'Night');
                            monthlyAttendance.push({ date: dateStr, day: afternoonRecord?.status || 'Not Marked', night: nightRecord?.status || 'Not Marked' });
                            cursor.setDate(cursor.getDate() + 1);
                          }
                          return monthlyAttendance.map((record) => (
                            <TableRow key={record.date}>
                              <TableCell className="font-medium">{record.date}</TableCell>
                              <TableCell>
                                <Badge variant={record.day === "Present" ? "default" : record.day === "Absent" ? "destructive" : "secondary"} className="gap-1">
                                  {record.day === "Present" ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                                  {record.day}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Badge variant={record.night === "Present" ? "default" : record.night === "Absent" ? "destructive" : "secondary"} className="gap-1">
                                  {record.night === "Present" ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                                  {record.night}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ));
                        })()}
                        {getStudentAttendance().length === 0 && (
                          <TableRow>
                            <TableCell colSpan={3} className="text-center py-4 text-muted-foreground">No attendance records found</TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Bills Section */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Billing History</h3>
                  <div className="max-h-60 overflow-y-auto border rounded">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Item</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {getStudentBills().map((bill) => (
                          <TableRow key={bill.id}>
                            <TableCell className="font-medium">{bill.date}</TableCell>
                            <TableCell>{bill.itemName}</TableCell>
                            <TableCell>
                              <Badge variant={bill.timeSlot === 'Extra' ? 'secondary' : 'outline'}>{bill.timeSlot}</Badge>
                            </TableCell>
                            <TableCell className="font-semibold">₹{bill.price}</TableCell>
                          </TableRow>
                        ))}
                        {getStudentBills().length === 0 && (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center py-4 text-muted-foreground">No billing records found</TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="mt-4 p-4 bg-muted rounded">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold">Total Amount:</span>
                      <span className="text-lg font-bold">₹{getStudentBills().reduce((sum, bill) => sum + bill.price, 0)}</span>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-sm text-muted-foreground">Total Items:</span>
                      <span className="text-sm">{getStudentBills().length}</span>
                    </div>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="p-6">
          <div className="flex gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search students by name or ID..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="ml-2">Loading students...</span>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students
                  .filter((student) =>
                    searchQuery === "" ||
                    student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    student.studentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    student.username.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((student) => (
                    <TableRow key={student.id}>
                      <TableCell className="font-medium">{student.studentId}</TableCell>
                      <TableCell>{student.name}</TableCell>
                      <TableCell>{student.username}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button size="icon" variant="ghost" onClick={() => handleViewStudent(student)}>
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="ghost" title="Charge item to bill" onClick={() => { setSelectedStudent(student); setIsChargeDialogOpen(true); }}>
                            <ShoppingCart className="w-4 h-4 text-primary" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => handleEditStudent(student)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => handleDeleteStudent(student)}>
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                {students.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      No students found. Add your first student to get started.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>
    </div>
  );
};

export default AdminStudents;
