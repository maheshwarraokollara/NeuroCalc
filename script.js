// NeuroCalc - AI-Powered Calculator Engine
class NeuroCalc {
    constructor() {
        this.expression = '';
        this.result = '0';
        this.history = JSON.parse(localStorage.getItem('neuro-history') || '[]');
        this.memory = JSON.parse(localStorage.getItem('neuro-memory') || '[]');
        this.snippets = JSON.parse(localStorage.getItem('neuro-snippets') || '{}');
        this.aiEnabled = true;
        this.theme = localStorage.getItem('neuro-theme') || 'neon';
        
        this.initializeElements();
        this.bindEvents();
        this.loadTheme();
        this.updateDisplay();
        this.renderPanel('history');
    }

    initializeElements() {
        this.expressionDisplay = document.getElementById('expressionDisplay');
        this.resultDisplay = document.getElementById('resultDisplay');
        this.aiExplanation = document.getElementById('aiExplanation');
        this.memoryPanel = document.getElementById('memoryPanel');
        this.panelContent = document.getElementById('panelContent');
        this.graphModal = document.getElementById('graphModal');
        this.unitModal = document.getElementById('unitModal');
        this.graphCanvas = document.getElementById('graphCanvas');
        this.graphCtx = this.graphCanvas.getContext('2d');
    }

    bindEvents() {
        // Button clicks
        document.querySelectorAll('.btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleButtonClick(e.target.dataset.action));
        });

