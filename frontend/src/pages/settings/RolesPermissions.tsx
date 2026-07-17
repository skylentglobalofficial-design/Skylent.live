import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const roles = [
  {
    name: "Super Admin",
    scope: "Platform",
    permissions: ["Tenants", "Plans", "Platform settings", "All organizations"],
  },
  {
    name: "College Admin",
    scope: "Single college",
    permissions: [
      "Users",
      "Classes",
      "Subjects",
      "Course offerings",
      "Academic setup",
      "Timetable",
      "Fees",
      "Reports",
    ],
  },
  {
    name: "Faculty",
    scope: "Assigned courses",
    permissions: [
      "My courses (assigned)",
      "Content / materials",
      "Assignments",
      "Exams",
      "Attendance",
      "Marks",
    ],
  },
  {
    name: "Student",
    scope: "College enrollment",
    permissions: ["Courses", "Assignments", "Exams", "Attendance", "Fees"],
  },
  {
    name: "Open Student",
    scope: "No college — purchased certs only",
    permissions: [
      "Certificate courses (enrolled)",
      "Course player / progress",
      "My certificates",
    ],
  },
  {
    name: "Parent",
    scope: "Linked student",
    permissions: ["Attendance", "Fees", "Announcements", "Progress"],
  },
];

export default function RolesPermissions() {
  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Roles & Permissions</h1>
        <p className="text-muted-foreground">
          Current access model used by the backend authorization layer.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {roles.map((role) => (
          <Card key={role.name}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-3">
                {role.name}
                <Badge variant="outline">{role.scope}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {role.permissions.map((permission) => (
                <Badge key={permission} variant="secondary">
                  {permission}
                </Badge>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
