// Initialize AWS Cognito Credentials
AWS.config.region = 'us-west-2';
AWS.config.credentials = new AWS.CognitoIdentityCredentials({
    IdentityPoolId: 'us-west-2:591e6b49-00e7-41fd-9a09-70cec51a350c',
});

let dynamoDb;
let machines = {};
let ws;
let workoutHistory = new Set(); // Using a Set to manage workout history

// Initialize WebSocket
function initializeWebSocket() {
    ws = new WebSocket('wss://cltd3cdi0h.execute-api.us-west-2.amazonaws.com/production/');

    ws.onopen = () => {
        console.log('WebSocket Connected');
    };

    ws.onmessage = (event) => {
        console.log('Message from server:', event.data);
        const data = JSON.parse(event.data);
        updateMachinesData(data);
    };

    ws.onclose = () => {
        console.log('WebSocket Disconnected');
    };

    ws.onerror = (error) => {
        console.error('WebSocket Error:', error);
    };
}

// Initialize DynamoDB after getting credentials
AWS.config.credentials.get(function(err) {
    if (err) {
        console.log("Error: " + err);
        return;
    }
    dynamoDb = new AWS.DynamoDB.DocumentClient();
    fetchMachines();
    initializeWebSocket();
});

// Function to fetch machines data from DynamoDB
async function fetchMachines() {
    if (!dynamoDb) {
        console.log("DynamoDB not initialized");
        return;
    }

    const params = {
        TableName: "GymMachines",
    };

    try {
        const data = await dynamoDb.scan(params).promise();
        machines = data.Items.reduce((acc, item) => {
            acc[item.MachineName] = item;
            return acc;
        }, {});
        renderMachines();
    } catch (error) {
        console.error("Error fetching from DynamoDB:", error);
    }
}

// Update machines data and UI
function updateMachinesData(data) {
    if (data.machineName && data.use_status) {
        if (machines[data.machineName]) {
            machines[data.machineName].use_status = data.use_status;
            renderMachines();
        }
    }
}

// Render all machines
function renderMachines() {
    const muscleGroupsDiv = document.getElementById('muscleGroups');
    muscleGroupsDiv.innerHTML = "";

    const groupedMachines = groupMachinesByMuscleGroup();

    for (let group in groupedMachines) {
        const dropdownDiv = document.createElement('div');
        dropdownDiv.className = 'dropdown';

        const dropdownBtn = document.createElement('button');
        dropdownBtn.className = 'dropdown-btn';
        dropdownBtn.textContent = group;

        dropdownBtn.addEventListener('click', function() {
            this.classList.toggle('active');
            const content = this.nextElementSibling;
            content.style.display = content.style.display === "block" ? "none" : "block";
        });

        dropdownDiv.appendChild(dropdownBtn);

        const machineList = document.createElement('div');
        machineList.className = 'dropdown-content';

        groupedMachines[group].forEach(machineName => {
            const machineDiv = document.createElement('div');
            machineDiv.className = 'machine-item';
            machineDiv.innerHTML = `${machineName} - <span class="status ${machines[machineName].use_status.replace(/\s/g, '-').toLowerCase()}">${machines[machineName].use_status}</span>`;

            const useButton = document.createElement('button');
            useButton.id = `use-${machineName}`;
            useButton.textContent = "Use This";
            machineDiv.appendChild(useButton);
            machineList.appendChild(machineDiv);
        });

        dropdownDiv.appendChild(machineList);
        muscleGroupsDiv.appendChild(dropdownDiv);
    }

    // Add event listeners after rendering
    Object.values(groupedMachines).flat().forEach(machineName => {
        document.getElementById(`use-${machineName}`).addEventListener('click', () => {
            toggleMachineInWorkoutHistory(machineName);
            recommendAnotherMachine(machines[machineName].muscle_group, machineName);
        });
    });
}

// Function to group machines by their muscle group
function groupMachinesByMuscleGroup() {
    const groupedMachines = {};

    for (let machineName in machines) {
        const machine = machines[machineName];
        if (!groupedMachines[machine.muscle_group]) {
            groupedMachines[machine.muscle_group] = [];
        }
        groupedMachines[machine.muscle_group].push(machineName);
    }

    return groupedMachines;
}

// Function to recommend another machine in the same muscle group
function recommendAnotherMachine(muscleGroup, currentMachine) {
    const availableMachines = Object.keys(machines).filter(machineName => 
        machines[machineName].muscle_group === muscleGroup && 
        machines[machineName].use_status === "free" && 
        machineName !== currentMachine
    );

    const recommendationDiv = document.getElementById('recommendation');
    if (availableMachines.length) {
        const recommendedMachine = availableMachines[Math.floor(Math.random() * availableMachines.length)];
        recommendationDiv.textContent = `${recommendedMachine} is free.`;
    } else {
        recommendationDiv.textContent = `No more machines available in the ${muscleGroup} muscle group.`;
    }
}

// Function to toggle machine in workout history
function toggleMachineInWorkoutHistory(machineName) {
    if (workoutHistory.has(machineName)) {
        workoutHistory.delete(machineName);
    } else {
        workoutHistory.add(machineName);
    }
    displayWorkoutHistory();
}

// Function to display workout history
function displayWorkoutHistory() {
    const historyDiv = document.getElementById('workoutHistory');
    historyDiv.innerHTML = "<strong>Workout History:</strong><br>";

    workoutHistory.forEach(machine => {
        historyDiv.innerHTML += `${machine}<br>`;
    });
}

// Function to get the current state of machines
function getMachines() {
    return machines;
}
