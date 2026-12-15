import { useState } from 'react'

const AUTH_STORAGE_KEY = 'absen-app-authenticated'
const APP_LOGIN_USERNAME = import.meta.env.VITE_APP_LOGIN_USERNAME ?? 'admin'
const APP_LOGIN_PASSWORD = import.meta.env.VITE_APP_LOGIN_PASSWORD ?? 'bulkabsen'

function getWeekdaysBetweenDates(startDateValue, endDateValue) {
  const start = new Date(startDateValue)
  const end = new Date(endDateValue)
  const weekdays = []

  for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
    const dayOfWeek = date.getDay()

    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      weekdays.push(new Date(date))
    }
  }

  return weekdays
}

function formatDateForDisplay(date) {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ]

  return `${date.getDate()} ${months[date.getMonth()]}, ${date.getFullYear()}`
}

function formatDateForAPI(date) {
  return date.toISOString().split('T')[0]
}

const ATTENDANCE_API_URL = 'https://api.mekari.com/internal/talenta-time-off/v1/companies'

const inputClass =
  'w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.sessionStorage.getItem(AUTH_STORAGE_KEY) === 'true'
  })
  const [loginUsername, setLoginUsername] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [checkInTime, setCheckInTime] = useState('08:30')
  const [checkOutTime, setCheckOutTime] = useState('17:30')
  const [shiftId, setShiftId] = useState('18698')
  const [companyId, setCompanyId] = useState('1982')
  const [userId, setUserId] = useState('513648')
  const [reason, setReason] = useState('WFA')
  const [generatedScript, setGeneratedScript] = useState('')

  const handleLogin = (event) => {
    event.preventDefault()

    if (loginUsername === APP_LOGIN_USERNAME && loginPassword === APP_LOGIN_PASSWORD) {
      window.sessionStorage.setItem(AUTH_STORAGE_KEY, 'true')
      setIsAuthenticated(true)
      setLoginError('')
      setLoginPassword('')
      return
    }

    setLoginError('Username atau password salah')
  }

  const handleLogout = () => {
    window.sessionStorage.removeItem(AUTH_STORAGE_KEY)
    setIsAuthenticated(false)
    setLoginUsername('')
    setLoginPassword('')
    setLoginError('')
  }

  const generateConsoleScript = () => {
    if (!startDate || !endDate) {
      alert('Harap isi tanggal mulai dan selesai terlebih dahulu')
      return
    }

    if (![companyId, userId, shiftId].every((id) => /^\d+$/.test(id))) {
      alert('Company ID, User ID, dan Shift ID harus berupa angka')
      return
    }

    const weekdays = getWeekdaysBetweenDates(startDate, endDate)

    if (weekdays.length === 0) {
      alert('Tidak ada hari kerja dalam rentang tanggal yang dipilih')
      return
    }

    const script = `// Script untuk bulk absensi - Jalankan di Console browser (F12)
// Jalankan di Console browser pada https://hr.talenta.co/ setelah login.

async function bulkAbsen() {
  const token = prompt('Masukkan token Talenta (tanpa awalan "Bearer "):');
  if (!token) {
    console.log('Dibatalkan: Bearer token tidak diisi.');
    return;
  }

  const dates = ${JSON.stringify(
    weekdays.map((date) => ({
      display: formatDateForDisplay(date),
      api: formatDateForAPI(date),
    })),
  )};

  const results = [];

  for (const dateObj of dates) {
    console.log('Processing:', dateObj.display);

    const formData = new FormData();
    formData.append('attendance_date', dateObj.api);
    formData.append('reason', ${JSON.stringify(reason)});
    formData.append('shift_id', ${JSON.stringify(shiftId)});
    formData.append('checkin', dateObj.api + 'T' + ${JSON.stringify(checkInTime)} + ':00');
    formData.append('checkin_timezone', 'Asia/Jakarta');
    formData.append('checkout', dateObj.api + 'T' + ${JSON.stringify(checkOutTime)} + ':00');
    formData.append('checkout_timezone', 'Asia/Jakarta');

    try {
      const response = await fetch(${JSON.stringify(`${ATTENDANCE_API_URL}/${companyId}/users/${userId}/attendance-requests`)}, {
        method: 'POST',
        headers: {
          'authorization': 'Bearer ' + token
        },
        body: formData
      });

      const responseText = await response.text();
      let result;
      try {
        result = JSON.parse(responseText);
      } catch {
        result = responseText;
      }
      const success = response.ok;

      results.push({
        date: dateObj.display,
        success: success,
        response: result
      });

      console.log(dateObj.display + ':', success ? '✅ Berhasil' : '❌ Gagal', result);

      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      results.push({
        date: dateObj.display,
        success: false,
        error: error.message
      });

      console.log(dateObj.display + ':', '❌ Error', error.message);
    }
  }

  console.log('=== BULK ABSEN SELESAI ===');
  console.log('Total processed:', results.length);
  console.log('Success:', results.filter(r => r.success).length);
  console.log('Failed:', results.filter(r => !r.success).length);

  return results;
}

bulkAbsen();`

    setGeneratedScript(script)

    navigator.clipboard.writeText(script).then(() => {
      alert('Script berhasil di-copy ke clipboard! Paste di Console browser (F12) untuk menjalankan.')
    }).catch(() => {
      alert('Script sudah digenerate. Scroll ke bawah untuk melihat script.')
    })
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-zinc-900 flex items-center justify-center px-4">
        <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-8 text-left">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-600 mb-2">
            Internal Access
          </p>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Bulk Absensi</h1>
          <p className="text-slate-500 text-sm mb-6">
            Login sederhana untuk membatasi akses tool internal. Status login disimpan di session browser sampai tab ditutup.
          </p>

          <form onSubmit={handleLogin}>
            <div className="mb-4">
              <label className="block text-sm font-semibold text-slate-800 mb-1">Username</label>
              <input
                type="text"
                value={loginUsername}
                onChange={(event) => setLoginUsername(event.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoComplete="username"
              />
            </div>

            <div className="mb-5">
              <label className="block text-sm font-semibold text-slate-800 mb-1">Password</label>
              <input
                type="password"
                value={loginPassword}
                onChange={(event) => setLoginPassword(event.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoComplete="current-password"
              />
            </div>

            {loginError && (
              <div className="mb-4 px-3 py-2.5 bg-red-100 text-red-700 rounded-lg text-sm">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Masuk
            </button>
          </form>

          <p className="mt-4 text-xs text-slate-400">
            Kredensial login dibaca dari environment variable saat build.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-900 text-slate-100">
      <div className="max-w-2xl mx-auto px-4 py-6">

        {/* Header */}
        <div className="flex items-start justify-between mb-6 gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-white">Bulk Absensi</h1>
            <p className="text-slate-400 text-sm mt-1">Tool internal untuk mempercepat input absensi.</p>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-slate-200 text-slate-900 rounded-full text-sm font-bold hover:bg-slate-300 transition-colors cursor-pointer"
          >
            Logout
          </button>
        </div>

        {/* Form Card */}
        <div className="bg-slate-800 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold text-white mb-4">Pengaturan Absensi</h2>

          <div className="mb-4">
            <label className="block text-sm text-slate-300 mb-1">Tanggal Mulai</label>
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className={inputClass}
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm text-slate-300 mb-1">Tanggal Selesai</label>
            <input
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm text-slate-300 mb-1">Waktu Check In</label>
              <input
                type="time"
                value={checkInTime}
                onChange={(event) => setCheckInTime(event.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1">Waktu Check Out</label>
              <input
                type="time"
                value={checkOutTime}
                onChange={(event) => setCheckOutTime(event.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm text-slate-300 mb-1">Shift ID</label>
              <input
                type="text"
                value={shiftId}
                onChange={(event) => setShiftId(event.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1">Company ID</label>
              <input
                type="text"
                value={companyId}
                onChange={(event) => setCompanyId(event.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1">User ID</label>
              <input
                type="text"
                value={userId}
                onChange={(event) => setUserId(event.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm text-slate-300 mb-1">Alasan</label>
            <input
              type="text"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="wfa, sakit, dll"
              className={inputClass}
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={generateConsoleScript}
              className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold transition-colors cursor-pointer"
            >
              Generate Console Script
            </button>
          </div>
        </div>

        {/* Preview */}
        {startDate && endDate && (
          <div className="bg-slate-800 rounded-xl p-5 mb-6">
            <h3 className="font-semibold mb-2">Preview Hari Kerja</h3>
            <p className="text-sm text-slate-400 mb-3">
              Tanggal yang akan diproses (tidak termasuk Sabtu &amp; Minggu):
            </p>
            <ul className="text-sm space-y-1 mb-3">
              {getWeekdaysBetweenDates(startDate, endDate).map((date, index) => (
                <li key={index} className="text-slate-300">
                  &bull; {formatDateForDisplay(date)}
                </li>
              ))}
            </ul>
            <p className="text-sm font-semibold">
              Total: {getWeekdaysBetweenDates(startDate, endDate).length} hari kerja
            </p>
          </div>
        )}

        {/* Generated Script */}
        {generatedScript && (
          <div className="mb-6">
            <h3 className="font-semibold mb-3">Generated Console Script</h3>
            <div className="bg-slate-800 rounded-xl p-5">
              <p className="text-sm text-slate-300 mb-3">
                Copy script di bawah ini dan paste di Console browser (F12):
              </p>
              <pre className="bg-slate-900 rounded-lg p-4 text-xs text-slate-300 overflow-auto max-h-96 whitespace-pre-wrap break-words text-left">
                {generatedScript}
              </pre>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(generatedScript)
                  alert('Script berhasil di-copy ke clipboard!')
                }}
                className="mt-3 px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-sm rounded-lg transition-colors cursor-pointer"
              >
                Copy Script
              </button>
            </div>
          </div>
        )}

        {/* Cara Penggunaan */}
        <div className="bg-amber-950/60 border border-amber-700/50 rounded-xl p-5 mb-4">
          <h4 className="font-semibold mb-3">⚠️ Cara Penggunaan</h4>
          <ol className="text-sm text-slate-300 space-y-1.5 list-decimal list-inside">
            <li>Login ke <strong>https://hr.talenta.co/</strong> di browser</li>
            <li>Isi rentang tanggal, waktu, Shift ID, Company ID, User ID, dan alasan</li>
            <li>Klik <strong>Generate Console Script</strong>, lalu copy script</li>
            <li>Buka Console browser (F12) pada tab Talenta yang sudah login dan jalankan script</li>
            <li>Masukkan Bearer token Talenta saat diminta</li>
          </ol>
          <p className="text-sm text-slate-300 mt-3">
            <strong>Note:</strong> Token hanya diminta saat script dijalankan dan tidak disimpan oleh aplikasi. Browser mungkin menolak request jika API tidak mengizinkan CORS dari halaman Talenta.
          </p>
        </div>

      </div>
    </div>
  )
}

export default App
