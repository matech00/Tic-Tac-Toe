document.addEventListener('DOMContentLoaded', () => {
    // Game state with localStorage persistence
    const gameState = {
        board: Array(9).fill(''),
        currentPlayer: 'X',
        gameActive: true,
        moveCount: 0,
        roundCount: 1,
        gameMode: 'multiplayer', // 'multiplayer' or 'computer'
        difficulty: 'medium', // 'easy', 'medium', 'hard'
        scores: JSON.parse(localStorage.getItem('ticTacToeScores')) || {
            x: 0,
            o: 0,
            draw: 0
        },
        winningCombinations: [
            [0, 1, 2], [3, 4, 5], [6, 7, 8],
            [0, 3, 6], [1, 4, 7], [2, 5, 8],
            [0, 4, 8], [2, 4, 6]
        ],
        isComputerThinking: false
    };

    // DOM Elements
    const gameBoard = document.querySelector('.game-board');
    const currentPlayerEl = document.getElementById('current-player');
    const playerXIcon = document.getElementById('player-x-icon');
    const playerOIcon = document.getElementById('player-o-icon');
    const aiIndicator = document.getElementById('ai-indicator');
    const gameModeDisplay = document.getElementById('game-mode-display');
    const scoreXEl = document.getElementById('score-x');
    const scoreOEl = document.getElementById('score-o');
    const scoreDrawEl = document.getElementById('score-draw');
    const moveCountEl = document.getElementById('move-count');
    const roundCountEl = document.getElementById('round-count');
    const restartBtn = document.getElementById('restart-btn');
    const resetScoreBtn = document.getElementById('reset-score-btn');
    
    // Game mode elements
    const multiplayerBtn = document.getElementById('multiplayer-btn');
    const computerBtn = document.getElementById('computer-btn');
    const difficultySelector = document.getElementById('difficulty-selector');
    const difficultyBtns = document.querySelectorAll('.difficulty-btn');
    
    // Modal elements
    const winModal = document.getElementById('win-modal');
    const drawModal = document.getElementById('draw-modal');
    const winTitle = document.getElementById('win-title');
    const winMessage = document.getElementById('win-message');
    const winnerIcon = document.getElementById('winner-icon');
    const modalScoreX = document.getElementById('modal-score-x');
    const modalScoreO = document.getElementById('modal-score-o');
    const modalScoreDraw = document.getElementById('modal-score-draw');
    
    // Draw modal elements
    const drawModalScoreX = document.getElementById('draw-modal-score-x');
    const drawModalScoreO = document.getElementById('draw-modal-score-o');
    const drawModalScoreDraw = document.getElementById('draw-modal-score-draw');
    
    // Computer thinking overlay
    const computerThinking = document.getElementById('computer-thinking');

    // Initialize game
    function initGame() {
        gameBoard.innerHTML = '';
        
        for (let i = 0; i < 9; i++) {
            const cell = document.createElement('button');
            cell.classList.add('cell');
            cell.setAttribute('data-index', i);
            cell.setAttribute('aria-label', `Cell ${i + 1}`);
            cell.addEventListener('click', () => handleCellClick(i));
            cell.addEventListener('touchstart', (e) => {
                e.preventDefault();
                handleCellClick(i);
            }, { passive: false });
            gameBoard.appendChild(cell);
        }
        
        updateGameInfo();
        loadScoresFromStorage();
        updateGameModeUI();
    }

    // Handle cell click
    function handleCellClick(index) {
        if (!gameState.gameActive || 
            gameState.board[index] !== '' || 
            gameState.isComputerThinking ||
            (gameState.gameMode === 'computer' && gameState.currentPlayer === 'O')) {
            return;
        }

        makeMove(index);
        
        if (checkWin()) {
            endGameWithWin();
        } else if (checkDraw()) {
            endGameWithDraw();
        } else {
            switchPlayer();
            if (gameState.gameMode === 'computer' && gameState.currentPlayer === 'O') {
                setTimeout(() => computerMove(), 500);
            }
        }
        
        updateMoveCount();
    }

    // Make a move on the board
    function makeMove(index) {
        gameState.board[index] = gameState.currentPlayer;
        gameState.moveCount++;
        
        const cell = document.querySelector(`.cell[data-index="${index}"]`);
        cell.textContent = gameState.currentPlayer;
        cell.classList.add(gameState.currentPlayer.toLowerCase());
        cell.classList.add('disabled');
        
        // Add click animation
        cell.style.transform = 'scale(0.9)';
        setTimeout(() => {
            cell.style.transform = 'scale(1)';
        }, 150);
    }

    // Check for win
    function checkWin() {
        return gameState.winningCombinations.some(combination => {
            const [a, b, c] = combination;
            return (
                gameState.board[a] &&
                gameState.board[a] === gameState.board[b] &&
                gameState.board[a] === gameState.board[c]
            );
        });
    }

    // Check for draw
    function checkDraw() {
        return gameState.board.every(cell => cell !== '');
    }

    // Highlight winning cells
    function highlightWinningCells() {
        const winningCombo = gameState.winningCombinations.find(combination => {
            const [a, b, c] = combination;
            return (
                gameState.board[a] &&
                gameState.board[a] === gameState.board[b] &&
                gameState.board[a] === gameState.board[c]
            );
        });

        if (winningCombo) {
            winningCombo.forEach(index => {
                const cell = document.querySelector(`.cell[data-index="${index}"]`);
                cell.classList.add('winning');
            });
        }
    }

    // End game with win
    function endGameWithWin() {
        gameState.gameActive = false;
        highlightWinningCells();
        updateScore(gameState.currentPlayer);
        saveScoresToStorage();
        setTimeout(() => showWinModal(gameState.currentPlayer), 500);
    }

    // End game with draw
    function endGameWithDraw() {
        gameState.gameActive = false;
        updateScore('draw');
        saveScoresToStorage();
        setTimeout(() => showDrawModal(), 500);
    }

    // Switch player
    function switchPlayer() {
        gameState.currentPlayer = gameState.currentPlayer === 'X' ? 'O' : 'X';
        updateGameInfo();
    }

    // Computer AI Logic
    function computerMove() {
        if (!gameState.gameActive || gameState.isComputerThinking) return;
        
        gameState.isComputerThinking = true;
        computerThinking.style.display = 'flex';
        
        setTimeout(() => {
            let moveIndex;
            
            switch (gameState.difficulty) {
                case 'easy':
                    moveIndex = getEasyMove();
                    break;
                case 'medium':
                    moveIndex = getMediumMove();
                    break;
                case 'hard':
                    moveIndex = getHardMove();
                    break;
                default:
                    moveIndex = getEasyMove();
            }
            
            if (moveIndex !== -1) {
                makeMove(moveIndex);
                
                if (checkWin()) {
                    gameState.isComputerThinking = false;
                    computerThinking.style.display = 'none';
                    endGameWithWin();
                } else if (checkDraw()) {
                    gameState.isComputerThinking = false;
                    computerThinking.style.display = 'none';
                    endGameWithDraw();
                } else {
                    switchPlayer();
                    gameState.isComputerThinking = false;
                    computerThinking.style.display = 'none';
                }
            }
            
            updateMoveCount();
        }, 1000);
    }

    // Easy AI - Random moves
    function getEasyMove() {
        const emptyCells = gameState.board
            .map((cell, index) => cell === '' ? index : -1)
            .filter(index => index !== -1);
        
        if (emptyCells.length === 0) return -1;
        
        // 70% chance for random move, 30% for blocking/winning
        if (Math.random() < 0.7) {
            return emptyCells[Math.floor(Math.random() * emptyCells.length)];
        }
        return getMediumMove();
    }

    // Medium AI - Basic strategy
    function getMediumMove() {
        // 1. Try to win
        let move = findWinningMove('O');
        if (move !== -1) return move;
        
        // 2. Block opponent's winning move
        move = findWinningMove('X');
        if (move !== -1) return move;
        
        // 3. Take center if available
        if (gameState.board[4] === '') return 4;
        
        // 4. Take corners
        const corners = [0, 2, 6, 8];
        const emptyCorners = corners.filter(index => gameState.board[index] === '');
        if (emptyCorners.length > 0) {
            return emptyCorners[Math.floor(Math.random() * emptyCorners.length)];
        }
        
        // 5. Random move
        const emptyCells = gameState.board
            .map((cell, index) => cell === '' ? index : -1)
            .filter(index => index !== -1);
        
        return emptyCells.length > 0 ? emptyCells[Math.floor(Math.random() * emptyCells.length)] : -1;
    }

    // Hard AI - Minimax algorithm
    function getHardMove() {
        // Use minimax algorithm for perfect play
        let bestScore = -Infinity;
        let bestMove = -1;
        
        for (let i = 0; i < 9; i++) {
            if (gameState.board[i] === '') {
                gameState.board[i] = 'O';
                let score = minimax(gameState.board, 0, false);
                gameState.board[i] = '';
                
                if (score > bestScore) {
                    bestScore = score;
                    bestMove = i;
                }
            }
        }
        
        return bestMove !== -1 ? bestMove : getMediumMove();
    }

    // Minimax algorithm for perfect AI
    function minimax(board, depth, isMaximizing) {
        // Check terminal states
        if (checkWinForBoard(board, 'O')) return 10 - depth;
        if (checkWinForBoard(board, 'X')) return depth - 10;
        if (board.every(cell => cell !== '')) return 0;
        
        if (isMaximizing) {
            let bestScore = -Infinity;
            for (let i = 0; i < 9; i++) {
                if (board[i] === '') {
                    board[i] = 'O';
                    let score = minimax(board, depth + 1, false);
                    board[i] = '';
                    bestScore = Math.max(score, bestScore);
                }
            }
            return bestScore;
        } else {
            let bestScore = Infinity;
            for (let i = 0; i < 9; i++) {
                if (board[i] === '') {
                    board[i] = 'X';
                    let score = minimax(board, depth + 1, true);
                    board[i] = '';
                    bestScore = Math.min(score, bestScore);
                }
            }
            return bestScore;
        }
    }

    // Helper function to check win for a specific board
    function checkWinForBoard(board, player) {
        return gameState.winningCombinations.some(combination => {
            const [a, b, c] = combination;
            return (
                board[a] === player &&
                board[a] === board[b] &&
                board[a] === board[c]
            );
        });
    }

    // Find winning move for a player
    function findWinningMove(player) {
        for (let i = 0; i < 9; i++) {
            if (gameState.board[i] === '') {
                gameState.board[i] = player;
                if (checkWin()) {
                    gameState.board[i] = '';
                    return i;
                }
                gameState.board[i] = '';
            }
        }
        return -1;
    }

    // Update score
    function updateScore(winner) {
        if (winner === 'X') {
            gameState.scores.x++;
            scoreXEl.textContent = gameState.scores.x;
        } else if (winner === 'O') {
            gameState.scores.o++;
            scoreOEl.textContent = gameState.scores.o;
        } else {
            gameState.scores.draw++;
            scoreDrawEl.textContent = gameState.scores.draw;
        }
    }

    // Update game info display
    function updateGameInfo() {
        currentPlayerEl.textContent = gameState.currentPlayer;
        currentPlayerEl.style.color = gameState.currentPlayer === 'X' ? '#667eea' : '#f56565';
        
        // Update player icons
        if (gameState.currentPlayer === 'X') {
            playerXIcon.classList.add('active');
            playerOIcon.classList.remove('active');
        } else {
            playerOIcon.classList.add('active');
            playerXIcon.classList.remove('active');
        }
        
        // Show AI indicator when playing against computer and it's computer's turn
        if (gameState.gameMode === 'computer' && gameState.currentPlayer === 'O') {
            aiIndicator.style.display = 'inline-block';
        } else {
            aiIndicator.style.display = 'none';
        }
    }

    // Update game mode UI
    function updateGameModeUI() {
        if (gameState.gameMode === 'computer') {
            difficultySelector.style.display = 'flex';
            gameModeDisplay.textContent = 'vs Computer';
            gameModeDisplay.style.color = '#f56565';
        } else {
            difficultySelector.style.display = 'none';
            gameModeDisplay.textContent = 'Multiplayer';
            gameModeDisplay.style.color = '#667eea';
        }
    }

    // Update move count
    function updateMoveCount() {
        moveCountEl.textContent = gameState.moveCount;
    }

    // Save scores to localStorage
    function saveScoresToStorage() {
        localStorage.setItem('ticTacToeScores', JSON.stringify(gameState.scores));
    }

    // Load scores from localStorage
    function loadScoresFromStorage() {
        const savedScores = JSON.parse(localStorage.getItem('ticTacToeScores'));
        if (savedScores) {
            gameState.scores = savedScores;
            scoreXEl.textContent = savedScores.x;
            scoreOEl.textContent = savedScores.o;
            scoreDrawEl.textContent = savedScores.draw;
        }
    }

    // Show win modal
    function showWinModal(winner) {
        winTitle.textContent = `${winner} Wins!`;
        
        if (gameState.gameMode === 'computer' && winner === 'O') {
            winMessage.textContent = `Computer wins! Better luck next time!`;
        } else if (gameState.gameMode === 'computer' && winner === 'X') {
            winMessage.textContent = `You win! Congratulations!`;
        } else {
            winMessage.textContent = `Player ${winner} has won the game!`;
        }
        
        // Set winner icon
        winnerIcon.innerHTML = winner === 'X' 
            ? '<i class="fas fa-times" style="color: #667eea;"></i>'
            : '<i class="fas fa-circle" style="color: #f56565;"></i>';
        
        // Update modal scores
        modalScoreX.textContent = gameState.scores.x;
        modalScoreO.textContent = gameState.scores.o;
        modalScoreDraw.textContent = gameState.scores.draw;
        
        // Show modal with animation
        winModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    // Show draw modal
    function showDrawModal() {
        // Update modal scores
        drawModalScoreX.textContent = gameState.scores.x;
        drawModalScoreO.textContent = gameState.scores.o;
        drawModalScoreDraw.textContent = gameState.scores.draw;
        
        // Show modal with animation
        drawModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    // Hide modal
    function hideModal(modal) {
        modal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }

    // Restart game
    function restartGame() {
        gameState.board = Array(9).fill('');
        gameState.currentPlayer = 'X';
        gameState.gameActive = true;
        gameState.moveCount = 0;
        gameState.roundCount++;
        gameState.isComputerThinking = false;
        
        computerThinking.style.display = 'none';
        roundCountEl.textContent = gameState.roundCount;
        
        initGame();
    }

    // Reset all scores
    function resetScores() {
        if (confirm('Are you sure you want to reset all scores? This cannot be undone.')) {
            gameState.scores = { x: 0, o: 0, draw: 0 };
            scoreXEl.textContent = '0';
            scoreOEl.textContent = '0';
            scoreDrawEl.textContent = '0';
            localStorage.setItem('ticTacToeScores', JSON.stringify(gameState.scores));
            restartGame();
        }
    }

    // Game mode event handlers
    multiplayerBtn.addEventListener('click', () => {
        gameState.gameMode = 'multiplayer';
        multiplayerBtn.classList.add('active');
        computerBtn.classList.remove('active');
        updateGameModeUI();
        restartGame();
    });

    computerBtn.addEventListener('click', () => {
        gameState.gameMode = 'computer';
        computerBtn.classList.add('active');
        multiplayerBtn.classList.remove('active');
        updateGameModeUI();
        restartGame();
    });

    // Difficulty event handlers
    difficultyBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            difficultyBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            gameState.difficulty = btn.dataset.difficulty;
            
            // Add difficulty class for color coding
            btn.classList.add(gameState.difficulty);
        });
    });

    // Modal event listeners
    document.getElementById('close-modal').addEventListener('click', () => hideModal(winModal));
    document.getElementById('close-draw-modal').addEventListener('click', () => hideModal(drawModal));
    
    document.getElementById('play-again-btn').addEventListener('click', () => {
        hideModal(winModal);
        restartGame();
    });
    
    document.getElementById('continue-btn').addEventListener('click', () => {
        hideModal(winModal);
    });
    
    document.getElementById('play-again-draw-btn').addEventListener('click', () => {
        hideModal(drawModal);
        restartGame();
    });
    
    document.getElementById('continue-draw-btn').addEventListener('click', () => {
        hideModal(drawModal);
    });
    
    // Close modals when clicking outside
    [winModal, drawModal].forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                hideModal(modal);
            }
        });
    });

    // Event listeners for buttons
    restartBtn.addEventListener('click', restartGame);
    resetScoreBtn.addEventListener('click', resetScores);

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === 'r' || e.key === 'R') {
            restartGame();
        }
        if (e.key === 'Escape') {
            hideModal(winModal);
            hideModal(drawModal);
        }
        if (e.key === 'Delete' && (e.ctrlKey || e.metaKey)) {
            resetScores();
        }
    });

    // Footer initialization
    function initFooter() {
        document.getElementById('current-year').textContent = new Date().getFullYear();
        const creatorName = document.getElementById('creator-name');
        creatorName.textContent = 'Your Name';
        creatorName.setAttribute('title', 'Click to see the magic! ✨');
        
        creatorName.addEventListener('click', function() {
            this.style.transform = 'scale(1.1)';
            setTimeout(() => {
                this.style.transform = 'scale(1)';
            }, 200);
        });
    }

    // Initialize the game
    initGame();
    initFooter();
});
























