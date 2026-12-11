import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const API = 'http://localhost:5000/api/patients';
const STAFF_API = 'http://localhost:5000/api/staff';
const APPOINTMENTS_KEY = 'carePlusAppointments';
const doctors = [
  { name: 'Dr. John Smith', specialty: 'Cardiologist', rating: '4.9', image: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=700', about: 'Heart health and preventive cardiology' },
  { name: 'Dr. Sarah Wilson', specialty: 'Neurologist', rating: '4.8', image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=700', about: 'Neurology and nervous system care' },
  { name: 'Dr. David Brown', specialty: 'Dentist', rating: '4.7', image: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=700', about: 'Family dentistry and oral health' },
];
const specialties = [
  ['fa-heart-pulse', 'Cardiology', 'Expert heart care and consultation.'],
  ['fa-brain', 'Neurology', 'Advanced brain and nerve care.'],
  ['fa-tooth', 'Dentistry', 'Complete dental healthcare services.'],
  ['fa-baby', 'Pediatrics', 'Specialized healthcare for children.'],
];
const readJson = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); }
  catch { return fallback; }
};
const getPatient = () => {
  try { return JSON.parse(sessionStorage.getItem('carePlusCurrentPatient') || 'null'); }
  catch { return null; }
};
const getStaff = () => {
  try { return JSON.parse(sessionStorage.getItem('carePlusStaff') || 'null'); }
  catch { return null; }
};
const localToday = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

