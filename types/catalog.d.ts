/** Public read-only interfaces for the DOM-independent educational catalog. */
interface CatalogQuestion {
 readonly id: string;
 readonly prompt: string;
 readonly choices: readonly string[];
 readonly answer: number;
 readonly why: string;
}
interface CatalogLesson {
 readonly id: string;
 readonly title: string;
 readonly explanation: string;
 readonly example: string;
 readonly questions: readonly CatalogQuestion[];
}
interface CatalogSubject {
 readonly id: string;
 readonly label: string;
 readonly icon: string;
 readonly color: string;
 readonly summary: string;
 readonly lessons: readonly CatalogLesson[];
}
interface SchoolLessonCatalog {
 readonly subjects: readonly CatalogSubject[];
 getPractice(id: string): Readonly<LessonPractice> | null;
 mountPractice(host: HTMLElement | null, id: string): HTMLElement | null;
 getSubject(id: string): CatalogSubject | null;
 getById(id: string): CatalogLesson | null;
 getQuestion(id: string): CatalogQuestion | null;
 get(subjectId: string, lessonIndex?: number): CatalogLesson | null;
}
interface CatalogFacultyMember {
 readonly name: string;
 readonly role: string;
 readonly subjects: readonly string[];
}
interface SchoolFacultyCatalog {
 readonly source: string;
 readonly checked: string;
 readonly staff: readonly CatalogFacultyMember[];
 forSubject(id: string): CatalogFacultyMember[];
 getByName(name: string): CatalogFacultyMember | null;
}
interface LessonExercise { prompt: string; solution: string }
interface LessonPractice extends LessonExercise { hint: string }
interface ClassroomPlan {
 objectives: string[];
 demo: LessonExercise;
 practice: LessonPractice[];
 summary: string[];
 homework: LessonExercise;
}
interface SchoolClassroomCatalog {
 get(subjectId: string, lessonId: string): ClassroomPlan | null;
 lessonIds(): string[];
}
interface TeacherHelpEntry { prompt: string; answer: string }
interface TeacherHelpSuggestion { readonly prompt: string }
interface SchoolTeacherHelpCatalog {
 readonly subjects: readonly string[];
 readonly mode: "offline-bank";
 get(subjectId: string): TeacherHelpEntry[];
 match(subjectId: string, query: string): TeacherHelpEntry | null;
 suggest(subjectId: string, query: unknown, limit?: number): TeacherHelpSuggestion[];
}
interface Window {
 SchoolLessons: SchoolLessonCatalog;
 SchoolFaculty: SchoolFacultyCatalog;
 SchoolClassroom: SchoolClassroomCatalog;
 SchoolTeacherHelp: SchoolTeacherHelpCatalog;
}
