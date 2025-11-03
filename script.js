// আপনার Firebase প্রোজেক্ট কনফিগারেশন
const firebaseConfig = {
    apiKey: "AIzaSyDwGzTPmFg-gjoYtNWNJM47p22NfBugYFA",
    authDomain: "mock-test-1eea6.firebaseapp.com",
    databaseURL: "https://mock-test-1eea6-default-rtdb.firebaseio.com",
    projectId: "mock-test-1eea6",
    storageBucket: "mock-test-1eea6.firebaseapp.com",
    messagingSenderId: "111849173136",
    appId: "1:111849173136:web:8b211f58d854119e88a815",
    measurementId: "G-5RLWPTP8YD"
};

// Firebase ইনিশিয়ালাইজ করুন
firebase.initializeApp(firebaseConfig);
const database = firebase.database(); // Realtime Database এর রেফারেন্স

// URL থেকে Quiz ID নেওয়ার জন্য কোড
const urlParams = new URLSearchParams(window.location.search);
const QUIZ_ID = urlParams.get('quiz'); // এটি URL থেকে 'quiz' প্যারামিটারটি নেবে

// --- গ্লোবাল ভেরিয়েবল ---
let questions = []; // এটি খালি থাকবে, Firebase থেকে লোড হবে
let currentQuestionIndex = 0;
let score = 0;
let correctCount = 0;
let wrongCount = 0;
let skippedCount = 0;
let selectedOption = null;
let questionTimerInterval;
const questionTimeLimit = 30;
let questionTimeLeft;
let userName = ''; // ব্যবহারকারীর নাম সংরক্ষণের জন্য ভেরিয়েবল
const passMarkPercentage = 60; // Changed to 60%

// DOM Elements
const splashScreen = document.getElementById('splashScreen');
const nameInputScreen = document.getElementById('nameInputScreen');
const userNameInput = document.getElementById('userNameInput');
const proceedToStartScreenButton = document.getElementById('proceedToStartScreenButton');
const nameInputMessage = document.getElementById('nameInputMessage');

const startScreen = document.getElementById('startScreen');
const startButton = document.getElementById('startButton');

const totalQuestionsInfo = document.getElementById('totalQuestionsInfo');
const fullMarksInfo = document.getElementById('fullMarksInfo');
const timeLimitInfo = document.getElementById('timeLimitInfo');

const quizScreen = document.getElementById('quizScreen');
const resultScreen = document.getElementById('resultScreen');

const resultSummary = document.getElementById('resultSummary');
const detailedAnswersContainer = document.getElementById('detailedAnswersContainer');

const scoreDisplayElem = document.getElementById('scoreDisplay');
const questionIndexDisplayElem = document.getElementById('questionIndexDisplay');

const questionTextBox = document.getElementById('questionTextBox');
const optionsContainer = document.getElementById('optionsContainer');
const feedbackMessage = document.getElementById('feedbackMessage');
const nextButton = document.getElementById('nextButton');
const skipButton = document.getElementById('skipButton');
const submitButton = document.getElementById('submitButton');

const questionTimerTextElem = document.getElementById('questionTimer');
const progressRingBar = document.querySelector('.progress-ring-bar');
const circumference = 2 * Math.PI * 35; // r=35 in style.css, but this must match
progressRingBar.style.strokeDasharray = circumference;
progressRingBar.style.strokeDashoffset = circumference;

const rankListElem = document.getElementById('rankList');

const showAllAnswersButton = document.getElementById('showAllAnswersButton');
const showCorrectAnswersButton = document.getElementById('showCorrectAnswersButton');
const showWrongAnswersButton = document.getElementById('showWrongAnswersButton');
const showSkippedQuestionsButton = document.getElementById('showSkippedQuestionsButton');
const backToResultsButton = document.getElementById('backToResultsButton'); // Back button
const detailedAnswersTitle = document.getElementById('detailedAnswersTitle');
const questionsList = document.getElementById('questionsList');


