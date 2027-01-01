import { Calculator, BookMarked, LibraryBig, FolderOpen } from "lucide-react";

export const features = [
  { title: "Lab Tools", description: "Measurement, conversion and scientific calculators.", icon: Calculator, path: "/tools" },
  { title: "Formula Book", description: "Find physics equations, definitions and SI units.", icon: BookMarked, path: "/formula-book" },
  { title: "Materials", description: "Physics notes and practicals organized by semester.", icon: LibraryBig, path: "/materials" },
  { title: "My Records", description: "Review saved calculations and reopen graphs.", icon: FolderOpen, path: "/records" },
];
