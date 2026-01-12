// Inisialisasi variabel global
let queueNumber = 101;
let currentQueue = null;
let callHistory = [];
let speechRate = 1.0;
let volumeLevel = 0.7;

// Data operator
const operators = [
    { id: 1, name: "Operator 1", description: "Pendaftaran", active: false },
    { id: 2, name: "Operator 2", description: "Verifikasi Berkas", active: false },
    { id: 3, name: "Operator 3", description: "Tes Akademik", active: false },
    { id: 4, name: "Operator 4", description: "Wawancara", active: false },
    { id: 5, name: "Operator 5", description: "Tes Kesehatan", active: false },
    { id: 6, name: "Operator 6", description: "Pengumuman Hasil", active: false },
    { id: 7, name: "Operator 7", description: "Konsultasi", active: false },
    { id: 8, name: "Operator 8", description: "Administrasi", active: false }
];

// Inisialisasi Web Speech API
const speechSynthesis = window.speechSynthesis;
let voices = [];
let selectedVoice = null;

// Fungsi untuk menginisialisasi aplikasi
function initApp() {
    // Setup tanggal dan waktu
    updateDateTime();
    setInterval(updateDateTime, 1000);
    
    // Setup antrian awal
    document.getElementById('queueNumber').value = queueNumber;
    document.getElementById('nextNumber').textContent = queueNumber;
    
    // Setup operator grid
    renderOperators();
    
    // Setup event listeners
    setupEventListeners();
    
    // Setup suara
    setupSpeech();
    
    // Load history dari localStorage
    loadHistory();
}

// Fungsi untuk mengupdate tanggal dan waktu
function updateDateTime() {
    const now = new Date();
    
    // Format tanggal
    const optionsDate = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    const dateString = now.toLocaleDateString('id-ID', optionsDate);
    document.getElementById('date').textContent = dateString;
    
    // Format waktu
    const timeString = now.toLocaleTimeString('id-ID', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit' 
    });
    document.getElementById('time').textContent = timeString;
}

// Fungsi untuk merender status operator
function renderOperators() {
    const operatorsGrid = document.getElementById('operatorsGrid');
    operatorsGrid.innerHTML = '';
    
    operators.forEach(operator => {
        const operatorCard = document.createElement('div');
        operatorCard.className = `operator-card ${operator.active ? 'active' : ''}`;
        operatorCard.innerHTML = `
            <div class="operator-name">${operator.name}</div>
            <div class="operator-number">${operator.id}</div>
            <div class="operator-description">${operator.description}</div>
            <div class="operator-status"></div>
        `;
        
        operatorsGrid.appendChild(operatorCard);
    });
}

// Fungsi untuk setup event listeners
function setupEventListeners() {
    // Tombol increment/decrement antrian
    document.getElementById('incrementQueue').addEventListener('click', () => {
        queueNumber++;
        document.getElementById('queueNumber').value = queueNumber;
        document.getElementById('nextNumber').textContent = queueNumber;
    });
    
    document.getElementById('decrementQueue').addEventListener('click', () => {
        if (queueNumber > 1) {
            queueNumber--;
            document.getElementById('queueNumber').value = queueNumber;
            document.getElementById('nextNumber').textContent = queueNumber;
        }
    });
    
    // Input langsung untuk nomor antrian
    document.getElementById('queueNumber').addEventListener('change', (e) => {
        const newValue = parseInt(e.target.value);
        if (!isNaN(newValue) && newValue >= 1) {
            queueNumber = newValue;
            document.getElementById('nextNumber').textContent = queueNumber;
        } else {
            e.target.value = queueNumber;
        }
    });
    
    // Tombol panggil antrian
    document.getElementById('callButton').addEventListener('click', callQueue);
    
    // Tombol ulangi panggilan
    document.getElementById('repeatButton').addEventListener('click', repeatCall);
    
    // Tombol hapus riwayat
    document.getElementById('clearHistory').addEventListener('click', clearHistory);
    
    // Kontrol volume
    document.getElementById('volumeControl').addEventListener('input', (e) => {
        volumeLevel = e.target.value / 100;
        const callSound = document.getElementById('callSound');
        callSound.volume = volumeLevel;
    });
    
    // Kontrol kecepatan suara
    document.querySelectorAll('.speed-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            // Hapus kelas active dari semua tombol
            document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
            // Tambahkan kelas active ke tombol yang diklik
            this.classList.add('active');
            // Update kecepatan suara
            speechRate = parseFloat(this.getAttribute('data-speed'));
        });
    });
}

// Fungsi untuk setup Web Speech API
function setupSpeech() {
    // Tunggu hingga voices tersedia
    speechSynthesis.onvoiceschanged = function() {
        voices = speechSynthesis.getVoices();
        
        // Cari voice wanita berbahasa Indonesia
        selectedVoice = voices.find(voice => 
            voice.lang.startsWith('id') || 
            voice.name.toLowerCase().includes('female') ||
            voice.name.toLowerCase().includes('zira') ||
            voice.name.toLowerCase().includes('google')
        );
        
        // Jika tidak ditemukan, gunakan voice default
        if (!selectedVoice && voices.length > 0) {
            selectedVoice = voices[0];
        }
    };
}

