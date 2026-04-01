const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let groups = [
  {
    id: 1,
    name: 'Group Alpha',
    members: [
      { name: 'Alice Johnson', email: 'alice@school.edu' },
      { name: 'Bob Smith', email: 'bob@school.edu' },
      { name: 'Carol Williams', email: 'carol@school.edu' }
    ],
    project: { title: 'E-Commerce Website Development', progress: 65, due: '2026-03-15', submissions: [] }
  },
  {
    id: 2,
    name: 'Group Beta',
    members: [
      { name: 'David Brown', email: 'david@school.edu' },
      { name: 'Emma Davis', email: 'emma@school.edu' }
    ],
    project: { title: 'Mobile Fitness Tracking App', progress: 40, due: '2026-03-25', submissions: [] }
  },
  {
    id: 3,
    name: 'Group Gamma',
    members: [
      { name: 'Frank Lee', email: 'frank@school.edu' },
      { name: 'Grace Kim', email: 'grace@school.edu' },
      { name: 'Hannah Patel', email: 'hannah@school.edu' },
      { name: 'Ian Chen', email: 'ian@school.edu' }
    ],
    project: { title: 'AI-Powered Education Dashboard', progress: 52, due: '2026-04-08', submissions: [] }
  }
];

const users = [
  { id: 1, name: 'Teacher One', email: 'teacher@school.edu', password: 'teach123', role: 'Teacher' },
  { id: 2, name: 'Student One', email: 'student@school.edu', password: 'stud123', role: 'Student' }
];

let nextId = 3;

app.get('/api/groups', (req, res) => {
  res.json(groups);
});

app.get('/api/groups/:id', (req, res) => {
  const id = Number(req.params.id);
  const group = groups.find((g) => g.id === id);
  if (!group) return res.status(404).json({ error: 'Group not found' });
  res.json(group);
});

app.get('/api/groups/:id/submissions', (req, res) => {
  const id = Number(req.params.id);
  const group = groups.find((g) => g.id === id);
  if (!group) return res.status(404).json({ error: 'Group not found' });
  res.json(group.project.submissions || []);
});

app.post('/api/groups/:id/submissions', (req, res) => {
  const id = Number(req.params.id);
  const { studentEmail, comment, fileName, fileData } = req.body;
  if (!studentEmail || !fileName || !fileData) return res.status(400).json({ error: 'studentEmail, fileName and fileData required' });
  if (!fileName.toLowerCase().endsWith('.txt')) return res.status(400).json({ error: 'Only .txt files are accepted' });

  const group = groups.find((g) => g.id === id);
  if (!group) return res.status(404).json({ error: 'Group not found' });

  const member = group.members.find((m) => m.email === studentEmail);
  if (!member) return res.status(403).json({ error: 'Student not in group' });

  const now = new Date();
  const dueDate = group.project.due ? new Date(group.project.due) : null;
  const late = dueDate ? now > dueDate : false;

  group.project.submissions = group.project.submissions || [];
  const existing = group.project.submissions.find((s) => s.studentEmail === studentEmail);

  if (existing) {
    existing.comment = comment || existing.comment;
    existing.fileName = fileName;
    existing.fileData = fileData;
    existing.submittedAt = now.toISOString();
    existing.status = late ? 'resubmitted-late' : 'resubmitted';
    existing.late = late;
  } else {
    group.project.submissions.push({
      studentEmail,
      studentName: member.name,
      comment: comment || '',
      fileName,
      fileData,
      submittedAt: now.toISOString(),
      status: late ? 'submitted-late' : 'submitted',
      late,
      grade: null,
      feedback: ''
    });
  }

  res.status(201).json({ message: 'Submission saved' });
});

app.post('/api/groups/:id/submissions/grade', (req, res) => {
  const id = Number(req.params.id);
  const { studentEmail, grade, feedback } = req.body;
  if (!studentEmail || grade == null) return res.status(400).json({ error: 'studentEmail and grade are required' });

  const group = groups.find((g) => g.id === id);
  if (!group) return res.status(404).json({ error: 'Group not found' });

  const submission = (group.project.submissions || []).find((s) => s.studentEmail === studentEmail);
  if (!submission) return res.status(404).json({ error: 'Submission not found' });
  submission.grade = Number(grade);
  submission.feedback = feedback || '';
  submission.gradedAt = new Date().toISOString();

  res.json({ message: 'Graded' });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });

  const user = users.find((u) => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ error: 'invalid credentials' });

  return res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
});

app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !['Teacher', 'Student'].includes(role)) {
    return res.status(400).json({ error: 'name, email, password and role required' });
  }
  if (users.find((u) => u.email === email)) {
    return res.status(409).json({ error: 'email already exists' });
  }
  const id = users.length + 1;
  const newUser = { id, name, email, password, role };
  users.push(newUser);
  return res.status(201).json({ id, name, email, role });
});

app.post('/api/groups', (req, res) => {
  const { name, members, project } = req.body;
  if (!name || !Array.isArray(members)) {
    return res.status(400).json({ error: 'name and members array are required' });
  }
  const group = { id: nextId++, name, members, project: project || { title:'New Project', progress: 0, due: '' } };
  groups.push(group);
  res.status(201).json(group);
});

app.put('/api/groups/:id', (req, res) => {
  const id = Number(req.params.id);
  const idx = groups.findIndex(g => g.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });

  const { name, members, project } = req.body;
  const group = groups[idx];
  groups[idx] = {
    ...group,
    ...(name ? { name } : {}),
    ...(members ? { members } : {}),
    ...(project ? { project } : {})
  };
  res.json(groups[idx]);
});

app.delete('/api/groups/:id', (req,res)=>{
  const id = Number(req.params.id);
  groups = groups.filter(g=>g.id!==id);
  res.status(204).end();
});

app.get('*',(req,res)=>{
  res.sendFile(path.join(__dirname,'public','index.html'));
});

const startServer = (port) => {
  const server = app.listen(port, () => console.log(`Server running on http://localhost:${port}`));
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      const fallback = port === 3000 ? 3001 : port + 1;
      console.warn(`Port ${port} is in use, trying next port ${fallback}...`);
      startServer(fallback);
    } else {
      throw err;
    }
  });
};

const PORT = Number(process.env.PORT || 3000);
startServer(PORT);
