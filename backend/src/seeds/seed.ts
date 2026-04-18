import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User, UserRole } from '../modules/users/entities/user.entity';
import { Course, CourseModule, Lesson, CourseStatus, LessonType } from '../modules/courses/entities/course.entity';
import { Quiz, Question, Difficulty, QuizType } from '../modules/assessments/entities/assessment.entity';
import { Badge } from '../modules/gamification/entities/gamification.entity';

/**
 * Run with: npx ts-node src/seeds/seed.ts
 * Requires DB to be running first (docker-compose up -d)
 */
async function seed() {
  const ds = new DataSource({
    type: 'better-sqlite3',
    database: 'learnhub.db',
    synchronize: true,
    entities: [__dirname + '/../modules/**/entities/*.entity{.ts,.js}'],
  });

  await ds.initialize();
  console.log('🌱 Seeding database...');

  const userRepo = ds.getRepository(User);
  const courseRepo = ds.getRepository(Course);
  const moduleRepo = ds.getRepository(CourseModule);
  const lessonRepo = ds.getRepository(Lesson);
  const quizRepo = ds.getRepository(Quiz);
  const questionRepo = ds.getRepository(Question);
  const badgeRepo = ds.getRepository(Badge);

  // ── Users ─────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('password123', 12);

  const admin = await userRepo.save(userRepo.create({
    email: 'admin@learnhub.com', passwordHash, fullName: 'Admin User',
    role: UserRole.ADMIN, college: 'LearnHub HQ',
  }));

  const instructor = await userRepo.save(userRepo.create({
    email: 'instructor@learnhub.com', passwordHash, fullName: 'Prof. Sharma',
    role: UserRole.INSTRUCTOR, college: 'BITS Pilani',
  }));

  const instructor2 = await userRepo.save(userRepo.create({
    email: 'prof.mehta@learnhub.com', passwordHash, fullName: 'Prof. Mehta',
    role: UserRole.INSTRUCTOR, college: 'IIT Delhi',
  }));

  const student = await userRepo.save(userRepo.create({
    email: 'student@learnhub.com', passwordHash, fullName: 'Rahul Verma',
    role: UserRole.STUDENT, college: 'BITS Pilani', year: '3rd Year',
  }));

  await userRepo.save(userRepo.create({
    email: 'priya@learnhub.com', passwordHash, fullName: 'Priya Nair',
    role: UserRole.STUDENT, college: 'BITS Pilani', year: '2nd Year',
  }));

  console.log('  ✓ Users seeded');

  // ── Courses ───────────────────────────────────────────
  const coursesData = [
    { title: 'HTML & CSS Fundamentals', subject: 'frontend', color: '#6366f1', totalLessons: 24, instructorId: instructor.id, status: CourseStatus.PUBLISHED },
    { title: 'JavaScript Essentials', subject: 'frontend', color: '#f59e0b', totalLessons: 32, instructorId: instructor.id, status: CourseStatus.PUBLISHED },
    { title: 'Bootstrap 5 Mastery', subject: 'frontend', color: '#8b5cf6', totalLessons: 18, instructorId: instructor.id, status: CourseStatus.PUBLISHED },
    { title: 'Database Design', subject: 'backend', color: '#10b981', totalLessons: 20, instructorId: instructor2.id, status: CourseStatus.PUBLISHED },
    { title: 'Node.js Basics', subject: 'backend', color: '#ef4444', totalLessons: 28, instructorId: instructor2.id, status: CourseStatus.PUBLISHED },
    { title: 'UI/UX Principles', subject: 'design', color: '#ec4899', totalLessons: 16, instructorId: instructor.id, status: CourseStatus.PUBLISHED },
    { title: 'React.js Introduction', subject: 'frontend', color: '#06b6d4', totalLessons: 30, instructorId: instructor2.id, status: CourseStatus.PUBLISHED },
    { title: 'Python for Web', subject: 'backend', color: '#84cc16', totalLessons: 22, instructorId: instructor.id, status: CourseStatus.PUBLISHED },
  ];

  const courses: Course[] = [];
  for (const c of coursesData) {
    const course = await courseRepo.save(courseRepo.create(c));
    courses.push(course);

    for (let m = 0; m < 3; m++) {
      const mod = await moduleRepo.save(moduleRepo.create({
        courseId: course.id,
        title: `Module ${m + 1}: ${['Introduction', 'Core Concepts', 'Advanced Topics'][m]}`,
        orderIndex: m,
      }));

      for (let l = 0; l < 3; l++) {
        let lessonType = LessonType.TEXT;
        let content = `Lesson content for ${c.title} - Module ${m + 1} - Lesson ${l + 1}`;
        let videoUrl: string | undefined = undefined;

        if (l === 0) {
          lessonType = LessonType.VIDEO;
          const pythonVideos = ['/videos/video1.mp4', '/videos/video2.mp4'];
          videoUrl = c.subject === 'frontend'
            ? '/videos/video2.mp4' // HTML/CSS
            : c.title.includes('Python')
              ? pythonVideos[m % pythonVideos.length] // Python: rotate videos per module
              : '/videos/video2.mp4'; // General backend
          content = 'Watch this important introductory video.';
        } else if (l === 1) {
          lessonType = LessonType.QUIZ;
          content = JSON.stringify([
            { q: `What is the main topic of ${c.title}?`, options: ['Everything', 'Nothing', 'The subject', 'Magic'], answer: 2 },
            { q: 'Is this course useful?', options: ['Yes', 'No', 'Maybe', 'Always'], answer: 0 }
          ]);
        } else {
          lessonType = LessonType.CODING;
          content = JSON.stringify({
            language: c.subject === 'frontend' ? 'javascript' : c.subject === 'backend' ? 'python' : 'sql',
            boilerplate: c.subject === 'frontend' 
              ? 'function solve() {\n  // Write code here\n}' 
              : 'def solve():\n    # Write Python code here\n    pass'
          });
        }

        await lessonRepo.save(lessonRepo.create({
          moduleId: mod.id,
          title: `Lesson ${m * 3 + l + 1}: ${['Getting Started', 'Knowledge Check', 'Coding Practice'][l]}`,
          content,
          videoUrl,
          type: lessonType,
          orderIndex: l,
          durationMinutes: 10 + Math.floor(Math.random() * 20),
        }));
      }
    }
  }
  console.log('  ✓ Courses with modules & lessons seeded');

  // ── Quizzes ───────────────────────────────────────────
  const quizData = [
    {
      title: 'HTML & CSS Basics', courseId: courses[0].id, difficulty: Difficulty.EASY,
      timeLimitSeconds: 600, createdById: instructor.id,
      questions: [
        { questionText: 'What does HTML stand for?', options: ['Hyper Text Markup Language', 'High Tech Modern Language', 'Hyper Transfer Markup Link', 'Home Tool Markup Language'], correctOptionIndex: 0, difficulty: Difficulty.EASY, points: 10, explanation: 'HTML stands for Hyper Text Markup Language.' },
        { questionText: 'Which CSS property changes text color?', options: ['font-color', 'text-color', 'color', 'foreground'], correctOptionIndex: 2, difficulty: Difficulty.EASY, points: 10, explanation: 'The CSS `color` property sets the text color.' },
        { questionText: 'Which HTML tag is for the largest heading?', options: ['<h6>', '<h1>', '<head>', '<title>'], correctOptionIndex: 1, difficulty: Difficulty.EASY, points: 10, explanation: '<h1> is the largest heading tag.' },
        { questionText: 'What does CSS stand for?', options: ['Creative Style Sheets', 'Cascading Style Sheets', 'Computer Style Sheets', 'Colorful Style Sheets'], correctOptionIndex: 1, difficulty: Difficulty.EASY, points: 10, explanation: 'CSS stands for Cascading Style Sheets.' },
        { questionText: 'Which property sets background color?', options: ['bgcolor', 'background-color', 'color-bg', 'bg'], correctOptionIndex: 1, difficulty: Difficulty.EASY, points: 10, explanation: 'background-color sets the element background.' },
      ],
    },
    {
      title: 'JavaScript Fundamentals', courseId: courses[1].id, difficulty: Difficulty.MEDIUM,
      timeLimitSeconds: 900, createdById: instructor.id,
      questions: [
        { questionText: 'What is the output of typeof null?', options: ['"null"', '"undefined"', '"object"', '"string"'], correctOptionIndex: 2, difficulty: Difficulty.HARD, points: 20, explanation: 'typeof null returns "object" due to a historic bug.' },
        { questionText: 'Which method adds to array end?', options: ['push()', 'pop()', 'shift()', 'splice()'], correctOptionIndex: 0, difficulty: Difficulty.EASY, points: 10, explanation: 'push() adds elements to array end.' },
        { questionText: 'What does === check?', options: ['Value only', 'Type only', 'Value AND type', 'Reference'], correctOptionIndex: 2, difficulty: Difficulty.MEDIUM, points: 15, explanation: '=== checks both value and type.' },
        { questionText: 'What does preventDefault() do?', options: ['Stop bubbling', 'Remove element', 'Prevent default action', 'Stop JS'], correctOptionIndex: 2, difficulty: Difficulty.MEDIUM, points: 15, explanation: 'preventDefault() stops default browser behavior.' },
        { questionText: 'Which HTTP method is idempotent and safe?', options: ['POST', 'DELETE', 'PUT', 'GET'], correctOptionIndex: 3, difficulty: Difficulty.HARD, points: 20, explanation: 'GET is both idempotent and safe.' },
      ],
    },
    {
      title: 'Database Design Quiz', courseId: courses[3].id, difficulty: Difficulty.MEDIUM,
      timeLimitSeconds: 600, createdById: instructor2.id,
      questions: [
        { questionText: 'What does SQL stand for?', options: ['Structured Query Language', 'Simple Question Language', 'Standard Query Logic', 'Sequential Query Language'], correctOptionIndex: 0, difficulty: Difficulty.EASY, points: 10, explanation: 'SQL = Structured Query Language.' },
        { questionText: 'Which normal form removes transitive deps?', options: ['1NF', '2NF', '3NF', 'BCNF'], correctOptionIndex: 2, difficulty: Difficulty.HARD, points: 20, explanation: '3NF eliminates transitive dependencies.' },
        { questionText: 'What is a foreign key?', options: ['A country key', 'Reference to another PK', 'Encrypted key', 'Composite key'], correctOptionIndex: 1, difficulty: Difficulty.EASY, points: 10, explanation: 'FK references a PK in another table.' },
        { questionText: 'Which JOIN returns all rows from both?', options: ['INNER', 'LEFT', 'RIGHT', 'FULL OUTER'], correctOptionIndex: 3, difficulty: Difficulty.MEDIUM, points: 15, explanation: 'FULL OUTER JOIN returns all rows from both tables.' },
        { questionText: 'What is an index used for?', options: ['Encryption', 'Speeding up queries', 'Backup', 'Table creation'], correctOptionIndex: 1, difficulty: Difficulty.EASY, points: 10, explanation: 'Indexes speed up data retrieval.' },
      ],
    },
  ];

  for (const q of quizData) {
    const { questions, ...quizFields } = q;
    const quiz = await quizRepo.save(quizRepo.create(quizFields));
    for (const qn of questions) {
      await questionRepo.save(questionRepo.create({ ...qn, quizId: quiz.id, type: QuizType.MCQ }));
    }
  }
  console.log('  ✓ Quizzes with questions seeded');

  // ── Badges ────────────────────────────────────────────
  const badges = [
    { name: 'First Quiz', description: 'Complete your first quiz', icon: 'bi-patch-check-fill', color: '#7c3aed', criteria: { minQuizzes: 1 } },
    { name: 'Perfect Score', description: 'Score 100% on any quiz', icon: 'bi-star-fill', color: '#f59e0b', criteria: { perfectScore: true } },
    { name: '5-Day Streak', description: 'Study 5 days in a row', icon: 'bi-fire', color: '#ef4444', criteria: { minStreak: 5 } },
    { name: 'Quiz Veteran', description: 'Complete 10 quizzes', icon: 'bi-trophy-fill', color: '#06b6d4', criteria: { minQuizzes: 10 } },
    { name: 'Top Scorer', description: 'Score above 80% on 5 quizzes', icon: 'bi-graph-up-arrow', color: '#10b981', criteria: { highScores: 5 } },
    { name: 'Speed Run', description: 'Quiz in under 2 minutes', icon: 'bi-lightning-fill', color: '#f59e0b', criteria: { speedRun: true } },
    { name: 'Course Complete', description: 'Complete your first course', icon: 'bi-mortarboard-fill', color: '#8b5cf6', criteria: { completedCourses: 1 } },
    { name: 'Night Owl', description: 'Study past midnight', icon: 'bi-moon-fill', color: '#6366f1', criteria: { nightOwl: true } },
  ];
  for (const b of badges) {
    await badgeRepo.save(badgeRepo.create(b));
  }
  console.log('  ✓ Badges seeded');

  console.log('\n✅ Database seeded successfully!');
  console.log('\n📝 Test accounts:');
  console.log('   Admin:      admin@learnhub.com / password123');
  console.log('   Instructor: instructor@learnhub.com / password123');
  console.log('   Student:    student@learnhub.com / password123');

  await ds.destroy();
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
