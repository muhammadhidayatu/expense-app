// Speech Service - Handles speech-to-text functionality
class SpeechService {
    constructor() {
        this.recognition = null;
        this.isRecording = false;
        this.transcript = '';
        this.isSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
        this.lang = 'id-ID';
        
        this.onResultCallback = null;
        this.onErrorCallback = null;
        this.onEndCallback = null;
        
        this.init();
    }
    
    // Initialize speech recognition
    init() {
        if (!this.isSupported) {
            console.warn('Speech recognition is not supported in this browser');
            return;
        }
        
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        this.recognition = new SpeechRecognition();
        
        this.recognition.continuous = false;
        this.recognition.interimResults = false;
        this.recognition.lang = this.lang;
        this.recognition.maxAlternatives = 1;
        
        // Set up event handlers
        this.recognition.onstart = () => {
            this.isRecording = true;
            this.transcript = '';
            console.log('Speech recognition started');
        };
        
        this.recognition.onresult = (event) => {
            const lastResult = event.results[event.results.length - 1];
            const transcript = lastResult[0].transcript;
            this.transcript = transcript;
            
            console.log('Speech recognized:', transcript);
            
            if (this.onResultCallback) {
                this.onResultCallback(transcript);
            }
        };
        
        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            this.isRecording = false;
            
            if (this.onErrorCallback) {
                this.onErrorCallback(event.error);
            }
        };
        