function App() {
  const [path, setPath] = useState(window.location.pathname);
  const [patient, setPatient] = useState(getPatient);
  const [staff, setStaff] = useState(getStaff);
  const [bookingDoctor, setBookingDoctor] = useState('');
  const [doctorList, setDoctorList] = useState(doctors);

  const refreshDoctors = async () => {
    const response = await fetch(`${STAFF_API}/doctors`);
    if (!response.ok) throw new Error('Could not load registered doctors.');
    const data = await response.json();
    if (Array.isArray(data.doctors)) {
      const merged = [...doctors];
      data.doctors.forEach((doctor) => {
        const existing = merged.findIndex((item) => item.name.toLowerCase() === doctor.name.toLowerCase());
        const doctorName = String(doctor.name || '');
        const normalizedName = doctorName.toLowerCase();
        const isGanesh = normalizedName.includes('ganesh');
        const isSreeNanda = normalizedName.includes('sree nanda');
        const portraitOptions = doctors.map((item) => item.image);
        const portraitIndex = Math.max(0, (Number(doctor.id) - 1) % portraitOptions.length);
        const entry = { ...doctor, rating: 'New', image: isGanesh ? '/doctors/dr-ganesh.jpg' : isSreeNanda ? '/doctors/dr-sree-nanda.jpeg' : portraitOptions[portraitIndex], imagePosition: isGanesh ? 'center 18%' : isSreeNanda ? 'center 58%' : 'center 28%', about: doctor.specialty || 'CarePlus healthcare professional' };
        if (existing >= 0) merged[existing] = { ...merged[existing], ...entry };
        else merged.push(entry);
      });
      setDoctorList(merged);
    }
  };

  useEffect(() => {
    refreshDoctors().catch((error) => console.warn(error.message));
  }, []);

  useEffect(() => {
    const onPop = () => { setPath(window.location.pathname); setPatient(getPatient()); setStaff(getStaff()); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (to) => {
    window.history.pushState({}, '', to);
    setPath(new URL(to, window.location.href).pathname);
    if (to.includes('#')) requestAnimationFrame(() => document.querySelector(to.slice(to.indexOf('#')))?.scrollIntoView({ behavior: 'smooth' }));
    else window.scrollTo(0, 0);
  };
  const link = (event, to) => { event?.preventDefault?.(); navigate(to); };
  const goBook = (doctor = '') => {
    setBookingDoctor(doctor);
    if (path !== '/') navigate('/#booking');
    else document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
  };
  const logout = () => { sessionStorage.removeItem('carePlusCurrentPatient'); sessionStorage.removeItem('carePlusAdmin'); sessionStorage.removeItem('carePlusStaff'); setPatient(null); setStaff(null); navigate('/login'); };
  const completeLogin = (user) => {
    if (user?.role === 'admin') {
      setPatient(null); setStaff(null);
      navigate('/admin');
      return;
    }
    if (user?.role === 'doctor' || user?.role === 'receptionist') {
      sessionStorage.setItem('carePlusStaff', JSON.stringify(user));
      setPatient(null); setStaff(user);
      navigate(user.role === 'doctor' ? '/doctor' : '/receptionist');
      return;
    }
    setPatient(user);
    navigate('/patient');
  };

  if (path.startsWith('/login')) return <Login onNavigate={link} onLogin={completeLogin} />;
  if (path.startsWith('/register')) return <Register onNavigate={link} />;
  if (path.startsWith('/patient')) return patient
    ? <PatientDashboard patient={patient} doctors={doctorList} onNavigate={link} onLogout={logout} onBook={goBook} />
    : <Login onNavigate={link} onLogin={completeLogin} />;
  if (path.startsWith('/doctor')) return staff?.role === 'doctor'
    ? <StaffDashboard staff={staff} onNavigate={link} onLogout={logout} />
    : <Login onNavigate={link} onLogin={completeLogin} />;
  if (path.startsWith('/receptionist')) return staff?.role === 'receptionist'
    ? <StaffDashboard staff={staff} onNavigate={link} onLogout={logout} />
    : <Login onNavigate={link} onLogin={completeLogin} />;
  if (path.startsWith('/admin')) return <AdminDashboard doctors={doctorList} onDoctorAdded={refreshDoctors} onNavigate={link} onLogout={logout} />;
  return <Home patient={patient} doctors={doctorList} onNavigate={link} onBook={goBook} bookingDoctor={bookingDoctor} onLogout={logout} />;
}

function Brand({ onNavigate, dark = false }) {
  return <a className={`brand-mark ${dark ? 'brand-light' : ''}`} href="/" onClick={(e) => onNavigate(e, '/')}><i className="fa-solid fa-heart-pulse" /> Care<span>Plus</span></a>;
}

function Home({ patient, doctors: doctorList, onNavigate, onBook, bookingDoctor, onLogout }) {
  return <div className="site-shell">
    <header className="site-header"><nav className="site-nav wrap"><Brand onNavigate={onNavigate} />
      <div className="nav-links"><a href="#home">Home</a><a href="#services">Services</a><a href="#doctors">Doctors</a><a href="#about">About</a><a href="#contact">Contact</a></div>
      <div className="nav-actions">{patient ? <><a className="nav-login" href="/patient" onClick={(e) => onNavigate(e, '/patient')}>Dashboard</a><button className="button button-primary button-small" onClick={onLogout}>Log out</button></> : <><a className="nav-login" href="/login" onClick={(e) => onNavigate(e, '/login')}>Login</a><a className="button button-primary button-small" href="/register" onClick={(e) => onNavigate(e, '/register')}>Create account</a></>}</div>
    </nav></header>
    <main>
      <section className="hero wrap" id="home"><div className="hero-copy"><span className="eyebrow"><span className="eyebrow-dot" /> YOUR HEALTH, OUR PRIORITY</span><h1>Care that fits<br /><em>your life.</em></h1><p>Find a doctor you trust and book your next appointment in just a few clicks.</p><div className="hero-actions"><a className="button button-primary" href="#doctors">Find a doctor <i className="fa-solid fa-arrow-right" /></a><a className="button button-quiet" href="#about">How it works</a></div><div className="trust-row"><div className="avatar-stack"><span>J</span><span>S</span><span>M</span><span>+</span></div><p><strong>10,000+</strong> patients cared for</p></div></div><div className="hero-visual"><img src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=1000" alt="CarePlus physician"/><div className="hero-note"><span className="note-icon"><i className="fa-solid fa-shield-heart" /></span><span><strong>Care you can count on</strong><small>Trusted healthcare professionals</small></span></div><div className="hero-orb" /></div></section>
      <section className="service-band" id="services"><div className="wrap section-pad"><div className="section-title"><div><span className="eyebrow">CARE FOR EVERY NEED</span><h2>Find the right care.</h2></div><p>Specialists who listen, understand, and put your wellbeing first.</p></div><div className="specialty-grid">{specialties.map(([icon, title, desc]) => <article className="specialty-card" key={title}><span className="specialty-icon"><i className={`fa-solid ${icon}`} /></span><h3>{title}</h3><p>{desc}</p><a href="#doctors">Explore <i className="fa-solid fa-arrow-right" /></a></article>)}</div></div></section>
      <section className="wrap section-pad" id="doctors"><div className="section-title"><div><span className="eyebrow">MEET YOUR CARE TEAM</span><h2>Doctors who care.</h2></div><p>Experienced professionals, ready to help you feel your best.</p></div><div className="doctor-grid">{doctorList.map((doctor) => <DoctorCard key={doctor.name} doctor={doctor} onBook={onBook} />)}</div></section>
      <BookingSection patient={patient} doctors={doctorList} onNavigate={onNavigate} bookingDoctor={bookingDoctor} />
      <section className="about-section" id="about"><div className="wrap about-inner"><div className="about-image"><img src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=900" alt="Healthcare professional speaking with a patient"/><div className="about-badge"><strong>15+</strong><span>medical specialties</span></div></div><div className="about-copy"><span className="eyebrow">A BETTER WAY TO GET CARE</span><h2>Your health deserves<br /><em>more time and care.</em></h2><p>CarePlus brings patients and trusted healthcare professionals together. Browse specialists, choose a time that works, and keep your appointments organized in one place.</p><div className="about-points"><span><i className="fa-solid fa-circle-check"/> Easy online booking</span><span><i className="fa-solid fa-circle-check"/> Trusted specialists</span><span><i className="fa-solid fa-circle-check"/> Care on your schedule</span></div><a className="button button-primary" href="#booking">Book your visit <i className="fa-solid fa-arrow-right" /></a></div></div></section>
      <section className="contact-section wrap section-pad" id="contact"><div><span className="eyebrow">WE’RE HERE TO HELP</span><h2>Questions? Let’s talk.</h2><p>Our care team is happy to help you find the right next step.</p></div><div className="contact-cards"><a href="mailto:support@careplus.com"><i className="fa-regular fa-envelope"/><span><small>Email us</small><strong>support@careplus.com</strong></span></a><a href="tel:+919876543210"><i className="fa-solid fa-phone"/><span><small>Call us</small><strong>+91 98765 43210</strong></span></a></div></section>
    </main>
    <footer className="site-footer"><div className="wrap footer-inner"><div><Brand onNavigate={onNavigate} dark/><p>Thoughtful care, made easier.</p></div><span>© 2026 CarePlus. All rights reserved.</span><a href="#home">Back to top ↑</a></div></footer>
  </div>;
}

function DoctorCard({ doctor, onBook }) {
  return <article className="doctor-card"><div className="doctor-photo"><img src={doctor.image} alt={doctor.name} style={{ objectPosition: doctor.imagePosition || 'center 28%' }}/><span><i className="fa-solid fa-star"/> {doctor.rating}</span></div><div className="doctor-body"><span className="doctor-specialty">{doctor.specialty}</span><h3>{doctor.name}</h3><p>{doctor.about}</p><button className="button button-outline" onClick={() => onBook(doctor.name)}>Book appointment <i className="fa-solid fa-arrow-right"/></button></div></article>;
}

function BookingSection({ patient, doctors: doctorList, onNavigate, bookingDoctor }) {
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [doctor, setDoctor] = useState(bookingDoctor || '');
  useEffect(() => setDoctor(bookingDoctor || ''), [bookingDoctor]);
  const submit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = patient?.name || String(form.get('name') || '').trim();
    const email = patient?.email || String(form.get('email') || '').trim().toLowerCase();
    const items = readJson(APPOINTMENTS_KEY, []);
    items.push({ id: Date.now().toString(), patientId: patient?.id || null, patientName: name, patientEmail: email, doctor, date: form.get('date'), time: form.get('time'), status: 'Pending' });
    localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(items));
    setStatus('success'); setMessage('Appointment requested. You can track its status from your dashboard.');
    event.currentTarget.reset(); setDoctor('');
  };
  return <section className="booking-section" id="booking"><div className="wrap booking-layout"><div className="booking-copy"><span className="eyebrow">YOUR NEXT STEP</span><h2>Let’s get you<br/><em>feeling better.</em></h2><p>Choose a specialist and a time that works for you. We’ll take it from there.</p><div className="booking-perk"><i className="fa-solid fa-calendar-check"/> Flexible appointment times</div><div className="booking-perk"><i className="fa-solid fa-lock"/> Your information stays private</div></div><form className="booking-card" onSubmit={submit}><div className="form-heading"><span className="form-step">01</span><div><h3>Book an appointment</h3><p>It only takes a minute.</p></div></div>{!patient && <div className="field-row"><label>Full name<input name="name" placeholder="Your name" required/></label><label>Email address<input name="email" type="email" placeholder="you@example.com" required/></label></div>}<label>Choose a doctor<select value={doctor} onChange={(e) => setDoctor(e.target.value)} required><option value="">Select a specialist</option>{doctorList.map((d) => <option key={d.name}>{d.name}</option>)}</select></label><div className="field-row"><label>Date<input name="date" type="date" min={localToday()} required/></label><label>Time<select name="time" required defaultValue=""><option value="" disabled>Select time</option>{['10:00 AM','11:00 AM','02:00 PM','04:00 PM'].map((time) => <option key={time}>{time}</option>)}</select></label></div><button className="button button-primary booking-submit">Request appointment <i className="fa-solid fa-arrow-right"/></button>{message && <p className={`form-message ${status}`}>{message}</p>}{!patient && <p className="form-footnote">Have an account? <a href="/login" onClick={(e) => onNavigate(e, '/login')}>Sign in</a> for faster booking.</p>}</form></div></section>;
}

function AuthFrame({ children, onNavigate, caption }) {
  return <main className="auth-page"><div className="auth-decor auth-decor-one"/><div className="auth-decor auth-decor-two"/><section className="auth-card"><Brand onNavigate={onNavigate}/><p className="auth-kicker">CARE, A LITTLE CLOSER</p>{children}<p className="auth-caption">{caption || 'Your health journey starts here.'}</p><a className="auth-back" href="/" onClick={(e) => onNavigate(e, '/')}>← Back to CarePlus</a></section></main>;
}

function Login({ onNavigate, onLogin }) {
  const requestedRole = new URLSearchParams(window.location.search).get('role');
  const [role, setRole] = useState(['patient', 'doctor', 'receptionist', 'admin'].includes(requestedRole) ? requestedRole : 'patient');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setMessage('');
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email')).trim().toLowerCase();
    const password = String(form.get('password'));
    if (role === 'admin') {
      if (email === 'admin@careplus.com' && password === 'Admin123') { sessionStorage.setItem('carePlusAdmin', 'true'); onLogin({ role: 'admin' }); }
      else setMessage('Check your admin email and password, then try again.');
      return;
    }
    if (role === 'doctor' || role === 'receptionist') {
      setBusy(true);
      try {
        const response = await fetch(`${STAFF_API}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email, password, role }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Unable to sign in.');
        onLogin(data.staff);
      } catch (error) { setMessage(error.message || 'Could not connect to the server.'); }
      finally { setBusy(false); }
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`${API}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email, password }) });
      const text = await response.text();
      let data;
      try { data = JSON.parse(text); } catch { throw new Error('The server returned an unexpected response. Make sure the backend is running.'); }
      if (!response.ok) throw new Error(data.message || 'Unable to sign in.');
      sessionStorage.setItem('carePlusCurrentPatient', JSON.stringify(data.patient)); onLogin(data.patient);
    } catch (error) { setMessage(error.message || 'Could not connect to the server.'); }
    finally { setBusy(false); }
  };
  return <AuthFrame onNavigate={onNavigate} caption="A healthier tomorrow starts with one small step."><h1>Welcome back</h1><p className="auth-subtitle">Sign in to continue to CarePlus.</p><div className="role-switch"><button type="button" className={role === 'patient' ? 'selected' : ''} onClick={() => { setRole('patient'); setMessage(''); }}><i className="fa-solid fa-user"/>Patient</button><button type="button" className={role === 'doctor' ? 'selected' : ''} onClick={() => { setRole('doctor'); setMessage(''); }}><i className="fa-solid fa-user-doctor"/>Doctor</button><button type="button" className={role === 'receptionist' ? 'selected' : ''} onClick={() => { setRole('receptionist'); setMessage(''); }}><i className="fa-solid fa-headset"/>Receptionist</button><button type="button" className={role === 'admin' ? 'selected' : ''} onClick={() => { setRole('admin'); setMessage(''); }}><i className="fa-solid fa-user-shield"/>Admin</button></div><form className="auth-form" onSubmit={submit}><label>Email address<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required/></label><label>Password<input name="password" type="password" placeholder="Enter your password" autoComplete="current-password" required/></label><button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}<i className="fa-solid fa-arrow-right"/></button>{message && <p className="form-message error" role="alert">{message}</p>}</form>{role !== 'admin' && <p className="auth-switch">Need an account? <a href={`/register?role=${role}`} onClick={(e) => onNavigate(e, `/register?role=${role}`)}>Create a new account</a></p>}</AuthFrame>;
}

