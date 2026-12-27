// ========== LOGIN ========== 
function sendOtp() {
  const phone = document.getElementById('phone').value.trim();
  if (phone.length !== 10 || !/^\d+$/.test(phone)) {
    alert('Sahi 10 digit mobile number daalein');
    return;
  }

  // Demo OTP flow (real Firebase Phone Auth baad me enable kar sakte ho)
  const btn = document.getElementById('btnSendOtp');
  btn.disabled = true;
  btn.textContent = 'Sending...';

  setTimeout(() => {
    // Demo: OTP always 123456 for testing
    localStorage.setItem('khelbro_pending_phone', phone);
    document.getElementById('otpBox').style.display = 'block';
    btn.textContent = 'OTP Sent';
    alert('Demo OTP: 123456\n(Real OTP ke liye Firebase Phone Auth enable karein)');
  }, 800);
}

function verifyOtp() {
  const otp = document.getElementById('otp').value.trim();
  const phone = localStorage.getItem('khelbro_pending_phone');

  if (otp === '123456' && phone) {
    const user = {
      phone: phone,
      name: 'Player ' + phone.slice(-4),
      loggedAt: new Date().toISOString()
    };
    localStorage.setItem('khelbro_user', JSON.stringify(user));
    localStorage.removeItem('khelbro_pending_phone');
    window.location.href = 'dashboard.html';
  } else {
    alert('Galat OTP. Demo OTP: 123456');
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
  // 6 digit random code
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();
  document.getElementById('roomCodeText').textContent = code;
  document.getElementById('createdCode').style.display = 'block';

  // Save room in localStorage (later can move to Firebase)
  const rooms = JSON.parse(localStorage.getItem('khelbro_rooms') || '{}');
  rooms[code] = {
    game: currentGame,
    createdBy: JSON.parse(localStorage.getItem('khelbro_user')).phone,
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
    closeModal('roomModal');
  } else {
    // Even if not found locally, allow join (someone else created)
    alert('Room code accepted: ' + code + '\n\nAb Ludo app me is code se play karein.');
    closeModal('roomModal');
  }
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

  // Try Firebase Storage if available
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
        // Also save metadata to Firestore if available
        try {
          const db = firebase.firestore();
          db.collection('screenshots').add({
            phone: user.phone,
            roomCode: roomCode,
            note: note,
            url: url,
            createdAt: new Date().toISOString()
          });
        } catch (e) {}

        alert('Screenshot upload ho gaya! \n\n' + url);
        closeModal('uploadModal');
      }).catch(err => {
        console.error(err);
        // Fallback to local
        saveLocalScreenshot(user, roomCode, note);
      });
      return;
    } catch (e) {
      console.error(e);
    }
  }

  // Fallback: localStorage
  saveLocalScreenshot(user, roomCode, note);
}

function saveLocalScreenshot(user, roomCode, note) {
  const uploads = JSON.parse(localStorage.getItem('khelbro_uploads') || '[]');
  uploads.push({
    phone: user.phone,
    roomCode,
    note,
    fileName: selectedFile.name,
    size: selectedFile.size,
    createdAt: new Date().toISOString()
  });
  localStorage.setItem('khelbro_uploads', JSON.stringify(uploads));
  alert('Screenshot save ho gaya (local).\nFirebase Storage ready nahi hai to local me save kiya.');
  closeModal('uploadModal');
}

function openSupport() {
  alert('Support: Telegram / WhatsApp pe contact karein.\n(Yahan apna support link daal sakte ho)');
}
