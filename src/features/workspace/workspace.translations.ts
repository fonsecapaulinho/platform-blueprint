export const workspaceMessages = {
  "en-US": {
    nav: "Workspace navigation", home: "Overview", assignments: "Assignments", library: "Lesson library",
    students: "Students", signOut: "Sign out", teacher: "Teacher workspace", student: "Student workspace",
    welcome: (name: string) => `Welcome back, ${name}.`,
    teacherIntro: "See who needs feedback and keep your lessons moving.",
    studentIntro: "Pick up your English practice and see how far you've come.",
    level: "English level", active: "To do", finished: "Submitted or reviewed", pending: "Awaiting review",
    upNext: "Up next", recent: "Submitted work", queue: "Review queue", lessons: "Lessons",
    allClear: "You're all caught up. New assignments will appear here.",
    noRecent: "Your submitted assignments will appear here.", noReviews: "No submissions waiting for review.",
    noLessons: "No lessons yet.", noStudents: "No students yet.", noAssignments: "No assignments yet.",
    viewAll: "View all", assigned: "Assigned", studentList: "Your students", lessonList: "Your lessons",
    published: "Published", draft: "Draft", studentAssignments: "My assignments",
    loading: "Loading your workspace…", failure: "Your workspace could not be loaded.", retry: "Try again",
    status: { "in-progress": "In progress", "not-started": "Not started", reviewed: "Reviewed", submitted: "Submitted", overdue: "Overdue" },
    denied: (role: string) => `This page is only available in the ${role} workspace.`,
  },
};
