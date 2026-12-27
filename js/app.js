// ========== AUTH MODE ==========
let isSignup = false;

function toggleMode() {
  isSignup = !isSignup;
  updateFormUI();
}

function updateFormUI() {
  const nameBox = document.getElementById('nameBox');
  const formTitle = document.getElementById('formTitle');
  const btnLogin = document.getElementById('btnLogin');
  const toggleText = document.getElementById('toggleText');
  const toggleLink = document.getElementById('toggleLink');

  if (isSignup) {
    nameBox.style.display = 'block';
    formTitle.textContent = 'Create Account';
    btnLogin.textContent = 'SIGN UP';
    toggleText.textContent = 'Already have account?';
    toggleLink.textContent = 'Login';
  } else {
    nameBox.style.display = 'none';
    formTitle.textContent = 'Sign in or Sign up';
    btnLogin.textContent = 'LOGIN';
    toggleText.textContent = 'Naya account?';
    toggleLink.textContent = 'Sign up';
  }
}

function handleLogin() {
  const phone = document.getElementById('phone').value.trim();
  const password = document.getElementById('password').value.trim();
  const nameInput = document.getElementById('name');
  const name = nameInput ? nameInput.value.trim() : '';

  if (phone.length !== 10 || !/^\d+$/.test(phone)) {
    alert('Sahi 10 digit mobile number daalein');
    return;
  }
  if (password.length < 4) {
    alert('Password kam se kam 4 character ka hona chahiye');
    return;
  }

  // Get all users from localStorage
  let users = JSON.parse(localStorage.getItem('khelbro_users') || '{}');

  if (isSignup) {
    // ===== SIGN UP =====
    if (!name) {
      alert('Apna name daalein');
      return;
    }
    if (users[phone]) {
      alert('Ye number pehle se registered hai.\nNeeche Login pe click karke login karein.');
      isSignup = false;
      updateFormUI();
      return;
    }

    users[phone] = {
      phone: phone,
      name: name,
      password: password,
      createdAt: new Date().toISOString()
    };
    localStorage.setItem('khelbro_users', JSON.stringify(users));

    // Auto login after signup
    const user = { phone, name, loggedAt: new Date().toISOString() };
    localStorage.setItem('khelbro_user', JSON.stringify(user));
    alert('Account ban gaya! Welcome ' + name);
    window.location.href = 'dashboard.html';

  } else {
    // ===== LOGIN =====
    if (!users[phone]) {
      // Number registered nahi hai → automatically Sign up mode me le jao
      alert('Ye number registered nahi hai.\nAb Name daal ke Sign up kar lo.');
      isSignup = true;
      updateFormUI();
      return;
    }
    if (users[phone].password !== password) {
      alert('Galat password!\nSahi password daalein.');
      return;
    }

    const user = {
      phone: phone,
      name: users[phone].name,
      loggedAt: new Date().toISOString()
    };
    localStorage.setItem('khelbro_user', JSON.stringify(user));
    window.location.href = 'dashboard.html';
  }
}

function logout() {
  localStorage.removeItem('khelbro_user');
  window.location.href = 'index.html';
}

// ========== ROOM ========== 
let currentGame = '';

function openRoomModal(gameName) {
  currentGame = gameName;
  document.getElementById('roomTitle').textContent = gameName;
  document.getElementById('createdCode').style.display = 'none';
  document.getElementById('joinCode').value = '';
  document.getElementById('roomModal').classList.add('show');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('show');
}

function createRoom() {
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();
  document.getElementById('roomCodeText').textContent = code;
  document.getElementById('createdCode').style.display = 'block';

  const rooms = JSON.parse(localStorage.getItem('khelbro_rooms') || '{}');
  const user = JSON.parse(localStorage.getItem('khelbro_user') || '{}');
  rooms[code] = {
    game: currentGame,
    createdBy: user.phone || 'unknown',
    createdAt: new Date().toISOString()
  };
  localStorage.setItem('khelbro_rooms', JSON.stringify(rooms));
}

function copyCode() {
  const code = document.getElementById('roomCodeText').textContent;
  navigator.clipboard.writeText(code).then(() => {
    alert('Code copy ho gaya: ' + code);
  });
}

function joinRoom() {
  const code = document.getElementById('joinCode').value.trim().toUpperCase();
  if (!code) {
    alert('Room code daalein');
    return;
  }
  const rooms = JSON.parse(localStorage.getItem('khelbro_rooms') || '{}');
  if (rooms[code]) {
    alert('Room join ho gaya!\nGame: ' + rooms[code].game + '\nCode: ' + code + '\n\nAb Ludo app me is code se play karein.');
  } else {
    alert('Room code accepted: ' + code + '\n\nAb Ludo app me is code se play karein.');
  }
  closeModal('roomModal');
}

// ========== UPLOAD ========== 
let selectedFile = null;

function openUploadModal() {
  selectedFile = null;
  document.getElementById('fileName').textContent = 'No file chosen';
  document.getElementById('uploadRoomCode').value = '';
  document.getElementById('uploadNote').value = '';
  document.getElementById('uploadModal').classList.add('show');
}

function onFileSelect(input) {
  if (input.files && input.files[0]) {
    selectedFile = input.files[0];
    document.getElementById('fileName').textContent = selectedFile.name;
  }
}

function uploadScreenshot() {
  if (!selectedFile) {
    alert('Pehle screenshot select karein');
    return;
  }

  const user = JSON.parse(localStorage.getItem('khelbro_user') || '{}');
  const roomCode = document.getElementById('uploadRoomCode').value.trim();
  const note = document.getElementById('uploadNote').value.trim();

  if (typeof firebase !== 'undefined' && window.FIREBASE_CONFIG) {
    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(window.FIREBASE_CONFIG);
      }
      const storage = firebase.storage();
      const path = 'screenshots/' + (user.phone || 'anon') + '/' + Date.now() + '_' + selectedFile.name;
      const ref = storage.ref(path);

      ref.put(selectedFile).then(snapshot => {
        return snapshot.ref.getDownloadURL();
      }).then(url => {
        try {
          const db = firebase.firestore();
          db.collection('screenshots').add({
            phone: user.phone,
            name: user.name,
            roomCode: roomCode,
            note: note,
            url: url,
            createdAt: new Date().toISOString()
          });
        } catch (e) {}

        alert('Screenshot upload ho gaya!');
        closeModal('uploadModal');
      }).catch(err => {
        console.error(err);
        saveLocalScreenshot(user, roomCode, note);
      });
      return;
    } catch (e) {
      console.error(e);
    }
  }

  saveLocalScreenshot(user, roomCode, note);
}

function saveLocalScreenshot(user, roomCode, note) {
  const uploads = JSON.parse(localStorage.getItem('khelbro_uploads') || '[]');
  uploads.push({
    phone: user.phone,
    name: user.name,
    roomCode,
    note,
    fileName: selectedFile.name,
    size: selectedFile.size,
    createdAt: new Date().toISOString()
  });
  localStorage.setItem('khelbro_uploads', JSON.stringify(uploads));
  alert('Screenshot save ho gaya (local).');
  closeModal('uploadModal');
}

function openSupport() {
  alert('Support: Telegram / WhatsApp pe contact karein.');
}