        this.recognition.onend = () => {
            this.isRecording = false;
            console.log('Speech recognition ended');
            
            if (this.onEndCallback) {
                this.onEndCallback();
            }
        };
    }
    
    // Start recording
    startRecording() {
        return new Promise((resolve, reject) => {
            if (!this.isSupported) {
                reject(new Error('Speech recognition is not supported'));
                return;
            }
            
            if (this.isRecording) {
                reject(new Error('Already recording'));
                return;
            }
            
            // Request microphone permission
            navigator.mediaDevices.getUserMedia({ audio: true })
                .then(() => {
                    // Set up callbacks
                    this.onResultCallback = (transcript) => {
                        resolve(transcript);
                    };
                    
                    this.onErrorCallback = (error) => {
                        reject(new Error(`Speech recognition error: ${error}`));
                    };
                    
                    // Start recognition
                    try {
                        this.recognition.start();
                    } catch (error) {
                        reject(new Error(`Failed to start recognition: ${error.message}`));
                    }
                })
                .catch(error => {
                    reject(new Error(`Microphone permission denied: ${error.message}`));
                });
        });
    }
    
    // Stop recording
    stopRecording() {
        if (this.isRecording && this.recognition) {
            this.recognition.stop();
        }
    }
    
    // Check if browser supports speech recognition
    checkSupport() {
        return {
            supported: this.isSupported,
            browser: this.getBrowserInfo(),
            language: this.lang
        };
    }
    
    // Get browser information
    getBrowserInfo() {
        const ua = navigator.userAgent;
        let browser = 'Unknown';
        
        if (ua.includes('Chrome')) browser = 'Chrome';
        else if (ua.includes('Firefox')) browser = 'Firefox';
        else if (ua.includes('Safari')) browser = 'Safari';
        else if (ua.includes('Edge')) browser = 'Edge';
        
        return browser;
    }
    
    // Parse speech result into expense data
    parseExpenseFromSpeech(transcript) {
        // Common patterns in Indonesian
        const patterns = [
            // Pattern 1: "beli [item] [amount] ribu"
            {
                regex: /beli\s+(.+?)\s+(\d+)\s*ribu/i,
                amountGroup: 2,
                noteGroup: 1,
                multiplier: 1000
            },
            // Pattern 2: "[amount] ribu untuk [item]"
            {
                regex: /(\d+)\s*ribu\s+untuk\s+(.+)/i,
                amountGroup: 1,
                noteGroup: 2,
                multiplier: 1000
            },
            // Pattern 3: "[amount] rupiah [item]"
            {
                regex: /(\d+)\s*rupiah\s+(.+)/i,
                amountGroup: 1,
                noteGroup: 2,
                multiplier: 1
            },
            // Pattern 4: "[item] [amount]"
            {
                regex: /(.+?)\s+(\d+)$/i,
                amountGroup: 2,
                noteGroup: 1,
                multiplier: 1
            },
            // Pattern 5: "[amount] [item]"
            {
                regex: /(\d+)\s+(.+)/i,
                amountGroup: 1,
                noteGroup: 2,
                multiplier: 1
            }
        ];
        
        // Try each pattern
        for (const pattern of patterns) {
            const match = transcript.match(pattern.regex);
            if (match) {
                const amount = parseInt(match[pattern.amountGroup]) * pattern.multiplier;
                const note = match[pattern.noteGroup].trim();
                
                // Detect category from note
                const category = this.detectCategory(note);
                
                return {
                    amount,
                    note,
                    category,
                    date: new Date().toISOString().split('T')[0],
                    source: 'voice'
                };
            }
        }
        
        // If no pattern matches, return the whole transcript as note
        return {
            amount: 0, // Unknown amount
            note: transcript,
            category: 'Lainnya',
            date: new Date().toISOString().split('T')[0],
            source: 'voice'
        };
    }
    
    // Detect category from note
    detectCategory(note) {
        const lowerNote = note.toLowerCase();
        
        const categoryKeywords = {
            'Makan': [
                'makan', 'makanan', 'restoran', 'warung', 'kafe', 'kopi', 
                'minum', 'snack', 'cemilan', 'nasi', 'roti', 'bakso',
                'sate', 'ayam', 'ikan', 'sayur', 'buah', 'jajan'
            ],
            'Transportasi': [
                'transport', 'bensin', 'bbm', 'gojek', 'grab', 'taksi',
                'angkot', 'bus', 'kereta', 'tiket', 'parkir', 'tol',
                'ojol', 'motor', 'mobil', 'angkutan'
            ],
            'Hiburan': [
                'hiburan', 'nonton', 'film', 'sinema', 'bioskop', 'game',
                'konser', 'musik', 'nongkrong', 'karaoke', 'jalan-jalan',
                'wisata', 'liburan', 'taman', 'rekreasi'
            ],
            'Belanja': [
                'belanja', 'shopping', 'mall', 'supermarket', 'market',
                'swalayan', 'alfamart', 'indomaret', 'toko', 'pasar',
                'baju', 'kaos', 'celana', 'sepatu', 'aksesoris', 'elektronik'
            ],
            'Kesehatan': [
                'kesehatan', 'obat', 'dokter', 'rumah sakit', 'klinik',
                'apotek', 'vitamin', 'suplemen', 'masker', 'alkohol',
                'checkup', 'berobat', 'rawat', 'sakit'
            ],
            'Pendidikan': [
                'pendidikan', 'buku', 'kursus', 'les', 'sekolah',
                'kuliah', 'tutorial', 'workshop', 'seminar', 'pelatihan'
            ],
            'Tagihan': [
                'tagihan', 'listrik', 'air', 'internet', 'wifi',
                'pulsa', 'paket data', 'tv', 'kabel', 'netflix',
                'spotify', 'youtube premium', 'subscription'
            ]
        };
        
        for (const [category, keywords] of Object.entries(categoryKeywords)) {
            if (keywords.some(keyword => lowerNote.includes(keyword))) {
                return category;
            }
        }
        
        return 'Lainnya';
    }
    
    // Provide feedback to user
    getFeedbackMessage(transcript, parsedData) {
        if (parsedData.amount === 0) {
            return `Saya mendengar: "${transcript}". Maaf, saya tidak bisa mengenali jumlahnya. Mohon masukkan secara manual.`;
        }
        
        const formattedAmount = new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(parsedData.amount);
        
        return `Saya mendengar: "${transcript}". Apakah benar ${formattedAmount} untuk ${parsedData.note} (${parsedData.category})?`;
    }
    
    // Test speech recognition
    async testRecognition() {
        if (!this.isSupported) {
            return {
                success: false,
                message: 'Speech recognition not supported'
            };
        }
        
        try {
            const testTranscript = await this.startRecording();
            const parsed = this.parseExpenseFromSpeech(testTranscript);
            
            return {
                success: true,
                transcript: testTranscript,
                parsed: parsed,
                feedback: this.getFeedbackMessage(testTranscript, parsed)
            };
            
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }
    
    // Set language
    setLanguage(lang) {
        this.lang = lang;
        if (this.recognition) {
            this.recognition.lang = lang;
        }
    }
    
    // Get available languages
    getAvailableLanguages() {
        return [
            { code: 'id-ID', name: 'Bahasa Indonesia' },
            { code: 'en-US', name: 'English (US)' },
            { code: 'en-GB', name: 'English (UK)' },
            { code: 'ms-MY', name: 'Bahasa Malaysia' }
        ];
    }
}