// ========= SPLASH SCREEN WITH QUESTIONS (USER CONTROLLED - NO AUTO TIMER) =========
(function initQuestionSplash() {
    const splashDiv = document.getElementById('splashOverlay');
    const questionTextDiv = document.getElementById('questionText');
    const optionsContainer = document.getElementById('optionsContainer');
    const finalStartBtn = document.getElementById('finalStartBtn');
    const stepIndicator = document.getElementById('stepIndicator');

    if (!splashDiv) return;

    let currentStep = 0;
    let userAnswers = {};

    const questions = [
        { text: "🎯 Choose your play style:", options: ["⚡ Aggressive", "🧠 Strategic", "🎲 Random"] },
        { text: "🤖 AI difficulty preference:", options: ["😈 Hard", "⚖️ Medium", "🍃 Easy"] },
        { text: "✨ Your battle spirit:", options: ["🏆 Champion", "🎭 Trickster", "🔥 Focused"] }
    ];

    function renderStep() {
        if (currentStep < questions.length) {
            const q = questions[currentStep];
            questionTextDiv.innerHTML = `<i class="fas fa-question-circle"></i> ${q.text}`;
            optionsContainer.innerHTML = q.options.map(opt => 
                `<button class="quiz-btn" data-val="${opt}">${opt}</button>`
            ).join('');
            stepIndicator.innerText = `${currentStep + 1} / ${questions.length}`;
            finalStartBtn.style.display = 'none';
            
            // Add click listeners to all option buttons
            document.querySelectorAll('.quiz-btn').forEach(btn => {
                btn.addEventListener('click', function onClickHandler(e) {
                    const selected = this.getAttribute('data-val');
                    userAnswers[`q${currentStep + 1}`] = selected;
                    currentStep++;
                    
                    if (currentStep === questions.length) {
                        // All questions answered - show Enter Game button
                        questionTextDiv.innerHTML = `<i class="fas fa-check-circle"></i> Ready, ${userAnswers.q1?.split(' ')[0] || 'warrior'}!`;
                        optionsContainer.innerHTML = `<div style="color:#667eea; font-size:0.8rem; padding:10px;">✨ ${Object.values(userAnswers).join(' · ')} ✨</div>`;
                        finalStartBtn.style.display = 'flex';
                        stepIndicator.innerText = "click ENTER to begin";
                    } else {
                        renderStep();
                    }
                    
                    // Clean up to prevent multiple listeners
                    document.querySelectorAll('.quiz-btn').forEach(btn => {
                        btn.removeEventListener('click', onClickHandler);
                    });
                });
            });
        }
    }

    // When user clicks "Enter Game", hide splash screen
    finalStartBtn.addEventListener('click', () => {
        splashDiv.classList.add('hide-splash');
        setTimeout(() => {
            if (splashDiv.parentNode) splashDiv.style.display = 'none';
        }, 500);
    });

    // Start the first question (NO AUTO TIMER)
    renderStep();
})();

// ========= THEN YOUR EXISTING GAME CODE CONTINUES BELOW =========