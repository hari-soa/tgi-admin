# TGI Admin – Backend

REST API of the school administration application of Collège Saint Michel (TGI Amparibe). It manages
accounts, grades, report cards, teacher attendance, discipline and announcements.

This repository holds the server. The web interface is in
[tgi-admin-ui](https://github.com/hari-soa/tgi-admin-ui).

## Stack

| Area           | Technology                                                 |
| -------------- | ---------------------------------------------------------- |
| Server         | Node.js, TypeScript, Express 5                             |
| Database       | PostgreSQL                                                 |
| API contract   | OpenAPI 3, express-openapi-validator, Swagger UI           |
| Security       | JSON Web Token, bcrypt, Helmet                             |
| PDF            | PDFKit                                                     |
| Quality        | GitHub Actions, CodeQL                                     |
| Hosting        | Render, with Railway as fallback                           |
| Interface      | React 18, Vite, Tailwind CSS, hosted on Vercel             |

## Roles

| Role      | Can do                                                                                             |
| --------- | -------------------------------------------------------------------------------------------------- |
| Admin     | manage accounts, subjects, announcements, attendance and student files; open and publish grades   |
| Secretary | enter and submit grades, browse the staff                                                          |
| Student   | read announcements, grades, report cards and discipline history                                    |
| Teacher   | listed in the staff, assigned to subjects and followed in attendance; no dedicated interface yet   |

A super administrator is also an admin. Only this account can modify itself and nobody can delete it.

## Interfaces

The interface is in French, with a white and blue theme. It adapts to computers, tablets and phones: the
sidebar becomes a bottom navigation bar on small screens. It can also be installed as a progressive web app.

### Sign in

Email and matricule.

### Admin

| Screen                  | Content                                                                                               |
| ----------------------- | ----------------------------------------------------------------------------------------------------- |
| "Dashboard"             | key figures, creation shortcuts, subjects per class, grades waiting for validation, result exports    |
| "Liste des étudiants"   | students sorted by class then matricule, class filter, account activation, student file, report card  |
| "Liste du personnel"    | staff cards and profiles                                                                              |
| "Pointage Professeurs"  | attendance slots of a day, with present, late or absent status                                        |
| "Annonces"              | create, edit and delete announcements                                                                 |
| "Mon profil"            | view and edit the profile                                                                             |

### Secretary

| Screen               | Content                                        |
| -------------------- | ---------------------------------------------- |
| "Dashboard"          | grade sessions waiting to be filled            |
| "Gestion des Notes"  | grade entry, draft and submission to the admin |
| "Liste du personnel" | staff cards and profiles                       |
| "Mon profil"         | personal information                           |

### Student

| Screen                   | Content                                              |
| ------------------------ | ---------------------------------------------------- |
| "Accueil"                | latest result, announcements, recent history         |
| "Notes & Bulletins"      | grades per subject, average, rank and PDF transcript |
| "Historique & Remarques" | absences, lateness, sanctions and remarks            |
| "Liste du personnel"     | staff cards and profiles                             |
| "Annonces"               | announcements for everyone or for the class          |
| "Mon profil"             | personal information                                 |

## Features

### Accounts and student files

- Students, teachers, secretaries and administrators, with a profile picture.
- Email and contact number are added when the profile is edited.
- A student file gathers personal data, discipline history (absence, lateness, suspension, infirmary,
  early leave permit) and remarks.
- Staff matricules are only visible to administrators and to their owner.

### Grades

1. The admin opens a session: class, subject, exam type and term.
2. The secretary enters the grades out of 20 and submits them.
3. The admin corrects them if needed and writes the reason of each absence.
4. The admin publishes them and the report cards are computed.

A student without a grade is marked absent: the absence is added to the student file and the subject is not
counted in the averages.

### Report cards and exports

- Each year has three terms, each with a half-term exam and a term exam.
- A report card grade is the grade out of 20 multiplied by the subject coefficient.
- Averages and class ranks are computed automatically.
- The admin previews and downloads one PDF for a whole class: exam report cards, or annual transcripts once
  the six exams have grades.
- Archiving the annual transcripts starts a new academic year for the class; past results stay in each profile.

### Teacher attendance

- Weekly slots per teacher, subject and class.
- Lateness is computed with the school time zone; an absence can carry a reason.
- A teacher cannot have more than two classes at the same time.

### Announcements

Sent to everyone or to selected classes, with a normal or urgent priority.

## Demo account

| Email            | Password   |
| ---------------- | ---------- |
| `demo@gmail.com` | `demopass` |

- It opens the admin interface, with the same screens, layout and PDF exports as a real account.
- All its data is fictional: people, subjects, grades, announcements and attendance.
- It is read-only: every change is refused with a message.
- It never sends a request to the server, so real data cannot be reached from it.

## OpenAPI-first design

`docs/openAPI.yml` is the single source of truth. There is no route file.

| Concern           | How the specification drives it                                                                                                     |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Routing           | every operation has a unique `operationId`, resolved to a controller handler of the same name (`src/utils/operationRegistry.ts`)    |
| Authentication    | `bearerAuth` security scheme, verified by `authenticateWithSpecification` (`src/middlewares/authMiddleware.ts`)                     |
| Authorization     | the `x-roles` list of each operation                                                                                                |
| Validation        | request schemas, validated by `express-openapi-validator` (`src/middlewares/validateMiddlewares.ts`)                                |
| Frontend contract | `GET /api/v1/spec` serves the document; the frontend finds the path, method and parameters of each operation from its `operationId` |

## Security

- Every operation except sign-in and the specification requires a token.
- The specification lists the roles allowed on each operation and validates every request.
- Passwords are stored hashed.
- A student can only read their own grades, history and remarks.

## Architecture

```
docs/openAPI.yml   API specification
src/
  controllers/     one handler per operation
  services/        business rules and PDF generation
  repositories/    SQL queries
  middlewares/     authentication, validation, errors
  dtos/, models/   types
  db/              schema and migration
```

A request goes through the specification middleware, then the controller, the service and the repository.
