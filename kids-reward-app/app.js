// ============================================
// Star Rewards - Kids Reward System App
// ============================================

(function () {
  'use strict';

  // --- Default Data ---
  const DEFAULT_DATA = {
    pin: '1234',
    kidName: 'Champ',
    coins: 0,
    tasks: [
      { id: 1, name: 'Make my bed', emoji: '\u{1F6CF}', coins: 5 },
      { id: 2, name: 'Brush teeth', emoji: '\u{1FAE7}', coins: 3 },
      { id: 3, name: 'Pick up toys', emoji: '\u{1F9F8}', coins: 5 },
      { id: 4, name: 'Do homework', emoji: '\u{1F4DA}', coins: 10 },
      { id: 5, name: 'Help with dishes', emoji: '\u{1F37D}', coins: 8 },
      { id: 6, name: 'Read for 20 min', emoji: '\u{1F4D6}', coins: 7 },
    ],
    rewards: [
      { id: 1, name: '30 min screen time', emoji: '\u{1F4F1}', cost: 15 },
      { id: 2, name: 'Pick a movie', emoji: '\u{1F3AC}', cost: 25 },
      { id: 3, name: 'Ice cream treat', emoji: '\u{1F366}', cost: 20 },
      { id: 4, name: 'Stay up 30 min late', emoji: '\u{1F319}', cost: 30 },
      { id: 5, name: 'New small toy', emoji: '\u{1F381}', cost: 50 },
      { id: 6, name: 'Trip to the park', emoji: '\u{1F3DE}', cost: 15 },
    ],
    history: [],
    nextTaskId: 7,
    nextRewardId: 7,
  };

  // --- State Management ---
  function loadData() {
    const saved = localStorage.getItem('starRewardsData');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return structuredClone(DEFAULT_DATA);
      }
    }
    return structuredClone(DEFAULT_DATA);
  }

  function saveData() {
    localStorage.setItem('starRewardsData', JSON.stringify(data));
  }

  let data = loadData();

  // --- DOM References ---
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const coinCountEl = $('#coinCount');
  const taskListEl = $('#taskList');
  const rewardListEl = $('#rewardList');
  const historyListEl = $('#historyList');
  const noTasksEl = $('#noTasks');
  const noRewardsEl = $('#noRewards');
  const noHistoryEl = $('#noHistory');

  const parentModal = $('#parentModal');
  const pinEntry = $('#pinEntry');
  const parentDashboard = $('#parentDashboard');
  const pinInput = $('#pinInput');
  const pinError = $('#pinError');
  const pinHint = $('#pinHint');

  const celebration = $('#celebration');

  // --- Tab Navigation ---
  $$('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      $$('.tab').forEach((t) => t.classList.remove('active'));
      $$('.tab-content').forEach((c) => c.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.getAttribute('data-tab');
      $(`#${target}`).classList.add('active');
    });
  });

  // --- Render Functions ---
  function updateCoinDisplay() {
    coinCountEl.textContent = data.coins;
  }

  function renderTasks() {
    taskListEl.innerHTML = '';
    if (data.tasks.length === 0) {
      noTasksEl.style.display = 'block';
      return;
    }
    noTasksEl.style.display = 'none';

    data.tasks.forEach((task) => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-emoji">${task.emoji}</div>
        <div class="card-name">${escapeHtml(task.name)}</div>
        <div class="card-coins"><span class="coin-icon">&#x1FA99;</span> +${task.coins}</div>
        <button class="btn btn-success" data-task-id="${task.id}">Done!</button>
      `;
      card.querySelector('.btn').addEventListener('click', () => completeTask(task, card));
      taskListEl.appendChild(card);
    });
  }

  function renderRewards() {
    rewardListEl.innerHTML = '';
    if (data.rewards.length === 0) {
      noRewardsEl.style.display = 'block';
      return;
    }
    noRewardsEl.style.display = 'none';

    data.rewards.forEach((reward) => {
      const canAfford = data.coins >= reward.cost;
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-emoji">${reward.emoji}</div>
        <div class="card-name">${escapeHtml(reward.name)}</div>
        <div class="card-cost ${canAfford ? 'affordable' : 'expensive'}">
          <span class="coin-icon">&#x1FA99;</span> ${reward.cost}
        </div>
        <button class="btn btn-buy" ${canAfford ? '' : 'disabled'} data-reward-id="${reward.id}">
          ${canAfford ? 'Buy!' : 'Need more coins'}
        </button>
      `;
      card.querySelector('.btn').addEventListener('click', () => {
        if (canAfford) buyReward(reward);
      });
      rewardListEl.appendChild(card);
    });
  }

  function renderHistory() {
    historyListEl.innerHTML = '';
    if (data.history.length === 0) {
      noHistoryEl.style.display = 'block';
      return;
    }
    noHistoryEl.style.display = 'none';

    // Show newest first
    const sorted = [...data.history].reverse();
    sorted.forEach((entry) => {
      const item = document.createElement('div');
      item.className = 'history-item';
      const isEarned = entry.type === 'task';
      item.innerHTML = `
        <div class="history-emoji">${entry.emoji}</div>
        <div class="history-info">
          <strong>${escapeHtml(entry.name)}</strong>
          <span>${formatDate(entry.date)}</span>
        </div>
        <div class="history-coins ${isEarned ? 'earned' : 'spent'}">
          ${isEarned ? '+' : '-'}${entry.coins} &#x1FA99;
        </div>
      `;
      historyListEl.appendChild(item);
    });
  }

  function renderParentLists() {
    // Tasks
    const parentTaskList = $('#parentTaskList');
    parentTaskList.innerHTML = '';
    data.tasks.forEach((task) => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span class="item-emoji">${task.emoji}</span>
        <span class="item-name">${escapeHtml(task.name)}</span>
        <span class="item-coins">&#x1FA99; ${task.coins}</span>
        <button class="btn-delete" data-task-id="${task.id}" title="Delete">&#x1F5D1;</button>
      `;
      li.querySelector('.btn-delete').addEventListener('click', () => {
        data.tasks = data.tasks.filter((t) => t.id !== task.id);
        saveData();
        renderTasks();
        renderParentLists();
      });
      parentTaskList.appendChild(li);
    });

    // Rewards
    const parentRewardList = $('#parentRewardList');
    parentRewardList.innerHTML = '';
    data.rewards.forEach((reward) => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span class="item-emoji">${reward.emoji}</span>
        <span class="item-name">${escapeHtml(reward.name)}</span>
        <span class="item-coins">&#x1FA99; ${reward.cost}</span>
        <button class="btn-delete" data-reward-id="${reward.id}" title="Delete">&#x1F5D1;</button>
      `;
      li.querySelector('.btn-delete').addEventListener('click', () => {
        data.rewards = data.rewards.filter((r) => r.id !== reward.id);
        saveData();
        renderRewards();
        renderParentLists();
      });
      parentRewardList.appendChild(li);
    });
  }

  // --- Actions ---
  function completeTask(task, cardEl) {
    data.coins += task.coins;
    data.history.push({
      type: 'task',
      name: task.name,
      emoji: task.emoji,
      coins: task.coins,
      date: new Date().toISOString(),
    });
    saveData();
    updateCoinDisplay();
    renderHistory();

    // Flash animation on card
    cardEl.classList.add('completed-flash');
    setTimeout(() => cardEl.classList.remove('completed-flash'), 600);

    // Show celebration
    showCelebration(
      task.emoji,
      'Great Job!',
      `You earned ${task.coins} coins for "${task.name}"!`
    );

    // Re-render rewards (affordability may have changed)
    renderRewards();
  }

  function buyReward(reward) {
    if (data.coins < reward.cost) return;

    data.coins -= reward.cost;
    data.history.push({
      type: 'reward',
      name: reward.name,
      emoji: reward.emoji,
      coins: reward.cost,
      date: new Date().toISOString(),
    });
    saveData();
    updateCoinDisplay();
    renderRewards();
    renderHistory();

    showCelebration(
      reward.emoji,
      'Reward Unlocked!',
      `You got "${reward.name}"!`
    );
  }

  function showCelebration(emoji, title, message) {
    $('#celebrationEmoji').textContent = emoji;
    $('#celebrationTitle').textContent = title;
    $('#celebrationMsg').textContent = message;
    celebration.style.display = 'flex';
  }

  $('#celebrationClose').addEventListener('click', () => {
    celebration.style.display = 'none';
  });

  // --- Parent Modal ---
  $('#parentBtn').addEventListener('click', () => {
    parentModal.style.display = 'flex';
    pinEntry.style.display = 'block';
    parentDashboard.style.display = 'none';
    pinInput.value = '';
    pinError.style.display = 'none';
    // Hide hint if PIN has been changed from default
    pinHint.style.display = data.pin === '1234' ? 'block' : 'none';
    setTimeout(() => pinInput.focus(), 100);
  });

  $('#closeParentModal').addEventListener('click', () => {
    parentModal.style.display = 'none';
  });

  // Close modal on backdrop click
  parentModal.addEventListener('click', (e) => {
    if (e.target === parentModal) {
      parentModal.style.display = 'none';
    }
  });

  // PIN submission
  $('#pinSubmit').addEventListener('click', submitPin);
  pinInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitPin();
  });

  function submitPin() {
    if (pinInput.value === data.pin) {
      pinEntry.style.display = 'none';
      parentDashboard.style.display = 'block';
      renderParentLists();
      $('#kidName').value = data.kidName;
    } else {
      pinError.style.display = 'block';
      pinInput.value = '';
      pinInput.focus();
    }
  }

  // Add Task
  $('#addTaskBtn').addEventListener('click', () => {
    const name = $('#newTaskName').value.trim();
    const emoji = $('#newTaskEmoji').value.trim() || '\u2B50';
    const coins = parseInt($('#newTaskCoins').value, 10);

    if (!name) return;
    if (!coins || coins < 1) return;

    data.tasks.push({
      id: data.nextTaskId++,
      name,
      emoji,
      coins,
    });
    saveData();
    renderTasks();
    renderParentLists();

    $('#newTaskName').value = '';
    $('#newTaskEmoji').value = '\u2B50';
    $('#newTaskCoins').value = '5';
  });

  // Add Reward
  $('#addRewardBtn').addEventListener('click', () => {
    const name = $('#newRewardName').value.trim();
    const emoji = $('#newRewardEmoji').value.trim() || '\u{1F381}';
    const cost = parseInt($('#newRewardCost').value, 10);

    if (!name) return;
    if (!cost || cost < 1) return;

    data.rewards.push({
      id: data.nextRewardId++,
      name,
      emoji,
      cost,
    });
    saveData();
    renderRewards();
    renderParentLists();

    $('#newRewardName').value = '';
    $('#newRewardEmoji').value = '\u{1F381}';
    $('#newRewardCost').value = '20';
  });

  // Change PIN
  $('#changePinBtn').addEventListener('click', () => {
    const newPin = $('#newPin').value.trim();
    if (newPin.length === 4 && /^\d{4}$/.test(newPin)) {
      data.pin = newPin;
      saveData();
      $('#newPin').value = '';
      alert('PIN updated successfully!');
    } else {
      alert('PIN must be exactly 4 digits.');
    }
  });

  // Change Name
  $('#changeNameBtn').addEventListener('click', () => {
    const name = $('#kidName').value.trim();
    if (name) {
      data.kidName = name;
      saveData();
      alert(`Name updated to "${name}"!`);
    }
  });

  // Adjust Coins
  $('#addCoinsBtn').addEventListener('click', () => {
    const amount = parseInt($('#adjustCoins').value, 10);
    if (amount && amount > 0) {
      data.coins += amount;
      saveData();
      updateCoinDisplay();
      renderRewards();
      $('#adjustCoins').value = '';
    }
  });

  $('#removeCoinsBtn').addEventListener('click', () => {
    const amount = parseInt($('#adjustCoins').value, 10);
    if (amount && amount > 0) {
      data.coins = Math.max(0, data.coins - amount);
      saveData();
      updateCoinDisplay();
      renderRewards();
      $('#adjustCoins').value = '';
    }
  });

  // --- Utilities ---
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function formatDate(isoString) {
    const d = new Date(isoString);
    const now = new Date();
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr = Math.floor(diffMs / 3600000);
    const diffDay = Math.floor(diffMs / 86400000);

    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin} min ago`;
    if (diffHr < 24) return `${diffHr} hr ago`;
    if (diffDay < 7) return `${diffDay} day${diffDay > 1 ? 's' : ''} ago`;
    return d.toLocaleDateString();
  }

  // --- Initial Render ---
  updateCoinDisplay();
  renderTasks();
  renderRewards();
  renderHistory();
})();
