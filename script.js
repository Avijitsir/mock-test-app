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
let quizAttemptKey = null; // প্রতিটি কুইজ প্রচেষ্টার জন্য একটি ইউনিক কী
const passMarkPercentage = 60;

// DOM Elements
const splashScreen = document.getElementById('splashScreen');
const nameInputScreen = document.getElementById('nameInputScreen');
const userNameInput = document.getElementById('userNameInput');
const proceedToStartScreenButton = document.getElementById('proceedToStartScreenButton');
const nameInputMessage = document.getElementById('nameInputMessage');

const checkScoresButton = document.getElementById('checkScoresButton');

const startScreen = document.getElementById('startScreen');
const startButton = document.getElementById('startButton');

const totalQuestionsInfo = document.getElementById('totalQuestionsInfo');
const fullMarksInfo = document.getElementById('fullMarksInfo');
const timeLimitInfo = document.getElementById('timeLimitInfo');

const quizScreen = document.getElementById('quizScreen');
const resultScreen = document.getElementById('resultScreen');

const resultSummary = document.getElementById('resultSummary');
const detailedAnswersContainer = document.getElementById('detailedAnswersContainer');

// --- নতুন DOM Elements ---
const personalScoresSection = document.getElementById('personalScoresSection');
const personalScoresTitle = document.getElementById('personalScoresTitle');
const personalScoresList = document.getElementById('personalScoresList');
// --- নতুন DOM Elements শেষ ---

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
const circumference = 2 * Math.PI * 35;
progressRingBar.style.strokeDasharray = circumference;
progressRingBar.style.strokeDashoffset = circumference;

const rankListElem = document.getElementById('rankList');

const showAllAnswersButton = document.getElementById('showAllAnswersButton');
const showCorrectAnswersButton = document.getElementById('showCorrectAnswersButton');
const showWrongAnswersButton = document.getElementById('showWrongAnswersButton');
const showSkippedQuestionsButton = document.getElementById('showSkippedQuestionsButton');
const backToResultsButton = document.getElementById('backToResultsButton');
const detailedAnswersTitle = document.getElementById('detailedAnswersTitle');
const questionsList = document.getElementById('questionsList');


// --- স্প্ল্যাশ স্ক্রিন লজিক ---
window.addEventListener('DOMContentLoaded', (event) => {
    if (QUIZ_ID) {
        fetchQuizDataAndShowSplash();
    } else {
        document.body.innerHTML = "<h1>Error: কোনো কুইজ নির্বাচন করা হয়নি। <br> URL-এ ?quiz=QUIZ_ID যোগ করুন।</h1>";
        splashScreen.style.display = 'none';
    }
});

function fetchQuizDataAndShowSplash() {
    database.ref('quizzes/' + QUIZ_ID).once('value', (snapshot) => {
        const quizData = snapshot.val();
        if (quizData && quizData.questions) {
            questions = quizData.questions;
            
            document.getElementById('startScreen').querySelector('h1').textContent = quizData.title || "Quiz";
            totalQuestionsInfo.textContent = questions.length;
            fullMarksInfo.textContent = questions.length;
            timeLimitInfo.textContent = Math.ceil(questions.length * questionTimeLimit / 60);

            splashScreen.classList.add('active');
            setTimeout(() => {
                splashScreen.classList.remove('active');
                startScreen.classList.add('active');
            }, 2000);
        } else {
            document.body.innerHTML = `<h1>Error: '${QUIZ_ID}' নামের কোনো কুইজ খুঁজে পাওয়া যায়নি।</h1>`;
            splashScreen.style.display = 'none';
        }
    }).catch((error) => {
        console.error("Firebase থেকে ডেটা লোড করতে সমস্যা:", error);
        document.body.innerHTML = "<h1>Error: কুইজ লোড করা যায়নি। সার্ভার বা ডাটাবেস চেক করুন।</h1>";
    });
}

// --- Event Listeners ---
proceedToStartScreenButton.addEventListener('click', validateNameAndStartQuiz);
startButton.addEventListener('click', showNameInputScreen);

checkScoresButton.addEventListener('click', validateNameAndShowScores); // <-- নতুন লিসেনার

nextButton.addEventListener('click', handleNextQuestion);
skipButton.addEventListener('click', handleSkipQuestion);
submitButton.addEventListener('click', handleSubmitQuiz);

