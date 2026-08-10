$(function () {
  const STORAGE_KEYS = {
    profile: 'fintrackUserProfile',
    expenses: 'fintrack_expenses',
    goals: 'fintrack_goals',
    theme: 'fintrack_theme'
  };

  const API_KEY = "";

  let selectedMonth=new Date();

  const CATEGORY_META = {
    Housing:        { color: '#38BDF8', icon: 'bi-house-door-fill', group: 'needs' },
    Utilities:      { color: '#22D3EE', icon: 'bi-lightning-charge-fill', group: 'needs' },
    Healthcare:     { color: '#FB7185', icon: 'bi-heart-pulse-fill', group: 'needs' },
    Transportation: { color: '#F59E0B', icon: 'bi-car-front-fill', group: 'needs' },
    Food: {color:'#34D399', icon:'bi-basket-fill',group:'needs' },
    Entertainment:  { color: '#A78BFA', icon: 'bi-film', group: 'wants' },
    Shopping:       { color: '#F472B6', icon: 'bi-bag-fill', group: 'wants' },
    Education:      { color: '#818CF8', icon: 'bi-mortarboard-fill', group: 'wants' },
    Other:          { color: '#94A3B8', icon: 'bi-three-dots', group: 'wants' }
  };

  let profile = JSON.parse(localStorage.getItem(STORAGE_KEYS.profile));
  let expenses = JSON.parse(localStorage.getItem(STORAGE_KEYS.expenses)) || [];
  let goals = JSON.parse(localStorage.getItem(STORAGE_KEYS.goals)) || [];
  function saveProfile() {
    localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
  }

  function saveExpenses() {
    localStorage.setItem(STORAGE_KEYS.expenses, JSON.stringify(expenses));
  }
  function saveGoals(){
    localStorage.setItem(STORAGE_KEYS.goals,JSON.stringify(goals));
}

  function formatMoney(amount) {
    amount = Number(amount) || 0;
    return '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 0 });
  }

  function showToast(message) {
    $('#appToastMsg').text(message);
    const toast = new bootstrap.Toast(document.getElementById('appToast'), { delay: 2200 });
    toast.show();
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.theme, theme);
    
    const isDark = (theme === 'dark');
  }

  applyTheme(localStorage.getItem(STORAGE_KEYS.theme) || 'dark');
  $('#themeToggle, #themeToggleMobile').on('click', function () {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
  });

  function getTotalExpenses(expenseList) {
    let total = 0;
    for (let i = 0; i < expenseList.length; i++) {
      total += Number(expenseList[i].amount);
    }
    return total;
  }

  function getCurrentMonthExpenses() {
    return expenses.filter(expense=>{
        const expenseDate = new Date(expense.date);
        return expenseDate.getMonth() === selectedMonth.getMonth()
        &&
        expenseDate.getFullYear() === selectedMonth.getFullYear();
    });
 }

  function computeBudgetSplit() {
    if (!profile) return { needs: 50, wants: 30, save: 20 };
    
    let needs = 50, wants = 30, save = 20;

    if (profile.dependents > 0) {
      const bump = Math.min(profile.dependents * 3, 15);
      needs += bump; 
      wants -= bump * 0.6; 
      save -= bump * 0.4;
    }
    if (profile.occupation === 'student') { wants += 5; save -= 5; }
    if (profile.occupation === 'unemployed') { needs += 10; wants -= 5; save -= 5; }
    if (profile.occupation === 'business' || profile.occupation === 'self-employed') { save += 3; wants -= 3; }
    if (profile.risk === 'high') { save += 5; wants -= 5; }
    if (profile.risk === 'low') { needs += 3; save -= 3; }
    if (profile.marital === 'married') { needs += 4; wants -= 4; }

    needs = Math.max(35, Math.min(needs, 70));
    wants = Math.max(10, wants);
    save = Math.max(5, save);

    const sum = needs + wants + save;
    return {
      needs: Math.round((needs / sum) * 100),
      wants: Math.round((wants / sum) * 100),
      save: Math.round((save / sum) * 100)
    };
  }

  function computeHealthScore(monthExpenses) {
    if (!profile || !profile.income) return { score: 0, breakdown: [] };
    
    const totalExpense = getTotalExpenses(monthExpenses);
    const income = profile.income;
    const savingsRate = Math.max(0, Math.min(1, (income - totalExpense) / income));
    const expenseRatio = Math.min(1, totalExpense / income);
    const split = computeBudgetSplit();

    const savingsPts = Math.min(Math.round((savingsRate / 0.3) * 40), 40);
    const controlPts = Math.round((1 - expenseRatio) * 25);
    const investPts = Math.round(Math.min(split.save / 20, 1) * 15);
    const planningPts = (profile.goal ? 10 : 0) + (profile.risk ? 10 : 0);

    let score = savingsPts + controlPts + investPts + planningPts;
    score = Math.max(0, Math.min(100, score));

    return {
      score: score,
      breakdown: [
        { label: 'Savings rate', value: Math.round(savingsRate * 100) + '%' },
        { label: 'Spending control', value: controlPts + '/25' },
        { label: 'Investment readiness', value: investPts + '/15' },
        { label: 'Planning clarity', value: planningPts + '/20' }
      ]
    };
  }

  function renderDashboard() {
    if (!profile) return;
    
    $('#dashUserName').text(profile.name.split(' ')[0]);

    const monthExp = getCurrentMonthExpenses();
    const totalExpense = getTotalExpenses(monthExp);
    const income = profile.income;
    const goalAllocated = goals.reduce(
        (total, goal) => total + Number(goal.saved || 0),
        0
    );
    const savings = Math.max(
        0,
        income - totalExpense - goalAllocated
    );
    const split = computeBudgetSplit();
    const suggestedInvest = Math.round(income * split.save / 100);

    $('#statIncome').text(formatMoney(income));
    $('#statExpense').text(formatMoney(totalExpense));
    $('#statExpenseNote').text(monthExp.length ? `${monthExp.length} transactions this month` : 'No expenses logged yet');
    $('#statSavings').text(formatMoney(savings));
    $('#statSavingsNote').text(income ? Math.round((savings / income) * 100) + '% of income' : '—');
    $('#statInvest').text(formatMoney(suggestedInvest));
    $('#statInvestNote').text(`${split.save}% · ${profile.risk} risk profile`);

    const health = computeHealthScore(monthExp);
    const circumference = 527.79;
    const offset = circumference * (1 - health.score / 100);
    
    let color = '#FB7185';
    if (health.score >= 70) color = '#10B981';
    else if (health.score >= 40) color = '#F59E0B';

    $('#healthArc').css({ 'stroke-dashoffset': offset, 'stroke': color });
    $('#healthScoreNum').text(health.score);
    
    $('#healthVerdict').text(
      health.score >= 70 ? '🎉 Excellent — you\'re in great shape.' :
      health.score >= 40 ? '👍 On track — a few tweaks will help.' :
      '⚠️ Needs attention — let\'s tighten things up.'
    );

    $('#healthBreakdown').empty();
    health.breakdown.forEach(item => {
      $('#healthBreakdown').append(`<li><span>${item.label}</span><b>${item.value}</b></li>`);
    });
  }

  function renderExpenseTable() {
    const filterCategory = $('#filterCategory').val();
    const sortBy = $('#sortExpenses').val();

    let list = expenses;
    if (filterCategory !== 'all') {
      list = expenses.filter(expense => expense.category === filterCategory);
    }

    list.sort((a, b) => {
      if (sortBy === 'date-desc') return new Date(b.date) - new Date(a.date);
      if (sortBy === 'date-asc') return new Date(a.date) - new Date(b.date);
      if (sortBy === 'amount-desc') return b.amount - a.amount;
      if (sortBy === 'amount-asc') return a.amount - b.amount;
    });

    $('#filteredTotal').text(formatMoney(getTotalExpenses(list)));
    
    const hasExpenses = expenses.length > 0;
    $('#expenseEmptyState').toggleClass('d-none', hasExpenses);
    $('#expenseTable').toggleClass('d-none', !hasExpenses);

    const $body = $('#expenseTableBody').empty();
    
    list.forEach(expense => {
      const meta = CATEGORY_META[expense.category] || CATEGORY_META.Other;
      const formattedDate = new Date(expense.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      
      $body.append(`
        <tr>
          <td><span class="cat-badge" style="color:${meta.color}"><i class="bi ${meta.icon} me-1"></i>${expense.category}</span></td>
          <td>${$('<div>').text(expense.desc).html()}</td>
          <td>${formattedDate}</td>
          <td class="text-end amount-cell">${formatMoney(expense.amount)}</td>
          <td class="text-end row-actions">
            <button class="edit-btn" data-id="${expense.id}" title="Edit"><i class="bi bi-pencil-fill"></i></button>
            <button class="del-btn" data-id="${expense.id}" title="Delete"><i class="bi bi-trash-fill"></i></button>
          </td>
        </tr>
      `);
    });
  }

 function renderBudgetPlanner(){

    if(!profile) return;
    const split = computeBudgetSplit();
    const monthExp = getCurrentMonthExpenses();
    const essentialSpent = getTotalExpenses(
        monthExp.filter(e =>
            ["Housing","Utilities","Transportation","Healthcare","Food"].includes(e.category)
        )
    );
    const lifestyleSpent = getTotalExpenses(
        monthExp.filter(e =>
            ["Entertainment","Shopping","Other"].includes(e.category)
        )
    );
    const goalAllocated = goals.reduce((total, goal) => total + Number(goal.saved || 0),  0);
    const saved = Math.max(0,profile.income - essentialSpent - lifestyleSpent - goalAllocated);
    const essentialTarget = profile.income * split.needs /100;
    const lifestyleTarget = profile.income * split.wants /100;
    const saveTarget =profile.income * split.save /100;

    $("#essentialTarget").text(formatMoney(essentialTarget));
    $("#essentialSpent").text(formatMoney(essentialSpent));

    $("#wantTarget").text(formatMoney(lifestyleTarget));
    $("#wantSpent").text(formatMoney(lifestyleSpent));

    $("#saveTarget").text(formatMoney(saveTarget));
    $("#saveSpent").text(formatMoney(saved));

    $("#essentialBar").css("width",   Math.min(100,essentialSpent/essentialTarget*100)+"%");
    $("#wantBar").css("width",Math.min(100,lifestyleSpent/lifestyleTarget*100)+"%");
    $("#saveBar").css("width", Math.min(100,saved/saveTarget*100)+"%" );

    $("#essentialStatus").text(essentialSpent<=essentialTarget ?"✅ On Track":"🔴 Over Budget");
    $("#wantStatus").text( lifestyleSpent<=lifestyleTarget ? "😊 Good": "⚠ Reduce Lifestyle Spending");
    $("#saveStatus").text(saved>=saveTarget ? "🚀 Excellent Saving": "💰 Save More");

    $("#budgetSummary").html(`<b>Income:</b> ${formatMoney(profile.income)}<br><br>
        🏠 Essentials:${formatMoney(essentialSpent)} of ${formatMoney(essentialTarget)}<br><br>
        🍕 Lifestyle: ${formatMoney(lifestyleSpent)} of ${formatMoney(lifestyleTarget)}<br><br>
        💰 Saved:${formatMoney(saved)}<br><br>
        ${saved>=saveTarget?"🎉 Great job! You're meeting your savings goal."
            :
            "⚠ Try reducing lifestyle expenses to increase your savings."
        }
    `);
}

  function renderAdvisorSnapshot() {
    const totalExpense = getTotalExpenses(getCurrentMonthExpenses());
    const split = computeBudgetSplit();
    
    const items = [
      ['Monthly income', formatMoney(profile.income)],
      ['This month\'s expenses', formatMoney(totalExpense)],
      ['Estimated savings', formatMoney( Math.max( 0,profile.income - totalExpense - goals.reduce((total, goal)=> total + Number(goal.saved || 0),0)))],
      ['Dependents', profile.dependents],
      ['Goal', profile.goal.replace('-', ' ')],
      ['Goal Allocation',formatMoney(goals.reduce((sum, goal) => sum + Number(goal.saved || 0), 0))],
      [  'Active Goals',  goals.length],
      ['Risk level', profile.risk],
      ['Suggested savings %', split.save + '%']
    ];
    
    $('#advisorSnapshot').empty();
    items.forEach(([key, value]) => {
      $('#advisorSnapshot').append(`<li><span>${key}</span><b>${value}</b></li>`);
    });
  }

  function renderAllViews(){
    renderDashboard();
    renderExpenseTable();
    renderBudgetPlanner();
    renderAdvisorSnapshot();
    renderGoals();
  }

  async function requestAdvice() {
    $('#advisorEmpty, #advisorResult, #advisorError').addClass('d-none');
    $('#advisorLoading').removeClass('d-none');
    renderAdvisorSnapshot();

    const monthExp = getCurrentMonthExpenses();
    const byCat = {};
    monthExp.forEach(e => { byCat[e.category] = (byCat[e.category] || 0) + Number(e.amount); });
    const split = computeBudgetSplit();
    const goalSummary = goals.map(goal =>
        `${goal.name}: Target ₹${goal.target}, Saved ₹${goal.saved}, Deadline ${goal.date}`
    ).join('\n');

    const promptText = `You are a friendly, practical personal financial advisor. Respond ONLY in this exact plain-text format (no markdown bold/asterisks):
SAVING TIPS:
- tip one
INVESTMENT SUGGESTIONS:
- suggestion one
NEXT STEPS:
- step one

User profile:
- Name: ${profile.name}
- Age: ${profile.age}
- Status: ${profile.marital}
- Job: ${profile.occupation}
- Dependents: ${profile.dependents}
- Income: ₹${profile.income}
- Goal: ${profile.goal}
- Risk: ${profile.risk}
- Total expenses: ₹${getTotalExpenses(monthExp)}
- Goal Savings: ₹${goals.reduce((sum, goal) => sum + Number(goal.saved || 0), 0)}
- User Goals:${goalSummary}
- Categories: ${JSON.stringify(byCat)}
Keep each bullet under 20 words specific to this Indian Rupee profile.`;

    try {
      const res = await fetch(`https://api.groq.com/openai/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_KEY}`
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: promptText }],
          temperature: 0.7
        })
      });

      if (!res.ok) throw new Error("Request failed. Please check your connection.");
      
      const data = await res.json();
      const aiResponseText = data.choices[0].message.content;

      const sections = { 'SAVING TIPS': [], 'INVESTMENT SUGGESTIONS': [], 'NEXT STEPS': [] };
      let currentSection = null;
      
      aiResponseText.split('\n').forEach(line => {
        const trimmed = line.trim();
        const foundHeader = Object.keys(sections).find(header => trimmed.toUpperCase().startsWith(header));
        
        if (foundHeader) {
          currentSection = foundHeader;
        } else if (currentSection && /^[-•*]/.test(trimmed)) {
          sections[currentSection].push(trimmed.replace(/^[-•*]\s*/, ''));
        }
      });

      const $out = $('#advisorResult').empty();
      const icons = { 'SAVING TIPS': 'bi-piggy-bank-fill', 'INVESTMENT SUGGESTIONS': 'bi-graph-up-arrow', 'NEXT STEPS': 'bi-flag-fill' };
      
      Object.entries(sections).forEach(([title, items]) => {
        if (items.length > 0) {
          $out.append(`
            <div class="advice-block">
              <h6><i class="bi ${icons[title]}"></i> ${title}</h6>
              <ul>${items.map(item => `<li>${$('<div>').text(item).html()}</li>`).join('')}</ul>
            </div>
          `);
        }
      });

      $('#advisorLoading').addClass('d-none');
      $out.removeClass('d-none');
      
    } catch (err) {
      $('#advisorLoading').addClass('d-none');
      $('#advisorError').removeClass('d-none').html(`
        <i class="bi bi-exclamation-triangle-fill" style="font-size:1.8rem; display:block; margin-bottom:.7rem;"></i>
        <p><b>Couldn't reach the AI advisor.</b><br>${err.message}</p>
        <button class="btn btn-ghost mt-2" id="advisorRetryBtn"><i class="bi bi-arrow-repeat"></i> Try again</button>
      `);
      $('#advisorRetryBtn').on('click', requestAdvice);
    }
  }
  function initApp() {
    $('#set-name').val(profile.name);
    $('#set-age').val(profile.age);
    $('#set-marital').val(profile.marital);
    $('#set-occupation').val(profile.occupation);
    $('#set-dependents').val(profile.dependents);
    $('#set-income').val(profile.income);
    $('#set-goal').val(profile.goal);
    $('#set-risk').val(profile.risk);

    const $categorySelect = $('#filterCategory');
    Object.keys(CATEGORY_META).forEach(cat => {
      $categorySelect.append(`<option value="${cat}">${cat}</option>`);
    });

    renderAllViews();
  }



  $('#sidebarNav .nav-link-item').on('click', function (e) {
    e.preventDefault();
    const target = $(this).data('target');
    
    $('.nav-link-item').removeClass('active');
    $(this).addClass('active');
    
    $('.view').removeClass('active');
    $('#' + target).addClass('active');
    
    $('#sidebar').removeClass('open');
    $('#sidebarOverlay').removeClass('show');
  });

  $('#mobileMenuBtn').on('click', () => {
    $('#sidebar').addClass('open');
    $('#sidebarOverlay').addClass('show');
  });
  $('#sidebarOverlay').on('click', () => {
    $('#sidebar').removeClass('open');
    $('#sidebarOverlay').removeClass('show');
  });

  const expenseModal = new bootstrap.Modal(document.getElementById('expenseModal'));
  const goalModal = new bootstrap.Modal(document.getElementById('goalModal'));
  const moneyModal = new bootstrap.Modal(
document.getElementById('moneyModal')
);

  function openExpenseModal(expenseId) {
    $('#expenseForm')[0].reset();
    $('.is-invalid').removeClass('is-invalid');
    
    if (expenseId) {
      const item = expenses.find(e => e.id === expenseId);
      $('#expenseModalTitle').text('Edit expense');
      $('#expenseId').val(item.id);
      $('#expenseCategory').val(item.category);
      $('#expenseDesc').val(item.desc);
      $('#expenseAmount').val(item.amount);
      $('#expenseDate').val(item.date);
    } else {
      $('#expenseModalTitle').text('Add expense');
      $('#expenseId').val('');
      $('#expenseDate').val(new Date().toISOString().slice(0, 10));
    }
    expenseModal.show();
  }

  $('#quickAddExpenseBtn, #openExpenseModalBtn, #emptyStateAddBtn').on('click', () => openExpenseModal(null));

  $('#saveExpenseBtn').on('click', function () {
    const category = $('#expenseCategory').val();
    const desc = $('#expenseDesc').val().trim();
    const amount = Number($('#expenseAmount').val());
    const date = $('#expenseDate').val();
    
    if (!desc || amount <= 0 || !date) {
      showToast('Please fill all fields correctly.');
      return;
    }

    const id = $('#expenseId').val();
    if (id) {
      const item = expenses.find(e => e.id === id);
      item.category = category;
      item.desc = desc;
      item.amount = amount;
      item.date = date;
      showToast('Expense updated');
    } else {
      expenses.push({ id: 'exp_' + Date.now(), category, desc, amount, date });
      showToast('Expense added');
    }
    
    saveExpenses();
    expenseModal.hide();
    renderAllViews();
  });

  $('#expenseTableBody').on('click', '.edit-btn', function () { 
    openExpenseModal($(this).data('id')); 
  });
  
  $('#expenseTableBody').on('click', '.del-btn', async function () {
    const result =await Swal.fire({
        title: "Delete?",
        text: "Delete this expense? This cannot be undone",
        icon: "question",
        showCancelButton: true,
        confirmButtonColor: "#28a745",
        cancelButtonColor: "#6c757d",
        confirmButtonText: "Yes, delete it!"
    });
    if (result.isConfirmed) {
      const idToDelete = $(this).data('id');
      expenses = expenses.filter(e => e.id !== idToDelete);
      saveExpenses();
      renderAllViews();
      showToast('Expense deleted');
    }
  });

  $('#filterCategory, #sortExpenses').on('change', renderExpenseTable);

  $('#settingsForm').on('submit', function (e) {
    e.preventDefault();
    profile = {
      name: $('#set-name').val().trim(),
      age: $('#set-age').val(),
      marital: $('#set-marital').val(),
      occupation: $('#set-occupation').val(),
      dependents: Number($('#set-dependents').val()),
      income: Number($('#set-income').val()),
      goal: $('#set-goal').val(),
      risk: $('#set-risk').val()
    };
    saveProfile();
    renderAllViews();
    
    $('#settingsSaved').removeClass('d-none');
    setTimeout(() => $('#settingsSaved').addClass('d-none'), 2000);
    showToast('Profile updated');
  });

  $('#resetAllBtn').on('click', function () {
    if (confirm('This will permanently erase your profile and expenses. Continue?')) {
      localStorage.clear();
      location.reload();
    }
  });

  $('#getAdviceBtn, #getAdviceAgainBtn').on('click', requestAdvice);
  $('#saveGoal').off('click').on('click', function() {
    const id = $('#goalId').val();
    const name = $('#goalName').val().trim();
    const target = Number($('#goalTarget').val());
    const saved = Number($('#goalSaved').val());
    const date = $('#goalDate').val();

    if (!name || target <= 0 || !date) {
        showToast("Fill all goal details");
        return;
    }

    if (id) {
        const item = goals.find(g => g.id === id);
        item.name = name;
        item.target = target;
        item.saved = saved;
        item.date = date;
        showToast("Goal updated 🎯");
    } else {
        goals.push({ id: 'goal_' + Date.now(), name: name, target: target, saved: saved, date: date });
        showToast("Goal created 🎯");
    }

    saveGoals();
    goalModal.hide();
    renderAllViews(); 
  });
  function renderGoals() {
    const container = $("#goalContainer");
    container.empty();
    if (goals.length === 0) {
      container.html(`
      <div class="glass-card text-center">
        <h4>No Goals Added</h4>
        <p>Create your first financial goal</p>
      </div>
    `);
      return;
    }
    
    goals.forEach(goal => {
      let progress = (goal.saved / goal.target) * 100;
      progress = Math.min(progress, 100);
      container.append(`
    <div class="col-lg-4">
        <div class="glass-card">
          <h4> 🎯 ${goal.name} </h4>
          <p>Target:${formatMoney(goal.target)}</p>
          <p>Saved:${formatMoney(goal.saved)}</p>
          <div class="progress">
            <div class="progress-bar bg-success"
            style="width:${progress}%">
            </div>
          </div>
          <p>${Math.round(progress)}% completed</p>
          <small> Target Date: ${goal.date}</small>
          
          <div class="mt-3">
              ${
                progress >= 100
                  ? `
                  <div class="alert alert-success text-center mb-2">
                      🎉 Goal Achieved!
                  </div>
                  <button class="btn btn-success" disabled>
                      <i class="bi bi-check-circle-fill"></i> Completed
                  </button>
                  `
                  : `
                  <button class="btn btn-success addMoneyBtn" data-id="${goal.id}">
                      <i class="bi bi-plus-circle"></i> Add Money
                  </button>
                  `
              }
              <button class="btn btn-danger ms-2 deleteGoalBtn" data-id="${goal.id}" title="Delete Goal">
                  <i class="bi bi-trash-fill"></i>
              </button>
              <button class="btn btn-primary ms-2 editGoalBtn" data-id="${goal.id}" title="Edit Goal">
                  <i class="bi bi-pencil-fill"></i>
              </button>
          </div>
        </div>
    </div>
    `);
    });
  }
  $("#goalContainer").on("click", ".deleteGoalBtn",async function() {
    const result=await Swal.fire({
      icon:"question",
      title:"Delete?",
      text:"Are you sure you want to delete this goal?",
      showCancelButton:true,
      confirmButtonColor: "#28a745",
      cancelButtonColor: "#6c757d",
      confirmButtonText:"Yes,Delete it.."
    })
    if (result.isConfirmed) {
      const idToDelete = $(this).data("id");
      goals = goals.filter(g => g.id !== idToDelete);
      saveGoals();
      renderGoals();
      renderAllViews(); 
      
      showToast("Goal deleted 🗑️");
    }
  });
  function openGoalModal(goalId = null) {
    if ($('#goalId').length === 0) {
      $('#goalModal .modal-body').append('<input type="hidden" id="goalId">');
    }

    if (goalId) {
      const item = goals.find(g => g.id === goalId);
      $('#goalId').val(item.id);
      $('#goalName').val(item.name);
      $('#goalTarget').val(item.target);
      $('#goalSaved').val(item.saved);
      $('#goalDate').val(item.date);
    } else {
      $('#goalId').val('');
      $('#goalName').val('');
      $('#goalTarget').val('');
      $('#goalSaved').val('');
      $('#goalDate').val(new Date().toISOString().split("T")[0]);
    }
    
    goalModal.show();
  }
  $("#goalContainer").on("click", ".editGoalBtn", function() {
    const idToEdit = $(this).data("id");
    openGoalModal(idToEdit);
  });

  $("#saveContribution").on("click", function () {
      let id = $("#selectedGoalId").val();
      let amount = Number($("#contributionAmount").val());
      let goal = goals.find(g => g.id == id);
      if (!amount || amount <= 0) {
          showToast("Enter a valid amount.");
          return;
      }
      if (goal.saved + amount > goal.target) {
          showToast(`Only ${formatMoney(goal.target - goal.saved)} is remaining to complete this goal.`);
          return;
      }
      goal.saved += amount;
      saveGoals();
      moneyModal.hide();
      renderGoals();
      if (goal.saved === goal.target) {
          showToast(`🎉 Congratulations! You completed "${goal.name}" goal.`);
      } else {
          showToast("Money added successfully 🎉");
      }
  });
  $("#goalContainer").on("click", ".addMoneyBtn",function(){
    let id=$(this).data("id");
    $("#selectedGoalId").val(id);
    $("#contributionAmount").val("");
    moneyModal.show();
  });

  const gdate=new Date();
  $(goalDate).attr("min",gdate.toISOString().split("T")[0]);
  const today = new Date();
  $("#monthPicker").val(
  `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}`
  );

  $("#monthPicker").on("change",function(){
    const value=$(this).val();
    const [year,month]=value.split("-");
    selectedMonth=new Date( year, month-1,1);
    renderAllViews();
  });
  $("#sendChatBtn").on("click",sendChat);
  $("#chatInput").on("keypress",function(e){
    if(e.which === 13){
      sendChat();
    }
  });
  async function sendChat(){
    const question=$("#chatInput").val().trim();
    if(!question){
      return;
    }
    $("#chatInput").val("");
    // $("#chatMessages").empty();
    $("#chatMessages").append(`
      <div class="user-message">
        <div>${question}</div>
      </div>`);

      const monthExp=getCurrentMonthExpenses();
      const totalExpense=getTotalExpenses(monthExp);
      const split=computeBudgetSplit();
      const goalSaved=goals.reduce((sum,g)=>sum+g.saved,0);
      const savings=Math.max( 0, profile.income-totalExpense-goalSaved );
      const prompt=`
        You are an expert Indian financial advisor.
        User Information
        Name: ${profile.name}
        Income: ₹${profile.income}
        Current Month Expenses: ₹${totalExpense}
        Current Savings: ₹${savings}
        Financial Goal: ${profile.goal}
        Risk Profile: ${profile.risk}
        Budget Recommendation
        Needs: ${split.needs}%
        Wants: ${split.wants}%
        Savings: ${split.save}%
        User Question:
        ${question}
        Answer using only this financial information.Keep the answer practical and concise.
        `;
        const res=await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
            method:"POST",
            headers:{
                "Content-Type":"application/json",
                "Authorization":`Bearer ${API_KEY}`
            },
            body:JSON.stringify({
                model:"llama-3.3-70b-versatile",
                messages:[
                    {
                        role:"user",
                        content:prompt
                    }
                ],
                temperature:0.7
            })
        });
        const data=await res.json();
        const answer=data.choices[0].message.content;

        $("#chatMessages").append(`
            <div class="ai-message">
                <div>${answer}</div>
            </div>
        `);

        $("#chatMessages").scrollTop(
          $("#chatMessages")[0].scrollHeight
        );
  }

  initApp();
});