// --- নতুন স্প্ল্যাশ স্ক্রিন লজিক (Firebase সহ) ---
window.addEventListener('DOMContentLoaded', (event) => {
    if (QUIZ_ID) {
        // যদি Quiz ID থাকে, তবেই কুইজ লোড করার চেষ্টা করুন
        fetchQuizDataAndShowSplash();
    } else {
        // QUIZ_ID না থাকলে error message দেখান
        document.body.innerHTML = "<h1>Error: কোনো কুইজ নির্বাচন করা হয়নি। <br> URL-এ ?quiz=QUIZ_ID যোগ করুন।</h1>";
        splashScreen.style.display = 'none';
    }
});

function fetchQuizDataAndShowSplash() {
    // Firebase থেকে কুইজের ডেটা আনুন
    database.ref('quizzes/' + QUIZ_ID).once('value', (snapshot) => {
        const quizData = snapshot.val();

        if (quizData && quizData.questions) {
            // যদি কুইজ পাওয়া যায়
            questions = quizData.questions; // গ্লোবাল 'questions' অ্যারেতে ডেটা রাখুন
            
            // স্টার্ট স্ক্রিনের তথ্য আপডেট করুন
            document.getElementById('startScreen').querySelector('h1').textContent = quizData.title || "Quiz"; // Firebase থেকে title
            totalQuestionsInfo.textContent = questions.length;
            fullMarksInfo.textContent = questions.length;
            timeLimitInfo.textContent = Math.ceil(questions.length * questionTimeLimit / 60);

            // এখন স্প্ল্যাশ স্ক্রিন দেখান
            splashScreen.classList.add('active');
            setTimeout(() => {
                splashScreen.classList.remove('active');
                startScreen.classList.add('active'); // Start screen দেখান
            }, 2000);

        } else {
            // যদি Firebase-এ ওই QUIZ_ID-তে কোনো ডেটা না পাওয়া যায়
            document.body.innerHTML = `<h1>Error: '${QUIZ_ID}' নামের কোনো কুইজ খুঁজে পাওয়া যায়নি।</h1>`;
            splashScreen.style.display = 'none'; // স্প্ল্যাশ হাইড করুন
        }
    }).catch((error) => {
        console.error("Firebase থেকে ডেটা লোড করতে সমস্যা:", error);
        document.body.innerHTML = "<h1>Error: কুইজ লোড করা যায়নি। সার্ভার বা ডাটাবেস চেক করুন।</h1>";
        splashScreen.style.display = 'none';
    });
}


// --- Event Listeners ---
proceedToStartScreenButton.addEventListener('click', validateNameAndStartQuiz);
startButton.addEventListener('click', showNameInputScreen);

nextButton.addEventListener('click', handleNextQuestion);
skipButton.addEventListener('click', handleSkipQuestion);
submitButton.addEventListener('click', handleSubmitQuiz);

showAllAnswersButton.addEventListener('click', () => displayDetailedQuestions('all'));
showCorrectAnswersButton.addEventListener('click', () => displayDetailedQuestions('correct'));
showWrongAnswersButton.addEventListener('click', () => displayDetailedQuestions('wrong'));
showSkippedQuestionsButton.addEventListener('click', () => displayDetailedQuestions('skipped'));
backToResultsButton.addEventListener('click', backToSummaryScreen);


// Function to shuffle an array (Fisher-Yates algorithm)
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// --- Name Input and Screen Flow ---
function validateNameAndStartQuiz() {
    const inputName = userNameInput.value.trim();
    if (inputName === '') {
        nameInputMessage.textContent = "আপনার নাম লিখুন কুইজ শুরু করার জন্য।";
        return;
    }
    userName = inputName; // ব্যবহারকারীর নাম সংরক্ষণ করুন
    nameInputMessage.textContent = ''; // মেসেজ মুছে ফেলুন

    startQuiz();
}

function showNameInputScreen() {
    startScreen.classList.remove('active');
    nameInputScreen.classList.add('active');
}


function startQuiz() { 
    // Shuffle questions at the start of the quiz
    shuffleArray(questions); 
    questions.forEach(q => shuffleArray(q.options)); 

    nameInputScreen.classList.remove('active');
    quizScreen.classList.add('active');
    resetQuizState(); 
    loadQuestion();
    scoreDisplayElem.textContent = score;
}

