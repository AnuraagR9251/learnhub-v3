import { DataSource } from 'typeorm';

async function run() {
  const ds = new DataSource({
    type: 'better-sqlite3',
    database: 'learnhub.db',
  });
  await ds.initialize();
  
  // Update Python video link
  await ds.query("UPDATE lessons SET videoUrl = '/videos/video1.mp4' WHERE videoUrl = 'https://www.youtube.com/watch?v=7wnove7K-ZQ'");
  await ds.query("UPDATE lessons SET videoUrl = '/videos/video2.mp4' WHERE videoUrl LIKE '%youtube%'");
  console.log('Update finished success');
  
  await ds.destroy();
}
run();
