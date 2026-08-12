import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { DateTimePicker } from "@/components/ui/date-time-picker";

type Company = {
  _id?: string;
  id?: string;
  name: string;
  industry?: string;
};

type JobRole = {
  _id?: string;
  id?: string;
  title: string;
  openings?: number;
};

type Drive = {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  eligibilityCriteria?: string;
  driveDate: string;
  lastApplyDate: string;
  ctc?: string;
  company?: Company;
  jobRoles?: JobRole[];
  _count?: { applications?: number };
};

type Application = {
  _id?: string;
  id?: string;
  stage: string;
  appliedAt: string;
  drive?: Drive;
  jobRole?: JobRole;
  student?: { name?: string; enrollmentNo?: string };
};

const stages = [
  "APPLIED",
  "SHORTLISTED",
  "ASSESSMENT",
  "INTERVIEW",
  "OFFERED",
  "JOINED",
  "REJECTED",
  "WITHDRAWN",
];

export default function Placements() {
  const { user } = useAuth();
  const canManage = user?.role === "admin";
  const [companies, setCompanies] = useState<Company[]>([]);
  const [drives, setDrives] = useState<Drive[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [driveTitle, setDriveTitle] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [description, setDescription] = useState("");
  const [eligibilityCriteria, setEligibilityCriteria] = useState("");
  const [driveDate, setDriveDate] = useState("");
  const [lastApplyDate, setLastApplyDate] = useState("");
  const [ctc, setCtc] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [openings, setOpenings] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [companiesRes, drivesRes, applicationsRes] = await Promise.all([
        api.get("/placements/companies"),
        api.get("/placements/drives"),
        api.get("/placements/applications"),
      ]);
      setCompanies(Array.isArray(companiesRes.data) ? companiesRes.data : []);
      setDrives(Array.isArray(drivesRes.data) ? drivesRes.data : []);
      setApplications(Array.isArray(applicationsRes.data) ? applicationsRes.data : []);
    } catch (error) {
      console.log(error);
      toast.error("Failed to load placement data");
    } finally {
      setLoading(false);
    }
  };

  const createCompany = async () => {
    if (!companyName.trim()) {
      toast.error("Company name is required");
      return;
    }

    try {
      await api.post("/placements/companies", {
        name: companyName.trim(),
        industry: industry || undefined,
      });
      toast.success("Company created");
      setCompanyName("");
      setIndustry("");
      fetchAll();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create company");
    }
  };

  const createDrive = async () => {
    if (!driveTitle || !companyId || !driveDate || !lastApplyDate || !jobTitle) {
      toast.error("Drive, company, dates, and job role are required");
      return;
    }

    try {
      await api.post("/placements/drives", {
        title: driveTitle,
        companyId,
        description: description || undefined,
        eligibilityCriteria: eligibilityCriteria || undefined,
        driveDate,
        lastApplyDate,
        ctc: ctc || undefined,
        jobRoles: [
          {
            title: jobTitle,
            openings,
          },
        ],
      });
      toast.success("Placement drive created");
      setDriveTitle("");
      setDescription("");
      setEligibilityCriteria("");
      setDriveDate("");
      setLastApplyDate("");
      setCtc("");
      setJobTitle("");
      setOpenings(1);
      fetchAll();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create drive");
    }
  };

  const apply = async (drive: Drive, jobRoleId: string) => {
    const driveId = drive._id || drive.id || "";
    try {
      await api.post(`/placements/drives/${driveId}/apply`, { jobRoleId });
      toast.success("Application submitted");
      fetchAll();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to apply");
    }
  };

  const updateStage = async (applicationId: string, stage: string) => {
    try {
      await api.patch(`/placements/applications/${applicationId}`, { stage });
      toast.success("Application updated");
      fetchAll();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update application");
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Placements</h1>
        <p className="text-muted-foreground">
          Manage placement drives and student applications.
        </p>
      </div>

      {canManage && (
        <div className="grid gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Add Company</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Label>Company Name</Label>
                <Input
                  value={companyName}
                  onChange={(event) => setCompanyName(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Industry</Label>
                <Input value={industry} onChange={(event) => setIndustry(event.target.value)} />
              </div>
              <Button onClick={createCompany}>Create Company</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Create Drive</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Drive Title</Label>
                <Input value={driveTitle} onChange={(event) => setDriveTitle(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Company</Label>
                <Select value={companyId} onValueChange={setCompanyId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select company" />
                  </SelectTrigger>
                  <SelectContent>
                    {companies.map((company) => {
                      const id = company._id || company.id || "";
                      return (
                        <SelectItem key={id} value={id}>
                          {company.name}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Drive Date</Label>
                <DateTimePicker
                  value={driveDate}
                  onChange={setDriveDate}
                  placeholder="Pick drive date & time"
                />
              </div>
              <div className="space-y-2">
                <Label>Last Apply Date</Label>
                <DateTimePicker
                  value={lastApplyDate}
                  onChange={setLastApplyDate}
                  placeholder="Pick last apply date & time"
                />
              </div>
              <div className="space-y-2">
                <Label>CTC</Label>
                <Input value={ctc} onChange={(event) => setCtc(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Job Role</Label>
                <Input value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Openings</Label>
                <Input
                  type="number"
                  min={1}
                  value={openings}
                  onChange={(event) => setOpenings(Number(event.target.value))}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Description</Label>
                <Textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Eligibility Criteria</Label>
                <Textarea
                  value={eligibilityCriteria}
                  onChange={(event) => setEligibilityCriteria(event.target.value)}
                />
              </div>
              <div className="md:col-span-2">
                <Button onClick={createDrive}>Create Drive</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Placement Drives</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          {loading ? (
            <div className="py-10 text-center text-muted-foreground">Loading drives...</div>
          ) : drives.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground">No drives available.</div>
          ) : (
            drives.map((drive) => (
              <div key={drive._id || drive.id} className="rounded-md border p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">{drive.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {drive.company?.name} • {new Date(drive.driveDate).toLocaleString()}
                    </p>
                    {drive.ctc && <p className="text-sm">CTC: {drive.ctc}</p>}
                    {drive.description && <p className="mt-2 text-sm">{drive.description}</p>}
                  </div>
                  <Badge variant="outline">{drive._count?.applications || 0} applications</Badge>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {drive.jobRoles?.map((role) => {
                    const roleId = role._id || role.id || "";
                    return (
                      <Button
                        key={roleId}
                        size="sm"
                        variant={canManage ? "outline" : "default"}
                        onClick={() => apply(drive, roleId)}
                        disabled={canManage || user?.role !== "student"}
                      >
                        {canManage ? role.title : `Apply: ${role.title}`}
                      </Button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{canManage ? "Applications" : "My Applications"}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Drive</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Stage</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {applications.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                    No applications yet.
                  </TableCell>
                </TableRow>
              ) : (
                applications.map((application) => {
                  const id = application._id || application.id || "";
                  return (
                    <TableRow key={id}>
                      <TableCell>
                        <div>{application.student?.name || "Me"}</div>
                        <div className="text-xs text-muted-foreground">
                          {application.student?.enrollmentNo}
                        </div>
                      </TableCell>
                      <TableCell>{application.drive?.title}</TableCell>
                      <TableCell>{application.jobRole?.title}</TableCell>
                      <TableCell>
                        {canManage ? (
                          <Select
                            value={application.stage}
                            onValueChange={(stage) => updateStage(id, stage)}
                          >
                            <SelectTrigger className="w-40">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {stages.map((stage) => (
                                <SelectItem key={stage} value={stage}>
                                  {stage}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Badge>{application.stage}</Badge>
                        )}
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