function resetQuizState() {
    currentQuestionIndex = 0;
    score = 0;
    correctCount = 0;
    wrongCount = 0;
    skippedCount = 0;
    // Reset user answers and status for each question
    questions.forEach(q => {
        q.userAnswer = null;
        q.status = null;
    });
    clearInterval(questionTimerInterval); // নিশ্চিত করুন কোনো টাইমার চলছে না
}


function updateQuestionTimerDisplay() {
    // r = 40, stroke = 7. (90 - 7) / 2 = 41.5 (Use r=40 from original)
    const newCircumference = 2 * Math.PI * 40; 
    progressRingBar.style.strokeDasharray = newCircumference;
    
    questionTimerTextElem.textContent = questionTimeLeft;

    const offset = newCircumference - (questionTimeLeft / questionTimeLimit) * newCircumference;
    progressRingBar.style.strokeDashoffset = offset;

    // Change color based on time left
    if (questionTimeLeft <= 10) {
        progressRingBar.style.stroke = '#FF6347';
    } else if (questionTimeLeft <= 20) {
        progressRingBar.style.stroke = '#FFD700';
    } else {
        progressRingBar.style.stroke = '#28a745';
    }
}

function startQuestionTimer() {
    clearInterval(questionTimerInterval);
    questionTimeLeft = questionTimeLimit;
    updateQuestionTimerDisplay();
    questionTimerInterval = setInterval(() => {
        questionTimeLeft--;
        updateQuestionTimerDisplay();
        if (questionTimeLeft <= 0) {
            clearInterval(questionTimerInterval);
            // Only proceed if the question hasn't been answered yet
            if (questions[currentQuestionIndex].status === null) { // Check status
                handleTimeUp();
            }
        }
    }, 1000);
}


function loadQuestion() {
    if (currentQuestionIndex >= questions.length) {
        handleSubmitQuiz();
        return;
    }
    clearInterval(questionTimerInterval);
    startQuestionTimer();

    const currentQuestion = questions[currentQuestionIndex];
    questionIndexDisplayElem.textContent = `${currentQuestionIndex + 1} / ${questions.length}`;

    // প্রশ্ন এবং অপশনগুলোকে অ্যানিমেশন করার জন্য ক্লাস যুক্ত করা
    questionTextBox.innerHTML = currentQuestion.question; // KaTeX-এর জন্য innerHTML
    optionsContainer.innerHTML = '';
    
    // Reset and add animation class to question box
    questionTextBox.classList.remove('active');
    void questionTextBox.offsetWidth; // Trigger reflow
    questionTextBox.classList.add('active');

    feedbackMessage.textContent = '';
    feedbackMessage.style.color = 'transparent';
    selectedOption = null;

    nextButton.style.display = 'none';
    skipButton.style.display = 'inline-block';
    submitButton.style.display = 'none';

    if (currentQuestionIndex === questions.length - 1) {
        submitButton.style.display = 'inline-block';
        nextButton.style.display = 'none';
        skipButton.style.display = 'none';
    }

    currentQuestion.options.forEach((option, index) => {
        const button = document.createElement('button');
        button.classList.add('option');
        button.innerHTML = option; // KaTeX-এর জন্য innerHTML
        button.addEventListener('click', () => selectOption(button, option));
        optionsContainer.appendChild(button);

        // Add staggered animation delay for each option
        setTimeout(() => {
            button.classList.add('active');
        }, index * 100); // 100ms delay for each subsequent option
    });
    enableOptions();

    // KaTeX কে নতুন লোড হওয়া প্রশ্ন ও অপশন রেন্ডার করার নির্দেশ দিন
    if (typeof renderMathInElement === 'function') {
        renderMathInElement(quizScreen, {
            delimiters: [
                {left: '$$', right: '$$', display: true},
                {left: '\\[', right: '\\]', display: true},
                {left: '$', right: '$', display: false},
                {left: '\\(', right: '\\)', display: false}
            ]
        });
    }
}


