/**
 * Office City Weather System
 * Handles dynamic weather effects for the 3D city environment
 * This is an IIFE (Immediately Invoked Function Expression) for browser compatibility
 */
(function() {
    'use strict';
    
    var WEATHER_TYPES = {
        clear:  { id: 'clear',  label: 'Clear Sky',  icon: '☀️' },
        cloudy: { id: 'cloudy', label: 'Overcast',  icon: '⛅' },
        rain:   { id: 'rain',   label: 'Rain',      icon: '🌧️' },
        snow:   { id: 'snow',   label: 'Snow',      icon: '❄️' },
        fog:    { id: 'fog',    label: 'Fog',       icon: '🌫️' }
    };
    
    var currentWeather = 'clear';
    var rainSystem = null;
    var snowSystem = null;
    var rainPositions = null;
    var snowPositions = null;
    var rainVelocity = null;
    var snowVelocity = null;
    var initialized = false;
    
    // Weather bounds for particle reset
    var BOUNDS = {
        x: { min: -30, max: 30 },
        y: { min: 20, max: 40 },
        z: { min: -30, max: 30 }
    };
    
    var RAIN_COUNT = 2000;
    var SNOW_COUNT = 1000;
    var RAIN_SPEED = 0.5;
    var SNOW_SPEED = 0.05;
    
    /**
     * Initialize the weather system
     */
    function initWeather() {
        if (!window.THREE) {
            console.error('CityWeather: THREE.js not loaded');
            return;
        }
        
        if (!window.cityApp || !window.cityApp.scene) {
            console.error('CityWeather: cityApp or scene not available');
            return;
        }
        
        try {
            createRainSystem();
            createSnowSystem();
            setWeather('clear'); // Start with clear weather
            initialized = true;
            console.log('CityWeather: Weather system initialized');
        } catch (error) {
            console.error('CityWeather: Failed to initialize weather system:', error);
        }
    }
    
    /**
     * Create rain particle system
     */
    function createRainSystem() {
        var geometry = new window.THREE.BufferGeometry();
        var positions = new Float32Array(RAIN_COUNT * 3);
        var velocities = new Float32Array(RAIN_COUNT * 3);
        
        // Initialize rain particles
        for (var i = 0; i < RAIN_COUNT; i++) {
            var i3 = i * 3;
            
            // Random positions within bounds
            positions[i3] = (Math.random() - 0.5) * 60;     // x
            positions[i3 + 1] = Math.random() * 20 + 20;    // y (20-40)
            positions[i3 + 2] = (Math.random() - 0.5) * 60; // z
            
            // Velocity (mostly downward)
            velocities[i3] = (Math.random() - 0.5) * 0.1;    // slight x drift
            velocities[i3 + 1] = -RAIN_SPEED;                 // downward
            velocities[i3 + 2] = (Math.random() - 0.5) * 0.1; // slight z drift
        }
        
        geometry.setAttribute('position', new window.THREE.BufferAttribute(positions, 3));
        
        var material = new window.THREE.PointsMaterial({
            color: 0x4488aa,
            size: 0.1,
            transparent: true,
            opacity: 0.6
        });
        
        rainSystem = new window.THREE.Points(geometry, material);
        rainSystem.visible = false;
        window.cityApp.scene.add(rainSystem);
        
        rainPositions = positions;
        rainVelocity = velocities;
    }
    
    /**
     * Create snow particle system
     */
    function createSnowSystem() {
        var geometry = new window.THREE.BufferGeometry();
        var positions = new Float32Array(SNOW_COUNT * 3);
        var velocities = new Float32Array(SNOW_COUNT * 3);
        
        // Initialize snow particles
        for (var i = 0; i < SNOW_COUNT; i++) {
            var i3 = i * 3;
            
            // Random positions within bounds
            positions[i3] = (Math.random() - 0.5) * 60;     // x
            positions[i3 + 1] = Math.random() * 20 + 20;    // y (20-40)
            positions[i3 + 2] = (Math.random() - 0.5) * 60; // z
            
            // Velocity (slow fall with horizontal drift)
            velocities[i3] = (Math.random() - 0.5) * 0.2;    // x drift
            velocities[i3 + 1] = -SNOW_SPEED;                 // slow downward
            velocities[i3 + 2] = (Math.random() - 0.5) * 0.2; // z drift
        }
        
        geometry.setAttribute('position', new window.THREE.BufferAttribute(positions, 3));
        
        var material = new window.THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.15,
            transparent: true,
            opacity: 0.8
        });
        
        snowSystem = new window.THREE.Points(geometry, material);
        snowSystem.visible = false;
        window.cityApp.scene.add(snowSystem);
        
        snowPositions = positions;
        snowVelocity = velocities;
    }
    
    /**
     * Set the current weather
     */
    function setWeather(weatherId) {
        if (!initialized) {
            console.warn('CityWeather: Weather system not initialized');
            return;
        }
        
        if (!WEATHER_TYPES[weatherId]) {
            console.warn('CityWeather: Invalid weather type:', weatherId);
            return;
        }
        
        currentWeather = weatherId;
        
        try {
            // Reset all effects first
            if (rainSystem) rainSystem.visible = false;
            if (snowSystem) snowSystem.visible = false;
            
            var scene = window.cityApp.scene;
            var ambientLight = window.cityApp.ambientLight;
            var originalAmbientIntensity = 0.4; // Assuming default ambient intensity
            
            switch (weatherId) {
                case 'clear':
                    // Normal lighting and fog
                    if (ambientLight) ambientLight.intensity = originalAmbientIntensity;
                    if (scene.fog) scene.fog.density = 0.008;
                    break;
                    
                case 'cloudy':
                    // Slightly darker ambient light, more fog
                    if (ambientLight) ambientLight.intensity = originalAmbientIntensity * 0.8;
                    if (scene.fog) scene.fog.density = 0.012;
                    break;
                    
                case 'rain':
                    // Show rain, darken ambient, increase fog
                    if (rainSystem) rainSystem.visible = true;
                    if (ambientLight) ambientLight.intensity = originalAmbientIntensity * 0.7;
                    if (scene.fog) scene.fog.density = 0.015;
                    break;
                    
                case 'snow':
                    // Show snow, moderate fog
                    if (snowSystem) snowSystem.visible = true;
                    if (ambientLight) ambientLight.intensity = originalAmbientIntensity * 0.9;
                    if (scene.fog) scene.fog.density = 0.02;
                    break;
                    
                case 'fog':
                    // Heavy fog, very dim ambient
                    if (ambientLight) ambientLight.intensity = originalAmbientIntensity * 0.3;
                    if (scene.fog) scene.fog.density = 0.04;
                    break;
            }
            
            // Notify UI if toast function exists
            if (window.showToast) {
                window.showToast('Weather changed to ' + WEATHER_TYPES[weatherId].label + ' ' + WEATHER_TYPES[weatherId].icon, 'info');
            }
            
        } catch (error) {
            console.error('CityWeather: Error setting weather:', error);
        }
    }
    
    /**
     * Update weather effects each frame
     */
    function updateWeather(deltaTime) {
        if (!initialized) return;
        
        try {
            var time = Date.now() * 0.001; // Time for sin wave effects
            
            // Update rain particles
            if (currentWeather === 'rain' && rainSystem && rainSystem.visible) {
                updateRainParticles(deltaTime);
            }
            
            // Update snow particles
            if (currentWeather === 'snow' && snowSystem && snowSystem.visible) {
                updateSnowParticles(deltaTime, time);
            }
            
        } catch (error) {
            console.error('CityWeather: Error updating weather:', error);
        }
    }
    
    /**
     * Update rain particle positions
     */
    function updateRainParticles(deltaTime) {
        for (var i = 0; i < RAIN_COUNT; i++) {
            var i3 = i * 3;
            
            // Update positions
            rainPositions[i3] += rainVelocity[i3] * deltaTime * 60;     // x
            rainPositions[i3 + 1] += rainVelocity[i3 + 1] * deltaTime * 60; // y
            rainPositions[i3 + 2] += rainVelocity[i3 + 2] * deltaTime * 60; // z
            
            // Reset particle if it hits the ground
            if (rainPositions[i3 + 1] < 0) {
                rainPositions[i3] = (Math.random() - 0.5) * 60;      // new x
                rainPositions[i3 + 1] = Math.random() * 20 + 20;     // new y (20-40)
                rainPositions[i3 + 2] = (Math.random() - 0.5) * 60;  // new z
            }
        }
        
        rainSystem.geometry.attributes.position.needsUpdate = true;
    }
    
    /**
     * Update snow particle positions with drift
     */
    function updateSnowParticles(deltaTime, time) {
        for (var i = 0; i < SNOW_COUNT; i++) {
            var i3 = i * 3;
            
            // Add sin wave horizontal drift
            var drift = Math.sin(time + i * 0.1) * 0.02;
            
            // Update positions
            snowPositions[i3] += (snowVelocity[i3] + drift) * deltaTime * 60;     // x with drift
            snowPositions[i3 + 1] += snowVelocity[i3 + 1] * deltaTime * 60;       // y
            snowPositions[i3 + 2] += snowVelocity[i3 + 2] * deltaTime * 60;       // z
            
            // Reset particle if it hits the ground
            if (snowPositions[i3 + 1] < 0) {
                snowPositions[i3] = (Math.random() - 0.5) * 60;      // new x
                snowPositions[i3 + 1] = Math.random() * 20 + 20;     // new y (20-40)
                snowPositions[i3 + 2] = (Math.random() - 0.5) * 60;  // new z
                
                // Reset velocity for variation
                snowVelocity[i3] = (Math.random() - 0.5) * 0.2;      // new x velocity
                snowVelocity[i3 + 2] = (Math.random() - 0.5) * 0.2;  // new z velocity
            }
        }
        
        snowSystem.geometry.attributes.position.needsUpdate = true;
    }
    
    /**
     * Get current weather
     */
    function getCurrentWeather() {
        return currentWeather;
    }
    
    /**
     * Get random weather
     */
    function getRandomWeather() {
        var weatherIds = Object.keys(WEATHER_TYPES);
        return weatherIds[Math.floor(Math.random() * weatherIds.length)];
    }
    
    /**
     * Cleanup weather system
     */
    function cleanup() {
        if (rainSystem) {
            window.cityApp.scene.remove(rainSystem);
            rainSystem.geometry.dispose();
            rainSystem.material.dispose();
            rainSystem = null;
        }
        
        if (snowSystem) {
            window.cityApp.scene.remove(snowSystem);
            snowSystem.geometry.dispose();
            snowSystem.material.dispose();
            snowSystem = null;
        }
        
        initialized = false;
        console.log('CityWeather: Weather system cleaned up');
    }
    
    // Expose public API
    window.CityWeather = {
        init: initWeather,
        setWeather: setWeather,
        update: updateWeather,
        getCurrentWeather: getCurrentWeather,
        getRandomWeather: getRandomWeather,
        cleanup: cleanup,
        WEATHER_TYPES: WEATHER_TYPES
    };
    
})();