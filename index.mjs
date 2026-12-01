import 'dotenv/config';
import express from 'express';
import mysql from 'mysql2/promise';

const app = express();

app.set('view engine', 'ejs');
app.use(express.static('public'));

//for Express to get values using POST method
app.use(express.urlencoded({extended:true}));

// database login is in the .env file so it doesn't end up on GitHub
const pool = mysql.createPool({
   host: process.env.DB_HOST,
   user: process.env.DB_USER,
   password: process.env.DB_PWD,
   database: process.env.DB_NAME,
   connectionLimit: 10,
   waitForConnections: true
});

// Einstein's picture link in the database doesn't load anymore so I'm swapping it out
const fixedPortraits = {
   1: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Albert_Einstein_Head.jpg/960px-Albert_Einstein_Head.jpg"
};

//routes
app.get('/', async (req, res) => {
   let sql = `SELECT authorId, firstName, lastName
              FROM q_authors
              ORDER BY lastName`;
   const [authors] = await pool.query(sql);

   sql = `SELECT DISTINCT category
          FROM q_quotes
          ORDER BY category`;
   const [categories] = await pool.query(sql);

   res.render('index', { authors, categories });
});

app.get('/searchByKeyword', async (req, res) => {
   let keyword = (req.query.keyword || "").trim();
   if (keyword == "") {
      return res.redirect("/");
   }

   let sql = `SELECT quote, authorId, firstName, lastName, category, likes
              FROM q_quotes
              NATURAL JOIN q_authors
              WHERE quote LIKE ?`;
   let sqlParams = [`%${keyword}%`];
   const [rows] = await pool.query(sql, sqlParams);
   res.render('results', { quotes: rows, searchTitle: `Quotes with "${keyword}"` });
});

app.get('/searchByAuthor', async (req, res) => {
   let authorId = req.query.authorId;

   let sql = `SELECT quote, authorId, firstName, lastName, category, likes
              FROM q_quotes
              NATURAL JOIN q_authors
              WHERE authorId = ?`;
   const [rows] = await pool.query(sql, [authorId]);

   let searchTitle = "Quotes by that author";
   if (rows.length > 0) {
      searchTitle = `Quotes by ${rows[0].firstName} ${rows[0].lastName}`;
   }
   res.render('results', { quotes: rows, searchTitle });
});

app.get('/searchByCategory', async (req, res) => {
   let category = req.query.category;

   let sql = `SELECT quote, authorId, firstName, lastName, category, likes
              FROM q_quotes
              NATURAL JOIN q_authors
              WHERE category = ?`;
   const [rows] = await pool.query(sql, [category]);
   res.render('results', { quotes: rows, searchTitle: `${category} Quotes` });
});

app.get('/searchByLikes', async (req, res) => {
   let minLikes = Number(req.query.minLikes);
   let maxLikes = Number(req.query.maxLikes);

   if (req.query.minLikes == "" || req.query.maxLikes == "" || isNaN(minLikes) || isNaN(maxLikes)) {
      return res.redirect("/");
   }

   // flip them if someone puts the bigger number first
   if (minLikes > maxLikes) {
      [minLikes, maxLikes] = [maxLikes, minLikes];
   }

   let sql = `SELECT quote, authorId, firstName, lastName, category, likes
              FROM q_quotes
              NATURAL JOIN q_authors
              WHERE likes BETWEEN ? AND ?
              ORDER BY likes DESC`;
   const [rows] = await pool.query(sql, [minLikes, maxLikes]);
   res.render('results', { quotes: rows, searchTitle: `Quotes with ${minLikes} to ${maxLikes} likes` });
});

// local API the modal uses to get everything about one author
app.get('/api/author/:id', async (req, res) => {
   let authorId = req.params.id;
   let sql = `SELECT *,
                 DATE_FORMAT(dob, '%M %e, %Y') AS birthDate,
                 DATE_FORMAT(dod, '%M %e, %Y') AS deathDate
              FROM q_authors
              WHERE authorId = ?`;
   let [rows] = await pool.query(sql, [authorId]);

   if (rows.length > 0 && fixedPortraits[rows[0].authorId]) {
      rows[0].portrait = fixedPortraits[rows[0].authorId];
   }
   res.send(rows);
});

app.get("/dbTest", async(req, res) => {
   try {
      const [rows] = await pool.query("SELECT CURDATE()");
      res.send(rows);
   } catch (err) {
      console.error("Database error:", err);
      res.status(500).send("Database error");
   }
});//dbTest

app.listen(3000, ()=>{
   console.log("Express server running")
});
