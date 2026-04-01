const groupsContainer = document.getElementById('groups');
const createGroupBtn = document.getElementById('createGroupBtn');
const dialog = document.getElementById('groupDialog');
const form = document.getElementById('groupForm');
const teacherBtn = document.getElementById('teacherBtn');
const studentBtn = document.getElementById('studentBtn');

const dashboardLink = document.getElementById('dashboardLink');
const projectsLink = document.getElementById('projectsLink');
const groupsLink = document.getElementById('groupsLink');
const dialogTitle = document.getElementById('dialogTitle');
const authRow = document.getElementById('authRow');
const loginBtn = document.getElementById('loginBtn');
const registerBtn = document.getElementById('registerBtn');
const logoutBtn = document.getElementById('logoutBtn');
const userLabel = document.getElementById('userLabel');
const currentRole = document.getElementById('currentRole');
const authDialog = document.getElementById('authDialog');
const authForm = document.getElementById('authForm');
const authTitle = document.getElementById('authTitle');
const authEmail = document.getElementById('authEmail');
const authPassword = document.getElementById('authPassword');
const authRole = document.getElementById('authRole');
const roleLabel = document.getElementById('roleLabel');
const projectDialog = document.getElementById('projectDialog');
const projectDetail = document.getElementById('projectDetail');
const projectActions = document.getElementById('projectActions');
const closeProjectBtn = document.getElementById('closeProjectBtn');

let editingId = null;
let role = 'Teacher';
let user = null;

async function fetchGroups() {
  const res = await fetch('/api/groups');
  return res.json();
}

function applyRoleUI() {
  if (user) {
    currentRole.textContent = user.role;
    userLabel.textContent = `${user.name} (${user.role})`;
    loginBtn.hidden = true;
    registerBtn.hidden = true;
    logoutBtn.hidden = false;

    teacherBtn.disabled = false;
    studentBtn.disabled = false;
    teacherBtn.classList.toggle('active', user.role === 'Teacher');
    studentBtn.classList.toggle('active', user.role === 'Student');

    if (user.role === 'Teacher') {
      createGroupBtn.disabled = false;
      createGroupBtn.style.opacity = '1';
      groupsContainer.style.opacity = '1';
    } else {
      createGroupBtn.disabled = true;
      createGroupBtn.style.opacity = '0.5';
      groupsContainer.style.opacity = '1';
    }
  } else {
    currentRole.textContent = 'Guest';
    userLabel.textContent = 'Not signed in';
    loginBtn.hidden = false;
    registerBtn.hidden = false;
    logoutBtn.hidden = true;
    createGroupBtn.disabled = true;
    createGroupBtn.style.opacity = '0.5';
    groupsContainer.style.opacity = '0.3';
    groupsContainer.innerHTML = '<div class="message">Please register/login as Student or Teacher to view groups and projects.</div>';
  }
}

function updateLoginRole(hr) {
  role = hr;
  if (role === 'Teacher') {
    teacherBtn.classList.add('active');
    studentBtn.classList.remove('active');
  } else {
    studentBtn.classList.add('active');
    teacherBtn.classList.remove('active');
  }
  currentRole.textContent = user ? user.role : role;
}