function Register({ onNavigate }) {
  const requestedRole = new URLSearchParams(window.location.search).get('role');
  const [role, setRole] = useState(['patient', 'doctor', 'receptionist'].includes(requestedRole) ? requestedRole : 'patient');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setMessage('');
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password'));
    if (password.length < 8) { setMessageType('error'); setMessage('Use a password with at least 8 characters.'); return; }
    if (password !== form.get('confirmPassword')) { setMessageType('error'); setMessage('Your passwords do not match.'); return; }
    setBusy(true);
    try {
      const common = { fullName: String(form.get('fullName')).trim(), email: String(form.get('email')).trim().toLowerCase(), password };
      const endpoint = role === 'patient' ? `${API}/register` : `${STAFF_API}/register`;
      const payload = role === 'patient'
        ? { ...common, phone: String(form.get('phone')).trim(), dob: form.get('dob'), gender: form.get('gender'), address: String(form.get('address') || '').trim() }
        : { ...common, role, specialty: String(form.get('specialty') || '').trim() };
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
      const text = await response.text();
      let data;
      try { data = JSON.parse(text); } catch { throw new Error('The server returned an unexpected response. Make sure the backend is running.'); }
      if (!response.ok) throw new Error(data.message || 'Registration failed.');
      setMessageType('success'); setMessage('Account created. Taking you to sign in…');
      setTimeout(() => onNavigate(null, `/login?role=${role}`), 900);
    } catch (error) { setMessageType('error'); setMessage(error.message || 'Could not connect to the server.'); }
    finally { setBusy(false); }
  };
  return <AuthFrame onNavigate={onNavigate} caption="Thoughtful care, made easier."><h1>Create your account</h1><p className="auth-subtitle">Choose your account type to get started.</p><div className="register-roles"><button type="button" className={role === 'patient' ? 'selected' : ''} onClick={() => setRole('patient')}><i className="fa-solid fa-user"/>Patient</button><button type="button" className={role === 'doctor' ? 'selected' : ''} onClick={() => setRole('doctor')}><i className="fa-solid fa-user-doctor"/>Doctor</button><button type="button" className={role === 'receptionist' ? 'selected' : ''} onClick={() => setRole('receptionist')}><i className="fa-solid fa-headset"/>Receptionist</button></div><form className="auth-form register-form" onSubmit={submit}><div className="field-row"><label>Full name<input name="fullName" placeholder={role === 'doctor' ? 'e.g. Dr. Alex Morgan' : 'Your full name'} autoComplete="name" required/></label><label>Email address<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required/></label>{role === 'patient' && <><label>Phone number<input name="phone" type="tel" placeholder="10-digit phone number" pattern="[0-9]{10}" maxLength="10" required/></label><label>Date of birth<input name="dob" type="date" max={localToday()} required/></label><label>Gender<select name="gender" defaultValue="" required><option value="" disabled>Select gender</option><option>Female</option><option>Male</option><option>Other</option><option>Prefer not to say</option></select></label></>}{role === 'doctor' && <label>Medical specialty<select name="specialty" defaultValue="" required><option value="" disabled>Select specialty</option>{['Cardiology','Neurology','Dentistry','Pediatrics','Dermatology','General Medicine','Orthopedics','Other'].map((specialty) => <option key={specialty}>{specialty}</option>)}</select></label>}<label>Password<input name="password" type="password" placeholder="At least 8 characters" minLength="8" autoComplete="new-password" required/></label><label>Confirm password<input name="confirmPassword" type="password" placeholder="Re-enter password" minLength="8" autoComplete="new-password" required/></label>{role === 'patient' && <label className="field-wide">Address <span className="optional">(optional)</span><textarea name="address" placeholder="Street, city, state" rows="2"/></label>}</div><button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Creating account…' : `Create ${role} account`}<i className="fa-solid fa-arrow-right"/></button>{message && <p className={`form-message ${messageType}`} role="status">{message}</p>}</form><p className="auth-switch">Already have an account? <a href={`/login?role=${role}`} onClick={(e) => onNavigate(e, `/login?role=${role}`)}>Sign in as {role}</a></p></AuthFrame>;
}