function selectOption(selectedButton, selectedAnswer) {
    const currentQuestion = questions[currentQuestionIndex];
    if (currentQuestion.status !== null) return; // Already answered, do nothing

    clearInterval(questionTimerInterval); // Stop the timer as soon as an option is selected

    disableOptions(); // Disable options to prevent multiple clicks

    const correctAnswer = currentQuestion.answer;
    currentQuestion.userAnswer = selectedAnswer; // Store user's answer

    selectedButton.classList.add('selected');

    if (selectedAnswer === correctAnswer) {
        selectedButton.classList.add('correct');
        score += 1;
        correctCount++;
        currentQuestion.status = 'correct'; // Set status
    } else {
        if ("vibrate" in navigator) {
            navigator.vibrate(200); // 200 milliseconds of vibration
        }
        selectedButton.classList.add('wrong');
        wrongCount++;
        
        // Highlight the correct answer if the selected one was wrong
        Array.from(optionsContainer.children).forEach(optionBtn => {
            // KaTeX-এর জন্য innerHTML দিয়ে চেক করুন
            if (optionBtn.innerHTML === correctAnswer) {
                optionBtn.classList.add('correct');
            }
        });
        currentQuestion.status = 'wrong'; // Set status
    }

    scoreDisplayElem.textContent = score.toFixed(2);

    // Show appropriate buttons
    nextButton.style.display = 'inline-block';
    skipButton.style.display = 'none';
    submitButton.style.display = (currentQuestionIndex === questions.length - 1) ? 'inline-block' : 'none';
}


function handleTimeUp() {
    const currentQuestion = questions[currentQuestionIndex];
    if (currentQuestion.status !== null) return; // Already answered, do nothing

    skippedCount++;
    currentQuestion.status = 'skipped'; // Set status
    currentQuestion.userAnswer = 'কোনো উত্তর দেওয়া হয়নি'; // Indicate skipped

    showAnswer(); // Show the correct answer
    disableOptions(); // Disable options

    // Automatically move to the next question after a short delay
    setTimeout(() => {
        currentQuestionIndex++;
        loadQuestion();
    }, 2000); // 2 seconds delay
}

function showAnswer() {
    const currentQuestion = questions[currentQuestionIndex];
    const correctAnswer = currentQuestion.answer;

    Array.from(optionsContainer.children).forEach(optionBtn => {
        optionBtn.style.pointerEvents = 'none'; // Ensure no further clicks
        // KaTeX-এর জন্য innerHTML দিয়ে চেক করুন
        if (optionBtn.innerHTML === correctAnswer) {
            optionBtn.classList.add('correct'); // Highlight correct answer
        }
    });

    // Ensure buttons are correctly displayed after showing answer
    nextButton.style.display = 'inline-block';
    skipButton.style.display = 'none';
    submitButton.style.display = (currentQuestionIndex === questions.length - 1) ? 'inline-block' : 'none';
}


function disableOptions() {
    Array.from(optionsContainer.children).forEach(opt => {
        opt.style.pointerEvents = 'none';
    });
}

function enableOptions() {
    Array.from(optionsContainer.children).forEach(opt => {
        opt.style.pointerEvents = 'auto';
        opt.classList.remove('selected', 'correct', 'wrong');
    });
}


function handleNextQuestion() {
    const currentQuestion = questions[currentQuestionIndex];
    // If user clicks Next without selecting an option, treat as skipped
    if (currentQuestion.status === null) {
        clearInterval(questionTimerInterval); // Stop timer
        skippedCount++;
        currentQuestion.status = 'skipped';
        currentQuestion.userAnswer = 'কোনো উত্তর দেওয়া হয়নি';
        showAnswer(); // Show answer for skipped question
        disableOptions(); // Disable options
        // Wait briefly before moving to next question for skipped questions
        setTimeout(() => {
            currentQuestionIndex++;
            loadQuestion();
        }, 1000); // Shorter delay for manual skip
    } else {
        // If already answered, just move to next
        currentQuestionIndex++;
        loadQuestion();
    }
}

