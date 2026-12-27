// ========== AUTH ==========
let isSignup = false;

function toggleMode() {
  isSignup = !isSignup;
  const nameBox = document.getElementById('nameBox');
  const formTitle = document.getElementById('formTitle');
  const btn = document.getElementById('btnAction');
  const toggleText = document.getElementById('toggleText');
  const toggleLink = document.getElementById('toggleLink');

  if (isSignup) {
    nameBox.style.display = 'block';
    formTitle.textContent = 'Create Account';
    btn.textContent = 'SIGN UP';
    toggleText.textContent = 'Already have account?';
    toggleLink.textContent = 'Login';
  } else {
    nameBox.style.display = 'none';
    formTitle.textContent = 'Login';
    btn.textContent = 'LOGIN';
    toggleText.textContent = 'Naya account?';
    toggleLink.textContent = 'Sign up';
  }
}

function handleAuth() {
  const phone = document.getElementById('phone').value.trim();
  const password = document.getElementById('password').value.trim();
  const nameEl = document.getElementById('name');
  const name = nameEl ? nameEl.value.trim() : '';

  if (phone.length !== 10 || !/^\d+$/.test(phone)) {
    alert('Sahi 10 digit mobile number daalein');
    return;
  }
  if (password.length < 4) {
    alert('Password kam se kam 4 characters ka hona chahiye');
    return;
  }

  let users = JSON.parse(localStorage.getItem('joker_users') || '{}');

  if (isSignup) {
    if (!name) {
      alert('Apna name daalein');
      return;
    }
    if (users[phone]) {
      alert('Ye number pehle se registered hai. Login karein.');
      isSignup = false;
      toggleMode();
      return;
    }

    users[phone] = {
      phone,
      name,
      password,
      chips: 1000,          // starting chips
      createdAt: new Date().toISOString()
    };
    localStorage.setItem('joker_users', JSON.stringify(users));

    const user = { phone, name, chips: 1000, loggedAt: new Date().toISOString() };
    localStorage.setItem('joker_user', JSON.stringify(user));
    alert('Account ban gaya! 1000 free chips mile hain.\nWelcome ' + name);
    location.href = 'dashboard.html';

  } else {
    if (!users[phone]) {
      alert('Ye number registered nahi hai.\nPehle Sign up karein.');
      isSignup = true;
      toggleMode();
      return;
    }
    if (users[phone].password !== password) {
      alert('Galat password!');
      return;
    }

    const user = {
      phone,
      name: users[phone].name,
      chips: users[phone].chips || 1000,
      loggedAt: new Date().toISOString()
    };
    localStorage.setItem('joker_user', JSON.stringify(user));
    location.href = 'dashboard.html';
  }
}

function logout() {
  localStorage.removeItem('joker_user');
  location.href = 'index.html';
}
