const express = require('express')
const app = express();
const PORT = 8000;
const users = require("./MOCK_DATA.json");
const fs = require("fs");
const { json } = require('stream/consumers');

// Middleware or plugIn
app.use(express.urlencoded({ extended: false }))

// this is how we render HTML
app.get('/', (req, res) => {
    const html = `
    <style>
        table { border-collapse: collapse; }
        th, td { border: 1px solid black; padding: 8px; }
    </style>
    <table>
        <tr>
            <th>ID</th>
            <th>First Name</th>
            <th>Last Name</th>
            <th>Email</th>
            <th>Gender</th>
            <th>Job Title</th>
        </tr>
        ${users.map(user => `
            <tr>
                <td>${user.id}</td>
                <td>${user.first_name}</td>
                <td>${user.last_name}</td>
                <td>${user.email}</td>
                <td>${user.gender}</td>
                <td>${user.job_title}</td>
            </tr>
        `).join("")}
    </table>
    `;
    res.send(html);
});

// REST API
app.get('/api/users', (req, res) => {
    return res.json(users);
});

app.get('/api/users/:id', (req, res) => {
    const id = Number(req.params.id);
    const user = users.find((user) => user.id === id);
    return res.json(user);
});

app.post('/api/users', (req,res) => {
    const body = req.body;
    console.log("Body" , body);

    users.push({
        id : users.length +1,
        first_name : body.first_name,
        last_name : body.last_name,
        email : body.email,
        gender : body.gender,
        job_title : body.job_title
    })
    fs.writeFile('./MOCK_DATA.json', JSON.stringify(users), (err, data) => {
        return res.json({status: "Saved"});
    })
    
});

app.patch('/api/users/:id', (req,res) => {
    const body = req.body;
    console.log("Body" , body);
    users.push({
        first_name : body.first_name,
        last_name : body.last_name,
        email : body.email,
        gender : body.gender,
        job_title : body.job_title
    })
    return res.json({status: "Pending"});
})

app.delete('/api/users/:id', (req,res) => {
    return res.json({status: "Pending"});
})

app.listen(PORT, () => console.log(`Server is runnig on port ${PORT}!`));