function renderGroups(groups) {
  // Show all groups for students, they can join or view details; teachers see all groups too.
  groupsContainer.innerHTML = '';

  if (groups.length === 0) {
    groupsContainer.innerHTML = `<div class="message">${user && user.role === 'Student' ? 'No assigned group yet. Please contact your teacher.' : 'No groups available. Teachers can create groups.'}</div>`;
    return;
  }

  groups.forEach((group) => {
    const card = document.createElement('article');
    card.className = 'card';

    const progress = group.project.progress || 0;
    const steps = (group.project.steps || []);
    const teacherOnlyActions = user && user.role === 'Teacher'
      ? `<button class="edit-btn" data-id="${group.id}">Edit</button><button class="delete-btn" data-id="${group.id}">Delete</button>`
      : '';

    card.innerHTML = `
      <header>
        <h3>${group.name}</h3>
        <small>${Math.round(progress)}% avg</small>
      </header>
      <div>${group.members.length} members • ${steps.length} steps • 1 project</div>
      <section class="members"><strong>Members</strong><ul>${group.members
        .map((m) => `<li><span class="avatar">${m.name.charAt(0)}</span><strong>${m.name}</strong><br><small>${m.email}</small></li>`)
        .join('')}</ul></section>
      <section class="project"><strong>Active Projects</strong>
        <div class="project-card">
          <span>${group.project.title}</span>
          <div>Progress: ${progress}%</div>
          <div>Due: ${group.project.due || 'TBD'}</div>
          <div class="progress-wrapper"><div class="progress-bar"><span style="width:${progress}%"></span></div><span>${progress}%</span></div>
        </div>
      </section>
      <div class="project-actions">
        <button class="open-btn" data-id="${group.id}">Open Project</button>
        ${teacherOnlyActions}
      </div>`;

    groupsContainer.appendChild(card);
  });

  document.querySelectorAll('.edit-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const g = (await fetchGroups()).find((x) => x.id === id);
      if (!g) return;
      editingId = id;
      dialogTitle.textContent = 'Edit Group';
      document.getElementById('groupName').value = g.name;
      document.getElementById('groupMembers').value = g.members.map((m) => `${m.name}|${m.email}`).join('\n');
      document.getElementById('projectTitle').value = g.project.title;
      document.getElementById('projectProgress').value = g.project.progress;
      document.getElementById('projectDue').value = g.project.due;
      document.getElementById('projectSteps').value = (g.project.steps || []).join('\n');
      dialog.showModal();
    });
  });

  document.querySelectorAll('.delete-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      if (confirm('Delete this group?')) {
        await fetch(`/api/groups/${id}`, { method: 'DELETE' });
        reload();
      }
    });
  });

  document.querySelectorAll('.open-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      await openProject(id);
    });
  });
}

