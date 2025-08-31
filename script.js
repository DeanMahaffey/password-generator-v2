// Get all the DOM elements we need to interact with
const resultEl = document.getElementById('result');
const lengthEl = document.getElementById('length');
const lengthValueEl = document.getElementById('length-value');
const uppercaseEl = document.getElementById('uppercase');
const lowercaseEl = document.getElementById('lowercase');
const numbersEl = document.getElementById('numbers');
const symbolsEl = document.getElementById('symbols');
const generateEl = document.getElementById('generate');
const clipboardEl = document.getElementById('clipboard');
const passwordHistoryEl = document.getElementById('password-history');
const strengthTextEl = document.getElementById('strength-text');
const strengthBarEl = document.getElementById('strength-bar');
const clearHistoryBtn = document.getElementById('clear-history');

// Generator type toggles
const passphraseToggle = document.getElementById('passphrase-toggle');
const memorableToggle = document.getElementById('memorable-toggle');
const passwordOptions = document.getElementById('password-options');
const passphraseOptions = document.getElementById('passphrase-options');
const memorableOptions = document.getElementById('memorable-options');
const strengthContainer = document.querySelector('.strength-container');

// New elements for custom characters
const customCharsCheckbox = document.getElementById('custom-chars-checkbox');
const customCharsInput = document.getElementById('custom-chars');
const customInputContainer = document.querySelector('.custom-input');

// Passphrase options
const wordCountEl = document.getElementById('word-count');
const wordCountValueEl = document.getElementById('word-count-value');
const separatorEl = document.getElementById('separator');
const capitalizeEl = document.getElementById('capitalize');

// Memorable options
const memorableSeparatorEl = document.getElementById('memorable-separator');
const memorableCapitalizeEl = document.getElementById('memorable-capitalize');

// New element for copy confirmation message
const copyConfirmEl = document.getElementById('copy-confirm');

// An array to store the last 3 generated passwords
let passwordHistory = [];
// This will now be loaded dynamically
let wordList = [];

/**
 * Loads the word list from the external JSON file.
 */
async function loadWordList() {
  try {
    const response = await fetch('wordlist.json');
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    wordList = data.words;
  } catch (e) {
    console.error("Could not load word list. Please ensure 'wordlist.json' is in the same directory and you are running a local server (e.g., Live Server in VS Code).", e);
    wordList = []; // Ensure list is empty if fetch fails
  }
}

/**
 * Generates a random lowercase letter (a-z).
 * @returns {string} A random lowercase letter.
 */
function getRandomLower() {
    return String.fromCharCode(Math.floor(Math.random() * 26) + 97);
}

/**
 * Generates a random uppercase letter (A-Z).
 * @returns {string} A random uppercase letter.
 */
function getRandomUpper() {
    return String.fromCharCode(Math.floor(Math.random() * 26) + 65);
}

/**
 * Generates a random number (0-9).
 * @returns {string} A random number as a string.
 */
function getRandomNumber() {
    return String.fromCharCode(Math.floor(Math.random() * 10) + 48);
}

/**
 * Generates a random symbol from a pre-defined string.
 * @returns {string} A random symbol.
 */
function getRandomSymbol() {
    const symbols = '!@#$%^&*(){}[]=<>/,.';
    return symbols[Math.floor(Math.random() * symbols.length)];
}

/**
 * Generates a random character from the custom input field.
 * @returns {string} A random custom character.
 */
function getRandomCustom() {
    const customChars = customCharsInput.value;
    if (customChars.length > 0) {
        return customChars[Math.floor(Math.random() * customChars.length)];
    }
    return '';
}

/**
 * Saves the password history array to localStorage.
 */
function saveHistory() {
    localStorage.setItem('passwordHistory', JSON.stringify(passwordHistory));
}

/**
 * Loads the password history from localStorage and updates the UI.
 */
function loadHistory() {
    const savedHistory = localStorage.getItem('passwordHistory');
    if (savedHistory) {
        try {
            passwordHistory = JSON.parse(savedHistory);
            updateHistoryDisplay();
        } catch (e) {
            console.error("Failed to parse password history from localStorage", e);
            passwordHistory = [];
        }
    }
}

/**
 * Clears the password history from the array and localStorage.
 */
function clearHistory() {
    passwordHistory = [];
    localStorage.removeItem('passwordHistory');
    updateHistoryDisplay();
}

/**
 * Updates the password history array and displays it in the UI.
 * It stores only the last 3 passwords.
 * @param {string} newPassword The newly generated password.
 */
function updateHistory(newPassword) {
    // Add the new password to the beginning of the array
    passwordHistory.unshift(newPassword);

    // Keep only the last 3 passwords in the history
    if (passwordHistory.length > 3) {
        passwordHistory = passwordHistory.slice(0, 3);
    }
    
    // Save the updated history to localStorage
    saveHistory();

    // Update the UI
    updateHistoryDisplay();
}

/**
 * Renders the password history from the passwordHistory array to the UI.
 */
