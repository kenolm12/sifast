import { useEffect, useMemo, useRef, useState } from 'react'
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth'
import { addDoc, collection, deleteDoc, doc, getDocs, onSnapshot, orderBy, query, serverTimestamp, where } from 'firebase/firestore'
import { Activity, ArrowDownToLine, CalendarDays, Camera, Check, ChevronRight, CircleHelp, Clock3, Download, Fingerprint, GraduationCap, LayoutDashboard, LogOut, Menu, Plus, Search, ShieldCheck, Users, Video, X } from 'lucide-react'
import { auth, db, firebaseReady } from './firebase'

const today = () => new Date().toLocaleDateString('en-CA')
const dateLabel = (value) => new Date(`${value}T00:00:00`).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})
const timeLabel = (value) => value?.toDate ? value.toDate().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}) : '—'

export default function App() {
  const [user,setUser] = useState(null)
  const [loginEmail,setLoginEmail] = useState('')
  const [loginPass,setLoginPass] = useState('')
  const [loginError,setLoginError] = useState('')
  const [page,setPage] = useState('dashboard')
  const [students,setStudents] = useState([])
  const [attendance,setAttendance] = useState([])
  const [loading,setLoading] = useState(true)
  const [search,setSearch] = useState('')
  const [showAdd,setShowAdd] = useState(false)
  const [form,setForm] = useState({name:'',nis:'',className:''})
  const [notice,setNotice] = useState('')
  const [cameraOn,setCameraOn] = useState(false)
  const [cameraError,setCameraError] = useState('')
  const [selectedStudent,setSelectedStudent] = useState('')
  const videoRef = useRef(null)
  const streamRef = useRef(null)

  useEffect(()=>onAuthStateChanged(auth, value=>{setUser(value);setLoading(false)}),[])
  useEffect(()=>{
    if(!user || !db) return
    const unsubA = onSnapshot(query(collection(db,'students'),orderBy('name')),s=>setStudents(s.docs.map(d=>({id:d.id,...d.data()}))))
    const unsubB = onSnapshot(query(collection(db,'attendance'),where('date','==',today())),s=>setAttendance(s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0))))
    return ()=>{unsubA();unsubB()}
  },[user])
  useEffect(() => {
  if (!auth) {
    setLoading(false);
    return;
  }

  return onAuthStateChanged(auth, value => {
    setUser(value);
    setLoading(false);
  });
}, []);
  const startCamera = async () => {
    setCameraError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false})
      streamRef.current=stream
      if(videoRef.current){videoRef.current.srcObject=stream;await videoRef.current.play()}
      setCameraOn(true)
    } catch { setCameraError('Kamera tidak dapat diakses. Izinkan akses kamera dan gunakan HTTPS.'); }
  }
  const login = async e => {
    e.preventDefault();setLoginError('')
    try { await signInWithEmailAndPassword(auth,loginEmail.trim(),loginPass) }
    catch { setLoginError('Login gagal. Periksa email, password, dan akun admin Firebase.') }
  }
  const addStudent = async e => {
    e.preventDefault()
    if(!form.name.trim()||!form.nis.trim()||!form.className.trim()) return
    try {
      await addDoc(collection(db,'students'),{name:form.name.trim(),nis:form.nis.trim(),className:form.className.trim(),createdAt:serverTimestamp()})
      setForm({name:'',nis:'',className:''});setShowAdd(false);setNotice('Data siswa berhasil ditambahkan.')
    } catch {setNotice('Gagal menyimpan siswa. Periksa aturan Firestore.')}
  }
  const removeStudent = async s => {
    if(!confirm(`Hapus data ${s.name}? Riwayat absensi tidak ikut dihapus.`)) return
    try {await deleteDoc(doc(db,'students',s.id));setNotice('Data siswa dihapus.')} catch {setNotice('Gagal menghapus data.')}
  }
  const markAttendance = async () => {
    const student=students.find(s=>s.id===selectedStudent)
    if(!student) return setNotice('Pilih siswa terlebih dahulu.')
    if(attendance.some(a=>a.studentId===student.id)) return setNotice('Siswa ini sudah tercatat hadir hari ini.')
    try {
      await addDoc(collection(db,'attendance'),{studentId:student.id,studentName:student.name,nis:student.nis,className:student.className,date:today(),status:'Hadir',createdAt:serverTimestamp(),method:'verifikasi-admin'})
      setNotice(`Absensi ${student.name} tercatat.`);setSelectedStudent('');stopCamera()
    } catch {setNotice('Gagal menyimpan absensi. Periksa koneksi dan aturan Firestore.')}
  }
  const filtered=students.filter(s=>`${s.name} ${s.nis} ${s.className}`.toLowerCase().includes(search.toLowerCase()))
  const present=attendance.length
  const late=attendance.filter(a=>a.status==='Terlambat').length
  const exportCsv=()=>{
    const rows=[['Tanggal','Nama','NIS','Kelas','Status','Waktu'],...attendance.map(a=>[a.date,a.studentName,a.nis,a.className,a.status,timeLabel(a.createdAt)])]
    const csv=rows.map(r=>r.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(',')).join('\\n')
    const url=URL.createObjectURL(new Blob(['\\ufeff'+csv],{type:'text/csv;charset=utf-8'}))
    const a=document.createElement('a');a.href=url;a.download=`sifast-${today()}.csv`;a.click();URL.revokeObjectURL(url)
  }
  if(!firebaseReady) return <Setup />
  if(loading) return <div className="center-screen"><div className="loader"/><p>Memuat SIFAST...</p></div>
  if(!user) return <div className="login-wrap"><div className="login-card"><div className="brand-mark"><Fingerprint size={28}/></div><p className="eyebrow">SISTEM INFORMASI ABSENSI</p><h1>Masuk ke SIFAST</h1><p className="muted">Panel khusus administrator sekolah.</p><form onSubmit={login} className="stack"><label>Email admin<input type="email" value={loginEmail} onChange={e=>setLoginEmail(e.target.value)} required placeholder="admin@sekolah.sch.id"/></label><label>Password<input type="password" value={loginPass} onChange={e=>setLoginPass(e.target.value)} required placeholder="Masukkan password"/></label>{loginError&&<p className="error">{loginError}</p>}<button className="primary full">Masuk Dashboard <ChevronRight size={17}/></button></form><p className="tiny muted">Akun admin dibuat melalui Firebase Authentication Console.</p></div></div>
  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><div className="brand-mark"><Fingerprint/></div><div><b>SIFAST</b><small>SMART ATTENDANCE</small></div></div><div className="nav-label">MENU UTAMA</div><nav>{[['dashboard','dashboard','Dashboard',LayoutDashboard],['scan','scan','Absensi',Camera],['students','students','Data Siswa',Users]].map(([key,path,label,Icon])=><button key={key} className={`nav-item ${page===path?'active':''}`} onClick={()=>{setPage(path);stopCamera()}}><Icon size={18}/>{label}</button>)}</nav><div className="sidebar-bottom"><div className="admin-chip"><div className="avatar">A</div><div><b>Administrator</b><small>{user.email}</small></div></div><button className="nav-item logout" onClick={()=>signOut(auth)}><LogOut size={18}/>Keluar</button></div></aside>
    <main className="main"><header className="topbar"><div><p className="eyebrow">PANEL ADMINISTRATOR</p><h2>{page==='dashboard'?'Dashboard':page==='students'?'Data Siswa':'Absensi Wajah'}</h2></div><div className="top-actions"><span className="date-chip"><CalendarDays size={16}/>{dateLabel(today())}</span><div className="avatar">A</div></div></header>
    {notice&&<div className="notice" role="status">{notice}<button onClick={()=>setNotice('')}><X size={16}/></button></div>}
    {page==='dashboard'&&<><section className="welcome"><div><span className="welcome-tag"><Activity size={14}/> SISTEM AKTIF</span><h1>Selamat datang, Admin!</h1><p>Pantau kehadiran siswa sekolah dalam satu tempat.</p></div><div className="welcome-icon"><GraduationCap size={58}/></div></section><section className="stats-grid"><Stat icon={Users} label="Total Siswa" value={students.length} tone="blue"/><Stat icon={Check} label="Hadir Hari Ini" value={present} tone="green"/><Stat icon={Clock3} label="Terlambat" value={late} tone="orange"/><Stat icon={Activity} label="Belum Tercatat" value={Math.max(0,students.length-present)} tone="purple"/></section><section className="panel"><div className="panel-head"><div><h3>Aktivitas Absensi</h3><p>Catatan kehadiran hari ini</p></div><button className="outline" onClick={exportCsv}><Download size={16}/> Export CSV</button></div><AttendanceTable data={attendance.slice(0,8)}/></section></>}
    {page==='students'&&<section className="panel"><div className="panel-head"><div><h3>Daftar Siswa</h3><p>Kelola identitas siswa terdaftar</p></div><button className="primary" onClick={()=>setShowAdd(true)}><Plus size={17}/> Tambah Siswa</button></div><div className="toolbar"><div className="search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari nama, NIS, atau kelas..."/></div><span className="muted small">{filtered.length} siswa</span></div><div className="table-wrap"><table><thead><tr><th>Nama Siswa</th><th>NIS</th><th>Kelas</th><th>Aksi</th></tr></thead><tbody>{filtered.map(s=><tr key={s.id}><td><b>{s.name}</b></td><td>{s.nis}</td><td><span className="class-pill">{s.className}</span></td><td><button className="icon-btn danger-text" onClick={()=>removeStudent(s)} title="Hapus"><X size={17}/></button></td></tr>)}{!filtered.length&&<tr><td colSpan="4" className="empty">Belum ada data siswa.</td></tr>}</tbody></table></div></section>}
    {page==='scan'&&<section className="scan-layout"><div className="panel scanner-panel"><div className="panel-head"><div><h3>Pemindaian Kamera</h3><p>Pratinjau kamera untuk proses verifikasi oleh petugas.</p></div><span className="live-dot">● SIAP</span></div><div className="camera-frame">{cameraOn?<video ref={videoRef} autoPlay muted playsInline/>:<div className="camera-placeholder"><div className="camera-symbol"><Camera size={38}/></div><b>Kamera belum diaktifkan</b><span>Izinkan akses kamera untuk memulai.</span></div>}<div className="scan-corners"><i/><i/><i/><i/></div></div>{cameraError&&<p className="error">{cameraError}</p>}<div className="camera-actions">{!cameraOn?<button className="primary" onClick={startCamera}><Video size={17}/> Aktifkan Kamera</button>:<button className="outline" onClick={stopCamera}><X size={17}/> Matikan Kamera</button>}</div><div className="privacy-note"><ShieldCheck size={18}/><span>Kamera hanya menampilkan pratinjau. SIFAST versi ini tidak menyimpan foto atau membuat template biometrik.</span></div></div><div className="panel verify-panel"><h3>Konfirmasi Kehadiran</h3><p className="muted">Prototype: admin memeriksa identitas siswa secara langsung, lalu mengonfirmasi kehadiran.</p><label>Pilih siswa<select value={selectedStudent} onChange={e=>setSelectedStudent(e.target.value)}><option value="">Pilih nama siswa...</option>{students.map(s=><option value={s.id} key={s.id}>{s.name} — {s.className} ({s.nis})</option>)}</select></label><div className="verification-info"><ShieldCheck size={20}/><div><b>Verifikasi petugas</b><small>Pastikan siswa yang hadir sesuai dengan data yang dipilih.</small></div></div><button className="primary full" disabled={!cameraOn||!selectedStudent} onClick={markAttendance}><Check size={17}/> Konfirmasi Hadir</button><p className="tiny muted">Pemindaian wajah otomatis belum diaktifkan. Integrasi pengenalan biometrik perlu penilaian keamanan dan perlindungan data khusus sebelum digunakan pada siswa.</p></div></section>}
    </main>
    {showAdd&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowAdd(false)}}><form className="modal" onSubmit={addStudent}><div className="modal-head"><div><h3>Tambah Siswa</h3><p>Masukkan identitas siswa.</p></div><button type="button" className="icon-btn" onClick={()=>setShowAdd(false)}><X/></button></div><label>Nama lengkap<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required placeholder="Nama siswa"/></label><label>NIS<input value={form.nis} onChange={e=>setForm({...form,nis:e.target.value})} required placeholder="Nomor induk siswa"/></label><label>Kelas<input value={form.className} onChange={e=>setForm({...form,className:e.target.value})} required placeholder="Contoh: VIII-A"/></label><div className="modal-actions"><button type="button" className="outline" onClick={()=>setShowAdd(false)}>Batal</button><button className="primary"><Plus size={16}/> Simpan Siswa</button></div></form></div>}
  </div>
}
function Stat({icon:Icon,label,value,tone}){return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={20}/></div><div><p>{label}</p><strong>{value}</strong></div></div>}
function AttendanceTable({data}){return <div className="table-wrap"><table><thead><tr><th>Nama Siswa</th><th>Kelas</th><th>Waktu</th><th>Status</th></tr></thead><tbody>{data.map(a=><tr key={a.id}><td><b>{a.studentName}</b><small className="sub-cell">{a.nis}</small></td><td>{a.className}</td><td>{timeLabel(a.createdAt)}</td><td><span className="status"><i/> {a.status}</span></td></tr>)}{!data.length&&<tr><td colSpan="4" className="empty">Belum ada absensi hari ini.</td></tr>}</tbody></table></div>}
function Setup(){return <div className="center-screen"><div className="setup-card"><div className="brand-mark"><Fingerprint/></div><h1>Konfigurasi SIFAST</h1><p>Isi konfigurasi Firebase agar aplikasi dapat terhubung ke database.</p><ol><li>Salin file <code>.env.example</code> menjadi <code>.env</code>.</li><li>Isi semua nilai VITE_FIREBASE dari Firebase Console → Project settings → Your apps.</li><li>Aktifkan Email/Password di Authentication dan buat akun admin.</li><li>Buat Firestore Database.</li><li>Jalankan ulang server development.</li></ol><p className="tiny muted">Jangan commit file .env ke repository publik. Atur environment secrets untuk proses deployment.</p></div></div>}
