const express = require('express');
const db = require('../db');
const { formatDate } = require('../util/date');
const router = express.Router();

/**
 * PUT /comments/:id
 * body: { description }
 */
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { description } = req.body || {};
  if (!Number.isInteger(id) || !description) {
    return res.status(400).json({ error: 'Invalid id or description' });
  }

  try {
    const { rows, rowCount } = await db.query(
      `UPDATE comments
       SET description = $1
       WHERE id = $2
       RETURNING id, product_id, description, created_at`,
      [description, id]
    );

    if (rowCount === 0) {
        return res.status(404).json({ error: 'Not found' });
    }

    const c = rows[0];
    
    res.json({
      id: c.id,
      productId: c.product_id,
      description: c.description,
      date: formatDate(c.created_at)
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to update comment' });
  }
});

/**
 * DELETE /comments/:id
 */
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  try {
    const { rowCount } = await db.query(`DELETE FROM comments WHERE id = $1`, [id]);
    
    if (rowCount === 0) {
        return res.status(404).json({ error: 'Not found' });
    }
    
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

module.exports = router;