function DashboardLayout({ type, patient, active, setActive, onNavigate, onLogout, children }) {
  const isAdmin = type === 'admin';
  const isDoctor = type === 'doctor';
  const isReceptionist = type === 'receptionist';
  const items = isAdmin ? [['overview','fa-chart-line','Overview'],['doctors','fa-user-doctor','Manage doctors'],['patients','fa-users','Manage patients'],['appointments','fa-calendar-check','Appointments']] : isDoctor ? [['overview','fa-house','Overview'],['appointments','fa-calendar-check','My appointments']] : isReceptionist ? [['overview','fa-house','Overview'],['appointments','fa-calendar-check','All appointments']] : [['overview','fa-house','Overview'],['appointments','fa-calendar-check','My appointments'],['doctors','fa-user-doctor','Find doctors'],['profile','fa-user','My profile']];
  const name = isAdmin ? 'Administrator' : isDoctor || isReceptionist ? patient?.name || (isDoctor ? 'Doctor' : 'Receptionist') : patient?.name || 'Patient';
  const sectionLabel = isAdmin ? 'ADMIN MENU' : isDoctor ? 'DOCTOR WORKSPACE' : isReceptionist ? 'FRONT DESK' : 'YOUR CARE';
  const eyebrow = isAdmin ? 'CAREPLUS ADMINISTRATION' : isDoctor ? 'DOCTOR WORKSPACE' : isReceptionist ? 'RECEPTION DESK' : 'YOUR CARE, AT A GLANCE';
  const heading = isAdmin ? 'Admin dashboard' : isDoctor ? `Welcome, ${name}` : isReceptionist ? 'Reception dashboard' : `Welcome back, ${name.split(' ')[0]}`;
  const subtitle = isAdmin ? 'Keep the care experience running smoothly.' : isDoctor ? 'Review your patient appointments and requests.' : isReceptionist ? 'Manage bookings and keep the front desk moving.' : 'Here’s what’s happening with your health.';
  return <div className="dashboard-shell"><aside className="dashboard-sidebar"><Brand onNavigate={onNavigate}/><span className="sidebar-label">{sectionLabel}</span><nav>{items.map(([key, icon, label]) => <button key={key} className={`sidebar-link ${active === key ? 'active' : ''}`} onClick={() => setActive(key)}><i className={`fa-solid ${icon}`}/>{label}</button>)}</nav><div className="sidebar-bottom"><a href="/" onClick={(e) => onNavigate(e, '/')}> <i className="fa-solid fa-arrow-left"/> Back to website</a><button onClick={onLogout}><i className="fa-solid fa-right-from-bracket"/> Log out</button></div></aside><main className="dashboard-main"><header className="dashboard-topbar"><div className="dashboard-greeting"><span className="eyebrow">{eyebrow}</span><h1>{heading}</h1><p>{subtitle}</p></div><div className="dashboard-user"><span className="online-dot"/><span>{name}</span><div className="user-avatar">{name.charAt(0).toUpperCase()}</div></div></header>{children}</main></div>;
}

