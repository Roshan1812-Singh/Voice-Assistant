class VoiceAssistant {
    constructor() {
        this.apiKey = localStorage.getItem('elevenLabsApiKey') || '';
        this.voiceId = 'default';
        this.stability = 0.5;
        this.similarityBoost = 0.75;
        this.model = 'eleven_multilingual_v2';
        this.isListening = false;
        this.recognition = null;
        this.audioContext = null;
        this.voices = [];
        
        this.initializeElements();
        this.initializeSpeechRecognition();
        this.loadSettings();
        this.setupEventListeners();
        this.initializeElevenLabs();
    }
    
    initializeElements() {
        this.micBtn = document.getElementById('mic-btn');
        this.messagesContainer = document.getElementById('messages');
        this.statusDot = document.getElementById('status-dot');
        this.statusText = document.getElementById('status-text');
        this.avatar = document.querySelector('.avatar-inner');
        this.settingsPanel = document.getElementById('settings-panel');
        this.settingsBtn = document.getElementById('settings-btn');
        this.closeSettingsBtn = document.getElementById('close-settings');
        this.voiceSelect = document.getElementById('voice-select');
        this.stabilitySlider = document.getElementById('stability-slider');
        this.stabilityValue = document.getElementById('stability-value');
        this.similaritySlider = document.getElementById('similarity-slider');
        this.similarityValue = document.getElementById('similarity-value');
        this.modelSelect = document.getElementById('model-select');
        this.apiKeyInput = document.getElementById('api-key');
        this.saveApiKeyBtn = document.getElementById('save-api-key');
    }
    
    setupEventListeners() {
        this.micBtn.addEventListener('click', () => this.toggleListening());
        this.settingsBtn.addEventListener('click', () => this.toggleSettings());
        this.closeSettingsBtn.addEventListener('click', () => this.toggleSettings());
        this.stabilitySlider.addEventListener('input', (e) => {
            this.stability = parseFloat(e.target.value);
            this.stabilityValue.textContent = this.stability.toFixed(1);
        });
        this.similaritySlider.addEventListener('input', (e) => {
            this.similarityBoost = parseFloat(e.target.value);
            this.similarityValue.textContent = this.similarityBoost.toFixed(2);
        });
        this.modelSelect.addEventListener('change', (e) => {
            this.model = e.target.value;
        });
        this.voiceSelect.addEventListener('change', (e) => {
            this.voiceId = e.target.value;
        });
        this.saveApiKeyBtn.addEventListener('click', () => this.saveApiKey());
    }
    
    initializeSpeechRecognition() {
        // Check if browser supports speech recognition
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            alert('Your browser does not support speech recognition. Please use Chrome or Edge.');
            return;
        }
        
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = false;
        this.recognition.lang = 'en-US';
        
        this.recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            this.handleUserInput(transcript);
        };
        
        this.recognition.onerror = (event) => {
            console.error('Speech recognition error', event.error);
            this.updateStatus('Error with microphone', 'error');
            this.stopListening();
        };
        
        this.recognition.onend = () => {
            if (this.isListening) {
                this.startListening(); // Restart if still in listening mode
            }
        };
    }
    
    async initializeElevenLabs() {
        if (this.apiKey) {
            await this.fetchVoices();
        }
    }
    
    async fetchVoices() {
        try {
            const response = await fetch('https://api.elevenlabs.io/v1/voices', {
                headers: {
                    'xi-api-key': this.apiKey,
                    'Content-Type': 'application/json'
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch voices');
            }
            
            const data = await response.json();
            this.voices = data.voices;
            
            // Clear and populate voice select
            this.voiceSelect.innerHTML = '<option value="default">Default Voice</option>';
            
            this.voices.forEach(voice => {
                const option = document.createElement('option');
                option.value = voice.voice_id;
                option.textContent = voice.name;
                this.voiceSelect.appendChild(option);
            });
            
        } catch (error) {
            console.error('Error fetching voices:', error);
            this.addMessage('Failed to load voices. Check your API key.', 'assistant');
        }
    }
    
    toggleListening() {
        if (!this.apiKey) {
            this.addMessage('Please add your ElevenLabs API key in settings first.', 'assistant');
            this.toggleSettings();
            return;
        }
        
        if (!this.recognition) {
            this.addMessage('Speech recognition is not supported in your browser.', 'assistant');
            return;
        }
        
        this.isListening = !this.isListening;
        
        if (this.isListening) {
            this.startListening();
        } else {
            this.stopListening();
        }
    }
    
    startListening() {
        this.isListening = true;
        this.micBtn.classList.add('listening');
        this.micBtn.innerHTML = '<i class="fas fa-microphone"></i> <span>Listening...</span>';
        this.statusDot.classList.add('listening');
        this.statusText.textContent = 'Listening...';
        this.avatar.classList.add('listening');
        
        try {
            this.recognition.start();
        } catch (error) {
            console.error('Error starting speech recognition:', error);
            this.stopListening();
        }
    }
    
    stopListening() {
        this.isListening = false;
        this.micBtn.classList.remove('listening');
        this.micBtn.innerHTML = '<i class="fas fa-microphone"></i> <span>Speak</span>';
        this.statusDot.classList.remove('listening');
        this.statusText.textContent = 'Ready';
        this.avatar.classList.remove('listening');
        
        if (this.recognition) {
            this.recognition.stop();
        }
    }
    
    toggleSettings() {
        this.settingsPanel.classList.toggle('active');
        if (this.settingsPanel.classList.contains('active')) {
            this.apiKeyInput.value = this.apiKey;
            this.stabilitySlider.value = this.stability;
            this.stabilityValue.textContent = this.stability.toFixed(1);
            this.similaritySlider.value = this.similarityBoost;
            this.similarityValue.textContent = this.similarityBoost.toFixed(2);
            this.modelSelect.value = this.model;
            this.voiceSelect.value = this.voiceId;
        }
    }
    
    saveApiKey() {
        this.apiKey = this.apiKeyInput.value.trim();
        if (this.apiKey) {
            localStorage.setItem('elevenLabsApiKey', this.apiKey);
            this.addMessage('API key saved successfully!', 'assistant');
            this.fetchVoices();
        } else {
            this.addMessage('Please enter a valid API key.', 'assistant');
        }
    }
    
    loadSettings() {
        const savedStability = localStorage.getItem('voiceStability');
        const savedSimilarity = localStorage.getItem('similarityBoost');
        const savedModel = localStorage.getItem('voiceModel');
        const savedVoice = localStorage.getItem('selectedVoice');
        
        if (savedStability) {
            this.stability = parseFloat(savedStability);
            this.stabilitySlider.value = this.stability;
            this.stabilityValue.textContent = this.stability.toFixed(1);
        }
        
        if (savedSimilarity) {
            this.similarityBoost = parseFloat(savedSimilarity);
            this.similaritySlider.value = this.similarityBoost;
            this.similarityValue.textContent = this.similarityBoost.toFixed(2);
        }
        
        if (savedModel) {
            this.model = savedModel;
            this.modelSelect.value = this.model;
        }
        
        if (savedVoice) {
            this.voiceId = savedVoice;
        }
    }
    
    async handleUserInput(text) {
        this.stopListening();
        
        // Add user message to UI
        this.addMessage(text, 'user');
        
        // Process the command
        const response = await this.processCommand(text);
        
        // Add assistant response to UI
        this.addMessage(response, 'assistant');
        
        // Speak the response
        await this.speak(response);
    }
    
    async processCommand(text) {
        // Simple command processing
        text = text.toLowerCase();
        
        if (text.includes('hello') || text.includes('hi') || text.includes('hey')) {
            return "Hello! How can I help you today?";
        }
        
        if (text.includes('how are you')) {
            return "I'm just a virtual assistant, but I'm functioning perfectly! How can I help you?";
        }
        
        if (text.includes('time')) {
            const now = new Date();
            return `The current time is ${now.toLocaleTimeString()}`;
        }
        
        if (text.includes('date')) {
            const now = new Date();
            return `Today is ${now.toLocaleDateString()}`;
        }
        
        if (text.includes('weather')) {
            return "I don't have access to live weather data, but I recommend checking your favorite weather app!";
        }
        
        if (text.includes('thank')) {
            return "You're welcome! Let me know if you need anything else.";
        }
        
        if (text.includes('your name')) {
            return "I'm your Voice Virtual Assistant, powered by ElevenLabs technology!";
        }
        
        if (text.includes('help')) {
            return "You can ask me about the time, date, or just say hello! I'm here to help.";
        }
        
        // Default response
        return "I'm not sure how to respond to that yet. Try asking me about the time or just say hello!";
    }
    
    addMessage(text, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        
        messageDiv.innerHTML = `
            ${text}
            <div class="message-time">${new Date().toLocaleTimeString()}</div>
        `;
        
        this.messagesContainer.appendChild(messageDiv);
        
        // Scroll to bottom
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }
    
    updateStatus(text, type = 'normal') {
        this.statusText.textContent = text;
        if (type === 'error') {
            this.statusDot.style.backgroundColor = '#f87171';
        } else if (type === 'success') {
            this.statusDot.style.backgroundColor = '#4ade80';
        } else {
            this.statusDot.style.backgroundColor = '#4ade80';
        }
    }
    
    async speak(text) {
        if (!this.apiKey) {
            console.error('No API key provided');
            return;
        }
        
        try {
            this.updateStatus('Speaking...', 'normal');
            this.avatar.classList.add('speaking');
            
            // Create loading indicator
            const lastMessage = this.messagesContainer.lastElementChild;
            if (lastMessage) {
                const loadingSpan = document.createElement('span');
                loadingSpan.className = 'loading';
                loadingSpan.innerHTML = '<i class="fas fa-spinner"></i>';
                lastMessage.appendChild(loadingSpan);
            }
            
            // Select voice
            let voiceId = this.voiceId;
            if (voiceId === 'default' && this.voices.length > 0) {
                voiceId = this.voices[0].voice_id;
            }
            
            // ElevenLabs API endpoint
            const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;
            
            // Request body
            const data = {
                text: text,
                voice_settings: {
                    stability: this.stability,
                    similarity_boost: this.similarityBoost
                },
                model_id: this.model
            };
            
            // Make API request
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'xi-api-key': this.apiKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
            
            if (!response.ok) {
                throw new Error(`API request failed: ${response.status}`);
            }
            
            // Get audio blob
            const audioBlob = await response.blob();
            const audioUrl = URL.createObjectURL(audioBlob);
            
            // Remove loading indicator
            if (lastMessage && lastMessage.querySelector('.loading')) {
                lastMessage.removeChild(lastMessage.querySelector('.loading'));
            }
            
            // Play audio
            const audio = new Audio(audioUrl);
            await audio.play();
            
            // Clean up
            audio.onended = () => {
                URL.revokeObjectURL(audioUrl);
                this.updateStatus('Ready');
                this.avatar.classList.remove('speaking');
            };
            
        } catch (error) {
            console.error('Error with text-to-speech:', error);
            
            // Remove loading indicator
            const loadingElement = this.messagesContainer.querySelector('.loading');
            if (loadingElement) {
                loadingElement.parentElement.removeChild(loadingElement);
            }
            
            this.updateStatus('Error speaking', 'error');
            this.avatar.classList.remove('speaking');
            
            // Fallback to browser speech synthesis
            this.fallbackSpeak(text);
        }
    }
    
    fallbackSpeak(text) {
        // Fallback to browser's speech synthesis if ElevenLabs fails
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text);
            window.speechSynthesis.speak(utterance);
        }
    }
}

// Initialize the assistant when the page loads
document.addEventListener('DOMContentLoaded', () => {
    const assistant = new VoiceAssistant();
    
    // Add welcome message
    setTimeout(() => {
        if (!localStorage.getItem('elevenLabsApiKey')) {
            assistant.addMessage("Welcome! I'm your Voice Virtual Assistant. To get started, please add your ElevenLabs API key by clicking the settings icon.", "assistant");
        } else {
            assistant.addMessage("Welcome! I'm your Voice Virtual Assistant. Click the microphone button and speak to me!", "assistant");
        }
    }, 1000);
});