import { useState, useEffect } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import type { period, schedule } from "@/types";
import GeneratorControls, {
  type GenSettings,
} from "@/components/timetable/GeneratorControls";
import TimetableGrid from "@/components/timetable/TimetableGrid";

const Timetable = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const isStudent = user?.role === "student";

  const [scheduleData, setScheduleData] = useState<schedule[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedClass, setSelectedClass] = useState("");

  // fetch timetable
  const fetchTimetable = async (classId: string) => {
    if (!classId) return;

    try {
      setLoadingSchedule(true);
      const { data } = await api.get(`/timetables?batchId=${classId}`);
      const timetable = Array.isArray(data) ? data[0] : null;
      setScheduleData(toSchedule(timetable?.periods || []));
    } catch (error: any) {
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

  // auto fetch using useEffect
  useEffect(() => {
    if (selectedClass) {
      fetchTimetable(selectedClass);
    }
  }, [selectedClass]);

  const handleGenerate = async (
    _selectedClass: string,
    _yearId: string,
    _settings: GenSettings
  ) => {
    setIsGenerating(false);
    toast.info("Timetable import/create UI is not enabled yet.");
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
        />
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