function updateHistoryDisplay() {
    // Clear the current history display
    passwordHistoryEl.innerHTML = '';

    // Loop through the history and create list items with copy buttons
    passwordHistory.forEach(pw => {
        const listItem = document.createElement('li');
        listItem.className = 'history-item';
        // The innerHTML includes the copy button and a data attribute to hold the password
        listItem.innerHTML = `
            <span class="history-password">${pw}</span>
            <button class="btn copy-history-btn" data-password="${pw}">
                <i class="fas fa-clipboard"></i>
            </button>
        `;
        passwordHistoryEl.appendChild(listItem);
    });
}

/**
 * Calculates password entropy in bits.
 * @param {number} length The password length.
 * @param {number} poolSize The size of the character pool.
 * @returns {number} The entropy in bits.
 */
function calculateEntropy(length, poolSize) {
    if (poolSize === 0) {
        return 0;
    }
    return length * Math.log2(poolSize);
}

/**
 * Checks the strength of the generated password and updates the UI.
 * @param {string} password The generated password.
 */
function checkStrength(password) {
    if (passphraseToggle.checked || memorableToggle.checked) {
        strengthContainer.classList.add('hidden');
        return;
    }
    
    strengthContainer.classList.remove('hidden');

    let entropy = 0;
    const length = password.length;
    let poolSize = 0;
    if (lowercaseEl.checked) poolSize += 26;
    if (uppercaseEl.checked) poolSize += 26;
    if (numbersEl.checked) poolSize += 10;
    if (symbolsEl.checked) poolSize += 21;
    if (customCharsCheckbox.checked && customCharsInput.value.length > 0) {
        const uniqueCustom = new Set(customCharsInput.value.split(''));
        poolSize += uniqueCustom.size;
    }
    entropy = calculateEntropy(length, poolSize);

    const entropyText = `${entropy.toFixed(2)} bits`;

    // Adjusted entropy thresholds for a more accurate strength rating
    if (entropy < 60) {
        strengthTextEl.innerText = `Weak (${entropyText})`;
        strengthBarEl.style.width = "25%";
        strengthBarEl.style.backgroundColor = "#ff4c4c";
    } else if (entropy < 100) {
        strengthTextEl.innerText = `Medium (${entropyText})`;
        strengthBarEl.style.width = "50%";
        strengthBarEl.style.backgroundColor = "#ffc107";
    } else if (entropy < 128) {
        strengthTextEl.innerText = `Strong (${entropyText})`;
        strengthBarEl.style.width = "75%";
        strengthBarEl.style.backgroundColor = "#4EAE47";
    } else {
        strengthTextEl.innerText = `Very Strong (${entropyText})`;
        strengthBarEl.style.width = "100%";
        strengthBarEl.style.backgroundColor = "#4EAE47";
    }
}

/**
 * Generates a random passphrase based on user options.
 * @returns {string} The generated passphrase.
 */
function generatePassphrase() {
    const wordCount = +wordCountEl.value;
    const separator = separatorEl.value;
    const capitalize = capitalizeEl.checked;
    
    let passphrase = [];
    for (let i = 0; i < wordCount; i++) {
        let randomWord = wordList[Math.floor(Math.random() * wordList.length)];
        if (capitalize) {
            randomWord = randomWord.charAt(0).toUpperCase() + randomWord.slice(1);
        }
        passphrase.push(randomWord);
    }

    return passphrase.join(separator);
}

/**
 * Generates a memorable password by combining two words, two numbers, and two symbols.
 * @returns {string} The generated memorable password.
 */
function generateMemorablePassword() {
    const separator = memorableSeparatorEl.value;
    const capitalize = memorableCapitalizeEl.checked;
    
    let word1 = wordList[Math.floor(Math.random() * wordList.length)];
    let word2 = wordList[Math.floor(Math.random() * wordList.length)];

    if (capitalize) {
        word1 = word1.charAt(0).toUpperCase() + word1.slice(1);
        word2 = word2.charAt(0).toUpperCase() + word2.slice(1);
    }

    const number1 = getRandomNumber();
    const number2 = getRandomNumber();
    const symbol1 = getRandomSymbol();
    const symbol2 = getRandomSymbol();

    return `${word1}${separator}${word2}${number1}${symbol1}${number2}${symbol2}`;
}

// Add event listeners to the sliders to update the displayed value
lengthEl.addEventListener('input', (event) => {
    lengthValueEl.innerText = event.target.value;
});

wordCountEl.addEventListener('input', (event) => {
    wordCountValueEl.innerText = event.target.value;
});

// Add event listeners to the checkboxes to update custom input visibility
customCharsCheckbox.addEventListener('change', () => {
    if (customCharsCheckbox.checked) {
        customInputContainer.classList.add('visible');
    } else {
        customInputContainer.classList.remove('visible');
    }
});