function SectionTitle({ eyebrow = 'OVERVIEW', title, subtitle, action }) {
  return <div className="dashboard-section-title"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p>{subtitle}</p></div>{action}</div>;
}

function StatCard({ icon, label, value, tone }) {
  return <article className="metric-card"><span className={`metric-icon ${tone}`}><i className={`fa-solid ${icon}`}/></span><p>{label}</p><strong>{value}</strong></article>;
}

function AppointmentTable({ items, mode, onCancel, onApprove, onNavigate, doctors: doctorList = doctors }) {
  if (!items.length) return <div className="empty-state"><span><i className="fa-regular fa-calendar"/></span><h3>No appointments yet</h3><p>When you book a visit, it will appear here.</p>{mode === 'patient' && <button className="button button-primary button-small" onClick={() => onNavigate(null, '/#booking')}>Find a time</button>}</div>;
  const isStaff = mode !== 'patient';
  return <div className="table-scroll"><table className="data-table"><thead><tr>{isStaff && <th>Patient</th>}<th>Doctor</th>{mode === 'patient' && <th>Specialty</th>}<th>Date</th><th>Time</th><th>Status</th><th>Action</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}>{isStaff && <td>{item.patientName}</td>}<td>{item.doctor}</td>{mode === 'patient' && <td>{doctorList.find((d) => d.name === item.doctor)?.specialty || 'General'}</td>}<td>{item.date}</td><td>{item.time}</td><td><span className={`status-pill ${item.status.toLowerCase()}`}>{item.status}</span></td><td>{item.status === 'Pending' && isStaff ? <div className="table-actions"><button className="approve-btn" onClick={() => onApprove(item.id)}>Confirm</button><button className="cancel-text" onClick={() => onCancel(item.id)}>Cancel</button></div> : item.status !== 'Cancelled' && item.status !== 'Completed' && mode === 'patient' ? <button className="cancel-text" onClick={() => onCancel(item.id)}>Cancel</button> : <span className="muted">—</span>}</td></tr>)}</tbody></table></div>;
}

