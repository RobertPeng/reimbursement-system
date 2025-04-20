const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());

// 数据库连接
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'reimbursement_system',
  password: process.env.DB_PASSWORD || 'postgres',
  port: process.env.DB_PORT || 5432,
});

// 验证JWT Token中间件
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ message: '未提供令牌' });
  
  jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret', (err, user) => {
    if (err) return res.status(403).json({ message: '令牌无效' });
    req.user = user;
    next();
  });
};

// 登录路由
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    const userResult = await pool.query(
      'SELECT * FROM users WHERE username = $1',
      [username]
    );
    
    if (userResult.rows.length === 0) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }
    
    const user = userResult.rows[0];
    
    // 在实际系统中，应该使用bcrypt比较加密密码
    // const passwordMatch = await bcrypt.compare(password, user.password);
    // 简化版本，直接比较密码（生产环境不推荐）
    const passwordMatch = (password === user.password);
    
    if (!passwordMatch) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }
    
    // 创建JWT令牌
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET || 'your_jwt_secret',
      { expiresIn: '24h' }
    );
    
    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.full_name,
        email: user.email,
        role: user.role,
        department: user.department
      }
    });
  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取用户信息
app.get('/api/users', authenticateToken, async (req, res) => {
  try {
    // 仅允许管理员获取所有用户
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: '权限不足' });
    }
    
    const result = await pool.query(
      'SELECT id, username, full_name, email, department, role FROM users'
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('获取用户列表错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取报销单列表
app.get('/api/reimbursements', authenticateToken, async (req, res) => {
  try {
    let query;
    let params = [];
    
    // 根据用户角色决定查询
    if (req.user.role === 'employee') {
      // 员工只能看到自己的报销单
      query = `
        SELECT r.*, u.full_name as submitter_name, a.full_name as approver_name 
        FROM reimbursement_forms r
        LEFT JOIN users u ON r.user_id = u.id
        LEFT JOIN users a ON r.approver_id = a.id
        WHERE r.user_id = $1
        ORDER BY r.created_at DESC
      `;
      params = [req.user.id];
    } else if (req.user.role === 'manager') {
      // 经理可以看到需要自己审批的和自己提交的
      query = `
        SELECT r.*, u.full_name as submitter_name, a.full_name as approver_name 
        FROM reimbursement_forms r
        LEFT JOIN users u ON r.user_id = u.id
        LEFT JOIN users a ON r.approver_id = a.id
        WHERE r.approver_id = $1 OR r.user_id = $1
        ORDER BY r.created_at DESC
      `;
      params = [req.user.id];
    } else {
      // 管理员可以看到所有报销单
      query = `
        SELECT r.*, u.full_name as submitter_name, a.full_name as approver_name 
        FROM reimbursement_forms r
        LEFT JOIN users u ON r.user_id = u.id
        LEFT JOIN users a ON r.approver_id = a.id
        ORDER BY r.created_at DESC
      `;
    }
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('获取报销单列表错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 创建新报销单
app.post('/api/reimbursements', authenticateToken, async (req, res) => {
  const client = await pool.connect();
  try {
    const { title, items } = req.body;
    
    // 开始事务
    await client.query('BEGIN');
    
    // 计算总金额
    const totalAmount = items.reduce((sum, item) => sum + parseFloat(item.amount), 0);
    
    // 生成报销单编号 (简化版)
    const formNumber = 'REI-' + Date.now();
    
    // 创建报销单
    const formResult = await client.query(
      `INSERT INTO reimbursement_forms 
       (form_number, user_id, title, total_amount, status) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING *`,
      [formNumber, req.user.id, title, totalAmount, 'draft']
    );
    
    const formId = formResult.rows[0].id;
    
    // 添加报销明细
    for (const item of items) {
      await client.query(
        `INSERT INTO reimbursement_items
         (form_id, expense_type, amount, expense_date, description, receipt_url)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [formId, item.expense_type, item.amount, item.expense_date, 
         item.description, item.receipt_url]
      );
    }
    
    // 提交事务
    await client.query('COMMIT');
    
    res.status(201).json({
      message: '报销单创建成功',
      id: formId
    });
  } catch (error) {
    // 回滚事务
    await client.query('ROLLBACK');
    console.error('创建报销单错误:', error);
    res.status(500).json({ message: '服务器错误' });
  } finally {
    client.release();
  }
});

// 提交报销单审批
app.post('/api/reimbursements/:id/submit', authenticateToken, async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { approver_id } = req.body;
    
    // 验证报销单存在且属于当前用户
    const checkResult = await client.query(
      'SELECT * FROM reimbursement_forms WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: '报销单不存在或无权操作' });
    }
    
    if (checkResult.rows[0].status !== 'draft') {
      return res.status(400).json({ message: '只有草稿状态的报销单可以提交' });
    }
    
    // 开始事务
    await client.query('BEGIN');
    
    // 更新报销单状态
    await client.query(
      'UPDATE reimbursement_forms SET status = $1, approver_id = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
      ['submitted', approver_id, id]
    );
    
    // 记录审批日志
    await client.query(
      'INSERT INTO approval_logs (form_id, user_id, action, comments) VALUES ($1, $2, $3, $4)',
      [id, req.user.id, 'submit', '提交报销申请']
    );
    
    // 提交事务
    await client.query('COMMIT');
    
    res.json({ message: '报销单已提交审批' });
  } catch (error) {
    // 回滚事务
    await client.query('ROLLBACK');
    console.error('提交报销单错误:', error);
    res.status(500).json({ message: '服务器错误' });
  } finally {
    client.release();
  }
});

// 审批报销单
app.post('/api/reimbursements/:id/approval', authenticateToken, async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { action, comments } = req.body;
    
    if (action !== 'approve' && action !== 'reject') {
      return res.status(400).json({ message: '无效的操作' });
    }
    
    // 验证报销单存在且当前用户是审批人
    const checkResult = await client.query(
      'SELECT * FROM reimbursement_forms WHERE id = $1 AND approver_id = $2',
      [id, req.user.id]
    );
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: '报销单不存在或无权操作' });
    }
    
    if (checkResult.rows[0].status !== 'submitted') {
      return res.status(400).json({ message: '只有已提交状态的报销单可以审批' });
    }
    
    // 开始事务
    await client.query('BEGIN');
    
    // 更新报销单状态
    if (action === 'approve') {
      await client.query(
        'UPDATE reimbursement_forms SET status = $1, approval_date = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        ['approved', id]
      );
    } else {
      await client.query(
        'UPDATE reimbursement_forms SET status = $1, rejection_reason = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
        ['rejected', comments, id]
      );
    }
    
    // 记录审批日志
    await client.query(
      'INSERT INTO approval_logs (form_id, user_id, action, comments) VALUES ($1, $2, $3, $4)',
      [id, req.user.id, action, comments]
    );
    
    // 提交事务
    await client.query('COMMIT');
    
    res.json({ message: action === 'approve' ? '报销单已批准' : '报销单已拒绝' });
  } catch (error) {
    // 回滚事务
    await client.query('ROLLBACK');
    console.error('审批报销单错误:', error);
    res.status(500).json({ message: '服务器错误' });
  } finally {
    client.release();
  }
});

// 标记报销单为已支付
app.post('/api/reimbursements/:id/payment', authenticateToken, async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    
    // 只有管理员可以标记为已支付
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: '权限不足' });
    }
    
    // 验证报销单存在且状态为已批准
    const checkResult = await client.query(
      'SELECT * FROM reimbursement_forms WHERE id = $1 AND status = $2',
      [id, 'approved']
    );
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: '报销单不存在或状态不是已批准' });
    }
    
    // 开始事务
    await client.query('BEGIN');
    
    // 更新报销单状态
    await client.query(
      'UPDATE reimbursement_forms SET status = $1, payment_date = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      ['paid', id]
    );
    
    // 记录支付日志
    await client.query(
      'INSERT INTO approval_logs (form_id, user_id, action, comments) VALUES ($1, $2, $3, $4)',
      [id, req.user.id, 'pay', '标记为已支付']
    );
    
    // 提交事务
    await client.query('COMMIT');
    
    res.json({ message: '报销单已标记为已支付' });
  } catch (error) {
    // 回滚事务
    await client.query('ROLLBACK');
    console.error('标记报销单支付错误:', error);
    res.status(500).json({ message: '服务器错误' });
  } finally {
    client.release();
  }
});

// 获取报销单详情
app.get('/api/reimbursements/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // 获取报销单信息
    const formResult = await pool.query(
      `SELECT r.*, u.full_name as submitter_name, a.full_name as approver_name 
       FROM reimbursement_forms r
       LEFT JOIN users u ON r.user_id = u.id
       LEFT JOIN users a ON r.approver_id = a.id
       WHERE r.id = $1`,
      [id]
    );
    
    if (formResult.rows.length === 0) {
      return res.status(404).json({ message: '报销单不存在' });
    }
    
    const form = formResult.rows[0];
    
    // 验证访问权限
    if (
      req.user.role !== 'admin' && 
      form.user_id !== req.user.id && 
      form.approver_id !== req.user.id
    ) {
      return res.status(403).json({ message: '无权查看此报销单' });
    }
    
    // 获取报销明细
    const itemsResult = await pool.query(
      'SELECT * FROM reimbursement_items WHERE form_id = $1',
      [id]
    );
    
    // 获取审批日志
    const logsResult = await pool.query(
      `SELECT l.*, u.full_name 
       FROM approval_logs l
       JOIN users u ON l.user_id = u.id
       WHERE l.form_id = $1
       ORDER BY l.created_at ASC`,
      [id]
    );
    
    res.json({
      form,
      items: itemsResult.rows,
      logs: logsResult.rows
    });
  } catch (error) {
    console.error('获取报销单详情错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 启动服务器
app.listen(port, () => {
  console.log(`服务器已启动，端口: ${port}`);
}); 