# Endpoint-to-Endpoint Code Flow: LearnHub

This guide provides a practical, code-level architectural trace of how raw actions performed on the Frontend (Next.js) navigate the HTTP layer, hit the Backend API (NestJS), and ultimately serialize into the SQLite Data Layer via TypeORM.

---

## 1. Course & Curriculum Creation

### **Frontend (Next.js UI)**
Path: `frontend/src/app/instructor/courses/[courseId]/manage/page.tsx`
- **Action**: The instructor clicks "Add Lesson", filling out a form (e.g. Video URL, Duration, Title).
- **Execution**: The localized state (`lessonForm`) gets serialized. If the lesson contains raw coding boilerplates or internal quiz JSON, it is parsed via `JSON.stringify(validQuestions)`.
- **API Call**: `api.post(\`/modules/\${activeModuleId}/lessons\`, payload)` is triggered via the global Axios client (`api.ts`).

### **Backend (NestJS API)**
Path: `backend/src/modules/courses/courses.controller.ts` > `courses.service.ts`
- **Controller**: `@Post('modules/:id/lessons')` intercepts the payload. Uses `@CurrentUser()` decorator to aggressively check the JWT session.
- **Service Trace (addLesson)**: 
  1. Locates the Module using `moduleRepo.findOne`.
  2. Dynamically calculates `maxOrder = module.lessons?.length || 0` so the new lesson automatically sinks to the bottom of the curriculum list.
  3. Uses TypeORM: `this.lessonRepo.create({ ...data, moduleId, orderIndex: maxOrder })`.
  4. Finally, executes an atomic query builder patch updating the total cache: `SET totalLessons = totalLessons + 1` directly on the parent Course entity.

---

## 2. Quiz Questions Database Synchronization

### **Frontend (Next.js UI)**
Path: `frontend/src/app/instructor/quizzes/[quizId]/edit/page.tsx`
- **Action**: An instructor hits the "Save questions" button after picking a correct answer radio button.
- **Data Cleanup**: A `useMemo` hook normalizes missing inputs (sweeping away empty textbox inputs using `filter(Boolean)`).
- **API Call**: `api.post('/quizzes/[id]/questions', normalizedQuestions)` fires. Critically, we now pass down the specific Tracker `id` strings alongside each question payload.

### **Backend (NestJS API)**
Path: `backend/src/modules/assessments/assessments.controller.ts` > `assessments.service.ts`
- **Controller**: `@Post(':id/questions')` catches it.
- **Service Trace (addQuestions)**:
  1. We parse the payload to extract existing tracking IDs: `incomingIds`.
  2. Fetches the currently alive records from DB.
  3. **Synchronization Logic**: The backend calculates the difference (`existing.filter(e => !incomingIds.includes(e.id))`).
  4. If a question was removed, we use `In(deleteIds)` to safely wipe attached student `Answers` *prior* to wiping the `Question` to bypass hard SQLite Foreign Key Constraint blocks.
  5. Finally, we run `questionRepo.save(entities)`. Because TypeORM scans the tracking IDs natively, it elegantly `UPDATE`s existing rows and `INSERT`s new ones.

---

## 3. Course Completion & Gamification Hook

### **Frontend (Next.js UI)**
Path: `frontend/src/app/dashboard/courses/[courseId]/learn/page.tsx`
- **Action**: A student finishes the `ReactPlayer` video (`onEnded` event) or submits a local code snippet.
- **API Call**: The client performs `api.post(\`/courses/lessons/\${lessonId}/complete\`)`.

### **Backend (NestJS API)**
Path: `backend/src/modules/courses/courses.controller.ts` -> `courses.service.ts` -> `gamification.service.ts`
- **Controller**: `@Post('lessons/:id/complete')` handles the event.
- **Service Trace (completeLesson)**:
  1. Checks `progressRepo.findOne` to ensure the student isn't maliciously spamming the complete endpoint for double points.
  2. Submits progress. Updates `progress.completedAt = new Date()`.
  3. Safely awards the standard incremental reward: `GamificationService.awardXP(10)`.
  4. Runs the massive progress check: `recalculateProgress()`.
- **System Hook (recalculateProgress)**:
  - Divides `completedLessons` by `totalLessons`.
  - Determines if percentage `pct >= 100`.
  - Upgrades overall Enrollment status to `COMPLETED`.

---

## 4. On-the-Fly Certificate Generation

Triggered strictly as the *final domino* downstream from **Step 3 (Course Completion)**.

### **Backend Execution**
Path: `backend/src/modules/certifications/certifications.service.ts`
- **Trigger**: `recalculateProgress()` executes `this.certificationsService.generate(userId, courseId)`.
- **Service Trace (generate)**:
  1. Does a pre-check: `this.certRepo.findOne` to guarantee we don't mint two diplomas for one student on lag.
  2. Auto-hashes an official cryptographic-like ID string utilizing Date keys and randomization: `LH-\${Date.now}-\${Math.random}`.
  3. Instantiates universal QR and PDF endpoint paths dynamically string-matched to the App URL config environment variable.
  4. Drops it into the SQLite table via `this.certRepo.save(...)`.
- **The Result**: The next time the User UI fires `api.get('/certifications/mine')`, this verified credential string populates inside their awards cabinet allowing 3rd parties to ping `/api/certifications/verify/:number` to fetch its validity flag natively from the database representation!