// Add event listeners to toggle between password, passphrase, and memorable
passphraseToggle.addEventListener('change', () => {
    if (passphraseToggle.checked) {
        memorableToggle.checked = false;
        passwordOptions.classList.add('hidden');
        memorableOptions.classList.add('hidden');
        passphraseOptions.classList.remove('hidden');
    } else {
        passwordOptions.classList.remove('hidden');
        passphraseOptions.classList.add('hidden');
        memorableOptions.classList.add('hidden');
    }
    resultEl.innerText = '';
    strengthTextEl.innerText = '';
    strengthBarEl.style.width = '0%';
    checkStrength('');
});
memorableToggle.addEventListener('change', () => {
    if (memorableToggle.checked) {
        passphraseToggle.checked = false;
        passwordOptions.classList.add('hidden');
        passphraseOptions.classList.add('hidden');
        memorableOptions.classList.remove('hidden');
    } else {
        passwordOptions.classList.remove('hidden');
        passphraseOptions.classList.add('hidden');
        memorableOptions.classList.add('hidden');
    }
    resultEl.innerText = '';
    strengthTextEl.innerText = '';
    strengthBarEl.style.width = '0%';
    checkStrength('');
});


// Add an event listener to the "Generate" button
generateEl.addEventListener('click', () => {
    if (wordList.length === 0) {
        // If the word list is not yet loaded, prompt the user and exit.
        alert("Word list is still loading. Please wait a moment and try again.");
        return;
    }

    let newPassword;
    if (passphraseToggle.checked) {
        newPassword = generatePassphrase();
    } else if (memorableToggle.checked) {
        newPassword = generateMemorablePassword();
    } else {
        const length = +lengthEl.value;
        const hasLower = lowercaseEl.checked;
        const hasUpper = uppercaseEl.checked;
        const hasNumber = numbersEl.checked;
        const hasSymbol = symbolsEl.checked;
        const hasCustom = customCharsCheckbox.checked && customCharsInput.value.length > 0;

        if (!hasLower && !hasUpper && !hasNumber && !hasSymbol && !hasCustom) {
            resultEl.innerText = '';
            strengthTextEl.innerText = '';
            strengthBarEl.style.width = '0%';
            return;
        }
        newPassword = generatePassword(hasLower, hasUpper, hasNumber, hasSymbol, hasCustom, length);
    }
    
    resultEl.innerText = newPassword;
    checkStrength(newPassword);
    updateHistory(newPassword);
});


// Add a single event listener to the parent element for all copy buttons
passwordHistoryEl.addEventListener('click', (event) => {
    const target = event.target;
    const copyButton = target.closest('.copy-history-btn');
    if (copyButton) {
        const passwordToCopy = copyButton.dataset.password;
        copyToClipboard(passwordToCopy);
    }
});

// Add an event listener to the new "Clear History" button
clearHistoryBtn.addEventListener('click', () => {
    const confirmed = window.confirm("Are you sure you want to clear your password history? It will not be recoverable.");
    if (confirmed) {
        clearHistory();
    }
});

/**
 * Copies the provided text to the user's clipboard using the modern Clipboard API.
 * Provides a fallback for older browsers.
 * @param {string} text The text to copy.
 */
function copyToClipboard(text) {
    if (!text) {
        return;
    }

    // Try to use the modern Clipboard API first
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
            .then(() => {
                showCopyConfirmation();
            })
            .catch(err => {
                // If the Clipboard API fails for any reason, use the old execCommand method as a fallback
                console.error('Could not copy text using Clipboard API. Falling back to execCommand.', err);
                fallbackCopyToClipboard(text);
            });
    } else {
        // Fallback for browsers that do not support the Clipboard API
        fallbackCopyToClipboard(text);
    }
}

/**
 * Fallback method for browsers that do not support the Clipboard API.
 * @param {string} text The text to copy.
 */
function fallbackCopyToClipboard(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    textarea.remove();
    showCopyConfirmation();
}

/**
 * Shows the copy confirmation message for a short period.
 */
function showCopyConfirmation() {
    copyConfirmEl.classList.add('show');
    setTimeout(() => {
        copyConfirmEl.classList.remove('show');
    }, 2000);
}

clipboardEl.addEventListener('click', () => {
    const password = resultEl.innerText;
    copyToClipboard(password);
});

function generatePassword(lower, upper, number, symbol, custom, length) {
    const typesToInclude = [];
    if (lower) typesToInclude.push(getRandomLower);
    if (upper) typesToInclude.push(getRandomUpper);
    if (number) typesToInclude.push(getRandomNumber);
    if (symbol) typesToInclude.push(getRandomSymbol);
    if (custom && customCharsInput.value.length > 0) typesToInclude.push(getRandomCustom);

    if (typesToInclude.length === 0) {
        return '';
    }

    let passwordArray = [];

    // Ensure at least one of each selected type is present
    for (const func of typesToInclude) {
        passwordArray.push(func());
    }

    // Fill the rest of the password length with a random mix of all selected types
    for (let i = typesToInclude.length; i < length; i++) {
        const randomFuncIndex = Math.floor(Math.random() * typesToInclude.length);
        passwordArray.push(typesToInclude[randomFuncIndex]());
    }

    // Shuffle the generated password to ensure character order is random
    for (let i = passwordArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [passwordArray[i], passwordArray[j]] = [passwordArray[j], passwordArray[i]];
    }

    return passwordArray.join('');
}

// Load history and word list when the page first loads
document.addEventListener('DOMContentLoaded', async () => {
  await loadWordList();
  loadHistory();
});