showAllAnswersButton.addEventListener('click', () => displayDetailedQuestions('all'));
showCorrectAnswersButton.addEventListener('click', () => displayDetailedQuestions('correct'));
showWrongAnswersButton.addEventListener('click', () => displayDetailedQuestions('wrong'));
showSkippedQuestionsButton.addEventListener('click', () => displayDetailedQuestions('skipped'));
backToResultsButton.addEventListener('click', backToSummaryScreen);

// --- ফাংশনসমূহ ---

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function validateNameAndStartQuiz() {
    const inputName = userNameInput.value.trim();
    if (inputName === '') {
        nameInputMessage.textContent = "আপনার নাম লিখুন কুইজ শুরু করার জন্য।";
        return;
    }
    userName = inputName;
    nameInputMessage.textContent = '';
    startQuiz();
}

// --- নতুন ফাংশন: স্কোর চেক করার জন্য নাম যাচাই ---
function validateNameAndShowScores() {
    const inputName = userNameInput.value.trim();
    if (inputName === '') {
        nameInputMessage.textContent = "স্কোর দেখার জন্য আপনার নাম লিখুন।";
        return;
    }
    userName = inputName; // নামটি সেভ করুন
    nameInputMessage.textContent = '';
    fetchAndShowScores(userName);
}
// --- নতুন ফাংশন শেষ ---


function showNameInputScreen() {
    startScreen.classList.remove('active');
    nameInputScreen.classList.add('active');
}

function startQuiz() { 
    shuffleArray(questions); 
    questions.forEach(q => shuffleArray(q.options)); 

    nameInputScreen.classList.remove('active');
    quizScreen.classList.add('active');

    // কুইজ শুরুতেই একটি ইউনিক কী তৈরি করুন
    quizAttemptKey = database.ref('quizResults/' + QUIZ_ID).push().key;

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
    questions.forEach(q => {
        q.userAnswer = null;
        q.status = null;
    });
    clearInterval(questionTimerInterval);
}

function updateQuestionTimerDisplay() {
    const newCircumference = 2 * Math.PI * 40; 
    progressRingBar.style.strokeDasharray = newCircumference;
    
    questionTimerTextElem.textContent = questionTimeLeft;
    const offset = newCircumference - (questionTimeLeft / questionTimeLimit) * newCircumference;
    progressRingBar.style.strokeDashoffset = offset;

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
            if (questions[currentQuestionIndex].status === null) {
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

    questionTextBox.innerHTML = currentQuestion.question;
    optionsContainer.innerHTML = '';
    
    questionTextBox.classList.remove('active');
    void questionTextBox.offsetWidth;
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
        button.innerHTML = option;
        button.addEventListener('click', () => selectOption(button, option));
        optionsContainer.appendChild(button);
        setTimeout(() => {
            button.classList.add('active');
        }, index * 100);
    });
    enableOptions();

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
    if (currentQuestion.status !== null) return;

    clearInterval(questionTimerInterval);
    disableOptions();

    const correctAnswer = currentQuestion.answer;
    currentQuestion.userAnswer = selectedAnswer;

    selectedButton.classList.add('selected');

    if (selectedAnswer === correctAnswer) {
        selectedButton.classList.add('correct');
        score += 1;
        correctCount++;
        currentQuestion.status = 'correct';
    } else {
        if ("vibrate" in navigator) {
            navigator.vibrate(200);
        }
        selectedButton.classList.add('wrong');
        wrongCount++;
        Array.from(optionsContainer.children).forEach(optionBtn => {
            if (optionBtn.innerHTML === correctAnswer) {
                optionBtn.classList.add('correct');
            }
        });
        currentQuestion.status = 'wrong';
    }

    scoreDisplayElem.textContent = score.toFixed(2);
    nextButton.style.display = 'inline-block';
    skipButton.style.display = 'none';
    submitButton.style.display = (currentQuestionIndex === questions.length - 1) ? 'inline-block' : 'none';

    // প্রতিবার উত্তর দেওয়ার পর আংশিক ফলাফল সেভ করুন
    updatePartialProgress('incomplete');
}

function handleTimeUp() {
    const currentQuestion = questions[currentQuestionIndex];
    if (currentQuestion.status !== null) return;

    skippedCount++;
    currentQuestion.status = 'skipped';
    currentQuestion.userAnswer = 'কোনো উত্তর দেওয়া হয়নি';

    // সময় শেষ হলেও আংশিক ফলাফল সেভ করুন
    updatePartialProgress('incomplete');

    showAnswer();
    disableOptions();

    setTimeout(() => {
        currentQuestionIndex++;
        loadQuestion();
    }, 2000);
}