async function openProject(groupId) {
  if (!user) return alert('Please login to continue.');
  const res = await fetch(`/api/groups/${groupId}`);
  if (!res.ok) return alert('Group not found');
  const group = await res.json();

  const projectSteps = group.project.steps || [];
  const projectTimeline = group.project.timeline || [];
  projectDetail.innerHTML = `
    <h3>${group.name}</h3>
    <p><strong>Project:</strong> ${group.project.title}</p>
    <p><strong>Progress:</strong> ${group.project.progress}%</p>
    <p><strong>Due:</strong> ${group.project.due || 'TBD'}</p>
    <p><strong>Members:</strong> ${group.members.length}</p>
    <p><strong>Steps:</strong> ${projectSteps.length}</p>
    <ol>${projectSteps.map((s) => `<li>${s}</li>`).join('')}</ol>
    <p><strong>Timeline entries:</strong> ${projectTimeline.length}</p>
    <ol>${projectTimeline.map((t) => `<li>${t}</li>`).join('')}</ol>
    <ul>${group.members.map((m) => `<li>${m.name} (${m.email})</li>`).join('')}</ul>
  `;

  projectActions.innerHTML = '';
  const projectSubmissions = group.project.submissions || [];

  if (user.role === 'Student') {
    const isMember = group.members.some((m) => m.email.toLowerCase() === user.email.toLowerCase());
    const membersText = group.members.map((m) => `${m.name}|${m.email}`).join('\n');
    const projectTitle = group.project.title || '';

    const mySubmission = projectSubmissions.find((s) => s.studentEmail === user.email);
    const fileName = mySubmission ? mySubmission.fileName : '';
    const commentText = mySubmission ? mySubmission.comment : '';
    const gradeText = mySubmission ? (mySubmission.grade != null ? mySubmission.grade : 'Not graded yet') : 'Not submitted yet';
    const feedbackText = mySubmission ? (mySubmission.feedback || 'No feedback') : '-';
    const statusText = mySubmission ? mySubmission.status : 'not submitted';
    const submittedAt = mySubmission ? mySubmission.submittedAt : '-';
    const dueText = group.project.due || 'No deadline';

    projectActions.innerHTML = `
      <h4>Student Project Submission</h4>
      <p>${isMember ? 'You are a group member. Submit your timeline, team list, and project file.' : 'You are not yet a group member. Fill in team and milestone details for teacher review.'}</p>
      <p>Deadline: ${dueText}</p>
      <p>Status: ${statusText}</p>
      <p>Submitted at: ${submittedAt}</p>
      <p>File: ${fileName ? fileName : '<em>none</em>'}</p>
      <p>Grade: ${gradeText}</p>
      <p>Feedback: ${feedbackText}</p>

      <label>Project Title <input id="studentProjectTitle" value="${projectTitle}" style="width:100%;" /></label>
      <button id="saveProjectTitleBtn">Save Project Title</button>

      <label>Student Group Members (name|email, one per line) <textarea id="studentGroupMembers" rows="4" style="width:100%;">${membersText}</textarea></label>
      <button id="saveMembersBtn">Save Student Group Members</button>

      <label>Project Timeline (one step per line) <textarea id="projectTimelineInput" rows="4" style="width:100%;">${(group.project.timeline || []).join('\n')}</textarea></label>
      <button id="saveTimelineBtn">Save Timeline</button>

      <label>Upload .txt Submission File <input type="file" id="submissionFile" accept=".txt" /></label>
      <label>Comment <textarea id="submissionComment" rows="3" style="width:100%;">${commentText}</textarea></label>
      <button id="submitTaskBtn">${mySubmission ? 'Resubmit Project' : 'Submit Project'}</button>
    `;

    projectActions.querySelector('#saveProjectTitleBtn').addEventListener('click', async () => {
      const newTitle = document.getElementById('studentProjectTitle').value.trim();
      if (!newTitle) return alert('Enter a project title.');
      await fetch(`/api/groups/${groupId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: { ...group.project, title: newTitle } })
      });
      alert('Project title saved');
      openProject(groupId);
      reload();
    });

    projectActions.querySelector('#saveMembersBtn').addEventListener('click', async () => {
      const membersValue = document.getElementById('studentGroupMembers').value
        .split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
          const [nm, em] = line.split('|').map((p) => p.trim());
          return { name: nm || 'Member', email: em || 'unknown@school.edu' };
        });
      await fetch(`/api/groups/${groupId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ members: membersValue })
      });
      alert('Group member list saved');
      openProject(groupId);
      reload();
    });

    projectActions.querySelector('#saveTimelineBtn').addEventListener('click', async () => {
      const timelineText = document.getElementById('projectTimelineInput').value.trim();
      const timeline = timelineText ? timelineText.split('\n').map((line) => line.trim()).filter(Boolean) : [];
      await fetch(`/api/groups/${groupId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: { ...group.project, timeline } })
      });
      alert('Project timeline saved');
      openProject(groupId);
      reload();
    });

    projectActions.querySelector('#submitTaskBtn').addEventListener('click', async () => {
      const fileInput = document.getElementById('submissionFile');
      const comment = document.getElementById('submissionComment').value.trim();
      if (!fileInput.files.length && !mySubmission) return alert('Please choose a .txt file to submit.');

      let fileNameToSend = fileName;
      let fileDataToSend = mySubmission ? mySubmission.fileData : '';

      if (fileInput.files.length) {
        const file = fileInput.files[0];
        if (!file.name.toLowerCase().endsWith('.txt')) {
          return alert('Only .txt files are accepted.');
        }
        fileNameToSend = file.name;
        fileDataToSend = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }

      const resp = await fetch(`/api/groups/${groupId}/submissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentEmail: user.email, comment, fileName: fileNameToSend, fileData: fileDataToSend })
      });
      if (!resp.ok) {
        const errorData = await resp.json();
        return alert(errorData.error || 'Submission failed');
      }
      alert('Submission saved successfully');
      openProject(groupId);
      reload();
    });
  }

  if (user.role === 'Teacher') {
    projectActions.innerHTML = '<h4>Student Submissions</h4>';
    if (projectSubmissions.length === 0) {
      projectActions.innerHTML += '<p>No submissions yet.</p>';
    }

    const tableRows = group.members.map((student) => {
      const submission = projectSubmissions.find((s) => s.studentEmail === student.email);
      const status = submission ? submission.status : 'not submitted';
      const grade = submission && submission.grade != null ? submission.grade : 'not graded';
      const feedback = submission ? submission.feedback : '';

      const fileLink = submission && submission.fileData ? `<a href="${submission.fileData}" download="${submission.fileName}">${submission.fileName}</a>` : '<em>None</em>';
      const comment = submission ? (submission.comment || '<em>No comment</em>') : '<em>No comment</em>';

      return `
        <div class="submission-row" data-email="${student.email}">
          <p><strong>${student.name}</strong> (${student.email})</p>
          <p>File: ${fileLink}</p>
          <p>Comment: ${comment}</p>
          <p>Status: ${status}${submission && submission.late ? ' (late)' : ''}</p>
          <p>Grade: <input class="gradeInput" data-email="${student.email}" type="number" min="0" max="100" value="${submission && submission.grade != null ? submission.grade : ''}" placeholder="0-100" /></p>
          <p>Feedback: <input class="feedbackInput" data-email="${student.email}" type="text" value="${feedback || ''}" placeholder="Feedback" style="width:100%;"/></p>
          <button class="gradeBtn" data-email="${student.email}">Save Grade</button>
        </div>
      `;
    }).join('');

    projectActions.innerHTML += tableRows;

    projectActions.querySelectorAll('.gradeBtn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const studentEmail = btn.dataset.email;
        const gradeInput = projectActions.querySelector(`.gradeInput[data-email="${studentEmail}"]`);
        const feedbackInput = projectActions.querySelector(`.feedbackInput[data-email="${studentEmail}"]`);
        const grade = gradeInput.value;
        const feedback = feedbackInput.value;
        if (grade === '') return alert('Enter grade');

        const save = await fetch(`/api/groups/${groupId}/submissions/grade`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentEmail, grade, feedback })
        });
        if (!save.ok) return alert('Grading failed');
        alert('Grade saved');
        openProject(groupId);
        reload();
      });
    });
  }

  projectDialog.showModal();
}

