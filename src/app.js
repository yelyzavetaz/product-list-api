const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();

const productsRouter = require('./routes/products');
const commentsRouter = require('./routes/comments');

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/health', (req, res) => res.json({ ok: true }));

app.use('/products', productsRouter);
app.use('/comments', commentsRouter);

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
});