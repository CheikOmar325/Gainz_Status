// Initialize AWS Cognito Credentials
AWS.config.region = 'us-west-2';
AWS.config.credentials = new AWS.CognitoIdentityCredentials({
    IdentityPoolId: 'us-west-2:591e6b49-00e7-41fd-9a09-70cec51a350c',
});

let dynamoDb;

// Initialize DynamoDB after getting credentials
AWS.config.credentials.get(function(err) {
    if (err) {
        console.log("Error: " + err);
        return;
    }
    dynamoDb = new AWS.DynamoDB.DocumentClient();
});

// Recommend a machine based on availability
function recommendMachine() {
    const recommendationDiv = document.getElementById('recommendation');
    const machines = getMachines();

    const availableMachines = Object.keys(machines).filter(machineName => 
        machines[machineName].use_status === "free"
    );

    if (availableMachines.length) {
        recommendationDiv.textContent = `Recommended machine: ${availableMachines[Math.floor(Math.random() * availableMachines.length)]}`;
    } else {
        recommendationDiv.textContent = `No available machines currently.`;
    }
}

// Search functionality
document.getElementById('searchButton').addEventListener('click', function() {
    const searchQuery = document.getElementById('searchInput').value.trim().toLowerCase();
    const machines = getMachines();
    const matchedMachines = Object.keys(machines).filter(machineName => 
        machineName.toLowerCase().includes(searchQuery)
    );

    if (matchedMachines.length) {
        alert(`Found machines: ${matchedMachines.join(', ')}`);
    } else {
        alert(`No machines found for: ${searchQuery}`);
    }
});