function PatientDashboard({ patient, doctors: doctorList, onNavigate, onLogout, onBook }) {
  const [active, setActive] = useState('overview');
  const [appointments, setAppointments] = useState(() => readJson(APPOINTMENTS_KEY, []).filter((a) => a.patientEmail?.toLowerCase() === patient.email?.toLowerCase()));
  const [profileMessage, setProfileMessage] = useState('');
  const [profile, setProfile] = useState(() => readJson(`carePlusProfile:${patient.email}`, { name: patient.name, email: patient.email, phone: '', address: '' }));
  useEffect(() => { const sync = () => setAppointments(readJson(APPOINTMENTS_KEY, []).filter((a) => a.patientEmail?.toLowerCase() === patient.email?.toLowerCase())); window.addEventListener('storage', sync); return () => window.removeEventListener('storage', sync); }, [patient.email]);
  const upcoming = appointments.filter((a) => ['Pending','Confirmed'].includes(a.status)).length;
  const cancel = (id) => { const all = readJson(APPOINTMENTS_KEY, []); const next = all.map((a) => String(a.id) === String(id) ? { ...a, status: 'Cancelled' } : a); localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(next)); setAppointments(next.filter((a) => a.patientEmail?.toLowerCase() === patient.email?.toLowerCase())); };
  const saveProfile = (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); const next = { name: String(form.get('name')).trim(), email: patient.email, phone: String(form.get('phone')).trim(), address: String(form.get('address')).trim() }; setProfile(next); localStorage.setItem(`carePlusProfile:${patient.email}`, JSON.stringify(next)); setProfileMessage('Profile saved on this device.'); };
  return <DashboardLayout type="patient" patient={patient} active={active} setActive={setActive} onNavigate={onNavigate} onLogout={onLogout}><div className="dashboard-content">
    {active === 'overview' && <><SectionTitle eyebrow="YOUR OVERVIEW" title="Your health, organized." subtitle="Keep track of visits and find care when you need it."/><div className="metrics-grid"><StatCard icon="fa-calendar-check" label="Total appointments" value={appointments.length} tone="teal"/><StatCard icon="fa-clock" label="Upcoming" value={upcoming} tone="blue"/><StatCard icon="fa-circle-check" label="Completed" value={appointments.filter((a) => a.status === 'Completed').length} tone="green"/><StatCard icon="fa-circle-xmark" label="Cancelled" value={appointments.filter((a) => a.status === 'Cancelled').length} tone="rose"/></div><div className="panel"><div className="panel-heading"><div><h3>Recent appointments</h3><p>Your latest scheduled visits.</p></div><button className="link-button" onClick={() => setActive('appointments')}>View all <i className="fa-solid fa-arrow-right"/></button></div><AppointmentTable items={appointments.slice().sort((a,b) => b.id.localeCompare(a.id)).slice(0,4)} mode="patient" doctors={doctorList} onCancel={cancel} onNavigate={onNavigate}/></div><div className="panel quick-panel"><div className="panel-heading"><div><h3>Need to book a visit?</h3><p>Find a trusted specialist for your next appointment.</p></div><button className="button button-primary button-small" onClick={() => setActive('doctors')}>Explore doctors <i className="fa-solid fa-arrow-right"/></button></div></div></>}
    {active === 'appointments' && <><SectionTitle eyebrow="YOUR VISITS" title="My appointments" subtitle="Review and manage your scheduled visits." action={<button className="button button-primary button-small" onClick={() => onNavigate(null, '/#booking')}>Book a visit <i className="fa-solid fa-plus"/></button>}/><div className="panel"><AppointmentTable items={appointments} mode="patient" doctors={doctorList} onCancel={cancel} onNavigate={onNavigate}/></div></>}
    {active === 'doctors' && <><SectionTitle eyebrow="YOUR CARE TEAM" title="Find a doctor" subtitle="Meet our healthcare professionals and book a visit."/><div className="doctor-grid dashboard-doctors">{doctorList.map((doctor) => <DoctorCard key={doctor.name} doctor={doctor} onBook={(name) => onBook(name)}/>)}</div></>}
    {active === 'profile' && <><SectionTitle eyebrow="PERSONAL DETAILS" title="My profile" subtitle="Keep your contact details up to date."/><div className="panel profile-panel"><div className="profile-avatar">{(profile.name || patient.name).charAt(0).toUpperCase()}</div><form className="profile-form" onSubmit={saveProfile}><label>Full name<input name="name" defaultValue={profile.name} required/></label><label>Email address<input value={patient.email} readOnly/></label><label>Phone number<input name="phone" type="tel" defaultValue={profile.phone}/></label><label>Address<textarea name="address" rows="3" defaultValue={profile.address}/></label><button className="button button-primary" type="submit">Save changes</button>{profileMessage && <p className="form-message success">{profileMessage}</p>}</form></div></>}
  </div></DashboardLayout>;
}