function showAnswer() {
    const currentQuestion = questions[currentQuestionIndex];
    const correctAnswer = currentQuestion.answer;

    Array.from(optionsContainer.children).forEach(optionBtn => {
        optionBtn.style.pointerEvents = 'none';
        if (optionBtn.innerHTML === correctAnswer) {
            optionBtn.classList.add('correct');
        }
    });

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
    if (currentQuestion.status === null) {
        clearInterval(questionTimerInterval);
        skippedCount++;
        currentQuestion.status = 'skipped';
        currentQuestion.userAnswer = 'কোনো উত্তর দেওয়া হয়নি';
        
        // Next চেপে স্কিপ করলেও সেভ করুন
        updatePartialProgress('incomplete');
        
        showAnswer();
        disableOptions();
        setTimeout(() => {
            currentQuestionIndex++;
            loadQuestion();
        }, 1000);
    } else {
        currentQuestionIndex++;
        loadQuestion();
    }
}

function handleSkipQuestion() {
    const currentQuestion = questions[currentQuestionIndex];
    if (currentQuestion.status !== null) return;

    clearInterval(questionTimerInterval);
    skippedCount++;
    currentQuestion.status = 'skipped';
    currentQuestion.userAnswer = 'কোনো উত্তর দেওয়া হয়নি';

    // Skip বাটনে ক্লিক করলেও সেভ করুন
    updatePartialProgress('incomplete');

    showAnswer();
    disableOptions();

    setTimeout(() => {
        currentQuestionIndex++;
        loadQuestion();
    }, 1000);
}

function handleSubmitQuiz() {
    clearInterval(questionTimerInterval);
    quizScreen.classList.remove('active');
    resultScreen.classList.add('active');

    // --- পরিবর্তন: সঠিক সেকশন দেখানো ---
    detailedAnswersContainer.style.display = 'none';
    resultSummary.style.display = 'block'; // কুইজের সারাংশ দেখান
    personalScoresSection.style.display = 'none'; // পার্সোনাল স্কোর হাইড করুন
    document.querySelector('.ranking-section').style.display = 'block'; // লিডারবোর্ড দেখান
    // --- পরিবর্তন শেষ ---

    const totalPossibleScore = questions.length;
    const yourPercentage = (totalPossibleScore > 0) ? (score / totalPossibleScore) * 100 : 0;

    document.getElementById('finalTotalQuestions').textContent = questions.length;
    document.getElementById('correctAnswers').textContent = correctCount;
    document.getElementById('wrongAnswers').textContent = wrongCount;
    document.getElementById('skippedQuestions').textContent = skippedCount;
    document.getElementById('finalScore').textContent = score.toFixed(2);
    document.getElementById('yourPercentage').textContent = yourPercentage.toFixed(2) + '%';

    const percentageBarFill = document.getElementById('percentageBarFill');
    percentageBarFill.style.width = `${yourPercentage}%`;
    if (yourPercentage >= 50) { 
        percentageBarFill.style.backgroundColor = '#28a745';
    } else {
        percentageBarFill.style.backgroundColor = '#dc3545';
    }

    // চূড়ান্ত ফলাফল সেভ করুন 'complete' স্ট্যাটাস দিয়ে
    updatePartialProgress('complete');
    
    displayRankings();
}


// --- আংশিক বা সম্পূর্ণ ফলাফল সেভ করার ফাংশন ---
function updatePartialProgress(status = 'incomplete') {
    if (!userName || !quizAttemptKey || !QUIZ_ID) {
        console.error("ব্যবহারকারী বা কুইজ কী প্রস্তুত নয়। সেভ করা যাচ্ছে না।");
        return;
    }

    const totalPossibleScore = questions.length;
    const yourPercentage = (totalPossibleScore > 0) ? (score / totalPossibleScore) * 100 : 0;

    const resultData = {
        name: userName,
        score: score.toFixed(2),
        correct: correctCount,
        wrong: wrongCount,
        skipped: skippedCount,
        totalQuestions: questions.length,
        percentage: yourPercentage.toFixed(2),
        status: status,
        lastQuestionIndex: currentQuestionIndex,
        timestamp: new Date().toISOString()
    };

    database.ref('quizResults/' + QUIZ_ID + '/' + quizAttemptKey).set(resultData)
        .then(() => {
            console.log(`ফলাফল (স্ট্যাটাস: ${status}) সফলভাবে সেভ হয়েছে!`);
        })
        .catch((error) => {
            console.error("ফলাফল সেভ করতে সমস্যা হয়েছে:", error);
        });
}

