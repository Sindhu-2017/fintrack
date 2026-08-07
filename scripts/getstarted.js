document.addEventListener('DOMContentLoaded', () => {
    const existingProfile = localStorage.getItem('fintrackUserProfile');
    if (existingProfile) {
        window.location.href = 'dashboard.html';
        return; 
    }

    const form = document.getElementById('onboardingForm');
    const steps = document.querySelectorAll('.onboarding-step');
    const nextBtn = document.getElementById('obNext');
    const backBtn = document.getElementById('obBack');
    const submitBtn = document.getElementById('obSubmit');
    const progressBar = document.getElementById('onboardingBar');
    const stepLabel = document.getElementById('onboardingStepLabel');
    const riskOptions = document.querySelectorAll('.risk-option');

    let currentStep = 1;
    const totalSteps = steps.length;
    let selectedRisk = null;

    riskOptions.forEach(option => {
        option.addEventListener('click', () => {
            riskOptions.forEach(opt => opt.classList.remove('selected'));
            option.classList.add('selected');
            selectedRisk = option.dataset.risk;
        });
    });

    const validateStep = (stepIndex) => {
        const currentStepEl = document.querySelector(`.onboarding-step[data-step="${stepIndex}"]`);
        const inputs = currentStepEl.querySelectorAll('input[required], select[required]');
        let isValid = true;

        inputs.forEach(input => {
            if (!input.checkValidity()) {
                input.reportValidity();
                isValid = false;
            }
        });
        if (stepIndex === 3 && !selectedRisk) {
            alert('Please select an investment risk level to continue.');
            isValid = false;
        }
        return isValid;
    };

    const updateUI = () => {
        const progressPercentage = (currentStep / totalSteps) * 100;
        progressBar.style.width = `${progressPercentage}%`;
        stepLabel.textContent = `Step ${currentStep} of ${totalSteps}`;

        steps.forEach(step => {
            if (parseInt(step.dataset.step) === currentStep) {
                step.classList.add('active');
            } else {
                step.classList.remove('active');
            }
        });

        if (currentStep === 1) {
            backBtn.style.visibility = 'hidden';
        } else {
            backBtn.style.visibility = 'visible';
        }

        if (currentStep === totalSteps) {
            nextBtn.classList.add('d-none');
            submitBtn.classList.remove('d-none');
        } else {
            nextBtn.classList.remove('d-none');
            submitBtn.classList.add('d-none');
        }
    };

    nextBtn.addEventListener('click', () => {
        if (validateStep(currentStep)) {
            currentStep++;
            updateUI();
        }
    });

    backBtn.addEventListener('click', () => {
        if (currentStep > 1) {
            currentStep--;
            updateUI();
        }
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        if (validateStep(currentStep)) {
            const formData = {
                name: document.getElementById('ob-name').value,
                age: document.getElementById('ob-age').value,
                maritalStatus: document.getElementById('ob-marital').value,
                occupation: document.getElementById('ob-occupation').value,
                dependents: document.getElementById('ob-dependents').value,
                income: document.getElementById('ob-income').value,
                goal: document.getElementById('ob-goal').value,
                riskLevel: selectedRisk
            };

            localStorage.setItem('fintrackUserProfile', JSON.stringify(formData));
            
            submitBtn.innerHTML = 'Building dashboard... <i class="bi bi-hourglass-split"></i>';
            submitBtn.disabled = true;
 
            setTimeout(() => {
                window.location.href = 'dashboard.html'; 
            }, 1500);
        }
    });

    updateUI();
});