function AdminDashboard({ doctors: doctorList, onDoctorAdded, onNavigate, onLogout }) {
  const [active, setActive] = useState('overview');
  const [appointments, setAppointments] = useState(() => readJson(APPOINTMENTS_KEY, []));
  const [showDoctorForm, setShowDoctorForm] = useState(false);
  const [doctorMessage, setDoctorMessage] = useState('');
  const [addingDoctor, setAddingDoctor] = useState(false);
  useEffect(() => { const sync = () => setAppointments(readJson(APPOINTMENTS_KEY, [])); window.addEventListener('storage', sync); return () => window.removeEventListener('storage', sync); }, []);
  const update = (id, status) => { const next = appointments.map((a) => String(a.id) === String(id) ? { ...a, status } : a); setAppointments(next); localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(next)); };
  const addDoctor = async (event) => {
    event.preventDefault(); setDoctorMessage(''); setAddingDoctor(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch(`${STAFF_API}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ fullName: String(form.get('fullName')).trim(), email: String(form.get('email')).trim().toLowerCase(), specialty: form.get('specialty'), password: form.get('password'), role: 'doctor' })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not add doctor.');
      await onDoctorAdded();
      formElement.reset();
      setDoctorMessage('Doctor account created and added to the booking list.');
    } catch (error) { setDoctorMessage(error.message || 'Could not connect to the server.'); }
    finally { setAddingDoctor(false); }
  };
  const patients = [...new Map(appointments.map((a) => [a.patientEmail, { name: a.patientName, email: a.patientEmail }])).values()];
  const pending = appointments.filter((a) => a.status === 'Pending').length;
  const recent = appointments.slice().reverse().slice(0,5);
  const adminDocRows = doctorList;
  return <DashboardLayout type="admin" active={active} setActive={setActive} onNavigate={onNavigate} onLogout={onLogout}><div className="dashboard-content">
    {active === 'overview' && <><SectionTitle eyebrow="PLATFORM OVERVIEW" title="Care is in good hands." subtitle="Here’s a snapshot of activity across CarePlus."/><div className="metrics-grid"><StatCard icon="fa-users" label="Patients with bookings" value={patients.length} tone="teal"/><StatCard icon="fa-user-doctor" label="Available doctors" value={doctors.length} tone="blue"/><StatCard icon="fa-calendar-check" label="Total appointments" value={appointments.length} tone="green"/><StatCard icon="fa-clock" label="Pending requests" value={pending} tone="rose"/></div><div className="panel"><div className="panel-heading"><div><h3>Recent appointments</h3><p>Latest booking activity on the platform.</p></div><button className="link-button" onClick={() => setActive('appointments')}>View all <i className="fa-solid fa-arrow-right"/></button></div><AppointmentTable items={recent} mode="admin" onApprove={(id) => update(id, 'Confirmed')} onCancel={(id) => update(id, 'Cancelled')} onNavigate={onNavigate}/></div></>}
    {active === 'appointments' && <><SectionTitle eyebrow="BOOKING MANAGEMENT" title="Appointments" subtitle="Review requests and update their status."/><div className="panel"><AppointmentTable items={appointments.slice().reverse()} mode="admin" onApprove={(id) => update(id, 'Confirmed')} onCancel={(id) => update(id, 'Cancelled')} onNavigate={onNavigate}/></div></>}
    {active === 'doctors' && <><SectionTitle eyebrow="CARE TEAM" title="Manage doctors" subtitle="Add a doctor account or review the current directory."/><div className="panel"><div className="panel-heading"><div><h3>Doctor directory</h3><p>New doctors can sign in and receive appointment bookings.</p></div><button className="button button-primary button-small" onClick={() => { setShowDoctorForm((open) => !open); setDoctorMessage(''); }}>{showDoctorForm ? 'Close form' : '+ Add doctor'}</button></div>{showDoctorForm && <form className="doctor-create-form" onSubmit={addDoctor}><label>Doctor name<input name="fullName" placeholder="e.g. Dr. Alex Morgan" required/></label><label>Email address<input name="email" type="email" placeholder="doctor@example.com" required/></label><label>Specialty<select name="specialty" defaultValue="" required><option value="" disabled>Select specialty</option>{['Cardiology','Neurology','Dentistry','Pediatrics','Dermatology','General Medicine','Orthopedics','Other'].map((specialty) => <option key={specialty}>{specialty}</option>)}</select></label><label>Initial password<input name="password" type="password" minLength="8" placeholder="At least 8 characters" required/></label><div className="doctor-form-actions"><button className="button button-primary button-small" disabled={addingDoctor}>{addingDoctor ? 'Adding doctor…' : 'Create doctor account'}</button>{doctorMessage && <p className={`form-message ${doctorMessage.startsWith('Doctor account') ? 'success' : 'error'}`} role="status">{doctorMessage}</p>}</div></form>}<div className="table-scroll"><table className="data-table"><thead><tr><th>Doctor</th><th>Specialization</th><th>Rating</th><th>Status</th></tr></thead><tbody>{adminDocRows.map((d) => <tr key={d.name}><td>{d.name}</td><td>{d.specialty}</td><td>{d.rating === 'New' ? <span className="muted">New</span> : <><i className="fa-solid fa-star table-star"/> {d.rating}</>}</td><td><span className="status-pill confirmed">Active</span></td></tr>)}</tbody></table></div></div></>}
    {active === 'patients' && <><SectionTitle eyebrow="PATIENT DIRECTORY" title="Patients" subtitle="Patients who have booked through CarePlus."/><div className="panel"><div className="table-scroll"><table className="data-table"><thead><tr><th>Patient</th><th>Email</th><th>Appointments</th><th>Upcoming</th></tr></thead><tbody>{patients.map((p) => { const visits = appointments.filter((a) => a.patientEmail === p.email); return <tr key={p.email}><td>{p.name}</td><td>{p.email}</td><td>{visits.length}</td><td>{visits.filter((a) => ['Pending','Confirmed'].includes(a.status)).length}</td></tr>; })}</tbody></table>{!patients.length && <div className="empty-state"><span><i className="fa-solid fa-users"/></span><h3>No patients yet</h3><p>Patients appear here after booking an appointment.</p></div>}</div></div></>}
  </div></DashboardLayout>;
}

function StaffDashboard({ staff, onNavigate, onLogout }) {
  const isDoctor = staff.role === 'doctor';
  const type = isDoctor ? 'doctor' : 'receptionist';
  const [active, setActive] = useState('overview');
  const [allAppointments, setAllAppointments] = useState(() => readJson(APPOINTMENTS_KEY, []));
  useEffect(() => {
    const sync = () => setAllAppointments(readJson(APPOINTMENTS_KEY, []));
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const appointments = isDoctor
    ? allAppointments.filter((appointment) => appointment.doctor === staff.doctorName)
    : allAppointments;
  const update = (id, status) => {
    const next = allAppointments.map((appointment) => String(appointment.id) === String(id) ? { ...appointment, status } : appointment);
    localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(next));
    setAllAppointments(next);
  };
  const pending = appointments.filter((appointment) => appointment.status === 'Pending').length;
  const upcoming = appointments.filter((appointment) => ['Pending', 'Confirmed'].includes(appointment.status)).length;
  return <DashboardLayout type={type} patient={staff} active={active} setActive={setActive} onNavigate={onNavigate} onLogout={onLogout}>
    <div className="dashboard-content">
      {active === 'overview' && <>
        <SectionTitle eyebrow={isDoctor ? 'YOUR SCHEDULE' : 'FRONT DESK OVERVIEW'} title={isDoctor ? 'Your appointments.' : 'Booking overview.'} subtitle={isDoctor ? `Appointments booked with ${staff.doctorName}.` : 'Review all patient bookings and requests.'} action={<button className="button button-primary button-small" onClick={() => setActive('appointments')}>View appointments <i className="fa-solid fa-arrow-right"/></button>}/>
        <div className="metrics-grid">
          <StatCard icon="fa-calendar-check" label={isDoctor ? 'Assigned appointments' : 'Total appointments'} value={appointments.length} tone="teal"/>
          <StatCard icon="fa-clock" label="Pending requests" value={pending} tone="blue"/>
          <StatCard icon="fa-circle-check" label="Confirmed" value={appointments.filter((appointment) => appointment.status === 'Confirmed').length} tone="green"/>
          <StatCard icon="fa-calendar-day" label="Upcoming" value={upcoming} tone="rose"/>
        </div>
        <div className="panel">
          <div className="panel-heading"><div><h3>{isDoctor ? 'Your latest appointments' : 'Latest bookings'}</h3><p>{isDoctor ? 'Review requests for your schedule.' : 'The most recent patient booking requests.'}</p></div><button className="link-button" onClick={() => setActive('appointments')}>View all <i className="fa-solid fa-arrow-right"/></button></div>
          <AppointmentTable items={appointments.slice().reverse().slice(0, 5)} mode={type} onApprove={(id) => update(id, 'Confirmed')} onCancel={(id) => update(id, 'Cancelled')} onNavigate={onNavigate}/>
        </div>
      </>}
      {active === 'appointments' && <>
        <SectionTitle eyebrow={isDoctor ? 'YOUR SCHEDULE' : 'BOOKING MANAGEMENT'} title={isDoctor ? 'My appointments' : 'All appointments'} subtitle={isDoctor ? 'Confirm or cancel requests for your patients.' : 'Confirm or cancel appointment requests.'}/>
        <div className="panel"><AppointmentTable items={appointments.slice().reverse()} mode={type} onApprove={(id) => update(id, 'Confirmed')} onCancel={(id) => update(id, 'Cancelled')} onNavigate={onNavigate}/></div>
      </>}
    </div>
  </DashboardLayout>;
}

createRoot(document.getElementById('root')).render(<App/>);
