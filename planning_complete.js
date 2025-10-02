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