// Fungsi untuk memanggil antrian
function callQueue() {
    const queueNum = document.getElementById('queueNumber').value;
    const operatorSelect = document.getElementById('operatorSelect');
    const operatorIndex = parseInt(operatorSelect.value) - 1;
    const operator = operators[operatorIndex];
    
    // Update current display
    document.getElementById('currentNumber').textContent = queueNum;
    document.getElementById('currentOperator').textContent = `${operator.name} - ${operator.description}`;
    document.getElementById('currentTime').textContent = new Date().toLocaleTimeString('id-ID', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    
    // Update status operator
    operators.forEach(op => op.active = false);
    operator.active = true;
    renderOperators();
    
    // Update antrian berikutnya
    const nextNum = parseInt(queueNum) + 1;
    document.getElementById('nextNumber').textContent = nextNum;
    queueNumber = nextNum;
    document.getElementById('queueNumber').value = nextNum;
    
    // Simpan data panggilan saat ini
    currentQueue = {
        number: queueNum,
        operator: operator.name,
        operatorDesc: operator.description,
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        timestamp: new Date()
    };
    
    // Tambahkan ke riwayat
    addToHistory(currentQueue);
    
    // Mainkan suara panggilan
    playCallSound();
    
    // Ucapkan nomor antrian
    speakQueueNumber(queueNum, operator.description);
}

// Fungsi untuk mengulang panggilan terakhir
function repeatCall() {
    if (currentQueue) {
        // Mainkan suara panggilan
        playCallSound();
        
        // Ucapkan nomor antrian
        speakQueueNumber(currentQueue.number, currentQueue.operatorDesc);
    } else {
        alert("Belum ada antrian yang dipanggil. Silakan panggil antrian terlebih dahulu.");
    }
}

// Fungsi untuk memainkan suara panggilan
function playCallSound() {
    const callSound = document.getElementById('callSound');
    callSound.volume = volumeLevel;
    callSound.currentTime = 0;
    callSound.play();
}

// Fungsi untuk mengucapkan nomor antrian
function speakQueueNumber(queueNum, operatorDesc) {
    // Hentikan ucapkan sebelumnya jika masih berjalan
    speechSynthesis.cancel();
    
    // Buat teks untuk diucapkan
    const numberText = queueNum.toString().split('').join(' ');
    const speechText = `Nomor antrian ${numberText}, silakan menuju ${operatorDesc}`;
    
    // Buat objek SpeechSynthesisUtterance
    const utterance = new SpeechSynthesisUtterance(speechText);
    
    // Atur properti suara
    if (selectedVoice) {
        utterance.voice = selectedVoice;
    }
    
    utterance.rate = speechRate;
    utterance.volume = volumeLevel;
    utterance.lang = 'id-ID';
    
    // Mulai mengucapkan
    speechSynthesis.speak(utterance);
}

// Fungsi untuk menambahkan ke riwayat
function addToHistory(queueData) {
    // Tambahkan ke array riwayat
    callHistory.unshift(queueData);
    
    // Simpan ke localStorage
    saveHistory();
    
    // Update tampilan riwayat
    updateHistoryDisplay();
}

// Fungsi untuk update tampilan riwayat
function updateHistoryDisplay() {
    const historyList = document.getElementById('historyList');
    
    if (callHistory.length === 0) {
        historyList.innerHTML = `
            <div class="empty-history">
                <i class="fas fa-clock"></i>
                <p>Belum ada riwayat panggilan</p>
            </div>
        `;
        return;
    }
    
    historyList.innerHTML = '';
    
    callHistory.slice(0, 10).forEach(item => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        historyItem.innerHTML = `
            <div>
                <div class="history-number">${item.number}</div>
                <div class="history-operator">${item.operator}</div>
            </div>
            <div class="history-time">${item.time}</div>
        `;
        
        historyList.appendChild(historyItem);
    });
}

// Fungsi untuk menghapus riwayat
function clearHistory() {
    if (confirm("Apakah Anda yakin ingin menghapus semua riwayat panggilan?")) {
        callHistory = [];
        saveHistory();
        updateHistoryDisplay();
    }
}

// Fungsi untuk menyimpan riwayat ke localStorage
function saveHistory() {
    try {
        localStorage.setItem('queueHistory', JSON.stringify(callHistory));
    } catch (e) {
        console.error("Gagal menyimpan riwayat ke localStorage:", e);
    }
}

// Fungsi untuk memuat riwayat dari localStorage
function loadHistory() {
    try {
        const savedHistory = localStorage.getItem('queueHistory');
        if (savedHistory) {
            callHistory = JSON.parse(savedHistory);
            
            // Jika ada riwayat, set currentQueue ke yang terbaru
            if (callHistory.length > 0) {
                currentQueue = callHistory[0];
                
                // Update tampilan dengan data terbaru
                document.getElementById('currentNumber').textContent = currentQueue.number;
                document.getElementById('currentOperator').textContent = `${currentQueue.operator} - ${currentQueue.operatorDesc}`;
                document.getElementById('currentTime').textContent = currentQueue.time;
                
                // Update status operator yang terakhir dipanggil
                const operatorIndex = operators.findIndex(op => op.name === currentQueue.operator);
                if (operatorIndex !== -1) {
                    operators[operatorIndex].active = true;
                    renderOperators();
                }
            }
            
            updateHistoryDisplay();
        }
    } catch (e) {
        console.error("Gagal memuat riwayat dari localStorage:", e);
    }
}

// Inisialisasi aplikasi saat halaman dimuat
document.addEventListener('DOMContentLoaded', initApp);