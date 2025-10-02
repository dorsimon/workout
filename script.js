// Workout Tracker Application
class WorkoutTracker {
    constructor() {
        this.workouts = this.loadWorkouts();
        this.exercises = this.loadExercises();
        this.isGoogleDriveConnected = false;
        this.googleDriveApi = null;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateAccountInfo();
        this.populateExerciseFilter();
        this.setDefaultDate();
        this.loadGoogleDriveAPI();
        this.loadPlanningData?.();
    }

    // Event Listeners
    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        // Account tab
        document.getElementById('connect-drive').addEventListener('click', () => this.connectGoogleDrive());
        document.getElementById('export-data').addEventListener('click', () => this.exportData());

        // Workout tab
        document.getElementById('add-exercise').addEventListener('click', () => this.addExercise());
        document.getElementById('save-workout').addEventListener('click', () => this.saveWorkout());
        document.getElementById('clear-form').addEventListener('click', () => this.clearForm());

         // Review tab
         document.getElementById('apply-filters').addEventListener('click', () => this.applyFilters());

         // Planning tab
         const primaryObjective = document.getElementById('primary-objective');
         if (primaryObjective) {
             primaryObjective.addEventListener('change', () => this.onPrimaryObjectiveChange());
         }
         const genPlanBtn = document.getElementById('generate-plan');
         if (genPlanBtn) genPlanBtn.addEventListener('click', () => this.generateWorkoutPlan());
         const savePlanBtn = document.getElementById('save-plan');
         if (savePlanBtn) savePlanBtn.addEventListener('click', () => this.saveWorkoutPlan());
         const clearPlanBtn = document.getElementById('clear-plan');
         if (clearPlanBtn) clearPlanBtn.addEventListener('click', () => this.clearWorkoutPlan());
     }

    // Tab Management
    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab panels
        document.querySelectorAll('.tab-panel').forEach(panel => {
            panel.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');

        // Load tab-specific data
        if (tabName === 'review') {
            this.loadReviewData();
        } else if (tabName === 'plan') {
            this.loadPlanningData();
        }
    }

    // Data Management
    loadWorkouts() {
        const data = localStorage.getItem('workoutTracker_workouts');
        return data ? JSON.parse(data) : [];
    }

    saveWorkouts() {
        localStorage.setItem('workoutTracker_workouts', JSON.stringify(this.workouts));
        this.syncToGoogleDrive();
    }

    loadExercises() {
        const data = localStorage.getItem('workoutTracker_exercises');
        return data ? JSON.parse(data) : [];
    }

    saveExercises() {
        localStorage.setItem('workoutTracker_exercises', JSON.stringify(this.exercises));
    }

    // Google Drive Integration
    async loadGoogleDriveAPI() {
        try {
            await new Promise((resolve, reject) => {
                gapi.load('client:auth2', {
                    callback: resolve,
                    onerror: reject
                });
            });

            await gapi.client.init({
                apiKey: 'AIzaSyCispxLWoWlphVvxSJOk6mFHug1BXefpfU', // Replace with your Google API key
                clientId: '304247571945-glam4ssok5k42bjmk838pofvv66jasku.apps.googleusercontent.com', // Replace with your Google Client ID
                discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/drive/v3/rest'],
                scope: 'https://www.googleapis.com/auth/drive.file'
            });

            this.googleDriveApi = gapi.client;
            this.updateDriveStatus();
        } catch (error) {
            console.error('Failed to load Google Drive API:', error);
            this.showToast('Failed to load Google Drive API', 'error');
        }
    }

    async connectGoogleDrive() {
        try {
            this.showLoading(true);
            
            if (!this.googleDriveApi) {
                await this.loadGoogleDriveAPI();
            }

            const authInstance = gapi.auth2.getAuthInstance();
            const user = await authInstance.signIn();
            
            this.isGoogleDriveConnected = true;
            this.updateDriveStatus();
            this.syncToGoogleDrive();
            
            this.showToast('Successfully connected to Google Drive!', 'success');
        } catch (error) {
            console.error('Google Drive connection failed:', error);
            this.showToast('Failed to connect to Google Drive', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async syncToGoogleDrive() {
        if (!this.isGoogleDriveConnected || !this.googleDriveApi) return;

        try {
            const data = {
                workouts: this.workouts,
                exercises: this.exercises,
                lastSync: new Date().toISOString()
            };

            // Check if file exists
            const response = await this.googleDriveApi.drive.files.list({
                q: "name='workout_tracker_data.json' and trashed=false"
            });

            const fileId = response.result.files[0]?.id;
            const fileContent = JSON.stringify(data, null, 2);
            const blob = new Blob([fileContent], { type: 'application/json' });

            if (fileId) {
                // Update existing file
                await this.googleDriveApi.drive.files.update({
                    fileId: fileId,
                    media: {
                        mimeType: 'application/json',
                        body: blob
                    }
                });
            } else {
                // Create new file
                const metadata = {
                    name: 'workout_tracker_data.json',
                    parents: ['appDataFolder']
                };

                await this.googleDriveApi.drive.files.create({
                    resource: metadata,
                    media: {
                        mimeType: 'application/json',
                        body: blob
                    }
                });
            }

            console.log('Data synced to Google Drive');
        } catch (error) {
            console.error('Failed to sync to Google Drive:', error);
        }
    }

    updateDriveStatus() {
        const statusElement = document.getElementById('drive-status');
        const connectButton = document.getElementById('connect-drive');
        
        if (this.isGoogleDriveConnected) {
            statusElement.textContent = 'Connected';
            statusElement.style.color = '#28a745';
            connectButton.textContent = 'Reconnect';
        } else {
            statusElement.textContent = 'Not Connected';
            statusElement.style.color = '#dc3545';
            connectButton.innerHTML = '<i class="fab fa-google-drive"></i> Connect to Google Drive';
        }
    }

    // Workout Management
    setDefaultDate() {
        const dateInput = document.getElementById('workout-date');
        const today = new Date().toISOString().split('T')[0];
        dateInput.value = today;
    }

    addExercise() {
        const exercisesList = document.getElementById('exercises-list');
        const template = document.getElementById('exercise-template');
        const exerciseCount = exercisesList.children.length + 1;
        
        const exerciseElement = template.content.cloneNode(true);
        exerciseElement.querySelector('.exercise-number').textContent = exerciseCount;
        
        // Setup autocomplete for exercise name
        const nameInput = exerciseElement.querySelector('.exercise-name');
        this.setupAutocomplete(nameInput);
        
        // Setup remove button
        const removeBtn = exerciseElement.querySelector('.remove-exercise');
        removeBtn.addEventListener('click', () => {
            exerciseElement.querySelector('.exercise-item').remove();
            this.updateExerciseNumbers();
        });
        
        exercisesList.appendChild(exerciseElement);
    }

    updateExerciseNumbers() {
        const exercises = document.querySelectorAll('.exercise-item');
        exercises.forEach((exercise, index) => {
            exercise.querySelector('.exercise-number').textContent = index + 1;
        });
    }

    setupAutocomplete(input) {
        input.addEventListener('input', (e) => {
            const value = e.target.value.toLowerCase();
            const suggestions = this.exercises.filter(exercise => 
                exercise.toLowerCase().includes(value)
            ).slice(0, 5);

            this.showSuggestions(e.target, suggestions);
        });

        input.addEventListener('blur', (e) => {
            setTimeout(() => {
                this.hideSuggestions(e.target);
            }, 200);
        });
    }

    showSuggestions(input, suggestions) {
        const container = input.closest('.autocomplete-container');
        const suggestionsDiv = container.querySelector('.autocomplete-suggestions');
        
        if (suggestions.length === 0) {
            suggestionsDiv.classList.remove('show');
            return;
        }

        suggestionsDiv.innerHTML = suggestions.map(suggestion => 
            `<div class="suggestion-item" data-value="${suggestion}">${suggestion}</div>`
        ).join('');

        suggestionsDiv.classList.add('show');

        // Add click listeners to suggestions
        suggestionsDiv.querySelectorAll('.suggestion-item').forEach(item => {
            item.addEventListener('click', (e) => {
                input.value = e.target.dataset.value;
                suggestionsDiv.classList.remove('show');
            });
        });
    }

    hideSuggestions(input) {
        const container = input.closest('.autocomplete-container');
        const suggestionsDiv = container.querySelector('.autocomplete-suggestions');
        suggestionsDiv.classList.remove('show');
    }

    saveWorkout() {
        const date = document.getElementById('workout-date').value;
        if (!date) {
            this.showToast('Please select a date', 'error');
            return;
        }

        const exerciseElements = document.querySelectorAll('.exercise-item');
        if (exerciseElements.length === 0) {
            this.showToast('Please add at least one exercise', 'error');
            return;
        }

        const exercises = [];
        let isValid = true;

        exerciseElements.forEach((element, index) => {
            const name = element.querySelector('.exercise-name').value.trim();
            const sets = parseInt(element.querySelector('.exercise-sets').value);
            const reps = parseInt(element.querySelector('.exercise-reps').value);
            const weight = parseFloat(element.querySelector('.exercise-weight').value);

            if (!name) {
                this.showToast(`Please enter exercise name for exercise ${index + 1}`, 'error');
                isValid = false;
                return;
            }

            exercises.push({ name, sets, reps, weight });

            // Add to exercises list if not already present
            if (!this.exercises.includes(name)) {
                this.exercises.push(name);
            }
        });

        if (!isValid) return;

        const workout = {
            id: Date.now(),
            date,
            exercises,
            createdAt: new Date().toISOString()
        };

        this.workouts.push(workout);
        this.workouts.sort((a, b) => new Date(b.date) - new Date(a.date));

        this.saveWorkouts();
        this.saveExercises();
        this.updateAccountInfo();
        this.populateExerciseFilter();
        this.loadPlanningData();
        this.clearForm();

        this.showToast('Workout saved successfully!', 'success');
    }

    clearForm() {
        document.getElementById('workout-date').value = new Date().toISOString().split('T')[0];
        document.getElementById('exercises-list').innerHTML = '';
        this.addExercise(); // Add one default exercise
    }

    // Account Info
    updateAccountInfo() {
        document.getElementById('total-workouts').textContent = this.workouts.length;
        document.getElementById('total-exercises').textContent = this.exercises.length;
        
        const lastWorkout = this.workouts[0];
        document.getElementById('last-workout').textContent = lastWorkout ? 
            new Date(lastWorkout.date).toLocaleDateString() : 'Never';

        const dataSize = JSON.stringify(this.workouts).length + JSON.stringify(this.exercises).length;
        document.getElementById('data-size').textContent = `${(dataSize / 1024).toFixed(1)} KB`;
    }

    populateExerciseFilter() {
        const filter = document.getElementById('exercise-filter');
        const currentValue = filter.value;
        
        filter.innerHTML = '<option value="">All Exercises</option>';
        this.exercises.forEach(exercise => {
            const option = document.createElement('option');
            option.value = exercise;
            option.textContent = exercise;
            filter.appendChild(option);
        });
        
        filter.value = currentValue;
    }
    // Planning tab data loading
    loadPlanningData() {
        this.populatePrimaryObjective();
        this.populateSecondaryObjectives();
    }

    populatePrimaryObjective() {
        const select = document.getElementById('primary-objective');
        if (!select) return;
        const currentValue = select.value;
        select.innerHTML = '<option value="">Select an exercise...</option>';
        // Ensure unique and stable order
        const unique = Array.from(new Set(this.exercises)).sort((a, b) => a.localeCompare(b));
        unique.forEach(exercise => {
            const option = document.createElement('option');
            option.value = exercise;
            option.textContent = exercise;
            select.appendChild(option);
        });
        // Preserve selection if still present
        if (unique.includes(currentValue)) {
            select.value = currentValue;
        }
    }

    populateSecondaryObjectives() {
        const container = document.getElementById('secondary-objectives');
        if (!container) return;
        container.innerHTML = '';
        const unique = Array.from(new Set(this.exercises)).sort((a, b) => a.localeCompare(b));
        unique.forEach(exercise => {
            const id = `secondary-${exercise.replace(/\s+/g, '-')}`;
            const item = document.createElement('div');
            item.className = 'checkbox-item';
            item.innerHTML = `
                <input type="checkbox" id="${id}" value="${exercise}">
                <label for="${id}">${exercise}</label>
            `;
            container.appendChild(item);
        });
    }

    // Planning helpers
    onPrimaryObjectiveChange() {
        const primaryExercise = document.getElementById('primary-objective')?.value;
        if (primaryExercise) {
            this.generateAnalysis(primaryExercise);
        } else {
            this.clearAnalysis();
        }
    }

    clearAnalysis() {
        const container = document.getElementById('ai-analysis');
        if (!container) return;
        container.innerHTML = `
            <div class="analysis-placeholder">
                <i class="fas fa-robot"></i>
                <p>Select your primary objective to get AI-powered workout recommendations</p>
            </div>
        `;
    }

    // Complete Planning Methods - Replace the placeholder methods in script.js

generateWorkoutPlan() {
    const primaryExercise = document.getElementById('primary-objective').value;
    const focus = document.getElementById('workout-focus').value;
    const duration = parseInt(document.getElementById('workout-duration').value);
    
    if (!primaryExercise) {
        this.showToast('Please select a primary exercise objective', 'error');
        return;
    }
    
    const plan = this.createWorkoutPlan(primaryExercise, focus, duration);
    this.displayWorkoutPlan(plan);
    
    document.getElementById('save-plan').disabled = false;
    this.showToast('Workout plan generated successfully!', 'success');
}

createWorkoutPlan(primaryExercise, focus, duration) {
    const plan = {
        primaryExercise,
        focus,
        duration,
        exercises: [],
        estimatedTime: 0
    };
    
    const primaryExerciseData = this.getExerciseData(primaryExercise);
    const lastPerformance = primaryExerciseData[primaryExerciseData.length - 1];
    
    const primarySets = this.getRecommendedSets(focus);
    const primaryReps = this.getRecommendedReps(focus);
    const primaryWeight = lastPerformance ? 
        Math.min(lastPerformance.weight + 2.5, lastPerformance.weight * 1.05) : 20;
    
    plan.exercises.push({
        name: primaryExercise,
        sets: primarySets,
        reps: primaryReps,
        weight: primaryWeight,
        priority: 'primary',
        reasoning: `Focus exercise for ${focus} training`
    });
    
    plan.estimatedTime += primarySets * 3;
    
    const secondaryObjectives = this.getSelectedSecondaryObjectives();
    const maxSupporting = Math.min(3, Math.floor((duration - plan.estimatedTime) / 15));
    
    for (let i = 0; i < Math.min(maxSupporting, secondaryObjectives.length); i++) {
        const exercise = secondaryObjectives[i];
        const exerciseData = this.getExerciseData(exercise);
        const lastPerf = exerciseData[exerciseData.length - 1];
        
        const sets = Math.max(2, primarySets - 1);
        const reps = this.getRecommendedReps(focus);
        const weight = lastPerf ? 
            Math.min(lastPerf.weight + 1, lastPerf.weight * 1.02) : 15;
        
        plan.exercises.push({
            name: exercise,
            sets,
            reps,
            weight,
            priority: 'supporting',
            reasoning: `Supporting exercise for balanced training`
        });
        
        plan.estimatedTime += sets * 2.5;
    }
    
    return plan;
}

getRecommendedSets(focus) {
    switch (focus) {
        case 'strength': return 4;
        case 'hypertrophy': return 3;
        case 'endurance': return 3;
        case 'power': return 5;
        default: return 3;
    }
}

getRecommendedReps(focus) {
    switch (focus) {
        case 'strength': return 6;
        case 'hypertrophy': return 10;
        case 'endurance': return 15;
        case 'power': return 5;
        default: return 10;
    }
}

getSelectedSecondaryObjectives() {
    const checkboxes = document.querySelectorAll('#secondary-objectives input[type="checkbox"]:checked');
    return Array.from(checkboxes).map(cb => cb.value);
}

displayWorkoutPlan(plan) {
    const container = document.getElementById('workout-plan');
    
    let html = `
        <div class="workout-plan">
            <div class="plan-header">
                <h4>${plan.focus.charAt(0).toUpperCase() + plan.focus.slice(1)} Workout Plan</h4>
                <p>Estimated Duration: ${plan.estimatedTime} minutes | Primary Focus: ${plan.primaryExercise}</p>
            </div>
            <div class="plan-exercises">
    `;
    
    plan.exercises.forEach((exercise, index) => {
        const priorityClass = exercise.priority === 'primary' ? 'primary' : 
                             exercise.priority === 'supporting' ? 'supporting' : 'complementary';
        
        html += `
            <div class="plan-exercise ${priorityClass}">
                <div class="exercise-info">
                    <h5>${index + 1}. ${exercise.name}</h5>
                    <div class="exercise-details">
                        <span>${exercise.sets} sets</span>
                        <span>${exercise.reps} reps</span>
                        <span>${exercise.weight}kg</span>
                        <span>${(exercise.sets * exercise.reps * exercise.weight).toFixed(0)}kg total</span>
                    </div>
                    <div class="exercise-reasoning">
                        <i class="fas fa-lightbulb"></i> ${exercise.reasoning}
                    </div>
                </div>
            </div>
        `;
    });
    
    html += `
            </div>
        </div>
    `;
    
    container.innerHTML = html;
    this.currentPlan = plan;
}

saveWorkoutPlan() {
    if (!this.currentPlan) {
        this.showToast('No workout plan to save', 'error');
        return;
    }
    
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('workout-date').value = today;
    
    document.getElementById('exercises-list').innerHTML = '';
    
    this.currentPlan.exercises.forEach((exercise, index) => {
        this.addExercise();
        
        const exerciseElement = document.querySelectorAll('.exercise-item')[index];
        exerciseElement.querySelector('.exercise-name').value = exercise.name;
        exerciseElement.querySelector('.exercise-sets').value = exercise.sets;
        exerciseElement.querySelector('.exercise-reps').value = exercise.reps;
        exerciseElement.querySelector('.exercise-weight').value = exercise.weight;
    });
    
    this.switchTab('workout');
    this.showToast('Workout plan loaded into workout form!', 'success');
}

clearWorkoutPlan() {
    document.getElementById('primary-objective').value = '';
    document.getElementById('workout-focus').value = 'strength';
    document.getElementById('workout-duration').value = 60;
    
    document.querySelectorAll('#secondary-objectives input[type="checkbox"]').forEach(cb => {
        cb.checked = false;
    });
    
    this.clearAnalysis();
    
    document.getElementById('workout-plan').innerHTML = `
        <div class="plan-placeholder">
            <i class="fas fa-lightbulb"></i>
            <p>Your personalized workout plan will appear here</p>
        </div>
    `;
    
    document.getElementById('save-plan').disabled = true;
    this.currentPlan = null;
}
getExerciseData(exerciseName) {
    const data = [];
    this.workouts.forEach(workout => {
        workout.exercises.forEach(exercise => {
            if (exercise.name === exerciseName) {
                data.push({
                    date: workout.date,
                    weight: exercise.weight,
                    reps: exercise.reps,
                    sets: exercise.sets,
                    volume: exercise.weight * exercise.reps * exercise.sets
                });
            }
        });
    });
    return data.sort((a, b) => new Date(a.date) - new Date(b.date));
}
    // Review and Analytics
    loadReviewData() {
        this.renderProgressCharts();
        this.generateAIInsights();
        this.generateAchievements();
    }

    applyFilters() {
        const exerciseFilter = document.getElementById('exercise-filter').value;
        const dateRange = document.getElementById('date-range').value;
        
        let filteredWorkouts = [...this.workouts];
        
        // Filter by exercise
        if (exerciseFilter) {
            filteredWorkouts = filteredWorkouts.filter(workout =>
                workout.exercises.some(ex => ex.name === exerciseFilter)
            );
        }
        
        // Filter by date range
        if (dateRange !== 'all') {
            const days = parseInt(dateRange);
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - days);
            
            filteredWorkouts = filteredWorkouts.filter(workout =>
                new Date(workout.date) >= cutoffDate
            );
        }
        
        this.renderFilteredCharts(filteredWorkouts);
    }

    renderProgressCharts() {
        const container = document.getElementById('progress-charts');
        
        if (this.workouts.length === 0) {
            container.innerHTML = '<div class="chart-placeholder">No workout data available. Start adding workouts to see your progress!</div>';
            return;
        }

        // Create exercise progress chart
        const exerciseProgress = this.calculateExerciseProgress();
        const chartHTML = this.createProgressChartHTML(exerciseProgress);
        
        container.innerHTML = chartHTML;
    }

    renderFilteredCharts(filteredWorkouts) {
        const container = document.getElementById('progress-charts');
        
        if (filteredWorkouts.length === 0) {
            container.innerHTML = '<div class="chart-placeholder">No data available for the selected filters.</div>';
            return;
        }

        const exerciseProgress = this.calculateExerciseProgress(filteredWorkouts);
        const chartHTML = this.createProgressChartHTML(exerciseProgress);
        
        container.innerHTML = chartHTML;
    }

    calculateExerciseProgress(workouts = this.workouts) {
        const progress = {};
        
        workouts.forEach(workout => {
            workout.exercises.forEach(exercise => {
                if (!progress[exercise.name]) {
                    progress[exercise.name] = [];
                }
                
                progress[exercise.name].push({
                    date: workout.date,
                    weight: exercise.weight,
                    reps: exercise.reps,
                    sets: exercise.sets,
                    volume: exercise.weight * exercise.reps * exercise.sets
                });
            });
        });
        
        return progress;
    }

    createProgressChartHTML(progress) {
        let html = '<div class="exercise-charts">';
        
        Object.keys(progress).forEach(exerciseName => {
            const data = progress[exerciseName];
            if (data.length < 2) return; // Skip exercises with less than 2 data points
            
            html += `
                <div class="exercise-chart">
                    <h4>${exerciseName}</h4>
                    <div class="chart-data">
                        <div class="data-points">
                            ${data.map(point => `
                                <div class="data-point">
                                    <span class="date">${new Date(point.date).toLocaleDateString()}</span>
                                    <span class="weight">${point.weight}kg</span>
                                    <span class="reps">${point.reps} reps</span>
                                    <span class="volume">${point.volume}kg total</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
        return html;
    }

    generateAIInsights() {
        const container = document.getElementById('ai-insights');
        
        if (this.workouts.length === 0) {
            container.innerHTML = '<div class="insight-card"><p>Start adding workouts to get AI-powered insights!</p></div>';
            return;
        }

        const insights = this.analyzeWorkoutData();
        let html = '';
        
        insights.forEach(insight => {
            html += `
                <div class="insight-card">
                    <h4>${insight.title}</h4>
                    <p>${insight.description}</p>
                </div>
            `;
        });
        
        container.innerHTML = html;
    }

    analyzeWorkoutData() {
        const insights = [];
        const progress = this.calculateExerciseProgress();
        
        // Analyze workout frequency
        const workoutDays = this.workouts.length;
        const daysSinceFirst = Math.ceil((new Date() - new Date(this.workouts[this.workouts.length - 1]?.date)) / (1000 * 60 * 60 * 24));
        const frequency = workoutDays / Math.max(daysSinceFirst, 1);
        
        if (frequency < 0.5) {
            insights.push({
                title: 'Workout Frequency',
                description: `You've worked out ${workoutDays} times in the last ${daysSinceFirst} days. Consider increasing your workout frequency for better results.`
            });
        } else if (frequency > 1) {
            insights.push({
                title: 'Excellent Consistency!',
                description: `Great job! You're averaging ${frequency.toFixed(1)} workouts per day. Keep up the excellent work!`
            });
        }
        
        // Analyze exercise improvements
        Object.keys(progress).forEach(exerciseName => {
            const data = progress[exerciseName];
            if (data.length < 3) return;
            
            const recent = data.slice(-3);
            const older = data.slice(0, -3);
            
            if (older.length > 0) {
                const recentAvg = recent.reduce((sum, d) => sum + d.volume, 0) / recent.length;
                const olderAvg = older.reduce((sum, d) => sum + d.volume, 0) / older.length;
                const improvement = ((recentAvg - olderAvg) / olderAvg) * 100;
                
                if (improvement > 10) {
                    insights.push({
                        title: `${exerciseName} Progress`,
                        description: `Excellent progress! Your ${exerciseName} volume has increased by ${improvement.toFixed(1)}% recently.`
                    });
                } else if (improvement < -10) {
                    insights.push({
                        title: `${exerciseName} Needs Attention`,
                        description: `Your ${exerciseName} performance has decreased by ${Math.abs(improvement).toFixed(1)}%. Consider reviewing your form or increasing rest time.`
                    });
                }
            }
        });
        
        // Exercise correlation analysis
        const correlations = this.findExerciseCorrelations();
        if (correlations.length > 0) {
            insights.push({
                title: 'Exercise Correlations',
                description: `We found that ${correlations[0].exercise1} and ${correlations[0].exercise2} tend to improve together. Consider pairing these exercises in your workouts.`
            });
        }
        
        return insights;
    }

    findExerciseCorrelations() {
        const correlations = [];
        const progress = this.calculateExerciseProgress();
        const exercises = Object.keys(progress);
        
        for (let i = 0; i < exercises.length; i++) {
            for (let j = i + 1; j < exercises.length; j++) {
                const ex1 = exercises[i];
                const ex2 = exercises[j];
                const data1 = progress[ex1];
                const data2 = progress[ex2];
                
                if (data1.length >= 3 && data2.length >= 3) {
                    const correlation = this.calculateCorrelation(data1, data2);
                    if (Math.abs(correlation) > 0.7) {
                        correlations.push({
                            exercise1: ex1,
                            exercise2: ex2,
                            correlation: correlation
                        });
                    }
                }
            }
        }
        
        return correlations.sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation));
    }

    calculateCorrelation(data1, data2) {
        // Simple correlation calculation based on volume trends
        const volumes1 = data1.map(d => d.volume);
        const volumes2 = data2.map(d => d.volume);
        
        const mean1 = volumes1.reduce((sum, v) => sum + v, 0) / volumes1.length;
        const mean2 = volumes2.reduce((sum, v) => sum + v, 0) / volumes2.length;
        
        let numerator = 0;
        let denom1 = 0;
        let denom2 = 0;
        
        for (let i = 0; i < Math.min(volumes1.length, volumes2.length); i++) {
            const diff1 = volumes1[i] - mean1;
            const diff2 = volumes2[i] - mean2;
            numerator += diff1 * diff2;
            denom1 += diff1 * diff1;
            denom2 += diff2 * diff2;
        }
        
        return numerator / Math.sqrt(denom1 * denom2);
    }

    generateAchievements() {
        const container = document.getElementById('achievements');
        const achievements = this.calculateAchievements();
        
        let html = '';
        achievements.forEach(achievement => {
            html += `
                <div class="achievement-card">
                    <h4>${achievement.title}</h4>
                    <p>${achievement.description}</p>
                </div>
            `;
        });
        
        container.innerHTML = html;
    }

    calculateAchievements() {
        const achievements = [];
        
        // Workout streak
        const streak = this.calculateWorkoutStreak();
        if (streak >= 7) {
            achievements.push({
                title: '🔥 7-Day Streak',
                description: `Amazing! You've worked out for ${streak} consecutive days.`
            });
        }
        
        // Total workouts
        if (this.workouts.length >= 50) {
            achievements.push({
                title: '💪 50 Workouts',
                description: `Congratulations! You've completed ${this.workouts.length} workouts.`
            });
        }
        
        // Exercise variety
        if (this.exercises.length >= 10) {
            achievements.push({
                title: '🎯 Exercise Variety',
                description: `Great variety! You've performed ${this.exercises.length} different exercises.`
            });
        }
        
        // Weight progression
        const weightProgression = this.calculateWeightProgression();
        if (weightProgression > 0) {
            achievements.push({
                title: '📈 Weight Progression',
                description: `Excellent! You've increased your average weight by ${weightProgression.toFixed(1)}kg.`
            });
        }
        
        return achievements;
    }

    calculateWorkoutStreak() {
        if (this.workouts.length === 0) return 0;
        
        const sortedWorkouts = [...this.workouts].sort((a, b) => new Date(b.date) - new Date(a.date));
        let streak = 0;
        let currentDate = new Date();
        
        for (const workout of sortedWorkouts) {
            const workoutDate = new Date(workout.date);
            const daysDiff = Math.floor((currentDate - workoutDate) / (1000 * 60 * 60 * 24));
            
            if (daysDiff === streak) {
                streak++;
                currentDate = workoutDate;
            } else {
                break;
            }
        }
        
        return streak;
    }

    calculateWeightProgression() {
        if (this.workouts.length < 2) return 0;
        
        const firstWorkout = this.workouts[this.workouts.length - 1];
        const lastWorkout = this.workouts[0];
        
        const firstAvgWeight = firstWorkout.exercises.reduce((sum, ex) => sum + ex.weight, 0) / firstWorkout.exercises.length;
        const lastAvgWeight = lastWorkout.exercises.reduce((sum, ex) => sum + ex.weight, 0) / lastWorkout.exercises.length;
        
        return lastAvgWeight - firstAvgWeight;
    }

    // Utility Functions
    exportData() {
        const format = document.getElementById('export-format').value;
        const date = new Date().toISOString().split('T')[0];
        
        let content, mimeType, filename;
        
        switch (format) {
            case 'json':
                content = JSON.stringify({
                    workouts: this.workouts,
                    exercises: this.exercises,
                    exportDate: new Date().toISOString()
                }, null, 2);
                mimeType = 'application/json';
                filename = `workout_data_${date}.json`;
                break;
                
            case 'csv':
                content = this.generateCSV();
                mimeType = 'text/csv';
                filename = `workout_data_${date}.csv`;
                break;
                
            case 'txt':
                content = this.generateTXT();
                mimeType = 'text/plain';
                filename = `workout_data_${date}.txt`;
                break;
                
            case 'xlsx':
                this.generateXLSX();
                return; // XLSX generation handles download separately
                
            default:
                this.showToast('Invalid export format', 'error');
                return;
        }
        
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast(`Data exported as ${format.toUpperCase()} successfully!`, 'success');
    }

    generateCSV() {
        const headers = ['Date', 'Exercise', 'Sets', 'Reps', 'Weight (kg)', 'Volume (kg)', 'Workout ID'];
        const rows = [headers.join(',')];
        
        this.workouts.forEach(workout => {
            workout.exercises.forEach(exercise => {
                const volume = exercise.weight * exercise.reps * exercise.sets;
                const row = [
                    workout.date,
                    `"${exercise.name}"`,
                    exercise.sets,
                    exercise.reps,
                    exercise.weight,
                    volume,
                    workout.id
                ];
                rows.push(row.join(','));
            });
        });
        
        return rows.join('\n');
    }

    generateTXT() {
        let content = 'WORKOUT TRACKER DATA EXPORT\n';
        content += '='.repeat(50) + '\n\n';
        content += `Export Date: ${new Date().toLocaleString()}\n`;
        content += `Total Workouts: ${this.workouts.length}\n`;
        content += `Total Exercises: ${this.exercises.length}\n\n`;
        
        content += 'EXERCISE LIST:\n';
        content += '-'.repeat(20) + '\n';
        this.exercises.forEach((exercise, index) => {
            content += `${index + 1}. ${exercise}\n`;
        });
        
        content += '\n\nWORKOUT HISTORY:\n';
        content += '='.repeat(50) + '\n\n';
        
        this.workouts.forEach((workout, index) => {
            content += `Workout ${index + 1} - ${new Date(workout.date).toLocaleDateString()}\n`;
            content += '-'.repeat(40) + '\n';
            
            workout.exercises.forEach((exercise, exIndex) => {
                const volume = exercise.weight * exercise.reps * exercise.sets;
                content += `  ${exIndex + 1}. ${exercise.name}\n`;
                content += `     Sets: ${exercise.sets} | Reps: ${exercise.reps} | Weight: ${exercise.weight}kg\n`;
                content += `     Volume: ${volume}kg\n\n`;
            });
            content += '\n';
        });
        
        return content;
    }

    generateXLSX() {
        // For XLSX, we'll create a simple CSV-like structure that can be opened in Excel
        // In a real implementation, you'd use a library like SheetJS
        const csvContent = this.generateCSV();
        
        // Create a BOM (Byte Order Mark) for UTF-8 to ensure proper Excel compatibility
        const BOM = '\uFEFF';
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `workout_data_${new Date().toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('Data exported as Excel file successfully!', 'success');
    }

    showLoading(show) {
        const overlay = document.getElementById('loading-overlay');
        if (show) {
            overlay.classList.add('show');
        } else {
            overlay.classList.remove('show');
        }
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = type === 'success' ? 'check-circle' : 
                    type === 'error' ? 'exclamation-circle' : 
                    type === 'warning' ? 'exclamation-triangle' : 'info-circle';
        
        toast.innerHTML = `
            <i class="fas fa-${icon}"></i>
            <span>${message}</span>
        `;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 5000);
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    window.workoutTracker = new WorkoutTracker();
    
    // Add initial exercise
    document.getElementById('add-exercise').click();
});