        // Keyboard support
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));

        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        
        // AI toggle
        document.getElementById('aiToggle').addEventListener('click', () => this.toggleAI());

        // Panel tabs
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
                e.target.classList.add('active');
                this.renderPanel(e.target.dataset.tab);
            });
        });

        // Modal controls
        document.getElementById('closeGraph').addEventListener('click', () => this.closeModal('graphModal'));
        document.getElementById('closeUnit').addEventListener('click', () => this.closeModal('unitModal'));
        document.getElementById('plotGraph').addEventListener('click', () => this.plotGraph());

        // Unit converter
        document.getElementById('unitCategory').addEventListener('change', () => this.updateUnitOptions());
        document.getElementById('fromValue').addEventListener('input', () => this.convertUnits());
        document.getElementById('fromUnit').addEventListener('change', () => this.convertUnits());
        document.getElementById('toUnit').addEventListener('change', () => this.convertUnits());

        // Click outside modal to close
        [this.graphModal, this.unitModal].forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) this.closeModal(modal.id);
            });
        });
    }

    handleButtonClick(action) {
        if (!action) return;

        switch (action) {
            case 'clear':
                this.clear();
                break;
            case 'backspace':
                this.backspace();
                break;
            case '=':
                this.calculate();
                break;
            case 'graph':
                this.openModal('graphModal');
                break;
            case 'units':
                this.openModal('unitModal');
                this.updateUnitOptions();
                break;
            case 'save':
                this.saveToMemory();
                break;
            case 'ai':
                this.explainWithAI();
                break;
            case 'pi':
                this.appendToExpression('π');
                break;
            case 'sqrt':
                this.appendFunction('sqrt(');
                break;
            case 'pow':
                this.appendToExpression('^');
                break;
            case 'factorial':
                this.appendToExpression('!');
                break;
            case 'sin':
            case 'cos':
            case 'tan':
            case 'log':
            case 'ln':
                this.appendFunction(`${action}(`);
                break;
            default:
                this.appendToExpression(action);
        }
    }

    handleKeyboard(e) {
        const key = e.key;
        e.preventDefault();

        const keyMap = {
            'Enter': '=',
            'Escape': 'clear',
            'Backspace': 'backspace',
            'Delete': 'clear',
            '*': '*',
            '/': '/',
            '+': '+',
            '-': '-',
            '.': '.',
            '(': '(',
            ')': ')',
            '^': 'pow'
        };

        if (key >= '0' && key <= '9') {
            this.handleButtonClick(key);
        } else if (keyMap[key]) {
            this.handleButtonClick(keyMap[key]);
        }
    }

    appendToExpression(value) {
        if (this.expression === '0' && value !== '.') {
            this.expression = value;
        } else {
            this.expression += value;
        }
        this.updateDisplay();
    }

    appendFunction(func) {
        if (this.expression === '0') {
            this.expression = func;
        } else {
            this.expression += func;
        }
        this.updateDisplay();
    }

    clear() {
        this.expression = '';
        this.result = '0';
        this.updateDisplay();
        this.hideAIExplanation();
    }

    backspace() {
        if (this.expression.length > 0) {
            this.expression = this.expression.slice(0, -1);
            if (this.expression === '') {
                this.result = '0';
            }
            this.updateDisplay();
        }
    }

    calculate() {
        if (!this.expression) return;

        try {
            // Replace symbols for math.js
            let expr = this.expression
                .replace(/π/g, 'pi')
                .replace(/×/g, '*')
                .replace(/÷/g, '/')
                .replace(/\^/g, '^')
                .replace(/!/g, '!');

            // Handle implicit multiplication
            expr = expr.replace(/(\d)(\()/g, '$1*$2');
            expr = expr.replace(/(\))(\d)/g, '$1*$2');
            expr = expr.replace(/(\))(\()/g, '$1*$2');

            const result = math.evaluate(expr);
            this.result = this.formatResult(result);
            
            // Add to history
            this.addToHistory(this.expression, this.result);
            
            // AI explanation if enabled
            if (this.aiEnabled) {
                this.generateAIExplanation(this.expression, this.result);
            }

            this.expression = '';
            this.updateDisplay();
            
        } catch (error) {
            this.result = 'Error';
            this.updateDisplay();
            this.showError('Invalid expression');
        }
    }

    formatResult(result) {
        if (typeof result === 'number') {
            if (Math.abs(result) > 1e10 || (Math.abs(result) < 1e-6 && result !== 0)) {
                return result.toExponential(6);
            }
            return parseFloat(result.toPrecision(12)).toString();
        }
        return result.toString();
    }

    updateDisplay() {
        this.expressionDisplay.textContent = this.expression || '0';
        this.resultDisplay.textContent = this.result;
        
        // Animate result display
        this.resultDisplay.style.animation = 'none';
        setTimeout(() => {
            this.resultDisplay.style.animation = 'glow 2s ease-in-out infinite alternate';
        }, 10);
    }

    addToHistory(expression, result) {
        const historyItem = {
            id: Date.now(),
            expression,
            result,
            timestamp: new Date().toLocaleString()
        };
        
        this.history.unshift(historyItem);
        if (this.history.length > 100) {
            this.history = this.history.slice(0, 100);
        }
        
        localStorage.setItem('neuro-history', JSON.stringify(this.history));
        
        // Update panel if history tab is active
        const activeTab = document.querySelector('.tab.active');
        if (activeTab && activeTab.dataset.tab === 'history') {
            this.renderPanel('history');
        }
    }

    saveToMemory() {
        if (this.result === '0' || this.result === 'Error') return;
        
        const label = prompt('Enter a label for this result:') || `Result ${Date.now()}`;
        const memoryItem = {
            id: Date.now(),
            label,
            value: this.result,
            expression: this.expression || 'Direct input',
            timestamp: new Date().toLocaleString()
        };
        
        this.memory.unshift(memoryItem);
        localStorage.setItem('neuro-memory', JSON.stringify(this.memory));
        
        this.showNotification('Saved to memory!');
    }

    generateAIExplanation(expression, result) {
        // Simulate AI explanation generation
        const explanations = [
            `Calculated ${expression} using advanced mathematical algorithms`,
            `Applied order of operations (PEMDAS) to evaluate ${expression}`,
            `Used trigonometric functions and mathematical constants for precision`,
            `Processed complex mathematical expression with high accuracy`,
            `Applied mathematical principles to solve ${expression} = ${result}`
        ];
        
        const explanation = explanations[Math.floor(Math.random() * explanations.length)];
        this.showAIExplanation(explanation);
    }

    showAIExplanation(text) {
        this.aiExplanation.textContent = `🧠 AI Insight: ${text}`;
        this.aiExplanation.classList.add('active');
    }

    hideAIExplanation() {
        this.aiExplanation.classList.remove('active');
    }

    explainWithAI() {
        if (!this.expression && this.result === '0') {
            this.showAIExplanation('Enter an expression to get AI-powered explanations!');
            return;
        }
        
        const currentExpr = this.expression || 'Current result';
        this.showAIExplanation(`This expression involves mathematical operations that can be broken down step by step. The result ${this.result} was calculated using precise algorithms.`);
    }

    renderPanel(type) {
        let content = '';
        
        switch (type) {
            case 'history':
                if (this.history.length === 0) {
                    content = '<div class="empty-state">No calculations yet</div>';
                } else {
                    content = this.history.map(item => `
                        <div class="history-item" onclick="calc.loadFromHistory('${item.expression}', '${item.result}')">
                            <div class="history-expression">${item.expression}</div>
                            <div class="history-result">= ${item.result}</div>
                            <div class="history-time">${item.timestamp}</div>
                        </div>
                    `).join('');
                }
                break;
                
            case 'memory':
                if (this.memory.length === 0) {
                    content = '<div class="empty-state">No saved values</div>';
                } else {
                    content = this.memory.map(item => `
                        <div class="memory-item" onclick="calc.loadFromMemory('${item.value}')">
                            <div class="memory-label">${item.label}</div>
                            <div class="memory-value">${item.value}</div>
                            <div class="memory-time">${item.timestamp}</div>
                        </div>
                    `).join('');
                }
                break;
                
            case 'snippets':
                const snippetKeys = Object.keys(this.snippets);
                if (snippetKeys.length === 0) {
                    content = '<div class="empty-state">No custom snippets</div>';
                } else {
                    content = snippetKeys.map(key => `
                        <div class="snippet-item" onclick="calc.loadSnippet('${key}')">
                            <div class="snippet-name">${key}</div>
                            <div class="snippet-formula">${this.snippets[key]}</div>
                        </div>
                    `).join('');
                }
                break;
        }
        
        this.panelContent.innerHTML = content;
    }

    loadFromHistory(expression, result) {
        this.expression = expression;
        this.result = result;
        this.updateDisplay();
    }

    loadFromMemory(value) {
        this.result = value;
        this.expression = '';
        this.updateDisplay();
    }

    loadSnippet(name) {
        this.expression = this.snippets[name];
        this.updateDisplay();
    }

    toggleTheme() {
        const themes = ['neon', 'minimal'];
        const currentIndex = themes.indexOf(this.theme);
        this.theme = themes[(currentIndex + 1) % themes.length];
        this.loadTheme();
        localStorage.setItem('neuro-theme', this.theme);
    }

    loadTheme() {
        document.body.setAttribute('data-theme', this.theme);
        const themeToggle = document.getElementById('themeToggle');
        themeToggle.textContent = this.theme === 'neon' ? '🌙' : '☀️';
    }

    toggleAI() {
        this.aiEnabled = !this.aiEnabled;
        const aiToggle = document.getElementById('aiToggle');
        aiToggle.style.opacity = this.aiEnabled ? '1' : '0.5';
        
        if (!this.aiEnabled) {
            this.hideAIExplanation();
        }
        
        this.showNotification(`AI explanations ${this.aiEnabled ? 'enabled' : 'disabled'}`);
    }

    openModal(modalId) {
        document.getElementById(modalId).classList.add('active');
    }

    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
    }

    plotGraph() {
        const input = document.getElementById('graphInput').value;
        if (!input) return;

        try {
            this.drawGraph(input);
        } catch (error) {
            this.showError('Invalid function for graphing');
        }
    }

    drawGraph(func) {
        const canvas = this.graphCanvas;
        const ctx = this.graphCtx;
        const width = canvas.width;
        const height = canvas.height;

        // Clear canvas
        ctx.clearRect(0, 0, width, height);
        
        // Set up coordinate system
        const xMin = -10, xMax = 10;
        const yMin = -10, yMax = 10;
        const xScale = width / (xMax - xMin);
        const yScale = height / (yMax - yMin);

        // Draw grid
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        
        for (let x = xMin; x <= xMax; x++) {
            const px = (x - xMin) * xScale;
            ctx.beginPath();
            ctx.moveTo(px, 0);
            ctx.lineTo(px, height);
            ctx.stroke();
        }
        
        for (let y = yMin; y <= yMax; y++) {
            const py = height - (y - yMin) * yScale;
            ctx.beginPath();
            ctx.moveTo(0, py);
            ctx.lineTo(width, py);
            ctx.stroke();
        }

        // Draw axes
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.5)';
        ctx.lineWidth = 2;
        
        // X-axis
        const yZero = height - (0 - yMin) * yScale;
        ctx.beginPath();
        ctx.moveTo(0, yZero);
        ctx.lineTo(width, yZero);
        ctx.stroke();
        
        // Y-axis
        const xZero = (0 - xMin) * xScale;
        ctx.beginPath();
        ctx.moveTo(xZero, 0);
        ctx.lineTo(xZero, height);
        ctx.stroke();

        // Plot function
        ctx.strokeStyle = '#ff0080';
        ctx.lineWidth = 3;
        ctx.beginPath();

        let firstPoint = true;
        for (let px = 0; px < width; px += 2) {
            const x = xMin + (px / xScale);
            try {
                const expression = func.replace(/x/g, `(${x})`).replace(/π/g, 'pi');
                const y = math.evaluate(expression);
                
                if (isFinite(y)) {
                    const py = height - (y - yMin) * yScale;
                    
                    if (py >= 0 && py <= height) {
                        if (firstPoint) {
                            ctx.moveTo(px, py);
                            firstPoint = false;
                        } else {
                            ctx.lineTo(px, py);
                        }
                    }
                }
            } catch (e) {
                // Skip invalid points
            }
        }
        
        ctx.stroke();
    }

    updateUnitOptions() {
        const category = document.getElementById('unitCategory').value;
        const fromUnit = document.getElementById('fromUnit');
        const toUnit = document.getElementById('toUnit');
        
        const units = {
            length: ['m', 'km', 'cm', 'mm', 'in', 'ft', 'yd', 'mi'],
            weight: ['kg', 'g', 'lb', 'oz', 't'],
            temperature: ['°C', '°F', 'K'],
            area: ['m²', 'km²', 'cm²', 'ft²', 'in²', 'acre']
        };
        
        const unitList = units[category] || [];
        
        fromUnit.innerHTML = '';
        toUnit.innerHTML = '';
        
        unitList.forEach(unit => {
            fromUnit.innerHTML += `<option value="${unit}">${unit}</option>`;
            toUnit.innerHTML += `<option value="${unit}">${unit}</option>`;
        });
        
        if (unitList.length > 1) {
            toUnit.selectedIndex = 1;
        }
    }

    convertUnits() {
        const fromValue = parseFloat(document.getElementById('fromValue').value);
        const fromUnit = document.getElementById('fromUnit').value;
        const toUnit = document.getElementById('toUnit').value;
        const category = document.getElementById('unitCategory').value;
        
        if (isNaN(fromValue)) return;
        
        try {
            let result;
            
            if (category === 'temperature') {
                result = this.convertTemperature(fromValue, fromUnit, toUnit);
            } else {
                // Use math.js unit conversion
                const fromExpr = `${fromValue} ${fromUnit}`;
                const converted = math.evaluate(`${fromExpr} to ${toUnit}`);
                result = typeof converted === 'object' ? converted.value : converted;
            }
            
            document.getElementById('toValue').value = this.formatResult(result);
        } catch (error) {
            document.getElementById('toValue').value = 'Error';
        }
    }

    convertTemperature(value, from, to) {
        // Convert to Celsius first
        let celsius;
        switch (from) {
            case '°C': celsius = value; break;
            case '°F': celsius = (value - 32) * 5/9; break;
            case 'K': celsius = value - 273.15; break;
        }
        
        // Convert from Celsius to target
        switch (to) {
            case '°C': return celsius;
            case '°F': return celsius * 9/5 + 32;
            case 'K': return celsius + 273.15;
        }
    }

    showNotification(message) {
        // Create temporary notification
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--neon-cyan);
            color: var(--primary-bg);
            padding: 15px 20px;
            border-radius: 10px;
            font-weight: 600;
            z-index: 10000;
            animation: slideIn 0.3s ease;
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    showError(message) {
        this.showNotification(`❌ ${message}`);
    }
}

// Initialize NeuroCalc
const calc = new NeuroCalc();

// Make it globally accessible for onclick handlers
window.calc = calc;