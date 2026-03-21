/**
 * Office City Sky System
 * Handles day/night cycle synced to real time
 * IIFE - accessed via window.CitySky
 */
(function() {
  'use strict';

  var THREE = window.THREE;
  var currentPhase = 'morning';
  var nightOverride = false;
  var updateInterval = null;
  var stars = null;

  // Time phase definitions
  var TIME_PHASES = {
    morning: {
      hours: [6, 12],
      skyTop: '#87CEEB',
      skyBot: '#E0F0FF',
      sunColor: 0xFFE8CC,
      sunIntensity: 1.5,
      ambientIntensity: 0.5,
      fogColor: 0xC0D8E8
    },
    afternoon: {
      hours: [12, 18],
      skyTop: '#4A90D9',
      skyBot: '#87CEEB',
      sunColor: 0xFFFFE0,
      sunIntensity: 2.0,
      ambientIntensity: 0.5,
      fogColor: 0x8AB8D8
    },
    evening: {
      hours: [18, 22],
      skyTop: '#FF6B35',
      skyBot: '#FFB84D',
      sunColor: 0xFF8844,
      sunIntensity: 1.0,
      ambientIntensity: 0.3,
      fogColor: 0x884422
    },
    night: {
      hours: [22, 6],
      skyTop: '#0A0A2E',
      skyBot: '#1A1A4E',
      sunColor: 0x334466,
      sunIntensity: 0.15,
      ambientIntensity: 0.08,
      fogColor: 0x0A0A1E
    }
  };

  /**
   * Initializes the day/night cycle
   */
  function initDayNightCycle() {
    if (!window.cityApp || !window.cityApp.scene) {
      console.error('CitySky: cityApp.scene not ready');
      return;
    }

    try {
      // Set initial lighting based on current time
      currentPhase = getCurrentTimePhase();
      updateLighting(currentPhase);
      
      // Start update interval (every 60 seconds)
      if (updateInterval) {
        clearInterval(updateInterval);
      }
      
      updateInterval = setInterval(function() {
        if (!nightOverride) {
          var newPhase = getCurrentTimePhase();
          if (newPhase !== currentPhase) {
            currentPhase = newPhase;
            updateLighting(currentPhase);
          }
        }
      }, 60000); // Update every minute

      console.log('🌅 Day/night cycle initialized. Current phase:', currentPhase);
    } catch (error) {
      console.error('CitySky: Error initializing day/night cycle:', error);
    }
  }

  /**
   * Gets the current time phase based on real time
   */
  function getCurrentTimePhase() {
    try {
      var now = new Date();
      var hour = now.getHours();
      
      // Detect user timezone or default to Europe/Paris
      var timeZone = 'Europe/Paris';
      try {
        timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      } catch (e) {
        console.warn('CitySky: Could not detect timezone, using Europe/Paris');
      }

      // Get hour in the detected/default timezone
      var localTime = new Date(now.toLocaleString("en-US", {timeZone: timeZone}));
      hour = localTime.getHours();
      
      return getPhaseForHour(hour);
    } catch (error) {
      console.error('CitySky: Error getting time phase:', error);
      return 'morning'; // Safe default
    }
  }

  /**
   * Maps an hour (0-23) to a time phase
   */
  function getPhaseForHour(hour) {
    if (hour >= 6 && hour < 12) {
      return 'morning';
    } else if (hour >= 12 && hour < 18) {
      return 'afternoon';
    } else if (hour >= 18 && hour < 22) {
      return 'evening';
    } else {
      return 'night';
    }
  }

  /**
   * Updates lighting and sky for the specified phase
   */
  function updateLighting(phase) {
    if (!window.cityApp || !THREE) {
      return;
    }

    try {
      var phaseConfig = TIME_PHASES[phase];
      if (!phaseConfig) {
        console.warn('CitySky: Unknown phase:', phase);
        return;
      }

      var scene = window.cityApp.scene;
      
      // Update sun light
      if (window.cityApp.sunLight) {
        window.cityApp.sunLight.color.setHex(phaseConfig.sunColor);
        window.cityApp.sunLight.intensity = phaseConfig.sunIntensity;
      }

      // Update ambient light
      if (window.cityApp.ambientLight) {
        window.cityApp.ambientLight.intensity = phaseConfig.ambientIntensity;
      }

      // Update hemisphere light
      if (window.cityApp.hemiLight) {
        window.cityApp.hemiLight.intensity = phaseConfig.ambientIntensity;
        window.cityApp.hemiLight.color.setStyle(phaseConfig.skyTop);
      }

      // Update scene background
      updateSkyBackground(phaseConfig);

      // Update fog
      if (scene.fog) {
        scene.fog.color.setHex(phaseConfig.fogColor);
      }

      // Handle street lights
      var isNight = (phase === 'night' || phase === 'evening');
      activateStreetLights(isNight);

      // Handle building window glow
      addBuildingWindowGlow(isNight);

      // Handle stars
      if (phase === 'night') {
        addStars();
      } else {
        removeStars();
      }

      console.log('🌅 Lighting updated for phase:', phase);
    } catch (error) {
      console.error('CitySky: Error updating lighting:', error);
    }
  }

  /**
   * Updates the sky background with a gradient
   */
  function updateSkyBackground(phaseConfig) {
    if (!window.cityApp || !window.cityApp.scene) {
      return;
    }

    try {
      // Create canvas for gradient texture
      var canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      var ctx = canvas.getContext('2d');

      // Create gradient
      var gradient = ctx.createLinearGradient(0, 0, 0, 512);
      gradient.addColorStop(0, phaseConfig.skyTop);
      gradient.addColorStop(1, phaseConfig.skyBot);

      // Fill canvas
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 512, 512);

      // Create texture and apply to scene
      var texture = new THREE.CanvasTexture(canvas);
      window.cityApp.scene.background = texture;
    } catch (error) {
      console.error('CitySky: Error updating sky background:', error);
    }
  }

  /**
   * Toggles night mode override
   */
  function toggleNightOverride() {
    nightOverride = !nightOverride;
    
    if (nightOverride) {
      updateLighting('night');
      console.log('🌙 Night mode override enabled');
    } else {
      currentPhase = getCurrentTimePhase();
      updateLighting(currentPhase);
      console.log('☀️ Night mode override disabled, returning to auto cycle');
    }
  }

  /**
   * Activates or deactivates street lights
   */
  function activateStreetLights(isNight) {
    if (!window.cityApp || !window.cityApp.scene) {
      return;
    }

    try {
      var targetIntensity = isNight ? 3.0 : 0.0;
      var scene = window.cityApp.scene;
      
      // Look for street lights in the scene
      scene.traverse(function(child) {
        // Check for street lamp point lights (created in city-world.js)
        if (child instanceof THREE.PointLight) {
          // Check if it's a street lamp by position and color
          if (child.color.getHex() === 0xffffaa && child.position.y > 4 && child.position.y < 6) {
            child.intensity = targetIntensity;
          }
        }
        
        // Also check for meshes with userData.type === 'streetlight' if they exist
        if (child.userData && child.userData.type === 'streetlight') {
          // Find any point lights attached to this mesh
          child.traverse(function(lightChild) {
            if (lightChild instanceof THREE.PointLight) {
              lightChild.intensity = targetIntensity;
            }
          });
        }
      });
    } catch (error) {
      console.error('CitySky: Error activating street lights:', error);
    }
  }

  /**
   * Adds building window glow effect at night
   */
  function addBuildingWindowGlow(isNight) {
    if (!window.cityApp || !window.cityApp.scene) {
      return;
    }

    try {
      var targetIntensity = isNight ? 0.8 : 0.2;
      var scene = window.cityApp.scene;

      // Look for building materials with emissive properties
      scene.traverse(function(child) {
        if (child.isMesh && child.material) {
          var material = child.material;
          
          // Check if material has emissive properties
          if (material.emissive !== undefined) {
            // Only affect materials that have some emissive color set
            if (material.emissive.r > 0 || material.emissive.g > 0 || material.emissive.b > 0) {
              material.emissiveIntensity = targetIntensity;
            }
          }
          
          // Handle materials with emissiveIntensity but no emissive color
          if (material.emissiveIntensity !== undefined && !material.emissive.equals(new THREE.Color(0x000000))) {
            material.emissiveIntensity = targetIntensity;
          }
        }
      });
    } catch (error) {
      console.error('CitySky: Error updating building window glow:', error);
    }
  }

  /**
   * Adds stars at night
   */
  function addStars() {
    if (!window.cityApp || !window.cityApp.scene || stars) {
      return; // Stars already exist or scene not ready
    }

    try {
      var starCount = 1000;
      var starPositions = new Float32Array(starCount * 3);
      
      // Generate random star positions on a large sphere
      for (var i = 0; i < starCount; i++) {
        var radius = 300;
        var phi = Math.random() * Math.PI * 2;
        var theta = Math.random() * Math.PI;
        
        var x = radius * Math.sin(theta) * Math.cos(phi);
        var y = Math.abs(radius * Math.cos(theta)); // Keep stars above horizon
        var z = radius * Math.sin(theta) * Math.sin(phi);
        
        starPositions[i * 3] = x;
        starPositions[i * 3 + 1] = y;
        starPositions[i * 3 + 2] = z;
      }
      
      var starGeometry = new THREE.BufferGeometry();
      starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      
      var starMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 2,
        sizeAttenuation: false
      });
      
      stars = new THREE.Points(starGeometry, starMaterial);
      window.cityApp.scene.add(stars);
    } catch (error) {
      console.error('CitySky: Error adding stars:', error);
    }
  }

  /**
   * Removes stars during day
   */
  function removeStars() {
    if (!window.cityApp || !window.cityApp.scene || !stars) {
      return;
    }

    try {
      window.cityApp.scene.remove(stars);
      stars = null;
    } catch (error) {
      console.error('CitySky: Error removing stars:', error);
    }
  }

  /**
   * Cleanup function
   */
  function cleanup() {
    if (updateInterval) {
      clearInterval(updateInterval);
      updateInterval = null;
    }
    removeStars();
  }

  // Handle page unload
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', cleanup);
  }

  // Expose public API
  window.CitySky = {
    init: initDayNightCycle,
    toggleNight: toggleNightOverride,
    getPhase: getCurrentTimePhase,
    TIME_PHASES: TIME_PHASES
  };

})();