// --- `displayRankings` (লিডারবোর্ড) ফাংশন ---
function displayRankings() {
    if (!QUIZ_ID) {
        rankListElem.innerHTML = '<li>র‍্যাঙ্কিং লোড করা যায়নি (Quiz ID নেই)।</li>';
        return;
    }
    
    rankListElem.innerHTML = '<li>র‍্যাঙ্কিং লোড হচ্ছে...</li>';
    document.querySelector('.ranking-section').style.display = 'block';


    database.ref('quizResults/' + QUIZ_ID).once('value', (snapshot) => {
        const userHighestScores = {}; 

        snapshot.forEach((childSnapshot) => {
            const data = childSnapshot.val();

            if (data.status !== 'complete') {
                return;
            }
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
            rankListElem.innerHTML = '<li>এখনো কোনো সম্পূর্ণ কুইজ জমা পড়েনি।</li>';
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

// --- নতুন ফাংশন: ইউজারের সব স্কোর দেখানোর জন্য ---
function fetchAndShowScores(name) {
    nameInputScreen.classList.remove('active');
    resultScreen.classList.add('active');

    // ১. অপ্রয়োজনীয় অংশ হাইড করুন
    resultSummary.style.display = 'none';
    detailedAnswersContainer.style.display = 'none';
    
    // ২. নতুন পার্সোনাল স্কোর সেকশনটি দেখান এবং লোড করুন
    personalScoresSection.style.display = 'block';
    personalScoresTitle.textContent = `${name}-এর পূর্ববর্তী স্কোর`;
    personalScoresList.innerHTML = '<li>আপনার স্কোর লোড হচ্ছে...</li>';

    // ৩. পাবলিক র‍্যাঙ্কিং সেকশনটিও দেখান এবং লোড করুন
    displayRankings(); // এটি .ranking-section দেখাবে এবং ডেটা আনবে

    // ৪. Firebase থেকে নির্দিষ্ট নামের সব এন্ট্রি খুঁজুন
    database.ref('quizResults/' + QUIZ_ID).orderByChild('name').equalTo(name).once('value', (snapshot) => {
        if (!snapshot.exists()) {
            personalScoresList.innerHTML = '<li>এই কুইজে আপনার কোনো স্কোর খুঁজে পাওয়া যায়নি।</li>';
            return;
        }

        const scores = [];
        snapshot.forEach((childSnapshot) => {
            scores.push(childSnapshot.val());
        });

        // নতুন স্কোর প্রথমে দেখানোর জন্য তারিখ অনুযায়ী সাজান
        scores.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        personalScoresList.innerHTML = ''; // লোডিং মেসেজ সরান
        scores.forEach((entry) => {
            const listItem = document.createElement('li');
            // তারিখ এবং সময় ফরম্যাট করুন
            const entryDate = new Date(entry.timestamp).toLocaleString('bn-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            let status = entry.status === 'complete' ? 'সম্পূর্ণ' : 'অসম্পূর্ণ';
            listItem.textContent = `স্কোর: ${entry.score} (${status}) - ${entryDate}`;
            personalScoresList.appendChild(listItem);
        });

    }).catch((error) => {
        console.error("স্কোর আনতে সমস্যা হয়েছে:", error);
        personalScoresList.innerHTML = '<li>ত্রুটির কারণে স্কোর লোড করা যায়নি।</li>';
    });
}
// --- নতুন ফাংশন শেষ ---


function displayDetailedQuestions(category) {
    resultSummary.style.display = 'none';
    personalScoresSection.style.display = 'none'; // <-- হাইড করুন
    detailedAnswersContainer.style.display = 'block';
    questionsList.innerHTML = '';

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
                <span class="status-indicator ${statusClass}">${statusClass}</span>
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

function backToSummaryScreen() {
    detailedAnswersContainer.style.display = 'none';
    personalScoresSection.style.display = 'none'; // <-- হাইড করুন
    resultSummary.style.display = 'block';
}