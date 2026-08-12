import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DatePicker } from "@/components/ui/date-time-picker";

type Batch = {
  _id?: string;
  id?: string;
  name: string;
};

type FeeStructure = {
  _id?: string;
  id?: string;
  name: string;
  amount: number | string;
  currency: string;
  dueDate: string;
  batch?: { name?: string };
  _count?: { studentFees?: number };
};

type StudentFee = {
  _id?: string;
  id?: string;
  amount: number | string;
  paidAmount: number | string;
  currency: string;
  dueDate: string;
  status: string;
  student?: { name?: string; enrollmentNo?: string };
  feeStructure?: { name?: string };
};

export default function Fees() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [studentFees, setStudentFees] = useState<StudentFee[]>([]);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState(0);
  const [dueDate, setDueDate] = useState("");
  const [batchId, setBatchId] = useState("");
  const [paymentAmounts, setPaymentAmounts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [batchesRes, structuresRes, feesRes] = await Promise.all([
        api.get("/classes"),
        api.get("/finance/fee-structures"),
        api.get("/finance/student-fees"),
      ]);
      setBatches(batchesRes.data.classes || []);
      setStructures(Array.isArray(structuresRes.data) ? structuresRes.data : []);
      setStudentFees(Array.isArray(feesRes.data) ? feesRes.data : []);
    } catch (error) {
      console.log(error);
      toast.error("Failed to load finance data");
    } finally {
      setLoading(false);
    }
  };

  const createStructure = async () => {
    if (!name || !amount || !dueDate) {
      toast.error("Name, amount, and due date are required");
      return;
    }

    try {
      await api.post("/finance/fee-structures", {
        name,
        amount,
        currency: "INR",
        dueDate,
        batchId: batchId || undefined,
        isActive: true,
      });
      toast.success("Fee structure created");
      setName("");
      setAmount(0);
      setDueDate("");
      setBatchId("");
      fetchAll();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create fee structure");
    }
  };

  const assignToBatch = async (structureId: string) => {
    if (!batchId) {
      toast.error("Select a batch first");
      return;
    }

    try {
      await api.post(`/finance/fee-structures/${structureId}/assign`, { batchId });
      toast.success("Fee assigned to batch students");
      fetchAll();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to assign fee");
    }
  };

  const recordPayment = async (studentFeeId: string) => {
    const value = Number(paymentAmounts[studentFeeId]);
    if (!value || value <= 0) {
      toast.error("Enter a valid payment amount");
      return;
    }

    try {
      await api.post(`/finance/student-fees/${studentFeeId}/payments`, {
        amount: value,
        method: "PORTAL",
        status: "SUCCESS",
      });
      toast.success("Payment recorded");
      setPaymentAmounts((current) => ({ ...current, [studentFeeId]: "" }));
      fetchAll();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to record payment");
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Fee Collection</h1>
        <p className="text-muted-foreground">
          Manage college fee structures, assign dues, and record payments.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Fee Structure</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-2">
            <Label>Name</Label>
            <Input value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Amount</Label>
            <Input
              type="number"
              min={0}
              value={amount}
              onChange={(event) => setAmount(Number(event.target.value))}
            />
          </div>
          <div className="space-y-2">
            <Label>Due Date</Label>
            <DatePicker
              value={dueDate}
              onChange={setDueDate}
              placeholder="Pick due date"
            />
          </div>
          <div className="space-y-2">
            <Label>Batch</Label>
            <Select value={batchId} onValueChange={setBatchId}>
              <SelectTrigger>
                <SelectValue placeholder="Optional batch" />
              </SelectTrigger>
              <SelectContent>
                {batches.map((batch) => {
                  const id = batch._id || batch.id || "";
                  return (
                    <SelectItem key={id} value={id}>
                      {batch.name}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="xl:col-span-4">
            <Button onClick={createStructure}>Create Fee Structure</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fee Structures</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Due</TableHead>
                <TableHead>Assigned</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : structures.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    No fee structures yet.
                  </TableCell>
                </TableRow>
              ) : (
                structures.map((structure) => {
                  const id = structure._id || structure.id || "";
                  return (
                    <TableRow key={id}>
                      <TableCell className="font-medium">{structure.name}</TableCell>
                      <TableCell>
                        {structure.currency} {String(structure.amount)}
                      </TableCell>
                      <TableCell>{new Date(structure.dueDate).toLocaleDateString()}</TableCell>
                      <TableCell>{structure._count?.studentFees || 0}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="outline" onClick={() => assignToBatch(id)}>
                          Assign Selected Batch
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Student Fees</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Fee</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {studentFees.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    No student fee dues generated yet.
                  </TableCell>
                </TableRow>
              ) : (
                studentFees.map((fee) => {
                  const id = fee._id || fee.id || "";
                  return (
                    <TableRow key={id}>
                      <TableCell>
                        <div className="font-medium">{fee.student?.name || "Student"}</div>
                        <div className="text-xs text-muted-foreground">
                          {fee.student?.enrollmentNo || "-"}
                        </div>
                      </TableCell>
                      <TableCell>{fee.feeStructure?.name || "Fee"}</TableCell>
                      <TableCell>
                        {fee.currency} {String(fee.paidAmount)} / {String(fee.amount)}
                      </TableCell>
                      <TableCell>
                        <Badge>{fee.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex max-w-xs gap-2">
                          <Input
                            type="number"
                            min={1}
                            placeholder="Amount"
                            value={paymentAmounts[id] || ""}
                            onChange={(event) =>
                              setPaymentAmounts((current) => ({
                                ...current,
                                [id]: event.target.value,
                              }))
                            }
                          />
                          <Button size="sm" onClick={() => recordPayment(id)}>
                            Record
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
