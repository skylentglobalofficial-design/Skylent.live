import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Award, Download, ExternalLink } from "lucide-react";
import { api, downloadCertificatePdf } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Certificate = {
  id?: string;
  _id?: string;
  certificateNo: string;
  courseTitleSnapshot: string;
  organizationNameSnapshot?: string;
  issuedAt: string;
  progressPct?: number;
  courseOffering?: { id?: string; _id?: string; title?: string };
};

function getId(item?: { id?: string; _id?: string } | null) {
  return item?._id || item?.id || "";
}

export default function MyCertificates() {
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const { data } = await api.get("/me/certificates");
        setCertificates(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load certificates");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const openDownload = async (cert: Certificate) => {
    const id = getId(cert);
    try {
      await downloadCertificatePdf(
        id,
        `certificate-${cert.certificateNo || id}.pdf`
      );
      toast.success("Certificate downloaded");
    } catch (error: any) {
      toast.error(error?.message || "Could not download certificate");
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            My Certificates
          </h1>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            Certificates earned by completing certificate courses at 100%.
          </p>
        </div>
        <Button asChild variant="outline" className="shrink-0">
          <Link to="/lms/certificate-courses">Browse courses</Link>
        </Button>
      </div>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <Award className="h-4 w-4 text-[#ff8068]" /> Earned certificates
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Download your official Skylent PDF certificate (name and date filled automatically).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course</TableHead>
                <TableHead>Certificate ID</TableHead>
                <TableHead>Issued</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground">
                    Loading…
                  </TableCell>
                </TableRow>
              ) : certificates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground">
                    No certificates yet. Complete a certificate course to earn one.
                  </TableCell>
                </TableRow>
              ) : (
                certificates.map((cert) => (
                  <TableRow key={getId(cert)}>
                    <TableCell className="font-medium">
                      {cert.courseTitleSnapshot}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {cert.certificateNo}
                    </TableCell>
                    <TableCell>
                      {new Date(cert.issuedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button size="sm" variant="outline" onClick={() => openDownload(cert)}>
                        <Download className="mr-1 h-3.5 w-3.5" /> Download PDF
                      </Button>
                      {cert.courseOffering && (
                        <Button size="sm" variant="ghost" asChild>
                          <Link
                            to={`/lms/courses/${getId(cert.courseOffering)}/learn`}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