function handleSkipQuestion() {
    const currentQuestion = questions[currentQuestionIndex];
    if (currentQuestion.status !== null) return; // Already answered, do nothing

    clearInterval(questionTimerInterval);
    skippedCount++;
    currentQuestion.status = 'skipped';
    currentQuestion.userAnswer = 'কোনো উত্তর দেওয়া হয়নি';

    showAnswer();
    disableOptions();

    setTimeout(() => {
        currentQuestionIndex++;
        loadQuestion();
    }, 1000); // Shorter delay for manual skip
}


function handleSubmitQuiz() {
    clearInterval(questionTimerInterval); // Stop any running timer
    quizScreen.classList.remove('active');
    resultScreen.classList.add('active'); // Show the main result screen first

    // Ensure detailed answers container is hidden initially
    detailedAnswersContainer.style.display = 'none';
    resultSummary.style.display = 'block'; // Show result summary

    const totalPossibleScore = questions.length;
    const yourPercentage = (score / totalPossibleScore) * 100;

    document.getElementById('finalTotalQuestions').textContent = questions.length;
    document.getElementById('correctAnswers').textContent = correctCount;
    document.getElementById('wrongAnswers').textContent = wrongCount;
    document.getElementById('skippedQuestions').textContent = skippedCount;
    document.getElementById('finalScore').textContent = score.toFixed(2);
    document.getElementById('yourPercentage').textContent = yourPercentage.toFixed(2) + '%';

    // Set percentage bar width
    const percentageBarFill = document.getElementById('percentageBarFill');
    percentageBarFill.style.width = `${yourPercentage}%`;
    if (yourPercentage >= 50) { 
        percentageBarFill.style.backgroundColor = '#28a745'; // Green
    } else {
        percentageBarFill.style.backgroundColor = '#dc3545'; // Red
    }

    // Firebase-এ ফলাফল সেভ করুন এবং র‍্যাঙ্কিং লোড করুন
    saveQuizResult();
    displayRankings();
}

// Firebase-এ ফলাফল সেভ করুন
function saveQuizResult() {
    if (!userName) {
        console.error("ব্যবহারকারীর নাম পাওয়া যায়নি। ফলাফল সেভ করা যাবে না।");
        alert("আপনার নাম ছাড়া ফলাফল সেভ করা যাবে না।");
        return;
    }
    if (!QUIZ_ID) {
        console.error("Quiz ID পাওয়া যায়নি।");
        return;
    }

    database.ref('quizResults/' + QUIZ_ID).push({
        name: userName, 
        score: score.toFixed(2), 
        correct: correctCount,
        wrong: wrongCount,
        skipped: skippedCount,
        totalQuestions: questions.length,
        timestamp: new Date().toISOString()
    })
    .then(() => {
        console.log("ফলাফল সফলভাবে Firebase-এ সেভ হয়েছে!");
    })
    .catch((error) => {
        console.error("ফলাফল সেভ করতে সমস্যা হয়েছে:", error);
        alert("ফলাফল সেভ করতে সমস্যা হয়েছে।");
    });
}

// Firebase থেকে র‍্যাঙ্কিং লোড এবং প্রদর্শন করুন
function displayRankings() {
    if (!QUIZ_ID) {
        rankListElem.innerHTML = '<li>র‍্যাঙ্কিং লোড করা যায়নি (Quiz ID নেই)।</li>';
        return;
    }
    
    rankListElem.innerHTML = '<li>র‍্যাঙ্কিং লোড হচ্ছে...</li>';

    database.ref('quizResults/' + QUIZ_ID).once('value', (snapshot) => {
        const userHighestScores = {}; 

        snapshot.forEach((childSnapshot) => {
            const data = childSnapshot.val();
            if (!data.name || typeof data.name !== 'string' || data.name.trim() === '') {
                return; 
            }
            const userScore = parseFloat(data.score);
            if (isNaN(userScore)) {
                return;
            }

            const userName = data.name;

            if (!userHighestScores[userName] || userScore > userHighestScores[userName].score) {
                userHighestScores[userName] = {
                    name: userName,
                    score: userScore
                };
            }
        });

        const rankings = Object.values(userHighestScores);

        rankings.sort((a, b) => b.score - a.score);

        rankListElem.innerHTML = '';
        if (rankings.length === 0) {
            rankListElem.innerHTML = '<li>এখনো কোনো র‍্যাঙ্কিং নেই।</li>';
        } else {
            rankings.forEach((entry, index) => {
                const listItem = document.createElement('li');
                listItem.textContent = `${index + 1}. ${entry.name} - স্কোর: ${entry.score.toFixed(2)}`;
                rankListElem.appendChild(listItem);
            });
        }
    })
    .catch((error) => {
        console.error("র‍্যাঙ্কিং লোড করতে সমস্যা হয়েছে:", error);
        rankListElem.innerHTML = '<li>র‍্যাঙ্কিং লোড করা যায়নি।</li>';
    });
}

