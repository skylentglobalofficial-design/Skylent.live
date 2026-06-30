import { useState, useEffect } from "react";
import { CalendarPlus, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import type { academicYear, Class } from "@/types";

export interface GenSettings {
  semesterId?: string;
}

interface Props {
  onGenerate: (
    classId: string,
    yearId: string,
    settings: GenSettings
  ) => Promise<void>;
  onClassChange: (classId: string) => void;
  isGenerating: boolean;
  selectedClass: string;
  setSelectedClass: (classId: string) => void;
  canManage?: boolean;
}
const GeneratorControls = ({
  onGenerate,
  onClassChange,
  isGenerating,
  selectedClass,
  setSelectedClass,
  canManage = false,
}: Props) => {
  const [classes, setClasses] = useState<Class[]>([]);
  const [years, setYears] = useState<academicYear[]>([]);
  const [selectedYear, setSelectedYear] = useState("");
  const [loadingData, setLoadingData] = useState(false);
  const selectedClassData = classes.find((item) => item._id === selectedClass);

  useEffect(() => {
    const fetchData = async () => {
      setLoadingData(true);
      try {
        const [clsRes, yearRes] = await Promise.all([
          api.get("/classes"),
          api.get("/academic-years"), // Get all years so we can see history if needed
        ]);
        setClasses(clsRes.data.classes);
        setYears(yearRes.data.years);

        // Auto-select current year
        const current = yearRes.data.years?.find(
          (y: academicYear) => y.isCurrent
        );

        if (current?._id) setSelectedYear(current._id);
      } catch (error) {
        toast.error("Failed to load selection data");
      } finally {
        setLoadingData(false);
      }
    };
    fetchData();
  }, []);

  const handleGenerateClick = () => {
    if (!selectedClass || !selectedYear) {
      toast.error("Please select both a Class and Academic Year");
      return;
    }

    if (!selectedClassData?.currentSemester?._id) {
      toast.error("Selected class needs a current semester");
      return;
    }

    onGenerate(selectedClass, selectedYear, {
      semesterId: selectedClassData.currentSemester._id,
    });
  };

  const handleClassSelect = (val: string) => {
    setSelectedClass(val);
    onClassChange(val);
  };
  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>
              {canManage ? "Timetable Controls" : "View Timetable"}
            </CardTitle>
            <CardDescription>
              Select class and academic year schedule
            </CardDescription>
          </div>
          {isGenerating && (
            <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-50 px-3 py-1 rounded-full animate-pulse">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving timetable...</span>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Academic Year</Label>
            <Select
              value={selectedYear}
              onValueChange={setSelectedYear}
              disabled={loadingData}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select Year" />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y._id} value={y._id}>
                    {y.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Class</Label>
            <Select
              value={selectedClass}
              onValueChange={handleClassSelect}
              disabled={loadingData}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select Class" />
              </SelectTrigger>
              <SelectContent>
                {classes.map((c) => (
                  <SelectItem key={c._id} value={c._id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {canManage && (
          <Button
            className="w-full mt-2"
            onClick={handleGenerateClick}
            disabled={isGenerating || !selectedClass || !selectedYear}
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating
              </>
            ) : (
              <>
                <CalendarPlus className="mr-2 h-4 w-4" /> Create Timetable
              </>
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

export default GeneratorControls;
