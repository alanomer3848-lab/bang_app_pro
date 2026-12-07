const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'database.json');

// وشەی نهێنی بۆ چوونە ناو بەشی بەڕێوەبەر (Admin) - دەتوانیت بیگۆڕیت
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "alan2026";

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// خوێندنەوەی داتاکان
function readDB() {
  try {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return { settings: {}, azkar: [], qa: [], hadiths: [] };
  }
}

// پاشەکەوتکردنی داتاکان
function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// هێنانی هەموو داتاکان بۆ بەکارهێنەران (Live)
app.get('/api/data', (req, res) => {
  const db = readDB();
  res.json(db);
});

// پشکنینی وشەی نهێنی ئەدمین
app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    res.json({ success: true });
  } else {
    res.status(401).json({ success: false, message: "وشەی نهێنی هەڵەیە!" });
  }
});

// زیادکردنی زیکری نوێ لەلایەن تۆوە
app.post('/api/admin/azkar', (req, res) => {
  const { password, category, title, arabic, kurdish, count, reward } = req.body;
  if (password !== ADMIN_PASSWORD) return res.status(401).json({ error: "ڕێگەپێدراو نییە" });

  const db = readDB();
  const newZikr = {
    id: Date.now(),
    category: category || "زیکری گشتی",
    title,
    arabic,
    kurdish,
    count: parseInt(count) || 1,
    reward: reward || ""
  };
  db.azkar.unshift(newZikr);
  writeDB(db);
  res.json({ success: true, item: newZikr });
});

// سڕینەوەی زیکر
app.delete('/api/admin/azkar/:id', (req, res) => {
  const { password } = req.body;
  if (password !== ADMIN_PASSWORD) return res.status(401).json({ error: "ڕێگەپێدراو نییە" });

  const db = readDB();
  db.azkar = db.azkar.filter(item => item.id !== parseInt(req.params.id));
  writeDB(db);
  res.json({ success: true });
});

// زیادکردنی پرسیار و وەڵامی ئایینی نوێ
app.post('/api/admin/qa', (req, res) => {
  const { password, category, question, answer } = req.body;
  if (password !== ADMIN_PASSWORD) return res.status(401).json({ error: "ڕێگەپێدراو نییە" });

  const db = readDB();
  const newQA = {
    id: Date.now(),
    category: category || "پرسیاری گشتی",
    question,
    answer
  };
  db.qa.unshift(newQA);
  writeDB(db);
  res.json({ success: true, item: newQA });
});

// سڕینەوەی پرسیار و وەڵام
app.delete('/api/admin/qa/:id', (req, res) => {
  const { password } = req.body;
  if (password !== ADMIN_PASSWORD) return res.status(401).json({ error: "ڕێگەپێدراو نییە" });

  const db = readDB();
  db.qa = db.qa.filter(item => item.id !== parseInt(req.params.id));
  writeDB(db);
  res.json({ success: true });
});

// زیادکردنی فەرموودە یان ئاگاداری نوێ
app.post('/api/admin/hadith', (req, res) => {
  const { password, text, source } = req.body;
  if (password !== ADMIN_PASSWORD) return res.status(401).json({ error: "ڕێگەپێدراو نییە" });

  const db = readDB();
  const newHadith = {
    id: Date.now(),
    text,
    source: source || "فەرموودەی صەحیح"
  };
  db.hadiths.unshift(newHadith);
  writeDB(db);
  res.json({ success: true, item: newHadith });
});

// نوێکردنەوەی هەواڵی سەرەوە (Announcement)
app.post('/api/admin/announcement', (req, res) => {
  const { password, announcement } = req.body;
  if (password !== ADMIN_PASSWORD) return res.status(401).json({ error: "ڕێگەپێدراو نییە" });

  const db = readDB();
  db.settings.announcement = announcement;
  writeDB(db);
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
