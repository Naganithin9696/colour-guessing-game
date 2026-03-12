// === Setup Audio Context for procedural sound effects ===
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new AudioContext();
    }
}

// Play a short beep/bloop using an Oscillator
function playTone(freq, type, duration) {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

function playCorrectSound() {
    initAudio();
    // Play a happy major third interval arpeggio
    playTone(440, 'sine', 0.1); // A4
    setTimeout(() => playTone(554.37, 'sine', 0.2), 100); // C#5
    setTimeout(() => playTone(659.25, 'sine', 0.3), 200); // E5
}

function playWrongSound() {
    initAudio();
    // Play a low "buzz" tone
    playTone(150, 'sawtooth', 0.3);
}

// === Game Logic ===

const colorBoxes = document.querySelectorAll('.color-box');
const targetColorDisplay = document.getElementById('target-color');
const scoreDisplay = document.getElementById('score');
const statusMessage = document.getElementById('game-status');
const newColorBtn = document.getElementById('new-color-btn');

let targetColor = "";
let score = 0;
let isRoundActive = true;

// Helper to generate a random 6-digit Hex color
function generateRandomHex() {
    const chars = '0123456789ABCDEF';
    let hex = '#';
    for (let i = 0; i < 6; i++) {
        hex += chars[Math.floor(Math.random() * 16)];
    }
    return hex;
}

// Start a new round
function startNextRound() {
    isRoundActive = true;
    
    // Clear status
    statusMessage.textContent = "Let's Play!";
    statusMessage.className = "status-message";

    // Generate colors
    targetColor = generateRandomHex();
    const colors = [targetColor];
    
    // Fill the remaining 3 slots with random colors
    while (colors.length < 4) {
        const newColor = generateRandomHex();
        // Prevent duplicate colors in the options
        if (!colors.includes(newColor)) {
            colors.push(newColor);
        }
    }
    
    // Shuffle the colors array Randomly
    colors.sort(() => Math.random() - 0.5);

    // Update UI
    targetColorDisplay.textContent = targetColor;
    
    colorBoxes.forEach((box, index) => {
        const color = colors[index];
        box.style.backgroundColor = color;
        box.dataset.color = color; // Store the exact hex for comparison! Important!
        
        // Remove old animations if present
        box.classList.remove('wrong-shake');
    });
}

// Handle box click
function handleBoxClick(e) {
    if (!isRoundActive) return; // Prevent clicking while transitioning
    
    const clickedBox = e.target;
    const clickedColor = clickedBox.dataset.color;
    
    // Lazy AudioContext initialization on first user interaction
    initAudio();
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    if (clickedColor === targetColor) {
        // CORRECT GUESS
        isRoundActive = false; // block further clicks until next round
        score++;
        scoreDisplay.textContent = score;
        
        statusMessage.textContent = "Correct!";
        statusMessage.className = "status-message status-correct";
        
        playCorrectSound();
        
        // Trigger Canvas Confetti
        if (window.confetti) {
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#fff000', '#3b82f6', '#06b6d4', '#10b981', '#ec4899']
            });
        }
        
        // Automatically start next round after short delay
        setTimeout(() => {
            startNextRound();
        }, 1500);

    } else {
        // WRONG GUESS
        statusMessage.textContent = "Try Again!";
        statusMessage.className = "status-message status-wrong";
        
        playWrongSound();
        
        // Add shake animation
        clickedBox.classList.remove('wrong-shake');
        // Force reflow to restart animation
        void clickedBox.offsetWidth;
        clickedBox.classList.add('wrong-shake');
        
        // After a moment drop out the wrong message and reset it to default Let's Play
        setTimeout(() => {
            if(isRoundActive) {
                statusMessage.className = "status-message";
                statusMessage.textContent = "Let's Play!";
            }
        }, 800);
    }
}

// Event Listeners
colorBoxes.forEach(box => {
    box.addEventListener('click', handleBoxClick);
});

newColorBtn.addEventListener('click', () => {
    initAudio();
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    
    // Generate a fresh round immediately, score stays the same
    startNextRound();
});

// Initialize the very first round on page load
window.addEventListener('DOMContentLoaded', () => {
    startNextRound();
});
