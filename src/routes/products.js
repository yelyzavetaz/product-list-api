const express = require('express');
const db = require('../db');
const { formatDate } = require('../util/date');
const router = express.Router();

function mapProductRow(row) {
  return {
    id: row.id,
    imageUrl: row.image_url,
    name: row.name,
    count: row.count,
    size: {
      width: row.size_width,
      height: row.size_height
    },
    weight: row.weight,
  };
}

function mapCommentsRow(row) {
  return {
    id: row.id,
    productId: row.product_id,
    description: row.description,
    date: formatDate(row.created_at)
  };
}

/**
 * GET /products
 */
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT id, image_url, name, count, size_width, size_height, weight
       FROM products
       ORDER BY id DESC`
    );

    res.json(rows.map(mapProductRow));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

/**
 * GET /products/:id
 */
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  try {
    const prod = await db.query(
      `SELECT id, image_url, name, count, size_width, size_height, weight
       FROM products WHERE id = $1`,
      [id]
    );
    
    if (prod.rowCount === 0) {
        return res.status(404).json({ error: 'Not found' });
    }
    
    const product = mapProductRow(prod.rows[0]);

    const com = await db.query(
      `SELECT id, product_id, description, created_at
       FROM comments WHERE product_id = $1
       ORDER BY created_at DESC`,
      [id]
    );

    product.comments = com.rows.map(c => mapCommentsRow(c));

    res.json(product);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

/**
 * POST /products
 * body: { imageUrl, name, count, size:{width,height}, weight }
 */
router.post('/', async (req, res) => {
  const { imageUrl, name, count, size, weight } = req.body || {};

  if (!name || typeof count !== 'number') {
    return res.status(400).json({ error: 'name and count are required' });
  }

  try {
    const { rows } = await db.query(
      `INSERT INTO products (image_url, name, count, size_width, size_height, weight)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING id, image_url, name, count, size_width, size_height, weight`,
      [imageUrl || null, name, count, size?.width || null, size?.height || null, weight || null]
    );

    const com = await db.query(
      `SELECT id, product_id, description, created_at
       FROM comments WHERE product_id = $1
       ORDER BY created_at DESC`,
      [rows[0].id]
    );

    res.status(201).json({ ...mapProductRow(rows[0]), comments: com.rows.map(c => mapCommentsRow(c)) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

/**
 * PUT /products/:id
 */
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  const { imageUrl, name, count, size, weight } = req.body || {};

  try {
    const { rows, rowCount } = await db.query(
      `UPDATE products
       SET image_url = COALESCE($1, image_url),
           name = COALESCE($2, name),
           count = COALESCE($3, count),
           size_width = COALESCE($4, size_width),
           size_height = COALESCE($5, size_height),
           weight = COALESCE($6, weight)
       WHERE id = $7
       RETURNING id, image_url, name, count, size_width, size_height, weight`,
      [
        imageUrl ?? null,
        name ?? null,
        typeof count === 'number' ? count : null,
        size?.width ?? null,
        size?.height ?? null,
        weight ?? null,
        id
      ]
    );

    if (rowCount === 0) {
        return res.status(404).json({ error: 'Not found' });
    }

    const com = await db.query(
      `SELECT id, product_id, description, created_at
       FROM comments WHERE product_id = $1
       ORDER BY created_at DESC`,
      [id]
    );

    const product = mapProductRow(rows[0]);
    product.comments = com.rows.map(c => mapCommentsRow(c));

    res.json(product);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

/**
 * DELETE /products/:id
 */
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  try {
    const { rowCount } = await db.query(`DELETE FROM products WHERE id = $1`, [id]);
    
    if (rowCount === 0) {
        return res.status(404).json({ error: 'Not found' });
    }

    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

/**
 * POST /products/:id/comments
 * body: { description }
 */
router.post('/:id/comments', async (req, res) => {
  const id = Number(req.params.id);
  const { description } = req.body || {};
  if (!Number.isInteger(id) || !description) {
    return res.status(400).json({ error: 'Invalid id or description' });
  }

  try {
    const prod = await db.query(`SELECT 1 FROM products WHERE id = $1`, [id]);
    
    if (prod.rowCount === 0) {
         return res.status(404).json({ error: 'Product not found' });
    }

    const { rows } = await db.query(
      `INSERT INTO comments (product_id, description)
       VALUES ($1, $2)
       RETURNING id, product_id, description, created_at`,
      [id, description]
    );

    const c = rows[0];
    
    res.status(201).json({
      id: c.id,
      productId: c.product_id,
      description: c.description,
      date: formatDate(c.created_at)
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to add comment' });
  }
});

/**
 * GET /products/:id/comments
 */
router.get('/:id/comments', async (req, res) => {
  const id = Number(req.params.id);
  
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  try {
    const { rows } = await db.query(
      `SELECT id, product_id, description, created_at
       FROM comments WHERE product_id = $1
       ORDER BY created_at DESC`,
      [id]
    );

    res.json(rows.map(c => mapCommentsRow(c)));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

module.exports = router;