import { useState, useEffect } from "react";
import { toast } from "sonner";
import { CheckCircle2, Upload } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import type { period, schedule } from "@/types";
import GeneratorControls, {
  type GenSettings,
} from "@/components/timetable/GeneratorControls";
import TimetableGrid from "@/components/timetable/TimetableGrid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type TimetableRecord = {
  _id?: string;
  id?: string;
  status?: string;
  version?: number;
  periods?: any[];
};

type LookupRecord = {
  _id?: string;
  id?: string;
  name?: string;
  code?: string;
  email?: string;
};

const importPlaceholder = `MONDAY,09:00,09:50,CS301,Nikhil Saraswat,LAB1
MONDAY,10:00,10:50,HS112L,Abhishek Goyal,Room 204
TUESDAY,09:00,09:50,IT302L,,`;

const Timetable = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const isStudent = user?.role === "student";

  const [scheduleData, setScheduleData] = useState<schedule[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedTimetable, setSelectedTimetable] = useState<TimetableRecord | null>(null);
  const [importText, setImportText] = useState("");
  const [replaceExisting, setReplaceExisting] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [subjects, setSubjects] = useState<LookupRecord[]>([]);
  const [teachers, setTeachers] = useState<LookupRecord[]>([]);
  const [rooms, setRooms] = useState<LookupRecord[]>([]);

  const selectedTimetableId = getId(selectedTimetable);

  // fetch timetable
  const fetchTimetable = async (classId: string) => {
    if (!classId) return;

    try {
      setLoadingSchedule(true);
      const { data } = await api.get(`/timetables?batchId=${classId}`);
      const timetable = Array.isArray(data) ? data[0] : null;
      setSelectedTimetable(timetable);
      setScheduleData(toSchedule(timetable?.periods || []));
    } catch (error: any) {
      setSelectedTimetable(null);
      if (error.response && error.response.status === 404) {
        setScheduleData([]);
        if (!isAdmin) {
          // Only show toast if user isn't admin (admins expect empty on new classes)
          toast("No schedule found for this class", { icon: "📅" });
        }
      } else {
        toast.error("Failed to load timetable");
      }
    } finally {
      setLoadingSchedule(false);
    }
  };

  useEffect(() => {
    if (!isAdmin) return;

    const fetchLookups = async () => {
      try {
        const [subjectRes, teacherRes, roomRes] = await Promise.all([
          api.get("/subjects"),
          api.get("/users?role=teacher&limit=100"),
          api.get("/rooms"),
        ]);
        setSubjects(subjectRes.data.subjects || []);
        setTeachers(teacherRes.data.users || []);
        setRooms(Array.isArray(roomRes.data) ? roomRes.data : []);
      } catch (error) {
        console.log(error);
        toast.error("Failed to load timetable import data");
      }
    };

    fetchLookups();
  }, [isAdmin]);

  // auto fetch using useEffect
  useEffect(() => {
    if (selectedClass) {
      fetchTimetable(selectedClass);
    }
  }, [selectedClass]);

  const handleGenerate = async (
    classId: string,
    yearId: string,
    settings: GenSettings
  ) => {
    if (!settings.semesterId) {
      toast.error("Selected class needs a current semester");
      return;
    }

    try {
      setIsGenerating(true);
      const existingRes = await api.get(
        `/timetables?batchId=${classId}&semesterId=${settings.semesterId}`
      );
      const existing = Array.isArray(existingRes.data) ? existingRes.data[0] : null;

      if (existing) {
        setSelectedTimetable(existing);
        toast.success("Using existing timetable");
      } else {
        const { data } = await api.post("/timetables", {
          batchId: classId,
          academicYearId: yearId,
          semesterId: settings.semesterId,
        });
        setSelectedTimetable(data);
        toast.success("Timetable created");
      }

      await fetchTimetable(classId);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create timetable");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImportPeriods = async () => {
    if (!selectedTimetableId) {
      toast.error("Create or select a timetable first");
      return;
    }

    try {
      const periods = parseTimetableImport(importText, { subjects, teachers, rooms });
      if (periods.length === 0) {
        toast.error("Add at least one timetable row");
        return;
      }

      setIsImporting(true);
      await api.post(`/timetables/${selectedTimetableId}/periods/import`, {
        replaceExisting,
        periods,
      });
      toast.success("Timetable periods imported");
      await fetchTimetable(selectedClass);
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || "Failed to import periods");
    } finally {
      setIsImporting(false);
    }
  };

  const handlePublish = async () => {
    if (!selectedTimetableId) {
      toast.error("Create or select a timetable first");
      return;
    }

    try {
      setIsPublishing(true);
      const { data } = await api.post(`/timetables/${selectedTimetableId}/publish`);
      setSelectedTimetable(data);
      toast.success("Timetable published");
      await fetchTimetable(selectedClass);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to publish timetable");
    } finally {
      setIsPublishing(false);
    }
  };

  //   console.log("class timetable:", scheduleData);
  //   console.log("selected class:", selectedClass);
  return (
    <div className="p-4 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Timetable Management
        </h1>
        <p className="text-muted-foreground">
          {isStudent
            ? "View your weekly class schedule."
            : "View or manage weekly schedules."}
        </p>
      </div>
      {!isStudent && (
        <GeneratorControls
          onGenerate={handleGenerate}
          onClassChange={fetchTimetable}
          isGenerating={isGenerating}
          selectedClass={selectedClass}
          setSelectedClass={setSelectedClass}
          canManage={isAdmin}
        />
      )}
      {isAdmin && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <CardTitle>Import Periods</CardTitle>
              <div className="flex items-center gap-2">
                {selectedTimetable && (
                  <>
                    <Badge variant="outline">v{selectedTimetable.version || 1}</Badge>
                    <Badge variant={selectedTimetable.status === "PUBLISHED" ? "default" : "secondary"}>
                      {selectedTimetable.status || "DRAFT"}
                    </Badge>
                  </>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              value={importText}
              onChange={(event) => setImportText(event.target.value)}
              placeholder={importPlaceholder}
              className="min-h-36 font-mono text-sm"
              disabled={!selectedTimetableId || isImporting}
            />
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="replace-existing"
                  checked={replaceExisting}
                  onCheckedChange={(checked) => setReplaceExisting(checked === true)}
                />
                <Label htmlFor="replace-existing">Replace existing periods</Label>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={handleImportPeriods}
                  disabled={!selectedTimetableId || isImporting || !importText.trim()}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  {isImporting ? "Importing" : "Import"}
                </Button>
                <Button
                  onClick={handlePublish}
                  disabled={
                    !selectedTimetableId ||
                    isPublishing ||
                    selectedTimetable?.status === "PUBLISHED"
                  }
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  {isPublishing ? "Publishing" : "Publish"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      <TimetableGrid schedule={scheduleData} isLoading={loadingSchedule} />
    </div>
  );
};

export default Timetable;

function toSchedule(periods: any[]): schedule[] {
  const byDay = new Map<string, period[]>();

  for (const item of periods) {
    const day = toTitleDay(item.day);
    const row: period = {
      _id: item._id || item.id,
      subject: item.subject || {
        _id: item.courseOffering?._id || item.courseOffering?.id || "",
        name: item.courseOffering?.title || "Class",
        code: "",
      },
      teacher: item.teacher || { _id: "", name: "Unassigned" },
      startTime: item.startTime,
      endTime: item.endTime,
    };

    byDay.set(day, [...(byDay.get(day) || []), row]);
  }

  return [...byDay.entries()].map(([day, rows]) => ({
    day,
    periods: rows.sort((a, b) => a.startTime.localeCompare(b.startTime)),
  }));
}

function toTitleDay(day: string) {
  return day.charAt(0).toUpperCase() + day.slice(1).toLowerCase();
}

function getId(record?: { _id?: string; id?: string } | null) {
  return record?._id || record?.id || "";
}

function parseTimetableImport(
  input: string,
  lookups: {
    subjects: LookupRecord[];
    teachers: LookupRecord[];
    rooms: LookupRecord[];
  }
) {
  return input
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const rowNumber = index + 1;
      const [dayToken, startTime, endTime, subjectToken, teacherToken, roomToken] = line
        .split(",")
        .map((part) => part.trim());
      const day = normalizeDay(dayToken);

      if (!day || !startTime || !endTime) {
        throw new Error(`Row ${rowNumber} needs day, start time, and end time`);
      }

      if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
        throw new Error(`Row ${rowNumber} time must use HH:mm`);
      }

      return {
        day,
        startTime,
        endTime,
        subjectId: resolveLookupId(subjectToken, lookups.subjects, "Subject", rowNumber),
        teacherId: resolveLookupId(teacherToken, lookups.teachers, "Teacher", rowNumber),
        roomId: resolveLookupId(roomToken, lookups.rooms, "Room", rowNumber),
      };
    });
}

function normalizeDay(value?: string) {
  const day = value?.trim().toUpperCase();
  const aliases: Record<string, string> = {
    MON: "MONDAY",
    MONDAY: "MONDAY",
    TUE: "TUESDAY",
    TUESDAY: "TUESDAY",
    WED: "WEDNESDAY",
    WEDNESDAY: "WEDNESDAY",
    THU: "THURSDAY",
    THURSDAY: "THURSDAY",
    FRI: "FRIDAY",
    FRIDAY: "FRIDAY",
    SAT: "SATURDAY",
    SATURDAY: "SATURDAY",
    SUN: "SUNDAY",
    SUNDAY: "SUNDAY",
  };

  return day ? aliases[day] : undefined;
}

function resolveLookupId(
  token: string | undefined,
  records: LookupRecord[],
  label: string,
  rowNumber: number
) {
  const value = token?.trim();
  if (!value) return undefined;

  const normalized = value.toLowerCase();
  const match = records.find((record) =>
    [record._id, record.id, record.code, record.name, record.email]
      .filter(Boolean)
      .some((item) => String(item).toLowerCase() === normalized)
  );

  if (!match) {
    throw new Error(`${label} "${value}" was not found at row ${rowNumber}`);
  }

  return getId(match);
}
