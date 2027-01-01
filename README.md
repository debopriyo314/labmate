<div align="center">

# 🔬 LabMate

### Your Complete Physics Companion

A web-based physics laboratory and learning companion for students — calculate, explore formulas, and access semester-wise study resources in one place.

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Hosting-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)

**[🌐 Live Website](https://physics-labmate.web.app/) · [📚 Study Materials](https://physics-labmate.web.app/materials) · [🧮 Lab Tools](https://physics-labmate.web.app/tools)**

</div>

---

## 📖 About

LabMate simplifies physics practical work and academic learning with laboratory calculators, a searchable formula book, and a dedicated materials library. It is designed to give physics students convenient access to the tools and resources they need throughout their course.

## ✨ Features

### 🧮 Physics Calculators

- Vernier Caliper Calculator
- Screw Gauge Calculator
- Degree–Minute–Second (DMS) Calculator
- Scientific Calculator
- Unit Converter
- Percentage Error Calculator
- Automatic Graph Plotter (scatter plots, linear regression, optional uncertainty bars, PNG export and print-to-PDF)

[Explore lab tools →](https://physics-labmate.web.app/tools)

### 📖 Formula Book

- 180+ physics formulas, organized by topic
- Instant formula search
- Mathematical notation rendered with KaTeX

[Open Formula Book →](https://physics-labmate.web.app/formula-book)

### 📚 Materials Library

A dedicated section for physics practicals, study notes, and academic resources.

- Semester-wise organization from Semester 1 to Semester 8
- Direct access to Google Drive folders
- A single link to the complete physics materials library
- New files added to the existing shared folders are accessible without updating the website
- Responsive navigation from desktop and mobile devices

[Browse study materials →](https://physics-labmate.web.app/materials)

### 📱 Installable Web App (PWA)

- Install LabMate from a supported browser, without an app store.
- Use calculators and the Formula Book offline after the first complete online load.
- New versions are downloaded by the service worker and an update button appears when ready.
- Google Drive materials require an internet connection.

The production build generates a versioned service worker in `dist/sw.js`. To test installation and offline mode locally, run `npm run build` followed by `npm run preview`; service workers are not registered in development mode.

### 🔍 Smart Search

Quickly find calculators, tools, the Formula Book, Materials, and other pages directly from the homepage.

### 📊 Records

My Records stores completed calculator results and explicitly saved graphs and unit conversions on the current browser/device, with search, renaming, deletion, JSON backup/import, and graph reopening. No account is required. Data may be lost if browser storage is cleared; export a backup before changing devices.

---

## 🛠 Tech Stack

| Technology | Purpose |
| --- | --- |
| React & TypeScript | Application and UI |
| Tailwind CSS | Responsive styling |
| React Router | Page navigation |
| KaTeX | Mathematical formatting |
| Lucide React | Interface icons |
| Vite | Development and production builds |
| Firebase Hosting | Website hosting |
| Google Drive | Academic resource storage |

## 🚀 Getting Started

### Prerequisites

- Node.js and npm
- Git

### Installation

```bash
git clone https://github.com/debopriyo314/labmate.git
cd labmate
npm install
npm run dev
```

Open the local URL displayed in the terminal.

### Production build

```bash
npm run build
```

The production files are generated in the `dist/` directory.

### Code quality

```bash
npm run lint
```

Graph calculation and record-storage tests (Node.js 24+):

```bash
node --test tests/graph.test.mjs tests/records.test.mjs
```

## 📂 Project Structure

```text
src/
├── assets/
├── components/
│   ├── common/
│   ├── formulas/
│   ├── home/
│   └── tools/
├── data/
│   ├── formulas/
│   ├── features.ts
│   ├── formulas.ts
│   ├── searchData.ts
│   └── tools.ts
├── layouts/
├── pages/
│   ├── Home.tsx
│   ├── Tools.tsx
│   ├── FormulaBook.tsx
│   ├── Materials.tsx
│   └── Records.tsx
├── utils/
├── App.tsx
├── index.css
└── main.tsx
```

## 🎯 Roadmap

- [x] Physics calculators
- [x] Searchable Formula Book
- [x] Semester-wise Materials library with Google Drive integration
- [ ] Dark mode
- [x] Local calculation history and saved graphs
- [ ] Practical manuals
- [ ] Favourite formulas
- [ ] Expanded universal search
- [x] Progressive Web App (PWA)

## 🤝 Contributing

Ideas, improvements, and bug reports are welcome.

- [Open an issue](https://github.com/debopriyo314/labmate/issues)
- Submit a pull request with your proposed changes.

## 👨‍💻 Developer

**Debopriya Mandal**

B.Sc. Physics Student

Interested in physics, software development, educational technology, and web applications.

[GitHub profile](https://github.com/debopriyo314)

## 📄 License

MIT — as declared by the project. A standalone LICENSE file is not currently included.

---

<div align="center">

**⭐ If you find LabMate useful, consider starring the repository!**

Made with ❤️ for physics students.

</div>