// Function to display detailed answers based on category
function displayDetailedQuestions(category) {
    resultSummary.style.display = 'none'; // Hide summary
    detailedAnswersContainer.style.display = 'block'; // Show detailed view
    questionsList.innerHTML = ''; // Clear previous list

    let titleText = '';
    let filteredQuestions = [];

    if (category === 'all') {
        titleText = 'সমস্ত প্রশ্ন ও উত্তর';
        filteredQuestions = questions;
    } else if (category === 'correct') {
        titleText = 'সঠিক উত্তরসমূহ';
        filteredQuestions = questions.filter(q => q.status === 'correct');
    } else if (category === 'wrong') {
        titleText = 'ভুল উত্তরসমূহ';
        filteredQuestions = questions.filter(q => q.status === 'wrong');
    } else if (category === 'skipped') {
        titleText = 'বাদ পড়া প্রশ্নসমূহ';
        filteredQuestions = questions.filter(q => q.status === 'skipped');
    }

    detailedAnswersTitle.textContent = titleText;

    if (filteredQuestions.length === 0) {
        const listItem = document.createElement('li');
        listItem.textContent = `এই ক্যাটাগরিতে কোনো প্রশ্ন নেই।`;
        questionsList.appendChild(listItem);
        return;
    }

    filteredQuestions.forEach((q, index) => {
        const listItem = document.createElement('li');
        listItem.classList.add('detailed-question-item'); 

        let statusText = '';
        let statusClass = '';

        if (q.status === 'correct') {
            statusText = ' (Correct)';
            statusClass = 'correct-status';
        } else if (q.status === 'wrong') {
            statusText = ' (Wrong)';
            statusClass = 'wrong-status';
        } else if (q.status === 'skipped') {
            statusText = ' (Skipped)';
            statusClass = 'skipped-status';
        }

        const originalQuestionIndex = questions.indexOf(q); 
        const questionNumber = originalQuestionIndex + 1; 

        let questionHtml = `
            <div class="question-header">
                <span class="question-number">${questionNumber}.</span>
                <span class="question-text">${q.question}</span>
                <span class="status-indicator ${statusClass}">${statusText}</span>
            </div>
            <ul class="detailed-options">
        `;

        q.options.forEach(option => {
            let optionClass = '';
            if (q.userAnswer === option) {
                if (q.status === 'correct') {
                    optionClass = 'selected-correct';
                } else if (q.status === 'wrong') {
                    optionClass = 'selected-wrong';
                }
            }
            if (option === q.answer && q.status !== 'correct') { 
                optionClass += ' correct-answer-highlight';
            }
            
            questionHtml += `<li class="${optionClass}">${option}</li>`;
        });

        questionHtml += `</ul>`;
        listItem.innerHTML = questionHtml;
        questionsList.appendChild(listItem);
    });
    
    // বিস্তারিত উত্তরেও KaTeX রেন্ডার করুন
    if (typeof renderMathInElement === 'function') {
        renderMathInElement(detailedAnswersContainer, {
            delimiters: [
                {left: '$$', right: '$$', display: true},
                {left: '\\[', right: '\\]', display: true},
                {left: '$', right: '$', display: false},
                {left: '\\(', right: '\\)', display: false}
            ]
        });
    }
}


// Function to go back to result summary
function backToSummaryScreen() {
    detailedAnswersContainer.style.display = 'none'; // Hide detailed view
    resultSummary.style.display = 'block'; // Show summary
}