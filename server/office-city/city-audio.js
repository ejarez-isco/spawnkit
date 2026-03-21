/**
 * Office City Audio System
 * Handles urban soundscape and sound effects for the 3D city environment
 * This is an IIFE (Immediately Invoked Function Expression) for browser compatibility
 */
(function() {
    'use strict';
    
    var audioContext = null;
    var masterGain = null;
    var trafficGain = null;
    var cityBuzzGain = null;
    var trafficOscillator = null;
    var cityBuzzOscillator = null;
    var whiteNoiseBuffer = null;
    var brownNoiseBuffer = null;
    var initialized = false;
    var muted = false;
    var volume = 0.3; // Default master volume
    var isNight = false;
    
    // Sound effect configurations
    var SOUND_EFFECTS = {
        honk: { freq: 400, duration: 0.2, type: 'sine' },
        siren: { freq: [600, 800], duration: 1.0, type: 'sine' },
        ding: { freq: 1000, duration: 0.1, type: 'sine' },
        construction: { duration: 0.3, type: 'noise' }
    };
    
    /**
     * Initialize the audio system
     */
    function initAudio() {
        // Check for Web Audio API support
        if (!window.AudioContext && !window.webkitAudioContext) {
            console.warn('CityAudio: Web Audio API not supported');
            return;
        }
        
        try {
            // Create AudioContext (user interaction required)
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            if (audioContext.state === 'suspended') {
                console.log('CityAudio: AudioContext suspended, waiting for user interaction');
                return; // Will be resumed on user interaction
            }
            
            setupAudioNodes();
            generateNoiseBuffers();
            startAmbientSounds();
            
            initialized = true;
            console.log('CityAudio: Audio system initialized');
            
        } catch (error) {
            console.error('CityAudio: Failed to initialize audio system:', error);
        }
    }
    
    /**
     * Setup audio nodes and routing
     */
    function setupAudioNodes() {
        // Master gain node
        masterGain = audioContext.createGain();
        masterGain.gain.value = volume;
        masterGain.connect(audioContext.destination);
        
        // Traffic hum gain
        trafficGain = audioContext.createGain();
        trafficGain.gain.value = 0.1; // Quiet background hum
        trafficGain.connect(masterGain);
        
        // City buzz gain
        cityBuzzGain = audioContext.createGain();
        cityBuzzGain.gain.value = 0.05; // Very quiet background
        cityBuzzGain.connect(masterGain);
    }
    
    /**
     * Generate noise buffers for ambient sounds
     */
    function generateNoiseBuffers() {
        var sampleRate = audioContext.sampleRate;
        var bufferLength = sampleRate * 2; // 2 seconds of audio
        
        // White noise buffer
        whiteNoiseBuffer = audioContext.createBuffer(1, bufferLength, sampleRate);
        var whiteOutput = whiteNoiseBuffer.getChannelData(0);
        for (var i = 0; i < bufferLength; i++) {
            whiteOutput[i] = Math.random() * 2 - 1;
        }
        
        // Brown noise buffer (filtered)
        brownNoiseBuffer = audioContext.createBuffer(1, bufferLength, sampleRate);
        var brownOutput = brownNoiseBuffer.getChannelData(0);
        var lastOut = 0.0;
        for (var i = 0; i < bufferLength; i++) {
            var white = Math.random() * 2 - 1;
            brownOutput[i] = (lastOut + (0.02 * white)) / 1.02;
            lastOut = brownOutput[i];
            brownOutput[i] *= 3.5; // Amplify
            brownOutput[i] = Math.max(-1, Math.min(1, brownOutput[i])); // Clamp
        }
    }
    
    /**
     * Start ambient background sounds
     */
    function startAmbientSounds() {
        // Traffic hum (brown noise filtered to low frequencies)
        createTrafficHum();
        
        // City buzz (white noise filtered to mid frequencies)  
        createCityBuzz();
    }
    
    /**
     * Create traffic hum ambient sound
     */
    function createTrafficHum() {
        if (!brownNoiseBuffer) return;
        
        var source = audioContext.createBufferSource();
        source.buffer = brownNoiseBuffer;
        source.loop = true;
        
        // Low-pass filter for traffic hum (100-200Hz)
        var filter = audioContext.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 200;
        filter.Q.value = 1;
        
        source.connect(filter);
        filter.connect(trafficGain);
        source.start(0);
        
        trafficOscillator = source;
    }
    
    /**
     * Create city buzz ambient sound
     */
    function createCityBuzz() {
        if (!whiteNoiseBuffer) return;
        
        var source = audioContext.createBufferSource();
        source.buffer = whiteNoiseBuffer;
        source.loop = true;
        
        // Band-pass filter for city buzz (mid frequencies)
        var filter = audioContext.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1000;
        filter.Q.value = 0.5;
        
        source.connect(filter);
        filter.connect(cityBuzzGain);
        source.start(0);
        
        cityBuzzOscillator = source;
    }
    
    /**
     * Play a sound effect
     */
    function playSound(soundId) {
        if (!initialized || !audioContext || muted) {
            return;
        }
        
        if (audioContext.state === 'suspended') {
            resumeAudioContext();
            return;
        }
        
        var config = SOUND_EFFECTS[soundId];
        if (!config) {
            console.warn('CityAudio: Unknown sound effect:', soundId);
            return;
        }
        
        try {
            switch (soundId) {
                case 'honk':
                    playToneEffect(config.freq, config.duration, config.type);
                    break;
                case 'siren':
                    playSirenEffect(config.freq, config.duration);
                    break;
                case 'ding':
                    playToneEffect(config.freq, config.duration, config.type, 0.3);
                    break;
                case 'construction':
                    playNoiseEffect(config.duration);
                    break;
                default:
                    console.warn('CityAudio: Unhandled sound effect:', soundId);
            }
        } catch (error) {
            console.error('CityAudio: Error playing sound effect:', error);
        }
    }
    
    /**
     * Play a simple tone effect
     */
    function playToneEffect(frequency, duration, type, gainValue) {
        var oscillator = audioContext.createOscillator();
        var gain = audioContext.createGain();
        
        oscillator.type = type || 'sine';
        oscillator.frequency.value = frequency;
        
        gain.gain.value = gainValue || 0.2;
        gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.connect(gain);
        gain.connect(masterGain);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
    }
    
    /**
     * Play alternating siren effect
     */
    function playSirenEffect(frequencies, duration) {
        var oscillator = audioContext.createOscillator();
        var gain = audioContext.createGain();
        
        oscillator.type = 'sine';
        oscillator.frequency.value = frequencies[0];
        
        gain.gain.value = 0.15;
        gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        // Alternate between frequencies
        var alternateTime = 0.1;
        var currentTime = audioContext.currentTime;
        var freqIndex = 0;
        
        while (currentTime < audioContext.currentTime + duration) {
            oscillator.frequency.setValueAtTime(frequencies[freqIndex % frequencies.length], currentTime);
            currentTime += alternateTime;
            freqIndex++;
        }
        
        oscillator.connect(gain);
        gain.connect(masterGain);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
    }
    
    /**
     * Play noise burst effect
     */
    function playNoiseEffect(duration) {
        if (!whiteNoiseBuffer) return;
        
        var source = audioContext.createBufferSource();
        var gain = audioContext.createGain();
        
        source.buffer = whiteNoiseBuffer;
        
        gain.gain.value = 0.1;
        gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        source.connect(gain);
        gain.connect(masterGain);
        
        source.start(audioContext.currentTime);
        source.stop(audioContext.currentTime + duration);
    }
    
    /**
     * Set muted state
     */
    function setMuted(isMuted) {
        muted = isMuted;
        if (masterGain) {
            masterGain.gain.value = muted ? 0 : volume;
        }
        console.log('CityAudio: Muted:', muted);
    }
    
    /**
     * Set master volume
     */
    function setVolume(vol) {
        volume = Math.max(0, Math.min(1, vol));
        if (masterGain && !muted) {
            masterGain.gain.value = volume;
        }
        console.log('CityAudio: Volume set to:', volume);
    }
    
    /**
     * Set day/night mode for ambient volume
     */
    function setTimeOfDay(nightMode) {
        isNight = nightMode;
        if (trafficGain) {
            var trafficVolume = isNight ? 0.04 : 0.1; // 60% reduction at night
            trafficGain.gain.value = trafficVolume;
        }
        console.log('CityAudio: Time of day set to:', isNight ? 'night' : 'day');
    }
    
    /**
     * Stop all sounds
     */
    function stopAll() {
        if (trafficOscillator) {
            try {
                trafficOscillator.stop();
                trafficOscillator = null;
            } catch (error) {
                console.warn('CityAudio: Error stopping traffic oscillator:', error);
            }
        }
        
        if (cityBuzzOscillator) {
            try {
                cityBuzzOscillator.stop();
                cityBuzzOscillator = null;
            } catch (error) {
                console.warn('CityAudio: Error stopping city buzz oscillator:', error);
            }
        }
        
        console.log('CityAudio: All sounds stopped');
    }
    
    /**
     * Resume AudioContext after user interaction
     */
    function resumeAudioContext() {
        if (audioContext && audioContext.state === 'suspended') {
            audioContext.resume().then(function() {
                console.log('CityAudio: AudioContext resumed');
                if (!initialized) {
                    initAudio();
                }
            });
        }
    }
    
    /**
     * Cleanup audio system
     */
    function cleanup() {
        stopAll();
        
        if (audioContext) {
            audioContext.close();
            audioContext = null;
        }
        
        initialized = false;
        console.log('CityAudio: Audio system cleaned up');
    }
    
    // Auto-initialize on first user interaction
    function setupAutoInit() {
        var events = ['click', 'touchstart', 'keydown'];
        var autoInit = function() {
            if (!initialized && audioContext && audioContext.state === 'suspended') {
                resumeAudioContext();
            } else if (!audioContext) {
                initAudio();
            }
            
            // Remove event listeners after first interaction
            events.forEach(function(event) {
                document.removeEventListener(event, autoInit);
            });
        };
        
        events.forEach(function(event) {
            document.addEventListener(event, autoInit, { once: true, passive: true });
        });
    }
    
    // Setup auto-initialization when document is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupAutoInit);
    } else {
        setupAutoInit();
    }
    
    // Expose public API
    window.CityAudio = {
        init: initAudio,
        play: playSound,
        setMuted: setMuted,
        setVolume: setVolume,
        setTimeOfDay: setTimeOfDay,
        stopAll: stopAll,
        cleanup: cleanup,
        // Additional utilities
        isInitialized: function() { return initialized; },
        isMuted: function() { return muted; },
        getVolume: function() { return volume; }
    };
    
})();