async function reload() {
  if (!user) {
    applyRoleUI();
    return;
  }

  const groups = await fetchGroups();
  renderGroups(groups);
}

createGroupBtn.addEventListener('click', () => {
  if (!user || user.role !== 'Teacher') return alert('Only teachers can create groups.');
  editingId = null;
  dialogTitle.textContent = 'Create New Group';
  form.reset();
  dialog.showModal();
});

teacherBtn.addEventListener('click', () => {
  role = 'Teacher';
  if (user) user.role = 'Teacher';
  teacherBtn.classList.add('active');
  studentBtn.classList.remove('active');
  applyRoleUI();
  reload();
});
studentBtn.addEventListener('click', () => {
  role = 'Student';
  if (user) user.role = 'Student';
  teacherBtn.classList.remove('active');
  studentBtn.classList.add('active');
  applyRoleUI();
  reload();
});

dashboardLink.addEventListener('click', (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); alert('Dashboard open: analytics and summary showing.'); });
projectsLink.addEventListener('click', (e) => { e.preventDefault(); document.getElementById('groups').scrollIntoView({ behavior: 'smooth' }); alert('Projects panel: view and manage all projects.'); });
groupsLink.addEventListener('click', (e) => { e.preventDefault(); document.getElementById('groups').scrollIntoView({ behavior: 'smooth' }); alert('Groups panel: manage student groups.'); });

closeProjectBtn.addEventListener('click', () => {
  projectDialog.close();
});

loginBtn.addEventListener('click', () => {
  authTitle.textContent = 'Login';
  roleLabel.style.display = 'none';
  authDialog.showModal();
});

registerBtn.addEventListener('click', () => {
  authTitle.textContent = 'Register';
  roleLabel.style.display = 'block';
  authDialog.showModal();
});

logoutBtn.addEventListener('click', () => {
  user = null;
  role = null;
  localStorage.removeItem('fsdUser');
  applyRoleUI();
  updateLoginRole('Student');
  reload();
});

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = authEmail.value.trim();
  const password = authPassword.value.trim();
  const selectedRole = authRole.value;

  if (authTitle.textContent === 'Login') {
    const res = await fetch('/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password })
    });
    if (!res.ok) return alert('Invalid login credentials');
    user = await res.json();
  } else {
    const res = await fetch('/api/auth/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: email.split('@')[0], email, password, role: selectedRole })
    });
    if (!res.ok) {
      const err = await res.json();
      return alert(err.error || 'Registration failed');
    }
    user = await res.json();
  }

  role = user.role;
  localStorage.setItem('fsdUser', JSON.stringify(user));
  applyRoleUI();
  authDialog.close();
  reload();
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('groupName').value.trim();
  const members = document.getElementById('groupMembers').value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [n, e] = line.split('|').map((p) => p.trim());
      return { name: n || 'Member', email: e || 'nobody@school.edu' };
    });
  const projectSteps = document.getElementById('projectSteps').value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const project = {
    title: document.getElementById('projectTitle').value.trim() || 'Untitled Project',
    progress: Number(document.getElementById('projectProgress').value || 0),
    due: document.getElementById('projectDue').value,
    steps: projectSteps
  };

  if (editingId) {
    await fetch(`/api/groups/${editingId}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, members, project })
    });
  } else {
    await fetch('/api/groups', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, members, project })
    });
  }
  dialog.close();
  reload();
});

form.querySelector('#cancelBtn').addEventListener('click', () => dialog.close());

window.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('fsdUser');
  if (saved) {
    try { user = JSON.parse(saved); role = user.role; } catch (e) { user = null; role = null; }
  }
  if (!role) updateLoginRole('Student');
  applyRoleUI();
  reload();
});
